import { LOCALE } from '../i18n/i18n';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { MarketService, NewsItem } from '../services/market';

/** Fil d'actualité pour une liste de valeurs (ou général si vide). */
@Component({
  selector: 'fa-news-list',
  template: `
    @if (loading() && !items().length) { <p class="empty">Chargement de l'actualité…</p> }
    @if (error()) { <p class="notice">{{ error() }}</p> }
    <ul class="news">
      @for (n of items().slice(0, limit()); track n.id) {
        <li>
          <a [href]="n.link" target="_blank" rel="noopener noreferrer">{{ n.title }}</a>
          <span class="meta">
            <span [class.fresh]="isFresh(n)">{{ ago(n.time) }}</span> · {{ n.publisher }}
            @for (s of n.symbols.slice(0, 3); track s) { <span class="tag">{{ s }}</span> }
          </span>
        </li>
      } @empty {
        @if (!loading()) { <li class="empty">Aucune actualité récente.</li> }
      }
    </ul>
  `,
  styles: `
    .news { list-style: none; margin: 0; padding: 0; display: grid; }
    li { padding: 9px 0; border-bottom: 1px solid var(--rule); display: grid; gap: 3px; }
    li:last-child { border-bottom: 0; }
    a { color: var(--ink); text-decoration: none; font-weight: 500; line-height: 1.35; }
    a:hover { color: var(--cyan); text-decoration: underline; }
    .meta { font-size: 12px; color: var(--ink-faint); display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .fresh { color: var(--warn); font-weight: 600; }
  `,
})
export class NewsList {
  private readonly market = inject(MarketService);
  readonly symbols = input<string[]>([]);
  readonly names = input<string[]>([]);
  readonly limit = input(12);
  protected readonly items = signal<NewsItem[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  private seq = 0;

  constructor() {
    effect(onCleanup => {
      const symbols = this.symbols();
      const names = this.names();
      untracked(() => void this.load(symbols, names));
      // Actualisation toutes les 5 minutes.
      const timer = setInterval(() => void this.load(symbols, names), 300_000);
      onCleanup(() => clearInterval(timer));
    });
  }

  private async load(symbols: string[], names: string[]): Promise<void> {
    const id = ++this.seq;
    this.loading.set(true);
    try {
      const res = await this.market.news(symbols.slice(0, 12), names.slice(0, 12));
      if (id !== this.seq) return;
      this.items.set(res.items);
      this.error.set(res.errors.length ? `Source partiellement indisponible (${res.errors.length}).` : null);
    } catch (err) {
      if (id === this.seq) this.error.set(`Actualité indisponible : ${(err as Error).message}`);
    } finally {
      if (id === this.seq) this.loading.set(false);
    }
  }

  protected isFresh(n: NewsItem): boolean {
    return !!n.time && Date.now() / 1000 - n.time < 3 * 3600;
  }

  protected ago(t: number | null): string {
    if (!t) return '';
    const min = Math.round((Date.now() / 1000 - t) / 60);
    if (min < 60) return `il y a ${Math.max(1, min)} min`;
    if (min < 1440) return `il y a ${Math.round(min / 60)} h`;
    return new Date(t * 1000).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });
  }
}
