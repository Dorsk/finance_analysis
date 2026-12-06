// Apprentissage de la simulation (scripts/simulation.ts) : chaque passage garde une photo de l'analyse de toutes les
// actions (simulation/analyses/AAAA-MM-JJ.json.gz) et des signaux de vente (simulation/signaux.json). Les cours des
// séances suivantes disent ensuite, a posteriori, quels piliers, facteurs et règles ont vraiment prédit la performance.

import type { PillarId } from './analysis';
import type { FactorId } from './targets';
import { SIM_VARIANTS, SimVariant, SimZone } from './simulation';

/** Une action analysée lors d'un passage (clés courtes : fichier compressé, un par séance). */
export interface DailyRow {
  /** Symbole, zone de la simulation (null : hors S&P 500 / Nasdaq 100 / Europe), séance du cours, clôture. */
  s: string;
  z: SimZone | null;
  d: string;
  c: number;
  /** Analyse complète : note (−1…+1), confiance, verdict, couverture (0…1), notes des piliers. */
  sc: number;
  cf: string;
  v: string;
  cov: number;
  p: Partial<Record<PillarId, number | null>>;
  /** Sous-notes du pilier technique (moyennes mobiles, oscillateurs). */
  tp?: (number | null)[];
  /** Sous-notes du pilier fondamentaux (valorisation, croissance, rentabilité, santé financière). */
  fp?: (number | null)[];
  /** Note rapide du Hall of Targets (contexte de zone compris), ses facteurs, raison « piège potentiel ». */
  q: number | null;
  f: Partial<Record<FactorId, number | null>>;
  trap: string | null;
}

export interface DailyAnalysis {
  /** Jour du passage et séance des cours (la plus fréquente). */
  date: string;
  session: string;
  horizon: string;
  context: Record<SimZone, number | null>;
  vix: number | null;
  /** Symboles des meilleures convictions du jour, dans l'ordre. */
  top: Record<SimZone, string[]>;
  rows: DailyRow[];
}

/** Signal de vente évalué sur une ligne détenue : vendue, ou conservée avec une alerte. */
export interface SellSignal {
  date: string;
  session: string;
  /** Jeu de règles (absent : règles actuelles). */
  variant?: SimVariant;
  symbol: string;
  zone: SimZone;
  action: 'sell' | 'keep';
  reason: string;
  score: number | null;
  day: number | null;
  week: number | null;
  sinceBuy: number;
  price: number;
}

/** Cours de clôture d'une action, par séance. */
export interface Series {
  days: string[];
  closes: number[];
}

/** Horizons d'évaluation, en séances de bourse. */
export const LEARN_HORIZONS = [1, 5, 20, 60];
/** Horizon principal (horizon swing de la notation : quelques semaines). */
export const MAIN_HORIZON = 20;
/** Actions minimum par zone et par séance pour calculer une corrélation de rang. */
const MIN_CROSS = 20;

interface Feature {
  id: string;
  label: string;
  get: (r: DailyRow) => number | null | undefined;
}

const PILLAR_LABELS: Partial<Record<PillarId, string>> = {
  technical: 'Pilier technique', trend: 'Pilier tendance de fond', fundamentals: 'Pilier fondamentaux',
  consensus: 'Pilier consensus analystes', revisions: 'Pilier dynamique (révisions, initiés)', news: 'Pilier actualité',
  macro: 'Pilier contexte de marché', congress: 'Pilier Congrès américain',
};
const FACTOR_LABELS: Record<FactorId, string> = {
  trend: 'Note rapide : tendance', analysts: 'Note rapide : analystes', valuation: 'Note rapide : valorisation', growth: 'Note rapide : croissance',
};

export const FEATURES: Feature[] = [
  { id: 'score', label: 'Note complète (synthèse)', get: r => r.sc },
  { id: 'quick', label: 'Note rapide du Hall of Targets', get: r => r.q },
  ...(Object.keys(PILLAR_LABELS) as PillarId[]).map(id => ({ id: `p.${id}`, label: PILLAR_LABELS[id]!, get: (r: DailyRow) => r.p[id] })),
  ...(Object.keys(FACTOR_LABELS) as FactorId[]).map(id => ({ id: `f.${id}`, label: FACTOR_LABELS[id], get: (r: DailyRow) => r.f[id] })),
  { id: 'tp.0', label: 'Technique : moyennes mobiles', get: r => r.tp?.[0] },
  { id: 'tp.1', label: 'Technique : oscillateurs', get: r => r.tp?.[1] },
  ...['valorisation', 'croissance', 'rentabilité', 'santé financière'].map((l, i) => ({ id: `fp.${i}`, label: `Fondamentaux : ${l}`, get: (r: DailyRow) => r.fp?.[i] })),
  { id: 'cov', label: 'Couverture des données', get: r => r.cov },
];

