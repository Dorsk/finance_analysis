import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../../services/store';
import { MarketService } from '../../services/market';
import { PortfolioService } from '../../services/portfolio';
import { SymbolSearch } from '../../shared/symbol-search';
import { FORMAT_PIPES } from '../../shared/format';
import { ORDER_LABELS, distancePct, isAlert, isExit, trailingStop } from '../../core/orders';
import { Order, OrderKind, uid } from '../../core/models';

const STATUS: Record<Order['status'], string> = {
  ACTIVE: 'Actif', TRIGGERED: 'Déclenché', EXECUTED: 'Exécuté', CANCELLED: 'Annulé', EXPIRED: 'Expiré',
};

@Component({
  selector: 'fa-orders',
  imports: [FormsModule, RouterLink, SymbolSearch, ...FORMAT_PIPES],
  template: `
    <div class="wrap page">
      <header class="page-head">
        <div class="stack" style="gap:4px">
          <p class="eyebrow">Surveillance</p>
          <h1 class="page-title">Ordres et alertes</h1>
          <p class="lede">Stops, objectifs, stops suiveurs, achats en attente et alertes de cours sont surveillés à chaque relevé
            (toutes les {{ store.settings().refreshSec }} s, onglet ouvert). Au déclenchement : notification, son, et proposition d'enregistrer l'exécution.</p>
        </div>
      </header>

      <section class="card">
        <div class="card-head"><h2 class="card-title">Nouvel ordre ou alerte</h2></div>
        <div class="form-grid create">
          <div class="field"><span>Valeur</span>
            @if (draftSymbol()) {
              <div class="row"><b class="sym">{{ draftSymbol() }}</b> <span class="mono faint">{{ draftPrice() | price }}</span>
                <button type="button" class="btn btn-sm btn-ghost" (click)="draftSymbol.set('')">Changer</button></div>
            } @else { <fa-symbol-search (picked)="pick($event.symbol)" /> }
          </div>
          <label class="field"><span>Type</span>
            <select [ngModel]="draftKind()" (ngModelChange)="draftKind.set($event)">
              @for (k of kinds; track k) { <option [value]="k">{{ labels[k] }}</option> }
            </select>
          </label>
          @if (draftKind() === 'TRAILING_STOP') {
            <label class="field"><span>Écart sous le plus haut (%)</span>
              <input type="number" step="0.1" min="0.1" [ngModel]="draftTrail()" (ngModelChange)="draftTrail.set(+$event)" /></label>
          } @else {
            <label class="field"><span>Seuil</span>
              <input type="number" step="any" min="0" [ngModel]="draftTrigger()" (ngModelChange)="draftTrigger.set(+$event)" /></label>
          }
          @if (!isAlert(draftKind())) {
            <label class="field"><span>Quantité</span>
              <input type="number" step="1" min="1" [ngModel]="draftQty()" (ngModelChange)="draftQty.set(+$event)" />
              @if (isExit(draftKind())) { <small>Détenu : {{ held() }}</small> }
            </label>
          }
          <label class="field"><span>Validité</span>
            <select [ngModel]="draftValidity()" (ngModelChange)="draftValidity.set($event)">
              <option value="GTC">Jusqu'à révocation</option><option value="DAY">Séance</option>
            </select>
          </label>
          <label class="field"><span>Note</span><input [ngModel]="draftNote()" (ngModelChange)="draftNote.set($event)" placeholder="facultatif" /></label>
        </div>
        <div class="row actions">
          @if (draftProblem(); as p) { <span class="warn small">{{ p }}</span> }
          <span class="grow"></span>
          <button type="button" class="btn btn-primary" [disabled]="!!draftProblem()" (click)="create()">Créer</button>
        </div>
      </section>

      <section class="card">
        <div class="card-head"><h2 class="card-title">Actifs</h2><span class="faint">{{ active().length }}</span></div>
        <div class="table-wrap">
          <table class="data">
            <thead><tr><th>Valeur</th><th>Type</th><th class="num">Qté</th><th class="num">Seuil</th><th class="num">Cours</th><th class="num">Distance</th>
              <th>Validité</th><th>Créé</th><th>Note</th><th></th></tr></thead>
            <tbody>
              @for (o of active(); track o.id) {
                <tr [class.hot]="o.status === 'TRIGGERED'">
                  <td><a class="sym" [routerLink]="['/trading', o.symbol]">{{ o.symbol }}</a></td>
                  <td>{{ labels[o.kind] }}
                    @if (o.kind === 'TRAILING_STOP') { <small class="faint">{{ o.trailPct }} % · haut {{ o.highWater | price }}</small> }
                    @if (o.ocoGroup) { <span class="tag" title="Un ordre déclenché annule l'autre">OCO</span> }
                    @if (o.status === 'TRIGGERED') { <span class="tag hot">déclenché</span> }
                  </td>
                  <td class="num">{{ isAlert(o.kind) ? '' : o.qty }}</td>
                  <td class="num">
                    @if (editing() === o.id) {
                      <input class="edit" type="number" step="any" [ngModel]="o.trigger" (keydown.enter)="saveTrigger(o, $any($event.target).value)"
                             (blur)="saveTrigger(o, $any($event.target).value)" autofocus />
                    } @else {
                      <button type="button" class="linkish" (click)="editing.set(o.id)" title="Modifier le seuil">{{ o.trigger | price }}</button>
                    }
                  </td>
                  <td class="num">{{ price(o.symbol) | price }}</td>
                  <td class="num" [class.warn]="dist(o) < 1">{{ dist(o) | pct: false }}</td>
                  <td>{{ o.validity === 'DAY' ? 'Séance' : 'Révocation' }}</td>
                  <td class="faint">{{ o.createdAt | when }}</td>
                  <td class="faint note">{{ o.note }}@if (o.planStop || o.planTarget) { stop {{ o.planStop | price }} / obj. {{ o.planTarget | price }} }</td>
                  <td><button type="button" class="btn btn-icon btn-sm" (click)="cancel(o)" aria-label="Annuler">✕</button></td>
                </tr>
              } @empty { <tr><td colspan="10" class="empty">Aucun ordre actif.</td></tr> }
            </tbody>
          </table>
        </div>
        @if (unprotected().length) {
          <p class="notice">Positions sans stop : {{ unprotected().join(', ') }}.</p>
        }
      </section>

      <section class="card">
        <div class="card-head"><h2 class="card-title">Historique des ordres</h2>
          <button type="button" class="btn btn-sm btn-ghost" (click)="store.purgeOrders()" [disabled]="!past().length">Vider l'historique</button></div>
        <div class="table-wrap">
          <table class="data">
            <thead><tr><th>Valeur</th><th>Type</th><th class="num">Qté</th><th class="num">Seuil</th><th>Statut</th><th class="num">Cours au décl.</th><th>Date</th></tr></thead>
            <tbody>
              @for (o of past(); track o.id) {
                <tr>
                  <td><span class="sym">{{ o.symbol }}</span></td><td>{{ labels[o.kind] }}</td><td class="num">{{ o.qty }}</td>
                  <td class="num">{{ o.trigger | price }}</td><td>{{ status[o.status] }}</td>
                  <td class="num">{{ o.triggeredPrice | price }}</td><td class="faint">{{ (o.triggeredAt ?? o.createdAt) | when }}</td>
                </tr>
              } @empty { <tr><td colspan="7" class="empty">Rien pour l'instant.</td></tr> }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
  styles: `
    .create { grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); }
    .actions { margin-top: 12px; }
    .small { font-size: 13px; }
    tr.hot td { background: color-mix(in srgb, var(--warn) 8%, transparent); }
    .edit { width: 110px; padding: 3px 6px; text-align: right; }
    .linkish { background: none; border: 0; border-bottom: 1px dashed var(--ink-faint); color: inherit; font: inherit; cursor: pointer; padding: 0; }
    .note { max-width: 260px; overflow: hidden; text-overflow: ellipsis; }
  `,
})
export class OrdersPage {
  protected readonly store = inject(StoreService);
  private readonly market = inject(MarketService);
  private readonly portfolio = inject(PortfolioService);
  protected readonly labels = ORDER_LABELS;
  protected readonly status = STATUS;
  protected readonly isAlert = isAlert;
  protected readonly isExit = isExit;
  protected readonly kinds = Object.keys(ORDER_LABELS) as OrderKind[];
  protected readonly editing = signal<string | null>(null);

  protected readonly active = computed(() =>
    this.store.orders().filter(o => o.status === 'ACTIVE' || o.status === 'TRIGGERED').sort((a, b) => a.symbol.localeCompare(b.symbol)),
  );
  protected readonly past = computed(() =>
    this.store.orders().filter(o => o.status !== 'ACTIVE' && o.status !== 'TRIGGERED').sort((a, b) => (b.triggeredAt ?? b.createdAt).localeCompare(a.triggeredAt ?? a.createdAt)),
  );
  protected readonly unprotected = computed(() => this.portfolio.positions().filter(p => !p.stop).map(p => p.symbol));

  protected readonly draftSymbol = signal('');
  protected readonly draftKind = signal<OrderKind>('STOP_LOSS');
  protected readonly draftTrigger = signal(0);
  protected readonly draftTrail = signal(3);
  protected readonly draftQty = signal(0);
  protected readonly draftValidity = signal<'DAY' | 'GTC'>('GTC');
  protected readonly draftNote = signal('');
  protected readonly draftPrice = computed(() => this.price(this.draftSymbol()));
  protected readonly held = computed(() => this.portfolio.position(this.draftSymbol())?.qty ?? 0);
  protected readonly draftProblem = computed(() => {
    const k = this.draftKind();
    if (!this.draftSymbol()) return 'Choisissez une valeur.';
    if (k !== 'TRAILING_STOP' && !(this.draftTrigger() > 0)) return 'Seuil obligatoire.';
    if (k === 'TRAILING_STOP' && !(this.draftTrail() > 0)) return 'Écart obligatoire.';
    if (k === 'TRAILING_STOP' && !this.draftPrice()) return 'Cours indisponible pour initialiser le stop suiveur.';
    if (!isAlert(k) && !(this.draftQty() > 0)) return 'Quantité obligatoire.';
    if (isExit(k) && this.draftQty() > this.held()) return `Vous ne détenez que ${this.held()} titre(s).`;
    return null;
  });

  protected pick(symbol: string): void {
    this.draftSymbol.set(symbol);
    this.market.track(symbol);
    this.draftQty.set(this.portfolio.position(symbol)?.qty ?? 0);
  }

  protected create(): void {
    if (this.draftProblem()) return;
    const k = this.draftKind();
    const price = this.draftPrice() ?? 0;
    const order: Order = {
      id: uid(), symbol: this.draftSymbol(), kind: k, qty: isAlert(k) ? 0 : this.draftQty(),
      trigger: k === 'TRAILING_STOP' ? trailingStop({ trailPct: this.draftTrail() }, price) : this.draftTrigger(),
      validity: this.draftValidity(), status: 'ACTIVE', createdAt: new Date().toISOString(), note: this.draftNote() || undefined,
      ...(k === 'TRAILING_STOP' ? { trailPct: this.draftTrail(), highWater: price } : {}),
    };
    this.store.addOrders([order]);
    this.draftTrigger.set(0);
    this.draftNote.set('');
  }

  protected price(symbol: string): number | null {
    return this.market.quotes()[symbol]?.price ?? null;
  }

  protected dist(o: Order): number {
    return distancePct(o, this.price(o.symbol) ?? NaN);
  }

  protected saveTrigger(o: Order, raw: string): void {
    const v = parseFloat(raw);
    if (Number.isFinite(v) && v > 0 && v !== o.trigger) this.store.patchOrder(o.id, { trigger: v });
    this.editing.set(null);
  }

  protected cancel(o: Order): void {
    this.store.patchOrder(o.id, { status: 'CANCELLED' });
  }
}
