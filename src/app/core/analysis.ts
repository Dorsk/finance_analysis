// Analyse d'une action ou d'un ETF : un score de −1 (vente forte) à +1 (achat fort).
//
// Méthode :
//  - Technique : principe des « Technical Ratings » de TradingView. Chaque moyenne mobile et chaque oscillateur
//    vote achat (+1), neutre (0) ou vente (−1) ; note = moyenne du groupe moyennes mobiles et du groupe oscillateurs.
//  - Facteurs, comme les notations quantitatives (Seeking Alpha, Schwab…) : tendance de fond / momentum,
//    fondamentaux (valorisation, croissance, rentabilité, santé financière), consensus des analystes ;
//    pour un ETF, qualité du fonds (frais, encours, liquidité).
//  - Pondération selon l'horizon (intraday, swing, long terme) ; un pilier sans données est ignoré.
//  - Seuils : > 0,5 achat fort · > 0,1 achat · ±0,1 neutre · < −0,1 vente · < −0,5 vente forte.
//  - Dynamique : révisions des bénéfices attendus, relèvements / abaissements, surprises de résultats, initiés,
//    ventes à découvert (les révisions de BPA font partie des signaux les plus étudiés en finance).
//  - Actualité de la société et contexte mondial (VIX, indice de référence, actualité macro / géopolitique),
//    notés par mots-clés (voir sentiment.ts).
//  - Congrès américain (actions américaines) : achats et ventes déclarés par les élus (voir congress.ts), petit poids.
//  - Garde-fous : un verdict « fort » exige que la majorité des piliers aillent dans le même sens et une
//    couverture suffisante des données ; sinon il est ramené à achat / vente simple.
// Les seuils fondamentaux sont absolus (pas de comparaison sectorielle) : à interpréter avec le secteur.

import { DECIMAL, LOCALE } from '../i18n/i18n';
import { SentimentSummary } from './sentiment';
import { CongressTrade, congressPillar } from './congress';
import {
  Candle, adx, atr, awesome, cci, ema, hma, ichimoku, macd, momentum, rsi, sma, stochRsi, stochastic, ultimate, vwma, williamsR,
} from './indicators';

export type Verdict = 'STRONG_BUY' | 'BUY' | 'NEUTRAL' | 'SELL' | 'STRONG_SELL';
export type Horizon = 'intraday' | 'swing' | 'long';
export type PillarId = 'technical' | 'trend' | 'fundamentals' | 'consensus' | 'fund' | 'revisions' | 'news' | 'macro' | 'congress';

export const VERDICT_LABELS: Record<Verdict, string> = {
  STRONG_BUY: 'Achat fort', BUY: 'Achat', NEUTRAL: 'Neutre', SELL: 'Vente', STRONG_SELL: 'Vente forte',
};

export function verdictOf(score: number): Verdict {
  if (score > 0.5) return 'STRONG_BUY';
  if (score > 0.1) return 'BUY';
  if (score >= -0.1) return 'NEUTRAL';
  if (score >= -0.5) return 'SELL';
  return 'STRONG_SELL';
}

export interface Signal {
  name: string;
  /** Valeur affichée (indicateur, ratio…). */
  value: string;
  /** −1 (vente) … +1 (achat). */
  score: number;
  group?: string;
  /** Lien de l'article (titres d'actualité). */
  link?: string;
  /** Ligne d'information : pas de vote affiché. */
  info?: boolean;
}

export interface Pillar {
  id: PillarId;
  label: string;
  score: number | null;
  signals: Signal[];
  /** Explication quand le pilier est absent ou partiel. */
  note?: string;
  /** Sous-notes (technique : moyennes mobiles / oscillateurs). */
  parts?: { label: string; score: number | null }[];
  /** Pilier facultatif : sans note, il ne compte pas dans la couverture (absence d'événement, pas de donnée manquante). */
  optional?: boolean;
}

const clamp = (v: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));
const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const last = <T>(xs: (T | null)[], back = 0): T | null => xs[xs.length - 1 - back] ?? null;
const f2 = (v: number | null | undefined, d = 2) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : v.toFixed(d).replace('.', DECIMAL));
const pct = (v: number | null | undefined, d = 1) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : `${(v * 100).toFixed(d).replace('.', DECIMAL)} %`);

/** Barème par paliers : premier palier dont la borne est atteinte (valeurs décroissantes). */
function band(v: number, steps: [number, number][], fallback: number): number {
  for (const [min, score] of steps) if (v >= min) return score;
  return fallback;
}

// ---- Technique (Technical Ratings) ---------------------------------------------------------------

