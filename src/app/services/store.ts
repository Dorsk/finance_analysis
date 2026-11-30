import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AccountId, Instrument, Order, Settings, Store, Transaction, accountOf, defaultStore } from '../core/models';
import { computeLedger } from '../core/ledger';
import { watchSymbols } from '../core/watchlist';

export type StoreStatus = 'loading' | 'ready' | 'saving' | 'error';

/**
 * État du portefeuille. Chaque modification produit un nouvel objet (signals) puis est enregistrée
 * sur le serveur local (data/store.json) après un court délai, une écriture à la fois.
 */
@Injectable({ providedIn: 'root' })
export class StoreService {
  private readonly http = inject(HttpClient);
  private readonly state = signal<Store>(defaultStore());
  readonly status = signal<StoreStatus>('loading');
  readonly error = signal<string | null>(null);
  readonly savedAt = signal<string | null>(null);

  readonly store = this.state.asReadonly();
  readonly settings = computed(() => this.state().settings);
  readonly transactions = computed(() => this.state().transactions);
  /** Transactions du compte-titres (tableau de bord, historique, fiscalité). */
  readonly ctoTransactions = computed(() => this.state().transactions.filter(t => accountOf(t) === 'CTO'));
  readonly peaTransactions = computed(() => this.state().transactions.filter(t => accountOf(t) === 'PEA'));
  readonly orders = computed(() => this.state().orders);
  readonly instruments = computed(() => this.state().instruments);
  /** Favoris avec en-têtes de section (« ###Nom »). */
  readonly watchlist = computed(() => this.state().watchlist);
  /** Favoris : symboles seuls. */
  readonly watchSymbols = computed(() => watchSymbols(this.state().watchlist));
  readonly broker = computed(() => {
    const s = this.settings();
    return s.brokers.find(b => b.id === s.brokerId) ?? s.brokers[0];
  });

  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private saving: Promise<void> = Promise.resolve();
  /**
   * Modifications pas encore confirmées par le serveur. En cas de conflit (autre onglet), elles sont
   * rejouées sur la version la plus récente au lieu d'écraser celle-ci.
   */
  private pending: ((draft: Store) => void)[] = [];
  /** Aucune écriture tant que les données n'ont pas été lues : on n'écrase jamais le fichier avec un état vide. */
  private loaded = false;
  /** Synchronisation entre onglets ouverts sur l'application. */
  private readonly channel = 'BroadcastChannel' in window ? new BroadcastChannel('fa-store') : null;

  constructor() {
    void this.load();
    addEventListener('beforeunload', e => {
      if (this.pending.length) e.preventDefault();
    });
    this.channel?.addEventListener('message', (e: MessageEvent<Store>) => {
      if (this.loaded && e.data.rev > this.state().rev) this.rebase(e.data);
    });
  }

  private normalize(raw: Partial<Store> & { empty?: boolean }): Store {
    const base = defaultStore();
    return raw.empty
      ? { ...base, rev: raw.rev ?? 0 }
      : ({ ...base, ...raw, settings: { ...base.settings, ...raw.settings, pea: { ...base.settings.pea, ...raw.settings?.pea } } } as Store);
  }

  async load(): Promise<void> {
    this.status.set('loading');
    try {
      const raw = await firstValueFrom(this.http.get<Partial<Store> & { empty?: boolean }>('/api/store'));
      const loaded = this.normalize(raw);
      this.state.set(loaded);
      this.loaded = true;
      this.savedAt.set(loaded.savedAt ?? null);
      this.status.set('ready');
      this.error.set(null);
    } catch (err) {
      this.status.set('error');
      this.error.set(
        err instanceof HttpErrorResponse && (err.status === 0 || err.status >= 500)
          ? 'Serveur local injoignable : lancez « npm run dev » (ou « npm run server »).'
          : `Chargement impossible : ${(err as Error).message}`,
      );
    }
  }

  /** Repart d'une version plus récente et y rejoue les modifications locales non enregistrées. */
  private rebase(newer: Store): void {
    const draft = structuredClone(newer);
    for (const m of this.pending) m(draft);
    this.state.set(draft);
    this.savedAt.set(newer.savedAt ?? null);
  }

