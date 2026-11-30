import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../../services/store';
import { MarketService, fxSymbol } from '../../services/market';
import { PortfolioService } from '../../services/portfolio';
import { TX_LABELS, TxEditorService } from '../../shared/tx-editor';
import { TimeChart, TimeSeries } from '../../shared/time-chart';
import { FORMAT_PIPES, localIso } from '../../shared/format';
import { DailyClose, TimelinePoint, buildTimeline, maxDrawdown } from '../../core/timeline';
import { RoundTrip, tradeStats } from '../../core/ledger';
import { Transaction, TxType, totalFees } from '../../core/models';
import { download, fromCsv, toCsv } from './csv';

type Tab = 'evolution' | 'transactions' | 'ventes' | 'trades';
const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const SERIES = ['--s1', '--s2', '--s3', '--s4', '--s5', '--s6', '--s7'];

@Component({
  selector: 'fa-history',
  imports: [FormsModule, RouterLink, TimeChart, ...FORMAT_PIPES],
  templateUrl: './history.html',
  styles: `
    .tabs { justify-self: start; }
    .filters { display: flex; flex-wrap: wrap; gap: 10px; align-items: end; }
    .filters .field { min-width: 140px; }
    .note { max-width: 280px; overflow: hidden; text-overflow: ellipsis; color: var(--ink-faint); }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
    .file { display: none; }
    .small { font-size: 13px; }
    small { font-size: 11.5px; }
  `,
})
export class HistoryPage {
  protected readonly store = inject(StoreService);
  private readonly market = inject(MarketService);
  protected readonly p = inject(PortfolioService);
  protected readonly editor = inject(TxEditorService);
  protected readonly labels = TX_LABELS;
  protected readonly tab = signal<Tab>(readTab());

  // ---- Évolution --------------------------------------------------------------------------------
  private readonly closes = signal<Record<string, DailyClose[]>>({});
  protected readonly loadingCurves = signal(false);
  protected readonly curveErrors = signal<string[]>([]);
  protected readonly at = signal(localIso().slice(0, 10));

  private readonly symbols = computed(() => [...new Set(this.store.ctoTransactions().filter(t => t.symbol && (t.type === 'BUY' || t.type === 'SELL')).map(t => t.symbol!))].sort(), { equal: (a, b) => a.join() === b.join() });

  protected readonly timeline = computed<TimelinePoint[]>(() => {
    const instruments = this.store.instruments();
    const currencies: Record<string, string> = {};
    for (const s of this.symbols()) currencies[s] = instruments[s]?.currency ?? 'EUR';
    const all = this.closes();
    const fx: Record<string, DailyClose[]> = {};
    for (const cur of new Set(Object.values(currencies))) if (cur !== 'EUR' && all[fxSymbol(cur)]) fx[cur] = all[fxSymbol(cur)];
    // Le dernier point utilise le cours en direct.
    const closes: Record<string, DailyClose[]> = {};
    const today = localIso().slice(0, 10);
    for (const s of this.symbols()) {
      const live = this.market.quotes()[s]?.price;
      closes[s] = live ? [...(all[s] ?? []).filter(c => c.day < today), { day: today, close: live }] : all[s] ?? [];
    }
    return buildTimeline(this.store.ctoTransactions(), closes, currencies, fx, today);
  });

  protected readonly perf = computed(() => {
    const tl = this.timeline();
    const last = tl.at(-1);
    return {
      gain: last?.gainEur ?? 0,
      pct: last && last.netDepositsEur > 0 ? (last.gainEur / last.netDepositsEur) * 100 : null,
      drawdown: maxDrawdown(tl),
    };
  });

  protected readonly realizedTotal = computed(() => this.p.ledger().sales.reduce((s, x) => s + x.pnlEur, 0));

  protected readonly valueSeries = computed<TimeSeries[]>(() => {
    const tl = this.timeline();
    return [
      { name: 'Valeur du compte', color: css('--s1'), type: 'line', points: tl.map(p => ({ day: p.day, value: p.totalEur })) },
      { name: 'Apports nets', color: css('--ink-faint'), type: 'line', dashed: true, points: tl.map(p => ({ day: p.day, value: p.netDepositsEur })) },
    ];
  });

