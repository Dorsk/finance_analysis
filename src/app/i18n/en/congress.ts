/** Congrès US : page dédiée, pilier « Congrès américain », filtre et repère du Hall of Targets. */
import type { Pattern } from './index';

const CHAMBER: Record<string, string> = { Chambre: 'House', Sénat: 'Senate' };
const SIDE: Record<string, string> = { Achat: 'Buy', Vente: 'Sale', Échange: 'Exchange', 'Non précisé': 'Unspecified' };

export const CONGRESS: Record<string, string> = {
  // Navigation et en-tête
  'Congrès US': 'US Congress',
  'STOCK Act · Chambre des représentants · Sénat': 'STOCK Act · House of Representatives · Senate',
  "Opérations en bourse déclarées par les élus du Congrès américain. La loi leur laisse jusqu'à":
    'Stock trades disclosed by members of the US Congress. The law gives them up to',
  '{n} jours': '{n} days',
  "pour déclarer, par tranches de montant : un signal d'intérêt, en retard sur le marché, pas une recommandation.":
    'to disclose, in amount ranges: a sign of interest, lagging the market, not a recommendation.',
  '(version précédente, source injoignable)': '(previous version, source unreachable)',
  '⟳ Recharger': '⟳ Reload',
  // Filtres
  'Filtres': 'Filters',
  'Chambre': 'House',
  'Sénat': 'Senate',
  'Parti': 'Party',
  'Tout le Congrès': 'All Congress',
  'Tous partis': 'All parties',
  'Démocrates': 'Democrats',
  'Républicains': 'Republicans',
  'Démocrate': 'Democrat',
  'Républicain': 'Republican',
  'Indépendant': 'Independent',
  'Inconnu': 'Unknown',
  // Synthèse
  'Synthèse de la période': 'Period summary',
  'Opérations': 'Trades',
  '{n} élus · {n} actions': '{n} members · {n} stocks',
  "Achats d'actions": 'Stock purchases',
  "Ventes d'actions": 'Stock sales',
  'Délai médian de déclaration': 'Median disclosure delay',
  '{n} déclaration(s) hors délai (> {n} j)': '{n} late filing(s) (> {n} d)',
  // Classements
  'Les plus achetées': 'Most bought',
  "Par nombre d'élus acheteurs, puis montant estimé.": 'By number of buying members, then estimated amount.',
  'Les plus vendues': 'Most sold',
  "Par nombre d'élus vendeurs. Les ventes ont souvent des raisons personnelles.": 'By number of selling members. Sales often have personal reasons.',
  'Élus les plus actifs': 'Most active members',
  'Cliquez sur un nom pour voir ses opérations.': 'Click a name to see their trades.',
  'Action': 'Stock',
  'Élus': 'Members',
  'Élu': 'Member',
  'Opér.': 'Trades',
  'Achats / ventes': 'Buys / sales',
  'Aucun achat sur la période.': 'No purchase in this period.',
  'Aucune vente sur la période.': 'No sale in this period.',
  'Aucune opération sur la période.': 'No trade in this period.',
  '{n} hors délai': '{n} late',
  // Journal
  'Journal des déclarations': 'Disclosure log',
  'Achats': 'Buys',
  'Ventes': 'Sales',
  'Actions cotées seulement': 'Listed stocks only',
  'Élu, symbole ou société': 'Member, symbol or company',
  'Déclarée': 'Filed',
  'Opération': 'Trade',
  'Titre': 'Security',
  'Délai': 'Delay',
  'officiel ↗': 'official ↗',
  'Échange': 'Exchange',
  'Non précisé': 'Unspecified',
  'Déclarée après le délai légal de {n} jours': 'Filed after the {n}-day legal deadline',
  'Afficher plus ({n} restantes)': 'Show more ({n} left)',
  'Aucune opération ne correspond aux filtres.': 'No trade matches the filters.',
  'Chargement des déclarations…': 'Loading disclosures…',
  "Une opération partielle (½) est une vente d'une partie de la position. Montants : tranches déclarées (milieu de tranche pour les totaux). Opérations des conjoints et enfants comprises. Les achats et ventes d'actions sur {n} jours entrent dans l'analyse des actions américaines (pilier « Congrès américain », petit poids). Données :":
    'A partial trade (½) sells part of the position. Amounts: disclosed ranges (range midpoints for totals). Spouse and child trades included. Stock purchases and sales over {n} days feed the analysis of US stocks (“US Congress” pillar, small weight). Data:',
  ", licence CC BY {n}, d'après les déclarations officielles.": ', CC BY {n} license, based on official disclosures.',
  // Pilier « Congrès américain »
  'Congrès américain': 'US Congress',
  'Congrès américain (actions américaines)': 'US Congress (US stocks)',
  'Cong.': 'Cong.',
  'Données du Congrès indisponibles.': 'Congress data unavailable.',
  'Aucun achat ni vente déclaré par un élu sur {n} jours : pilier ignoré. Source : CapitolStockWatch.com (CC BY {n}).':
    'No purchase or sale disclosed by a member over {n} days: pillar ignored. Source: CapitolStockWatch.com (CC BY {n}).',
  'Achats / ventes ({n} j)': 'Buys / sales ({n} d)',
  'Élus acheteurs / vendeurs': 'Buying / selling members',
  'Montants estimés (achats / ventes)': 'Estimated amounts (buys / sales)',
  'Dernières opérations': 'Latest trades',
  "Opérations déclarées par les élus (STOCK Act, jusqu'à {n} jours de retard), pondérées par montant et fraîcheur ; ventes comptées pour moitié, note réduite quand peu d'élus sont concernés. Source : CapitolStockWatch.com (CC BY {n}).":
    'Trades disclosed by members (STOCK Act, up to {n} days late), weighted by amount and recency; sales count for half, score reduced when few members are involved. Source: CapitolStockWatch.com (CC BY {n}).',
  // Meilleurs traders
  'Meilleurs traders': 'Top traders',
  'Classement': 'Ranking',
  // « {n} mois » : motif singulier/pluriel dans SIMULATION_PATTERNS.
  "Achats d'actions valorisés au dernier cours, comparés au S&P {n} acheté aux mêmes dates. Au moins {n} achats. Cliquez sur une ligne pour voir le détail.":
    'Stock purchases valued at the last price, compared with the S&P {n} bought on the same dates. At least {n} purchases. Click a row for details.',
  'Plus-value ($)': 'Gain ($)',
  'Performance (%)': 'Return (%)',
  'Investi (est.)': 'Invested (est.)',
  'Plus-value (est.)': 'Gain (est.)',
  'Performance': 'Return',
  'Écart': 'Difference',
  'Gagnants': 'Winners',
  'Meilleur achat': 'Best buy',
  "Cours d'achat": 'Buy price',
  'Cours actuel': 'Current price',
  'Variation': 'Change',
  'Aucun élu avec au moins {n} achats pour ces filtres.': 'No member with at least {n} purchases for these filters.',
  'Calcul des plus-values en cours…': 'Computing gains…',
  '{n} / {n} historiques de cours': '{n} / {n} price histories',
  // Hall of Targets
  'Achetées par le Congrès': 'Bought by Congress',
  'Actions achetées en solde net par des élus du Congrès américain sur {n} jours (déclarations STOCK Act)':
    'Stocks net-bought by members of the US Congress over {n} days (STOCK Act disclosures)',
  'congrès': 'congress',
  'Congrès ({n} j) : {n} achat(s) par {n} élu(s), {n} vente(s)': 'Congress ({n} d): {n} buy(s) by {n} member(s), {n} sale(s)',
};

