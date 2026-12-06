// Simulation de portefeuille (scripts/simulation.ts) : format du fichier simulation/portefeuille.json,
// lu par la page Tools → Simulation de portefeuille.

import type { PillarId } from './analysis';

export type SimZone = 'us' | 'eu';

export const SIM_ZONES: Record<SimZone, { label: string; index: string; indexLabel: string }> = {
  us: { label: 'S&P 500 + Nasdaq 100', index: '^GSPC', indexLabel: 'S&P 500' },
  eu: { label: 'Europe (STOXX 600)', index: '^STOXX', indexLabel: 'STOXX 600' },
};

/** Sortie d'une ligne (vente simulée). */
export interface SimExit {
  date: string;
  quoteDate: string;
  price: number;
  fxEur: number;
  reason: string;
  /** Note complète au moment de la vente (−1…+1), null si l'analyse a échoué. */
  score: number | null;
  /** Notes des piliers et variations qui ont déclenché la vente (apprentissage). */
  pillars?: Partial<Record<PillarId, number | null>>;
  move?: { day: number | null; week: number | null; sinceBuy: number };
}

/** Ligne achetée (une action), éventuellement revendue. */
export interface SimLot {
  id: string;
  symbol: string;
  name: string;
  zone: SimZone;
  currency: string;
  qty: number;
  /** Jour de la simulation et séance du cours utilisé (AAAA-MM-JJ). */
  date: string;
  quoteDate: string;
  price: number;
  /** Euros pour une unité de devise au moment de l'achat. */
  fxEur: number;
  indexAt: number;
  score: number;
  rank: number;
  confidence: string;
  /** Notes des piliers et note rapide à l'achat (apprentissage). */
  pillars?: Partial<Record<PillarId, number | null>>;
  quick?: number | null;
  /** Nouvelles règles : signaux en attente de confirmation au passage suivant. */
  flags?: SimFlags;
  exit?: SimExit;
}

export interface SimRun {
  date: string;
  analysed: number;
  failed: number;
  bought: string[];
  sold: string[];
  investedEur: number;
  valueEur: number;
  realizedEur: number;
}

/** Ligne détenue, valorisée au dernier cours. */
export interface SimPosition {
  id: string;
  symbol: string;
  name: string;
  zone: SimZone;
  currency: string;
  qty: number;
  date: string;
  quoteDate: string;
  price: number;
  priceNow: number;
  costEur: number;
  valueEur: number;
  perf: number;
  perfEur: number;
  /** Indice de la zone sur la même période. */
  indexPerf: number | null;
  score: number;
  nowScore: number | null;
  /** Rang dans le top 10 du jour (0 = premier), −1 hors du top 10. */
  inTop: number;
  /** Alerte du jour (chute violente conservée, analyse indisponible…). */
  watch: string | null;
}

/** Ligne revendue. */
export interface SimClosed {
  id: string;
  symbol: string;
  name: string;
  zone: SimZone;
  currency: string;
  qty: number;
  buyDate: string;
  buyPrice: number;
  sellDate: string;
  sellPrice: number;
  gainEur: number;
  perf: number;
  perfEur: number;
  reason: string;
}

/** Opération du journal. */
export interface SimTrade {
  date: string;
  quoteDate: string;
  side: 'buy' | 'sell';
  symbol: string;
  name: string;
  zone: SimZone;
  currency: string;
  qty: number;
  price: number;
  amountEur: number;
  /** Achat : rang et note ; vente : raison et plus-value. */
  note: string;
  gainEur?: number;
}

/** Point de la courbe journalière (séances de bourse). */
export interface SimPoint {
  date: string;
  investedEur: number;
  valueEur: number;
  realizedEur: number;
  /** Plus-value totale : latente + réalisée. */
  gainEur: number;
}

export interface SimPeriod {
  id: string;
  label: string;
  /** Début réel de la fenêtre (le début de la simulation si elle est plus courte). */
  from: string;
  partial: boolean;
  gainEur: number;
  /** Plus-value rapportée au capital investi moyen sur la fenêtre. */
  pct: number | null;
  index: Record<SimZone, number | null>;
}