export function technicalPillar(candles: Candle[], label = 'Technique'): Pillar {
  if (candles.length < 30) return { id: 'technical', label, score: null, signals: [], note: 'Historique trop court.' };
  const closes = candles.map(c => c.c);
  const price = closes.at(-1)!;
  const signals: Signal[] = [];

  // Moyennes mobiles : achat si la moyenne est sous le cours, vente si au-dessus.
  const maVote = (name: string, v: number | null) => {
    if (v === null) return;
    signals.push({ name, value: f2(v), score: v < price ? 1 : v > price ? -1 : 0, group: 'Moyennes mobiles' });
  };
  for (const n of [10, 20, 30, 50, 100, 200]) {
    maVote(`MME ${n}`, last(ema(closes, n)));
    maVote(`MMS ${n}`, last(sma(closes, n)));
  }
  const ich = ichimoku(candles);
  const [conv, base, a, b] = [last(ich.conversion), last(ich.base), last(ich.leadA), last(ich.leadB)];
  if (conv !== null && base !== null && a !== null && b !== null) {
    const top = Math.max(a, b), bottom = Math.min(a, b);
    const s = price > top && conv > base ? 1 : price < bottom && conv < base ? -1 : 0;
    signals.push({ name: 'Ichimoku', value: price > top ? 'au-dessus du nuage' : price < bottom ? 'sous le nuage' : 'dans le nuage', score: s, group: 'Moyennes mobiles' });
  }
  maVote('MM pondérée volume 20', last(vwma(candles, 20)));
  maVote('Hull 9', last(hma(closes, 9)));

  // Oscillateurs : règles de TradingView (zones extrêmes + sens de variation).
  const osc = (name: string, value: string, s: number) => signals.push({ name, value, score: s, group: 'Oscillateurs' });
  const r = rsi(closes, 14), r0 = last(r), r1 = last(r, 1);
  if (r0 !== null && r1 !== null) osc('RSI 14', f2(r0, 1), r0 < 30 && r0 > r1 ? 1 : r0 > 70 && r0 < r1 ? -1 : 0);
  const st = stochastic(candles), k = last(st.k), d = last(st.d);
  if (k !== null && d !== null) osc('Stochastique %K', f2(k, 1), k < 20 && k > d ? 1 : k > 80 && k < d ? -1 : 0);
  const c = cci(candles, 20), c0 = last(c), c1 = last(c, 1);
  if (c0 !== null && c1 !== null) osc('CCI 20', f2(c0, 0), c0 < -100 && c0 > c1 ? 1 : c0 > 100 && c0 < c1 ? -1 : 0);
  const ad = adx(candles, 14), x0 = last(ad.adx), x1 = last(ad.adx, 1), pl = last(ad.plus), mi = last(ad.minus);
  if (x0 !== null && x1 !== null && pl !== null && mi !== null) osc('ADX 14', f2(x0, 1), x0 > 20 && x0 > x1 ? (pl > mi ? 1 : -1) : 0);
  const ao = awesome(candles), a0 = last(ao), a1 = last(ao, 1);
  if (a0 !== null && a1 !== null) osc('Awesome Oscillator', f2(a0), a0 > 0 && a0 > a1 ? 1 : a0 < 0 && a0 < a1 ? -1 : 0);
  const mo = momentum(closes, 10), m0 = last(mo), m1 = last(mo, 1);
  if (m0 !== null && m1 !== null) osc('Momentum 10', f2(m0), m0 > m1 ? 1 : m0 < m1 ? -1 : 0);
  const md = macd(closes), mc = last(md.macd), ms = last(md.signal);
  if (mc !== null && ms !== null) osc('MACD 12/26', f2(mc), mc > ms ? 1 : mc < ms ? -1 : 0);
  const sr = stochRsi(closes), sk = last(sr.k), sd = last(sr.d);
  if (sk !== null && sd !== null) osc('Stoch RSI', f2(sk, 1), sk < 20 && sk > sd ? 1 : sk > 80 && sk < sd ? -1 : 0);
  const w = williamsR(candles), w0 = last(w), w1 = last(w, 1);
  if (w0 !== null && w1 !== null) osc('Williams %R', f2(w0, 1), w0 < -80 && w0 > w1 ? 1 : w0 > -20 && w0 < w1 ? -1 : 0);
  const e13 = ema(closes, 13), e0 = last(e13);
  if (e0 !== null) {
    const bbp = candles.at(-1)!.h - e0 + (candles.at(-1)!.l - e0);
    const e1 = last(e13, 1);
    const prev = e1 !== null ? candles.at(-2)!.h - e1 + (candles.at(-2)!.l - e1) : bbp;
    osc('Bull Bear Power', f2(bbp), bbp > 0 && bbp > prev ? 1 : bbp < 0 && bbp < prev ? -1 : 0);
  }
  const uo = last(ultimate(candles));
  if (uo !== null) osc('Ultimate Oscillator', f2(uo, 1), uo > 70 ? 1 : uo < 30 ? -1 : 0);

  const maScore = mean(signals.filter(s => s.group === 'Moyennes mobiles').map(s => s.score));
  const oscScore = mean(signals.filter(s => s.group === 'Oscillateurs').map(s => s.score));
  const parts = [{ label: 'Moyennes mobiles', score: maScore }, { label: 'Oscillateurs', score: oscScore }];
  const score = mean(parts.map(p => p.score).filter((v): v is number => v !== null));
  return { id: 'technical', label, score, signals, parts };
}

// ---- Tendance de fond / momentum (bougies journalières) ------------------------------------------

/** Dernière clôture à la date `t` ou avant (calendriers de cotation différents). */
function closeAt(candles: Candle[], t: number): number | null {
  for (let i = candles.length - 1; i >= 0; i--) if (candles[i].t <= t) return candles[i].c;
  return null;
}