/** Rangs moyens (ex æquo : rang moyen). */
function ranks(xs: number[]): number[] {
  const idx = xs.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(xs.length);
  for (let i = 0; i < idx.length;) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    for (let k = i; k <= j; k++) out[idx[k][1]] = (i + j) / 2;
    i = j + 1;
  }
  return out;
}

/** Corrélation de rang de Spearman, null si moins de 3 couples ou sans dispersion. */
export function spearman(xs: number[], ys: number[]): number | null {
  if (xs.length !== ys.length || xs.length < 3) return null;
  const a = ranks(xs), b = ranks(ys);
  const ma = a.reduce((s, v) => s + v, 0) / a.length, mb = b.reduce((s, v) => s + v, 0) / b.length;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : null;
}

/** Performance entre la clôture de la séance `day` et celle `h` séances plus tard ; null si pas encore connue. */
export function forward(series: Series | undefined, day: string, h: number): number | null {
  if (!series) return null;
  const i = series.days.indexOf(day);
  if (i < 0 || i + h >= series.days.length || !series.closes[i]) return null;
  return series.closes[i + h] / series.closes[i] - 1;
}

export interface Stat {
  n: number;
  mean: number | null;
  /** Part des observations positives. */
  hit: number | null;
  /** Moyenne / écart type × √n : au-delà de 2 en valeur absolue, peu probablement dû au hasard. */
  t: number | null;
}

export function stat(xs: number[]): Stat {
  const n = xs.length;
  if (!n) return { n, mean: null, hit: null, t: null };
  const mean = xs.reduce((s, v) => s + v, 0) / n;
  const sd = n > 1 ? Math.sqrt(xs.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1)) : 0;
  return { n, mean, hit: xs.filter(v => v > 0).length / n, t: sd > 0 ? (mean / sd) * Math.sqrt(n) : null };
}

/** Groupes d'actions suivis : performance au-delà de la moyenne de leur zone (même séance, même horizon). */
export const GROUPS: { id: string; label: string; test: (r: DailyRow, top: Set<string>) => boolean }[] = [
  { id: 'top', label: 'Meilleures convictions (top 10)', test: (r, top) => top.has(r.s) },
  { id: 'buy', label: 'Toutes les notes à l\'achat (> 55/100, confiance au moins moyenne)', test: r => r.sc > 0.1 && r.cf !== 'Faible' },
  { id: 'sell', label: 'Ventes confirmées (< 45/100, confiance au moins moyenne)', test: r => r.sc < -0.1 && r.cf !== 'Faible' },
  { id: 'trap', label: 'Pièges potentiels', test: r => !!r.trap },
  { id: 'quickOnly', label: 'Note rapide ≥ 60/100 sans piège', test: r => (r.q ?? -1) >= 0.2 && !r.trap },
];

export interface HorizonLearn {
  h: number;
  /** Séances (photos) évaluables à cet horizon. */
  sessions: number;
  /** Corrélation de rang moyenne (par zone et par séance) entre chaque indicateur et la performance suivante. */
  ic: { id: string; label: string; ic: Stat }[];
  /** Surperformance moyenne par quintile de note complète (1 = 20 % les moins bien notées). */
  quintiles: Stat[];
  groups: { id: string; label: string; excess: Stat }[];
}

export interface SignalLearn {
  variant: SimVariant;
  h: number;
  /** Ventes : performance de l'action APRÈS la vente (négative = vente utile). */
  sold: Stat;
  /** Lignes conservées malgré une chute : performance après le signal (positive = bien de garder). */
  kept: Stat;
}

export interface Learn {
  photos: number;
  first: string | null;
  last: string | null;
  horizons: HorizonLearn[];
  signals: SignalLearn[];
}