  protected readonly holdingSeries = computed<TimeSeries[]>(() => {
    const tl = this.timeline();
    // Les 7 plus grosses lignes (en valeur maximale) ont leur couleur ; le reste est regroupé dans « Autres ».
    const peak = new Map<string, number>();
    for (const p of tl) for (const [s, h] of Object.entries(p.holdings)) peak.set(s, Math.max(peak.get(s) ?? 0, h.valueEur));
    const ranked = [...peak.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s);
    const main = ranked.slice(0, ranked.length > 8 ? 7 : 8);
    const rest = ranked.slice(main.length);
    const series: TimeSeries[] = main.map((s, i) => ({
      name: s, color: css(SERIES[i] ?? '--s8'), type: 'area',
      points: tl.map(p => ({ day: p.day, value: p.holdings[s]?.valueEur ?? 0 })),
    }));
    if (rest.length) {
      series.push({ name: `Autres (${rest.length})`, color: css('--s8'), type: 'area', points: tl.map(p => ({ day: p.day, value: rest.reduce((sum, s) => sum + (p.holdings[s]?.valueEur ?? 0), 0) })) });
    }
    series.push({ name: 'Liquidités', color: '#3a4672', type: 'area', points: tl.map(p => ({ day: p.day, value: Math.max(0, p.cashEur) })) });
    return series;
  });

  protected readonly monthlySeries = computed<TimeSeries[]>(() => {
    const byMonth = new Map<string, number>();
    for (const s of this.p.ledger().sales) {
      const m = s.date.slice(0, 7) + '-01';
      byMonth.set(m, (byMonth.get(m) ?? 0) + s.pnlEur);
    }
    const up = css('--up'), down = css('--down');
    return [{
      name: 'Résultat réalisé du mois', color: up, type: 'histogram',
      points: [...byMonth.entries()].sort().map(([day, value]) => ({ day, value, color: value >= 0 ? up : down })),
    }];
  });

  protected readonly snapshot = computed(() => {
    const day = this.at();
    const tl = this.timeline();
    const point = [...tl].reverse().find(p => p.day <= day);
    if (!point) return null;
    const rows = Object.entries(point.holdings).map(([symbol, h]) => ({ symbol, ...h, weight: point.totalEur ? (h.valueEur / point.totalEur) * 100 : 0 }))
      .sort((a, b) => b.valueEur - a.valueEur);
    return { point, rows };
  });

  // ---- Transactions -----------------------------------------------------------------------------
  protected readonly fSymbol = signal('');
  protected readonly fType = signal<TxType | ''>('');
  protected readonly fYear = signal('');
  protected readonly importMsg = signal<string | null>(null);
  protected readonly years = computed(() => [...new Set(this.store.ctoTransactions().map(t => t.date.slice(0, 4)))].sort().reverse());
  protected readonly allSymbols = computed(() => [...new Set(this.store.ctoTransactions().map(t => t.symbol).filter((s): s is string => !!s))].sort());
  protected readonly txTypes = Object.keys(TX_LABELS) as TxType[];
  protected readonly filtered = computed(() =>
    this.store.ctoTransactions()
      .filter(t => (!this.fSymbol() || t.symbol === this.fSymbol()) && (!this.fType() || t.type === this.fType()) && (!this.fYear() || t.date.startsWith(this.fYear())))
      .sort((a, b) => b.date.localeCompare(a.date)),
  );
  protected readonly totalFees = totalFees;

  // ---- Ventes et trades -------------------------------------------------------------------------
  protected readonly sales = computed(() =>
    this.p.ledger().sales.filter(s => (!this.fYear() || s.date.startsWith(this.fYear())) && (!this.fSymbol() || s.symbol === this.fSymbol())).reverse(),
  );
  protected readonly salesTotal = computed(() => this.sales().reduce((acc, s) => ({ pnl: acc.pnl + s.pnlEur, fees: acc.fees + s.feesEur, proceeds: acc.proceeds + s.proceedsEur }), { pnl: 0, fees: 0, proceeds: 0 }));
  protected readonly trips = computed(() =>
    this.p.ledger().trips.filter(t => (!this.fYear() || t.closedAt.startsWith(this.fYear())) && (!this.fSymbol() || t.symbol === this.fSymbol())).reverse(),
  );
  protected readonly stats = computed(() => tradeStats(this.trips()));
  protected readonly bySetup = computed(() => {
    const groups = new Map<string, RoundTrip[]>();
    for (const t of this.trips()) groups.set(t.setup ?? '(sans)', [...(groups.get(t.setup ?? '(sans)') ?? []), t]);
    return [...groups.entries()].map(([setup, list]) => ({ setup, ...tradeStats(list) })).sort((a, b) => b.totalPnl - a.totalPnl);
  });
  protected readonly intradayShare = computed(() => {
    const t = this.trips();
    return t.length ? (t.filter(x => x.openedAt.slice(0, 10) === x.closedAt.slice(0, 10)).length / t.length) * 100 : null;
  });

