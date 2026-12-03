import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Candle } from '../core/indicators';
import { Fundamentals } from '../core/analysis';
import { NewsHeadline } from '../core/sentiment';

/** Titres bruts : société (nom complet et nom court de recherche) et contexte mondial. */
export interface SentimentResponse { name: string | null; short?: string | null; stock: NewsHeadline[]; world: NewsHeadline[] }
import { Order } from '../core/models';
import { applyTicks, ORDER_LABELS } from '../core/orders';
import { computeLedger } from '../core/ledger';
import { DailyClose } from '../core/timeline';
import { StoreService } from './store';
import { LANG, tr } from '../i18n/i18n';

export interface Quote {
  symbol: string;
  name: string;
  currency: string;
  exchange: string;
  type: string;
  price: number | null;
  previousClose: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  volume: number | null;
  time: number | null;
  timezone: string;
  tradingPeriod: { start: number; end: number } | null;
  yearHigh?: number | null;
  yearLow?: number | null;
  error?: string;
}

export interface ChartData {
  meta: Quote;
  candles: Candle[];
  dividends: { t: number; amount: number }[];
  splits: { t: number; ratio: string }[];
}

export interface NewsItem {
  id: string;
  title: string;
  link: string;
  publisher: string;
  time: number | null;
  symbols: string[];
}

export interface SearchResult {
  symbol: string;
  name: string;
  exchange: string;
  type: string;
}

/** Symbole Yahoo du change EUR → devise (cours de 1 EUR dans la devise). */
export const fxSymbol = (currency: string) => `EUR${currency}=X`;

/**
 * Cours en direct (relevés périodiques), surveillance des ordres et accès aux données de marché.
 * Les cours Yahoo peuvent être différés selon la place de cotation.
 */
@Injectable({ providedIn: 'root' })
export class MarketService {
  private readonly http = inject(HttpClient);
  private readonly store = inject(StoreService);

  readonly quotes = signal<Record<string, Quote>>({});
  readonly lastUpdate = signal<number | null>(null);
  readonly error = signal<string | null>(null);
  /** Ordres déclenchés depuis l'ouverture de l'application, en attente d'action. */
  readonly alerts = computed(() => this.store.orders().filter(o => o.status === 'TRIGGERED'));
  /** Symboles consultés dans le poste de trading : suivis tant que la page est ouverte. */
  readonly extra = signal<string[]>([]);

  readonly tracked = computed(() => {
    const syms = new Set<string>(this.store.watchSymbols());
    for (const p of computeLedger(this.store.transactions()).positions) syms.add(p.symbol);
    for (const o of this.store.orders()) if (o.status === 'ACTIVE') syms.add(o.symbol);
    for (const s of this.extra()) syms.add(s);
    for (const i of Object.values(this.store.instruments())) if (i.currency !== 'EUR') syms.add(fxSymbol(i.currency));
    return [...syms].sort();
  });

  private timer: ReturnType<typeof setTimeout> | null = null;
  private inflight = false;
  /** Onglet chargé de la surveillance des ordres (verrou Web Locks ; sans support : chaque onglet). */
  private leader = !('locks' in navigator);

