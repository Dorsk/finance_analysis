import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../../services/store';
import { MarketService, fxSymbol } from '../../services/market';
import { TX_LABELS, TxEditorService } from '../../shared/tx-editor';
import { SymbolSearch } from '../../shared/symbol-search';
import { TimeChart, TimeSeries } from '../../shared/time-chart';
import { FORMAT_PIPES, localIso } from '../../shared/format';
import { computeLedger } from '../../core/ledger';
import { DailyClose, TimelinePoint, buildTimeline, maxDrawdown } from '../../core/timeline';
import { PeaImport, RepriseLine, buildReprise, makePeaBackup, parsePeaBackup, peaEligibility, peaTax, xirr } from '../../core/pea';
import { download, fromCsv, toCsv } from '../../shared/csv';
import { Transaction, totalFees, uid } from '../../core/models';
import { guessTtf } from '../../core/fees';
import { tr } from '../../i18n/i18n';
import { ReinforceInput, ReinforcePanel } from './reinforce-panel';

const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const SERIES = ['--s1', '--s2', '--s3', '--s4', '--s5', '--s6', '--s7'];

interface DraftLine extends RepriseLine { name: string; }

@Component({
  selector: 'fa-pea',
  imports: [FormsModule, RouterLink, SymbolSearch, TimeChart, ReinforcePanel, ...FORMAT_PIPES],
  templateUrl: './pea.html',
  styleUrl: './pea.css',
})
export class PeaPage {
  protected readonly store = inject(StoreService);
  private readonly market = inject(MarketService);
  protected readonly editor = inject(TxEditorService);
  private readonly router = inject(Router);
  protected readonly labels = TX_LABELS;
  protected readonly totalFees = totalFees;

  protected readonly txs = this.store.peaTransactions;
  protected readonly settings = computed(() => this.store.settings().pea);
  protected readonly ledger = computed(() => computeLedger(this.txs()));

  // ---- Positions en direct ----------------------------------------------------------------------
  protected readonly positions = computed(() => {
    const quotes = this.market.quotes();
    const inst = this.store.instruments();
    const rows = this.ledger().positions.map(p => {
      const q = quotes[p.symbol];
      const currency = inst[p.symbol]?.currency ?? q?.currency ?? 'EUR';
      const fx = this.market.fx(currency) || 1;
      const price = q?.price ?? null;
      const valueEur = price !== null ? (p.qty * price) / fx : null;
      const pnlEur = valueEur !== null ? valueEur - p.costEur : null;
      const name = inst[p.symbol]?.name ?? q?.name ?? p.symbol;
      return {
        ...p, name, currency, price,
        pru: p.costLocal / p.qty,
        valueEur,
        pnlEur,
        pnlPct: pnlEur !== null ? (pnlEur / p.costEur) * 100 : null,
        dayEur: price !== null && q?.previousClose ? (p.qty * (price - q.previousClose)) / fx : null,
        dayPct: price !== null && q?.previousClose ? ((price - q.previousClose) / q.previousClose) * 100 : null,
        eligible: peaEligibility(p.symbol, name, q?.type ?? ''),
        weightPct: 0,
      };
    });
    const total = rows.reduce((s, r) => s + (r.valueEur ?? r.costEur), 0);
    return rows.map(r => ({ ...r, weightPct: total ? ((r.valueEur ?? r.costEur) / total) * 100 : 0 })).sort((a, b) => b.weightPct - a.weightPct);
  });

  /** Lignes transmises au panneau « Renforcer ? » (même référence tant que symboles et poids arrondis ne changent pas). */
  protected readonly reinforceLines = computed<ReinforceInput[]>(
    () => this.positions().map(p => ({ symbol: p.symbol, name: p.name, weightPct: p.weightPct })),
    { equal: (a, b) => a.map(x => `${x.symbol}:${Math.round(x.weightPct)}`).join() === b.map(x => `${x.symbol}:${Math.round(x.weightPct)}`).join() },
  );