/** Indice de référence selon la place de cotation (suffixe Yahoo). */
export function benchmarkFor(symbol: string): { symbol: string; label: string } {
  const sfx = symbol.includes('.') ? symbol.slice(symbol.lastIndexOf('.') + 1).toUpperCase() : '';
  const map: Record<string, [string, string]> = {
    PA: ['^FCHI', 'CAC 40'], DE: ['^GDAXI', 'DAX'], F: ['^GDAXI', 'DAX'], L: ['^FTSE', 'FTSE 100'], SW: ['^SSMI', 'SMI'],
    AS: ['^AEX', 'AEX'], BR: ['^BFX', 'BEL 20'], MI: ['FTSEMIB.MI', 'FTSE MIB'], MC: ['^IBEX', 'IBEX 35'], ST: ['^OMX', 'OMXS30'],
    TO: ['^GSPTSE', 'TSX'], T: ['^N225', 'Nikkei 225'], HK: ['^HSI', 'Hang Seng'],
  };
  const hit = map[sfx];
  if (hit) return { symbol: hit[0], label: hit[1] };
  if (sfx && sfx !== 'US') return { symbol: '^STOXX', label: 'STOXX 600' };
  return { symbol: '^GSPC', label: 'S&P 500' };
}

export function trendPillar(daily: Candle[], bench: Candle[] = [], benchLabel = 'indice'): Pillar {
  if (daily.length < 60) return { id: 'trend', label: 'Tendance de fond', score: null, signals: [], note: 'Moins de 3 mois d’historique.' };
  const closes = daily.map(c => c.c);
  const price = closes.at(-1)!;
  const signals: Signal[] = [];
  const m50 = last(sma(closes, 50));
  const m200 = last(sma(closes, 200));
  if (m200 !== null) signals.push({ name: 'Cours / MM 200 j', value: pct(price / m200 - 1), score: price > m200 ? 1 : -1 });
  if (m50 !== null && m200 !== null) signals.push({ name: 'MM 50 / MM 200', value: m50 > m200 ? 'croisement haussier' : 'croisement baissier', score: m50 > m200 ? 1 : -1 });
  if (m50 !== null) signals.push({ name: 'Cours / MM 50 j', value: pct(price / m50 - 1), score: price > m50 ? 1 : -1 });
  const perf = (days: number) => (closes.length > days ? price / closes[closes.length - 1 - days] - 1 : null);
  for (const [label, days, scale] of [['Perf. 1 mois', 21, 0.06], ['Perf. 3 mois', 63, 0.1], ['Perf. 6 mois', 126, 0.15], ['Perf. 12 mois', 252, 0.2]] as const) {
    const p = perf(days);
    if (p !== null) signals.push({ name: label, value: pct(p), score: clamp(p / scale) });
  }
  const year = daily.slice(-252);
  const hi = Math.max(...year.map(c => c.h)), lo = Math.min(...year.map(c => c.l));
  if (hi > lo) {
    const pos = (price - lo) / (hi - lo);
    signals.push({ name: 'Position 52 semaines', value: `${Math.round(pos * 100)} %`, score: clamp((pos - 0.5) * 2) });
  }
  // Force relative : l'action fait-elle mieux que son marché ? (même période calendaire)
  if (bench.length > 60) {
    for (const [label, days] of [['3 mois', 63], ['6 mois', 126]] as const) {
      if (closes.length <= days) continue;
      const t0 = daily[daily.length - 1 - days].t;
      const b0 = closeAt(bench, t0), b1 = bench.at(-1)!.c;
      if (!b0) continue;
      const diff = (price / closes[closes.length - 1 - days] - 1) - (b1 / b0 - 1);
      signals.push({ name: `Force relative ${label} vs ${benchLabel}`, value: pct(diff), score: clamp(diff / 0.1) });
    }
  }
  const ad = last(adx(daily, 14).adx);
  if (ad !== null) signals.push({ name: 'Force de tendance (ADX)', value: `${f2(ad, 0)} ${ad > 25 ? 'forte' : ad > 20 ? 'modérée' : 'faible'}`, score: 0 });
  // L'ADX qualifie la tendance sans en donner le sens : exclu de la moyenne.
  return { id: 'trend', label: 'Tendance de fond', score: mean(signals.filter(s => !s.name.startsWith('Force')).map(s => s.score)), signals };
}

// ---- Fondamentaux (actions) ------------------------------------------------------------------------

export interface Fundamentals {
  type: string;
  sector: string | null;
  industry: string | null;
  country: string | null;
  marketCap: number | null;
  trailingPE: number | null;
  forwardPE: number | null;
  peg: number | null;
  priceToBook: number | null;
  dividendYield: number | null;
  payoutRatio: number | null;
  beta: number | null;
  revenueGrowth: number | null;
  earningsGrowth: number | null;
  profitMargin: number | null;
  operatingMargin: number | null;
  roe: number | null;
  debtToEquity: number | null;
  currentRatio: number | null;
  freeCashflow: number | null;
  analysts: number | null;
  recommendationMean: number | null;
  recommendationKey: string | null;
  targetMean: number | null;
  targetLow: number | null;
  targetHigh: number | null;
  recommendations: { strongBuy: number; buy: number; hold: number; sell: number; strongSell: number } | null;
  expenseRatio: number | null;
  totalAssets: number | null;
  fundFamily: string | null;
  category: string | null;
  ytdReturn: number | null;
  threeYearReturn: number | null;
  fiveYearReturn: number | null;
  // Dynamique (absents sur les anciennes réponses ou les ETF)
  name?: string | null;
  shortFloat?: number | null;
  shortRatio?: number | null;
  /** Analystes ayant relevé / abaissé leur BPA sur 30 j (exercices en cours et suivant), dérive de l'estimation sur 90 j. */
  epsRevisions?: { up30: number; down30: number; drift0y: number | null; drift1y: number | null } | null;
  /** Sur 90 jours : relèvements / abaissements de recommandation et d'objectif de cours. */
  gradeChanges?: { up: number; down: number; ptRaised: number; ptLowered: number } | null;
  /** Recommandation moyenne (1 = achat fort … 5 = vente forte) aujourd'hui et il y a `months` mois. */
  recoTrend?: { now: number | null; before: number | null; months: number } | null;
  /** Transactions des dirigeants sur 6 mois (nombre d'opérations). */
  insiders?: { buys: number; sells: number } | null;
  /** Prochaine publication de résultats (secondes Unix). */
  nextEarnings?: number | null;
  /** Surprises de BPA des derniers trimestres (0,05 = +5 %). */
  surprises?: number[];
}