  /** Applique une modification à une copie de l'état puis planifie l'enregistrement. */
  update(mutate: (draft: Store) => void): void {
    if (!this.loaded) {
      this.error.set('Modification ignorée : les données ne sont pas chargées.');
      return;
    }
    const draft = structuredClone(this.state());
    mutate(draft);
    this.state.set(draft);
    this.pending.push(mutate);
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), 400);
  }

  private flush(): void {
    this.saving = this.saving.then(async () => {
      for (let attempt = 0; attempt < 3 && this.pending.length; attempt++) {
        const sent = this.pending.length;
        this.status.set('saving');
        try {
          const saved = await firstValueFrom(this.http.put<Store>('/api/store', this.state()));
          this.pending.splice(0, sent);
          this.state.update(s => ({ ...s, rev: saved.rev, savedAt: saved.savedAt }));
          this.savedAt.set(saved.savedAt ?? null);
          this.channel?.postMessage(saved);
          this.status.set('ready');
          this.error.set(null);
          return;
        } catch (err) {
          const e = err as HttpErrorResponse;
          if (e.status === 409) {
            // Un autre onglet a enregistré entre-temps : on reprend sa version et on rejoue nos modifications.
            try {
              this.rebase(this.normalize(await firstValueFrom(this.http.get<Store>('/api/store'))));
              continue;
            } catch { /* traité ci-dessous */ }
          }
          this.status.set('error');
          this.error.set(e.error?.error ?? `Enregistrement impossible : ${e.message}`);
          return;
        }
      }
    });
  }

  // ---- Actions métier --------------------------------------------------------------------------

  ensureInstrument(i: Instrument): void {
    const cur = this.instruments()[i.symbol];
    if (cur && cur.name === i.name && cur.currency === i.currency) return;
    this.update(d => (d.instruments[i.symbol] = { ...i, ttf: cur?.ttf ?? i.ttf }));
  }

  setInstrument(i: Instrument): void {
    this.update(d => (d.instruments[i.symbol] = i));
  }

  /**
   * Enregistre (ou remplace) une transaction. Si elle exécute un ordre, l'ordre passe « exécuté » ;
   * si elle solde une position, les ordres de sortie encore actifs sur ce titre sont annulés.
   */
  saveTransaction(t: Transaction): void {
    this.update(d => {
      const i = d.transactions.findIndex(x => x.id === t.id);
      if (i >= 0) d.transactions[i] = t;
      else d.transactions.push(t);
      if (t.orderId) {
        const o = d.orders.find(x => x.id === t.orderId);
        if (o) o.status = 'EXECUTED';
      }
      if (t.type === 'SELL' && t.symbol) {
        const stillHeld = computeLedger(d.transactions).positions.some(p => p.symbol === t.symbol);
        if (!stillHeld) {
          for (const o of d.orders) {
            if (o.symbol === t.symbol && o.status === 'ACTIVE' && ['STOP_LOSS', 'TAKE_PROFIT', 'TRAILING_STOP'].includes(o.kind)) {
              o.status = 'CANCELLED';
              o.note = [o.note, 'annulé : position soldée'].filter(Boolean).join(' · ');
            }
          }
        }
      }
    });
  }

  deleteTransaction(id: string): void {
    this.update(d => (d.transactions = d.transactions.filter(t => t.id !== id)));
  }

  /** Remplace toutes les transactions d'un compte (restauration d'une sauvegarde PEA). */
  replaceAccountTransactions(account: AccountId, list: Transaction[]): void {
    this.update(d => {
      d.transactions = [...d.transactions.filter(t => accountOf(t) !== account), ...list];
    });
  }

  importTransactions(list: Transaction[]): void {
    this.update(d => {
      const ids = new Set(d.transactions.map(t => t.id));
      d.transactions.push(...list.filter(t => !ids.has(t.id)));
    });
  }

  addOrders(orders: Order[]): void {
    this.update(d => d.orders.push(...orders));
  }

  patchOrder(id: string, patch: Partial<Order>): void {
    this.update(d => {
      const o = d.orders.find(x => x.id === id);
      if (o) Object.assign(o, patch);
    });
  }

  /** Fait évoluer les ordres (déclenchements, stops suiveurs) ; la fonction est rejouable sur une version plus récente. */
  updateOrders(fn: (orders: Order[]) => Order[]): void {
    this.update(d => (d.orders = fn(d.orders)));
  }

  purgeOrders(): void {
    this.update(d => (d.orders = d.orders.filter(o => o.status === 'ACTIVE' || o.status === 'TRIGGERED')));
  }

  setWatchlist(list: string[]): void {
    // Doublons retirés pour les symboles ; les en-têtes de section restent tels quels.
    const seen = new Set<string>();
    this.update(d => (d.watchlist = list.filter(e => e.startsWith('###') || (!seen.has(e) && !!seen.add(e)))));
  }

  addFavorite(symbol: string): void {
    if (!this.watchSymbols().includes(symbol)) this.setWatchlist([...this.watchlist(), symbol]);
  }

  removeFavorite(symbol: string): void {
    this.setWatchlist(this.watchlist().filter(s => s !== symbol));
  }

  patchSettings(patch: Partial<Settings>): void {
    this.update(d => (d.settings = { ...d.settings, ...patch }));
  }

  /** Remplace tout le contenu (restauration d'une sauvegarde) en conservant la révision courante. */
  restore(data: Store): void {
    const base = defaultStore();
    this.update(d => {
      const rev = d.rev;
      Object.assign(d, base, data, { rev, settings: { ...base.settings, ...data.settings } });
    });
  }
}
