import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { FORMAT_PIPES } from '../../shared/format';
import { TimeChart, TimeSeries } from '../../shared/time-chart';
import { SIM_VARIANTS, SIM_ZONES, SimRun, SimSnapshot, SimTrade, SimVariant, SimZone, maxDrawdown } from '../../core/simulation';
import { LOCALE } from '../../i18n/i18n';

type SimView = SimSnapshot & { createdAt: string; runs: SimRun[] };
type SimResponse = (SimView & { empty?: false; b?: SimView | null }) | { empty: true };

/**
 * Simulation de portefeuille : achats et ventes simulés d'après les « Meilleures convictions » du Hall of Targets
 * (npm run simulation). Synthèse, plus-values par période, courbe, lignes détenues, journal par jour, lignes vendues.
 */
@Component({
  selector: 'fa-simulation',
  imports: [RouterLink, TimeChart, ...FORMAT_PIPES],
  templateUrl: './simulation.html',
  styleUrl: './simulation.css',
})
export class SimulationPage {
  private readonly http = inject(HttpClient);

  protected readonly zones = SIM_ZONES;
  protected readonly zoneIds = Object.keys(SIM_ZONES) as SimZone[];
  protected readonly data = signal<SimResponse | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly zone = signal<'all' | SimZone>('all');
  protected readonly journalDays = signal(10);
  /** Jeu de règles de vente affiché : actuelles, ou nouvelles (portefeuille parallèle, mêmes achats). */
  protected readonly variant = signal<SimVariant>('a');
  protected readonly variants = SIM_VARIANTS;
  protected readonly variantIds = Object.keys(SIM_VARIANTS) as SimVariant[];

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      this.data.set(await firstValueFrom(this.http.get<SimResponse>('/api/simulation')));
      this.error.set(null);
    } catch (err) {
      const e = err as { error?: { error?: string }; message: string };
      this.error.set(e.error?.error ?? e.message);
    }
  }

  private readonly both = computed(() => {
    const d = this.data();
    return d && !d.empty ? { a: d as SimView, b: d.b ?? null } : null;
  });

  protected readonly hasB = computed(() => !!this.both()?.b);

  protected readonly sim = computed<SimView | null>(() => {
    const x = this.both();
    return x ? (this.variant() === 'b' && x.b ? x.b : x.a) : null;
  });

  /** Comparaison des deux jeux de règles de vente. */
  protected readonly compare = computed(() => {
    const x = this.both();
    if (!x?.b) return null;
    const row = (v: SimView) => {
      const total = v.valueEur - v.investedEur + v.realizedEur;
      const m1 = v.periods.find(p => p.id === '1m');
      return {
        value: v.valueEur, total, realized: v.realizedEur, held: v.positions.length, sold: v.closed.length,
        month: m1?.gainEur ?? null, monthPct: m1?.pct ?? null, monthPartial: m1?.partial ?? false,
        drawdown: maxDrawdown(v.history), alerts: v.positions.filter(p => p.watch).length,
      };
    };
    return { a: row(x.a), b: row(x.b) };
  });

  protected readonly totals = computed(() => {
    const s = this.sim();
    if (!s) return null;
    const latent = s.valueEur - s.investedEur;
    return { latent, latentPct: s.investedEur ? latent / s.investedEur : null, total: latent + s.realizedEur };
  });

  protected readonly positions = computed(() => {
    const z = this.zone();
    return (this.sim()?.positions ?? []).filter(p => z === 'all' || p.zone === z).sort((a, b) => b.perfEur - a.perfEur);
  });

  /** Répartition de la valeur par zone. */
  protected readonly allocation = computed(() => {
    const s = this.sim();
    if (!s?.valueEur) return [];
    return this.zoneIds.map(z => {
      const list = s.positions.filter(p => p.zone === z);
      const value = list.reduce((a, p) => a + p.valueEur, 0), cost = list.reduce((a, p) => a + p.costEur, 0);
      return { zone: z, n: list.length, value, share: value / s.valueEur, gain: value - cost, pct: cost ? value / cost - 1 : null };
    });
  });

  /** Journal regroupé par jour de simulation, du plus récent au plus ancien. */
  protected readonly journal = computed(() => {
    const groups = new Map<string, SimTrade[]>();
    for (const t of this.sim()?.journal ?? []) {
      const g = groups.get(t.date);
      if (g) g.push(t);
      else groups.set(t.date, [t]);
    }
    return [...groups].map(([date, trades]) => ({
      date, trades,
      buys: trades.filter(t => t.side === 'buy').length,
      sells: trades.filter(t => t.side === 'sell').length,
      bought: trades.filter(t => t.side === 'buy').reduce((a, t) => a + t.amountEur, 0),
      soldGain: trades.filter(t => t.side === 'sell').reduce((a, t) => a + (t.gainEur ?? 0), 0),
    }));
  });

  protected readonly closed = computed(() => [...(this.sim()?.closed ?? [])].sort((a, b) => (a.sellDate < b.sellDate ? 1 : -1)));

  protected readonly valueSeries = computed<TimeSeries[]>(() => {
    const h = this.sim()?.history ?? [];
    return [
      { name: 'Valeur du portefeuille', color: '#3a7bff', type: 'area', points: h.map(p => ({ day: p.date, value: p.valueEur })) },
      { name: 'Investi', color: '#8fa3c7', type: 'line', dashed: true, points: h.map(p => ({ day: p.date, value: p.investedEur })) },
    ];
  });

  protected readonly gainSeries = computed<TimeSeries[]>(() => {
    const h = this.sim()?.history ?? [];
    return [{
      name: 'Plus-value totale', color: '#2fd08a', type: 'histogram',
      points: h.map(p => ({ day: p.date, value: p.gainEur, color: p.gainEur >= 0 ? '#2fd08a' : '#f2556a' })),
    }];
  });

  protected date(d: string): string {
    return new Date(d + 'T12:00:00Z').toLocaleDateString(LOCALE, { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  protected shortDate(d: string): string {
    return new Date(d + 'T12:00:00Z').toLocaleDateString(LOCALE, { day: '2-digit', month: '2-digit', year: '2-digit' });
  }

  /** Fraction → points de pourcentage (le filtre pct attend des points). */
  protected p100(v: number | null | undefined): number | null {
    return v === null || v === undefined ? null : v * 100;
  }

  protected note(score: number | null): string {
    return score === null ? '—' : String(Math.round((score + 1) * 50));
  }
}
