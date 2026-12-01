import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../../services/store';
import { PortfolioService } from '../../services/portfolio';
import { MarketService } from '../../services/market';
import { FORMAT_PIPES } from '../../shared/format';
import { ScoredHeadline, SentimentSummary, subjectOf, summarize } from '../../core/sentiment';

/** Valeurs suivies analysées au maximum (positions d'abord, puis favoris). */
const MAX_SYMBOLS = 20;
/** Requêtes simultanées vers le serveur (chacune interroge plusieurs sources). */
const CONCURRENCY = 3;

interface Row { symbol: string; name: string; held: boolean; summary: SentimentSummary | null; status: 'loading' | 'done' | 'error' }
type Item = ScoredHeadline & { symbols: string[] };

/**
 * Actualité : mêmes sources et même notation que l'analyse (presse, communiqués à poids réduit, accroches minorées).
 * Fil filtrable par valeur suivie et par ton, et actualité mondiale (marchés).
 */
@Component({
  selector: 'fa-news',
  imports: [FormsModule, ...FORMAT_PIPES],
  templateUrl: './news.html',
  styleUrl: './news.css',
})
export class NewsPage {
  private readonly store = inject(StoreService);
  private readonly portfolio = inject(PortfolioService);
  private readonly market = inject(MarketService);

  protected readonly Math = Math;
  /** '' = toutes mes valeurs, '*' = marchés (actualité mondiale), sinon un symbole. */
  protected readonly scope = signal<string>('');
  protected readonly tone = signal<'all' | 'pos' | 'neg' | 'neutral'>('all');
  protected readonly hidePr = signal(false);
  protected readonly shown = signal(80);

  protected readonly rows = signal<Row[]>([]);
  protected readonly world = signal<SentimentSummary | null>(null);
  protected readonly worldError = signal<string | null>(null);

  /** Valeurs suivies : positions détenues puis favoris (hors indices). */
  private readonly targets = computed(() => {
    const held = new Set(this.portfolio.positions().map(p => p.symbol));
    const syms = [...new Set([...held, ...this.store.watchSymbols()])].filter(s => !s.startsWith('^')).slice(0, MAX_SYMBOLS);
    return syms.map(symbol => ({ symbol, held: held.has(symbol) }));
  }, { equal: (a, b) => a.map(x => x.symbol).join() === b.map(x => x.symbol).join() });

  /** Titres du périmètre choisi, dédoublonnés entre valeurs, du plus récent au plus ancien. */
  private readonly scopeItems = computed<Item[]>(() => {
    const scope = this.scope();
    if (scope === '*') return (this.world()?.items ?? []).map(n => ({ ...n, symbols: [] }));
    const byTitle = new Map<string, Item>();
    for (const r of this.rows()) {
      if (scope && r.symbol !== scope) continue;
      for (const n of r.summary?.items ?? []) {
        const k = n.title.toLowerCase();
        const seen = byTitle.get(k);
        if (seen) seen.symbols.push(r.symbol);
        else byTitle.set(k, { ...n, symbols: [r.symbol] });
      }
    }
    return [...byTitle.values()];
  });

  protected readonly counts = computed(() => {
    const l = this.scopeItems();
    return {
      all: l.length,
      pos: l.filter(n => n.score >= 0.05).length,
      neg: l.filter(n => n.score <= -0.05).length,
      neutral: l.filter(n => Math.abs(n.score) < 0.05).length,
      pr: l.filter(n => n.kind === 'pr').length,
    };
  });

  protected readonly items = computed(() => {
    const t = this.tone();
    return this.scopeItems()
      .filter(n => !(this.hidePr() && n.kind === 'pr'))
      .filter(n => t === 'all' || (t === 'pos' ? n.score >= 0.05 : t === 'neg' ? n.score <= -0.05 : Math.abs(n.score) < 0.05))
      .sort((a, b) => (b.time ?? 0) - (a.time ?? 0));
  });

  protected readonly loadingCount = computed(() => this.rows().filter(r => r.status === 'loading').length);

  constructor() {
    effect(() => {
      const list = this.targets();
      untracked(() => void this.loadAll(list));
    });
    void this.loadWorld();
    effect(() => {
      this.scope(); this.tone(); this.hidePr();
      untracked(() => this.shown.set(80));
    });
  }

  private seq = 0;
  private async loadAll(list: { symbol: string; held: boolean }[]): Promise<void> {
    const id = ++this.seq;
    const name = (s: string) => this.store.instruments()[s]?.name ?? this.market.quotes()[s]?.name ?? s;
    this.rows.set(list.map(t => ({ ...t, name: name(t.symbol), summary: null, status: 'loading' })));
    const queue = [...list];
    const worker = async () => {
      for (let t = queue.shift(); t; t = queue.shift()) {
        let summary: SentimentSummary | null = null;
        let status: Row['status'] = 'done';
        try {
          const r = await this.market.sentiment(t.symbol, false);
          summary = summarize(r.stock, 48, undefined, 3, subjectOf(t.symbol, r));
        } catch {
          status = 'error';
        }
        if (id !== this.seq) return;
        const sym = t.symbol;
        this.rows.update(rows => rows.map(r => (r.symbol === sym ? { ...r, summary, status } : r)));
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  }

  protected async loadWorld(): Promise<void> {
    this.worldError.set(null);
    try {
      this.world.set(summarize((await this.market.sentiment(null)).world, 24));
    } catch (e) {
      this.worldError.set((e as Error).message);
    }
  }

  protected refresh(): void {
    void this.loadAll(this.targets());
    void this.loadWorld();
  }

  protected toneLabel(score: number): string {
    return score >= 0.05 ? 'Positif' : score <= -0.05 ? 'Négatif' : 'Neutre';
  }

  protected zoneClass(score: number | null | undefined): string {
    if (score === null || score === undefined) return '';
    return score > 0.5 ? 'z-sb' : score > 0.1 ? 'z-b' : score >= -0.1 ? 'z-n' : score >= -0.5 ? 'z-s' : 'z-ss';
  }

  protected barLeft(score: number): number {
    return score < 0 ? 50 + score * 50 : 50;
  }

  protected ago(t: number | null | undefined): string {
    if (!t) return '';
    const h = (Date.now() / 1000 - t) / 3600;
    return h < 1 ? 'il y a < 1 h' : h < 48 ? `il y a ${Math.round(h)} h` : `il y a ${Math.round(h / 24)} j`;
  }

  protected fresh(t: number | null | undefined): boolean {
    return !!t && Date.now() / 1000 - t < 3 * 3600;
  }
}