export function fundamentalsPillar(f: Fundamentals | null): Pillar {
  const p: Pillar = { id: 'fundamentals', label: 'Fondamentaux', score: null, signals: [] };
  if (!f) return { ...p, note: 'Données fondamentales indisponibles.' };
  const add = (group: string, name: string, value: string, score: number) => p.signals.push({ group, name, value, score });
  // Valorisation
  const pe = f.forwardPE ?? f.trailingPE;
  if (pe !== null) add('Valorisation', f.forwardPE !== null ? 'PER prévisionnel' : 'PER', pe <= 0 ? 'pertes' : f2(pe, 1), pe <= 0 ? -1 : band(-pe, [[-12, 1], [-18, 0.5], [-25, 0], [-40, -0.5]], -1));
  if (f.peg !== null && f.peg > 0 && f.peg < 10) add('Valorisation', 'PEG', f2(f.peg), band(-f.peg, [[-1, 1], [-1.5, 0.5], [-2, 0], [-3, -0.5]], -1));
  if (f.priceToBook !== null && f.priceToBook > 0) add('Valorisation', 'Cours / actif net', f2(f.priceToBook, 1), band(-f.priceToBook, [[-1.5, 0.5], [-4, 0], [-8, -0.5]], -1));
  // Croissance
  if (f.revenueGrowth !== null) add('Croissance', 'Croissance du CA', pct(f.revenueGrowth), band(f.revenueGrowth, [[0.15, 1], [0.05, 0.5], [0, 0], [-0.1, -0.5]], -1));
  if (f.earningsGrowth !== null) add('Croissance', 'Croissance du BPA', pct(f.earningsGrowth), band(f.earningsGrowth, [[0.2, 1], [0.05, 0.5], [0, 0], [-0.15, -0.5]], -1));
  // Rentabilité
  if (f.profitMargin !== null) add('Rentabilité', 'Marge nette', pct(f.profitMargin), band(f.profitMargin, [[0.2, 1], [0.1, 0.5], [0.03, 0], [0, -0.5]], -1));
  if (f.roe !== null) add('Rentabilité', 'Rentabilité des capitaux (ROE)', pct(f.roe), band(f.roe, [[0.2, 1], [0.12, 0.5], [0.05, 0], [0, -0.5]], -1));
  // Santé financière (Yahoo exprime la dette / capitaux propres en %)
  if (f.debtToEquity !== null) add('Santé financière', 'Dette / capitaux propres', `${f2(f.debtToEquity, 0)} %`, band(-f.debtToEquity, [[-50, 1], [-100, 0.5], [-150, 0], [-250, -0.5]], -1));
  if (f.freeCashflow !== null) add('Santé financière', 'Flux de trésorerie disponible', f.freeCashflow > 0 ? 'positif' : 'négatif', f.freeCashflow > 0 ? 0.5 : -1);
  if (f.currentRatio !== null) add('Santé financière', 'Liquidité générale', f2(f.currentRatio), band(f.currentRatio, [[1.5, 0.5], [1, 0]], -0.5));
  // Chaque famille compte autant, quel que soit son nombre de ratios.
  const groups = ['Valorisation', 'Croissance', 'Rentabilité', 'Santé financière']
    .map(g => mean(p.signals.filter(s => s.group === g).map(s => s.score)))
    .filter((v): v is number => v !== null);
  p.parts = ['Valorisation', 'Croissance', 'Rentabilité', 'Santé financière'].map(g => ({ label: g, score: mean(p.signals.filter(s => s.group === g).map(s => s.score)) }));
  p.score = groups.length >= 2 ? mean(groups) : null;
  if (p.score === null) p.note = 'Trop peu de ratios disponibles.';
  return p;
}

// ---- Consensus des analystes ------------------------------------------------------------------------

export function consensusPillar(f: Fundamentals | null, price: number | null): Pillar {
  const p: Pillar = { id: 'consensus', label: 'Consensus analystes', score: null, signals: [] };
  if (!f || !f.analysts || f.analysts < 3 || f.recommendationMean === null) {
    return { ...p, note: f?.analysts ? `Seulement ${f.analysts} analyste(s).` : 'Pas de couverture par les analystes.' };
  }
  // Échelle Yahoo : 1 = achat fort … 5 = vente forte.
  p.signals.push({ name: `Recommandation moyenne (${f.analysts} analystes)`, value: `${f2(f.recommendationMean, 1)} / 5`, score: clamp((3 - f.recommendationMean) / 1.5) });
  if (f.targetMean !== null && price) {
    const up = f.targetMean / price - 1;
    p.signals.push({ name: 'Potentiel vers l’objectif moyen', value: pct(up), score: clamp(up / 0.25) });
  }
  p.score = mean(p.signals.map(s => s.score));
  return p;
}

// ---- Dynamique : révisions, recommandations, surprises, initiés ------------------------------------

