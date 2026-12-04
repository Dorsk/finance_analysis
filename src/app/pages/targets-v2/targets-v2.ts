import { LOCALE } from '../../i18n/i18n';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { LowerCasePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { StoreService } from '../../services/store';
import { CongressService } from '../../services/congress';
import { CongressStats } from '../../core/congress';
import { DeepAnalysisService } from '../../services/deep-analysis';
import { FORMAT_PIPES } from '../../shared/format';
import { HORIZON_LABELS, Horizon, MACRO_GROUPS, Pillar, PillarId, VERDICT_LABELS, Verdict, breadthOf, macroPillar } from '../../core/analysis';
import {
  INDEX_LABELS, IndexId, PROFILE_LABELS, Profile, REGIONS, Region, Scored, TargetStock, regionOf, scoreStock, verdictCounts,
} from '../../core/targets';
import {
  Deep, PILLAR_COLUMNS, Quick, ZONE_BENCH, deepOf, earningsWithin, note100, quickScore, regimeOf, toCsv, trapReason, bestReason,
} from '../../core/targets-v2';
import { guessTtf } from '../../core/fees';

interface TargetsResponse {
  builtAt: string;
  at: string;
  counts: Record<IndexId, number>;
  errors: string[];
  stocks: TargetStock[];
}

export interface Row extends Scored {
  region: Region | undefined;
  quick: Quick;
  deep: Deep | null;
  status: 'queued' | 'running' | 'done' | 'error' | null;
  /** Note complète si disponible, sinon note rapide. */
  final: number;
  verdictFinal: Verdict;
  nextEarnings: number | null;
  earningsIn: number | null;
}

type SortKey = 'final' | 'quick' | 'deep' | 'symbol' | 'changePct' | 'range52w' | 'perf52w' | 'marketCapEur' | 'priceEur' | 'earnings' | PillarId;
type Zone = 'all' | Region['zone'];
const PREFS_KEY = 'fa-targets2-prefs';
const AUTO_TOP = 100;
const AUTO_BOTTOM = 25;

@Component({
  selector: 'fa-targets-v2',
  imports: [FormsModule, LowerCasePipe, ...FORMAT_PIPES],
  templateUrl: './targets-v2.html',
  styleUrl: './targets-v2.css',
})
export class TargetsV2Page {
  private readonly http = inject(HttpClient);
  protected readonly store = inject(StoreService);
  protected readonly deepSvc = inject(DeepAnalysisService);
  /** Opérations des élus du Congrès (90 j) : filtre et repère dans le classement. */
  protected readonly congress = inject(CongressService);

  protected readonly Math = Math;
  protected readonly note = note100;
  protected readonly verdictLabels = VERDICT_LABELS;
  protected readonly horizonLabels = HORIZON_LABELS;
  protected readonly indexLabels = INDEX_LABELS;
  protected readonly indexIds = Object.keys(INDEX_LABELS) as IndexId[];
  protected readonly profileLabels = PROFILE_LABELS;
  protected readonly profiles = Object.keys(PROFILE_LABELS) as Profile[];
  protected readonly regions = REGIONS;
  protected readonly cols = PILLAR_COLUMNS;
  protected readonly verdicts: Verdict[] = ['STRONG_BUY', 'BUY', 'NEUTRAL', 'SELL', 'STRONG_SELL'];

  protected readonly data = signal<TargetsResponse | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  private readonly prefs = loadPrefs();
  protected readonly profile = signal<Profile>(this.prefs.profile ?? 'balanced');
  protected readonly horizon = signal<Horizon>(this.prefs.horizon ?? 'swing');
  protected readonly useContext = signal<boolean>(this.prefs.useContext ?? true);
  protected readonly zone = signal<Zone>(this.prefs.zone ?? 'all');
  protected readonly region = signal('');
  /** Nasdaq 100 par défaut ; le choix est ensuite mémorisé. */
  protected readonly indices = signal<IndexId[]>(this.prefs.indices ?? ['NDX']);
  protected readonly sector = signal('');
  protected readonly minCap = signal<number>(this.prefs.minCap ?? 0);
  protected readonly minPrice = signal<number | null>(null);
  protected readonly maxPrice = signal<number | null>(null);
  protected readonly signalFilter = signal<'all' | 'buy' | 'strong' | 'sell'>('all');
  protected readonly minConfidence = signal<'all' | 'medium' | 'high'>('all');
  protected readonly onlyDeep = signal(false);
  protected readonly hideEarnings = signal(false);
  protected readonly onlyCongress = signal(false);
  protected readonly query = signal('');
  protected readonly sort = signal<{ key: SortKey; dir: 1 | -1 }>({ key: 'final', dir: -1 });
  protected readonly shown = signal(50);
  protected readonly expanded = signal<string | null>(null);
  protected readonly deepCount = signal<number>(this.prefs.deepCount ?? 25);

  // ---- Contexte de marché par zone --------------------------------------------------------------

  protected readonly macroGroups = MACRO_GROUPS;
  /** Participation par zone, sur tout l'univers de la zone (indépendante des filtres). */
  protected readonly breadth = computed(() => {
    const out: Partial<Record<Region['zone'], ReturnType<typeof breadthOf>>> = {};
    for (const zone of Object.keys(ZONE_BENCH) as Region['zone'][]) {
      out[zone] = breadthOf((this.data()?.stocks ?? []).filter(s => regionOf(s.country)?.zone === zone));
    }
    return out;
  });
  protected readonly zoneContext = computed(() => {
    const vix = this.deepSvc.vix();
    const world = this.deepSvc.world();
    const benches = this.deepSvc.benches();
    return (Object.keys(ZONE_BENCH) as Region['zone'][]).map(zone => {
      const b = ZONE_BENCH[zone];
      const pillar = macroPillar(vix, benches[b.symbol] ?? [], b.label, world, this.breadth()[zone] ?? null);
      return {
        zone, bench: b, pillar, regime: regimeOf(pillar.score),
        // Familles de signaux (peur, tendance, participation), avec leur note moyenne.
        groups: MACRO_GROUPS.map(g => ({
          label: g, score: pillar.parts?.find(x => x.label === g)?.score ?? null, signals: pillar.signals.filter(s => s.group === g),
        })).filter(g => g.signals.length),
        market: pillar.parts?.find(x => x.label.startsWith('Marché'))?.score ?? null,
      };
    });
  });
  private readonly contextByZone = computed(() => new Map(this.zoneContext().map(z => [z.zone, z.pillar.score])));
  /** Filtre de la liste d'actualité mondiale. */
  protected readonly worldFilter = signal<'all' | 'pos' | 'neg'>('all');
  /** Titres porteurs d'une opinion (les neutres sont comptés mais pas listés), du plus récent au plus ancien. */
  private readonly worldOpinions = computed(() =>
    [...(this.deepSvc.world()?.items ?? [])].filter(n => Math.abs(n.score) >= 0.05).sort((a, b) => (b.time ?? 0) - (a.time ?? 0)),
  );
  protected readonly worldHeadlines = computed(() => {
    const f = this.worldFilter();
    return this.worldOpinions().filter(n => f === 'all' || (f === 'pos' ? n.score > 0 : n.score < 0));
  });

  /** Âge lisible d'un titre. */
  protected ago(t: number | null | undefined): string {
    if (!t) return '';
    const h = (Date.now() / 1000 - t) / 3600;
    return h < 1 ? 'il y a < 1 h' : h < 48 ? `il y a ${Math.round(h)} h` : `il y a ${Math.round(h / 24)} j`;
  }

  // ---- Notation ---------------------------------------------------------------------------------

  protected readonly scored = computed<Scored[]>(() => (this.data()?.stocks ?? []).map(s => scoreStock(s, this.profile())));
  protected readonly sectors = computed(() => [...new Set(this.scored().map(s => s.sector))].sort((a, b) => a.localeCompare(b)));

  protected readonly all = computed<Row[]>(() => {
    const entries = this.deepSvc.entries();
    const ctx = this.contextByZone();
    const horizon = this.horizon();
    const useCtx = this.useContext();
    return this.scored().map(s => {
      const region = regionOf(s.country);
      const quick = quickScore(s, useCtx && region ? ctx.get(region.zone) ?? null : null);
      const entry = entries[s.symbol];
      const deep = deepOf(entry, horizon);
      const nextEarnings = entry?.nextEarnings ?? s.nextEarnings ?? null;
      return {
        ...s, region, quick, deep, status: entry?.status ?? null,
        final: deep?.synthesis.score ?? quick.score,
        verdictFinal: deep?.synthesis.verdict ?? quick.verdict,
        nextEarnings, earningsIn: earningsWithin(nextEarnings),
      };
    });
  });

  protected readonly visibleRegions = computed(() =>
    REGIONS.filter(r => (this.zone() === 'all' || r.zone === this.zone()) && (!this.region() || r.id === this.region())),
  );

  /** Filtres de périmètre (zone, indices, secteur, taille, cours, recherche) : base des cartes et de la heatmap. */
  protected readonly scoped = computed(() => {
    const regions = new Set(this.visibleRegions().map(r => r.id));
    const idx = this.indices();
    const q = this.query().trim().toLowerCase();
    const sector = this.sector();
    const min = this.minCap() * 1e9;
    const pMin = this.minPrice(), pMax = this.maxPrice();
    return this.all().filter(s => {
      if (!s.region || !regions.has(s.region.id)) return false;
      if (idx.length && !s.indices.some(i => idx.includes(i))) return false;
      if (sector && s.sector !== sector) return false;
      if (min && (s.marketCapEur ?? 0) < min) return false;
      if (pMin !== null || pMax !== null) {
        const p = s.priceEur;
        if (p === null || p === undefined) return false;
        if (pMin !== null && p < pMin) return false;
        if (pMax !== null && p > pMax) return false;
      }
      if (q && !s.symbol.toLowerCase().includes(q) && !s.name.toLowerCase().includes(q)) return false;
      return true;
    });
  });

  /** Filtres de signal en plus : le classement. */
  protected readonly filtered = computed(() => {
    const sig = this.signalFilter();
    const conf = this.minConfidence();
    return this.scoped().filter(s => {
      if (sig === 'buy' && s.final <= 0.1) return false;
      if (sig === 'strong' && s.verdictFinal !== 'STRONG_BUY') return false;
      if (sig === 'sell' && s.final >= -0.1) return false;
      if (this.onlyDeep() && !s.deep) return false;
      if (conf !== 'all') {
        const c = s.deep?.synthesis.confidence;
        if (!c || (conf === 'high' && c !== 'Élevée') || (conf === 'medium' && c === 'Faible')) return false;
      }
      if (this.hideEarnings() && s.earningsIn !== null) return false;
      if (this.onlyCongress() && !this.congressBuy(s.symbol)) return false;
      return true;
    });
  });

  /** Solde acheteur des élus du Congrès sur 90 jours. */
  protected congressBuy(symbol: string): CongressStats | null {
    const c = this.congress.recentStats().get(symbol);
    return c && c.score !== null && c.score > 0 ? c : null;
  }

  /** Meilleurs potentiels (symboles), pour les placer en tête du classement par note finale. */
  protected readonly bestSet = computed(() => new Set(this.watch().best.map(x => x.s.symbol)));

  protected readonly rows = computed(() => {
    const { key, dir } = this.sort();
    const best = this.bestSet();
    const val = (s: Row): number | string | null => {
      switch (key) {
        case 'symbol': return s.symbol;
        case 'final': return s.final;
        case 'quick': return s.quick.score;
        case 'deep': return s.deep?.synthesis.score ?? null;
        case 'earnings': return s.nextEarnings;
        case 'changePct': case 'range52w': case 'perf52w': case 'marketCapEur': return s[key];
        case 'priceEur': return s.priceEur ?? null;
        default: return s.deep?.pillars[key] ?? null;
      }
    };
    return [...this.filtered()].sort((a, b) => {
      // Note finale : les valeurs analysées en profondeur d'abord (leur note, plus prudente, n'est pas comparable à la note rapide).
      // Tri par note finale décroissante : les meilleurs potentiels tout en haut, puis les autres valeurs analysées.
      if (key === 'final' && dir === -1 && best.has(a.symbol) !== best.has(b.symbol)) return best.has(a.symbol) ? -1 : 1;
      if (key === 'final' && !!a.deep !== !!b.deep) return a.deep ? -1 : 1;
      const va = val(a), vb = val(b);
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      return (typeof va === 'string' ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * dir;
    });
  });

  // ---- Sections ---------------------------------------------------------------------------------

  protected readonly deepDone = computed(() => this.scoped().filter(s => s.deep));

  /** Meilleures convictions : analyse complète à l'achat, confiance au moins moyenne. */
  protected readonly convictions = computed(() =>
    this.deepDone()
      .filter(s => s.deep!.synthesis.score > 0.1 && s.deep!.synthesis.confidence !== 'Faible')
      .sort((a, b) => b.deep!.synthesis.score - a.deep!.synthesis.score)
      .slice(0, 10),
  );

  protected readonly watch = computed(() => {
    const done = this.deepDone();
    return {
      // Listes complètes (défilement dans chaque tuile).
      // Pièges : du plus fort écart entre note rapide et note complète au plus faible.
      traps: done.map(s => ({ s, why: trapReason(s.quick.score, s.deep) })).filter(x => x.why)
        .sort((a, b) => (b.s.quick.score - b.s.final) - (a.s.quick.score - a.s.final)),
      best: done.map(s => ({ s, why: bestReason(s.quick.score, s.deep) })).filter(x => x.why)
        .sort((a, b) => b.s.final - a.s.final),
      rising: done.filter(s => (s.deep!.pillars.revisions ?? 0) >= 0.3)
        .sort((a, b) => b.deep!.pillars.revisions! - a.deep!.pillars.revisions!),
      // Dates connues pour toutes les valeurs : la tuile couvre tout le périmètre, analysé ou non.
      earnings: this.scoped().filter(s => s.earningsIn !== null).sort((a, b) => a.nextEarnings! - b.nextEarnings!),
      sells: done.filter(s => s.deep!.synthesis.score < -0.1 && s.deep!.synthesis.confidence !== 'Faible')
        .sort((a, b) => a.deep!.synthesis.score - b.deep!.synthesis.score),
    };
  });

  /** Heatmap secteur × région : note finale moyenne. */
  protected readonly heatmap = computed(() => {
    const list = this.scoped();
    const present = this.visibleRegions().filter(r => list.some(s => s.region?.id === r.id));
    // Une seule région : sa colonne répéterait « Tout ».
    const regions = present.length > 1 ? present : [];
    const sectors = [...new Set(list.map(s => s.sector))];
    const cell = (sector: string, region: string | null) => {
      const xs = list.filter(s => s.sector === sector && (!region || s.region?.id === region));
      return xs.length ? { n: xs.length, avg: xs.reduce((t, s) => t + s.final, 0) / xs.length } : null;
    };
    const rows = sectors
      .map(sector => ({ sector, total: cell(sector, null)!, cells: regions.map(r => ({ region: r, c: cell(sector, r.id) })) }))
      .sort((a, b) => b.total.avg - a.total.avg);
    return { regions, rows };
  });

  protected readonly distribution = computed(() => {
    const list = this.scoped();
    const c = verdictCounts(list.map(s => ({ verdict: s.verdictFinal })));
    return this.verdicts.map(v => ({ v, n: c[v], pct: list.length ? (c[v] / list.length) * 100 : 0 }));
  });

  protected readonly favorites = computed(() => new Set(this.store.watchSymbols()));
  protected readonly countryCounts = computed(() => {
    const c = new Map<string, number>();
    for (const s of this.all()) if (s.region) c.set(s.region.id, (c.get(s.region.id) ?? 0) + 1);
    return c;
  });
  protected readonly progress = computed(() => {
    const b = this.deepSvc.batch();
    return b.total ? Math.round((b.done / b.total) * 100) : 0;
  });
  protected readonly analyzedCount = computed(() => Object.values(this.deepSvc.entries()).filter(e => e.status === 'done').length);

  constructor() {
    void this.congress.load();
    void this.load(false);
    void this.deepSvc.loadContext();
    // Les analyses complètes utilisent la participation de la zone de chaque valeur.
    effect(() => this.deepSvc.breadth.set(this.breadth()));
    effect(() => {
      const prefs = {
        profile: this.profile(), zone: this.zone(), minCap: this.minCap(), horizon: this.horizon(),
        useContext: this.useContext(), deepCount: this.deepCount(), indices: this.indices(),
      };
      try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* indisponible */ }
    });
    effect(() => {
      this.filtered();
      this.shown.set(50);
    });
    // Premier passage de la session : analyse complète automatique des meilleures notes rapides.
    // (après le chargement du contexte de marché, qui modifie la note rapide).
    effect(() => {
      if (!this.all().length || this.deepSvc.autoStarted) return;
      this.deepSvc.autoStarted = true;
      void this.deepSvc.loadContext().then(() => {
        // Valeurs du périmètre affiché (indices, zone, filtres) : par défaut, le Nasdaq 100.
        const sorted = [...this.scoped()].sort((a, b) => b.quick.score - a.quick.score);
        // Meilleures notes, puis les plus mauvaises (pour repérer les ventes confirmées).
        const top = sorted.slice(0, AUTO_TOP).map(s => s.symbol);
        const bottom = sorted.slice(AUTO_TOP).slice(-AUTO_BOTTOM).map(s => s.symbol);
        this.deepSvc.enqueue([...top, ...bottom]);
      });
    });
  }

  /** Rafraîchissement complet en cours (étape affichée sur le bouton). */
  protected readonly refreshing = signal<string | null>(null);

  /**
   * Tout rafraîchir : caches du serveur vidés, cours de l'univers, climat de marché (VIX, indices, actualité mondiale),
   * analyses complètes effacées puis relancées automatiquement (100 meilleures + 25 plus mauvaises du périmètre).
   * La composition des indices n'est pas reconstruite (elle l'est chaque semaine).
   */
  protected async refreshAll(): Promise<void> {
    if (this.refreshing()) return;
    try {
      this.refreshing.set('Caches…');
      await firstValueFrom(this.http.post('/api/cache/clear', {})).catch(() => undefined);
      this.deepSvc.reset();
      this.expanded.set(null);
      this.refreshing.set('Cours…');
      await this.load(true);
      this.refreshing.set('Climat…');
      // L'analyse automatique repart dès que les nouvelles données sont là (autoStarted remis à zéro).
      await this.deepSvc.loadContext();
    } finally {
      this.refreshing.set(null);
    }
  }

  protected async load(refresh: boolean): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const params: Record<string, string> = refresh ? { refresh: '1' } : {};
      this.data.set(await firstValueFrom(this.http.get<TargetsResponse>('/api/targets', { params })));
    } catch (err) {
      const e = err as { status?: number; error?: { error?: string }; message: string };
      this.error.set(
        e.status === 404 && e.error?.error === 'Route inconnue'
          ? 'le serveur local date d’avant cette page : arrêtez « npm run dev » (Ctrl+C) et relancez-le.'
          : e.error?.error ?? e.message,
      );
    } finally {
      this.loading.set(false);
    }
  }

  /** Analyse complète des N premières lignes du classement affiché. */
  protected analyzeTop(): void {
    this.deepSvc.enqueue(this.rows().filter(s => !s.status || s.status === 'error').slice(0, this.deepCount()).map(s => s.symbol));
  }

  protected analyzeOne(s: Row, e?: Event): void {
    e?.stopPropagation();
    this.deepSvc.enqueue([s.symbol], s.status === 'done');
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

  protected setPrice(which: 'min' | 'max', v: unknown): void {
    const n = v === '' || v === null || v === undefined ? null : Number(v);
    (which === 'min' ? this.minPrice : this.maxPrice).set(n !== null && Number.isFinite(n) && n >= 0 ? n : null);
  }

  protected pickCell(sector: string, region: string | null): void {
    this.sector.set(this.sector() === sector && (!region || this.region() === region) ? '' : sector);
    if (region) this.region.set(region);
  }

  protected sortBy(key: SortKey): void {
    const s = this.sort();
    const first: 1 | -1 = key === 'symbol' || key === 'earnings' ? 1 : -1;
    this.sort.set(s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: first });
  }

  protected mark(key: SortKey): string {
    const s = this.sort();
    return s.key === key ? (s.dir === 1 ? ' ▲' : ' ▼') : '';
  }

  protected toggleRow(symbol: string): void {
    this.expanded.set(this.expanded() === symbol ? null : symbol);
  }

  /** Adresse du poste de trading d'une valeur (routage par fragment #). */
  protected tradingHref(symbol: string): string {
    return `${location.pathname}${location.search}#/trading/${encodeURIComponent(symbol)}`;
  }

  /** Ouvre la valeur dans un nouvel onglet : le Hall of Targets reste en place, analyses comprises. */
  protected open(symbol: string, e?: Event): void {
    e?.stopPropagation();
    window.open(this.tradingHref(symbol), '_blank', 'noopener');
  }

  protected toggleFavorite(s: Row, e: Event): void {
    e.stopPropagation();
    if (this.favorites().has(s.symbol)) {
      this.store.removeFavorite(s.symbol);
      return;
    }
    this.store.addFavorite(s.symbol);
    this.store.ensureInstrument({ symbol: s.symbol, name: s.name, exchange: '', currency: s.currency, ttf: guessTtf(s.symbol) });
  }

  protected exportCsv(): void {
    const blob = new Blob([toCsv(this.rows())], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hall-of-targets-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---- Affichage --------------------------------------------------------------------------------

  protected zoneClass(score: number | null | undefined): string {
    if (score === null || score === undefined) return '';
    return score > 0.5 ? 'z-sb' : score > 0.1 ? 'z-b' : score >= -0.1 ? 'z-n' : score >= -0.5 ? 'z-s' : 'z-ss';
  }

  protected verdictClass(v: Verdict): string {
    return { STRONG_BUY: 'z-sb', BUY: 'z-b', NEUTRAL: 'z-n', SELL: 'z-s', STRONG_SELL: 'z-ss' }[v];
  }

  protected confClass(c: string | undefined): string {
    return c === 'Élevée' ? 'z-sb' : c === 'Moyenne' ? 'z-n' : 'z-s';
  }

  /** Piliers d'une ligne dépliée (ordre d'affichage, contexte compris). */
  protected pillarsOf(symbol: string): Pillar[] {
    return this.deepSvc.entries()[symbol]?.pillars ?? [];
  }

  /** Signaux à afficher dans le détail : votes techniques résumés, titres à part. */
  protected keySignals(p: Pillar): Pillar['signals'] {
    if (p.id === 'technical') return [];
    return p.signals.filter(s => !s.link).slice(0, 6);
  }

  protected headlines(symbol: string): Pillar['signals'] {
    const news = this.pillarsOf(symbol).find(p => p.id === 'news');
    return news?.signals.filter(s => s.link).slice(0, 5) ?? [];
  }

  /** Ton d'un titre d'actualité (ce n'est pas une recommandation). */
  protected toneLabel(score: number): string {
    return score >= 0.05 ? 'Positif' : score <= -0.05 ? 'Négatif' : 'Neutre';
  }

  protected voteLabel(score: number): string {
    return score > 0.1 ? 'Achat' : score < -0.1 ? 'Vente' : 'Neutre';
  }

  protected compact(v: number | null | undefined): string {
    return v ? new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 }).format(v) : '—';
  }

  protected barLeft(score: number): number {
    return score < 0 ? 50 + score * 50 : 50;
  }

  protected heatStyle(avg: number): string {
    // Fond proportionnel à l'intensité ; la valeur est toujours écrite dans la case.
    const a = Math.min(0.55, Math.abs(avg) * 0.9 + 0.06);
    return avg >= 0 ? `rgba(34, 192, 122, ${a})` : `rgba(229, 72, 77, ${a})`;
  }
}

function loadPrefs(): { profile?: Profile; zone?: Zone; minCap?: number; horizon?: Horizon; useContext?: boolean; deepCount?: number; indices?: IndexId[] } {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}');
  } catch {
    return {};
  }
}
