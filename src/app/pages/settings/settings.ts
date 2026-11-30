import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../../services/store';
import { FORMAT_PIPES, localIso } from '../../shared/format';
import { BrokerProfile, FeeSchedule, Settings, Store, uid } from '../../core/models';
import { commission } from '../../core/fees';
import { download } from '../history/csv';

@Component({
  selector: 'fa-settings',
  imports: [FormsModule, ...FORMAT_PIPES],
  template: `
    <div class="wrap page">
      <header class="page-head">
        <div class="stack" style="gap:4px">
          <p class="eyebrow">Configuration</p>
          <h1 class="page-title">Paramètres</h1>
        </div>
      </header>

      <div class="grid-2">
        <section class="card stack">
          <h2 class="card-title">Gestion du risque</h2>
          <div class="form-grid">
            <label class="field"><span>Risque par trade (% du capital)</span>
              <input type="number" step="0.1" min="0.1" [ngModel]="s().riskPerTradePct" (ngModelChange)="set({ riskPerTradePct: +$event })" />
              <small>Sert au calcul automatique de la taille de position (perte au stop, frais compris).</small></label>
            <label class="field"><span>Perte journalière max (%)</span>
              <input type="number" step="0.5" min="0.5" [ngModel]="s().maxDailyLossPct" (ngModelChange)="set({ maxDailyLossPct: +$event })" />
              <small>Au-delà, le tableau de bord signale d'arrêter de trader pour la journée.</small></label>
          </div>
          <h2 class="card-title">Données de marché</h2>
          <div class="form-grid">
            <label class="field"><span>Rafraîchissement (s)</span>
              <input type="number" min="5" step="1" [ngModel]="s().refreshSec" (ngModelChange)="set({ refreshSec: Math.max(5, +$event) })" />
              <small>Les ordres et alertes sont contrôlés à chaque relevé.</small></label>
            <label class="check"><input type="checkbox" [ngModel]="s().notify" (ngModelChange)="setNotify($event)" /> Notifications du navigateur</label>
          </div>
        </section>

        <section class="card stack">
          <h2 class="card-title">Fiscalité</h2>
          <div class="form-grid">
            <label class="field"><span>PFU (%)</span>
              <input type="number" step="0.1" [ngModel]="s().taxRatePct" (ngModelChange)="set({ taxRatePct: +$event })" />
              <small>12,8 % d'impôt + 18,6 % de prélèvements sociaux = 31,4 % (LFSS 2026, applicable dès les plus-values 2025 ; 30 % auparavant).</small></label>
            <label class="field"><span>TTF (%)</span>
              <input type="number" step="0.01" [ngModel]="s().ttfRatePct" (ngModelChange)="set({ ttfRatePct: +$event })" />
              <small>Sur les achats d'actions françaises de plus d'1 Md€ de capitalisation (case TTF par valeur, dans le poste de trading).</small></label>
          </div>
          <div class="field"><span>Moins-values reportables antérieures</span>
            @for (l of s().priorLosses; track $index) {
              <div class="row">
                <input type="number" class="year" [ngModel]="l.year" (ngModelChange)="setLoss($index, { year: +$event, amount: l.amount })" aria-label="Année" />
                <input type="number" step="any" [ngModel]="l.amount" (ngModelChange)="setLoss($index, { year: l.year, amount: +$event })" aria-label="Montant €" />
                <button type="button" class="btn btn-icon btn-sm" (click)="removeLoss($index)" aria-label="Supprimer">✕</button>
              </div>
            }
            <button type="button" class="btn btn-sm" style="justify-self:start" (click)="addLoss()">Ajouter une année</button>
          </div>
        </section>
      </div>

      <section class="card stack">
        <div class="card-head">
          <h2 class="card-title">Grilles de frais du courtier</h2>
          <div class="row">
            <label class="field inline"><span>Courtier utilisé</span>
              <select [ngModel]="s().brokerId" (ngModelChange)="set({ brokerId: $event })">
                @for (b of s().brokers; track b.id) { <option [value]="b.id">{{ b.name }}</option> }
              </select></label>
            <button type="button" class="btn btn-sm" (click)="addBroker()">Nouvelle grille</button>
          </div>
        </div>
        <p class="notice">Les grilles fournies sont des exemples : remplacez-les par les tarifs de votre courtier. Le premier palier dont le plafond couvre le montant
          de l'ordre s'applique (frais fixes + % du montant), puis le minimum.</p>

        @for (b of s().brokers; track b.id) {
          <article class="broker" [class.current]="b.id === s().brokerId">
            <div class="row">
              <input class="grow name" [ngModel]="b.name" (ngModelChange)="patchBroker(b.id, { name: $event })" aria-label="Nom de la grille" />
              <button type="button" class="btn btn-sm btn-ghost" (click)="duplicate(b)">Dupliquer</button>
              <button type="button" class="btn btn-sm btn-ghost" (click)="removeBroker(b.id)" [disabled]="s().brokers.length < 2">Supprimer</button>
            </div>
            <div class="schedules">
              @for (zone of zones; track zone.key) {
                @let sch = b[zone.key];
                <div class="stack sch">
                  <p class="label">{{ zone.label }}</p>
                  <table class="data tiers">
                    <thead><tr><th>Jusqu'à (€)</th><th>Fixe (€)</th><th>%</th><th></th></tr></thead>
                    <tbody>
                      @for (t of sch.tiers; track $index; let i = $index) {
                        <tr>
                          <td><input type="number" step="any" [ngModel]="t.upTo" (ngModelChange)="tier(b, zone.key, i, { upTo: $event === null || $event === '' ? null : +$event })" placeholder="∞" /></td>
                          <td><input type="number" step="any" [ngModel]="t.fixed" (ngModelChange)="tier(b, zone.key, i, { fixed: +$event })" /></td>
                          <td><input type="number" step="any" [ngModel]="t.pct" (ngModelChange)="tier(b, zone.key, i, { pct: +$event })" /></td>
                          <td><button type="button" class="btn btn-icon btn-sm" (click)="removeTier(b, zone.key, i)" [disabled]="sch.tiers.length < 2" aria-label="Supprimer le palier">✕</button></td>
                        </tr>
                      }
                    </tbody>
                  </table>
                  <button type="button" class="btn btn-sm" style="justify-self:start" (click)="addTier(b, zone.key)">Ajouter un palier</button>
                  <div class="form-grid">
                    <label class="field"><span>Minimum (€)</span><input type="number" step="any" [ngModel]="sch.min" (ngModelChange)="schedule(b, zone.key, { min: +$event })" /></label>
                    @if (zone.key === 'foreign') {
                      <label class="field"><span>Change (%)</span><input type="number" step="any" [ngModel]="sch.fxPct" (ngModelChange)="schedule(b, zone.key, { fxPct: +$event })" /></label>
                    }
                    <label class="field"><span>Autres (%)</span><input type="number" step="any" [ngModel]="sch.otherPct" (ngModelChange)="schedule(b, zone.key, { otherPct: +$event })" /></label>
                  </div>
                  <p class="faint small mono">Exemples : @for (a of samples; track a) { {{ a | money: 'EUR' : false : 0 }} → {{ sample(sch, a) | money }}@if (!$last) { · } }</p>
                </div>
              }
            </div>
          </article>
        }
      </section>

      <section class="card stack">
        <h2 class="card-title">Sauvegarde</h2>
        <p class="muted">Les données sont enregistrées dans <code>data/store.json</code> du projet (hors Git), avec une copie quotidienne dans <code>data/backups/</code>
          (30 jours conservés). Exportez régulièrement une sauvegarde complète.</p>
        <div class="row">
          <button type="button" class="btn" (click)="exportAll()">Exporter tout (JSON)</button>
          <label class="btn">Restaurer une sauvegarde<input class="file" type="file" accept=".json,application/json" (change)="restore($any($event.target))" /></label>
          @if (msg()) { <span class="small" [class.neg]="msgBad()">{{ msg() }}</span> }
        </div>
      </section>
    </div>
  `,
  styles: `
    .small { font-size: 12.5px; }
    .year { width: 90px; }
    .inline { min-width: 260px; }
    .broker { border: 1px solid var(--rule); padding: 12px 14px; display: grid; gap: 12px; }
    .broker.current { border-color: var(--volt); box-shadow: 0 0 0 1px var(--volt) inset; }
    .name { font-weight: 600; }
    .schedules { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr)); gap: 20px; }
    .tiers td { padding: 3px 6px 3px 0; border: 0; }
    .tiers input { padding: 4px 6px; }
    .file { display: none; }
    code { font: 13px var(--f-mono); background: var(--hull-2); padding: 1px 5px; }
  `,
})
export class SettingsPage {
  protected readonly store = inject(StoreService);
  protected readonly s = this.store.settings;
  protected readonly Math = Math;
  protected readonly zones = [{ key: 'euro', label: 'Marchés en euros' }, { key: 'foreign', label: 'Marchés étrangers (hors euro)' }] as const;
  protected readonly samples = [500, 1500, 5000, 20000];
  protected readonly msg = signal<string | null>(null);
  protected readonly msgBad = signal(false);
  protected readonly sample = (sch: FeeSchedule, amount: number) => commission(sch, amount) + (amount * sch.otherPct) / 100;
  protected readonly brokers = computed(() => this.s().brokers);

