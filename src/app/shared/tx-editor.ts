import { Component, ElementRef, Injectable, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ACCOUNT_LABELS, AccountId, FeeBreakdown, NO_FEES, Transaction, TxType, accountOf, totalFees, uid } from '../core/models';
import { estimateFees, guessTtf } from '../core/fees';
import { boughtToday, computeLedger } from '../core/ledger';
import { MarketService } from '../services/market';
import { StoreService } from '../services/store';
import { SymbolSearch } from './symbol-search';
import { FORMAT_PIPES, localIso } from './format';
import { LANG } from '../i18n/i18n';

export const TX_LABELS: Record<TxType, string> = {
  BUY: 'Achat', SELL: 'Vente', DIVIDEND: 'Dividende', DEPOSIT: 'Dépôt', WITHDRAWAL: 'Retrait', FEE: 'Frais', INTEREST: 'Intérêts', ADJUSTMENT: 'Régularisation',
};

/** Ouverture de l'éditeur de transaction depuis n'importe quelle page. */
@Injectable({ providedIn: 'root' })
export class TxEditorService {
  readonly current = signal<{ tx: Transaction; isNew: boolean; onSaved?: (t: Transaction) => void } | null>(null);

  open(prefill: Partial<Transaction> & { type: TxType }, onSaved?: (t: Transaction) => void): void {
    const existing = prefill.id !== undefined;
    this.current.set({
      isNew: !existing,
      onSaved,
      tx: { id: uid(), date: localIso(), qty: 0, price: 0, amount: 0, fx: 1, fees: { ...NO_FEES }, ...structuredClone(prefill) },
    });
  }

  close(): void {
    this.current.set(null);
  }
}

