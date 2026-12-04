// Opérations boursières des élus du Congrès américain (STOCK Act) : statistiques par action et par élu, pilier de notation.
//
// Méthode du pilier « Congrès américain » (actions américaines seulement) :
//  - opérations sur actions (hors options) réalisées dans les 90 derniers jours ;
//  - poids d'une opération = taille × fraîcheur : taille = 1 + log10(milieu de tranche / 8 000 $) (1 à ~4),
//    fraîcheur = 1 / (1 + âge en jours / 45) ;
//  - solde = (achats − ventes) / (achats + ventes), pondérés ; un solde vendeur compte pour moitié
//    (ventes souvent personnelles : impôts, diversification, achat immobilier…) ;
//  - rappel vers 0 quand peu d'élus sont concernés : × n / (n + 2), n = nombre d'élus différents.
// Les études récentes ne montrent pas de surperformance moyenne des élus : le pilier a un petit poids.

import { DECIMAL, LOCALE } from '../i18n/i18n';
import type { Pillar, Signal } from './analysis';

export type CongressSide = 'buy' | 'sell' | 'exchange' | 'other';

export interface CongressTrade {
  member: string;
  chamber: 'house' | 'senate';
  party: 'D' | 'R' | 'I' | '?';
  state: string;
  /** Date de l'opération et de sa déclaration (AAAA-MM-JJ). */
  tx: string;
  filed: string;
  /** Jours entre opération et déclaration ; au-delà de 45, déclaration en retard. */
  delay: number | null;
  late: boolean;
  /** Symbole Yahoo, null pour les obligations, fonds, bons du Trésor… */
  ticker: string | null;
  asset: string;
  security: string;
  side: CongressSide;
  partial: boolean;
  min: number | null;
  max: number | null;
  url: string | null;
}

export interface CongressData {
  updatedAt: string;
  source: string;
  license: string;
  stale?: boolean;
  trades: CongressTrade[];
}

/** Achat d'un élu valorisé au dernier cours (meilleurs traders). */
export interface LeaderTrade {
  ticker: string;
  asset: string;
  tx: string;
  filed: string;
  min: number | null;
  max: number | null;
  mid: number;
  priceAt: number;
  priceNow: number;
  /** Variation depuis l'achat, et celle du S&P 500 sur la même période. */
  ret: number;
  bench: number | null;
  url: string | null;
}

export interface Leader {
  member: string;
  party: CongressTrade['party'];
  state: string;
  chamber: CongressTrade['chamber'];
  buys: number;
  invested: number;
  gain: number;
  perf: number;
  benchPerf: number | null;
  winRate: number;
  trades: LeaderTrade[];
}

export interface LeadersData {
  computedAt: string;
  days: number;
  buys: number;
  priced: number;
  members: Leader[];
  refreshing?: boolean;
}

/** Réponse du serveur pendant le premier calcul. */
export interface LeadersPending { pending: true; done: number; total: number }

export const CONGRESS_SOURCE_URL = 'https://www.capitolstockwatch.com';
/** Fenêtre du pilier de notation (jours). */
export const CONGRESS_WINDOW = 90;

const DAY = 86400000;
const clamp = (v: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));

/** Âge en jours d'une date AAAA-MM-JJ. */
export const ageDays = (d: string, now = Date.now()) => Math.max(0, (now - Date.parse(d + 'T12:00:00Z')) / DAY);

/** Milieu de la tranche déclarée (dollars). */
export const midAmount = (t: Pick<CongressTrade, 'min' | 'max'>) =>
  t.min != null && t.max != null ? (t.min + t.max) / 2 : t.min ?? t.max ?? 8000;

/** Poids d'une opération dans le solde : taille de la tranche × fraîcheur. */
export function tradeWeight(t: CongressTrade, now = Date.now()): number {
  const size = 1 + Math.log10(Math.max(midAmount(t), 8000) / 8000);
  return size / (1 + ageDays(t.tx, now) / 45);
}

/** Opération qui compte dans la notation : action (pas d'option), achat ou vente. */
export const scorable = (t: CongressTrade) => !!t.ticker && t.security === 'stock' && (t.side === 'buy' || t.side === 'sell');

export interface CongressStats {
  buys: number;
  sells: number;
  buyers: number;
  sellers: number;
  members: number;
  /** Montants estimés (milieux de tranches), en dollars. */
  buyUsd: number;
  sellUsd: number;
  /** −1 (ventes) … +1 (achats), null sans opération. */
  score: number | null;
  lastTx: string | null;
}

