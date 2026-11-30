import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PortfolioService } from '../../services/portfolio';
import { MarketService } from '../../services/market';
import { StoreService } from '../../services/store';
import { TxEditorService } from '../../shared/tx-editor';
import { NewsList } from '../../shared/news-list';
import { SymbolSearch } from '../../shared/symbol-search';
import { FORMAT_PIPES } from '../../shared/format';
import { guessTtf } from '../../core/fees';

@Component({
  selector: 'fa-dashboard',
  imports: [RouterLink, NewsList, SymbolSearch, ...FORMAT_PIPES],
  template: `
    <div class="wrap page">
      <header class="page-head">
        <div class="stack" style="gap:4px">
          <p class="eyebrow">Compte-titres ordinaire</p>
          <h1 class="page-title">Tableau de bord</h1>
        </div>
        <div class="row">
          <button type="button" class="btn" (click)="editor.open({ type: 'DEPOSIT' })">Dépôt / retrait</button>
          <button type="button" class="btn btn-buy" (click)="editor.open({ type: 'BUY' })">Enregistrer un achat</button>
          <a class="btn btn-primary" routerLink="/trading">Poste de trading</a>
        </div>
      </header>

      @if (!store.transactions().length) {
        <div class="card stack">
          <p class="card-title">Pour commencer</p>
          <ol class="muted steps">
            <li>Dans <a routerLink="/parametres">Paramètres</a>, saisissez la grille de frais de votre courtier et votre règle de risque.</li>
            <li>Enregistrez votre <button type="button" class="link" (click)="editor.open({ type: 'DEPOSIT' })">dépôt initial</button> (liquidités du CTO), puis vos positions actuelles comme des achats.</li>
            <li>Ouvrez le <a routerLink="/trading">poste de trading</a> : graphique, calcul de taille de position, stop et objectif.</li>
          </ol>
        </div>
      }

      <section class="kpis" aria-label="Indicateurs clés">
        <div class="kpi"><span class="label">Valeur du compte</span><span class="value">{{ p.equityEur() | money }}</span>
          <span class="sub">Apports nets {{ netDeposits() | money }}</span></div>
        <div class="kpi"><span class="label">Liquidités</span><span class="value" [class.neg]="p.cashEur() < 0">{{ p.cashEur() | money }}</span>
          <span class="sub">{{ cashPct() | pct: false : 1 }} du compte</span></div>
        <div class="kpi"><span class="label">Résultat du jour</span>
          <span class="value" [class]="p.dayPnlEur() | sign">{{ p.dayPnlEur() | money: 'EUR' : true }}</span>
          <div class="meter" [class.warn]="lossUse() > 50" [class.bad]="lossUse() >= 100" [title]="'Perte du jour / limite : ' + (lossUse() | num: 0) + ' %'">
            <span [style.width.%]="lossUse()"></span></div>
          <span class="sub">Limite de perte {{ p.dailyLossLimitEur() | money }} @if (lossUse() >= 100) { <b class="neg">· atteinte : stop trading</b> }</span>
        </div>
        <div class="kpi"><span class="label">Plus-values latentes</span>
          <span class="value" [class]="p.unrealizedEur() | sign">{{ p.unrealizedEur() | money: 'EUR' : true }}</span>
          <span class="sub">Risque ouvert {{ p.openRiskEur() | money }}</span></div>
        <div class="kpi"><span class="label">Réalisé {{ year }}</span>
          <span class="value" [class]="p.realizedYtdEur() | sign">{{ p.realizedYtdEur() | money: 'EUR' : true }}</span>
          <span class="sub">Aujourd'hui {{ p.realizedTodayEur() | money: 'EUR' : true }}</span></div>
        <div class="kpi"><span class="label">Frais cumulés</span><span class="value">{{ p.ledger().feesEur | money }}</span>
          <span class="sub">dont TTF {{ p.ledger().ttfEur | money }}</span></div>
      </section>

      @if (p.ledger().warnings.length) {
        <div class="banner bad">@for (w of p.ledger().warnings; track $index) { <span>{{ w }}</span> }</div>
      }

      <section class="card">
        <div class="card-head"><h2 class="card-title">Positions ouvertes</h2><span class="faint">{{ p.positions().length }} ligne(s)</span></div>
        <div class="table-wrap">
          <table class="data">
            <thead><tr>
              <th>Valeur</th><th class="num">Qté</th><th class="num">PRU</th><th class="num">Seuil renta.</th><th class="num">Cours</th>
              <th class="num">Jour</th><th class="num">Valeur €</th><th class="num">+/− latente</th><th class="num">Poids</th><th class="num">Stop</th><th class="num">Risque</th><th></th>
            </tr></thead>
            <tbody>
              @for (r of p.positions(); track r.symbol) {
                <tr class="clickable" (click)="open(r.symbol)">
                  <td><a class="sym" [routerLink]="['/trading', r.symbol]" (click)="$event.stopPropagation()">{{ r.symbol }}</a><span class="sym-name">{{ r.name }}</span></td>
                  <td class="num">{{ r.qty | num: 0 }}</td>
                  <td class="num">{{ r.pru | price }}</td>
                  <td class="num faint">{{ r.breakEven | price }}</td>
                  <td class="num">{{ r.price | price: r.currency }}</td>
                  <td class="num" [class]="r.dayPct | sign">{{ r.dayPct | pct }}</td>
                  <td class="num">{{ r.valueEur | money }}</td>
                  <td class="num" [class]="r.pnlEur | sign">{{ r.pnlEur | money: 'EUR' : true }}<br /><small>{{ r.pnlPct | pct }}</small></td>
                  <td class="num">{{ r.weightPct | pct: false : 1 }}</td>
                  <td class="num">
                    @if (r.stop) { {{ r.stop.trigger | price }}<br /><small class="faint">à {{ r.stopDistPct | pct: false }}</small> }
                    @else { <span class="tag hot" title="Aucun stop actif sur cette ligne">sans stop</span> }
                  </td>
                  <td class="num" [class]="r.riskEur | sign">{{ r.riskEur !== null ? (r.riskEur | money: 'EUR' : true) : '—' }}</td>
                  <td><button type="button" class="btn btn-sm btn-sell" (click)="$event.stopPropagation(); sell(r.symbol, r.qty, r.price)">Vendre</button></td>
                </tr>
              } @empty {
                <tr><td colspan="12" class="empty">Aucune position ouverte.</td></tr>
              }
            </tbody>
            @if (p.positions().length) {
              <tfoot><tr>
                <td colspan="6">Total</td><td class="num">{{ p.marketValueEur() | money }}</td>
                <td class="num" [class]="p.unrealizedEur() | sign">{{ p.unrealizedEur() | money: 'EUR' : true }}</td><td colspan="4"></td>
              </tr></tfoot>
            }
          </table>
        </div>
      </section>

      <div class="grid-2">
        <section class="card">
          <div class="card-head"><h2 class="card-title">Liste de surveillance</h2>
            <fa-symbol-search placeholder="Ajouter une valeur…" (picked)="addWatch($event.symbol, $event.name, $event.exchange, $event.type)" /></div>
          <div class="table-wrap">
            <table class="data">
              <thead><tr><th>Valeur</th><th class="num">Cours</th><th class="num">Var.</th><th class="num">Plage du jour</th><th></th></tr></thead>
              <tbody>
                @for (w of watch(); track w.symbol) {
                  <tr class="clickable" (click)="open(w.symbol)">
                    <td><span class="sym">{{ w.symbol }}</span><span class="sym-name">{{ w.name }}</span></td>
                    <td class="num">{{ w.price | price: w.currency }}</td>
                    <td class="num" [class]="w.change | sign">{{ w.change | pct }}</td>
                    <td class="num faint">{{ w.low | price }} – {{ w.high | price }}</td>
                    <td><button type="button" class="btn btn-icon btn-sm" (click)="$event.stopPropagation(); removeWatch(w.symbol)" [attr.aria-label]="'Retirer ' + w.symbol">✕</button></td>
                  </tr>
                } @empty { <tr><td colspan="5" class="empty">Ajoutez des valeurs à suivre.</td></tr> }
              </tbody>
            </table>
          </div>
        </section>
        <section class="card">
          <div class="card-head"><h2 class="card-title">Actualité de vos valeurs</h2><a routerLink="/actualite">Tout voir</a></div>
          <fa-news-list [symbols]="newsSymbols()" [names]="newsNames()" [limit]="10" />
        </section>
      </div>
    </div>
  `,
  styles: `
    .steps { margin: 0; padding-left: 20px; display: grid; gap: 6px; }
    .link { background: none; border: 0; padding: 0; color: var(--cyan); cursor: pointer; text-decoration: underline; }
    small { font-size: 11.5px; }
  `,
})
export class DashboardPage {
  protected readonly p = inject(PortfolioService);
  protected readonly store = inject(StoreService);
  protected readonly market = inject(MarketService);
  protected readonly editor = inject(TxEditorService);
  private readonly router = inject(Router);
  protected readonly year = new Date().getFullYear();