export interface SimTop {
  symbol: string;
  name: string;
  currency: string;
  price: number;
  score: number;
  verdict: string;
  confidence: string;
  pros: string[];
  cons: string[];
}

export interface SimSnapshot {
  updatedAt: string;
  universe: number;
  investedEur: number;
  valueEur: number;
  realizedEur: number;
  positions: SimPosition[];
  closed: SimClosed[];
  journal: SimTrade[];
  history: SimPoint[];
  periods: SimPeriod[];
  top: Record<SimZone, SimTop[]>;
  rules: string[];
}

/** Jeu de règles de vente : « a » = règles actuelles, « b » = nouvelles règles (portefeuille parallèle). */
export type SimVariant = 'a' | 'b';
export const SIM_VARIANTS: Record<SimVariant, { label: string; hint: string }> = {
  a: { label: 'Règles actuelles', hint: 'vente confirmée, piège potentiel, chute violente en % fixes' },
  b: { label: 'Nouvelles règles', hint: 'stops sur volatilité, stop suiveur, chute avec ou sans nouvelle, confirmation, stop temps' },
};

/** Signaux en attente (nouvelles règles) : dégradation de l'analyse à confirmer, chute brutale à revoir. */
export interface SimFlags {
  signal?: { date: string; reason: string };
  shock?: { date: string; price: number; score: number };
}

/** Portefeuille parallèle des nouvelles règles : mêmes achats, autres ventes. */
export interface SimBook {
  createdAt: string;
  lots: SimLot[];
  runs: SimRun[];
  snapshot?: SimSnapshot;
}

export interface SimState {
  createdAt: string;
  lots: SimLot[];
  runs: SimRun[];
  snapshot?: SimSnapshot;
  b?: SimBook;
}

/** Fenêtres de plus-value (jours calendaires ; 1 jour = séance précédente). */
export const SIM_PERIODS: { id: string; label: string; days: number }[] = [
  { id: '1d', label: '1 jour', days: 1 },
  { id: '1m', label: '1 mois', days: 30 },
  { id: '3m', label: '3 mois', days: 91 },
  { id: '6m', label: '6 mois', days: 182 },
  { id: '1y', label: '1 an', days: 365 },
];

/**
 * Plus-value d'une fenêtre : variation de la plus-value totale (latente + réalisée) entre le dernier point
 * antérieur au début de la fenêtre et le dernier point, rapportée au capital investi moyen sur la fenêtre.
 */
export function periodGain(history: SimPoint[], days: number): { from: string; partial: boolean; gainEur: number; pct: number | null } | null {
  if (!history.length) return null;
  const end = history[history.length - 1];
  let startIdx: number;
  let partial = false;
  if (days === 1) {
    startIdx = Math.max(0, history.length - 2);
    partial = history.length < 2;
  } else {
    const limit = new Date(Date.parse(end.date + 'T12:00:00Z') - days * 86400000).toISOString().slice(0, 10);
    startIdx = -1;
    for (let i = history.length - 1; i >= 0 && startIdx < 0; i--) if (history[i].date <= limit) startIdx = i;
    if (startIdx < 0) {
      startIdx = 0;
      partial = true;
    }
  }
  const start = history[startIdx];
  const window = history.slice(startIdx + 1);
  const avg = window.length ? window.reduce((s, p) => s + p.investedEur, 0) / window.length : end.investedEur;
  const gainEur = end.gainEur - start.gainEur;
  return { from: start.date, partial, gainEur, pct: avg > 0 ? gainEur / avg : null };
}

