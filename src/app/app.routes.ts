import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'trading' },
  { path: 'trading', loadComponent: () => import('./pages/trading/trading').then(m => m.TradingPage), title: 'Trading' },
  { path: 'trading/:symbol', loadComponent: () => import('./pages/trading/trading').then(m => m.TradingPage), title: 'Trading' },
  { path: 'hall-of-targets-v2', loadComponent: () => import('./pages/targets-v2/targets-v2').then(m => m.TargetsV2Page), title: 'Hall of Targets v2' },
  { path: 'pea', loadComponent: () => import('./pages/pea/pea').then(m => m.PeaPage), title: 'Suivi PEA' },
  // Ancienne adresse (v1 supprimée).
  { path: 'hall-of-targets', redirectTo: 'hall-of-targets-v2' },
  { path: 'outils/interets-composes', loadComponent: () => import('./pages/tools/compound').then(m => m.CompoundPage), title: 'Calculateur d’intérêts composés' },
  { path: 'outils/simulateur-dca', loadComponent: () => import('./pages/tools/dca').then(m => m.DcaPage), title: 'Simulateur DCA' },
  { path: 'historique', loadComponent: () => import('./pages/history/history').then(m => m.HistoryPage), title: 'Historique' },
  { path: 'fiscalite', loadComponent: () => import('./pages/tax/tax').then(m => m.TaxPage), title: 'Fiscalité' },
  { path: 'actualite', loadComponent: () => import('./pages/news/news').then(m => m.NewsPage), title: 'Actualité' },
  { path: 'parametres', loadComponent: () => import('./pages/settings/settings').then(m => m.SettingsPage), title: 'Paramètres' },
  { path: '**', redirectTo: '' },
];