  protected readonly netDeposits = computed(() => this.p.ledger().depositsEur - this.p.ledger().withdrawalsEur);
  protected readonly cashPct = computed(() => (this.p.equityEur() > 0 ? (this.p.cashEur() / this.p.equityEur()) * 100 : null));
  protected readonly lossUse = computed(() => {
    const limit = this.p.dailyLossLimitEur();
    const loss = -Math.min(0, this.p.dayPnlEur());
    return limit > 0 ? Math.min(100, (loss / limit) * 100) : 0;
  });

  protected readonly watch = computed(() => {
    const q = this.market.quotes();
    const inst = this.store.instruments();
    return this.store.watchSymbols().map(symbol => {
      const x = q[symbol];
      return {
        symbol,
        name: x?.name ?? inst[symbol]?.name ?? '',
        currency: x?.currency,
        price: x?.price ?? null,
        change: x?.price && x.previousClose ? ((x.price - x.previousClose) / x.previousClose) * 100 : null,
        low: x?.dayLow ?? null,
        high: x?.dayHigh ?? null,
      };
    });
  });

  private readonly newsTargets = computed(() => {
    const syms = [...new Set([...this.p.positions().map(r => r.symbol), ...this.store.watchSymbols().filter(s => !s.startsWith('^'))])].slice(0, 8);
    const q = this.market.quotes();
    return syms.map(s => ({ s, n: shortName(this.store.instruments()[s]?.name ?? q[s]?.name ?? '') }));
  });
  protected readonly newsSymbols = computed(() => this.newsTargets().map(x => x.s), { equal: sameList });
  protected readonly newsNames = computed(() => this.newsTargets().map(x => x.n), { equal: sameList });

  protected open(symbol: string): void {
    void this.router.navigate(['/trading', symbol]);
  }

  protected sell(symbol: string, qty: number, price: number | null): void {
    this.editor.open({ type: 'SELL', symbol, qty, price: price ?? 0 });
  }

  protected addWatch(symbol: string, name: string, exchange: string, type: string): void {
    this.store.addFavorite(symbol);
    void this.market.quote(symbol).then(q =>
      this.store.ensureInstrument({ symbol, name: q.name || name, exchange: q.exchange || exchange, currency: q.currency, ttf: guessTtf(symbol, q.type || type) }),
    ).catch(() => undefined);
  }

  protected removeWatch(symbol: string): void {
    this.store.removeFavorite(symbol);
  }
}

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Nom court pour la recherche d'actualité (« LVMH Moët Hennessy - Louis Vuitton, SE » → « LVMH Moët Hennessy »). */
export function shortName(name: string): string {
  return name.split(/[,(]| - /)[0].replace(/\b(S\.?A\.?|SE|Inc\.?|Corp(oration)?\.?|plc|N\.V\.|AG|Ltd\.?|Holdings?)\b\.?/gi, '').trim();
}
