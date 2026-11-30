import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StoreService } from '../../services/store';
import { PortfolioService } from '../../services/portfolio';
import { FORMAT_PIPES } from '../../shared/format';
import { taxYears } from '../../core/tax';

@Component({
  selector: 'fa-tax',
  imports: [RouterLink, ...FORMAT_PIPES],
  template: `
    <div class="wrap page">
      <header class="page-head">
        <div class="stack" style="gap:4px">
          <p class="eyebrow">Compte-titres ordinaire</p>
          <h1 class="page-title">Fiscalité</h1>
          <p class="lede">Estimation au prélèvement forfaitaire unique de {{ store.settings().taxRatePct | num: 1 }} % (modifiable dans les
            <a routerLink="/parametres">paramètres</a>). Plus-values au prix moyen pondéré, frais d'achat et de vente déduits ;
            moins-values imputables sur les plus-values des 10 années suivantes.</p>
        </div>
      </header>

      <section class="card">
        <div class="table-wrap">
          <table class="data">
            <thead><tr>
              <th>Année</th><th class="num">Cessions</th><th class="num">Plus-values</th><th class="num">Moins-values</th><th class="num">Net</th>
              <th class="num">Report imputé</th><th class="num">Base imposable</th><th class="num">Dividendes bruts</th><th class="num">Retenue source</th>
              <th class="num">Impôt estimé</th><th class="num">Report restant</th>
            </tr></thead>
            <tbody>
              @for (y of years(); track y.year) {
                <tr class="clickable" [class.sel]="y.year === selected()" (click)="selected.set(y.year)">
                  <td class="mono">{{ y.year }}</td>
                  <td class="num">{{ y.proceedsEur | money }} <small class="faint">({{ y.salesCount }})</small></td>
                  <td class="num pos">{{ y.gainsEur | money }}</td>
                  <td class="num neg">{{ y.lossesEur ? '−' + (y.lossesEur | money) : '—' }}</td>
                  <td class="num" [class]="y.netEur | sign">{{ y.netEur | money: 'EUR' : true }}</td>
                  <td class="num">{{ y.carryUsedEur | money }}</td>
                  <td class="num">{{ y.taxableGainsEur | money }}</td>
                  <td class="num">{{ y.dividendsEur | money }}</td>
                  <td class="num">{{ y.withholdingEur | money }}</td>
                  <td class="num"><b>{{ y.taxEur | money }}</b></td>
                  <td class="num">{{ y.carryForwardEur | money }}</td>
                </tr>
              } @empty { <tr><td colspan="11" class="empty">Aucune opération.</td></tr> }
            </tbody>
          </table>
        </div>
      </section>

      @if (current(); as y) {
        <div class="grid-2">
          <section class="card">
            <div class="card-head"><h2 class="card-title">Synthèse {{ y.year }}</h2></div>
            <dl class="lines">
              <div><dt>Montant total des cessions</dt><dd>{{ y.proceedsEur | money }}</dd></div>
              <div><dt>Plus-values nettes de l'année</dt><dd [class]="y.netEur | sign">{{ y.netEur | money: 'EUR' : true }}</dd></div>
              <div><dt>Moins-values antérieures imputées</dt><dd>{{ y.carryUsedEur | money }}</dd></div>
              <div><dt>Plus-values imposables</dt><dd>{{ y.taxableGainsEur | money }}</dd></div>
              <div><dt>Dividendes bruts / intérêts</dt><dd>{{ y.dividendsEur | money }} / {{ y.interestEur | money }}</dd></div>
              <div><dt>Frais de l'année (tous types)</dt><dd>{{ y.feesEur | money }}</dd></div>
              <div class="total"><dt>Impôt + prélèvements sociaux estimés</dt><dd>{{ y.taxEur | money }}</dd></div>
              <div><dt>Moins-values reportables fin {{ y.year }}</dt><dd>{{ y.carryForwardEur | money }}</dd></div>
            </dl>
          </section>
          <section class="card stack">
            <h2 class="card-title">À vérifier</h2>
            <ul class="muted checks">
              <li>L'IFU envoyé par votre courtier fait foi ; comparez-le à ce récapitulatif et corrigez les écarts (frais, dates, change).</li>
              <li>Plus-values reportées sur la déclaration 2074 (ou directement sur la 2042 si l'IFU suffit), case 3VG / 3VH.</li>
              <li>Retenue à la source étrangère : crédit d'impôt plafonné au taux de la convention, imputé ici dans la limite des 12,8 %.</li>
              <li>Option possible pour le barème progressif (case 2OP), globale pour tous les revenus mobiliers de l'année.</li>
              <li>Moins-values antérieures au suivi de l'outil : à saisir dans les paramètres.</li>
            </ul>
            <p class="notice">Estimation indicative, pas un conseil fiscal.</p>
          </section>
        </div>
      }
    </div>
  `,
  styles: `
    tr.sel td { background: var(--hull-2); }
    small { font-size: 11px; }
    .lines { margin: 0; display: grid; gap: 4px; }
    .lines div { display: flex; justify-content: space-between; gap: 16px; padding: 3px 0; border-bottom: 1px solid var(--rule); }
    .lines dt { color: var(--ink-dim); }
    .lines dd { margin: 0; font-family: var(--f-mono); }
    .lines .total { font-weight: 600; border-bottom: 1px solid var(--rule-strong); }
    .checks { margin: 0; padding-left: 18px; display: grid; gap: 6px; font-size: 14px; }
  `,
})
export class TaxPage {
  protected readonly store = inject(StoreService);
  private readonly portfolio = inject(PortfolioService);
  protected readonly years = computed(() =>
    taxYears(this.portfolio.ledger(), this.store.ctoTransactions(), this.store.settings().taxRatePct, this.store.settings().priorLosses).reverse(),
  );
  protected readonly selected = signal(new Date().getFullYear());
  protected readonly current = computed(() => this.years().find(y => y.year === this.selected()) ?? this.years()[0]);
}
