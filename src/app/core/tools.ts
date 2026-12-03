// Outils de simulation : intérêts composés et investissement programmé (DCA) sur historique réel.
// Fonctions pures, testées dans tools.spec.ts. Montants en euros.

import { LOCALE } from '../i18n/i18n';
import { IR_RATE_PCT, xirr } from './pea';

// ---- Intérêts composés ----------------------------------------------------------------------------

export type Envelope = 'PEA' | 'CTO' | 'AV' | 'NONE';

export const ENVELOPE_LABELS: Record<Envelope, string> = {
  PEA: 'PEA (retrait après 5 ans)',
  CTO: 'Compte-titres (PFU)',
  AV: 'Assurance-vie (rachat après 8 ans)',
  NONE: 'Sans impôt (brut)',
};

export interface CompoundParams {
  initial: number;
  monthly: number;
  /** Rendement annuel attendu, en %. */
  ratePct: number;
  years: number;
  /** Frais annuels du support (TER, frais de gestion), en %. */
  feesPct: number;
  /** Hausse annuelle des versements mensuels, en %. */
  raisePct: number;
  /** Inflation annuelle, en % (pour le pouvoir d'achat). */
  inflationPct: number;
  envelope: Envelope;
  /** PFU global (impôt + prélèvements sociaux), en %. */
  pfuPct: number;
  /** Krach : une année sur `every`, le marché perd `dropPct`. */
  crash: { enabled: boolean; every: number; dropPct: number };
}

export interface CompoundYear {
  year: number;
  contributed: number;
  value: number;
  gain: number;
  /** Valeur en euros d'aujourd'hui (inflation déduite). */
  real: number;
  crash: boolean;
}

export interface CompoundResult {
  years: CompoundYear[];
  gross: number;
  contributed: number;
  gain: number;
  tax: number;
  /** Taux effectif appliqué au gain, en %. */
  taxRatePct: number;
  net: number;
  netReal: number;
  /** Frais payés sur toute la durée (estimation). */
  fees: number;
  taxNote: string;
}

/** Abattement annuel sur les gains d'assurance-vie après 8 ans (personne seule). */
export const AV_ALLOWANCE = 4600;
/** Prélèvements sociaux de l'assurance-vie (non concernée par la hausse de 2026). */
export const AV_SOCIAL_PCT = 17.2;
/** Impôt sur le revenu des gains d'assurance-vie après 8 ans (primes ≤ 150 000 €). */
export const AV_IR_PCT = 7.5;

/** Impôt sur le gain à la sortie, selon l'enveloppe. */
export function exitTax(gain: number, envelope: Envelope, pfuPct: number): { tax: number; ratePct: number; note: string } {
  if (gain <= 0 || envelope === 'NONE') return { tax: 0, ratePct: 0, note: envelope === 'NONE' ? 'Montants avant impôt.' : 'Pas de gain imposable.' };
  if (envelope === 'PEA') {
    const pct = Math.max(0, pfuPct - IR_RATE_PCT);
    return { tax: (gain * pct) / 100, ratePct: pct, note: `Après 5 ans, seuls les prélèvements sociaux (${fmtPct(pct)}) s'appliquent au gain.` };
  }
  if (envelope === 'AV') {
    const ir = (Math.max(0, gain - AV_ALLOWANCE) * AV_IR_PCT) / 100;
    const tax = (gain * AV_SOCIAL_PCT) / 100 + ir;
    return {
      tax, ratePct: (tax / gain) * 100,
      note: `Après 8 ans : ${fmtPct(AV_SOCIAL_PCT)} de prélèvements sociaux, et ${fmtPct(AV_IR_PCT)} d'impôt au-delà de ${AV_ALLOWANCE.toLocaleString(LOCALE)} € d'abattement (personne seule, rachat total en une fois).`,
    };
  }
  return { tax: (gain * pfuPct) / 100, ratePct: pfuPct, note: `Prélèvement forfaitaire unique de ${fmtPct(pfuPct)} sur le gain.` };
}

const fmtPct = (v: number) => `${v.toLocaleString(LOCALE, { maximumFractionDigits: 1 })} %`;

export function compound(p: CompoundParams): CompoundResult {
  const years = Math.max(0, Math.min(80, Math.round(p.years)));
  // Taux mensuels équivalents : 12 mois à ce taux donnent exactement le taux annuel.
  const monthly = (annualPct: number) => Math.pow(1 + annualPct / 100, 1 / 12) - 1;
  const feeKeep = Math.pow(1 - p.feesPct / 100, 1 / 12);
  let value = Math.max(0, p.initial);
  let contributed = value;
  let fees = 0;
  let pmt = Math.max(0, p.monthly);
  const rows: CompoundYear[] = [];
  for (let y = 1; y <= years; y++) {
    const crash = p.crash.enabled && p.crash.every > 0 && y % p.crash.every === 0;
    const r = monthly(crash ? -p.crash.dropPct : p.ratePct);
    for (let m = 0; m < 12; m++) {
      value = value * (1 + r) + pmt;
      contributed += pmt;
      const before = value;
      value *= feeKeep;
      fees += before - value;
    }
    const real = value / Math.pow(1 + p.inflationPct / 100, y);
    rows.push({ year: y, contributed, value, gain: value - contributed, real, crash });
    pmt *= 1 + p.raisePct / 100;
  }
  const gain = value - contributed;
  const t = exitTax(gain, p.envelope, p.pfuPct);
  const net = value - t.tax;
  return {
    years: rows, gross: value, contributed, gain, tax: t.tax, taxRatePct: t.ratePct, net,
    netReal: net / Math.pow(1 + p.inflationPct / 100, years), fees, taxNote: t.note,
  };
}

