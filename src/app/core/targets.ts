// « Hall of Targets » : notation rapide de toutes les valeurs des indices suivis, à partir des données de cotation
// (pas d'historique par valeur). Même échelle et mêmes seuils que l'analyse détaillée : −1 (vente forte) … +1 (achat fort).

import { DECIMAL } from '../i18n/i18n';
import { Verdict, verdictOf } from './analysis';

export type IndexId = 'SP500' | 'NDX' | 'DJI' | 'STOXX600';
export const INDEX_LABELS: Record<IndexId, string> = { SP500: 'S&P 500', NDX: 'Nasdaq 100', DJI: 'Dow Jones', STOXX600: 'STOXX 600' };

export interface TargetStock {
  symbol: string;
  name: string;
  sector: string;
  country: string;
  zone: string;
  indices: IndexId[];
  currency: string;
  price: number;
  /** Cours converti en euros (absent si la devise est inconnue). */
  priceEur?: number | null;
  changePct: number | null;
  marketCapEur: number | null;
  forwardPE: number | null;
  trailingPE: number | null;
  priceToBook: number | null;
  epsForward: number | null;
  epsTrailing: number | null;
  ma50: number | null;
  ma200: number | null;
  perf52w: number | null;
  high52w: number | null;
  low52w: number | null;
  rating: number | null;
  ratingLabel: string | null;
  dividendYield: number | null;
  /** Prochaine publication de résultats (secondes Unix) et date seulement estimée. */
  nextEarnings?: number | null;
  earningsEstimated?: boolean | null;
}

export type FactorId = 'trend' | 'analysts' | 'valuation' | 'growth';
export const FACTOR_LABELS: Record<FactorId, string> = { trend: 'Tendance', analysts: 'Analystes', valuation: 'Valorisation', growth: 'Croissance' };

export type Profile = 'balanced' | 'momentum' | 'value';
export const PROFILE_LABELS: Record<Profile, string> = { balanced: 'Équilibré', momentum: 'Momentum', value: 'Value' };
export const PROFILE_WEIGHTS: Record<Profile, Record<FactorId, number>> = {
  balanced: { trend: 0.35, analysts: 0.25, valuation: 0.2, growth: 0.2 },
  momentum: { trend: 0.6, analysts: 0.2, valuation: 0.1, growth: 0.1 },
  value: { trend: 0.15, analysts: 0.25, valuation: 0.35, growth: 0.25 },
};