  protected readonly cash = computed(() => this.ledger().cashEur);
  protected readonly marketValue = computed(() => this.positions().reduce((s, p) => s + (p.valueEur ?? p.costEur), 0));
  protected readonly total = computed(() => this.cash() + this.marketValue());
  protected readonly netDeposits = computed(() => this.ledger().depositsEur - this.ledger().withdrawalsEur);
  protected readonly gain = computed(() => this.total() - this.netDeposits());
  protected readonly gainPct = computed(() => (this.netDeposits() > 0 ? (this.gain() / this.netDeposits()) * 100 : null));
  protected readonly latent = computed(() => this.positions().reduce((s, p) => s + (p.pnlEur ?? 0), 0));
  protected readonly dayGain = computed(() => this.positions().reduce((s, p) => s + (p.dayEur ?? 0), 0));
  protected readonly dividends = computed(() => this.ledger().dividendsEur - this.ledger().withholdingEur);
  protected readonly realized = computed(() => this.ledger().sales.reduce((s, x) => s + x.pnlEur, 0));
  protected readonly ceilingPct = computed(() => Math.min(100, (this.ledger().depositsEur / (this.settings().ceiling || 150_000)) * 100));
  protected readonly tax = computed(() => peaTax(this.total(), this.netDeposits(), this.settings().openedAt, this.store.settings().taxRatePct));
  protected readonly annualized = computed(() => {
    const flows = this.txs()
      .filter(t => t.type === 'DEPOSIT' || t.type === 'WITHDRAWAL')
      .map(t => ({ date: t.date, amount: t.type === 'DEPOSIT' ? -t.amount : t.amount }))
      .sort((a, b) => a.date.localeCompare(b.date));
    if (!flows.length) return null;
    // Sous 3 mois, un rendement annualisé n'a pas de sens.
    if (Date.now() - Date.parse(flows[0].date) < 90 * 864e5) return null;
    return xirr([...flows, { date: localIso().slice(0, 10), amount: this.total() }]);
  });
  protected readonly best = computed(() => [...this.positions()].filter(p => p.pnlPct !== null).sort((a, b) => b.pnlPct! - a.pnlPct!)[0] ?? null);
  protected readonly worst = computed(() => [...this.positions()].filter(p => p.pnlPct !== null).sort((a, b) => a.pnlPct! - b.pnlPct!)[0] ?? null);
  protected readonly notEligible = computed(() => this.positions().filter(p => p.eligible === 'no'));
  protected readonly notEligibleList = computed(() => this.notEligible().map(p => p.symbol).join(', '));

  // ---- Historique (cours journaliers) -----------------------------------------------------------
  private readonly closes = signal<Record<string, DailyClose[]>>({});
  protected readonly loadingCurves = signal(false);
  private readonly symbols = computed(() => [...new Set(this.txs().filter(t => t.symbol).map(t => t.symbol!))].sort(), { equal: (a, b) => a.join() === b.join() });

  protected readonly timeline = computed<TimelinePoint[]>(() => {
    const txs = this.txs();
    if (!txs.length) return [];
    const inst = this.store.instruments();
    const currencies: Record<string, string> = {};
    for (const s of this.symbols()) currencies[s] = inst[s]?.currency ?? 'EUR';
    const all = this.closes();
    const fx: Record<string, DailyClose[]> = {};
    for (const c of new Set(Object.values(currencies))) if (c !== 'EUR' && all[fxSymbol(c)]) fx[c] = all[fxSymbol(c)];
    const today = localIso().slice(0, 10);
    const closes: Record<string, DailyClose[]> = {};
    for (const s of this.symbols()) {
      const live = this.market.quotes()[s]?.price;
      closes[s] = live ? [...(all[s] ?? []).filter(c => c.day < today), { day: today, close: live }] : all[s] ?? [];
    }
    return buildTimeline(txs, closes, currencies, fx, today);
  });

  protected readonly drawdown = computed(() => maxDrawdown(this.timeline()));
  protected readonly ytd = computed(() => {
    const tl = this.timeline();
    const y = String(new Date().getFullYear());
    const start = [...tl].reverse().find(p => p.day < `${y}-01-01`);
    const last = tl.at(-1);
    return start && last ? last.gainEur - start.gainEur : null;
  });

