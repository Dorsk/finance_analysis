import { LANG } from '../../i18n/i18n';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MarketService, ChartData } from '../../services/market';
import { StoreService } from '../../services/store';
import { PortfolioService } from '../../services/portfolio';
import { TxEditorService } from '../../shared/tx-editor';
import { SymbolSearch } from '../../shared/symbol-search';
import { NewsList } from '../../shared/news-list';
import { Favorites } from '../../shared/favorites';
import { AnalysisPanel } from '../../shared/analysis-panel';
import { CandleChart, ChartLine, ChartMarker, Overlays, PriceScale } from '../../shared/candle-chart';
import { FORMAT_PIPES, priceDecimals } from '../../shared/format';
import { atr } from '../../core/indicators';
import { estimateFees, guessTtf, positionSize } from '../../core/fees';
import { ORDER_LABELS, distancePct, exitOrders } from '../../core/orders';
import { Order, Transaction, totalFees, uid } from '../../core/models';
import { shortName } from '../../shared/format';

interface ChartView {
  id: string;
  label: string;
  /** Taille des bougies (intervalle Yahoo). */
  bar: string;
  /** Libellé de la taille des bougies (ATR, analyse technique). */
  barLabel: string;
  /** Historique chargé (période Yahoo). */
  range: string;
  intraday: boolean;
  /** Période : toute la plage est affichée ; unité de temps : les 160 dernières bougies. */
  fit: boolean;
  /** Échelle logarithmique : variations lisibles en proportion sur de longues périodes. */
  log?: boolean;
  /** Recoupe l'historique aux N derniers jours (périodes absentes de Yahoo, ex. 3 ans). */
  days?: number;
}

/** Unités de temps : la taille des bougies, avec un historique adapté. */
const INTERVALS: ChartView[] = [
  { id: '1m', label: '1 min', bar: '1m', barLabel: '1 min', range: '1d', intraday: true, fit: false },
  { id: '5m', label: '5 min', bar: '5m', barLabel: '5 min', range: '5d', intraday: true, fit: false },
  { id: '15m', label: '15 min', bar: '15m', barLabel: '15 min', range: '1mo', intraday: true, fit: false },
  { id: '60m', label: '1 h', bar: '60m', barLabel: '1 h', range: '3mo', intraday: true, fit: false },
  { id: '1d', label: '1 J', bar: '1d', barLabel: '1 jour', range: '2y', intraday: false, fit: false },
  { id: '1wk', label: '1 S', bar: '1wk', barLabel: '1 semaine', range: '10y', intraday: false, fit: false },
];

/** Périodes : toute la période affichée, avec une taille de bougie lisible. */
const PERIODS: ChartView[] = [
  { id: 'p1mo', label: '1 mois', bar: '60m', barLabel: '1 h', range: '1mo', intraday: true, fit: true },
  { id: 'p3mo', label: '3 mois', bar: '1d', barLabel: '1 jour', range: '3mo', intraday: false, fit: true },
  { id: 'p6mo', label: '6 mois', bar: '1d', barLabel: '1 jour', range: '6mo', intraday: false, fit: true },
  { id: 'p1y', label: '1 an', bar: '1d', barLabel: '1 jour', range: '1y', intraday: false, fit: true },
  { id: 'p3y', label: '3 ans', bar: '1d', barLabel: '1 jour', range: '5y', intraday: false, fit: true, days: 3 * 365 },
  { id: 'p5y', label: '5 ans', bar: '1wk', barLabel: '1 semaine', range: '5y', intraday: false, fit: true, log: true },
  { id: 'pmax', label: 'Tout', bar: '1mo', barLabel: '1 mois', range: 'max', intraday: false, fit: true, log: true },
];
const VIEW_KEY = 'fa-chart-view';

const OVERLAY_LABELS: [keyof Overlays, string][] = [
  ['ema9', 'EMA 9'], ['ema21', 'EMA 21'], ['sma50', 'MM 50'], ['sma200', 'MM 200'], ['vwap', 'VWAP'],
  ['bb', 'Bollinger'], ['volume', 'Volume'], ['rsi', 'RSI'], ['macd', 'MACD'],
];

const OVERLAYS_KEY = 'fa-overlays';
const round = (v: number, p: number) => Number(v.toFixed(priceDecimals(p)));

