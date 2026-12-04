import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { CONGRESS_WINDOW, CongressData, CongressStats, CongressTrade, LeadersData, LeadersPending, byTicker, statsOf, within } from '../core/congress';

/**
 * Opérations boursières des élus du Congrès américain, chargées une fois par session (le serveur les relit
 * toutes les 3 heures). Partagées par la page Congrès US, le panneau Analyse et le Hall of Targets.
 */
@Injectable({ providedIn: 'root' })
export class CongressService {
  private readonly http = inject(HttpClient);

  readonly data = signal<CongressData | null>(null);
  readonly error = signal<string | null>(null);
  readonly loading = signal(false);
  private job: Promise<void> | null = null;

  /** Opérations par symbole Yahoo. */
  readonly byTicker = computed(() => byTicker(this.data()?.trades ?? []));

  /** Statistiques sur la fenêtre du pilier (90 j), par symbole. */
  readonly recentStats = computed(() => {
    const m = new Map<string, CongressStats>();
    const now = Date.now();
    for (const [sym, list] of this.byTicker()) {
      const s = statsOf(within(list, CONGRESS_WINDOW, now), now);
      if (s.buys + s.sells) m.set(sym, s);
    }
    return m;
  });

  load(force = false): Promise<void> {
    if (this.job && !force) return this.job;
    this.job = (async () => {
      this.loading.set(true);
      try {
        this.data.set(await firstValueFrom(this.http.get<CongressData>('/api/congress')));
        this.error.set(null);
      } catch (err) {
        const e = err as { error?: { error?: string }; message: string };
        this.error.set(e.error?.error ?? e.message);
        // Nouvel essai possible plus tard.
        this.job = null;
      } finally {
        this.loading.set(false);
      }
    })();
    return this.job;
  }

  /** Meilleurs traders (plus-values des achats sur 12 mois) : calculés par le serveur en arrière-plan. */
  readonly leaders = signal<LeadersData | null>(null);
  readonly leadersProgress = signal<{ done: number; total: number } | null>(null);
  readonly leadersError = signal<string | null>(null);
  private leadersPolling = false;

  /** Charge le classement ; tant que le serveur calcule, redemande toutes les 3 s. */
  loadLeaders(): void {
    if (this.leaders() || this.leadersPolling) return;
    this.leadersPolling = true;
    const poll = async () => {
      try {
        const r = await firstValueFrom(this.http.get<LeadersData | LeadersPending>('/api/congress/leaders'));
        if ('pending' in r) {
          this.leadersProgress.set({ done: r.done, total: r.total });
          setTimeout(poll, 3000);
          return;
        } else {
          this.leaders.set(r);
          this.leadersProgress.set(null);
          this.leadersError.set(null);
        }
      } catch (err) {
        const e = err as { error?: { error?: string }; message: string };
        this.leadersError.set(e.error?.error ?? e.message);
      }
      this.leadersPolling = false;
    };
    void poll();
  }

  /** Opérations connues sur un symbole ([] si aucune), null tant que les données ne sont pas disponibles. */
  tradesFor(symbol: string): CongressTrade[] | null {
    return this.data() ? (this.byTicker().get(symbol) ?? []) : null;
  }
}
