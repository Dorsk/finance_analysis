import { Injectable, computed, inject, signal } from '@angular/core';
import { MarketService } from './market';
import { CongressService } from './congress';
import { Candle } from '../core/indicators';
import { Breadth, benchmarkFor, buildPillars } from '../core/analysis';
import { SentimentSummary, subjectOf, summarize } from '../core/sentiment';
import { DeepEntry } from '../core/targets-v2';

/** Analyses simultanées : assez pour avancer vite, assez peu pour ne pas se faire bloquer par Yahoo / Google. */
const CONCURRENCY = 3;

/**
 * Analyse complète en arrière-plan d'une liste de valeurs (Hall of Targets v2), avec le même assemblage de piliers
 * que le panneau Trading. Les résultats restent en mémoire pendant la session (changement de page compris).
 */
@Injectable({ providedIn: 'root' })
export class DeepAnalysisService {
  private readonly market = inject(MarketService);
  private readonly congress = inject(CongressService);

  readonly entries = signal<Record<string, DeepEntry>>({});
  readonly vix = signal<Candle[]>([]);
  readonly world = signal<SentimentSummary | null>(null);
  readonly benches = signal<Record<string, Candle[]>>({});
  readonly contextError = signal<string | null>(null);
  /** Participation par zone, calculée par le Hall of Targets à partir de l'univers. */
  readonly breadth = signal<Partial<Record<'Amérique du Nord' | 'Europe', Breadth | null>>>({});
  /** Lot en cours : valeurs demandées et terminées. */
  readonly batch = signal({ total: 0, done: 0 });
  readonly running = computed(() => this.batch().done < this.batch().total);
  /** Lancement automatique déjà fait pendant cette session. */
  autoStarted = false;

  private queue: string[] = [];
  /** Génération : une analyse lancée avant une remise à zéro est ignorée à son retour. */
  private gen = 0;
  private workers = 0;
  private contextJob: Promise<void> | null = null;
  private readonly benchJobs = new Map<string, Promise<Candle[]>>();

  /** VIX, actualité mondiale et indices des deux zones (une fois par session, rechargeable). */
  loadContext(force = false): Promise<void> {
    if (this.contextJob && !force) return this.contextJob;
    if (force) this.benchJobs.clear();
    this.contextJob = (async () => {
      this.contextError.set(null);
      const [vix, news] = await Promise.allSettled([
        this.market.chart('^VIX', '1d', '6mo'),
        this.market.sentiment(null),
        this.bench('^GSPC'),
        this.bench('^STOXX'),
      ]);
      if (vix.status === 'fulfilled') this.vix.set(vix.value.candles);
      if (news.status === 'fulfilled') this.world.set(summarize(news.value.world, 24));
      if (vix.status === 'rejected' && news.status === 'rejected') this.contextError.set('Contexte de marché indisponible.');
    })();
    return this.contextJob;
  }

  /** Bougies journalières d'un indice de référence (chargées une seule fois). */
  bench(symbol: string): Promise<Candle[]> {
    let job = this.benchJobs.get(symbol);
    if (!job) {
      job = this.market.chart(symbol, '1d', '2y').then(
        d => {
          this.benches.update(b => ({ ...b, [symbol]: d.candles }));
          return d.candles;
        },
        () => [] as Candle[],
      );
      this.benchJobs.set(symbol, job);
    }
    return job;
  }

  /** Ajoute des valeurs à la file (celles déjà analysées sont ignorées, sauf `force`). */
  enqueue(symbols: string[], force = false): void {
    const current = this.entries();
    const todo = symbols.filter(s => {
      const st = current[s]?.status;
      return force ? st !== 'queued' && st !== 'running' : !st || st === 'error';
    });
    if (!todo.length) return;
    this.entries.update(e => ({ ...e, ...Object.fromEntries(todo.map(s => [s, { symbol: s, status: 'queued' as const }])) }));
    this.queue.push(...todo);
    const b = this.batch();
    this.batch.set(b.done < b.total ? { total: b.total + todo.length, done: b.done } : { total: todo.length, done: 0 });
    while (this.workers < CONCURRENCY && this.queue.length) void this.work();
  }

  /**
   * Remise à zéro complète : file vidée, analyses et contexte (VIX, indices, actualité mondiale) oubliés.
   * L'analyse automatique pourra se relancer.
   */
  reset(): void {
    this.gen++;
    this.queue.splice(0);
    this.entries.set({});
    this.batch.set({ total: 0, done: 0 });
    this.vix.set([]);
    this.world.set(null);
    this.benches.set({});
    this.benchJobs.clear();
    this.contextJob = null;
    this.contextError.set(null);
    this.autoStarted = false;
  }

  /** Vide la file d'attente (les analyses en cours se terminent). */
  cancel(): void {
    const dropped = this.queue.splice(0);
    this.entries.update(e => {
      const next = { ...e };
      for (const s of dropped) if (next[s]?.status === 'queued') delete next[s];
      return next;
    });
    this.batch.update(b => ({ total: b.total - dropped.length, done: b.done }));
  }

  private async work(): Promise<void> {
    this.workers++;
    try {
      // Opérations du Congrès : chargées une fois, un échec n'empêche pas l'analyse (pilier ignoré).
      await Promise.all([this.loadContext(), this.congress.load()]);
      for (let sym = this.queue.shift(); sym; sym = this.queue.shift()) {
        const gen = this.gen;
        this.set(sym, { symbol: sym, status: 'running' });
        const entry = await this.analyze(sym);
        if (gen !== this.gen) continue;
        this.set(sym, entry);
        this.batch.update(b => ({ ...b, done: b.done + 1 }));
      }
    } finally {
      this.workers--;
    }
  }

  private set(sym: string, entry: DeepEntry): void {
    this.entries.update(e => ({ ...e, [sym]: entry }));
  }

  private async analyze(symbol: string): Promise<DeepEntry> {
    const b = benchmarkFor(symbol);
    const [daily, fund, news, bench] = await Promise.allSettled([
      this.market.chart(symbol, '1d', '2y'),
      this.market.fundamentals(symbol),
      this.market.sentiment(symbol, false),
      this.bench(b.symbol),
    ]);
    if (daily.status === 'rejected') return { symbol, status: 'error', error: 'Historique indisponible' };
    const candles = daily.value.candles;
    const f = fund.status === 'fulfilled' ? fund.value : null;
    const pillars = buildPillars({
      symbol, candles, techLabel: 'Technique (journalier)', daily: candles, fund: f, price: candles.at(-1)?.c ?? null,
      bench: bench.status === 'fulfilled' ? bench.value : [], benchSymbol: b.symbol, benchLabel: b.label, vix: this.vix(),
      stockNews: news.status === 'fulfilled' ? summarize(news.value.stock, 48, undefined, 3, subjectOf(symbol, news.value)) : null, worldNews: this.world(),
      // L'univers ne contient que des actions : pas d'attente du type renvoyé par les fondamentaux.
      kind: 'equity',
      // Univers : valeurs américaines sans suffixe, européennes avec (.PA, .DE…).
      breadth: this.breadth()[symbol.includes('.') ? 'Europe' : 'Amérique du Nord'] ?? null,
      congress: this.congress.tradesFor(symbol),
    });
    return { symbol, status: 'done', at: Date.now(), pillars, nextEarnings: f?.nextEarnings ?? null };
  }
}