  constructor() {
    effect(() => {
      const syms = this.symbols();
      const instruments = this.store.instruments();
      if (this.tab() !== 'evolution') return;
      untracked(() => void this.loadCurves(syms, instruments));
    });
    effect(() => {
      try { sessionStorage.setItem('fa-history-tab', this.tab()); } catch { /* indisponible */ }
    });
  }

  private loadedKey = '';
  private async loadCurves(symbols: string[], instruments: Record<string, { currency: string }>): Promise<void> {
    const first = this.store.ctoTransactions().reduce((m, t) => (t.date < m ? t.date : m), '9999');
    if (first === '9999') return;
    const years = (Date.now() - Date.parse(first)) / (365.25 * 864e5);
    const range = years < 0.9 ? '1y' : years < 1.9 ? '2y' : years < 4.9 ? '5y' : years < 9.9 ? '10y' : 'max';
    const fxs = [...new Set(symbols.map(s => instruments[s]?.currency ?? 'EUR'))].filter(c => c !== 'EUR' && c !== 'GBp').map(fxSymbol);
    const todo = [...symbols, ...fxs];
    const key = todo.join() + range;
    if (key === this.loadedKey) return;
    this.loadingCurves.set(true);
    const errors: string[] = [];
    const out: Record<string, DailyClose[]> = {};
    await Promise.all(todo.map(async s => {
      try { out[s] = await this.market.dailyCloses(s, range); }
      catch (e) { errors.push(`${s} : ${(e as { error?: { error?: string } }).error?.error ?? (e as Error).message}`); }
    }));
    this.closes.set(out);
    this.curveErrors.set(errors);
    this.loadedKey = key;
    this.loadingCurves.set(false);
  }

  protected edit(t: Transaction): void {
    this.editor.open(t);
  }

  protected remove(t: Transaction): void {
    if (confirm(`Supprimer ${TX_LABELS[t.type].toLowerCase()} du ${t.date.replace('T', ' ')} ${t.symbol ?? ''} ?`)) this.store.deleteTransaction(t.id);
  }

  protected exportCsv(): void {
    download(`transactions-${localIso().slice(0, 10)}.csv`, toCsv([...this.store.transactions()].sort((a, b) => a.date.localeCompare(b.date))), 'text/csv;charset=utf-8');
  }

  protected exportSales(): void {
    const head = 'date;symbole;quantite;prix_cession;cession_nette_eur;prix_revient_eur;plus_moins_value_eur;frais_vente_eur';
    const n = (v: number, d = 2) => v.toFixed(d).replace('.', ',');
    const rows = this.sales().map(s => [s.date, s.symbol, n(s.qty, 0), n(s.sellPrice, 4), n(s.proceedsEur), n(s.costEur), n(s.pnlEur), n(s.feesEur)].join(';'));
    download(`cessions-${this.fYear() || 'toutes'}.csv`, '﻿' + [head, ...rows].join('\r\n'), 'text/csv;charset=utf-8');
  }

  protected async importCsv(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const { items, errors } = fromCsv(await file.text());
    const known = new Set(this.store.transactions().map(t => t.id));
    const fresh = items.filter(t => !known.has(t.id));
    this.store.importTransactions(fresh);
    for (const sym of new Set(fresh.map(t => t.symbol).filter((s): s is string => !!s))) {
      if (!this.store.instruments()[sym]) {
        void this.market.quote(sym).then(q => this.store.ensureInstrument({ symbol: sym, name: q.name, exchange: q.exchange, currency: q.currency, ttf: sym.endsWith('.PA') })).catch(() => undefined);
      }
    }
    this.importMsg.set(`${fresh.length} transaction(s) importée(s)` + (items.length - fresh.length ? `, ${items.length - fresh.length} déjà présente(s)` : '') + (errors.length ? `. Rejets : ${errors.slice(0, 5).join(' ')}` : '.'));
  }
}

function readTab(): Tab {
  try {
    const t = sessionStorage.getItem('fa-history-tab');
    if (t === 'evolution' || t === 'transactions' || t === 'ventes' || t === 'trades') return t;
  } catch { /* indisponible */ }
  return 'evolution';
}
