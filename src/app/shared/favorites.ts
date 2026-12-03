import { LOCALE, tr } from '../i18n/i18n';
import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { StoreService } from '../services/store';
import { MarketService, Quote } from '../services/market';
import { PortfolioService } from '../services/portfolio';
import { SymbolSearch } from './symbol-search';
import { FORMAT_PIPES, localIso } from './format';
import { guessTtf } from '../core/fees';
import {
  ImportEntry, SECTION_PREFIX, isSection, mergeWatchlist, parseWatchlist, sectionName, toTradingView, toWatchCsv,
} from '../core/watchlist';
import { download } from './csv';

type TypeFilter = 'all' | 'EQUITY' | 'ETF' | 'INDEX' | 'OTHER';
type SortKey = 'symbol' | 'price' | 'change' | 'changePct' | 'volume';

interface Row {
  kind: 'row';
  index: number;
  symbol: string;
  name: string;
  currency: string;
  price: number | null;
  change: number | null;
  changePct: number | null;
  volume: number | null;
  /** Position du cours dans la fourchette 52 semaines (0 → 100). */
  yearPos: number | null;
  yearLow: number | null;
  yearHigh: number | null;
  held: boolean;
}
interface SectionRow { kind: 'section'; index: number; name: string; count: number; collapsed: boolean; }

interface Pending { raw: string; symbol: string | null; name: string; status: 'ok' | 'resolved' | 'unknown'; }
interface ImportPreview { file: string; entries: (Pending | { section: string })[]; }

const TYPE_LABELS: [TypeFilter, string][] = [['all', 'Tous'], ['EQUITY', 'Actions'], ['ETF', 'ETF'], ['INDEX', 'Indices'], ['OTHER', 'Autres']];
const COLLAPSED_KEY = 'fa-fav-collapsed';

const typeOf = (q: Quote | undefined): TypeFilter =>
  !q?.type ? 'OTHER' : q.type === 'EQUITY' || q.type === 'ETF' || q.type === 'INDEX' ? q.type : 'OTHER';

/** Favoris (actions, ETF, indices…) avec sections, tri, import / export (TradingView, CSV, liste simple). */
@Component({
  selector: 'fa-favorites',
  imports: [SymbolSearch, ...FORMAT_PIPES],
  templateUrl: './favorites.html',
  styleUrl: './favorites.css',
})
export class Favorites {
  private readonly store = inject(StoreService);
  private readonly market = inject(MarketService);
  private readonly portfolio = inject(PortfolioService);
  /** Valeur affichée dans le graphique (mise en évidence). */
  readonly active = input('');
  readonly selected = output<string>();

  protected readonly typeLabels = TYPE_LABELS;
  protected readonly filter = signal<TypeFilter>('all');
  protected readonly sort = signal<{ key: SortKey; dir: 1 | -1 } | null>(null);
  protected readonly collapsed = signal<Set<string>>(loadCollapsed());
  protected readonly exportOpen = signal(false);
  protected readonly preview = signal<ImportPreview | null>(null);
  protected readonly importing = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly dragFrom = signal<number | null>(null);
  protected readonly dropAt = signal<number | null>(null);

  protected readonly count = computed(() => this.store.watchSymbols().length);
  protected readonly counts = computed(() => {
    const q = this.market.quotes();
    const c: Record<TypeFilter, number> = { all: 0, EQUITY: 0, ETF: 0, INDEX: 0, OTHER: 0 };
    for (const s of this.store.watchSymbols()) { c.all++; c[typeOf(q[s])]++; }
    return c;
  });

