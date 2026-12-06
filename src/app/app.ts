import { LANG, LOCALE, Lang, setLang } from './i18n/i18n';
import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { StoreService } from './services/store';
import { MarketService } from './services/market';
import { PortfolioService } from './services/portfolio';
import { TxEditor, TxEditorService } from './shared/tx-editor';
import { FORMAT_PIPES } from './shared/format';
import { ORDER_LABELS, exitOrders } from './core/orders';
import { trackPage, trackStart } from './services/analytics';

@Component({
  selector: 'fa-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TxEditor, ...FORMAT_PIPES],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly store = inject(StoreService);
  protected readonly market = inject(MarketService);
  protected readonly portfolio = inject(PortfolioService);
  protected readonly editor = inject(TxEditorService);
  protected readonly menuOpen = signal(false);
  protected readonly labels = ORDER_LABELS;

  protected readonly links = [
    { path: '/trading', label: 'Trading', exact: false },
    { path: '/hall-of-targets-v2', label: 'Hall of Targets', exact: false },
    { path: '/actualite', label: 'Actualité', exact: false },
    { path: '/congres', label: 'Congrès US', exact: false },
    { path: '/parametres', label: 'Paramètres', exact: false },
  ];
  protected readonly toolsOpen = signal(false);
  /** Langue de l'interface (le changement recharge la page). */
  protected readonly lang = LANG;
  protected readonly langs: { id: Lang; label: string }[] = [{ id: 'fr', label: 'Français' }, { id: 'en', label: 'English' }];
  protected setLang(l: Lang): void {
    setLang(l);
  }
  protected readonly tools = [
    { path: '/outils/interets-composes', label: 'Calculateur d’intérêts composés', hint: 'Épargne, frais, fiscalité, inflation' },
    { path: '/outils/simulateur-dca', label: 'Simulateur DCA', hint: 'Investissement programmé sur historique réel' },
    { path: '/pea', label: 'Suivi PEA', hint: 'Valeur, rendement, fiscalité et journal de votre PEA' },
    { path: '/outils/simulation', label: 'Simulation de portefeuille', hint: 'Achats et ventes simulés des meilleures convictions' },
  ];

  protected readonly updated = computed(() => {
    const t = this.market.lastUpdate();
    return t ? new Date(t).toLocaleTimeString(LOCALE) : null;
  });

  constructor() {
    trackStart();
    inject(Router).events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(e => {
      trackPage(e.urlAfterRedirects);
      this.menuOpen.set(false);
      this.toolsOpen.set(false);
    });
  }

  /** Ouvre l'éditeur prérempli pour enregistrer l'exécution d'un ordre déclenché. */
  protected execute(orderId: string): void {
    const o = this.store.orders().find(x => x.id === orderId);
    if (!o) return;
    const held = this.portfolio.position(o.symbol)?.qty ?? 0;
    const sell = o.kind === 'STOP_LOSS' || o.kind === 'TAKE_PROFIT' || o.kind === 'TRAILING_STOP';
    this.editor.open(
      {
        type: sell ? 'SELL' : 'BUY',
        symbol: o.symbol,
        qty: sell ? Math.min(o.qty, held) : o.qty,
        price: o.triggeredPrice ?? o.trigger,
        orderId: o.id,
        note: `Exécution : ${ORDER_LABELS[o.kind]} à ${o.trigger.toFixed(2)}`,
      },
      // Achat en attente exécuté : on pose le stop et l'objectif prévus.
      t => !sell && this.store.addOrders(exitOrders(t.symbol!, t.qty, o.planStop, o.planTarget, o.validity)),
    );
  }

  protected dismiss(orderId: string): void {
    const o = this.store.orders().find(x => x.id === orderId);
    // Une alerte simple est terminée ; un ordre ignoré est annulé (il n'a pas été exécuté chez le courtier).
    this.store.patchOrder(orderId, { status: o?.kind.startsWith('ALERT') ? 'EXECUTED' : 'CANCELLED' });
  }
}