/** Statistiques et note d'une liste d'opérations (déjà filtrée sur une action et une période). */
export function statsOf(list: CongressTrade[], now = Date.now()): CongressStats {
  let buyW = 0, sellW = 0, buyUsd = 0, sellUsd = 0, buys = 0, sells = 0;
  const buyers = new Set<string>(), sellers = new Set<string>();
  let lastTx: string | null = null;
  for (const t of list) {
    if (!scorable(t)) continue;
    const w = tradeWeight(t, now);
    if (t.side === 'buy') { buys++; buyW += w; buyUsd += midAmount(t); buyers.add(t.member); }
    else { sells++; sellW += w; sellUsd += midAmount(t); sellers.add(t.member); }
    if (!lastTx || t.tx > lastTx) lastTx = t.tx;
  }
  const members = new Set([...buyers, ...sellers]).size;
  let score: number | null = null;
  if (buyW + sellW > 0) {
    const net = (buyW - sellW) / (buyW + sellW);
    score = clamp((net > 0 ? net : net * 0.5) * (members / (members + 2)));
  }
  return { buys, sells, buyers: buyers.size, sellers: sellers.size, members, buyUsd, sellUsd, score, lastTx };
}

/** Opérations par symbole Yahoo. */
export function byTicker(trades: CongressTrade[]): Map<string, CongressTrade[]> {
  const m = new Map<string, CongressTrade[]>();
  for (const t of trades) {
    if (!t.ticker) continue;
    const l = m.get(t.ticker);
    if (l) l.push(t);
    else m.set(t.ticker, [t]);
  }
  return m;
}

/** Opérations réalisées dans les `days` derniers jours. */
export const within = (list: CongressTrade[], days: number, now = Date.now()) => list.filter(t => ageDays(t.tx, now) <= days);

/** Montant compact en dollars : 15 k$, 1,2 M$. */
export function usd(v: number): string {
  if (v >= 1e6) return `${(v / 1e6).toFixed(1).replace('.', DECIMAL)} M$`;
  if (v >= 1e3) return `${Math.round(v / 1e3)} k$`;
  return `${Math.round(v)} $`;
}

export const SIDE_LABELS: Record<CongressSide, string> = { buy: 'Achat', sell: 'Vente', exchange: 'Échange', other: 'Non précisé' };
export const CHAMBER_LABELS = { house: 'Chambre', senate: 'Sénat' } as const;

const shortDate = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString(LOCALE, { day: '2-digit', month: '2-digit', year: '2-digit' });

/** Tranche déclarée, lisible. */
export const rangeLabel = (t: Pick<CongressTrade, 'min' | 'max'>) =>
  t.min != null && t.max != null && t.max > t.min ? `${usd(t.min)} – ${usd(t.max)}` : t.min != null ? usd(t.min) : '—';

/**
 * Pilier « Congrès américain » d'une action américaine. `trades` : toutes les opérations connues sur ce symbole,
 * null si les données sont indisponibles. Pilier facultatif : sans opération récente, il est ignoré sans réduire la couverture.
 */
export function congressPillar(trades: CongressTrade[] | null, now = Date.now()): Pillar {
  const p: Pillar = { id: 'congress', label: 'Congrès américain', score: null, signals: [], optional: true };
  if (!trades) return { ...p, note: 'Données du Congrès indisponibles.' };
  const recent = within(trades, CONGRESS_WINDOW, now).filter(scorable);
  if (!recent.length) {
    return { ...p, note: `Aucun achat ni vente déclaré par un élu sur ${CONGRESS_WINDOW} jours : pilier ignoré. Source : CapitolStockWatch.com (CC BY 4.0).` };
  }
  const s = statsOf(recent, now);
  const add = (x: Signal) => p.signals.push(x);
  const net = s.buys + s.sells ? (s.buys - s.sells) / (s.buys + s.sells) : 0;
  add({ group: 'Synthèse', name: `Achats / ventes (${CONGRESS_WINDOW} j)`, value: `${s.buys} / ${s.sells}`, score: net > 0 ? net : net * 0.5 });
  add({ group: 'Synthèse', name: 'Élus acheteurs / vendeurs', value: `${s.buyers} / ${s.sellers}`, score: 0, info: true });
  add({ group: 'Synthèse', name: 'Montants estimés (achats / ventes)', value: `${usd(s.buyUsd)} / ${usd(s.sellUsd)}`, score: 0, info: true });
  const delays = recent.map(t => t.delay).filter((d): d is number => d != null).sort((a, b) => a - b);
  if (delays.length) add({ group: 'Synthèse', name: 'Délai médian de déclaration', value: `${delays[Math.floor(delays.length / 2)]} j`, score: 0, info: true });
  for (const t of recent.slice(0, 8)) {
    add({
      group: 'Dernières opérations', link: t.url ?? undefined, score: t.side === 'buy' ? 1 : -0.5,
      name: `${t.member} (${t.party}-${t.state}, ${CHAMBER_LABELS[t.chamber]})`,
      value: `${SIDE_LABELS[t.side]}${t.partial ? ' partielle' : ''} · ${rangeLabel(t)} · ${shortDate(t.tx)} · déclarée ${shortDate(t.filed)}`,
    });
  }
  p.score = s.score;
  p.note = `Opérations déclarées par les élus (STOCK Act, jusqu'à 45 jours de retard), pondérées par montant et fraîcheur ; ventes comptées pour moitié, note réduite quand peu d'élus sont concernés. Source : CapitolStockWatch.com (CC BY 4.0).`;
  return p;
}
