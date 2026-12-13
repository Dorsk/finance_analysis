import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MarketService } from '../../services/market';
import { DeepAnalysisService } from '../../services/deep-analysis';
import { FORMAT_PIPES } from '../../shared/format';
import { Candle } from '../../core/indicators';
import { Fundamentals, InstrumentKind, Pillar, buildPillars, kindOf, macroPillar, synthesize } from '../../core/analysis';
import { summarize, subjectOf } from '../../core/sentiment';
import {
  REINFORCE_LABELS, ReinforceAction, ReinforceLine, globalAdvice, isBroad, isLeveraged, lineAdvice, trackedIndex,
} from '../../core/reinforce';

/** Ligne du PEA à analyser. */
export interface ReinforceInput {
  symbol: string;
  name: string;
  /** Poids dans les titres, en %. */
  weightPct: number;
}

interface Analysed {
  symbol: string;
  name: string;
  line: ReinforceLine;
  action: ReinforceAction;
  reason: string;
  index: string;
}

interface IndexView {
  symbol: string;
  label: string;
  fromHigh: number | null;
  vsMa200: number | null;
  context: number | null;
}

const sma = (xs: number[], n: number) => (xs.length >= n ? xs.slice(-n).reduce((a, b) => a + b, 0) / n : null);

/**
 * Panneau « Renforcer ? » du suivi PEA : pour chaque ligne, notes court terme (swing) et long terme de l'algorithme,
 * contexte de marché de l'indice suivi, levier et concentration → indication par ligne et d'ensemble.
 */
@Component({
  selector: 'fa-reinforce-panel',
  imports: [...FORMAT_PIPES],
  templateUrl: './reinforce-panel.html',
  styleUrl: './reinforce-panel.css',
})
export class ReinforcePanel {
  private readonly market = inject(MarketService);
  private readonly deep = inject(DeepAnalysisService);

  readonly lines = input.required<ReinforceInput[]>();

  protected readonly labels = REINFORCE_LABELS;
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly results = signal<Analysed[]>([]);
  protected readonly indices = signal<IndexView[]>([]);
  protected readonly vix = signal<{ last: number; avg: number | null } | null>(null);
  protected readonly at = signal<string | null>(null);

  /** Ligne du VIX en un seul texte (traduction). */
  protected readonly vixText = computed(() => {
    const v = this.vix();
    if (!v) return null;
    const f = (x: number) => x.toFixed(1).replace('.', ',');
    return `VIX (peur) ${f(v.last)}${v.avg !== null ? ` · moyenne 6 mois ${f(v.avg)}` : ''}`;
  });

  protected readonly global = computed(() => globalAdvice(this.results().map(r => ({ ...r.line, action: r.action }))));

  /** Symboles et poids arrondis : une nouvelle analyse seulement quand les lignes changent vraiment. */
  private readonly key = computed(() => this.lines().map(l => `${l.symbol}:${Math.round(l.weightPct)}`).sort().join());
  private lastKey = '';

  constructor() {
    effect(() => {
      const key = this.key();
      if (!key || key === this.lastKey) return;
      untracked(() => void this.run());
    });
  }

  async run(force = false): Promise<void> {
    const lines = this.lines();
    if (!lines.length) return;
    this.lastKey = this.key();
    this.loading.set(true);
    this.error.set(null);
    try {
      await this.deep.loadContext(force);
      const vix = this.deep.vix(), world = this.deep.world();
      const vixCloses = vix.map(c => c.c);
      this.vix.set(vixCloses.length ? { last: vixCloses.at(-1)!, avg: sma(vixCloses, Math.min(126, vixCloses.length)) } : null);
      const idx = new Map<string, IndexView>();
      const out = await Promise.all(lines.map(async (l): Promise<Analysed> => {
        const b = trackedIndex(l.symbol, l.name);
        const [daily, fund, bench] = await Promise.allSettled([
          this.market.chart(l.symbol, '1d', '2y'), this.market.fundamentals(l.symbol), this.deep.bench(b.symbol),
        ]);
        const f: Fundamentals | null = fund.status === 'fulfilled' ? fund.value : null;
        const benchC: Candle[] = bench.status === 'fulfilled' ? bench.value : [];
        const context = benchC.length ? macroPillar(vix, benchC, b.label, world, null).score : null;
        if (!idx.has(b.symbol) && benchC.length) {
          const cl = benchC.map(c => c.c), last = cl.at(-1)!, ma = sma(cl, 200);
          idx.set(b.symbol, { symbol: b.symbol, label: b.label, fromHigh: last / Math.max(...cl.slice(-252)) - 1, vsMa200: ma ? last / ma - 1 : null, context });
        }
        const leveraged = isLeveraged(l.name), broad = isBroad(l.name), weight = l.weightPct / 100;
        if (daily.status === 'rejected') {
          const line: ReinforceLine = { symbol: l.symbol, weight, swing: null, long: null, trend: null, context, belowMa200: null, leveraged, broad };
          return { symbol: l.symbol, name: l.name, line, index: b.label, ...lineAdvice(line) };
        }
        const candles = daily.value.candles;
        const kind: InstrumentKind = f ? kindOf(f) : /\b(etf|ucits|fund|fonds)\b/i.test(l.name) ? 'etf' : 'equity';
        let stockNews = null;
        if (kind === 'equity') {
          const n = await this.market.sentiment(l.symbol, false).catch(() => null);
          if (n) stockNews = summarize(n.stock, 48, undefined, 3, subjectOf(l.symbol, n));
        }
        const pillars: Pillar[] = buildPillars({
          symbol: l.symbol, candles, techLabel: 'Technique (journalier)', daily: candles, fund: f, price: candles.at(-1)?.c ?? null,
          bench: benchC, benchSymbol: b.symbol, benchLabel: b.label, vix, stockNews, worldNews: world, kind, breadth: null,
        });
        const closes = candles.map(c => c.c), ma200 = sma(closes, 200);
        const line: ReinforceLine = {
          symbol: l.symbol, weight, swing: synthesize(pillars, 'swing')?.score ?? null, long: synthesize(pillars, 'long')?.score ?? null,
          trend: pillars.find(p => p.id === 'trend')?.score ?? null, context,
          belowMa200: ma200 ? closes.at(-1)! < ma200 : null, leveraged, broad,
        };
        return { symbol: l.symbol, name: l.name, line, index: b.label, ...lineAdvice(line) };
      }));
      const order: Record<ReinforceAction, number> = { buy: 0, stagger: 1, hold: 2, avoid: 3 };
      this.results.set(out.sort((a, b) => order[a.action] - order[b.action] || b.line.weight - a.line.weight));
      this.indices.set([...idx.values()]);
      this.at.set(new Date().toISOString());
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.loading.set(false);
    }
  }

  protected note(s: number | null): string {
    return s === null ? '—' : String(Math.round((s + 1) * 50));
  }

  /** Couleur d'une note : à l'achat (> 55/100), à la vente (< 45/100) ou neutre. */
  protected tone(s: number | null): string {
    return s === null ? '' : s > 0.1 ? 'up' : s < -0.1 ? 'down' : '';
  }

  protected tagClass(a: ReinforceAction): string {
    return a === 'buy' ? 'tag buy' : a === 'stagger' ? 'tag on' : a === 'avoid' ? 'tag sell' : 'tag';
  }

  protected p100(v: number | null): number | null {
    return v === null ? null : v * 100;
  }
}