export function revisionsPillar(f: Fundamentals | null): Pillar {
  const p: Pillar = { id: 'revisions', label: 'Dynamique (révisions, initiés)', score: null, signals: [] };
  if (!f) return { ...p, note: 'Données indisponibles.' };
  const add = (group: string, name: string, value: string, score: number) => p.signals.push({ group, name, value, score });
  const r = f.epsRevisions;
  if (r) {
    const n = r.up30 + r.down30;
    if (n >= 3) add('Estimations', 'Révisions du BPA sur 30 j', `${r.up30} ↑ · ${r.down30} ↓`, clamp((r.up30 - r.down30) / n));
    const drift = r.drift1y ?? r.drift0y;
    if (drift !== null) add('Estimations', 'BPA attendu vs il y a 90 j', pct(drift), clamp(drift / 0.05));
  }
  const g = f.gradeChanges;
  if (g) {
    if (g.up + g.down > 0) add('Analystes', 'Relèvements / abaissements (90 j)', `${g.up} ↑ · ${g.down} ↓`, clamp((g.up - g.down) / Math.max(2, g.up + g.down)));
    if (g.ptRaised + g.ptLowered >= 2) {
      add('Analystes', 'Objectifs relevés / abaissés (90 j)', `${g.ptRaised} ↑ · ${g.ptLowered} ↓`, clamp((g.ptRaised - g.ptLowered) / (g.ptRaised + g.ptLowered)));
    }
  }
  const t = f.recoTrend;
  if (t?.now != null && t.before != null) {
    // Note plus basse = plus acheteur.
    const d = t.before - t.now;
    add('Analystes', `Recommandation vs il y a ${t.months} mois`, `${f2(t.before, 2)} → ${f2(t.now, 2)}`, clamp(d / 0.25));
  }
  const s = (f.surprises ?? []).slice(-4);
  if (s.length >= 2) {
    const avg = s.reduce((a, b) => a + b, 0) / s.length;
    const beats = s.filter(v => v > 0).length;
    add('Résultats', `Surprises de BPA (${s.length} trimestres)`, `${beats}/${s.length} battus · moy. ${pct(avg)}`, clamp(avg / 0.05) * 0.5 + ((beats / s.length) * 2 - 1) * 0.5);
  }
  const ins = f.insiders;
  if (ins && ins.buys + ins.sells >= 3) {
    // Les ventes des dirigeants sont souvent routinières (rémunération) : leur poids est réduit.
    const net = (ins.buys - ins.sells) / (ins.buys + ins.sells);
    add('Initiés et vendeurs à découvert', 'Dirigeants : achats / ventes (6 mois)', `${ins.buys} / ${ins.sells}`, net > 0 ? net : net * 0.4);
  }
  if (f.shortFloat !== null && f.shortFloat !== undefined) {
    add('Initiés et vendeurs à découvert', 'Vendu à découvert (% du flottant)', pct(f.shortFloat), band(-f.shortFloat, [[-0.03, 0.3], [-0.08, 0], [-0.15, -0.5]], -1));
  }
  p.score = p.signals.length >= 2 ? mean(p.signals.map(x => x.score)) : null;
  if (p.score === null) p.note = 'Peu de données de suivi pour cette valeur (fréquent hors États-Unis).';
  return p;
}

// ---- Actualité de la société ------------------------------------------------------------------------

const ago = (t: number | null) => {
  if (!t) return '';
  const h = (Date.now() / 1000 - t) / 3600;
  return h < 1 ? 'il y a < 1 h' : h < 48 ? `il y a ${Math.round(h)} h` : `il y a ${Math.round(h / 24)} j`;
};

/** Titres les plus marquants (forte note et récents) sous forme de signaux. */
function headlineSignals(s: SentimentSummary, group: string, max: number): Signal[] {
  const now = Date.now() / 1000;
  // Impact = intensité du titre × crédibilité, atténuée avec l'âge (un jour divise par deux).
  const impact = (n: SentimentSummary['items'][number]) => (Math.abs(n.score) * n.weight) / (1 + (now - (n.time ?? now - 7 * 86400)) / 86400);
  return [...s.items]
    .filter(n => Math.abs(n.score) >= 0.05)
    .sort((a, b) => impact(b) - impact(a))
    .slice(0, max)
    .map(n => ({
      group, name: n.title, score: n.score, link: n.link,
      value: [n.source && n.source !== n.publisher ? `${n.publisher} (${n.source})` : n.publisher, ago(n.time), ...n.flags.map(f => `poids réduit : ${f}`)]
        .filter(Boolean).join(' · '),
    }));
}

