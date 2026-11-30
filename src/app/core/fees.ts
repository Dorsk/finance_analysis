import { BrokerProfile, FeeBreakdown, FeeSchedule, totalFees } from './models';

export interface FeeInput {
  side: 'BUY' | 'SELL';
  qty: number;
  /** Prix en devise de l'instrument. */
  price: number;
  currency: string;
  /** Cours de 1 EUR dans la devise de l'instrument. */
  fx: number;
  /** Instrument soumis à la TTF. */
  ttf: boolean;
  ttfRatePct: number;
  /**
   * La TTF porte sur la position acheteuse nette en fin de journée :
   * un aller-retour dans la séance (achat puis revente le même jour) n'est pas taxé.
   */
  intraday?: boolean;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function commission(schedule: FeeSchedule, amountEur: number): number {
  const tier = schedule.tiers.find(t => t.upTo === null || amountEur <= t.upTo) ?? schedule.tiers.at(-1);
  const raw = tier ? tier.fixed + (amountEur * tier.pct) / 100 : 0;
  return round2(Math.max(raw, schedule.min));
}

/** Estimation des frais d'un ordre, en euros. */
export function estimateFees(broker: BrokerProfile, input: FeeInput): FeeBreakdown {
  const amountEur = (input.qty * input.price) / (input.fx || 1);
  if (amountEur <= 0) return { commission: 0, ttf: 0, fx: 0, other: 0 };
  const foreign = input.currency !== 'EUR';
  const schedule = foreign ? broker.foreign : broker.euro;
  return {
    commission: commission(schedule, amountEur),
    ttf: input.side === 'BUY' && input.ttf && !input.intraday ? round2((amountEur * input.ttfRatePct) / 100) : 0,
    fx: foreign ? round2((amountEur * schedule.fxPct) / 100) : 0,
    other: round2((amountEur * schedule.otherPct) / 100),
  };
}

/**
 * Prix de vente minimal (en devise) pour couvrir un coût de revient total en euros,
 * frais de vente compris. Résolu par dichotomie car les paliers rendent les frais non linéaires.
 */
export function breakEvenPrice(
  broker: BrokerProfile,
  qty: number,
  costEur: number,
  currency: string,
  fx: number,
): number {
  if (qty <= 0) return 0;
  const net = (p: number) =>
    (qty * p) / fx - totalFees(estimateFees(broker, { side: 'SELL', qty, price: p, currency, fx, ttf: false, ttfRatePct: 0 }));
  let lo = 0;
  let hi = Math.max(1, ((costEur * fx) / qty) * 2);
  while (net(hi) < costEur) hi *= 2;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (net(mid) >= costEur) hi = mid;
    else lo = mid;
  }
  return hi;
}

export interface SizingInput {
  capitalEur: number;
  /** Liquidités disponibles : la taille est plafonnée par ce montant. */
  cashEur: number;
  riskPct: number;
  entry: number;
  stop: number;
  target?: number;
  currency: string;
  fx: number;
  ttf: boolean;
  ttfRatePct: number;
  intraday: boolean;
}

export interface SizingResult {
  qty: number;
  /** Perte en euros si le stop est touché, frais aller-retour compris. */
  riskEur: number;
  maxRiskEur: number;
  positionEur: number;
  feesRoundTripEur: number;
  /** Gain net en euros si l'objectif est atteint. */
  rewardEur: number | null;
  /** Rapport gain / risque net de frais. */
  rr: number | null;
  limitedBy: 'risk' | 'cash' | 'none';
}

/** Taille de position : le plus grand nombre de titres dont la perte au stop (frais compris) reste sous le risque permis. */
export function positionSize(broker: BrokerProfile, s: SizingInput): SizingResult {
  const maxRiskEur = (s.capitalEur * s.riskPct) / 100;
  const perShare = (s.entry - s.stop) / s.fx;
  const fees = (qty: number, exit: number) =>
    totalFees(estimateFees(broker, { side: 'BUY', qty, price: s.entry, currency: s.currency, fx: s.fx, ttf: s.ttf, ttfRatePct: s.ttfRatePct, intraday: s.intraday })) +
    totalFees(estimateFees(broker, { side: 'SELL', qty, price: exit, currency: s.currency, fx: s.fx, ttf: false, ttfRatePct: 0 }));
  const lossAt = (qty: number) => qty * perShare + fees(qty, s.stop);
  const costOf = (qty: number) => (qty * s.entry) / s.fx + totalFees(estimateFees(broker, { side: 'BUY', qty, price: s.entry, currency: s.currency, fx: s.fx, ttf: s.ttf, ttfRatePct: s.ttfRatePct, intraday: s.intraday }));

  let qty = 0;
  let limitedBy: SizingResult['limitedBy'] = 'none';
  if (perShare > 0 && s.entry > 0) {
    qty = Math.floor(maxRiskEur / perShare);
    while (qty > 0 && lossAt(qty) > maxRiskEur) qty--;
    limitedBy = 'risk';
    if (qty > 0 && costOf(qty) > s.cashEur) {
      while (qty > 0 && costOf(qty) > s.cashEur) qty--;
      limitedBy = 'cash';
    }
  }
  const feesRoundTripEur = qty > 0 ? fees(qty, s.target ?? s.entry) : 0;
  const rewardEur = s.target && qty > 0 ? (qty * (s.target - s.entry)) / s.fx - fees(qty, s.target) : null;
  const riskEur = qty > 0 ? lossAt(qty) : 0;
  return {
    qty,
    riskEur,
    maxRiskEur,
    positionEur: (qty * s.entry) / s.fx,
    feesRoundTripEur,
    rewardEur,
    rr: rewardEur !== null && riskEur > 0 ? rewardEur / riskEur : null,
    limitedBy,
  };
}

/** TTF : grandes capitalisations françaises. Par défaut, les actions cotées à Paris (.PA) ; à ajuster par valeur. */
export const guessTtf = (symbol: string, type = 'EQUITY'): boolean => type === 'EQUITY' && symbol.toUpperCase().endsWith('.PA');