@Component({
  selector: 'fa-trading',
  imports: [FormsModule, SymbolSearch, NewsList, Favorites, AnalysisPanel, CandleChart, ...FORMAT_PIPES],
  templateUrl: './trading.html',
  styleUrl: './trading.css',
})
export class TradingPage {
  /** Paramètre de route. */
  readonly symbol = input<string>();
  private readonly market = inject(MarketService);
  protected readonly store = inject(StoreService);
  protected readonly portfolio = inject(PortfolioService);
  protected readonly editor = inject(TxEditorService);
  private readonly router = inject(Router);

  protected readonly intervals = INTERVALS;
  protected readonly periods = PERIODS;
  protected readonly scales: [PriceScale, string, string][] = [
    ['price', 'Prix', 'Échelle en prix'],
    ['pct', '%', 'Variation en % depuis la première bougie visible'],
    ['log', 'Log', 'Échelle logarithmique : variations lisibles en proportion'],
  ];
  /** Choix explicite de l'échelle ; sinon automatique (logarithmique sur 5 ans et Tout). */
  protected readonly scaleChoice = signal<PriceScale | null>(loadScale());
  protected readonly scale = computed<PriceScale>(() => this.scaleChoice() ?? (this.interval().log ? 'log' : 'price'));
  protected readonly overlayLabels = OVERLAY_LABELS;
  protected readonly labels = ORDER_LABELS;
  protected readonly interval = signal<ChartView>(loadView());
  protected readonly overlays = signal<Overlays>(loadOverlays());
  protected readonly data = signal<ChartData | null>(null);
  protected readonly chartError = signal<string | null>(null);
  protected readonly loading = signal(false);

  protected readonly sym = computed(() => this.symbol()?.toUpperCase() ?? this.store.watchSymbols().find(s => !s.startsWith('^')) ?? '');
  protected readonly quote = computed(() => this.market.quotes()[this.sym()] ?? this.data()?.meta ?? null);
  protected readonly instrument = computed(() => this.store.instruments()[this.sym()]);
  protected readonly currency = computed(() => this.instrument()?.currency ?? this.quote()?.currency ?? 'EUR');
  protected readonly fx = computed(() => this.market.fx(this.currency()));
  protected readonly price = computed(() => this.quote()?.price ?? null);
  protected readonly change = computed(() => {
    const q = this.quote();
    return q?.price && q.previousClose ? ((q.price - q.previousClose) / q.previousClose) * 100 : null;
  });
  protected readonly position = computed(() => this.portfolio.position(this.sym()));
  protected readonly symOrders = computed(() => this.store.orders().filter(o => o.symbol === this.sym() && (o.status === 'ACTIVE' || o.status === 'TRIGGERED')));
  protected readonly symTx = computed(() => this.store.transactions().filter(t => t.symbol === this.sym()).sort((a, b) => b.date.localeCompare(a.date)));
  protected readonly atrValue = computed(() => {
    const c = this.data()?.candles ?? [];
    return c.length > 15 ? atr(c, 14).at(-1) ?? null : null;
  });
  protected readonly inWatchlist = computed(() => this.store.watchSymbols().includes(this.sym()));
  protected readonly newsNames = computed(() => [shortName(this.instrument()?.name ?? this.quote()?.name ?? '')]);
  protected readonly newsSymbols = computed(() => (this.sym() ? [this.sym()] : []), { equal: (a, b) => a[0] === b[0] });

  /** Panneau de droite : analyse de la valeur ou ticket d'ordre. */
  protected readonly panel = signal<'analysis' | 'order'>(loadPanel());

  // ---- Ticket d'ordre --------------------------------------------------------------------------
  protected readonly side = signal<'BUY' | 'SELL'>('BUY');
  protected readonly entry = signal<number | null>(null);
  protected readonly stop = signal<number | null>(null);
  protected readonly target = signal<number | null>(null);
  protected readonly qtyManual = signal<number | null>(null);
  protected readonly intraday = signal(true);
  protected readonly trailing = signal(false);
  protected readonly trailPct = signal(2);
  protected readonly riskPct = signal<number | null>(null);

