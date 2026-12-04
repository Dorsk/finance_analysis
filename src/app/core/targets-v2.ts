// Hall of Targets v2 : notation en deux étages.
//  1. Note rapide sur tout l'univers (~1 100 valeurs) : facteurs de la v1 (targets.ts) + contexte de marché de la
//     zone + garde-fou de concordance des facteurs.
//  2. Analyse complète (mêmes piliers que le panneau Trading, voir docs/algo_notation.md) sur les valeurs choisies :
//     elle remplace alors la note rapide (« note finale »).

import { Horizon, Pillar, PillarId, Synthesis, Verdict, synthesize, verdictOf, VERDICT_LABELS } from './analysis';
import { FactorId, Region, Scored } from './targets';

export const ZONE_BENCH: Record<Region['zone'], { symbol: string; label: string }> = {
  'Amérique du Nord': { symbol: '^GSPC', label: 'S&P 500' },
  Europe: { symbol: '^STOXX', label: 'STOXX 600' },
};

/** Poids du contexte de marché dans la note rapide. */
export const CONTEXT_WEIGHT = 0.15;

export interface Quick {
  score: number;
  verdict: Verdict;
  /** Facteurs disponibles / allant dans le sens de la note. */
  agree: number;
  avail: number;
  capped: string | null;
}

/**
 * Note rapide v2 : note des facteurs, décalée par le contexte de marché de la zone, puis garde-fou :
 * un verdict « fort » exige au moins 3 facteurs connus dont 60 % vont dans le même sens.
 */
export function quickScore(s: Scored, context: number | null): Quick {
  const score = context === null ? s.score : s.score * (1 - CONTEXT_WEIGHT) + context * CONTEXT_WEIGHT;
  let verdict = verdictOf(score);
  const vals = (Object.keys(s.factors) as FactorId[]).map(k => s.factors[k]).filter((v): v is number => v !== null);
  const dir = Math.sign(score);
  const agree = vals.filter(v => Math.sign(v) === dir && Math.abs(v) > 0.1).length;
  let capped: string | null = null;
  if ((verdict === 'STRONG_BUY' || verdict === 'STRONG_SELL') && (vals.length < 3 || agree / vals.length < 0.6)) {
    verdict = verdict === 'STRONG_BUY' ? 'BUY' : 'SELL';
    capped = vals.length < 3 ? 'trop peu de facteurs connus' : 'facteurs divergents';
  }
  return { score, verdict, agree, avail: vals.length, capped };
}

/** Climat de marché d'une zone, d'après le pilier « Contexte mondial ». */
export function regimeOf(score: number | null): { label: string; cls: string } {
  if (score === null) return { label: 'Inconnu', cls: '' };
  if (score > 0.35) return { label: 'Porteur', cls: 'z-sb' };
  if (score > 0.1) return { label: 'Favorable', cls: 'z-b' };
  if (score >= -0.1) return { label: 'Neutre', cls: 'z-n' };
  if (score >= -0.35) return { label: 'Prudence', cls: 'z-s' };
  return { label: 'Tempête', cls: 'z-ss' };
}

// ---- Analyse complète -------------------------------------------------------------------------------

export type DeepStatus = 'queued' | 'running' | 'done' | 'error';

export interface DeepEntry {
  symbol: string;
  status: DeepStatus;
  /** Horodatage (ms) de la fin d'analyse. */
  at?: number;
  pillars?: Pillar[];
  nextEarnings?: number | null;
  error?: string;
}

/** Colonnes de piliers affichées dans le classement (le contexte est commun à la zone, il est montré à part). */
export const PILLAR_COLUMNS: { id: PillarId; short: string; label: string }[] = [
  { id: 'technical', short: 'Tech.', label: 'Technique (journalier)' },
  { id: 'trend', short: 'Tend.', label: 'Tendance de fond' },
  { id: 'fundamentals', short: 'Fond.', label: 'Fondamentaux' },
  { id: 'consensus', short: 'Cons.', label: 'Consensus analystes' },
  { id: 'revisions', short: 'Dyn.', label: 'Dynamique (révisions, initiés)' },
  { id: 'news', short: 'Actu.', label: 'Actualité de la société' },
  { id: 'congress', short: 'Cong.', label: 'Congrès américain (actions américaines)' },
];

export interface Deep {
  synthesis: Synthesis;
  pillars: Partial<Record<PillarId, number | null>>;
  pros: string[];
  cons: string[];
}

