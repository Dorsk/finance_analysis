import type { Pattern } from './index';

/** Hall of Targets (pages/targets-v2). */
export const TARGETS: Record<string, string> = {
  "Présélection automatique, pas un conseil d'investissement.": 'Automated screening, not investment advice.',
  // En-tête
  'Présélection rapide de {n} actions, puis': 'Quick screening of {n} stocks, then',
  'Présélection rapide de … actions, puis': 'Quick screening of … stocks, then',
  'analyse complète': 'full analysis',
  'des meilleures : technique, tendance, fondamentaux, consensus, révisions, initiés, actualité de la société et contexte mondial.':
    'of the best: technical, trend, fundamentals, consensus, revisions, insiders, company news and global context.',
  'Exporter CSV': 'Export CSV',
  'Vide les caches, recharge les cours et le climat de marché, puis relance toutes les analyses complètes':
    'Clears the caches, reloads prices and the market climate, then reruns all full analyses',
  'Chargement…': 'Loading…',
  '⟳ Tout rafraîchir': '⟳ Refresh all',
  'Caches…': 'Caches…',
  'Cours…': 'Prices…',
  'Climat…': 'Climate…',
  'le serveur local date d’avant cette page : arrêtez « npm run dev » (Ctrl+C) et relancez-le.':
    'the local server predates this page: stop “npm run dev” (Ctrl+C) and restart it.',

  // Climat de marché
  'Climat de marché': 'Market climate',
  'Note {n}': 'Score {n}',
  'non noté': 'not scored',
  'Marché (moyenne des familles)': 'Market (average of families)',
  'Actualité mondiale': 'World news',
  'Note = {n} % marché + {n} % actualité': 'Score = {n}% market + {n}% news',
  '· {n} titres analysés · {n} sources': '· {n} headlines analyzed · {n} sources',
  'Filtrer les titres': 'Filter headlines',
  'Tous {n}': 'All {n}',
  'Positifs {n}': 'Positive {n}',
  'Négatifs {n}': 'Negative {n}',
  Positif: 'Positive',
  Négatif: 'Negative',
  Neutre: 'Neutral',
  'il y a < {n} h': '< {n}h ago',
  'il y a {n} h': '{n}h ago',
  'il y a {n} j': '{n}d ago',
  'Les titres neutres ({n}) comptent dans la note mais ne sont pas listés.':
    'Neutral headlines ({n}) count toward the score but are not listed.',
  'Aucun titre pour ce filtre.': 'No headlines for this filter.',
  'Meilleurs potentiels': 'Top potential',
  'Note complète ≥ {n} et confiance au moins moyenne, sans actualité ni révisions négatives.':
    'Full score ≥ {n} and at least medium confidence, with no negative news or revisions.',
  'Aucun parmi les valeurs analysées.': 'None among the analyzed stocks.',
  'Aucune parmi les valeurs analysées.': 'None among the analyzed stocks.',
  'En attente des analyses complètes…': 'Waiting for full analyses…',

  // Filtres
  'Toutes zones': 'All zones',
  'Amérique du Nord': 'North America',
  Région: 'Region',
  Secteur: 'Sector',
  Tous: 'All',
  Toutes: 'All',
  Tout: 'All',
  Capitalisation: 'Market cap',
  '> {n} Md€': '> €{n}B',
  'Cours (€)': 'Price (€)',
  'Cours minimum en euros': 'Minimum price in euros',
  'Cours maximum en euros': 'Maximum price in euros',
  Recherche: 'Search',
  'Nom ou symbole': 'Name or symbol',
  'Signal (note finale)': 'Signal (final score)',
  'Achat et achat fort': 'Buy and strong buy',
  'Achat fort': 'Strong buy',
  Achat: 'Buy',
  Vente: 'Sell',
  'Vente forte': 'Strong sell',
  'Vente et vente forte': 'Sell and strong sell',
  Confiance: 'Confidence',
  'Moyenne ou élevée': 'Medium or high',
  Élevée: 'High',
  'Analysées en profondeur': 'Deep-analyzed only',
  'Exclure résultats < {n} j': 'Exclude earnings < {n} d',
  'Décale la note rapide selon le climat de marché de la zone ({n} %)':
    'Shifts the quick score by the zone’s market climate ({n}%)',
  'Contexte de marché': 'Market context',
  'Profil de la note rapide': 'Quick score profile',
  "Horizon de l'analyse complète": 'Full analysis horizon',
  'Répartition des verdicts du périmètre': 'Verdict breakdown for the current scope',
  'valeur(s)': 'stock(s)',

  // Analyse complète (barre)
  'Analyse complète': 'Full analysis',
  '{n} valeur(s) analysée(s) cette session · même méthode que le panneau Trading':
    '{n} stock(s) analyzed this session · same method as the Trading panel',
  'Suivantes du classement': 'Next in ranking',
  'Analyser {n} de plus': 'Analyze {n} more',
  Arrêter: 'Stop',
  '· environ {n} s restantes': '· about {n} s remaining',
  '· terminé': '· done',
  "Première construction de l'univers (composition des indices, ~{n} cotations) : quelques secondes…":
    'First build of the universe (index constituents, ~{n} listings): a few seconds…',

  // Convictions
  'Meilleures convictions': 'Top convictions',
  'Tech.': 'Tech.',
  'Tend.': 'Trend',
  'Fond.': 'Fund.',
  'Cons.': 'Cons.',
  'Dyn.': 'Mom.',
  'Actu.': 'News',
  'Résultats aujourd’hui': 'Earnings today',
  'Résultats dans {n} j': 'Earnings in {n} d',

  // À surveiller
  'Signaux à surveiller et carte des secteurs': 'Signals to watch and sector map',
  'Pièges potentiels': 'Potential traps',
  "Note rapide ≥ {n}, contredite par l'actualité, les révisions ou l'analyse complète.":
    'Quick score ≥ {n}, contradicted by news, revisions or the full analysis.',
  'Révisions en hausse': 'Rising revisions',
  'Analystes qui relèvent prévisions et objectifs.': 'Analysts raising forecasts and targets.',
  '· note {n}': '· score {n}',
  'Note du pilier Dynamique ({n} … {n})': 'Momentum pillar score ({n} … {n})',
  'Résultats imminents': 'Upcoming earnings',
  'Publication dans moins de {n} jours : volatilité. Toutes les valeurs affichées.':
    'Report due in less than {n} days: volatility. All displayed stocks.',
  'Note finale sur {n}': 'Final score out of {n}',
  'Ventes confirmées': 'Confirmed sells',
  'Analyse complète à la vente, confiance au moins moyenne.': 'Full analysis says sell, at least medium confidence.',
  'Carte des secteurs': 'Sector map',
  'Note finale moyenne sur {n} · clic : filtrer': 'Average final score out of {n} · click: filter',

  // Classement
  Classement: 'Ranking',
  "▸ détail de l'analyse · clic sur le symbole : poste de trading (nouvel onglet) · ☆ favoris":
    '▸ analysis details · click the symbol: trading desk (new tab) · ☆ favorites',
  Valeur: 'Stock',
  Cours: 'Price',
  Jour: 'Day',
  "Meilleurs potentiels d'abord, puis les autres valeurs analysées en profondeur (note complète), puis les autres (note rapide)":
    'Top potential first, then the other deep-analyzed stocks (full score), then the rest (quick score)',
  'Note finale': 'Final score',
  Rapide: 'Quick',
  '{n} sem.': '{n} wk',
  '{n} an': '{n} yr',
  Résultats: 'Earnings',
  'Capi.': 'Mkt cap',
  'Ouvrir dans un nouvel onglet': 'Open in a new tab',
  'Meilleur potentiel': 'Top potential',
  potentiel: 'potential',
  'Analyse en cours': 'Analysis running',
  'En attente': 'Queued',
  "Lancer l'analyse complète": 'Run the full analysis',
  analyser: 'analyze',
  'Note rapide {n} / {n}': 'Quick score {n} / {n}',
  'trop peu de facteurs connus': 'too few known factors',
  'facteurs divergents': 'diverging factors',
  'Note rapide (présélection)': 'Quick score (screening)',
  'Ouvrir dans Trading ↗': 'Open in Trading ↗',
  Réanalyser: 'Re-analyze',
  '{n} pilier(s) sur {n} dans ce sens · confiance': '{n} of {n} pillar(s) pointing this way · confidence',
  '· données {n} %': '· data {n}%',
  'n.d.': 'n/a',
  'Signaux clés': 'Key signals',
  'Actualité marquante': 'Notable news',
  "Pas de titre porteur d'opinion.": 'No opinion-bearing headlines.',
  'Afficher {n} de plus ({n} restantes)': 'Show {n} more ({n} remaining)',
  'Aucune valeur ne correspond aux filtres.': 'No stocks match the filters.',

  // Méthode et limites
  'Méthode et limites': 'Method and limitations',
  'Note rapide': 'Quick score',
  '(toutes les valeurs) : facteurs tendance, analystes, valorisation et croissance selon le profil choisi, décalés de {n} % par le climat de marché de la zone si « Contexte de marché » est coché. Un « fort » exige au moins {n} facteurs connus dont {n} % vont dans le même sens.':
    '(all stocks): trend, analyst, valuation and growth factors according to the chosen profile, shifted by {n}% by the zone’s market climate when “Market context” is checked. A “strong” rating requires at least {n} known factors, {n}% of which point the same way.',
  ': exactement la même que le panneau Analyse du poste de trading (technique journalière, tendance et force relative, fondamentaux, consensus, dynamique des révisions et des initiés, actualité de la société, contexte mondial), avec ses garde-fous et son indice de confiance. Elle remplace la note rapide dans la « note finale ».':
    ': exactly the same as the Analysis panel of the trading desk (daily technicals, trend and relative strength, fundamentals, consensus, revision and insider momentum, company news, global context), with its safeguards and confidence index. It replaces the quick score in the “final score”.',
  'Les {n} meilleures notes rapides du périmètre affiché (par défaut le Nasdaq {n}) sont analysées automatiquement à la première visite, ainsi que les {n} plus mauvaises (pour les ventes) ; le bouton « Analyser le top » traite les premières lignes du classement affiché ({n} en parallèle, environ {n} s par valeur). Résultats gardés pendant la session.':
    'The top {n} quick scores in the displayed scope (the Nasdaq {n} by default) are analyzed automatically on the first visit, along with the bottom {n} (to spot sells); the “Analyze top” button processes the first rows of the displayed ranking ({n} in parallel, about {n} s per stock). Results are kept for the session.',
  ": note rapide ≥ {n}/{n}, mais actualité ou révisions négatives (≤ {n}), ou note complète inférieure d'au moins {n} points.":
    ': quick score ≥ {n}/{n}, but negative news or revisions (≤ {n}), or a full score at least {n} points lower.',
  "Détail de l'algorithme :": 'Algorithm details:',
  '. Présélection, pas un conseil d’investissement.': '. Screening only, not investment advice.',
  ". Présélection, pas un conseil d'investissement.": '. Screening only, not investment advice.',
};