  protected readonly rows = computed<(Row | SectionRow)[]>(() => {
    const list = this.store.watchlist();
    const quotes = this.market.quotes();
    const instruments = this.store.instruments();
    const held = new Set(this.portfolio.positions().map(p => p.symbol));
    const f = this.filter();
    const sort = this.sort();
    const collapsed = this.collapsed();

    // Découpage en groupes : valeurs avant la première section, puis une section par groupe.
    const groups: { header: SectionRow | null; rows: Row[] }[] = [{ header: null, rows: [] }];
    list.forEach((entry, index) => {
      if (isSection(entry)) {
        const name = sectionName(entry);
        groups.push({ header: { kind: 'section', index, name, count: 0, collapsed: collapsed.has(name) }, rows: [] });
        return;
      }
      const q = quotes[entry];
      if (f !== 'all' && typeOf(q) !== f) return;
      const price = q?.price ?? null;
      const prev = q?.previousClose ?? null;
      const lo = q?.yearLow ?? null;
      const hi = q?.yearHigh ?? null;
      groups.at(-1)!.rows.push({
        kind: 'row', index, symbol: entry,
        name: instruments[entry]?.name ?? q?.name ?? '',
        currency: q?.currency ?? instruments[entry]?.currency ?? '',
        price,
        change: price !== null && prev ? price - prev : null,
        changePct: price !== null && prev ? ((price - prev) / prev) * 100 : null,
        volume: q?.volume ?? null,
        yearLow: lo, yearHigh: hi,
        yearPos: price !== null && lo !== null && hi !== null && hi > lo ? Math.min(100, Math.max(0, ((price - lo) / (hi - lo)) * 100)) : null,
        held: held.has(entry),
      });
    });

    const out: (Row | SectionRow)[] = [];
    for (const g of groups) {
      if (sort) {
        g.rows.sort((a, b) => {
          const va = a[sort.key];
          const vb = b[sort.key];
          if (va === null) return 1;
          if (vb === null) return -1;
          return (typeof va === 'string' ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * sort.dir;
        });
      }
      if (g.header) {
        // Avec un filtre, les sections vides sont masquées.
        if (f !== 'all' && !g.rows.length) continue;
        out.push({ ...g.header, count: g.rows.length });
        if (g.header.collapsed) continue;
      }
      out.push(...g.rows);
    }
    return out;
  });

  constructor() {
    effect(() => {
      try { localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...this.collapsed()])); } catch { /* indisponible */ }
    });
  }

  private readonly compactFmt = new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 });
  protected compact(v: number | null): string {
    return v ? this.compactFmt.format(v) : '—';
  }

  // ---- Liste ------------------------------------------------------------------------------------

  protected add(symbol: string, name: string, exchange: string, type: string): void {
    this.store.addFavorite(symbol);
    void this.market.quote(symbol)
      .then(q => this.store.ensureInstrument({ symbol, name: q.name || name, exchange: q.exchange || exchange, currency: q.currency, ttf: guessTtf(symbol, q.type || type) }))
      .catch(() => undefined);
  }

  protected remove(symbol: string, e: Event): void {
    e.stopPropagation();
    this.store.removeFavorite(symbol);
  }

  protected addSection(): void {
    const name = prompt(tr('Nom de la section (ex. ETF, Actions US, Indices) :'))?.trim();
    if (name) this.store.setWatchlist([...this.store.watchlist(), SECTION_PREFIX + name]);
  }

  protected renameSection(s: SectionRow, e: Event): void {
    e.stopPropagation();
    const name = prompt(tr('Nouveau nom de la section :'), s.name)?.trim();
    if (!name || name === s.name) return;
    const list = [...this.store.watchlist()];
    list[s.index] = SECTION_PREFIX + name;
    this.store.setWatchlist(list);
    if (this.collapsed().has(s.name)) this.toggleSection(name);
  }

  /** Supprime l'en-tête : ses valeurs rejoignent la section précédente. */
  protected deleteSection(s: SectionRow, e: Event): void {
    e.stopPropagation();
    this.store.setWatchlist(this.store.watchlist().filter((_, i) => i !== s.index));
  }

  protected toggleSection(name: string): void {
    this.collapsed.update(c => {
      const n = new Set(c);
      if (n.has(name)) n.delete(name);
      else n.add(name);
      return n;
    });
  }

  protected sortBy(key: SortKey): void {
    const cur = this.sort();
    // Cycle : croissant → décroissant → ordre manuel. Les nombres commencent par le plus grand.
    const first: 1 | -1 = key === 'symbol' ? 1 : -1;
    if (!cur || cur.key !== key) this.sort.set({ key, dir: first });
    else if (cur.dir === first) this.sort.set({ key, dir: (first * -1) as 1 | -1 });
    else this.sort.set(null);
  }

  protected sortMark(key: SortKey): string {
    const s = this.sort();
    return s?.key === key ? (s.dir === 1 ? ' ▲' : ' ▼') : '';
  }

  // ---- Glisser-déposer (ordre manuel) -------------------------------------------------------------

  protected dragStart(index: number, e: DragEvent): void {
    this.dragFrom.set(index);
    e.dataTransfer?.setData('text/plain', String(index));
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  }

  protected dragOver(index: number, e: DragEvent): void {
    if (this.dragFrom() === null) return;
    e.preventDefault();
    this.dropAt.set(index);
  }

  protected drop(index: number, e: DragEvent): void {
    e.preventDefault();
    const from = this.dragFrom();
    this.dragEnd();
    if (from === null || from === index) return;
    const list = [...this.store.watchlist()];
    const [item] = list.splice(from, 1);
    list.splice(from < index ? index - 1 : index, 0, item);
    this.store.setWatchlist(list);
  }

  /** Dépôt après la dernière ligne. */
  protected dropEnd(e: DragEvent): void {
    this.drop(this.store.watchlist().length, e);
  }

  protected dragEnd(): void {
    this.dragFrom.set(null);
    this.dropAt.set(null);
  }

  // ---- Export -----------------------------------------------------------------------------------

  protected exportTv(): void {
    const ex: Record<string, string> = {};
    for (const [s, q] of Object.entries(this.market.quotes())) ex[s] = q.exchange;
    for (const [s, i] of Object.entries(this.store.instruments())) ex[s] ??= i.exchange;
    download(`favoris-tradingview-${localIso().slice(0, 10)}.txt`, toTradingView(this.store.watchlist(), ex), 'text/plain;charset=utf-8');
    this.exportOpen.set(false);
  }

  protected exportCsv(): void {
    const q = this.market.quotes();
    const inst = this.store.instruments();
    const csv = toWatchCsv(this.store.watchlist(), s => ({
      symbol: s, name: inst[s]?.name ?? q[s]?.name ?? '', type: q[s]?.type ?? '', exchange: q[s]?.exchange ?? inst[s]?.exchange ?? '',
      currency: q[s]?.currency ?? inst[s]?.currency ?? '', price: q[s]?.price ?? null,
      changePct: q[s]?.price && q[s]?.previousClose ? ((q[s].price! - q[s].previousClose!) / q[s].previousClose!) * 100 : null,
    }));
    download(`favoris-${localIso().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8');
    this.exportOpen.set(false);
  }

  protected async copyTv(): Promise<void> {
    const ex: Record<string, string> = {};
    for (const [s, q] of Object.entries(this.market.quotes())) ex[s] = q.exchange;
    try {
      await navigator.clipboard.writeText(toTradingView(this.store.watchlist(), ex));
      this.message.set('Liste copiée au format TradingView.');
    } catch {
      this.message.set('Copie impossible dans ce navigateur.');
    }
    this.exportOpen.set(false);
  }

  // ---- Import -----------------------------------------------------------------------------------

  protected async importFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (file) await this.importText(await file.text(), file.name);
  }

  protected async importPaste(): Promise<void> {
    let text = '';
    try { text = await navigator.clipboard.readText(); } catch { /* repli sur la saisie */ }
    text ||= prompt(tr('Collez votre liste (export TradingView, symboles séparés par des virgules ou un par ligne) :')) ?? '';
    if (text.trim()) await this.importText(text, 'presse-papiers');
  }

  /** Analyse, vérifie chaque symbole auprès de Yahoo (recherche si besoin) puis affiche l'aperçu. */
  private async importText(text: string, file: string): Promise<void> {
    const parsed = parseWatchlist(text);
    if (!parsed.some(e => e.kind === 'symbol')) {
      this.message.set('Aucun symbole reconnu dans ce fichier.');
      return;
    }
    this.importing.set(true);
    this.message.set(null);
    try {
      const direct = parsed.flatMap(e => (e.kind === 'symbol' && e.yahoo ? [e.yahoo] : []));
      const quotes = new Map<string, Quote>();
      for (let i = 0; i < direct.length; i += 60) {
        for (const q of await this.market.fetchQuotes(direct.slice(i, i + 60))) if (!q.error) quotes.set(q.symbol, q);
      }
      const entries: ImportPreview['entries'] = [];
      const toSearch: { entry: Pending; e: Extract<ImportEntry, { kind: 'symbol' }> }[] = [];
      for (const e of parsed) {
        if (e.kind === 'section') { entries.push({ section: e.name }); continue; }
        const q = e.yahoo ? quotes.get(e.yahoo) : undefined;
        const entry: Pending = q ? { raw: e.raw, symbol: q.symbol, name: q.name, status: 'ok' } : { raw: e.raw, symbol: null, name: '', status: 'unknown' };
        entries.push(entry);
        if (!q) toSearch.push({ entry, e });
      }
      // Symboles non trouvés tels quels : recherche par ticker (ex. EURONEXT:ASML → ASML.AS).
      for (let i = 0; i < toSearch.length; i += 5) {
        await Promise.all(toSearch.slice(i, i + 5).map(async ({ entry, e }) => {
          const ticker = e.raw.split(':').pop()!.trim();
          try {
            const results = await this.market.search(ticker);
            const best = results.find(r => r.symbol.split('.')[0].toUpperCase() === ticker.toUpperCase()) ?? results[0];
            if (best) Object.assign(entry, { symbol: best.symbol, name: best.name, status: 'resolved' });
          } catch { /* reste inconnu */ }
        }));
      }
      this.preview.set({ file, entries });
    } catch (err) {
      this.message.set(`Import impossible : ${(err as Error).message}`);
    } finally {
      this.importing.set(false);
    }
  }

  protected readonly previewStats = computed(() => {
    const p = this.preview();
    const items = (p?.entries ?? []).filter((e): e is Pending => 'raw' in e);
    return {
      ok: items.filter(e => e.status === 'ok').length,
      resolved: items.filter(e => e.status === 'resolved'),
      unknown: items.filter(e => e.status === 'unknown'),
      sections: (p?.entries ?? []).filter(e => 'section' in e).length,
    };
  });

  protected applyImport(mode: 'merge' | 'replace'): void {
    const p = this.preview();
    if (!p) return;
    const incoming = p.entries.flatMap(e => ('section' in e ? [SECTION_PREFIX + e.section] : e.symbol ? [e.symbol] : []));
    if (mode === 'replace' && !confirm(tr(`Remplacer les ${this.count()} favoris actuels par cette liste ?`))) return;
    const next = mode === 'replace' ? incoming : mergeWatchlist(this.store.watchlist(), incoming);
    const added = next.filter(s => !isSection(s)).length - (mode === 'replace' ? 0 : this.count());
    this.store.setWatchlist(next);
    const quotes = this.market.quotes();
    for (const s of incoming) {
      const q = quotes[s];
      if (!isSection(s) && q && !this.store.instruments()[s]) {
        this.store.ensureInstrument({ symbol: s, name: q.name, exchange: q.exchange, currency: q.currency, ttf: guessTtf(s, q.type) });
      }
    }
    this.preview.set(null);
    this.message.set(mode === 'replace' ? `Liste remplacée : ${added} valeur(s).` : `${added} valeur(s) ajoutée(s).`);
  }
}

function loadCollapsed(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? '[]'));
  } catch {
    return new Set();
  }
}
