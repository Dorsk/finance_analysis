import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { LowerCasePipe } from '@angular/common';
import { MarketService } from '../services/market';
import { FORMAT_PIPES } from './format';
import { Candle } from '../core/indicators';
import {
  Fundamentals, HORIZON_LABELS, Horizon, Pillar, VERDICT_LABELS, Verdict, consensusPillar, fundPillar, fundamentalsPillar,
  horizonFor, riskProfile, synthesize, technicalPillar, trendPillar,
} from '../core/analysis';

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

  protected readonly kind = computed(() => {
    const t = this.fund()?.type ?? '';
    return t === 'ETF' || t === 'MUTUALFUND' ? 'etf' : t === 'EQUITY' ? 'equity' : 'other';
  });

  protected readonly pillars = computed<Pillar[]>(() => {
    const daily = this.daily();
    const f = this.fund();
    // En journalier ou hebdo, le graphique et la tendance utilisent les mêmes bougies : la technique suffit.
    const tech = technicalPillar(this.candles(), `Technique (${this.intervalLabel()})`);
    const list: Pillar[] = [tech, trendPillar(daily)];
    if (this.kind() === 'equity') list.push(fundamentalsPillar(f), consensusPillar(f, this.price()));
    else if (this.kind() === 'etf') list.push(fundPillar(f, daily));
    return list;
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
    const [daily, fund] = await Promise.allSettled([this.market.chart(sym, '1d', '2y'), this.market.fundamentals(sym)]);
    if (id !== this.seq) return;
    if (daily.status === 'fulfilled') this.daily.set(daily.value.candles);
    if (fund.status === 'fulfilled') this.fund.set(fund.value);
    if (daily.status === 'rejected') this.error.set('Historique journalier indisponible.');
    this.loading.set(false);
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
    return v ? new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(v) : '—';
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