// ---- DCA sur historique -----------------------------------------------------------------------------

export interface MonthlyPrice {
  /** AAAA-MM */
  month: string;
  price: number;
}

export type DcaFrequency = 'monthly' | 'quarterly' | 'yearly';
export const FREQUENCY_LABELS: Record<DcaFrequency, string> = { monthly: 'Chaque mois', quarterly: 'Chaque trimestre', yearly: 'Chaque année' };
const STEP: Record<DcaFrequency, number> = { monthly: 1, quarterly: 3, yearly: 12 };

export interface DcaParams {
  start: string;
  end: string;
  initial: number;
  /** Montant de chaque versement récurrent. */
  amount: number;
  frequency: DcaFrequency;
  /** Frais de courtage par achat, en %. */
  buyFeePct: number;
  /** Frais annuels du support (ETF), en %. */
  terPct: number;
}

export interface DcaPoint {
  month: string;
  invested: number;
  value: number;
  /** Même total versé, mais tout investi au premier mois. */
  lumpSum: number;
}

export interface DcaResult {
  points: DcaPoint[];
  invested: number;
  value: number;
  gain: number;
  perfPct: number;
  /** Rendement annualisé (taux interne, tient compte des dates de versement). */
  irr: number | null;
  purchases: number;
  avgCost: number;
  lastPrice: number;
  /** Plus forte baisse du support depuis un sommet (les versements ne la masquent pas). */
  maxDrawdown: number;
  /** Pire moins-value latente (valeur − versé), et son mois. */
  worstLoss: { amount: number; month: string } | null;
  lumpSum: { value: number; gain: number; irr: number | null };
  years: number;
}

/** Valorisation mois par mois d'un investissement programmé sur des cours mensuels (clôture du mois). */
export function dca(prices: MonthlyPrice[], p: DcaParams): DcaResult | null {
  const series = prices.filter(x => x.month >= p.start && x.month <= p.end && x.price > 0);
  if (!series.length) return null;
  const feeKeep = 1 - p.buyFeePct / 100;
  const terKeep = Math.pow(1 - p.terPct / 100, 1 / 12);
  const step = STEP[p.frequency];
  let units = 0, invested = 0, purchases = 0, peak = 0, maxDd = 0;
  let worst: { amount: number; month: string } | null = null;
  const flows: { date: string; amount: number }[] = [];
  const points: DcaPoint[] = [];
  const buy = (amount: number, price: number, month: string) => {
    if (amount <= 0) return;
    units += (amount * feeKeep) / price;
    invested += amount;
    purchases++;
    flows.push({ date: `${month}-15`, amount: -amount });
  };
  // Versements prévus sur toute la période (pour la comparaison « tout au départ »).
  const scheduled = p.initial + series.filter((_, i) => i % step === 0).length * p.amount;
  let lumpUnits = (scheduled * feeKeep) / series[0].price;

  series.forEach((x, i) => {
    if (i > 0) { units *= terKeep; lumpUnits *= terKeep; }
    if (i === 0) buy(p.initial, x.price, x.month);
    if (i % step === 0) buy(p.amount, x.price, x.month);
    const value = units * x.price;
    peak = Math.max(peak, x.price);
    maxDd = Math.min(maxDd, x.price / peak - 1);
    const loss = value - invested;
    if (loss < 0 && (!worst || loss < worst.amount)) worst = { amount: loss, month: x.month };
    points.push({ month: x.month, invested, value, lumpSum: lumpUnits * x.price });
  });

  const last = series.at(-1)!;
  const value = units * last.price;
  const endDate = `${last.month}-28`;
  const lumpValue = lumpUnits * last.price;
  return {
    points, invested, value, gain: value - invested, perfPct: invested ? (value / invested - 1) * 100 : 0,
    irr: xirr([...flows, { date: endDate, amount: value }]),
    purchases, avgCost: units ? invested / units : 0, lastPrice: last.price, maxDrawdown: maxDd, worstLoss: worst,
    lumpSum: {
      value: lumpValue, gain: lumpValue - scheduled,
      irr: xirr([{ date: `${series[0].month}-15`, amount: -scheduled }, { date: endDate, amount: lumpValue }]),
    },
    years: series.length / 12,
  };
}

/** Cours mensuels à partir de bougies (secondes Unix), convertis par un taux de change mensuel facultatif. */
export function toMonthly(candles: { t: number; c: number }[], fx?: Map<string, number>): MonthlyPrice[] {
  const out = new Map<string, number>();
  for (const c of candles) out.set(new Date(c.t * 1000).toISOString().slice(0, 7), c.c);
  const months = [...out.keys()].sort();
  const firstFx = fx && fx.size ? fx.get([...fx.keys()].sort()[0])! : null;
  let lastFx = firstFx;
  return months.map(month => {
    let price = out.get(month)!;
    if (fx) {
      lastFx = fx.get(month) ?? lastFx;
      // Cours en devise / (devise pour 1 €) = cours en euros.
      if (lastFx) price /= lastFx;
    }
    return { month, price };
  });
}
