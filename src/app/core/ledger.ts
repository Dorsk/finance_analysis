import { Transaction, totalFees } from './models';

// Comptabilité du compte-titres selon la règle fiscale française :
// prix de revient au prix moyen pondéré d'acquisition (PMP), frais d'achat inclus ;
// plus-value = prix de cession net des frais de vente − PMP × quantité vendue, en euros.

export interface Position {
  symbol: string;
  qty: number;
  /** Coût de revient total restant, en euros (frais d'achat inclus). */
  costEur: number;
  /** Coût de revient total restant, en devise de l'instrument (frais convertis au cours du jour d'achat). */
  costLocal: number;
  openedAt: string;
  /** Plus-value déjà réalisée sur le cycle en cours (ventes partielles). */
  realizedEur: number;
  feesEur: number;
}

export interface RealizedSale {
  txId: string;
  date: string;
  symbol: string;
  qty: number;
  sellPrice: number;
  /** Prix de cession net des frais de vente, en euros. */
  proceedsEur: number;
  /** PMP × quantité, en euros. */
  costEur: number;
  pnlEur: number;
  pnlPct: number;
  feesEur: number;
  setup?: string;
}

/** Trade complet : de l'ouverture (0 → n titres) à la clôture (retour à 0). */
export interface RoundTrip {
  symbol: string;
  openedAt: string;
  closedAt: string;
  /** Quantité maximale détenue pendant le trade. */
  maxQty: number;
  investedEur: number;
  pnlEur: number;
  pnlPct: number;
  feesEur: number;
  durationMin: number;
  setup?: string;
}

export interface Ledger {
  positions: Position[];
  sales: RealizedSale[];
  trips: RoundTrip[];
  cashEur: number;
  depositsEur: number;
  withdrawalsEur: number;
  feesEur: number;
  ttfEur: number;
  dividendsEur: number;
  withholdingEur: number;
  interestEur: number;
  /** Régularisations (gains, dividendes et frais antérieurs au suivi), en euros, signées. */
  adjustmentsEur: number;
  /** Ventes supérieures à la quantité détenue (saisie incomplète). */
  warnings: string[];
}

export const byDate = (a: Transaction, b: Transaction) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id);

const EPS = 1e-9;

export function computeLedger(transactions: Transaction[], until?: string): Ledger {
  const txs = [...transactions].sort(byDate).filter(t => !until || t.date <= until);
  const open = new Map<string, Position & { maxQty: number; investedEur: number; setup?: string }>();
  const out: Ledger = {
    positions: [], sales: [], trips: [], cashEur: 0, depositsEur: 0, withdrawalsEur: 0, feesEur: 0, ttfEur: 0,
    dividendsEur: 0, withholdingEur: 0, interestEur: 0, adjustmentsEur: 0, warnings: [],
  };

  for (const t of txs) {
    const fees = totalFees(t.fees);
    out.feesEur += fees;
    out.ttfEur += t.fees.ttf;
    const fx = t.fx || 1;
    switch (t.type) {
      case 'DEPOSIT':
        out.cashEur += t.amount - fees;
        out.depositsEur += t.amount;
        break;
      case 'WITHDRAWAL':
        out.cashEur -= t.amount + fees;
        out.withdrawalsEur += t.amount;
        break;
      case 'FEE':
        out.cashEur -= t.amount + fees;
        out.feesEur += t.amount;
        break;
      case 'ADJUSTMENT':
        out.cashEur += t.amount - fees;
        out.adjustmentsEur += t.amount;
        break;
      case 'INTEREST':
        out.cashEur += t.amount - fees;
        out.interestEur += t.amount;
        break;
      case 'DIVIDEND': {
        const gross = t.amount / fx;
        out.cashEur += gross - (t.withholding ?? 0) - fees;
        out.dividendsEur += gross;
        out.withholdingEur += t.withholding ?? 0;
        break;
      }
      case 'BUY': {
        const sym = t.symbol!;
        const gross = (t.qty * t.price) / fx;
        out.cashEur -= gross + fees;
        let p = open.get(sym);
        if (!p) {
          p = { symbol: sym, qty: 0, costEur: 0, costLocal: 0, openedAt: t.date, realizedEur: 0, feesEur: 0, maxQty: 0, investedEur: 0, setup: t.setup };
          open.set(sym, p);
        }
        p.qty += t.qty;
        p.costEur += gross + fees;
        p.costLocal += t.qty * t.price + fees * fx;
        p.feesEur += fees;
        p.maxQty = Math.max(p.maxQty, p.qty);
        p.investedEur += gross + fees;
        break;
      }
      case 'SELL': {
        const sym = t.symbol!;
        const gross = (t.qty * t.price) / fx;
        out.cashEur += gross - fees;
        const p = open.get(sym);
        if (!p || p.qty < t.qty - EPS) {
          out.warnings.push(`${t.date.slice(0, 10)} : vente de ${t.qty} ${sym} pour ${p?.qty ?? 0} détenu(s).`);
        }
        const held = p?.qty ?? 0;
        const sold = Math.min(t.qty, held);
        const ratio = held > 0 ? sold / held : 0;
        const costEur = p ? p.costEur * ratio : 0;
        const proceedsEur = gross - fees;
        const pnlEur = proceedsEur - costEur;
        out.sales.push({
          txId: t.id, date: t.date, symbol: sym, qty: t.qty, sellPrice: t.price, proceedsEur, costEur, pnlEur,
          pnlPct: costEur > 0 ? (pnlEur / costEur) * 100 : 0, feesEur: fees, setup: t.setup ?? p?.setup,
        });
        if (p) {
          p.costEur -= costEur;
          p.costLocal -= p.costLocal * ratio;
          p.qty -= sold;
          p.realizedEur += pnlEur;
          p.feesEur += fees;
          if (p.qty <= EPS) {
            out.trips.push({
              symbol: sym, openedAt: p.openedAt, closedAt: t.date, maxQty: p.maxQty, investedEur: p.investedEur,
              pnlEur: p.realizedEur, pnlPct: p.investedEur > 0 ? (p.realizedEur / p.investedEur) * 100 : 0,
              feesEur: p.feesEur, durationMin: (Date.parse(t.date) - Date.parse(p.openedAt)) / 60000, setup: p.setup,
            });
            open.delete(sym);
          }
        }
        break;
      }
    }
  }
  out.positions = [...open.values()].map(({ maxQty: _m, investedEur: _i, setup: _s, ...p }) => p);
  return out;
}