  constructor() {
    // Relance immédiate quand la liste des symboles change.
    effect(() => {
      this.tracked();
      this.store.settings().refreshSec;
      if (this.store.status() !== 'loading') this.schedule(50);
    });
    if ('locks' in navigator) {
      void navigator.locks.request('fa-orders-watcher', () => {
        this.leader = true;
        // Verrou conservé tant que l'onglet est ouvert ; un autre onglet prend le relais à sa fermeture.
        return new Promise<void>(() => undefined);
      });
    }
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && this.schedule(50));
    inject(DestroyRef).onDestroy(() => this.timer && clearTimeout(this.timer));
    if (this.store.settings().notify && 'Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission();
    }
  }

  private schedule(ms: number): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.poll(), ms);
  }

  async poll(): Promise<void> {
    const next = () => this.schedule(Math.max(5, this.store.settings().refreshSec) * 1000);
    if (this.inflight) return;
    // En arrière-plan, on continue de surveiller les ordres actifs, mais moins souvent.
    if (document.visibilityState !== 'visible' && !this.store.orders().some(o => o.status === 'ACTIVE')) return next();
    const symbols = this.tracked();
    if (!symbols.length) return next();
    this.inflight = true;
    try {
      const res = await firstValueFrom(
        this.http.get<{ quotes: Quote[] }>('/api/quotes', { params: { symbols: symbols.join(',') } }),
      );
      const map = { ...this.quotes() };
      for (const q of res.quotes) if (!q.error) map[q.symbol] = q;
      this.quotes.set(map);
      this.lastUpdate.set(Date.now());
      this.error.set(res.quotes.some(q => q.error) ? res.quotes.filter(q => q.error).map(q => `${q.symbol} : ${q.error}`).join(' · ') : null);
      this.checkOrders(map);
    } catch (err) {
      this.error.set(`Cours indisponibles : ${(err as Error).message}`);
    } finally {
      this.inflight = false;
      next();
    }
  }

  private checkOrders(quotes: Record<string, Quote>): void {
    // Un seul onglet surveille les ordres : pas de double notification ni d'écritures concurrentes.
    if (!this.leader) return;
    const orders = this.store.orders();
    if (!orders.some(o => o.status === 'ACTIVE')) return;
    const ticks: Record<string, { price: number }> = {};
    for (const [s, q] of Object.entries(quotes)) if (q.price) ticks[s] = { price: q.price };
    const now = new Date();
    const { orders: next, triggered } = applyTicks(orders, ticks, now);
    if (!next.some((o, i) => o !== orders[i])) return;
    this.store.updateOrders(current => applyTicks(current, ticks, now).orders);
    for (const o of triggered) this.notify(o);
  }

  private notify(o: Order): void {
    const label = tr(ORDER_LABELS[o.kind]);
    const title = LANG === 'en' ? `${label} triggered · ${o.symbol}` : `${label} déclenché · ${o.symbol}`;
    const body = LANG === 'en'
      ? `Price ${o.triggeredPrice} — trigger ${o.trigger.toFixed(2)}. Execute it at your broker, then record it.`
      : `Cours ${o.triggeredPrice} — seuil ${o.trigger.toFixed(2)}. À exécuter chez votre courtier puis à enregistrer.`;
    beep(o.kind === 'STOP_LOSS' || o.kind === 'TRAILING_STOP' ? 330 : 660);
    if (this.store.settings().notify && 'Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, tag: o.id, requireInteraction: true });
    }
  }

  /** Cours de 1 EUR dans la devise (1 pour l'euro). */
  fx(currency: string | undefined): number {
    if (!currency || currency === 'EUR') return 1;
    // Les cotations en pence (GBp) sont converties en livres par le courtier : 1 EUR = fx × 100 pence.
    if (currency === 'GBp') return (this.quotes()[fxSymbol('GBP')]?.price ?? 0.85) * 100;
    return this.quotes()[fxSymbol(currency)]?.price ?? NaN;
  }

  track(symbol: string): void {
    if (!this.extra().includes(symbol)) this.extra.update(l => [...l.slice(-9), symbol]);
  }

  // ---- Données à la demande --------------------------------------------------------------------

  chart(symbol: string, interval: string, range: string, prepost = false): Promise<ChartData> {
    return firstValueFrom(
      this.http.get<ChartData>('/api/chart', { params: { symbol, interval, range, prepost: prepost ? '1' : '0' } }),
    );
  }

  /** Données fondamentales (actions) ou caractéristiques du fonds (ETF). */
  fundamentals(symbol: string): Promise<Fundamentals> {
    return firstValueFrom(this.http.get<Fundamentals>('/api/fundamentals', { params: { symbol } }));
  }

  /** Titres récents sur la société (si `symbol`) et sur le contexte économique mondial. */
  sentiment(symbol: string | null, world = true): Promise<SentimentResponse> {
    const params: Record<string, string> = symbol ? { symbol } : {};
    if (!world) params['world'] = '0';
    return firstValueFrom(this.http.get<SentimentResponse>('/api/sentiment', { params }));
  }

  /** Cours de plusieurs symboles (ajoutés au cache en direct). Les symboles inconnus reviennent avec `error`. */
  async fetchQuotes(symbols: string[]): Promise<Quote[]> {
    if (!symbols.length) return [];
    const res = await firstValueFrom(this.http.get<{ quotes: Quote[] }>('/api/quotes', { params: { symbols: symbols.join(',') } }));
    const ok = res.quotes.filter(q => !q.error);
    if (ok.length) this.quotes.update(m => ({ ...m, ...Object.fromEntries(ok.map(q => [q.symbol, q])) }));
    return res.quotes;
  }

  async quote(symbol: string): Promise<Quote> {
    const res = await firstValueFrom(this.http.get<{ quotes: Quote[] }>('/api/quotes', { params: { symbols: symbol } }));
    const q = res.quotes[0];
    if (q.error) throw new Error(q.error);
    this.quotes.update(m => ({ ...m, [q.symbol]: q }));
    return q;
  }

  async dailyCloses(symbol: string, range = '5y'): Promise<DailyClose[]> {
    const data = await this.chart(symbol, '1d', range);
    const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: data.meta.timezone || 'Europe/Paris' });
    return data.candles.map(c => ({ day: fmt.format(new Date(c.t * 1000)), close: c.c }));
  }

  news(symbols: string[], names: string[] = []): Promise<{ items: NewsItem[]; errors: string[] }> {
    let params = new HttpParams();
    if (symbols.length) params = params.set('symbols', symbols.join(',')).set('names', names.join('|'));
    return firstValueFrom(this.http.get<{ items: NewsItem[]; errors: string[] }>('/api/news', { params }));
  }

  search(q: string): Promise<SearchResult[]> {
    return firstValueFrom(this.http.get<SearchResult[]>('/api/search', { params: { q } }));
  }
}

let audio: AudioContext | null = null;
function beep(freq: number): void {
  try {
    audio ??= new AudioContext();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.6);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.6);
  } catch { /* audio indisponible */ }
}