@Component({
  selector: 'fa-tx-editor',
  imports: [FormsModule, SymbolSearch, ...FORMAT_PIPES],
  template: `
    <dialog #dlg (close)="editor.close()" (cancel)="editor.close()">
      @if (tx(); as t) {
        <form class="body" (ngSubmit)="save()">
          <header class="row">
            <h2 class="card-title grow">{{ isNew() ? 'Nouvelle transaction' : 'Modifier la transaction' }}</h2>
            <button type="button" class="btn-icon btn" (click)="editor.close()" aria-label="Fermer">✕</button>
          </header>

          <div class="row">
            <span class="label">Compte</span>
            <div class="seg">
              @for (a of accounts; track a) {
                <button type="button" [class.on]="accountOf(t) === a" (click)="patch({ account: a === 'CTO' ? undefined : a })">{{ accountLabels[a] }}</button>
              }
            </div>
          </div>
          <div class="seg types">
            @for (k of types; track k) {
              <button type="button" [class.on]="t.type === k" (click)="patch({ type: k })">{{ labels[k] }}</button>
            }
          </div>

          <div class="form-grid">
            <label class="field"><span>Date et heure</span>
              <input type="datetime-local" [ngModel]="t.date" (ngModelChange)="patch({ date: $event })" name="date" required />
            </label>
            @if (hasSymbol()) {
              <div class="field"><span>{{ en ? 'Security' : 'Valeur' }}</span>
                @if (t.symbol) {
                  <div class="row"><b class="sym">{{ t.symbol }}</b><span class="faint small">{{ instrumentName() }}</span>
                    <button type="button" class="btn btn-sm btn-ghost" (click)="patch({ symbol: undefined })">Changer</button></div>
                } @else {
                  <fa-symbol-search (picked)="pickSymbol($event.symbol, $event.name, $event.exchange, $event.type)" />
                }
              </div>
            }
          </div>

          @if (isTrade()) {
            <div class="form-grid">
              <label class="field"><span>Quantité</span>
                <input type="number" min="0" step="any" [ngModel]="t.qty" (ngModelChange)="patch({ qty: +$event })" name="qty" required />
                @if (t.type === 'SELL' && held() !== null) { <small>Détenu : {{ held() }} <button type="button" class="link" (click)="patch({ qty: held()! })">tout vendre</button></small> }
              </label>
              <label class="field"><span>Prix unitaire ({{ currency() }})</span>
                <input type="number" min="0" step="any" [ngModel]="t.price" (ngModelChange)="patch({ price: +$event })" name="price" required />
                @if (lastPrice(); as lp) { <small>Dernier : {{ lp | price }} <button type="button" class="link" (click)="patch({ price: lp })">utiliser</button></small> }
              </label>
              @if (currency() !== 'EUR') {
                <label class="field"><span>Change EUR/{{ currency() }}</span>
                  <input type="number" min="0" step="any" [ngModel]="t.fx" (ngModelChange)="patch({ fx: +$event })" name="fx" required />
                  <small>Cours de 1 € en {{ currency() }}</small>
                </label>
              }
            </div>

            <fieldset class="fees">
              <legend class="label">Frais (€)
                <label class="check"><input type="checkbox" [ngModel]="autoFees()" (ngModelChange)="setAuto($event)" name="auto" /> estimation automatique</label>
              </legend>
              <div class="form-grid">
                <label class="field"><span>Courtage</span><input type="number" step="any" [ngModel]="t.fees.commission" (ngModelChange)="fee('commission', $event)" name="fc" /></label>
                <label class="field"><span>TTF</span><input type="number" step="any" [ngModel]="t.fees.ttf" (ngModelChange)="fee('ttf', $event)" name="ft" /></label>
                <label class="field"><span>Change</span><input type="number" step="any" [ngModel]="t.fees.fx" (ngModelChange)="fee('fx', $event)" name="ff" /></label>
                <label class="field"><span>Autres</span><input type="number" step="any" [ngModel]="t.fees.other" (ngModelChange)="fee('other', $event)" name="fo" /></label>
              </div>
              @if (t.type === 'BUY' && ttfEligible()) {
                <label class="check small"><input type="checkbox" [ngModel]="intraday()" (ngModelChange)="intraday.set($event); reestimate()" name="intra" />
                  Aller-retour dans la séance (pas de TTF si la position est soldée le jour même)</label>
              }
              <p class="notice">Reportez de préférence les frais exacts de l'avis d'opéré de votre courtier.</p>
            </fieldset>

            <div class="summary">
              <span>Montant brut <b>{{ grossEur() | money }}</b></span>
              <span>Frais <b>{{ feesTotal() | money }}</b> <span class="faint">({{ feesPct() | pct: false }})</span></span>
              <span>{{ t.type === 'BUY' ? 'Débit total' : 'Crédit net' }} <b>{{ netEur() | money }}</b></span>
              @if (t.type === 'SELL' && estPnl() !== null) { <span>Plus/moins-value <b [class]="estPnl()! | sign">{{ estPnl() | money: 'EUR' : true }}</b></span> }
            </div>

            <div class="form-grid">
              <label class="field"><span>Configuration / stratégie</span>
                <input [ngModel]="t.setup ?? ''" (ngModelChange)="patch({ setup: $event || undefined })" name="setup" list="setups" placeholder="cassure, pullback, gap…" />
                <datalist id="setups">@for (s of setups(); track s) { <option [value]="s"></option> }</datalist>
              </label>
            </div>
          } @else if (t.type === 'DIVIDEND') {
            <div class="form-grid">
              <label class="field"><span>Montant brut ({{ currency() }})</span><input type="number" step="any" [ngModel]="t.amount" (ngModelChange)="patch({ amount: +$event })" name="amount" required /></label>
              @if (currency() !== 'EUR') {
                <label class="field"><span>Change EUR/{{ currency() }}</span><input type="number" step="any" [ngModel]="t.fx" (ngModelChange)="patch({ fx: +$event })" name="fx" /></label>
              }
              <label class="field"><span>Retenue à la source (€)</span><input type="number" step="any" [ngModel]="t.withholding ?? 0" (ngModelChange)="patch({ withholding: +$event })" name="wh" /></label>
            </div>
          } @else {
            <div class="form-grid">
              <label class="field"><span>Montant (€){{ t.type === 'ADJUSTMENT' ? ' — négatif pour une perte' : '' }}</span><input type="number" step="any" [attr.min]="t.type === 'ADJUSTMENT' ? null : 0" [ngModel]="t.amount" (ngModelChange)="patch({ amount: +$event })" name="amount" required /></label>
            </div>
          }

          <label class="field"><span>Note</span>
            <textarea rows="2" [ngModel]="t.note ?? ''" (ngModelChange)="patch({ note: $event || undefined })" name="note" placeholder="Raison du trade, contexte, actualité…"></textarea>
          </label>

          @if (ttfNotice()) { <p class="notice">Achat du jour soumis à la TTF : si vous soldez la position aujourd'hui, la TTF n'est pas due — corrigez les frais de l'achat depuis les transactions de la valeur (poste de trading).</p> }
          @if (problem(); as p) { <p class="neg small">{{ p }}</p> }
          <footer class="row">
            <span class="grow"></span>
            <button type="button" class="btn btn-ghost" (click)="editor.close()">Annuler</button>
            <button type="submit" class="btn" [class.btn-buy]="t.type === 'BUY'" [class.btn-sell]="t.type === 'SELL'"
                    [class.btn-primary]="!isTrade()" [disabled]="!!problem()">Enregistrer</button>
          </footer>
        </form>
      }
    </dialog>
  `,
  styles: `
    .body { padding: 18px 20px; display: grid; gap: 14px; }
    .types { justify-self: start; }
    .fees { border: 1px solid var(--rule); padding: 10px 12px 12px; margin: 0; display: grid; gap: 10px; }
    .fees legend { display: flex; gap: 16px; align-items: center; padding: 0 6px; }
    .fees legend .check { text-transform: none; letter-spacing: 0; font: 13px var(--f-body); }
    .summary { display: flex; flex-wrap: wrap; gap: 6px 22px; font-size: 14px; color: var(--ink-dim); padding: 10px 12px; background: var(--deep); border: 1px solid var(--rule); }
    .summary b { font-family: var(--f-mono); color: var(--ink); }
    .small { font-size: 13px; }
    .link { background: none; border: 0; padding: 0; color: var(--cyan); cursor: pointer; text-decoration: underline; font-size: 12px; }
    footer { padding-top: 4px; }
  `,
})
export class TxEditor {
  protected readonly editor = inject(TxEditorService);
  private readonly store = inject(StoreService);
  private readonly market = inject(MarketService);
  private readonly dlg = viewChild<ElementRef<HTMLDialogElement>>('dlg');