const VERDICT = '(Achat fort|Achat|Neutre|Vente forte|Vente)';
const PILLAR =
  '(Technique \\(journalier\\)|Tendance de fond|Fondamentaux|Consensus analystes|Dynamique \\(révisions, initiés\\)|Actualité de la société)';
const CONF_LOWER: Record<string, string> = { élevée: 'high', moyenne: 'medium', faible: 'low' };

/** Liste de motifs de pondération réduite (« communiqué, citée au passage » contient une virgule). */
function flags(s: string, tr: (s: string) => string): string {
  const whole = tr(s);
  return whole !== s ? whole : s.split(', ').map(tr).join(', ');
}

export const TARGETS_PATTERNS: Pattern[] = [
  // En-tête et erreurs
  [/^Cours de (.+) · composition du (.+)$/, m => `Prices as of ${m[1]} · constituents as of ${m[2]}`],
  [/^Données indisponibles : (.+)$/, (m, tr) => `Data unavailable: ${tr(m[1])}`],
  [/^Analyse impossible : (.+)$/, (m, tr) => `Analysis failed: ${tr(m[1])}`],
  // Climat de marché : « Amérique du Nord · S&P 500 »
  [/^(Amérique du Nord|Europe) · (.+)$/, (m, tr) => `${tr(m[1])} · ${m[2]}`],
  // Actualité : « Reuters · il y a 3 h », puis « · poids réduit : … »
  [/^(.*) · (il y a .+)$/, (m, tr) => `${m[1]} · ${tr(m[2])}`],
  [/^· poids réduit : (.+)$/, (m, tr) => `· reduced weight: ${flags(m[1], tr)}`],
  // Infobulles des listes à surveiller
  [/^(.+) : note rapide (\S+) → note complète (\S+) · confiance (.+)$/,
    (m, tr) => `${m[1]}: quick score ${m[2]} → full score ${m[3]} · confidence ${tr(m[4]).toLowerCase()}`],
  [/^(.+) : note rapide (\S+) → note complète (\S+)$/, m => `${m[1]}: quick score ${m[2]} → full score ${m[3]}`],
  [/^confiance (\S+) · (.+) aujourd’hui$/, m => `confidence ${CONF_LOWER[m[1]] ?? m[1]} · ${m[2]} today`],
  [/^(\S+) · aujourd’hui$/, m => `${m[1]} · today`],
  [/^(\S+) · J-(\d+)$/, m => `${m[1]} · D-${m[2]}`],
  [/^analyse complète · horizon (.+)$/, (m, tr) => `full analysis · ${tr(m[1])} horizon`],
  // Répartition des verdicts, infobulles des notes
  [new RegExp(`^${VERDICT} : (\\d+)$`), (m, tr) => `${tr(m[1])}: ${m[2]}`],
  [new RegExp(`^${VERDICT} · (\\S+) / 100 \\((analyse complète|note rapide)\\)$`),
    (m, tr) => `${tr(m[1])} · ${m[2]} / 100 (${m[3] === 'note rapide' ? 'quick score' : 'full analysis'})`],
  [/^Note rapide (\S+) \/ 100 · (.+)$/, (m, tr) => `Quick score ${m[1]} / 100 · ${tr(m[2])}`],
  [new RegExp(`^${PILLAR} : (.+)$`), (m, tr) => `${tr(m[1])}: ${tr(m[2])}`],
  // Carte des secteurs
  [/^(.+) · (.+) : (\d+) valeurs$/, (m, tr) => `${tr(m[1])} · ${tr(m[2])}: ${m[3]} stocks`],
  [/^(.+) : (\d+) valeurs$/, (m, tr) => `${tr(m[1])}: ${m[2]} stocks`],
  // Classement
  [/^(.+?) ([▲▼])$/, (m, tr) => `${tr(m[1])} ${m[2]}`],
  [/^Retirer des favoris (.+)$/, m => `Remove from favorites ${m[1]}`],
  [/^Ajouter aux favoris (.+)$/, m => `Add to favorites ${m[1]}`],
  [/^Plus bas (.+) · plus haut (.+)$/, m => `52-week low ${m[1]} · high ${m[2]}`],
  [/^(\S+) \/ 100 · (.+?) · (\d+) facteur\(s\) sur (\d+) dans ce sens$/,
    (m, tr) => `${m[1]} / 100 · ${tr(m[2])} · ${m[3]} of ${m[4]} factor(s) pointing this way`],
  [/^« fort » retiré : (.+)$/, (m, tr) => `“strong” removed: ${tr(m[1])}`],
  [new RegExp(`^Analyse complète · ${VERDICT} · (\\S+) / 100$`), (m, tr) => `Full analysis · ${tr(m[1])} · ${m[2]} / 100`],
];