/** Règle de vente : renvoie la raison de vendre, ou null pour conserver (avec une éventuelle alerte). */
export function sellDecision(x: {
  /** Note complète du jour et confiance, null si l'analyse a échoué. */
  score: number | null;
  confidence: string | null;
  /** Raison « piège potentiel » (trapReason), null sinon. */
  trap: string | null;
  /** Variations : dernière séance, 5 séances, depuis l'achat (fractions). */
  day: number | null;
  week: number | null;
  sinceBuy: number;
}): { sell: string | null; watch: string | null } {
  if (x.score === null) return { sell: null, watch: 'analyse indisponible ce jour : conservée' };
  const n = Math.round((x.score + 1) * 50);
  // « Ventes confirmées » du Hall of Targets : note complète < 45/100, confiance au moins moyenne.
  if (x.score < -0.1 && x.confidence !== 'Faible') return { sell: `Vente confirmée (note ${n}/100)`, watch: null };
  if (x.trap) return { sell: `Piège potentiel : ${x.trap}`, watch: null };
  const drops: string[] = [];
  if (x.day !== null && x.day <= -0.07) drops.push(`${fmt(x.day)} sur la séance`);
  if (x.week !== null && x.week <= -0.12) drops.push(`${fmt(x.week)} sur 5 séances`);
  if (x.sinceBuy <= -0.15) drops.push(`${fmt(x.sinceBuy)} depuis l'achat`);
  if (drops.length) {
    // Chute violente : vendue si l'algorithme ne la voit plus à l'achat (note ≤ 55/100).
    if (x.score <= 0.1) return { sell: `Chute violente (${drops.join(', ')}) et note tombée à ${n}/100`, watch: null };
    return { sell: null, watch: `chute violente (${drops.join(', ')}) mais note toujours à l'achat (${n}/100) : conservée` };
  }
  return { sell: null, watch: null };
}

