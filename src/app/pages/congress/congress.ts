import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CongressService } from '../../services/congress';
import { FORMAT_PIPES } from '../../shared/format';
import {
  CHAMBER_LABELS, CONGRESS_SOURCE_URL, CongressTrade, Leader, SIDE_LABELS, ageDays, byTicker, midAmount, rangeLabel, scorable, statsOf, usd,
} from '../../core/congress';
import { LOCALE } from '../../i18n/i18n';

type Chamber = 'all' | 'house' | 'senate';
type Party = 'all' | 'D' | 'R';
type Side = 'all' | 'buy' | 'sell';
type LeaderSort = 'gain' | 'perf' | 'excess';

/** Achats minimum pour figurer au classement des meilleurs traders (moins : trop dépendant de la chance). */
export const MIN_BUYS = 5;

const PERIODS = [30, 90, 365] as const;
const PARTY_LABELS: Record<string, string> = { D: 'Démocrate', R: 'Républicain', I: 'Indépendant', '?': 'Inconnu' };

/**
 * Congrès US : opérations boursières déclarées par les élus (STOCK Act). Synthèse de la période, actions les plus
 * achetées et vendues, élus les plus actifs, journal filtrable des déclarations avec lien vers le document officiel.
 */
@Component({
  selector: 'fa-congress',
  imports: [FormsModule, RouterLink, ...FORMAT_PIPES],
  templateUrl: './congress.html',
  styleUrl: './congress.css',
})
export class CongressPage {
  protected readonly svc = inject(CongressService);

  protected readonly Math = Math;
  protected readonly periods = PERIODS;
  protected readonly sourceUrl = CONGRESS_SOURCE_URL;
  protected readonly sideLabels = SIDE_LABELS;
  protected readonly chamberLabels = CHAMBER_LABELS;
  protected readonly partyLabels = PARTY_LABELS;
  protected readonly usd = usd;
  protected readonly rangeLabel = rangeLabel;

  protected readonly days = signal<number>(90);
  protected readonly chamber = signal<Chamber>('all');
  protected readonly party = signal<Party>('all');
  protected readonly side = signal<Side>('all');
  protected readonly query = signal('');
  protected readonly onlyStocks = signal(true);
  protected readonly shown = signal(100);

  protected readonly minBuys = MIN_BUYS;
  protected readonly leaderSort = signal<LeaderSort>('gain');
  protected readonly openLeader = signal<string | null>(null);

  constructor() {
    void this.svc.load();
    this.svc.loadLeaders();
  }

  /** 10 meilleurs traders (chambre et parti filtrés), au moins MIN_BUYS achats valorisés. */
  protected readonly leaders = computed(() => {
    const d = this.svc.leaders();
    if (!d) return [];
    const ch = this.chamber(), pa = this.party(), key = this.leaderSort();
    const val = (m: Leader) => (key === 'gain' ? m.gain : key === 'perf' ? m.perf : this.excess(m) ?? -Infinity);
    return d.members
      .filter(m => m.buys >= MIN_BUYS && (ch === 'all' || m.chamber === ch) && (pa === 'all' || m.party === pa))
      .sort((a, b) => val(b) - val(a))
      .slice(0, 10);
  });

  /** Écart de performance avec le S&P 500 acheté aux mêmes dates, pour les mêmes montants. */
  protected excess(m: Leader): number | null {
    return m.benchPerf === null ? null : m.perf - m.benchPerf;
  }

  /** Fraction → pourcentage (le filtre pct attend des points de pourcentage). */
  protected p100(v: number | null): number | null {
    return v === null ? null : v * 100;
  }

  protected toggleLeader(member: string): void {
    this.openLeader.set(this.openLeader() === member ? null : member);
  }

  /** Opérations de la période (date d'opération), filtres de chambre et de parti appliqués. */
  private readonly period = computed(() => {
    const d = this.svc.data();
    if (!d) return [];
    const now = Date.now(), days = this.days(), ch = this.chamber(), pa = this.party();
    return d.trades.filter(t => ageDays(t.tx, now) <= days && (ch === 'all' || t.chamber === ch) && (pa === 'all' || t.party === pa));
  });

  protected readonly kpis = computed(() => {
    const list = this.period();
    const stocks = list.filter(scorable);
    const delays = list.map(t => t.delay).filter((x): x is number => x != null).sort((a, b) => a - b);
    return {
      trades: list.length,
      buys: stocks.filter(t => t.side === 'buy').length,
      sells: stocks.filter(t => t.side === 'sell').length,
      buyUsd: stocks.filter(t => t.side === 'buy').reduce((s, t) => s + midAmount(t), 0),
      sellUsd: stocks.filter(t => t.side === 'sell').reduce((s, t) => s + midAmount(t), 0),
      members: new Set(list.map(t => t.member)).size,
      tickers: new Set(stocks.map(t => t.ticker)).size,
      medianDelay: delays.length ? delays[Math.floor(delays.length / 2)] : null,
      late: list.filter(t => t.late).length,
    };
  });

  /** Actions classées par nombre d'élus acheteurs (puis montant) et par nombre d'élus vendeurs. */
  protected readonly tickers = computed(() => {
    const now = Date.now();
    const rows = [...byTicker(this.period().filter(scorable))].map(([ticker, list]) => ({
      ticker, asset: list[0].asset, stats: statsOf(list, now),
    }));
    const top = (key: 'buyers' | 'sellers', usdKey: 'buyUsd' | 'sellUsd') =>
      rows.filter(r => r.stats[key] > 0).sort((a, b) => b.stats[key] - a.stats[key] || b.stats[usdKey] - a.stats[usdKey]).slice(0, 15);
    return { bought: top('buyers', 'buyUsd'), sold: top('sellers', 'sellUsd') };
  });

  /** Élus les plus actifs de la période. */
  protected readonly members = computed(() => {
    const m = new Map<string, { member: string; party: string; state: string; chamber: CongressTrade['chamber']; n: number; buys: number; sells: number; usd: number; late: number }>();
    for (const t of this.period()) {
      let r = m.get(t.member);
      if (!r) m.set(t.member, (r = { member: t.member, party: t.party, state: t.state, chamber: t.chamber, n: 0, buys: 0, sells: 0, usd: 0, late: 0 }));
      r.n++;
      if (t.side === 'buy') r.buys++;
      if (t.side === 'sell') r.sells++;
      r.usd += midAmount(t);
      if (t.late) r.late++;
    }
    return [...m.values()].sort((a, b) => b.n - a.n || b.usd - a.usd).slice(0, 15);
  });

  /** Journal : plus récemment déclarées d'abord. */
  protected readonly journal = computed(() => {
    const q = this.query().trim().toLowerCase(), side = this.side(), stocks = this.onlyStocks();
    return this.period().filter(t =>
      (side === 'all' || t.side === side) && (!stocks || !!t.ticker) &&
      (!q || t.member.toLowerCase().includes(q) || (t.ticker ?? '').toLowerCase() === q || t.asset.toLowerCase().includes(q)),
    );
  });

  protected filterBy(q: string): void {
    this.query.set(q);
    this.shown.set(100);
    document.getElementById('journal')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  protected date(d: string): string {
    return new Date(d + 'T12:00:00Z').toLocaleDateString(LOCALE, { day: '2-digit', month: '2-digit', year: '2-digit' });
  }

  /** Part des achats dans les opérations (barre achats / ventes). */
  protected buyShare(buys: number, sells: number): number {
    return buys + sells ? (buys / (buys + sells)) * 100 : 50;
  }
}