  protected readonly entryPrice = computed(() => this.entry() ?? this.price() ?? 0);
  protected readonly effRiskPct = computed(() => this.riskPct() ?? this.store.settings().riskPerTradePct);
  protected readonly sizing = computed(() => {
    const e = this.entryPrice();
    const s = this.stop();
    if (!e || !s || s >= e || !(this.fx() > 0)) return null;
    return positionSize(this.store.broker(), {
      capitalEur: this.portfolio.equityEur(), cashEur: this.portfolio.cashEur(), riskPct: this.effRiskPct(),
      entry: e, stop: s, target: this.target() ?? undefined, currency: this.currency(), fx: this.fx(),
      ttf: this.instrument()?.ttf ?? false, ttfRatePct: this.store.settings().ttfRatePct, intraday: this.intraday(),
    });
  });
  protected readonly qty = computed(() => {
    if (this.qtyManual() !== null) return this.qtyManual()!;
    if (this.side() === 'SELL') return this.position()?.qty ?? 0;
    return this.sizing()?.qty ?? 0;
  });
  /** Bilan du ticket, frais compris, pour la quantité retenue (auto ou manuelle). */
  protected readonly ticket = computed(() => {
    const qty = this.qty();
    const e = this.entryPrice();
    const fx = this.fx() > 0 ? this.fx() : 1;
    const broker = this.store.broker();
    const cur = this.currency();
    const ttf = this.instrument()?.ttf ?? false;
    const ttfRatePct = this.store.settings().ttfRatePct;
    const feesAt = (side: 'BUY' | 'SELL', price: number) =>
      totalFees(estimateFees(broker, { side, qty, price, currency: cur, fx, ttf, ttfRatePct, intraday: this.intraday() }));
    const grossEur = (qty * e) / fx;
    if (this.side() === 'SELL') {
      const p = this.position();
      const fees = feesAt('SELL', e);
      const cost = p ? (p.costEur * Math.min(qty, p.qty)) / p.qty : 0;
      return { grossEur, buyFees: 0, sellFees: fees, totalEur: grossEur - fees, pnlEur: grossEur - fees - cost, riskEur: null, rewardEur: null, rr: null, feePct: grossEur ? (fees / grossEur) * 100 : null };
    }
    const buyFees = feesAt('BUY', e);
    const s = this.stop();
    const t = this.target();
    const riskEur = s ? (qty * (e - s)) / fx + buyFees + feesAt('SELL', s) : null;
    const rewardEur = t ? (qty * (t - e)) / fx - buyFees - feesAt('SELL', t) : null;
    const rt = buyFees + feesAt('SELL', t ?? e);
    return {
      grossEur, buyFees, sellFees: feesAt('SELL', t ?? e), totalEur: grossEur + buyFees, pnlEur: null, riskEur, rewardEur,
      rr: riskEur && rewardEur !== null && riskEur > 0 ? rewardEur / riskEur : null,
      feePct: grossEur ? (rt / grossEur) * 100 : null,
    };
  });
  protected readonly riskOfCapital = computed(() => {
    const r = this.ticket().riskEur;
    return r !== null && this.portfolio.equityEur() > 0 ? (r / this.portfolio.equityEur()) * 100 : null;
  });
  protected readonly ticketProblem = computed(() => {
    const e = this.entryPrice();
    if (!this.sym()) return 'Choisissez une valeur.';
    if (!(e > 0)) return 'Prix d\'entrée manquant.';
    if (!(this.qty() > 0)) return this.side() === 'BUY' && !this.stop() ? 'Indiquez un stop pour calculer la taille, ou une quantité.' : 'Quantité nulle.';
    if (this.side() === 'BUY') {
      if (this.stop() && this.stop()! >= e) return 'Le stop doit être sous le prix d\'entrée.';
      if (this.target() && this.target()! <= e) return 'L\'objectif doit être au-dessus du prix d\'entrée.';
      if (this.ticket().totalEur > this.portfolio.cashEur() + 0.01) return 'Liquidités insuffisantes.';
    } else if (this.qty() > (this.position()?.qty ?? 0)) {
      return 'Quantité supérieure à la position.';
    }
    return null;
  });

  protected readonly lines = computed<ChartLine[]>(() => {
    const out: ChartLine[] = [];
    const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    const p = this.position();
    if (p) {
      out.push({ price: p.pru, title: 'PRU', color: css('--cyan'), dashed: true });
      out.push({ price: p.breakEven, title: 'Seuil renta.', color: css('--ink-faint'), dashed: true });
    }
    for (const o of this.symOrders()) {
      const color = o.kind === 'TAKE_PROFIT' ? css('--up') : o.kind === 'STOP_LOSS' || o.kind === 'TRAILING_STOP' ? css('--down') : css('--warn');
      out.push({ price: o.trigger, title: ORDER_LABELS[o.kind].split(' ')[0] + (o.kind === 'TRAILING_STOP' ? ' suiv.' : ''), color });
    }
    if (this.side() === 'BUY') {
      if (this.stop()) out.push({ price: this.stop()!, title: 'Stop prévu', color: css('--down'), dashed: true });
      if (this.target()) out.push({ price: this.target()!, title: 'Objectif prévu', color: css('--up'), dashed: true });
      if (this.entry()) out.push({ price: this.entry()!, title: 'Entrée', color: css('--s1'), dashed: true });
    }
    return out;
  });
  protected readonly markers = computed<ChartMarker[]>(() =>
    this.symTx()
      .filter(t => t.type === 'BUY' || t.type === 'SELL')
      .map(t => ({ t: Math.floor(Date.parse(t.date) / 1000), side: t.type as 'BUY' | 'SELL', text: `${t.type === 'BUY' ? (LANG === 'en' ? 'B' : 'A') : LANG === 'en' ? 'S' : 'V'} ${t.qty}` })),
  );