const fmt = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(1).replace('.', ',')} %`;

/** Volatilité : moyenne des vraies amplitudes (ATR) des `n` dernières séances, en unités de prix. */
export function atr(candles: { h: number; l: number; c: number }[], n = 14): number | null {
  if (candles.length < n + 1) return null;
  let sum = 0;
  for (let i = candles.length - n; i < candles.length; i++) {
    const x = candles[i], prev = candles[i - 1].c;
    sum += Math.max(x.h - x.l, Math.abs(x.h - prev), Math.abs(x.l - prev));
  }
  return sum / n;
}

/** Pire recul de la plus-value totale (€) : plus forte baisse depuis un sommet de la courbe. */
export function maxDrawdown(history: SimPoint[]): number {
  let peak = -Infinity, worst = 0;
  for (const p of history) {
    peak = Math.max(peak, p.gainEur);
    worst = Math.min(worst, p.gainEur - peak);
  }
  return worst;
}

/** Seuils des nouvelles règles (multiples de la volatilité ATR 14 séances, notes en −1…+1). */
export const V2 = {
  catastrophe: -0.25, catastropheAtr: 4, initialAtr: 2.5, initialMaxScore: 0.2, trailArmAtr: 1, trailAtr: 3,
  shockAtr: 3, shockVsIndex: -0.04, badNews: -0.15, dropScore: 0.4, dropMaxScore: 0, timeSessions: 40,
};

/**
 * Nouvelles règles de vente (portefeuille parallèle), évaluées dans l'ordre :
 *  A. protection du capital : stop catastrophe, stop suiveur (une fois en gain), stop initial sur volatilité ;
 *  B. chute brutale (≥ 3 × la volatilité et 4 points de moins que l'indice) : vendue si l'actualité ou les prévisions
 *     sont négatives (la baisse tend à se prolonger), sinon revue à la séance suivante (rebond attendu) ;
 *  C. dégradation de l'analyse (vente confirmée, piège, note en forte baisse) confirmée sur deux passages ;
 *  D. stop temps : 40 séances, hors du top 10 et en retard sur l'indice.
 */
export function sellDecisionV2(x: {
  today: string;
  score: number | null;
  confidence: string | null;
  trap: string | null;
  buyScore: number;
  price: number;
  buyPrice: number;
  /** Volatilité (ATR) en unités de prix, null si inconnue (2 % du cours). */
  atr: number | null;
  /** Plus haut cours de clôture depuis l'achat. */
  high: number;
  day: number | null;
  indexDay: number | null;
  /** Pilier actualité ou révisions ≤ −0,15. */
  newsBad: boolean;
  /** Séances depuis l'achat. */
  held: number;
  inTop: boolean;
  /** Performance en euros moins celle de l'indice de la zone, depuis l'achat. */
  relPerf: number | null;
  flags?: SimFlags;
}): { sell: string | null; watch: string | null; flags: SimFlags } {
  const prev = x.flags ?? {};
  if (x.score === null) return { sell: null, watch: 'analyse indisponible ce jour : conservée', flags: prev };
  const score = x.score;
  const n = Math.round((score + 1) * 50);
  const vol = x.atr && x.atr > 0 ? x.atr : x.price * 0.02;
  const since = x.price / x.buyPrice - 1;
  const sell = (reason: string) => ({ sell: reason, watch: null, flags: {} });
  const flags: SimFlags = {};
  const watches: string[] = [];

  // A. Protection du capital.
  if (since <= V2.catastrophe || x.price <= x.buyPrice - V2.catastropheAtr * vol) return sell(`Stop catastrophe (${fmt(since)} depuis l'achat)`);
  const high = Math.max(x.high, x.buyPrice);
  if (high - x.buyPrice >= V2.trailArmAtr * vol && x.price <= high - V2.trailAtr * vol) {
    return sell(`Stop suiveur : ${fmt(x.price / high - 1)} sous le plus haut depuis l'achat (3 × volatilité), ${fmt(since)} depuis l'achat`);
  }
  if (x.price <= x.buyPrice - V2.initialAtr * vol) {
    if (score <= V2.initialMaxScore) return sell(`Stop initial (${fmt(since)}, 2,5 × volatilité) et note ${n}/100`);
    watches.push(`sous le stop initial (${fmt(since)}) mais note ${n}/100 : conservée`);
  }

  // B. Chute brutale : avec ou sans mauvaise nouvelle.
  const shock = x.day !== null && x.day <= -V2.shockAtr * (vol / x.price) && (x.indexDay === null || x.day - x.indexDay <= V2.shockVsIndex);
  if (shock) {
    if (x.newsBad) return sell(`Chute brutale (${fmt(x.day!)} sur la séance) avec actualité ou prévisions négatives`);
    watches.push(`chute brutale sans mauvaise nouvelle (${fmt(x.day!)}) : rebond attendu, revue à la prochaine séance`);
    flags.shock = prev.shock?.date === x.today ? prev.shock : { date: x.today, price: x.price, score };
  } else if (prev.shock) {
    if (prev.shock.date < x.today) {
      if (x.price <= prev.shock.price && score < prev.shock.score) return sell(`Pas de rebond après la chute brutale et note en baisse (${n}/100)`);
    } else flags.shock = prev.shock;
  }

  // C. Dégradation de l'analyse, confirmée sur deux passages.
  let reason: string | null = null;
  if (score < -0.1 && x.confidence !== 'Faible') reason = `Vente confirmée (note ${n}/100)`;
  else if (x.trap) reason = `Piège potentiel : ${x.trap}`;
  else if (x.buyScore - score >= V2.dropScore && score <= V2.dropMaxScore) {
    reason = `Note en forte baisse (${Math.round((x.buyScore + 1) * 50)} → ${n}/100)`;
  }
  if (reason) {
    if (prev.signal && prev.signal.date < x.today) return sell(`${reason}, confirmé sur 2 passages`);
    flags.signal = prev.signal ?? { date: x.today, reason };
    watches.push(`${reason.charAt(0).toLowerCase()}${reason.slice(1)} : à confirmer au prochain passage`);
  }

  // D. Stop temps.
  if (x.held >= V2.timeSessions && !x.inTop && x.relPerf !== null && x.relPerf < 0) {
    return sell(`Stop temps : ${x.held} séances, hors du top 10 et ${fmt(x.relPerf)} par rapport à l'indice`);
  }
  return { sell: null, watch: watches.join(' · ') || null, flags };
}
