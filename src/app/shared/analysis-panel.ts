import { LOCALE } from '../i18n/i18n';
import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { LowerCasePipe } from '@angular/common';
import { MarketService } from '../services/market';
import { CongressService } from '../services/congress';
import { FORMAT_PIPES } from './format';
import { Candle } from '../core/indicators';
import {
  Fundamentals, HORIZON_LABELS, Horizon, Pillar, VERDICT_LABELS, Verdict, benchmarkFor, buildPillars, horizonFor, kindOf, riskProfile,
  synthesize,
} from '../core/analysis';
import { SentimentSummary, subjectOf, summarize } from '../core/sentiment';

const HORIZON_KEY = 'fa-analysis-horizon';

/** Arc d'un demi-cercle (jauge) entre deux scores de −1 à +1. */
function arc(from: number, to: number, r = 80, cx = 100, cy = 96): string {
  const ang = (s: number) => Math.PI - ((s + 1) / 2) * Math.PI;
  const pt = (s: number) => [cx + r * Math.cos(ang(s)), cy - r * Math.sin(ang(s))];
  const [x1, y1] = pt(from);
  const [x2, y2] = pt(to);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

const ZONES: { from: number; to: number; cls: string }[] = [
  { from: -1, to: -0.5, cls: 'z-ss' }, { from: -0.5, to: -0.1, cls: 'z-s' }, { from: -0.1, to: 0.1, cls: 'z-n' },
  { from: 0.1, to: 0.5, cls: 'z-b' }, { from: 0.5, to: 1, cls: 'z-sb' },
];

/**
 * Analyse d'une action ou d'un ETF : jauge achat fort → vente forte, piliers pondérés selon l'horizon,
 * détail de chaque indicateur, consensus des analystes, risque et ratios clés.
 */
@Component({
  selector: 'fa-analysis',
  imports: [LowerCasePipe, ...FORMAT_PIPES],
  templateUrl: './analysis-panel.html',
  styleUrl: './analysis-panel.css',
})
export class AnalysisPanel {
  private readonly market = inject(MarketService);
  private readonly congress = inject(CongressService);
  readonly symbol = input.required<string>();
  /** Bougies de l'unité de temps affichée (notation technique). */
  readonly candles = input<Candle[]>([]);
  readonly interval = input('5m');
  readonly intervalLabel = input('5 min');
  readonly price = input<number | null>(null);
  readonly currency = input('EUR');
  /** Demande d'ouverture du ticket d'ordre. */
  readonly order = output<void>();

  protected readonly Math = Math;
  protected readonly zones = ZONES.map(z => ({ ...z, d: arc(z.from + 0.012, z.to - 0.012) }));
  protected readonly verdictLabels = VERDICT_LABELS;
  protected readonly horizonLabels = HORIZON_LABELS;
  protected readonly horizons: Horizon[] = ['intraday', 'swing', 'long'];
  protected readonly horizonChoice = signal<Horizon | null>(loadHorizon());
  protected readonly horizon = computed(() => this.horizonChoice() ?? horizonFor(this.interval()));
  protected readonly daily = signal<Candle[]>([]);
  protected readonly fund = signal<Fundamentals | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly open = signal<string | null>(null);
  protected readonly bench = computed(() => benchmarkFor(this.symbol()));
  protected readonly benchDaily = signal<Candle[]>([]);
  protected readonly vix = signal<Candle[]>([]);
  protected readonly stockNews = signal<SentimentSummary | null>(null);
  protected readonly worldNews = signal<SentimentSummary | null>(null);

  protected readonly kind = computed(() => kindOf(this.fund()));

  protected readonly pillars = computed<Pillar[]>(() => {
    const b = this.bench();
    return buildPillars({
      symbol: this.symbol(), candles: this.candles(), techLabel: `Technique (${this.intervalLabel()})`, daily: this.daily(),
      fund: this.fund(), price: this.price(), bench: this.benchDaily(), benchSymbol: b.symbol, benchLabel: b.label,
      vix: this.vix(), stockNews: this.stockNews(), worldNews: this.worldNews(), congress: this.congress.tradesFor(this.symbol()),
    });
  });
  /** Publication de résultats imminente : forte volatilité possible, signal moins fiable. */
  protected readonly earningsSoon = computed(() => {
    const t = this.fund()?.nextEarnings;
    if (!t) return null;
    const days = (t * 1000 - Date.now()) / 86400000;
    return days <= 10 ? { date: t, days: Math.max(0, Math.ceil(days)) } : null;
  });
  protected readonly synthesis = computed(() => synthesize(this.pillars(), this.horizon()));
  protected readonly needle = computed(() => {
    const s = this.synthesis()?.score ?? 0;
    const a = Math.PI - ((s + 1) / 2) * Math.PI;
    return { x: 100 + 66 * Math.cos(a), y: 96 - 66 * Math.sin(a) };
  });
  protected readonly risk = computed(() => riskProfile(this.daily()));
  protected readonly recos = computed(() => {
    const r = this.fund()?.recommendations;
    if (!r) return null;
    const total = r.strongBuy + r.buy + r.hold + r.sell + r.strongSell;
    if (!total) return null;
    return [
      { label: 'Achat fort', n: r.strongBuy, cls: 'z-sb' }, { label: 'Achat', n: r.buy, cls: 'z-b' }, { label: 'Conserver', n: r.hold, cls: 'z-n' },
      { label: 'Vente', n: r.sell, cls: 'z-s' }, { label: 'Vente forte', n: r.strongSell, cls: 'z-ss' },
    ].map(x => ({ ...x, pct: (x.n / total) * 100 }));
  });
  protected readonly targetPos = computed(() => {
    const f = this.fund();
    const p = this.price();
    if (!f?.targetLow || !f.targetHigh || !f.targetMean || !p || f.targetHigh <= f.targetLow) return null;
    const lo = Math.min(f.targetLow, p), hi = Math.max(f.targetHigh, p);
    const at = (v: number) => ((v - lo) / (hi - lo)) * 100;
    return { price: at(p), mean: at(f.targetMean), low: at(f.targetLow), high: at(f.targetHigh), upside: f.targetMean / p - 1 };
  });

  constructor() {
    void this.congress.load();
    effect(() => {
      const sym = this.symbol();
      untracked(() => void this.load(sym));
    });
    effect(() => {
      const h = this.horizonChoice();
      try { if (h) localStorage.setItem(HORIZON_KEY, h); else localStorage.removeItem(HORIZON_KEY); } catch { /* indisponible */ }
    });
  }

  private seq = 0;
  private async load(sym: string): Promise<void> {
    const id = ++this.seq;
    this.loading.set(true);
    this.error.set(null);
    this.daily.set([]);
    this.fund.set(null);
    this.benchDaily.set([]);
    this.stockNews.set(null);
    // Contexte (indice, VIX, actualité) chargé en parallèle, sans retarder la jauge.
    void this.loadContext(sym, id);
    const [daily, fund] = await Promise.allSettled([this.market.chart(sym, '1d', '2y'), this.market.fundamentals(sym)]);
    if (id !== this.seq) return;
    if (daily.status === 'fulfilled') this.daily.set(daily.value.candles);
    if (fund.status === 'fulfilled') this.fund.set(fund.value);
    if (daily.status === 'rejected') this.error.set('Historique journalier indisponible.');
    this.loading.set(false);
  }

  private async loadContext(sym: string, id: number): Promise<void> {
    const [bench, vix, news] = await Promise.allSettled([
      this.market.chart(benchmarkFor(sym).symbol, '1d', '2y'),
      this.vix().length ? Promise.resolve(null) : this.market.chart('^VIX', '1d', '6mo'),
      this.market.sentiment(sym),
    ]);
    if (id !== this.seq) return;
    if (bench.status === 'fulfilled') this.benchDaily.set(bench.value.candles);
    if (vix.status === 'fulfilled' && vix.value) this.vix.set(vix.value.candles);
    if (news.status === 'fulfilled') {
      this.stockNews.set(summarize(news.value.stock, 48, undefined, 3, subjectOf(sym, news.value)));
      this.worldNews.set(summarize(news.value.world, 24));
    }
  }

  protected setHorizon(h: Horizon): void {
    // Revenir à l'horizon automatique s'il correspond à l'unité de temps.
    this.horizonChoice.set(h === horizonFor(this.interval()) ? null : h);
  }

  protected toggle(id: string): void {
    this.open.set(this.open() === id ? null : id);
  }

  protected zoneClass(score: number | null): string {
    if (score === null) return '';
    return score > 0.5 ? 'z-sb' : score > 0.1 ? 'z-b' : score >= -0.1 ? 'z-n' : score >= -0.5 ? 'z-s' : 'z-ss';
  }

  /** Ton d'un titre d'actualité (ce n'est pas une recommandation). */
  protected toneLabel(score: number): string {
    return score >= 0.05 ? 'Positif' : score <= -0.05 ? 'Négatif' : 'Neutre';
  }

  protected voteLabel(score: number): string {
    return score > 0.1 ? 'Achat' : score < -0.1 ? 'Vente' : 'Neutre';
  }

  protected verdictClass(v: Verdict | undefined): string {
    return v === 'STRONG_BUY' ? 'z-sb' : v === 'BUY' ? 'z-b' : v === 'SELL' ? 'z-s' : v === 'STRONG_SELL' ? 'z-ss' : 'z-n';
  }

  protected groups(p: Pillar): { name: string | undefined; signals: Pillar['signals'] }[] {
    const names = [...new Set(p.signals.map(s => s.group))];
    return names.map(name => ({ name, signals: p.signals.filter(s => s.group === name) }));
  }

  protected countVotes(signals: Pillar['signals'], v: number): number {
    return signals.filter(x => x.score === v).length;
  }

  protected compact(v: number | null | undefined): string {
    return v ? new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 }).format(v) : '—';
  }
}

function loadHorizon(): Horizon | null {
  try {
    const h = localStorage.getItem(HORIZON_KEY);
    return h === 'intraday' || h === 'swing' || h === 'long' ? h : null;
  } catch {
    return null;
  }
}