  protected set(patch: Partial<Settings>): void {
    this.store.patchSettings(patch);
  }

  protected setNotify(on: boolean): void {
    this.set({ notify: on });
    if (on && 'Notification' in window && Notification.permission === 'default') void Notification.requestPermission();
  }

  private brokersWith(id: string, fn: (b: BrokerProfile) => BrokerProfile): BrokerProfile[] {
    return this.s().brokers.map(b => (b.id === id ? fn(structuredClone(b)) : b));
  }

  protected patchBroker(id: string, patch: Partial<BrokerProfile>): void {
    this.set({ brokers: this.brokersWith(id, b => ({ ...b, ...patch })) });
  }

  protected schedule(b: BrokerProfile, zone: 'euro' | 'foreign', patch: Partial<FeeSchedule>): void {
    this.set({ brokers: this.brokersWith(b.id, x => ({ ...x, [zone]: { ...x[zone], ...patch } })) });
  }

  protected tier(b: BrokerProfile, zone: 'euro' | 'foreign', i: number, patch: Partial<FeeSchedule['tiers'][number]>): void {
    const tiers = b[zone].tiers.map((t, j) => (j === i ? { ...t, ...patch } : t));
    this.schedule(b, zone, { tiers });
  }

  protected addTier(b: BrokerProfile, zone: 'euro' | 'foreign'): void {
    this.schedule(b, zone, { tiers: [...b[zone].tiers, { upTo: null, fixed: 0, pct: 0 }] });
  }