export const CONGRESS_PATTERNS: Pattern[] = [
  [/^Calcul du (.+?) : (\d+) achats valorisés sur (\d+)\. Hypothèse : .+$/, m =>
    `Computed ${m[1]}: ${m[2]} of ${m[3]} purchases valued. Assumption: each stock bought is held until today (later sales are not matched to purchases). Amounts at the midpoint of the disclosed range; past performance is no indicator of future results.`],
  [/^Classement indisponible : (.+)$/, m => `Ranking unavailable: ${m[1]}`],
  [/^Données du (\d.+)$/, m => `Data as of ${m[1]}`],
  [/^Données du Congrès indisponibles : (.+)$/, m => `Congress data unavailable: ${m[1]}`],
  // « MA · Chambre » (état et chambre d'un élu)
  [/^([A-Z]{2}|) ?· (Chambre|Sénat)$/, m => `${m[1] ? m[1] + ' ' : ''}· ${CHAMBER[m[2]]}`],
  // Pilier : « Daniel Meuser (R-PA, Chambre) »
  [/^(.+) \(([DRI?])-([A-Z]{0,2}), (Chambre|Sénat)\)$/, m => `${m[1]} (${m[2]}-${m[3]}, ${CHAMBER[m[4]]})`],
  // Pilier : « Vente partielle · 1 k$ – 15 k$ · 27/10/26 · déclarée 24/11/26 »
  [/^(Achat|Vente|Échange|Non précisé)( partielle)? · (.+) · (\S+) · déclarée (\S+)$/,
    m => `${m[2] ? 'Partial ' + SIDE[m[1]].toLowerCase() : SIDE[m[1]]} · ${m[3]} · ${m[4]} · filed ${m[5]}`],
];
