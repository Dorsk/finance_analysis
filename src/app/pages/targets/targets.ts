import { Component, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { StoreService } from '../../services/store';
import { FORMAT_PIPES } from '../../shared/format';
import { VERDICT_LABELS, Verdict } from '../../core/analysis';
import {
  FACTOR_LABELS, FactorId, INDEX_LABELS, IndexId, PROFILE_LABELS, PROFILE_WEIGHTS, Profile, REGIONS, Scored, TargetStock,
  regionOf, scoreStock, verdictCounts,
} from '../../core/targets';
import { guessTtf } from '../../core/fees';

interface TargetsResponse {
  builtAt: string;
  at: string;
  counts: Record<IndexId, number>;
  errors: string[];
  stocks: TargetStock[];
}

type SortKey = 'score' | 'range52w' | 'symbol' | 'price' | 'changePct' | 'forwardPE' | 'epsGrowth' | 'perf52w' | 'marketCapEur' | 'rating' | FactorId;
type Zone = 'all' | 'Amérique du Nord' | 'Europe';
const PREFS_KEY = 'fa-targets-prefs';

@Component({
  selector: 'fa-targets',
  imports: [FormsModule, ...FORMAT_PIPES],
  templateUrl: './targets.html',
  styleUrl: './targets.css',
})
export class TargetsPage {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  protected readonly store = inject(StoreService);

  protected readonly Math = Math;
  protected readonly verdictLabels = VERDICT_LABELS;
  protected readonly indexLabels = INDEX_LABELS;
  protected readonly indexIds = Object.keys(INDEX_LABELS) as IndexId[];
  protected readonly profileLabels = PROFILE_LABELS;
  protected readonly profiles = Object.keys(PROFILE_LABELS) as Profile[];
  protected readonly factorLabels = FACTOR_LABELS;
  protected readonly factorIds = Object.keys(FACTOR_LABELS) as FactorId[];
  protected readonly regions = REGIONS;
  protected readonly verdicts: Verdict[] = ['STRONG_BUY', 'BUY', 'NEUTRAL', 'SELL', 'STRONG_SELL'];

  protected readonly data = signal<TargetsResponse | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  private readonly prefs = loadPrefs();
  protected readonly profile = signal<Profile>(this.prefs.profile ?? 'balanced');
  protected readonly zone = signal<Zone>(this.prefs.zone ?? 'all');
  protected readonly region = signal<string>('');
  protected readonly indices = signal<IndexId[]>([]);
  protected readonly sector = signal('');
  protected readonly minCap = signal<number>(this.prefs.minCap ?? 0);
  /** Fourchette de cours en euros (null = pas de borne). */
  protected readonly minPrice = signal<number | null>(null);
  protected readonly maxPrice = signal<number | null>(null);
  protected readonly onlyBuys = signal<'all' | 'buy' | 'strong'>('all');
  protected readonly query = signal('');
  protected readonly sort = signal<{ key: SortKey; dir: 1 | -1 }>({ key: 'score', dir: -1 });
  protected readonly shown = signal(50);

  protected readonly weights = computed(() => PROFILE_WEIGHTS[this.profile()]);
  protected readonly scored = computed<Scored[]>(() => (this.data()?.stocks ?? []).map(s => scoreStock(s, this.profile())));
  protected readonly sectors = computed(() => [...new Set(this.scored().map(s => s.sector))].sort((a, b) => a.localeCompare(b)));
  protected readonly visibleRegions = computed(() =>
    REGIONS.filter(r => (this.zone() === 'all' || r.zone === this.zone()) && (!this.region() || r.id === this.region())),
  );

  /** Valeurs retenues par tous les filtres. */
  protected readonly filtered = computed(() => {
    const regions = new Set(this.visibleRegions().map(r => r.id));
    const idx = this.indices();
    const q = this.query().trim().toLowerCase();
    const sector = this.sector();
    const min = this.minCap() * 1e9;
    const only = this.onlyBuys();
    const pMin = this.minPrice(), pMax = this.maxPrice();
    return this.scored().filter(s => {
      const r = regionOf(s.country);
      if (!r || !regions.has(r.id)) return false;
      if (idx.length && !s.indices.some(i => idx.includes(i))) return false;
      if (sector && s.sector !== sector) return false;
      if (min && (s.marketCapEur ?? 0) < min) return false;
      if (pMin !== null || pMax !== null) {
        const p = s.priceEur;
        if (p === null || p === undefined) return false;
        if (pMin !== null && p < pMin) return false;
        if (pMax !== null && p > pMax) return false;
      }
      if (only === 'buy' && s.score <= 0.1) return false;
      if (only === 'strong' && s.score <= 0.5) return false;
      if (q && !s.symbol.toLowerCase().includes(q) && !s.name.toLowerCase().includes(q)) return false;
      return true;
    });
  });

  /** Podium par zone géographique : les 3 meilleures notes et la répartition des signaux. */
  protected readonly podiums = computed(() => {
    const list = this.filtered();
    return this.visibleRegions()
      .map(region => {
        const items = list.filter(s => region.countries.includes(s.country)).sort((a, b) => b.score - a.score);
        const counts = verdictCounts(items);
        return {
          region,
          total: items.length,
          top: items.slice(0, 3),
          dist: this.verdicts.map(v => ({ v, n: counts[v], pct: items.length ? (counts[v] / items.length) * 100 : 0 })),
          avg: items.length ? items.reduce((s, x) => s + x.score, 0) / items.length : null,
        };
      })
      .filter(p => p.total > 0);
  });

  protected readonly rows = computed(() => {
    const { key, dir } = this.sort();
    const val = (s: Scored): number | string | null =>
      key === 'symbol' ? s.symbol : key in FACTOR_LABELS ? s.factors[key as FactorId] : (s[key as keyof Scored] as number | null);
    return [...this.filtered()].sort((a, b) => {
      const va = val(a), vb = val(b);
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      return (typeof va === 'string' ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * dir;
    });
  });

  protected readonly favorites = computed(() => new Set(this.store.watchSymbols()));
  protected readonly countryCounts = computed(() => {
    const c = new Map<string, number>();
    for (const s of this.scored()) {
      const r = regionOf(s.country);
      if (r) c.set(r.id, (c.get(r.id) ?? 0) + 1);
    }
    return c;
  });

  constructor() {
    void this.load(false);
    effect(() => {
      const prefs = { profile: this.profile(), zone: this.zone(), minCap: this.minCap() };
      try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* indisponible */ }
    });
    // Nouveau filtre : on repart du haut du classement.
    effect(() => {
      this.filtered();
      this.shown.set(50);
    });
  }

  protected async load(refresh: boolean): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const params: Record<string, string> = refresh ? { refresh: '1' } : {};
      this.data.set(await firstValueFrom(this.http.get<TargetsResponse>('/api/targets', { params })));
    } catch (err) {
      const e = err as { status?: number; error?: { error?: string }; message: string };
      // Route absente : serveur local lancé avant l'ajout de cette page.
      this.error.set(
        e.status === 404 && e.error?.error === 'Route inconnue'
          ? 'le serveur local date d’avant cette page : arrêtez « npm run dev » (Ctrl+C) et relancez-le.'
          : e.error?.error ?? e.message,
      );
    } finally {
      this.loading.set(false);
    }
  }

  /** Champ vide ou invalide : pas de borne. */
  protected setPrice(which: 'min' | 'max', v: unknown): void {
    const n = v === '' || v === null || v === undefined ? null : Number(v);
    (which === 'min' ? this.minPrice : this.maxPrice).set(n !== null && Number.isFinite(n) && n >= 0 ? n : null);
  }

  protected setZone(z: Zone): void {
    this.zone.set(z);
    this.region.set('');
  }

  protected setRegion(id: string): void {
    this.region.set(this.region() === id ? '' : id);
  }

  protected toggleIndex(id: IndexId): void {
    this.indices.update(l => (l.includes(id) ? l.filter(x => x !== id) : [...l, id]));
  }

  protected sortBy(key: SortKey): void {
    const s = this.sort();
    // Les nombres commencent par le plus élevé, sauf PER et note des analystes (plus bas = mieux).
    const first: 1 | -1 = key === 'symbol' || key === 'forwardPE' || key === 'rating' ? 1 : -1;
    this.sort.set(s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: first });
  }

  protected mark(key: SortKey): string {
    const s = this.sort();
    return s.key === key ? (s.dir === 1 ? ' ▲' : ' ▼') : '';
  }

  protected open(symbol: string): void {
    void this.router.navigate(['/trading', symbol]);
  }

  protected toggleFavorite(s: Scored, e: Event): void {
    e.stopPropagation();
    if (this.favorites().has(s.symbol)) {
      this.store.removeFavorite(s.symbol);
      return;
    }
    this.store.addFavorite(s.symbol);
    this.store.ensureInstrument({ symbol: s.symbol, name: s.name, exchange: '', currency: s.currency, ttf: guessTtf(s.symbol) });
  }

  protected zoneClass(score: number | null): string {
    if (score === null) return '';
    return score > 0.5 ? 'z-sb' : score > 0.1 ? 'z-b' : score >= -0.1 ? 'z-n' : score >= -0.5 ? 'z-s' : 'z-ss';
  }

  protected verdictClass(v: Verdict): string {
    return { STRONG_BUY: 'z-sb', BUY: 'z-b', NEUTRAL: 'z-n', SELL: 'z-s', STRONG_SELL: 'z-ss' }[v];
  }

  protected compact(v: number | null): string {
    return v ? new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(v) : '—';
  }

  /** Note sur 100 pour la lecture (score −1…+1). */
  protected note(score: number): number {
    return Math.round((score + 1) * 50);
  }
}

function loadPrefs(): { profile?: Profile; zone?: Zone; minCap?: number } {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}');
  } catch {
    return {};
  }
}
