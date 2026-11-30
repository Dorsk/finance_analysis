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
// Les seuils fondamentaux sont absolus (pas de comparaison sectorielle) : à interpréter avec le secteur.

import {
  Candle, adx, atr, awesome, cci, ema, hma, ichimoku, macd, momentum, rsi, sma, stochRsi, stochastic, ultimate, vwma, williamsR,
} from './indicators';

export type Verdict = 'STRONG_BUY' | 'BUY' | 'NEUTRAL' | 'SELL' | 'STRONG_SELL';
export type Horizon = 'intraday' | 'swing' | 'long';
export type PillarId = 'technical' | 'trend' | 'fundamentals' | 'consensus' | 'fund';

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
}

const clamp = (v: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));
const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const last = <T>(xs: (T | null)[], back = 0): T | null => xs[xs.length - 1 - back] ?? null;
const f2 = (v: number | null | undefined, d = 2) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : v.toFixed(d).replace('.', ','));
const pct = (v: number | null | undefined, d = 1) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : `${(v * 100).toFixed(d).replace('.', ',')} %`);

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

export function trendPillar(daily: Candle[]): Pillar {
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

const compact = (v: number) => new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(v);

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

// ---- Synthèse -------------------------------------------------------------------------------------

export const WEIGHTS: Record<Horizon, Record<PillarId, number>> = {
  intraday: { technical: 0.65, trend: 0.25, fundamentals: 0.05, consensus: 0.05, fund: 0.05 },
  swing: { technical: 0.4, trend: 0.3, fundamentals: 0.15, consensus: 0.15, fund: 0.15 },
  long: { technical: 0.1, trend: 0.25, fundamentals: 0.4, consensus: 0.25, fund: 0.4 },
};

export const HORIZON_LABELS: Record<Horizon, string> = { intraday: 'Intraday', swing: 'Swing', long: 'Long terme' };

export interface Synthesis {
  score: number;
  verdict: Verdict;
  /** Poids effectifs (renormalisés sur les piliers disponibles). */
  weights: Partial<Record<PillarId, number>>;
  /** Piliers allant dans le sens du verdict / piliers disponibles. */
  agreement: { with: number; total: number };
}

export function synthesize(pillars: Pillar[], horizon: Horizon): Synthesis | null {
  const avail = pillars.filter(p => p.score !== null);
  if (!avail.length) return null;
  const total = avail.reduce((s, p) => s + WEIGHTS[horizon][p.id], 0);
  const weights: Partial<Record<PillarId, number>> = {};
  let score = 0;
  for (const p of avail) {
    const w = WEIGHTS[horizon][p.id] / total;
    weights[p.id] = w;
    score += w * p.score!;
  }
  const verdict = verdictOf(score);
  const dir = Math.sign(verdict === 'NEUTRAL' ? 0 : score);
  const agree = avail.filter(p => (dir === 0 ? Math.abs(p.score!) <= 0.1 : Math.sign(p.score!) === dir && Math.abs(p.score!) > 0.1)).length;
  return { score, verdict, weights, agreement: { with: agree, total: avail.length } };
}

/** Horizon par défaut selon l'unité de temps du graphique. */
export const horizonFor = (interval: string): Horizon => (/m$|h$/.test(interval) ? 'intraday' : interval === '1d' ? 'swing' : 'long');
