import { Injectable, computed, inject } from '@angular/core';
import { computeLedger, Position } from '../core/ledger';
import { breakEvenPrice } from '../core/fees';
import { localDay } from '../core/orders';
import { Order } from '../core/models';
import { MarketService, Quote } from './market';
import { StoreService } from './store';

export interface LivePosition extends Position {
  name: string;
  currency: string;
  quote: Quote | null;
  price: number | null;
  fx: number;
  /** Prix de revient unitaire en devise, frais d'achat inclus. */
  pru: number;
  /** Prix de vente minimal pour ne pas perdre d'argent, frais de vente compris. */
  breakEven: number;
  valueEur: number | null;
  pnlEur: number | null;
  pnlPct: number | null;
  dayPct: number | null;
  weightPct: number | null;
  /** Stop actif le plus haut (protection) et sa distance au cours. */
  stop: Order | null;
  stopDistPct: number | null;
  /** Perte en euros si le stop est exécuté à son seuil. */
  riskEur: number | null;
}

/** Valorisation en direct du compte : ledger (transactions) + cours + ordres. */
@Injectable({ providedIn: 'root' })
export class PortfolioService {
  private readonly store = inject(StoreService);
  private readonly market = inject(MarketService);

  /** Compte-titres uniquement : le PEA a sa propre page. */
  readonly ledger = computed(() => computeLedger(this.store.ctoTransactions()));

  readonly positions = computed<LivePosition[]>(() => {
    const quotes = this.market.quotes();
    const instruments = this.store.instruments();
    const broker = this.store.broker();
    const orders = this.store.orders();
    const rows = this.ledger().positions.map(p => {
      const inst = instruments[p.symbol];
      const quote = quotes[p.symbol] ?? null;
      const currency = inst?.currency ?? quote?.currency ?? 'EUR';
      const fx = this.market.fx(currency);
      const price = quote?.price ?? null;
      const valueEur = price !== null && fx > 0 ? (p.qty * price) / fx : null;
      const pnlEur = valueEur !== null ? valueEur - p.costEur : null;
      const stops = orders.filter(o => o.symbol === p.symbol && o.status === 'ACTIVE' && (o.kind === 'STOP_LOSS' || o.kind === 'TRAILING_STOP'));
      const stop = stops.sort((a, b) => b.trigger - a.trigger)[0] ?? null;
      const fxNow = fx > 0 ? fx : 1;
      return {
        ...p,
        name: inst?.name ?? quote?.name ?? p.symbol,
        currency,
        quote,
        price,
        fx: fxNow,
        pru: p.costLocal / p.qty,
        breakEven: breakEvenPrice(broker, p.qty, p.costEur, currency, fxNow),
        valueEur,
        pnlEur,
        pnlPct: pnlEur !== null ? (pnlEur / p.costEur) * 100 : null,
        dayPct: price !== null && quote?.previousClose ? ((price - quote.previousClose) / quote.previousClose) * 100 : null,
        weightPct: null,
        stop,
        stopDistPct: stop && price ? ((price - stop.trigger) / price) * 100 : null,
        riskEur: stop ? Math.min(0, (stop.trigger * Math.min(stop.qty, p.qty)) / fxNow - p.costEur * Math.min(1, stop.qty / p.qty)) : null,
      } satisfies LivePosition;
    });
    const total = rows.reduce((s, r) => s + (r.valueEur ?? 0), 0);
    return rows.map(r => ({ ...r, weightPct: r.valueEur !== null && total > 0 ? (r.valueEur / total) * 100 : null }));
  });

  readonly marketValueEur = computed(() => this.positions().reduce((s, p) => s + (p.valueEur ?? p.costEur), 0));
  readonly cashEur = computed(() => this.ledger().cashEur);
  readonly equityEur = computed(() => this.cashEur() + this.marketValueEur());
  readonly unrealizedEur = computed(() => this.positions().reduce((s, p) => s + (p.pnlEur ?? 0), 0));
  readonly realizedYtdEur = computed(() => {
    const y = String(new Date().getFullYear());
    return this.ledger().sales.filter(s => s.date.startsWith(y)).reduce((s, x) => s + x.pnlEur, 0);
  });
  readonly realizedTodayEur = computed(() => {
    const d = localDay(new Date());
    return this.ledger().sales.filter(s => s.date.startsWith(d)).reduce((s, x) => s + x.pnlEur, 0);
  });

  /**
   * Résultat du jour = valeur actuelle − valeur à la clôture précédente − apports nets du jour.
   * La valeur de la veille rejoue les transactions jusqu'à hier soir et valorise au cours de clôture précédent.
   */
  readonly dayPnlEur = computed(() => {
    const today = localDay(new Date());
    const txs = this.store.ctoTransactions();
    const before = computeLedger(txs, today);
    const quotes = this.market.quotes();
    let prevValue = before.cashEur;
    for (const p of before.positions) {
      const q = quotes[p.symbol];
      const cur = this.store.instruments()[p.symbol]?.currency ?? q?.currency ?? 'EUR';
      const fx = this.market.fx(cur) || 1;
      prevValue += q?.previousClose ? (p.qty * q.previousClose) / fx : p.costEur;
    }
    const flows = txs
      .filter(t => t.date.startsWith(today))
      .reduce((s, t) => s + (t.type === 'DEPOSIT' ? t.amount : t.type === 'WITHDRAWAL' ? -t.amount : 0), 0);
    return this.equityEur() - prevValue - flows;
  });

  readonly dailyLossLimitEur = computed(() => (this.equityEur() * this.store.settings().maxDailyLossPct) / 100);
  /** Risque total ouvert : somme des pertes si tous les stops sont touchés (positions sans stop : valeur entière). */
  readonly openRiskEur = computed(() =>
    this.positions().reduce((s, p) => s + (p.riskEur !== null ? -p.riskEur : p.valueEur ?? p.costEur), 0),
  );

  position(symbol: string): LivePosition | undefined {
    return this.positions().find(p => p.symbol === symbol);
  }
}
