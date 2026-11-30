import { Transaction, totalFees } from './models';
import { byDate } from './ledger';

export interface DailyClose {
  /** Jour AAAA-MM-JJ. */
  day: string;
  close: number;
}

export interface TimelinePoint {
  day: string;
  cashEur: number;
  marketEur: number;
  totalEur: number;
  /** Apports nets cumulés (dépôts − retraits). */
  netDepositsEur: number;
  /** Performance : valeur totale − apports nets. */
  gainEur: number;
  /** Valeur de chaque ligne en euros. */
  holdings: Record<string, { qty: number; valueEur: number }>;
}

/**
 * Valorisation quotidienne du compte : rejoue les transactions jour par jour et valorise
 * les quantités détenues au cours de clôture (dernier cours connu si le marché était fermé).
 * `fx` : séries EUR/devise (ex. 'USD' → clôtures de EURUSD=X).
 */
export function buildTimeline(
  transactions: Transaction[],
  closes: Record<string, DailyClose[]>,
  currencies: Record<string, string>,
  fx: Record<string, DailyClose[]>,
  today: string,
): TimelinePoint[] {
  const txs = [...transactions].sort(byDate);
  if (!txs.length) return [];
  const first = txs[0].date.slice(0, 10);

  const days = new Set<string>();
  for (const series of Object.values(closes)) for (const c of series) if (c.day >= first && c.day <= today) days.add(c.day);
  for (const t of txs) days.add(t.date.slice(0, 10));
  days.add(today);
  const sorted = [...days].sort();

  const cursor = (series: DailyClose[] | undefined) => {
    let i = 0;
    let last: number | null = null;
    return (day: string) => {
      while (series && i < series.length && series[i].day <= day) last = series[i++].close;
      return last;
    };
  };
  const priceAt: Record<string, (d: string) => number | null> = {};
  for (const sym of Object.keys(closes)) priceAt[sym] = cursor(closes[sym]);
  const fxAt: Record<string, (d: string) => number | null> = {};
  for (const cur of Object.keys(fx)) fxAt[cur] = cursor(fx[cur]);
  const lastTradePrice: Record<string, { price: number; fx: number }> = {};

  const qty: Record<string, number> = {};
  let cash = 0;
  let net = 0;
  let ti = 0;
  const out: TimelinePoint[] = [];

  for (const day of sorted) {
    while (ti < txs.length && txs[ti].date.slice(0, 10) <= day) {
      const t = txs[ti++];
      const fees = totalFees(t.fees);
      const f = t.fx || 1;
      switch (t.type) {
        case 'DEPOSIT': cash += t.amount - fees; net += t.amount; break;
        case 'WITHDRAWAL': cash -= t.amount + fees; net -= t.amount; break;
        case 'FEE': cash -= t.amount + fees; break;
        case 'INTEREST': cash += t.amount - fees; break;
        case 'ADJUSTMENT': cash += t.amount - fees; break;
        case 'DIVIDEND': cash += t.amount / f - (t.withholding ?? 0) - fees; break;
        case 'BUY':
          cash -= (t.qty * t.price) / f + fees;
          qty[t.symbol!] = (qty[t.symbol!] ?? 0) + t.qty;
          lastTradePrice[t.symbol!] = { price: t.price, fx: f };
          break;
        case 'SELL':
          cash += (t.qty * t.price) / f - fees;
          qty[t.symbol!] = (qty[t.symbol!] ?? 0) - t.qty;
          lastTradePrice[t.symbol!] = { price: t.price, fx: f };
          break;
      }
    }
    const holdings: TimelinePoint['holdings'] = {};
    let market = 0;
    for (const [sym, q] of Object.entries(qty)) {
      if (q <= 1e-9) continue;
      const px = priceAt[sym]?.(day);
      const cur = currencies[sym] ?? 'EUR';
      const rate = cur === 'EUR' ? 1 : fxAt[cur]?.(day) ?? lastTradePrice[sym]?.fx ?? 1;
      const price = px ?? lastTradePrice[sym]?.price ?? 0;
      const valueEur = (q * price) / rate;
      holdings[sym] = { qty: q, valueEur };
      market += valueEur;
    }
    // Les curseurs doivent avancer chaque jour, même pour les lignes soldées.
    for (const sym of Object.keys(priceAt)) if (!(sym in holdings)) priceAt[sym](day);
    out.push({ day, cashEur: cash, marketEur: market, totalEur: cash + market, netDepositsEur: net, gainEur: cash + market - net, holdings });
  }
  return out;
}

/** Plus forte baisse depuis un sommet, en % (sur la performance hors apports). */
export function maxDrawdown(points: { totalEur: number; netDepositsEur: number }[]): number {
  let peak = -Infinity;
  let worst = 0;
  for (const p of points) {
    // Indice de performance : neutralise les dépôts / retraits.
    const v = p.netDepositsEur > 0 ? p.totalEur / p.netDepositsEur : 1;
    peak = Math.max(peak, v);
    if (peak > 0) worst = Math.min(worst, (v - peak) / peak);
  }
  return worst * 100;
}