  /** « Valeur » (titre) : libellé anglais propre, distinct de « Valeur » (montant) du dictionnaire. */
  protected readonly en = LANG === 'en';
  protected readonly labels = TX_LABELS;
  protected readonly types: TxType[] = ['BUY', 'SELL', 'DIVIDEND', 'DEPOSIT', 'WITHDRAWAL', 'FEE', 'INTEREST', 'ADJUSTMENT'];
  protected readonly accounts: AccountId[] = ['CTO', 'PEA'];
  protected readonly accountLabels = ACCOUNT_LABELS;
  protected readonly accountOf = accountOf;
  protected readonly tx = signal<Transaction | null>(null);
  protected readonly isNew = signal(true);
  protected readonly autoFees = signal(true);
  protected readonly intraday = signal(false);

  protected readonly isTrade = computed(() => this.tx()?.type === 'BUY' || this.tx()?.type === 'SELL');
  protected readonly hasSymbol = computed(() => this.isTrade() || this.tx()?.type === 'DIVIDEND');
  private readonly instrument = computed(() => (this.tx()?.symbol ? this.store.instruments()[this.tx()!.symbol!] : undefined));
  protected readonly instrumentName = computed(() => this.instrument()?.name ?? '');
  protected readonly currency = computed(() => this.instrument()?.currency ?? this.market.quotes()[this.tx()?.symbol ?? '']?.currency ?? 'EUR');
  protected readonly ttfEligible = computed(() => this.instrument()?.ttf ?? false);
  protected readonly lastPrice = computed(() => (this.tx()?.symbol ? this.market.quotes()[this.tx()!.symbol!]?.price ?? null : null));
  protected readonly setups = computed(() => [...new Set(this.store.transactions().map(t => t.setup).filter((s): s is string => !!s))]);
  private readonly ledgerWithout = computed(() => {
    const t = this.tx();
    return computeLedger(this.store.transactions().filter(x => x.id !== t?.id && (!t || (x.date <= t.date && accountOf(x) === accountOf(t)))));
  });
  protected readonly held = computed(() => {
    const sym = this.tx()?.symbol;
    return sym ? this.ledgerWithout().positions.find(p => p.symbol === sym)?.qty ?? 0 : null;
  });
  protected readonly grossEur = computed(() => {
    const t = this.tx();
    return t ? (t.qty * t.price) / (t.fx || 1) : 0;
  });
  protected readonly feesTotal = computed(() => (this.tx() ? totalFees(this.tx()!.fees) : 0));
  protected readonly feesPct = computed(() => (this.grossEur() > 0 ? (this.feesTotal() / this.grossEur()) * 100 : null));
  protected readonly netEur = computed(() => (this.tx()?.type === 'BUY' ? this.grossEur() + this.feesTotal() : this.grossEur() - this.feesTotal()));
  protected readonly estPnl = computed(() => {
    const t = this.tx();
    const p = t?.symbol ? this.ledgerWithout().positions.find(x => x.symbol === t.symbol) : undefined;
    if (!t || !p || !t.qty) return null;
    return this.netEur() - (p.costEur * Math.min(t.qty, p.qty)) / p.qty;
  });
  /** Vente d'un titre acheté le jour même avec TTF : si la position est soldée dans la séance, la TTF n'est pas due. */
  protected readonly ttfNotice = computed(() => {
    const t = this.tx();
    if (t?.type !== 'SELL' || !t.symbol || !boughtToday(this.store.transactions(), t.symbol, t.date.slice(0, 10))) return false;
    return this.store.transactions().some(x => x.type === 'BUY' && x.symbol === t.symbol && x.date.slice(0, 10) === t.date.slice(0, 10) && x.fees.ttf > 0);
  });
  protected readonly problem = computed(() => {
    const t = this.tx();
    if (!t) return null;
    if (!t.date) return 'Date obligatoire.';
    if (this.hasSymbol() && !t.symbol) return 'Choisissez une valeur.';
    if (this.isTrade() && (!(t.qty > 0) || !(t.price > 0))) return 'Quantité et prix doivent être positifs.';
    if (this.isTrade() && !(t.fx > 0)) return 'Taux de change invalide.';
    if (t.type === 'ADJUSTMENT' ? !t.amount : !this.isTrade() && !(t.amount > 0)) return 'Montant obligatoire.';
    if (t.type === 'SELL' && this.held() !== null && t.qty > this.held()! + 1e-9) return `Vous ne détenez que ${this.held()} titre(s) à cette date.`;
    return null;
  });

