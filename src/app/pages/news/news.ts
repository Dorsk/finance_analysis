import { Component, computed, inject, signal } from '@angular/core';
import { StoreService } from '../../services/store';
import { PortfolioService } from '../../services/portfolio';
import { MarketService } from '../../services/market';
import { NewsList } from '../../shared/news-list';
import { shortName } from '../dashboard/dashboard';

@Component({
  selector: 'fa-news',
  imports: [NewsList],
  template: `
    <div class="wrap page">
      <header class="page-head">
        <div class="stack" style="gap:4px">
          <p class="eyebrow">Sources : Google Actualités (FR), Yahoo Finance</p>
          <h1 class="page-title">Actualité</h1>
        </div>
      </header>
      <div class="seg filters">
        <button type="button" [class.on]="filter() === ''" (click)="filter.set('')">Toutes mes valeurs</button>
        <button type="button" [class.on]="filter() === '*'" (click)="filter.set('*')">Marchés</button>
        @for (s of targets(); track s.symbol) {
          <button type="button" [class.on]="filter() === s.symbol" (click)="filter.set(s.symbol)">{{ s.symbol }}</button>
        }
      </div>
      <section class="card">
        <fa-news-list [symbols]="symbols()" [names]="names()" [limit]="60" />
      </section>
    </div>
  `,
  styles: `.filters { justify-self: start; }`,
})
export class NewsPage {
  private readonly store = inject(StoreService);
  private readonly portfolio = inject(PortfolioService);
  private readonly market = inject(MarketService);
  protected readonly filter = signal('');
  protected readonly targets = computed(() => {
    const syms = [...new Set([...this.portfolio.positions().map(p => p.symbol), ...this.store.watchSymbols()])].filter(s => !s.startsWith('^'));
    return syms.map(symbol => ({ symbol, name: shortName(this.store.instruments()[symbol]?.name ?? this.market.quotes()[symbol]?.name ?? '') }));
  });
  private readonly selection = computed(() => {
    const f = this.filter();
    if (f === '*') return [];
    return f ? this.targets().filter(t => t.symbol === f) : this.targets().slice(0, 12);
  });
  protected readonly symbols = computed(() => this.selection().map(t => t.symbol), { equal: (a, b) => a.join() === b.join() });
  protected readonly names = computed(() => this.selection().map(t => t.name), { equal: (a, b) => a.join() === b.join() });
}
