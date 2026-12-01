import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../../services/store';
import { FORMAT_PIPES } from '../../shared/format';
import { TimeChart, TimeSeries } from '../../shared/time-chart';
import { ENVELOPE_LABELS, Envelope, compound } from '../../core/tools';

const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const KEY = 'fa-tool-compound';

interface Inputs {
  initial: number; monthly: number; ratePct: number; years: number; feesPct: number; raisePct: number; inflationPct: number;
  envelope: Envelope; crash: boolean; every: number; dropPct: number;
}
const DEFAULTS: Inputs = {
  initial: 1000, monthly: 100, ratePct: 7, years: 15, feesPct: 0.2, raisePct: 0, inflationPct: 2, envelope: 'PEA', crash: false, every: 5, dropPct: 20,
};

/** Calculateur d'intérêts composés : versements, frais, fiscalité française, krachs, inflation. */
@Component({
  selector: 'fa-compound',
  imports: [FormsModule, TimeChart, ...FORMAT_PIPES],
  templateUrl: './compound.html',
  styleUrl: './tools.css',
})
export class CompoundPage {
  private readonly store = inject(StoreService);
  protected readonly envelopes = Object.keys(ENVELOPE_LABELS) as Envelope[];
  protected readonly envelopeLabels = ENVELOPE_LABELS;
  protected readonly v = signal<Inputs>({ ...DEFAULTS, ...load() });

  protected readonly result = computed(() => {
    const v = this.v();
    return compound({
      initial: +v.initial || 0, monthly: +v.monthly || 0, ratePct: +v.ratePct || 0, years: +v.years || 0, feesPct: +v.feesPct || 0,
      raisePct: +v.raisePct || 0, inflationPct: +v.inflationPct || 0, envelope: v.envelope, pfuPct: this.store.settings().taxRatePct,
      crash: { enabled: v.crash, every: +v.every || 5, dropPct: +v.dropPct || 0 },
    });
  });

  /** Années projetées sur le calendrier, pour l'axe du graphique. */
  protected readonly series = computed<TimeSeries[]>(() => {
    const now = new Date().getFullYear();
    const day = (y: number) => `${now + y}-01-01`;
    const r = this.result();
    const start = { year: 0, value: +this.v().initial || 0, contributed: +this.v().initial || 0, real: +this.v().initial || 0 };
    const rows = [start, ...r.years];
    return [
      { name: 'Capital', color: css('--s1'), type: 'area', points: rows.map(x => ({ day: day(x.year), value: x.value })) },
      { name: 'Versements', color: css('--ink-faint'), type: 'line', dashed: true, points: rows.map(x => ({ day: day(x.year), value: x.contributed })) },
      { name: 'Pouvoir d’achat', color: css('--s4'), type: 'line', points: rows.map(x => ({ day: day(x.year), value: x.real })) },
    ];
  });

  /** Part des intérêts dans le capital final. */
  protected readonly gainShare = computed(() => {
    const r = this.result();
    return r.gross > 0 ? Math.max(0, r.gain) / r.gross : 0;
  });

  constructor() {
    effect(() => {
      const v = this.v();
      try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* indisponible */ }
    });
  }

  protected set<K extends keyof Inputs>(key: K, value: Inputs[K]): void {
    this.v.update(v => ({ ...v, [key]: value }));
  }

  protected reset(): void {
    this.v.set({ ...DEFAULTS });
  }
}

function load(): Partial<Inputs> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}