  protected readonly valueSeries = computed<TimeSeries[]>(() => {
    const tl = this.timeline();
    return [
      { name: 'Valeur du PEA', color: css('--s1'), type: 'line', points: tl.map(p => ({ day: p.day, value: p.totalEur })) },
      { name: 'Versements', color: css('--ink-faint'), type: 'line', dashed: true, points: tl.map(p => ({ day: p.day, value: p.netDepositsEur })) },
    ];
  });
  protected readonly gainSeries = computed<TimeSeries[]>(() => [
    { name: 'Gain cumulé', color: css('--s3'), type: 'area', points: this.timeline().map(p => ({ day: p.day, value: p.gainEur })) },
  ]);
  protected readonly monthlySeries = computed<TimeSeries[]>(() => {
    // Gain de chaque mois = variation du gain cumulé (hors versements) entre deux fins de mois.
    const ends = new Map<string, number>();
    for (const p of this.timeline()) ends.set(p.day.slice(0, 7), p.gainEur);
    const months = [...ends.keys()].sort();
    const up = css('--up'), down = css('--down');
    const points = months.slice(1).map((m, i) => {
      const v = ends.get(m)! - ends.get(months[i])!;
      return { day: `${m}-01`, value: v, color: v >= 0 ? up : down };
    });
    return [{ name: 'Gain du mois', color: up, type: 'histogram', points }];
  });
  protected readonly allocationSeries = computed<TimeSeries[]>(() => {
    const tl = this.timeline();
    const peak = new Map<string, number>();
    for (const p of tl) for (const [s, h] of Object.entries(p.holdings)) peak.set(s, Math.max(peak.get(s) ?? 0, h.valueEur));
    const ranked = [...peak.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s);
    const main = ranked.slice(0, ranked.length > 8 ? 7 : 8);
    const rest = ranked.slice(main.length);
    const series: TimeSeries[] = main.map((s, i) => ({
      name: s, color: css(SERIES[i] ?? '--s8'), type: 'area', points: tl.map(p => ({ day: p.day, value: p.holdings[s]?.valueEur ?? 0 })),
    }));
    if (rest.length) series.push({ name: `Autres (${rest.length})`, color: css('--s8'), type: 'area', points: tl.map(p => ({ day: p.day, value: rest.reduce((t, s) => t + (p.holdings[s]?.valueEur ?? 0), 0) })) });
    series.push({ name: 'Espèces', color: '#3a4672', type: 'area', points: tl.map(p => ({ day: p.day, value: Math.max(0, p.cashEur) })) });
    return series;
  });

  protected readonly journal = computed(() => [...this.txs()].sort((a, b) => b.date.localeCompare(a.date)));

  // ---- Reprise d'un PEA existant ----------------------------------------------------------------
  protected readonly draftOpened = signal('');
  protected readonly draftDeposits = signal<number | null>(null);
  protected readonly draftCash = signal<number | null>(0);
  protected readonly draftLines = signal<DraftLine[]>([]);
  protected readonly draftProblem = computed(() => {
    if (!this.draftOpened()) return 'Indiquez la date d’ouverture du PEA.';
    if (!(this.draftDeposits()! > 0)) return 'Indiquez le total de vos versements.';
    if (this.draftCash() === null || this.draftCash()! < 0) return 'Indiquez les espèces disponibles (0 si aucune).';
    if (!this.draftLines().length) return 'Ajoutez au moins une ligne.';
    if (this.draftLines().some(l => !(l.qty > 0) || !(l.pru > 0))) return 'Chaque ligne doit avoir une quantité et un PRU.';
    return null;
  });
  protected readonly draftCost = computed(() => this.draftLines().reduce((s, l) => s + (l.qty || 0) * (l.pru || 0), 0));

  constructor() {
    effect(() => {
      const syms = this.symbols();
      if (!syms.length) return;
      untracked(() => void this.loadCurves(syms));
    });
  }