  constructor() {
    // Ne réagit qu'à l'ouverture / la fermeture de l'éditeur. Le préremplissage lit et réécrit `tx` (frais, change)
    // et lit les cours en direct : suivi, il relancerait l'effet en boucle (gel de la page) ou écraserait la saisie.
    effect(() => {
      const cur = this.editor.current();
      const dlg = this.dlg()?.nativeElement;
      untracked(() => {
        if (cur) {
          this.tx.set(cur.tx);
          this.isNew.set(cur.isNew);
          this.autoFees.set(cur.isNew);
          this.intraday.set(false);
          if (cur.isNew) this.prepare();
          if (dlg && !dlg.open) dlg.showModal();
        } else if (dlg?.open) {
          dlg.close();
        }
      });
    });
  }

  /** Préremplit change et frais d'une nouvelle transaction. */
  private prepare(): void {
    const t = this.tx();
    if (!t) return;
    const fx = this.market.fx(this.currency());
    if (this.currency() !== 'EUR' && fx > 0 && (t.fx === 1 || !t.fx)) this.tx.set({ ...t, fx: Math.round(fx * 10000) / 10000 });
    this.reestimate();
  }

  protected patch(p: Partial<Transaction>): void {
    const t = this.tx();
    if (!t) return;
    this.tx.set({ ...t, ...p });
    if ('symbol' in p || 'type' in p) {
      const fx = this.market.fx(this.currency());
      this.tx.update(x => (x ? { ...x, fx: this.currency() === 'EUR' ? 1 : fx > 0 ? Math.round(fx * 10000) / 10000 : x.fx } : x));
    }
    if (this.autoFees() && ('qty' in p || 'price' in p || 'fx' in p || 'symbol' in p || 'type' in p)) this.reestimate();
  }

  protected pickSymbol(symbol: string, name: string, exchange: string, type: string): void {
    const q = this.market.quotes()[symbol];
    this.store.ensureInstrument({ symbol, name, exchange, currency: q?.currency ?? 'EUR', ttf: guessTtf(symbol, type) });
    // La devise exacte vient du cours : on le récupère avant d'estimer.
    void this.market.quote(symbol).then(quote => {
      this.store.ensureInstrument({ symbol, name: quote.name || name, exchange: quote.exchange || exchange, currency: quote.currency, ttf: guessTtf(symbol, quote.type || type) });
      this.patch({ symbol, price: this.tx()?.price || quote.price || 0 });
    }).catch(() => this.patch({ symbol }));
  }

  protected fee(key: keyof FeeBreakdown, v: number): void {
    const t = this.tx();
    if (!t) return;
    this.autoFees.set(false);
    this.tx.set({ ...t, fees: { ...t.fees, [key]: +v || 0 } });
  }

  protected setAuto(on: boolean): void {
    this.autoFees.set(on);
    if (on) this.reestimate();
  }

  protected reestimate(): void {
    const t = this.tx();
    if (!t || !(t.type === 'BUY' || t.type === 'SELL') || !this.autoFees()) return;
    const sameDay = t.type === 'BUY' && this.intraday();
    const fees = estimateFees(this.store.broker(), {
      side: t.type, qty: t.qty, price: t.price, currency: this.currency(), fx: t.fx || 1,
      ttf: this.ttfEligible(), ttfRatePct: this.store.settings().ttfRatePct, intraday: sameDay,
    });
    this.tx.set({ ...t, fees });
  }

  protected save(): void {
    const t = this.tx();
    const cur = this.editor.current();
    if (!t || !cur || this.problem()) return;
    const clean: Transaction = this.isTrade()
      ? { ...t, amount: 0, withholding: undefined }
      : t.type === 'DIVIDEND'
        ? { ...t, qty: 0, price: 0 }
        : { ...t, qty: 0, price: 0, fx: 1, symbol: undefined, withholding: undefined };
    this.store.saveTransaction(clean);
    cur.onSaved?.(clean);
    this.editor.close();
  }
}
