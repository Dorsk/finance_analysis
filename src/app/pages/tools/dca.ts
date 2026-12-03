import { LOCALE } from '../../i18n/i18n';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MarketService } from '../../services/market';
import { FORMAT_PIPES } from '../../shared/format';
import { TimeChart, TimeSeries } from '../../shared/time-chart';
import { SymbolSearch } from '../../shared/symbol-search';
import { DcaFrequency, FREQUENCY_LABELS, MonthlyPrice, dca, toMonthly } from '../../core/tools';

const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const KEY = 'fa-tool-dca';

export const DCA_PRESETS: { symbol: string; label: string; note: string }[] = [
  { symbol: '^SP500TR', label: 'S&P 500 (dividendes réinvestis)', note: 'Indice total return, le plus proche d’un ETF S&P 500 capitalisant.' },
  { symbol: '^GSPC', label: 'S&P 500 (hors dividendes)', note: 'Indice de prix : sous-estime le rendement d’environ 1,5 à 2 %/an.' },
  { symbol: '^NDX', label: 'Nasdaq 100', note: 'Indice de prix, hors dividendes.' },
  { symbol: '^FCHI', label: 'CAC 40', note: 'Indice de prix, hors dividendes (~3 %/an de dividendes en plus).' },
  { symbol: 'CW8.PA', label: 'ETF Amundi MSCI World (CW8)', note: 'ETF capitalisant en euros, éligible PEA, depuis 2010.' },
  { symbol: 'URTH', label: 'ETF iShares MSCI World (URTH)', note: 'ETF en dollars, depuis 2012.' },
];

interface Inputs {
  symbol: string; start: string; end: string; initial: number; amount: number; frequency: DcaFrequency;
  buyFeePct: number; terPct: number; toEur: boolean;
}
const DEFAULTS: Inputs = {
  symbol: '^SP500TR', start: '2000-01', end: '', initial: 1000, amount: 200, frequency: 'monthly', buyFeePct: 0, terPct: 0.07, toEur: true,
};

/** Simulateur d'investissement programmé (DCA) sur l'historique réel d'un indice, d'un ETF ou d'une action. */
@Component({
  selector: 'fa-dca',
  imports: [FormsModule, TimeChart, SymbolSearch, ...FORMAT_PIPES],
  templateUrl: './dca.html',
  styleUrl: './tools.css',
})
export class DcaPage {
  private readonly market = inject(MarketService);
  protected readonly presets = DCA_PRESETS;
  protected readonly frequencies = Object.keys(FREQUENCY_LABELS) as DcaFrequency[];
  protected readonly frequencyLabels = FREQUENCY_LABELS;
  protected readonly v = signal<Inputs>({ ...DEFAULTS, ...load() });

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Historique chargé : cours mensuels en devise d'origine et convertis en euros. */
  protected readonly data = signal<{ symbol: string; name: string; currency: string; raw: MonthlyPrice[]; eur: MonthlyPrice[] | null; fxFrom: string | null } | null>(null);

  protected readonly preset = computed(() => this.presets.find(p => p.symbol === this.v().symbol) ?? null);
  protected readonly prices = computed(() => {
    const d = this.data();
    if (!d) return [];
    return this.v().toEur && d.eur ? d.eur : d.raw;
  });
  protected readonly unit = computed(() => {
    const d = this.data();
    return !d || (this.v().toEur && d.eur) ? 'EUR' : d.currency === 'GBp' ? 'GBP' : d.currency;
  });
  protected readonly bounds = computed(() => {
    const p = this.prices();
    return p.length ? { min: p[0].month, max: p.at(-1)!.month } : null;
  });

  protected readonly result = computed(() => {
    const v = this.v();
    const b = this.bounds();
    if (!b) return null;
    const start = v.start && v.start > b.min ? v.start : b.min;
    const end = v.end && v.end < b.max ? v.end : b.max;
    return dca(this.prices(), {
      start, end, initial: +v.initial || 0, amount: +v.amount || 0, frequency: v.frequency, buyFeePct: +v.buyFeePct || 0, terPct: +v.terPct || 0,
    });
  });

  protected readonly series = computed<TimeSeries[]>(() => {
    const r = this.result();
    if (!r) return [];
    const day = (m: string) => `${m}-01`;
    return [
      { name: 'Portefeuille DCA', color: css('--s1'), type: 'area', points: r.points.map(p => ({ day: day(p.month), value: p.value })) },
      { name: 'Tout investi au départ', color: css('--s2'), type: 'line', points: r.points.map(p => ({ day: day(p.month), value: p.lumpSum })) },
      { name: 'Versements', color: css('--ink-faint'), type: 'line', dashed: true, points: r.points.map(p => ({ day: day(p.month), value: p.invested })) },
    ];
  });

  constructor() {
    effect(() => {
      const v = this.v();
      try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* indisponible */ }
    });
    effect(() => {
      const sym = this.v().symbol;
      untracked(() => void this.loadHistory(sym));
    });
  }

  private seq = 0;
  private async loadHistory(symbol: string): Promise<void> {
    const id = ++this.seq;
    this.loading.set(true);
    this.error.set(null);
    try {
      const chart = await this.market.chart(symbol, '1mo', 'max');
      if (id !== this.seq) return;
      const currency = chart.meta.currency || 'EUR';
      // Cours en pence (Londres) : ramenés en livres.
      const candles = currency === 'GBp' ? chart.candles.map(c => ({ ...c, c: c.c / 100 })) : chart.candles;
      const raw = toMonthly(candles);
      let eur: MonthlyPrice[] | null = null;
      let fxFrom: string | null = null;
      if (currency !== 'EUR') {
        const iso = currency === 'GBp' ? 'GBP' : currency;
        const fx = await this.market.chart(`EUR${iso}=X`, '1mo', 'max').catch(() => null);
        if (id !== this.seq) return;
        if (fx?.candles.length) {
          const map = new Map(toMonthly(fx.candles).map(x => [x.month, x.price]));
          eur = toMonthly(candles, map);
          fxFrom = [...map.keys()].sort()[0];
        }
      } else eur = raw;
      this.data.set({ symbol, name: chart.meta.name || symbol, currency, raw, eur, fxFrom });
    } catch (e) {
      if (id !== this.seq) return;
      const err = e as { error?: { error?: string }; message: string };
      this.error.set(err.error?.error ?? err.message);
      this.data.set(null);
    } finally {
      if (id === this.seq) this.loading.set(false);
    }
  }

  protected set<K extends keyof Inputs>(key: K, value: Inputs[K]): void {
    this.v.update(v => ({ ...v, [key]: value }));
  }

  protected reset(): void {
    this.v.set({ ...DEFAULTS });
  }

  /** Point de départ rapide : il y a N ans. */
  protected since(years: number): void {
    const max = this.bounds()?.max;
    if (!max) return;
    const [y, m] = max.split('-').map(Number);
    this.v.update(v => ({ ...v, start: `${y - years}-${String(m).padStart(2, '0')}`, end: '' }));
  }

  protected monthLabel(m: string | undefined): string {
    if (!m) return '—';
    const [y, mo] = m.split('-').map(Number);
    return new Date(y, mo - 1, 1).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
  }
}

function load(): Partial<Inputs> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}