  private loadedKey = '';
  private async loadCurves(symbols: string[]): Promise<void> {
    const first = this.txs().reduce((m, t) => (t.date < m ? t.date : m), '9999');
    const years = (Date.now() - Date.parse(first)) / (365.25 * 864e5);
    const range = years < 0.9 ? '1y' : years < 1.9 ? '2y' : years < 4.9 ? '5y' : years < 9.9 ? '10y' : 'max';
    const inst = this.store.instruments();
    const fxs = [...new Set(symbols.map(s => inst[s]?.currency ?? 'EUR'))].filter(c => c !== 'EUR' && c !== 'GBp').map(fxSymbol);
    const todo = [...symbols, ...fxs];
    const key = todo.join() + range;
    if (key === this.loadedKey) return;
    this.loadingCurves.set(true);
    const out: Record<string, DailyClose[]> = {};
    await Promise.all(todo.map(async s => {
      try { out[s] = await this.market.dailyCloses(s, range); } catch { /* valorisé au dernier prix de transaction */ }
    }));
    this.closes.set(out);
    this.loadedKey = key;
    this.loadingCurves.set(false);
  }

  protected addDraftLine(symbol: string, name: string): void {
    if (this.draftLines().some(l => l.symbol === symbol)) return;
    this.draftLines.update(l => [...l, { symbol, name, qty: 0, pru: 0 }]);
    void this.market.quote(symbol).catch(() => undefined);
  }

  protected patchDraft(i: number, patch: Partial<DraftLine>): void {
    this.draftLines.update(l => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  }

  protected removeDraft(i: number): void {
    this.draftLines.update(l => l.filter((_, j) => j !== i));
  }

  protected createTracking(): void {
    if (this.draftProblem()) return;
    const lines = this.draftLines();
    this.store.importTransactions(buildReprise({
      openedAt: this.draftOpened(), depositsEur: this.draftDeposits()!, cashEur: this.draftCash() ?? 0,
      lines: lines.map(({ symbol, qty, pru, date }) => ({ symbol, qty, pru, date })), today: localIso().slice(0, 10),
    }));
    this.store.patchSettings({ pea: { ...this.settings(), openedAt: this.draftOpened() } });
    for (const l of lines) {
      const q = this.market.quotes()[l.symbol];
      this.store.ensureInstrument({ symbol: l.symbol, name: q?.name ?? l.name, exchange: q?.exchange ?? '', currency: q?.currency ?? 'EUR', ttf: guessTtf(l.symbol, q?.type) });
    }
  }

  protected setOpened(v: string): void {
    this.store.patchSettings({ pea: { ...this.settings(), openedAt: v || null } });
  }

  protected setCeiling(v: number): void {
    this.store.patchSettings({ pea: { ...this.settings(), ceiling: v > 0 ? v : 150_000 } });
  }

  // ---- Journal ----------------------------------------------------------------------------------
  // ---- Sauvegarde (export / import) -------------------------------------------------------------
  protected readonly importMsg = signal<string | null>(null);
  protected readonly pending = signal<{ file: string; data: PeaImport; fresh: number } | null>(null);
  /** Confirmation d'effacement affichée dans la page. */
  protected readonly confirmClear = signal(false);

  /**
   * Efface tout le suivi PEA : transactions du PEA et date d'ouverture (le plafond est conservé).
   * Le compte-titres n'est jamais modifié. Avec `backup`, une sauvegarde JSON réimportable est d'abord téléchargée.
   */
  protected clearPea(backup: boolean): void {
    const n = this.txs().length;
    if (backup) this.exportJson();
    this.store.replaceAccountTransactions('PEA', []);
    this.store.patchSettings({ pea: { ...this.settings(), openedAt: null } });
    this.confirmClear.set(false);
    this.pending.set(null);
    this.importMsg.set(`Suivi PEA effacé (${n} transaction(s))${backup ? ' : sauvegarde téléchargée' : ''}. Le compte-titres n'est pas modifié.`);
  }

  protected exportJson(): void {
    const backup = makePeaBackup(this.store.transactions(), this.settings(), this.store.instruments());
    download(`suivi-pea-${localIso().slice(0, 10)}.json`, JSON.stringify(backup, null, 2), 'application/json');
  }

  protected exportCsv(): void {
    const list = [...this.txs()].sort((a, b) => a.date.localeCompare(b.date));
    download(`journal-pea-${localIso().slice(0, 10)}.csv`, toCsv(list), 'text/csv;charset=utf-8');
  }

  /** JSON (sauvegarde PEA ou complète) ou CSV du journal : analyse puis aperçu avant application. */
  protected async importFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const text = await file.text();
    let data: PeaImport;
    if (text.replace(/^﻿/, '').trimStart().startsWith('{')) {
      data = parsePeaBackup(text);
    } else {
      const csv = fromCsv(text);
      data = { transactions: csv.items.map(t => ({ ...t, account: 'PEA' as const })), pea: null, instruments: {}, errors: csv.errors };
    }
    if (!data.transactions.length) {
      this.importMsg.set(`Import impossible : ${data.errors[0] ?? 'aucune transaction trouvée.'}`);
      return;
    }
    const known = new Set(this.store.transactions().map(t => t.id));
    this.pending.set({ file: file.name, data, fresh: data.transactions.filter(t => !known.has(t.id)).length });
  }