  constructor() {
    // Chargement / rafraîchissement du graphique.
    effect(onCleanup => {
      const sym = this.sym();
      const iv = this.interval();
      if (!sym) return;
      untracked(() => {
        this.market.track(sym);
        void this.loadChart(sym, iv, true);
      });
      const timer = setInterval(() => void this.loadChart(sym, iv, false), iv.intraday ? 30_000 : 300_000);
      onCleanup(() => clearInterval(timer));
    });
    // Changement de valeur : ticket remis à zéro.
    effect(() => {
      this.sym();
      untracked(() => this.resetTicket());
    });
    effect(() => {
      try { localStorage.setItem(OVERLAYS_KEY, JSON.stringify(this.overlays())); } catch { /* stockage indisponible */ }
    });
    effect(() => {
      try { localStorage.setItem(PANEL_KEY, this.panel()); } catch { /* stockage indisponible */ }
    });
    effect(() => {
      try { localStorage.setItem(VIEW_KEY, this.interval().id); } catch { /* stockage indisponible */ }
    });
    effect(() => {
      const s = this.scaleChoice();
      try { if (s) localStorage.setItem(SCALE_KEY, s); else localStorage.removeItem(SCALE_KEY); } catch { /* stockage indisponible */ }
    });
  }

  private async loadChart(sym: string, iv: ChartView, first: boolean): Promise<void> {
    if (first) { this.loading.set(true); this.data.set(null); }
    try {
      const data = await this.market.chart(sym, iv.bar, iv.range);
      if (sym !== this.sym() || iv !== this.interval()) return;
      if (iv.days) {
        const from = Date.now() / 1000 - iv.days * 86400;
        data.candles = data.candles.filter(c => c.t >= from);
      }
      this.data.set(data);
      this.chartError.set(null);
      const inst = this.store.instruments()[sym];
      if (!inst || inst.currency !== data.meta.currency) {
        this.store.ensureInstrument({ symbol: sym, name: data.meta.name, exchange: data.meta.exchange, currency: data.meta.currency, ttf: inst?.ttf ?? guessTtf(sym, data.meta.type) });
      }
    } catch (err) {
      if (sym === this.sym()) this.chartError.set((err as { error?: { error?: string } }).error?.error ?? (err as Error).message);
    } finally {
      if (first) this.loading.set(false);
    }
  }

  protected go(symbol: string): void {
    void this.router.navigate(['/trading', symbol]);
  }

  /** Choisir l'échelle ; revenir à l'automatique si le choix correspond au réglage par défaut. */
  protected setScale(s: PriceScale): void {
    this.scaleChoice.set(s === (this.interval().log ? 'log' : 'price') ? null : s);
  }

  protected toggle(key: keyof Overlays): void {
    this.overlays.update(o => ({ ...o, [key]: !o[key] }));
  }

  /** Ouvre l'éditeur sur une transaction existante (modification ou suppression). */
  protected editTx(t: Transaction): void {
    this.editor.open(t);
  }

  protected toggleWatch(): void {
    const sym = this.sym();
    if (this.inWatchlist()) this.store.removeFavorite(sym);
    else this.store.addFavorite(sym);
  }

  protected setTtf(on: boolean): void {
    const i = this.instrument();
    if (i) this.store.setInstrument({ ...i, ttf: on });
  }

  protected resetTicket(): void {
    this.entry.set(null);
    this.stop.set(null);
    this.target.set(null);
    this.qtyManual.set(null);
    this.riskPct.set(null);
    this.trailing.set(false);
  }

  protected setSide(side: 'BUY' | 'SELL'): void {
    this.side.set(side);
    this.qtyManual.set(null);
  }