export function newsPillar(s: SentimentSummary | null): Pillar {
  const p: Pillar = { id: 'news', label: 'Actualité de la société', score: null, signals: [] };
  if (!s) return { ...p, note: 'Actualité indisponible.' };
  p.signals.push({ group: 'Synthèse', name: 'Titres analysés (7 j)', value: `${s.total} · ${s.positive} positifs · ${s.negative} négatifs`, score: s.score ?? 0 });
  p.signals.push({ group: 'Synthèse', name: 'Titres des dernières 24 h', value: String(s.last24h), score: 0, info: true });
  p.signals.push({ group: 'Synthèse', name: 'Sources', value: s.sources.slice(0, 4).map(x => `${x.name} ${x.n}`).join(' · ') + (s.sources.length > 4 ? ` · +${s.sources.length - 4}` : ''), score: 0, info: true });
  // Garde-fous : ce qui a été minoré, et de combien la note a été ramenée vers 0 faute de preuves.
  p.signals.push({ group: 'Garde-fous', name: 'Communiqués des sociétés (poids ½)', value: String(s.pressReleases), score: 0, info: true });
  p.signals.push({ group: 'Garde-fous', name: 'Titres d’opinion ou d’accroche (poids ½)', value: String(s.opinions), score: 0, info: true });
  p.signals.push({ group: 'Garde-fous', name: 'Titres ne citant pas la société (poids ½)', value: String(s.offTopic), score: 0, info: true });
  if (s.raw !== null) {
    p.signals.push({ group: 'Garde-fous', name: 'Solidité des preuves', value: `note brute ${f2(s.raw)} × ${Math.round(s.confidence * 100)} %`, score: 0, info: true });
  }
  p.signals.push(...headlineSignals(s, 'Titres les plus marquants', 8));
  p.score = s.score;
  if (p.score === null) p.note = 'Trop peu de titres porteurs d’une opinion pour conclure.';
  else p.note = 'Titres de presse notés par mots-clés (français et anglais), pondérés par fraîcheur et crédibilité : communiqués, accroches et titres hors sujet comptent pour moitié.';
  return p;
}

// ---- Contexte de marché et actualité mondiale -----------------------------------------------------------

/** Participation : part des actions d'une zone au-dessus de leurs moyennes mobiles (0…1). */
export interface Breadth {
  above200: number | null;
  above50: number | null;
  /** Nombre d'actions prises en compte. */
  n: number;
}

/** Part des actions au-dessus de leurs MM 200 et 50 jours, à partir des cotations (cours, ma50, ma200). */
export function breadthOf(list: { price: number; ma50: number | null; ma200: number | null }[]): Breadth | null {
  const with200 = list.filter(s => s.ma200), with50 = list.filter(s => s.ma50);
  if (with200.length < 20) return null;
  return {
    above200: with200.filter(s => s.price > s.ma200!).length / with200.length,
    above50: with50.length >= 20 ? with50.filter(s => s.price > s.ma50!).length / with50.length : null,
    n: with200.length,
  };
}

/** Familles du climat de marché : chacune compte autant, quel que soit son nombre de signaux. */
export const MACRO_GROUPS = ['Peur', 'Tendance de l’indice', 'Participation'] as const;

/**
 * Contexte de marché : peur (VIX), tendance de l'indice de référence (écarts gradués aux moyennes mobiles,
 * performance 1 mois, distance au plus haut 52 semaines), participation (part des actions au-dessus de leurs
 * moyennes mobiles, si fournie), puis actualité mondiale. Note = 65 % marché + 35 % actualité.
 */
export function macroPillar(vix: Candle[], bench: Candle[], benchLabel: string, world: SentimentSummary | null, breadth: Breadth | null = null): Pillar {
  const p: Pillar = { id: 'macro', label: 'Contexte mondial', score: null, signals: [] };
  const add = (group: string, name: string, value: string, score: number) => p.signals.push({ group, name, value, score });
  if (vix.length > 20) {
    const v = vix.at(-1)!.c;
    // Peur faible = environnement porteur ; panique (> 30) = prudence. Le VIX mesure la peur sur le marché américain
    // (son équivalent européen, le VSTOXX, n'est pas disponible gratuitement) : il sert aux deux zones.
    add('Peur', 'VIX (peur, marché US)', f2(v, 1), band(-v, [[-15, 1], [-20, 0.5], [-25, 0], [-30, -0.5]], -1));
    const m20 = last(sma(vix.map(c => c.c), 20));
    if (m20 !== null) add('Peur', 'VIX vs sa moyenne 20 j', pct(v / m20 - 1), clamp(-(v / m20 - 1) / 0.25));
  }
  if (bench.length > 60) {
    const closes = bench.map(c => c.c), price = closes.at(-1)!;
    const m200 = last(sma(closes, 200)), m50 = last(sma(closes, 50));
    // Écarts gradués : +0,6 % au-dessus de la MM 200 ≈ +0,1 ; +6 % ou plus = +1 (et symétrique en dessous).
    if (m200 !== null) add('Tendance de l’indice', `${benchLabel} / MM 200 j`, pct(price / m200 - 1), clamp((price / m200 - 1) / 0.06));
    if (m50 !== null) add('Tendance de l’indice', `${benchLabel} / MM 50 j`, pct(price / m50 - 1), clamp((price / m50 - 1) / 0.04));
    if (closes.length > 21) {
      const perf = price / closes[closes.length - 22] - 1;
      add('Tendance de l’indice', `${benchLabel} sur 1 mois`, pct(perf), clamp(perf / 0.05));
    }
    // Distance au plus haut 52 semaines : près du sommet = +0,5 ; −5 % = 0 ; −10 % (correction) = −0,5 ; −15 % et plus = −1.
    const high = Math.max(...bench.slice(-252).map(c => c.h));
    const dd = price / high - 1;
    add('Tendance de l’indice', `${benchLabel} vs plus haut 52 sem.`, pct(dd), clamp(0.5 + dd / 0.1));
  }
  if (breadth) {
    // Participation : 75 % des actions au-dessus de leur moyenne = +1 ; 50 % = 0 ; 25 % = −1.
    const share = (v: number) => clamp((v - 0.5) / 0.25);
    if (breadth.above200 !== null) add('Participation', `Actions au-dessus de leur MM 200 j (${breadth.n})`, pct(breadth.above200, 0), share(breadth.above200));
    if (breadth.above50 !== null) add('Participation', 'Actions au-dessus de leur MM 50 j', pct(breadth.above50, 0), share(breadth.above50));
  }
  p.parts = MACRO_GROUPS.map(g => ({ label: g, score: mean(p.signals.filter(s => s.group === g).map(s => s.score)) }));
  const market = mean(p.parts.map(x => x.score).filter((v): v is number => v !== null));
  if (world) {
    add('Actualité mondiale', 'Climat de l’actualité économique', `${world.total} titres · ${world.positive} positifs · ${world.negative} négatifs`, world.score ?? 0);
    p.signals.push(...headlineSignals(world, 'Titres mondiaux marquants', 6));
  }
  p.parts.push({ label: 'Marché (moyenne des familles)', score: market }, { label: 'Actualité mondiale', score: world?.score ?? null });
  // Le marché (mesuré) pèse plus que l'actualité (interprétée par mots-clés).
  p.score = market !== null && world?.score != null ? market * 0.65 + world.score * 0.35 : market ?? world?.score ?? null;
  if (p.score === null) p.note = 'Contexte de marché indisponible.';
  return p;
}