/** Synthèse d'une analyse complète pour un horizon, avec les arguments principaux. */
export function deepOf(entry: DeepEntry | undefined, horizon: Horizon): Deep | null {
  if (entry?.status !== 'done' || !entry.pillars) return null;
  const synthesis = synthesize(entry.pillars, horizon);
  if (!synthesis) return null;
  const pillars: Partial<Record<PillarId, number | null>> = {};
  for (const p of entry.pillars) pillars[p.id] = p.score;
  // Arguments : signaux nets des piliers fondamentaux / dynamiques (les votes techniques et les titres sont trop nombreux).
  const signals = entry.pillars
    .filter(p => p.id !== 'technical' && p.id !== 'macro' && p.id !== 'news')
    .flatMap(p => p.signals.filter(s => !s.link).map(s => ({ ...s, w: synthesis.weights[p.id] ?? 0 })));
  const text = (s: { name: string; value: string }) => `${s.name} : ${s.value}`;
  const pros = signals.filter(s => s.score >= 0.5).sort((a, b) => b.score * b.w - a.score * a.w).slice(0, 3).map(text);
  const cons = signals.filter(s => s.score <= -0.5).sort((a, b) => a.score * a.w - b.score * b.w).slice(0, 2).map(text);
  return { synthesis, pillars, pros, cons };
}

/** Publication de résultats dans les `days` prochains jours. */
export function earningsWithin(t: number | null | undefined, days = 10, nowMs = Date.now()): number | null {
  if (!t) return null;
  const d = (t * 1000 - nowMs) / 86400000;
  return d >= -1 && d <= days ? Math.max(0, Math.ceil(d)) : null;
}

/** Piège potentiel : note rapide flatteuse contredite par l'actualité ou la dynamique. */
export function trapReason(quick: number, deep: Deep | null): string | null {
  // Note rapide ≥ 60/100, contredite par l'actualité, les révisions ou l'ensemble de l'analyse complète.
  if (!deep || quick < 0.2) return null;
  const n = deep.pillars.news, r = deep.pillars.revisions;
  const badNews = n != null && n <= -0.15, badRev = r != null && r <= -0.15;
  if (badNews && badRev) return 'actualité et révisions négatives';
  if (badNews) return 'actualité négative';
  if (badRev) return 'prévisions revues à la baisse';
  // 15 points de moins sur 100 : l'analyse complète voit nettement moins bien la valeur.
  if (quick - deep.synthesis.score >= 0.3) return 'analyse complète bien moins bonne';
  return null;
}

/**
 * Meilleurs potentiels (pendant des pièges) : note complète ≥ 60/100 avec une confiance au moins moyenne,
 * sans actualité ni révisions négatives, et un appui concret : actualité ou révisions positives,
 * analyse complète nettement meilleure que la note rapide, ou les deux notes d'accord.
 */
export function bestReason(quick: number, deep: Deep | null): string | null {
  if (!deep) return null;
  const s = deep.synthesis;
  if (s.score < 0.2 || s.confidence === 'Faible') return null;
  const n = deep.pillars.news, r = deep.pillars.revisions;
  if ((n != null && n <= -0.15) || (r != null && r <= -0.15)) return null;
  const goodNews = n != null && n >= 0.15, goodRev = r != null && r >= 0.15;
  if (goodNews && goodRev) return 'actualité et révisions positives';
  if (goodRev) return 'prévisions revues à la hausse';
  if (goodNews) return 'actualité positive';
  if (s.score - quick >= 0.3) return 'analyse complète bien meilleure';
  if (quick >= 0.2) return 'confirmé par l’analyse complète';
  return null;
}

export const verdictLabel = (v: Verdict) => VERDICT_LABELS[v];

/** Note lisible sur 100 (score −1…+1). */
export const note100 = (score: number) => Math.round((score + 1) * 50);

/** Export CSV (séparateur « ; », décimales à la française) du classement affiché. */
export function toCsv(rows: {
  symbol: string; name: string; country: string; sector: string; price: number; currency: string; priceEur?: number | null;
  quick: Quick; deep: Deep | null; final: number; nextEarnings: number | null;
}[]): string {
  const n = (v: number | null | undefined, d = 3) => (v === null || v === undefined ? '' : v.toFixed(d).replace('.', ','));
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const head = ['symbole', 'nom', 'pays', 'secteur', 'cours', 'devise', 'cours_eur', 'note_rapide', 'note_finale', 'verdict', 'confiance',
    ...PILLAR_COLUMNS.map(c => c.id), 'contexte', 'resultats'];
  const lines = rows.map(r => [
    q(r.symbol), q(r.name), q(r.country), q(r.sector), n(r.price, 2), r.currency, n(r.priceEur, 2), n(r.quick.score), n(r.final),
    q(VERDICT_LABELS[r.deep?.synthesis.verdict ?? r.quick.verdict]), r.deep?.synthesis.confidence ?? '',
    ...PILLAR_COLUMNS.map(c => n(r.deep?.pillars[c.id])), n(r.deep?.pillars.macro),
    r.nextEarnings ? new Date(r.nextEarnings * 1000).toISOString().slice(0, 10) : '',
  ].join(';'));
  return '﻿' + [head.join(';'), ...lines].join('\n');
}