export interface Scored extends TargetStock {
  factors: Record<FactorId, number | null>;
  score: number;
  verdict: Verdict;
  /** Croissance attendue du BPA (prévisionnel / 12 derniers mois). */
  epsGrowth: number | null;
  /** Position dans la fourchette 52 semaines (0 → 1). */
  range52w: number | null;
  /** Points forts et points faibles, pour les cartes. */
  pros: string[];
  cons: string[];
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
function band(v: number, steps: [number, number][], fallback: number): number {
  for (const [min, score] of steps) if (v >= min) return score;
  return fallback;
}
const pct = (v: number) => `${v > 0 ? '+' : ''}${(v * 100).toFixed(0)} %`;
const num = (v: number, d = 1) => v.toFixed(d).replace('.', DECIMAL);

export function scoreStock(s: TargetStock, profile: Profile): Scored {
  const pros: string[] = [];
  const cons: string[] = [];

  // Tendance et momentum
  const t: number[] = [];
  if (s.ma200) {
    t.push(s.price > s.ma200 ? 1 : -1);
    (s.price > s.ma200 ? pros : cons).push(s.price > s.ma200 ? 'Au-dessus de la MM 200 j' : 'Sous la MM 200 j');
  }
  if (s.ma50 && s.ma200) t.push(s.ma50 > s.ma200 ? 1 : -1);
  if (s.ma50) t.push(s.price > s.ma50 ? 1 : -1);
  if (s.perf52w !== null) {
    t.push(clamp(s.perf52w / 0.3));
    if (s.perf52w > 0.3) pros.push(`${pct(s.perf52w)} sur 1 an`);
    if (s.perf52w < -0.2) cons.push(`${pct(s.perf52w)} sur 1 an`);
  }
  const range52w = s.high52w && s.low52w && s.high52w > s.low52w ? Math.min(1, Math.max(0, (s.price - s.low52w) / (s.high52w - s.low52w))) : null;
  if (range52w !== null) t.push(clamp((range52w - 0.5) * 2));

  // Analystes (1 = achat fort … 5 = vente forte)
  const analysts = s.rating !== null ? clamp((3 - s.rating) / 1.5) : null;
  if (s.rating !== null && s.rating <= 1.8) pros.push(`Analystes : ${num(s.rating)} / 5`);
  if (s.rating !== null && s.rating >= 3) cons.push(`Analystes réservés (${num(s.rating)} / 5)`);

  // Valorisation
  const v: number[] = [];
  // PER positif sous 3 : presque toujours une incohérence de devises (cours en pence, bénéfice dans une autre
  // monnaie…) plutôt qu'une vraie aubaine. Ignoré.
  const plausible = (x: number | null) => (x !== null && x > 0 && x < 3 ? null : x);
  const pe = plausible(s.forwardPE) ?? plausible(s.trailingPE);
  if (pe !== null) {
    v.push(pe <= 0 ? -1 : band(-pe, [[-12, 1], [-18, 0.5], [-25, 0], [-40, -0.5]], -1));
    if (pe > 0 && pe <= 12) pros.push(`PER ${s.forwardPE !== null ? 'prév. ' : ''}${num(pe)}`);
    if (pe > 40) cons.push(`PER élevé (${num(pe, 0)})`);
    if (pe <= 0) cons.push('Pertes attendues');
  }
  if (s.priceToBook !== null && s.priceToBook > 0) v.push(band(-s.priceToBook, [[-1.5, 0.5], [-4, 0], [-8, -0.5]], -1));

  // Croissance attendue du bénéfice par action
  let epsGrowth: number | null = null;
  let growth: number | null = null;
  if (s.epsForward !== null && s.epsTrailing !== null) {
    if (s.epsTrailing > 0) {
      const g = s.epsForward / s.epsTrailing - 1;
      // Au-delà de +150 % ou sous −80 % : bénéfice de base quasi nul ou devises différentes. Non retenu.
      if (g <= 1.5 && g >= -0.8) {
        epsGrowth = g;
        growth = band(g, [[0.2, 1], [0.08, 0.5], [0, 0], [-0.1, -0.5]], -1);
        if (g >= 0.2) pros.push(`BPA attendu ${pct(g)}`);
        if (g < -0.1) cons.push(`BPA attendu ${pct(g)}`);
      }
    } else {
      growth = s.epsForward > 0 ? 0.5 : -1;
      if (s.epsForward > 0) pros.push('Retour aux bénéfices attendu');
    }
  }

  const factors: Record<FactorId, number | null> = { trend: mean(t), analysts, valuation: mean(v), growth };
  const w = PROFILE_WEIGHTS[profile];
  let total = 0;
  let score = 0;
  for (const k of Object.keys(factors) as FactorId[]) {
    if (factors[k] === null) continue;
    total += w[k];
    score += w[k] * factors[k]!;
  }
  score = total > 0 ? score / total : 0;
  return { ...s, factors, score, verdict: verdictOf(score), epsGrowth, range52w, pros: pros.slice(0, 3), cons: cons.slice(0, 2) };
}

// ---- Zones géographiques ------------------------------------------------------------------------

export interface Region { id: string; label: string; zone: 'Amérique du Nord' | 'Europe'; countries: string[] }

export const REGIONS: Region[] = [
  { id: 'us', label: 'États-Unis', zone: 'Amérique du Nord', countries: ['États-Unis'] },
  { id: 'fr', label: 'France', zone: 'Europe', countries: ['France'] },
  { id: 'de', label: 'Allemagne', zone: 'Europe', countries: ['Allemagne'] },
  { id: 'uk', label: 'Royaume-Uni et Irlande', zone: 'Europe', countries: ['Royaume-Uni', 'Irlande'] },
  { id: 'ch', label: 'Suisse', zone: 'Europe', countries: ['Suisse'] },
  { id: 'benelux', label: 'Benelux', zone: 'Europe', countries: ['Pays-Bas', 'Belgique', 'Luxembourg'] },
  { id: 'nordic', label: 'Pays nordiques', zone: 'Europe', countries: ['Suède', 'Danemark', 'Finlande', 'Norvège'] },
  { id: 'south', label: 'Europe du Sud', zone: 'Europe', countries: ['Italie', 'Espagne', 'Portugal', 'Grèce'] },
  { id: 'east', label: 'Europe centrale et de l’Est', zone: 'Europe', countries: ['Autriche', 'Pologne', 'Tchéquie'] },
];

export function regionOf(country: string): Region | undefined {
  return REGIONS.find(r => r.countries.includes(country));
}

/** Répartition des verdicts d'une liste (pour les barres de synthèse). */
export function verdictCounts(list: { verdict: Verdict }[]): Record<Verdict, number> {
  const c: Record<Verdict, number> = { STRONG_BUY: 0, BUY: 0, NEUTRAL: 0, SELL: 0, STRONG_SELL: 0 };
  for (const x of list) c[x.verdict]++;
  return c;
}
