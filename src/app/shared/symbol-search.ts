import { Component, inject, input, output, signal } from '@angular/core';
import { MarketService, SearchResult } from '../services/market';

/** Champ de recherche de valeur (nom ou ticker Yahoo : MC.PA, AAPL, ^FCHI…). */
@Component({
  selector: 'fa-symbol-search',
  template: `
    <div class="search" (focusout)="onBlur($event)">
      <input type="search" [placeholder]="placeholder()" [value]="query()" (input)="onInput($any($event.target).value)"
             (keydown)="onKey($event)" autocomplete="off" spellcheck="false" aria-label="Rechercher une valeur"
             role="combobox" [attr.aria-expanded]="open()" aria-controls="search-results" />
      @if (open() && (results().length || loading())) {
        <ul id="search-results" role="listbox">
          @if (loading() && !results().length) { <li class="hint">Recherche…</li> }
          @for (r of results(); track r.symbol; let i = $index) {
            <li role="option" [class.active]="i === cursor()" [attr.aria-selected]="i === cursor()"
                (mousedown)="$event.preventDefault()" (click)="choose(r)">
              <span class="s">{{ r.symbol }}</span>
              <span class="n">{{ r.name }}</span>
              <span class="x">{{ r.exchange }} · {{ r.type }}</span>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .search { position: relative; min-width: 240px; }
    ul { position: absolute; z-index: 30; top: calc(100% + 4px); left: 0; right: 0; min-width: 360px; margin: 0; padding: 4px 0; list-style: none;
         background: var(--deep); border: 1px solid var(--rule-strong); box-shadow: 0 12px 32px #000a; max-height: 360px; overflow-y: auto; }
    li { display: grid; grid-template-columns: 90px 1fr; gap: 0 10px; padding: 6px 10px; cursor: pointer; }
    li.active, li:hover { background: var(--hull-2); }
    .s { font: 600 13px var(--f-mono); color: var(--cyan); grid-row: span 2; align-self: center; }
    .n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .x { font-size: 12px; color: var(--ink-faint); }
    .hint { color: var(--ink-faint); display: block; }
  `,
})
export class SymbolSearch {
  private readonly market = inject(MarketService);
  readonly placeholder = input('Rechercher une action (nom ou ticker)…');
  readonly picked = output<SearchResult>();
  protected readonly query = signal('');
  protected readonly results = signal<SearchResult[]>([]);
  protected readonly loading = signal(false);
  protected readonly open = signal(false);
  protected readonly cursor = signal(0);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private seq = 0;

  protected onInput(v: string): void {
    this.query.set(v);
    this.open.set(true);
    if (this.timer) clearTimeout(this.timer);
    if (v.trim().length < 1) { this.results.set([]); return; }
    this.timer = setTimeout(async () => {
      const id = ++this.seq;
      this.loading.set(true);
      try {
        const res = await this.market.search(v.trim());
        if (id === this.seq) { this.results.set(res); this.cursor.set(0); }
      } catch {
        if (id === this.seq) this.results.set([]);
      } finally {
        if (id === this.seq) this.loading.set(false);
      }
    }, 250);
  }

  protected onKey(e: KeyboardEvent): void {
    const n = this.results().length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); this.cursor.set((this.cursor() + 1) % n); }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); this.cursor.set((this.cursor() - 1 + n) % n); }
    else if (e.key === 'Escape') this.open.set(false);
    else if (e.key === 'Enter') {
      e.preventDefault();
      const r = this.results()[this.cursor()];
      // Entrée sans résultat : on prend le ticker saisi tel quel.
      this.choose(r ?? { symbol: this.query().trim().toUpperCase(), name: this.query().trim(), exchange: '', type: 'EQUITY' });
    }
  }

  protected choose(r: SearchResult): void {
    if (!r.symbol) return;
    this.picked.emit(r);
    this.query.set('');
    this.results.set([]);
    this.open.set(false);
  }

  protected onBlur(e: FocusEvent): void {
    if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) this.open.set(false);
  }
}