// ---- Qualité d'un ETF -----------------------------------------------------------------------------

export function fundPillar(f: Fundamentals | null, daily: Candle[]): Pillar {
  const p: Pillar = { id: 'fund', label: 'Qualité du fonds', score: null, signals: [] };
  if (f?.expenseRatio !== null && f?.expenseRatio !== undefined) {
    p.signals.push({ name: 'Frais courants (TER)', value: pct(f.expenseRatio, 2), score: band(-f.expenseRatio, [[-0.002, 1], [-0.004, 0.5], [-0.007, 0], [-0.01, -0.5]], -1) });
  }
  if (f?.totalAssets) {
    p.signals.push({ name: 'Encours', value: compact(f.totalAssets), score: band(f.totalAssets, [[1e9, 1], [3e8, 0.5], [1e8, 0]], -1) });
  }
  const recent = daily.slice(-20);
  if (recent.length >= 10) {
    const value = recent.reduce((s, c) => s + c.c * c.v, 0) / recent.length;
    p.signals.push({ name: 'Volume échangé / jour', value: compact(value), score: band(value, [[1e7, 1], [1e6, 0.5], [1e5, 0]], -1) });
  }
  if (f?.threeYearReturn !== null && f?.threeYearReturn !== undefined) {
    p.signals.push({ name: 'Rendement annualisé 3 ans', value: pct(f.threeYearReturn), score: band(f.threeYearReturn, [[0.1, 1], [0.05, 0.5], [0, 0]], -0.5) });
  }
  p.score = p.signals.length >= 2 ? mean(p.signals.map(s => s.score)) : null;
  if (p.score === null) p.note = 'Caractéristiques du fonds indisponibles.';
  return p;
}

const compact = (v: number) => new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 }).format(v);

// ---- Risque (informatif, hors note) ---------------------------------------------------------------

export interface Risk {
  /** Volatilité annualisée (écart-type des rendements journaliers × √252). */
  volatility: number | null;
  /** Plus forte baisse sur 1 an. */
  maxDrawdown: number | null;
  /** ATR 14 jours en % du cours : amplitude journalière typique. */
  atrPct: number | null;
  level: 'Faible' | 'Modéré' | 'Élevé' | null;
}

export function riskProfile(daily: Candle[]): Risk {
  const year = daily.slice(-253);
  if (year.length < 30) return { volatility: null, maxDrawdown: null, atrPct: null, level: null };
  const rets = year.slice(1).map((c, i) => Math.log(c.c / year[i].c));
  const m = rets.reduce((s, r) => s + r, 0) / rets.length;
  const vol = Math.sqrt(rets.reduce((s, r) => s + (r - m) ** 2, 0) / (rets.length - 1)) * Math.sqrt(252);
  let peak = -Infinity, dd = 0;
  for (const c of year) { peak = Math.max(peak, c.c); dd = Math.min(dd, c.c / peak - 1); }
  const a = last(atr(daily, 14));
  return {
    volatility: vol,
    maxDrawdown: dd,
    atrPct: a !== null ? a / daily.at(-1)!.c : null,
    level: vol < 0.2 ? 'Faible' : vol < 0.35 ? 'Modéré' : 'Élevé',
  };
}

// ---- Assemblage des piliers (panneau Trading et Hall of Targets v2) --------------------------------

export type InstrumentKind = 'equity' | 'etf' | 'other';

export function kindOf(f: Fundamentals | null): InstrumentKind {
  const t = f?.type ?? '';
  return t === 'ETF' || t === 'MUTUALFUND' ? 'etf' : t === 'EQUITY' ? 'equity' : 'other';
}

export interface PillarInputs {
  symbol: string;
  /** Bougies de la notation technique (unité de temps affichée, ou journalier). */
  candles: Candle[];
  techLabel: string;
  daily: Candle[];
  fund: Fundamentals | null;
  price: number | null;
  /** Indice de référence (journalier) et son libellé. */
  bench: Candle[];
  benchSymbol: string;
  benchLabel: string;
  vix: Candle[];
  stockNews: SentimentSummary | null;
  worldNews: SentimentSummary | null;
  /** Participation de la zone (Hall of Targets), facultative. */
  breadth?: Breadth | null;
  /** Type forcé (sinon déduit des fondamentaux). */
  kind?: InstrumentKind;
  /** Opérations des élus du Congrès sur ce symbole (null : données indisponibles ; absent : pilier non calculé). */
  congress?: CongressTrade[] | null;
}