  protected removeTier(b: BrokerProfile, zone: 'euro' | 'foreign', i: number): void {
    this.schedule(b, zone, { tiers: b[zone].tiers.filter((_, j) => j !== i) });
  }

  protected addBroker(): void {
    const empty: FeeSchedule = { tiers: [{ upTo: null, fixed: 0, pct: 0 }], min: 0, fxPct: 0, otherPct: 0 };
    const b: BrokerProfile = { id: uid(), name: 'Mon courtier', euro: structuredClone(empty), foreign: structuredClone(empty) };
    this.set({ brokers: [...this.s().brokers, b], brokerId: b.id });
  }

  protected duplicate(b: BrokerProfile): void {
    this.set({ brokers: [...this.s().brokers, { ...structuredClone(b), id: uid(), name: b.name + ' (copie)' }] });
  }

  protected removeBroker(id: string): void {
    const brokers = this.s().brokers.filter(b => b.id !== id);
    this.set({ brokers, brokerId: this.s().brokerId === id ? brokers[0].id : this.s().brokerId });
  }

  protected addLoss(): void {
    this.set({ priorLosses: [...this.s().priorLosses, { year: new Date().getFullYear() - 1, amount: 0 }] });
  }

  protected setLoss(i: number, v: { year: number; amount: number }): void {
    this.set({ priorLosses: this.s().priorLosses.map((l, j) => (j === i ? v : l)) });
  }

  protected removeLoss(i: number): void {
    this.set({ priorLosses: this.s().priorLosses.filter((_, j) => j !== i) });
  }

  protected exportAll(): void {
    download(`finance-analysis-${localIso().slice(0, 10)}.json`, JSON.stringify(this.store.store(), null, 2), 'application/json');
  }

  protected async restore(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text()) as Store;
      if (!Array.isArray(data.transactions) || !data.settings) throw new Error('fichier non reconnu');
      if (!confirm(`Remplacer toutes les données actuelles par cette sauvegarde (${data.transactions.length} transactions) ?`)) return;
      this.store.restore(data);
      this.msgBad.set(false);
      this.msg.set('Sauvegarde restaurée.');
    } catch (err) {
      this.msgBad.set(true);
      this.msg.set(`Restauration impossible : ${(err as Error).message}`);
    }
  }
}