  protected applyImport(mode: 'replace' | 'merge'): void {
    const p = this.pending();
    if (!p) return;
    const { transactions, pea, instruments } = p.data;
    if (mode === 'replace') {
      if (this.txs().length && !confirm(tr(`Remplacer les ${this.txs().length} transaction(s) PEA actuelles par celles du fichier ?`))) return;
      // Identifiants déjà utilisés par le compte-titres : on en génère de nouveaux pour éviter toute collision.
      const ctoIds = new Set(this.store.ctoTransactions().map(t => t.id));
      this.store.replaceAccountTransactions('PEA', transactions.map(t => (ctoIds.has(t.id) ? { ...t, id: uid() } : t)));
      if (pea) this.store.patchSettings({ pea: { ...this.settings(), ...pea } });
    } else {
      this.store.importTransactions(transactions);
      if (pea?.openedAt && !this.settings().openedAt) this.store.patchSettings({ pea: { ...this.settings(), openedAt: pea.openedAt } });
    }
    for (const i of Object.values(instruments)) if (!this.store.instruments()[i.symbol]) this.store.setInstrument(i);
    // Valeurs sans fiche (import CSV) : nom et devise récupérés auprès du marché.
    for (const sym of new Set(transactions.map(t => t.symbol).filter((s): s is string => !!s))) {
      if (this.store.instruments()[sym] || instruments[sym]) continue;
      void this.market.quote(sym).then(q => this.store.ensureInstrument({ symbol: sym, name: q.name, exchange: q.exchange, currency: q.currency, ttf: guessTtf(sym, q.type) })).catch(() => undefined);
    }
    this.importMsg.set(mode === 'replace' ? `Suivi PEA restauré : ${transactions.length} transaction(s).` : `${p.fresh} transaction(s) ajoutée(s) au suivi PEA.`);
    this.pending.set(null);
  }

  protected add(type: Transaction['type']): void {
    this.editor.open({ type, account: 'PEA' });
  }

  protected edit(t: Transaction): void {
    this.editor.open(t);
  }

  protected remove(t: Transaction): void {
    if (confirm(tr(`Supprimer ${TX_LABELS[t.type].toLowerCase()} du ${t.date.replace('T', ' ')} ${t.symbol ?? ''} ?`))) this.store.deleteTransaction(t.id);
  }

  protected open(symbol: string): void {
    void this.router.navigate(['/trading', symbol]);
  }

  protected sell(symbol: string, qty: number, price: number | null): void {
    this.editor.open({ type: 'SELL', symbol, qty, price: price ?? 0, account: 'PEA' });
  }

  protected buyMore(symbol: string, price: number | null): void {
    this.editor.open({ type: 'BUY', symbol, price: price ?? 0, account: 'PEA' });
  }

  protected years(v: number | null): string {
    if (v === null) return '—';
    const y = Math.floor(v);
    const m = Math.floor((v - y) * 12);
    return `${y} an${y > 1 ? 's' : ''}${m ? ` ${m} mois` : ''}`;
  }
}