export interface TradeStats {
  count: number;
  wins: number;
  losses: number;
  winRate: number;
  avgWin: number;
  avgLoss: number;
  /** Somme des gains / somme des pertes. */
  profitFactor: number | null;
  /** Espérance par trade, en euros. */
  expectancy: number;
  best: number;
  worst: number;
  maxLossStreak: number;
  avgDurationMin: number;
  totalPnl: number;
  totalFees: number;
}

export function tradeStats(trips: RoundTrip[]): TradeStats {
  const wins = trips.filter(t => t.pnlEur > 0);
  const losses = trips.filter(t => t.pnlEur <= 0);
  const sum = (xs: RoundTrip[]) => xs.reduce((s, t) => s + t.pnlEur, 0);
  let streak = 0;
  let maxLossStreak = 0;
  for (const t of [...trips].sort((a, b) => a.closedAt.localeCompare(b.closedAt))) {
    streak = t.pnlEur <= 0 ? streak + 1 : 0;
    maxLossStreak = Math.max(maxLossStreak, streak);
  }
  const grossWin = sum(wins);
  const grossLoss = -sum(losses);
  return {
    count: trips.length,
    wins: wins.length,
    losses: losses.length,
    winRate: trips.length ? (wins.length / trips.length) * 100 : 0,
    avgWin: wins.length ? grossWin / wins.length : 0,
    avgLoss: losses.length ? -grossLoss / losses.length : 0,
    profitFactor: grossLoss > 0 ? grossWin / grossLoss : null,
    expectancy: trips.length ? sum(trips) / trips.length : 0,
    best: trips.length ? Math.max(...trips.map(t => t.pnlEur)) : 0,
    worst: trips.length ? Math.min(...trips.map(t => t.pnlEur)) : 0,
    maxLossStreak,
    avgDurationMin: trips.length ? trips.reduce((s, t) => s + t.durationMin, 0) / trips.length : 0,
    totalPnl: sum(trips),
    totalFees: trips.reduce((s, t) => s + t.feesEur, 0),
  };
}

/** Aller-retour dans la séance : y a-t-il déjà eu un achat de ce titre aujourd'hui ? (utile pour la TTF) */
export function boughtToday(transactions: Transaction[], symbol: string, day: string): boolean {
  return transactions.some(t => t.type === 'BUY' && t.symbol === symbol && t.date.slice(0, 10) === day);
}