/** Action américaine (cotée sans suffixe de place) : seule concernée par les déclarations du Congrès. */
export const isUsStock = (symbol: string) => !symbol.includes('.') && !symbol.startsWith('^') && !symbol.includes('=');

/** Liste des piliers applicables à un titre, dans l'ordre d'affichage. */
export function buildPillars(x: PillarInputs): Pillar[] {
  const kind = x.kind ?? kindOf(x.fund);
  // Un indice n'a pas de force relative face à lui-même.
  const relBench = x.benchSymbol === x.symbol ? [] : x.bench;
  const list: Pillar[] = [technicalPillar(x.candles, x.techLabel), trendPillar(x.daily, relBench, x.benchLabel)];
  if (kind === 'equity') {
    list.push(fundamentalsPillar(x.fund), consensusPillar(x.fund, x.price), revisionsPillar(x.fund), newsPillar(x.stockNews));
    if (x.congress !== undefined && isUsStock(x.symbol)) list.push(congressPillar(x.congress));
  } else if (kind === 'etf') list.push(fundPillar(x.fund, x.daily));
  list.push(macroPillar(x.vix, x.bench, x.benchLabel, x.worldNews, x.breadth ?? null));
  return list;
}

// ---- Synthèse -------------------------------------------------------------------------------------

export const WEIGHTS: Record<Horizon, Record<PillarId, number>> = {
  intraday: { technical: 0.45, trend: 0.15, fundamentals: 0.03, consensus: 0.03, fund: 0.03, revisions: 0.04, news: 0.15, macro: 0.12, congress: 0.02 },
  swing: { technical: 0.22, trend: 0.2, fundamentals: 0.1, consensus: 0.1, fund: 0.1, revisions: 0.15, news: 0.1, macro: 0.1, congress: 0.05 },
  long: { technical: 0.05, trend: 0.15, fundamentals: 0.3, consensus: 0.12, fund: 0.3, revisions: 0.18, news: 0.05, macro: 0.1, congress: 0.05 },
};

export type Confidence = 'Élevée' | 'Moyenne' | 'Faible';

export const HORIZON_LABELS: Record<Horizon, string> = { intraday: 'Intraday', swing: 'Swing', long: 'Long terme' };

export interface Synthesis {
  score: number;
  verdict: Verdict;
  /** Poids effectifs (renormalisés sur les piliers disponibles). */
  weights: Partial<Record<PillarId, number>>;
  /** Piliers allant dans le sens du verdict / piliers disponibles. */
  agreement: { with: number; total: number };
  /** Part du poids théorique couverte par des piliers disponibles (0…1). */
  coverage: number;
  confidence: Confidence;
  /** Verdict « fort » ramené à achat / vente faute de consensus ou de données. */
  capped: string | null;
}

export function synthesize(pillars: Pillar[], horizon: Horizon): Synthesis | null {
  const avail = pillars.filter(p => p.score !== null);
  if (!avail.length) return null;
  const total = avail.reduce((s, p) => s + WEIGHTS[horizon][p.id], 0);
  // Un pilier facultatif sans note (aucun événement) n'est pas une donnée manquante.
  const expected = pillars.filter(p => !p.optional || p.score !== null).reduce((s, p) => s + WEIGHTS[horizon][p.id], 0);
  const weights: Partial<Record<PillarId, number>> = {};
  let score = 0;
  for (const p of avail) {
    const w = WEIGHTS[horizon][p.id] / total;
    weights[p.id] = w;
    score += w * p.score!;
  }
  let verdict = verdictOf(score);
  const dir = Math.sign(verdict === 'NEUTRAL' ? 0 : score);
  const agree = avail.filter(p => (dir === 0 ? Math.abs(p.score!) <= 0.1 : Math.sign(p.score!) === dir && Math.abs(p.score!) > 0.1)).length;
  // Piliers qui contredisent franchement le sens du score.
  const against = avail.filter(p => dir !== 0 && Math.sign(p.score!) === -dir && Math.abs(p.score!) > 0.25).length;
  const coverage = expected ? total / expected : 0;
  const ratio = agree / avail.length;

  // Garde-fous : un signal « fort » doit être large (majorité de piliers d'accord), peu contesté et bien documenté.
  let capped: string | null = null;
  if (verdict === 'STRONG_BUY' || verdict === 'STRONG_SELL') {
    const why = ratio < 0.5 ? 'moins de la moitié des piliers vont dans ce sens'
      : against >= 2 ? `${against} piliers indiquent nettement l’inverse`
      : coverage < 0.6 ? 'trop de données manquantes'
      : null;
    if (why) {
      verdict = verdict === 'STRONG_BUY' ? 'BUY' : 'SELL';
      capped = `Ramené à « ${VERDICT_LABELS[verdict]} » : ${why}.`;
    }
  }
  const confidence: Confidence = coverage >= 0.8 && ratio >= 0.6 && against === 0 ? 'Élevée' : coverage >= 0.6 && ratio >= 0.4 ? 'Moyenne' : 'Faible';
  return { score, verdict, weights, agreement: { with: agree, total: avail.length }, coverage, confidence, capped };
}

/** Horizon par défaut selon l'unité de temps du graphique. */
export const horizonFor = (interval: string): Horizon => (/m$|h$/.test(interval) ? 'intraday' : interval === '1d' ? 'swing' : 'long');