  // Raccourcis de placement du stop et de l'objectif.
  protected stopAtr(mult: number): void {
    const a = this.atrValue();
    const e = this.entryPrice();
    if (a && e) this.stop.set(round(e - mult * a, e));
  }
  protected stopPct(pct: number): void {
    const e = this.entryPrice();
    if (e) this.stop.set(round(e * (1 - pct / 100), e));
  }
  protected stopDayLow(): void {
    const low = this.quote()?.dayLow;
    const e = this.entryPrice();
    if (low && e && low < e) this.stop.set(round(low * 0.999, e));
  }
  protected targetR(r: number): void {
    const e = this.entryPrice();
    const s = this.stop();
    if (e && s && s < e) this.target.set(round(e + r * (e - s), e));
  }

  protected num(v: unknown): number | null {
    const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  /** Enregistre l'exécution (ouvre l'éditeur prérempli) puis pose stop / objectif en OCO. */
  protected execute(): void {
    if (this.ticketProblem()) return;
    const sym = this.sym();
    const fx = this.fx() > 0 ? Math.round(this.fx() * 10000) / 10000 : 1;
    if (this.side() === 'SELL') {
      this.editor.open({ type: 'SELL', symbol: sym, qty: this.qty(), price: this.entryPrice(), fx });
      return;
    }
    const stop = this.stop() ?? undefined;
    const target = this.target() ?? undefined;
    const validity = this.intraday() ? 'DAY' : 'GTC';
    const trail = this.trailing() && stop ? { pct: this.trailPct(), high: this.entryPrice() } : undefined;
    this.editor.open({ type: 'BUY', symbol: sym, qty: this.qty(), price: this.entryPrice(), fx }, t => {
      this.store.addOrders(exitOrders(sym, t.qty, stop, target, validity, trail));
      this.resetTicket();
    });
  }

  /** Ordre d'achat en attente : limite sous le cours, stop (cassure) au-dessus. */
  protected placePending(): void {
    if (this.ticketProblem() || !this.entry()) return;
    const price = this.price() ?? this.entry()!;
    const order: Order = {
      id: uid(), symbol: this.sym(), kind: this.entry()! <= price ? 'BUY_LIMIT' : 'BUY_STOP', qty: this.qty(), trigger: this.entry()!,
      validity: this.intraday() ? 'DAY' : 'GTC', status: 'ACTIVE', createdAt: new Date().toISOString(),
      planStop: this.stop() ?? undefined, planTarget: this.target() ?? undefined,
    };
    this.store.addOrders([order]);
    this.resetTicket();
  }

  protected cancelOrder(o: Order): void {
    this.store.patchOrder(o.id, { status: 'CANCELLED' });
  }

  /** Remonte le stop au seuil de rentabilité (position « gratuite »). */
  protected stopToBreakEven(o: Order): void {
    const p = this.position();
    if (p) this.store.patchOrder(o.id, { trigger: round(p.breakEven, p.breakEven) });
  }

  protected dist(o: Order): number {
    return distancePct(o, this.price() ?? NaN);
  }

  protected addProtection(): void {
    const p = this.position();
    const e = this.price();
    if (!p || !e) return;
    const a = this.atrValue();
    const stop = round(a ? e - 1.5 * a : e * 0.97, e);
    this.store.addOrders(exitOrders(p.symbol, p.qty, stop, undefined, 'GTC'));
  }
}

function loadView(): ChartView {
  try {
    const id = localStorage.getItem(VIEW_KEY);
    return [...INTERVALS, ...PERIODS].find(v => v.id === id) ?? INTERVALS[1];
  } catch {
    return INTERVALS[1];
  }
}

const SCALE_KEY = 'fa-chart-scale';
function loadScale(): PriceScale | null {
  try {
    const s = localStorage.getItem(SCALE_KEY);
    return s === 'price' || s === 'pct' || s === 'log' ? s : null;
  } catch {
    return null;
  }
}

const PANEL_KEY = 'fa-trading-panel';
function loadPanel(): 'analysis' | 'order' {
  try {
    return localStorage.getItem(PANEL_KEY) === 'order' ? 'order' : 'analysis';
  } catch {
    return 'analysis';
  }
}

function loadOverlays(): Overlays {
  const base: Overlays = { ema9: true, ema21: true, sma50: false, sma200: false, bb: false, vwap: true, volume: true, rsi: true, macd: false };
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(OVERLAYS_KEY) ?? '{}') };
  } catch {
    return base;
  }
}