/** Calcule l'apprentissage à partir des photos passées et des cours actuels (une photo par séance). */
export function learn(photos: DailyAnalysis[], series: Map<string, Series>, signals: SellSignal[]): Learn {
  const bySession = new Map<string, DailyAnalysis>();
  for (const p of photos) bySession.set(p.session, p);
  const list = [...bySession.values()].sort((a, b) => (a.session < b.session ? -1 : 1));
  const horizons = LEARN_HORIZONS.map((h): HorizonLearn => {
    const ics = new Map<string, number[]>(FEATURES.map(f => [f.id, []]));
    const quint: number[][] = [[], [], [], [], []];
    const groups = new Map<string, number[]>(GROUPS.map(g => [g.id, []]));
    let sessions = 0;
    for (const p of list) {
      let used = false;
      for (const z of ['us', 'eu'] as SimZone[]) {
        const rows = p.rows.filter(r => r.z === z).map(r => ({ r, fwd: forward(series.get(r.s), r.d, h) }))
          .filter((x): x is { r: DailyRow; fwd: number } => x.fwd !== null && Number.isFinite(x.fwd));
        if (rows.length < MIN_CROSS) continue;
        used = true;
        const avg = rows.reduce((s, x) => s + x.fwd, 0) / rows.length;
        for (const f of FEATURES) {
          const pairs = rows.map(x => [f.get(x.r), x.fwd] as const).filter((x): x is readonly [number, number] => typeof x[0] === 'number');
          if (pairs.length < MIN_CROSS) continue;
          const ic = spearman(pairs.map(x => x[0]), pairs.map(x => x[1]));
          if (ic !== null) ics.get(f.id)!.push(ic);
        }
        const sorted = [...rows].sort((a, b) => a.r.sc - b.r.sc);
        sorted.forEach((x, i) => quint[Math.min(4, Math.floor((i * 5) / sorted.length))].push(x.fwd - avg));
        const top = new Set(p.top[z] ?? []);
        for (const g of GROUPS) for (const x of rows) if (g.test(x.r, top)) groups.get(g.id)!.push(x.fwd - avg);
      }
      if (used) sessions++;
    }
    return {
      h, sessions,
      ic: FEATURES.map(f => ({ id: f.id, label: f.label, ic: stat(ics.get(f.id)!) })),
      quintiles: quint.map(stat),
      groups: GROUPS.map(g => ({ id: g.id, label: g.label, excess: stat(groups.get(g.id)!) })),
    };
  });
  const sig = (['a', 'b'] as SimVariant[]).flatMap(variant => LEARN_HORIZONS.map((h): SignalLearn => {
    const after = (a: 'sell' | 'keep') => signals.filter(s => s.action === a && (s.variant ?? 'a') === variant)
      .map(s => forward(series.get(s.symbol), s.session, h)).filter((v): v is number => v !== null);
    return { variant, h, sold: stat(after('sell')), kept: stat(after('keep')) };
  }));
  return { photos: list.length, first: list[0]?.session ?? null, last: list.at(-1)?.session ?? null, horizons, signals: sig };
}

/** Pistes d'amélioration, seulement quand le recul suffit (au moins 20 séances évaluées à l'horizon principal). */
export function suggestions(l: Learn): string[] {
  const main = l.horizons.find(h => h.h === MAIN_HORIZON);
  if (!main || main.sessions < 20) {
    return [`Pas encore assez de recul : ${main?.sessions ?? 0} séance(s) évaluable(s) à ${MAIN_HORIZON} séances, il en faut au moins 20 pour conclure.`];
  }
  const out: string[] = [];
  for (const x of main.ic) {
    const { mean, t } = x.ic;
    if (mean === null || t === null) continue;
    if (mean >= 0.03 && t >= 2) out.push(`${x.label} : prédictif (corrélation ${mean.toFixed(3)}, t = ${t.toFixed(1)}) → poids à renforcer.`);
    else if (mean <= -0.02 && t <= -2) out.push(`${x.label} : prédit à l'envers (corrélation ${mean.toFixed(3)}, t = ${t.toFixed(1)}) → à revoir ou inverser.`);
    else if (Math.abs(t) < 1) out.push(`${x.label} : aucun pouvoir prédictif mesuré (t = ${t.toFixed(1)}) → poids à réduire ?`);
  }
  const top = main.groups.find(g => g.id === 'top')?.excess;
  if (top?.mean != null && top.t != null) {
    out.push(top.mean > 0 && top.t >= 2
      ? `Le top 10 bat sa zone de ${(top.mean * 100).toFixed(2)} % en moyenne sur ${MAIN_HORIZON} séances : la sélection fonctionne.`
      : `Le top 10 ne bat pas nettement sa zone (${(top.mean * 100).toFixed(2)} %, t = ${top.t.toFixed(1)}) : critères de sélection à revoir.`);
  }
  const trap = main.groups.find(g => g.id === 'trap')?.excess;
  if (trap?.mean != null && trap.n >= 30) {
    out.push(trap.mean < 0 ? 'Les pièges potentiels sous-performent bien leur zone : règle utile.' : 'Les pièges potentiels ne sous-performent pas : règle trop stricte ?');
  }
  for (const s of l.signals.filter(x => x.h === MAIN_HORIZON)) {
    if (s.sold.n < 10 || s.sold.mean === null) continue;
    const who = SIM_VARIANTS[s.variant].label;
    out.push(s.sold.mean < 0 ? `${who} : les ventes ont évité en moyenne ${(-s.sold.mean * 100).toFixed(1)} % de baisse, règles utiles.`
      : `${who} : les actions vendues ont ensuite monté de ${(s.sold.mean * 100).toFixed(1)} %, règles trop nerveuses ?`);
  }
  return out.length ? out : ['Aucun signal net pour l\'instant.'];
}
