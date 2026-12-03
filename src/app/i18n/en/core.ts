import type { Pattern } from './index';

/**
 * Textes produits par le cœur de l'application (src/app/core, src/app/services) et par le serveur (server/*.mjs).
 * Clés : texte français normalisé, chaque nombre remplacé par {n} (voir ../i18n.ts).
 */
export const CORE: Record<string, string> = {
  // ---- analysis.ts : verdicts, horizons, confiance, risque ---------------------------------------
  'Achat fort': 'Strong buy',
  'Achat': 'Buy',
  'Neutre': 'Neutral',
  'Vente': 'Sell',
  'Vente forte': 'Strong sell',
  'Conserver': 'Hold',
  'Intraday': 'Intraday',
  'Swing': 'Swing',
  'Long terme': 'Long term',
  'long terme': 'long term',
  'Élevée': 'High',
  'Moyenne': 'Medium',
  'Faible': 'Low',
  'élevée': 'high',
  'moyenne': 'medium',
  'faible': 'low',
  'Modéré': 'Moderate',
  'Élevé': 'High',

  // ---- analysis.ts : piliers ----------------------------------------------------------------------
  'Technique': 'Technical',
  'Technique (journalier)': 'Technical (daily)',
  'Tendance de fond': 'Trend',
  'Fondamentaux': 'Fundamentals',
  'Consensus analystes': 'Analyst consensus',
  'Dynamique (révisions, initiés)': 'Momentum (revisions, insiders)',
  'Actualité de la société': 'Company news',
  'Contexte mondial': 'Market context',
  'Qualité du fonds': 'Fund quality',

  // ---- analysis.ts : notes des piliers ------------------------------------------------------------
  'Historique trop court.': 'History too short.',
  'Moins de {n} mois d’historique.': 'Less than {n} months of history.',
  'Données fondamentales indisponibles.': 'Fundamental data unavailable.',
  'Trop peu de ratios disponibles.': 'Too few ratios available.',
  'Seulement {n} analyste(s).': 'Only {n} analyst(s).',
  'Pas de couverture par les analystes.': 'No analyst coverage.',
  'Données indisponibles.': 'Data unavailable.',
  'Peu de données de suivi pour cette valeur (fréquent hors États-Unis).': 'Little tracking data for this stock (common outside the US).',
  'Actualité indisponible.': 'News unavailable.',
  'Trop peu de titres porteurs d’une opinion pour conclure.': 'Too few opinionated headlines to conclude.',
  'Titres de presse notés par mots-clés (français et anglais), pondérés par fraîcheur et crédibilité : communiqués, accroches et titres hors sujet comptent pour moitié.':
    'Press headlines scored by keywords (French and English), weighted by freshness and credibility: press releases, clickbait and off-topic headlines count for half.',
  'Contexte de marché indisponible.': 'Market context unavailable.',
  'Caractéristiques du fonds indisponibles.': 'Fund characteristics unavailable.',

  // ---- analysis.ts : familles de signaux et sous-notes --------------------------------------------
  'Moyennes mobiles': 'Moving averages',
  'Moyennes mobiles ·': 'Moving averages ·',
  'Oscillateurs': 'Oscillators',
  'Oscillateurs ·': 'Oscillators ·',
  'Valorisation': 'Valuation',
  'Croissance': 'Growth',
  'Rentabilité': 'Profitability',
  'Santé financière': 'Financial health',
  'Estimations': 'Estimates',
  'Analystes': 'Analysts',
  'Résultats': 'Earnings',
  'Initiés et vendeurs à découvert': 'Insiders and short sellers',
  'Synthèse': 'Summary',
  'Garde-fous': 'Safeguards',
  'Titres les plus marquants': 'Top headlines',
  'Peur': 'Fear',
  'Tendance de l’indice': 'Index trend',
  'Participation': 'Breadth',
  'Actualité mondiale': 'World news',
  'Titres mondiaux marquants': 'Top world headlines',
  'Marché (moyenne des familles)': 'Market (average of families)',

  // ---- analysis.ts : signaux techniques ------------------------------------------------------------
  'MME {n}': 'EMA {n}',
  'MMS {n}': 'SMA {n}',
  'au-dessus du nuage': 'above the cloud',
  'sous le nuage': 'below the cloud',
  'dans le nuage': 'in the cloud',
  'MM pondérée volume {n}': 'Volume-weighted MA {n}',
  'Stochastique %K': 'Stochastic %K',

  // ---- analysis.ts : tendance de fond -------------------------------------------------------------
  'Cours / MM {n} j': 'Price / {n}-day MA',
  'MM {n} / MM {n}': '{n}-day MA / {n}-day MA',
  'croisement haussier': 'bullish crossover',
  'croisement baissier': 'bearish crossover',
  'Perf. {n} mois': '{n}-month perf.',
  'Position {n} semaines': '{n}-week range position',
  'Force de tendance (ADX)': 'Trend strength (ADX)',
  '{n} forte': '{n} strong',
  '{n} modérée': '{n} moderate',
  '{n} faible': '{n} weak',
  'indice': 'index',

  // ---- analysis.ts : fondamentaux ------------------------------------------------------------------
  'PER prévisionnel': 'Forward P/E',
  'PER': 'P/E',
  'pertes': 'losses',
  'Cours / actif net': 'Price / book',
  'Croissance du CA': 'Revenue growth',
  'Croissance du BPA': 'EPS growth',
  'Marge nette': 'Net margin',
  'Rentabilité des capitaux (ROE)': 'Return on equity (ROE)',
  'Dette / capitaux propres': 'Debt / equity',
  'Flux de trésorerie disponible': 'Free cash flow',
  'positif': 'positive',
  'négatif': 'negative',
  'Liquidité générale': 'Current ratio',

  // ---- analysis.ts : consensus et dynamique --------------------------------------------------------
  'Recommandation moyenne ({n} analystes)': 'Average rating ({n} analysts)',
  'Potentiel vers l’objectif moyen': 'Upside to mean target',
  'Révisions du BPA sur {n} j': 'EPS revisions over {n} days',
  'BPA attendu vs il y a {n} j': 'Expected EPS vs {n} days ago',
  'Relèvements / abaissements ({n} j)': 'Upgrades / downgrades ({n} days)',
  'Objectifs relevés / abaissés ({n} j)': 'Price targets raised / lowered ({n} days)',
  'Recommandation vs il y a {n} mois': 'Rating vs {n} months ago',
  'Surprises de BPA ({n} trimestres)': 'EPS surprises ({n} quarters)',
  '{n}/{n} battus · moy. {n} %': '{n}/{n} beaten · avg. {n}%',
  'Dirigeants : achats / ventes ({n} mois)': 'Insiders: buys / sells ({n} months)',
  'Vendu à découvert (% du flottant)': 'Short interest (% of float)',

  // ---- analysis.ts : actualité de la société -------------------------------------------------------
  'Titres analysés ({n} j)': 'Headlines analyzed ({n} days)',
  '{n} · {n} positifs · {n} négatifs': '{n} · {n} positive · {n} negative',
  '{n} positifs': '{n} positive',
  '{n} négatifs': '{n} negative',
  'Titres des dernières {n} h': 'Headlines in the last {n} h',
  'Sources': 'Sources',
  'Communiqués des sociétés (poids ½)': 'Company press releases (weight ½)',
  'Titres d’opinion ou d’accroche (poids ½)': 'Opinion or clickbait headlines (weight ½)',
  'Titres ne citant pas la société (poids ½)': 'Headlines not naming the company (weight ½)',
  'Solidité des preuves': 'Strength of evidence',
  'note brute {n} × {n} %': 'raw score {n} × {n}%',
  'il y a < {n} h': '< {n} h ago',
  'il y a {n} h': '{n} h ago',
  'il y a {n} j': '{n} d ago',

  // ---- analysis.ts : contexte de marché ------------------------------------------------------------
  'VIX (peur, marché US)': 'VIX (fear, US market)',
  'VIX vs sa moyenne {n} j': 'VIX vs its {n}-day average',
  'Actions au-dessus de leur MM {n} j ({n})': 'Stocks above their {n}-day MA ({n})',
  'Actions au-dessus de leur MM {n} j': 'Stocks above their {n}-day MA',
  'Climat de l’actualité économique': 'Economic news sentiment',
  '{n} titres · {n} positifs · {n} négatifs': '{n} headlines · {n} positive · {n} negative',

  // ---- analysis.ts : qualité d'un ETF --------------------------------------------------------------
  'Frais courants (TER)': 'Ongoing charges (TER)',
  'Encours': 'Assets under management',
  'Volume échangé / jour': 'Daily traded value',
  'Rendement annualisé {n} ans': 'Annualized {n}-year return',

  // ---- analysis.ts : garde-fous (motifs du « Ramené à … ») ------------------------------------------
  'moins de la moitié des piliers vont dans ce sens': 'fewer than half of the pillars point this way',
  '{n} piliers indiquent nettement l’inverse': '{n} pillars clearly point the other way',
  'trop de données manquantes': 'too much missing data',

  // ---- sentiment.ts : raisons d'un poids réduit ----------------------------------------------------
  'communiqué': 'press release',
  'communiqué, citée au passage': 'press release, passing mention',
  'ne cite pas la société': 'does not name the company',
  'opinion / accroche': 'opinion / clickbait',

  // ---- targets.ts : facteurs, profils, points forts / faibles --------------------------------------
  'Tendance': 'Trend',
  'Équilibré': 'Balanced',
  'Momentum': 'Momentum',
  'Value': 'Value',
  'Au-dessus de la MM {n} j': 'Above the {n}-day MA',
  'Sous la MM {n} j': 'Below the {n}-day MA',
  '{n} % sur {n} an': '{n}% over {n} year',
  'Analystes : {n} / {n}': 'Analysts: {n} / {n}',
  'Analystes réservés ({n} / {n})': 'Analysts cautious ({n} / {n})',
  'PER prév. {n}': 'Fwd P/E {n}',
  'PER {n}': 'P/E {n}',
  'PER élevé ({n})': 'High P/E ({n})',
  'Pertes attendues': 'Expected losses',
  'BPA attendu {n} %': 'Expected EPS {n}%',
  'Retour aux bénéfices attendu': 'Expected return to profit',

  // ---- targets.ts / universe.mjs : zones, régions, pays ---------------------------------------------
  'Amérique du Nord': 'North America',
  'Europe': 'Europe',
  'États-Unis': 'United States',
  'France': 'France',
  'Allemagne': 'Germany',
  'Royaume-Uni et Irlande': 'UK and Ireland',
  'Suisse': 'Switzerland',
  'Benelux': 'Benelux',
  'Pays nordiques': 'Nordics',
  'Europe du Sud': 'Southern Europe',
  'Europe centrale et de l’Est': 'Central and Eastern Europe',
  'Royaume-Uni': 'United Kingdom',
  'Irlande': 'Ireland',
  'Pays-Bas': 'Netherlands',
  'Belgique': 'Belgium',
  'Luxembourg': 'Luxembourg',
  'Suède': 'Sweden',
  'Danemark': 'Denmark',
  'Finlande': 'Finland',
  'Norvège': 'Norway',
  'Italie': 'Italy',
  'Espagne': 'Spain',
  'Portugal': 'Portugal',
  'Grèce': 'Greece',
  'Autriche': 'Austria',
  'Pologne': 'Poland',
  'Tchéquie': 'Czechia',

  // ---- universe.mjs : secteurs -------------------------------------------------------------------
  'Technologies': 'Technology',
  'Santé': 'Health care',
  'Finance': 'Financials',
  'Consommation cyclique': 'Consumer discretionary',
  'Consommation de base': 'Consumer staples',
  'Industrie': 'Industrials',
  'Énergie': 'Energy',
  'Matériaux': 'Materials',
  'Services aux collectivités': 'Utilities',
  'Immobilier': 'Real estate',
  'Communication': 'Communication services',
  'Autre': 'Other',

  // ---- targets-v2.ts : climat, garde-fou de la note rapide, pièges / meilleurs potentiels ---------
  'Inconnu': 'Unknown',
  'Porteur': 'Supportive',
  'Favorable': 'Favorable',
  'Prudence': 'Caution',
  'Tempête': 'Storm',
  'trop peu de facteurs connus': 'too few known factors',
  'facteurs divergents': 'diverging factors',
  'actualité et révisions négatives': 'negative news and revisions',
  'actualité négative': 'negative news',
  'prévisions revues à la baisse': 'estimates revised down',
  'analyse complète bien moins bonne': 'full analysis much weaker',
  'actualité et révisions positives': 'positive news and revisions',
  'prévisions revues à la hausse': 'estimates revised up',
  'actualité positive': 'positive news',
  'analyse complète bien meilleure': 'full analysis much stronger',
  'confirmé par l’analyse complète': 'confirmed by the full analysis',

  // ---- orders.ts ----------------------------------------------------------------------------------
  'Stop loss': 'Stop loss',
  'Objectif (take profit)': 'Target (take profit)',
  'Stop suiveur': 'Trailing stop',
  'Achat à cours limité': 'Buy limit',
  'Achat sur cassure (stop)': 'Buy stop (breakout)',
  'Alerte au-dessus': 'Alert above',
  'Alerte en dessous': 'Alert below',

  // ---- models.ts / tx-editor.ts : comptes, courtiers, types de transaction ---------------------------
  'Compte-titres': 'Brokerage account',
  'Courtier en ligne — grille à paliers (exemple)': 'Online broker — tiered fees (example)',
  'Néo-courtier — frais fixes (exemple)': 'Neo-broker — flat fees (example)',
  'Dividende': 'Dividend',
  'Dépôt': 'Deposit',
  'Retrait': 'Withdrawal',
  'Frais': 'Fees',
  'Intérêts': 'Interest',
  'Régularisation': 'Adjustment',

  // ---- services ------------------------------------------------------------------------------------
  'Historique indisponible': 'History unavailable',
  'Serveur local injoignable : lancez « npm run dev » (ou « npm run server »).': 'Local server unreachable: run “npm run dev” (or “npm run server”).',
  'Modification ignorée : les données ne sont pas chargées.': 'Change ignored: data is not loaded.',
  'annulé : position soldée': 'cancelled: position closed',

  // ---- server/*.mjs : erreurs renvoyées à l'interface ------------------------------------------------
  'Intervalle ou période invalide': 'Invalid interval or period',
  'Yahoo : session refusée': 'Yahoo: session refused',
  'Fondamentaux : HTTP {n}': 'Fundamentals: HTTP {n}',
  'Cotations : HTTP {n}': 'Quotes: HTTP {n}',
  'Corps de requête trop volumineux': 'Request body too large',
  'Conflit : les données ont été modifiées ailleurs. Rechargez la page.': 'Conflict: the data was modified elsewhere. Reload the page.',
  'Build introuvable : lancez « npm run build ».': 'Build not found: run “npm run build”.',
  'Route inconnue': 'Unknown route',
  'Introuvable': 'Not found',
  'Table des composants introuvable': 'Constituents table not found',
  'Table de composition introuvable': 'Composition table not found',
  'liste incomplète ({n})': 'incomplete list ({n})',
  'composition inattendue ({n} noms)': 'unexpected composition ({n} names)',
  'format du fichier iShares inattendu': 'unexpected iShares file format',
  'Google Actualités': 'Google News',
};

/** Unités de temps des bougies (libellés de trading.ts) dans « Technique (…) ». */
const unit = (s: string) =>
  s.replace(/\bjours?\b/g, 'day').replace(/\bsemaines?\b/g, 'week').replace(/\bmois\b/g, 'month').replace(/\bJ\b/g, 'D').replace(/\bS\b/g, 'W');

const SHORT: Record<string, string> = { 'Tech.': 'Tech.', 'Tend.': 'Trend', 'Fond.': 'Fund.', 'Cons.': 'Cons.', 'Dyn.': 'Mom.', 'Actu.': 'News' };

export const CORE_PATTERNS: Pattern[] = [
  // analysis.ts : libellé technique selon l'unité de temps (« Technique (5 min) », « Technique (1 jour) »)
  [/^Technique \((.+)\)$/, m => `Technical (${unit(m[1])})`],
  // analysis.ts : force relative face à l'indice de référence
  [/^Force relative (\d+) mois vs (.+)$/, (m, tr) => `${m[1]}-month relative strength vs ${tr(m[2])}`],
  // analysis.ts : signaux de l'indice de référence (contexte de marché)
  [/^(.+) \/ MM (\d+) j$/, (m, tr) => `${tr(m[1])} / ${m[2]}-day MA`],
  [/^(.+) sur 1 mois$/, (m, tr) => `${tr(m[1])} over 1 month`],
  [/^(.+) vs plus haut 52 sem\.$/, (m, tr) => `${tr(m[1])} vs 52-week high`],
  // analysis.ts : verdict « fort » ramené
  [/^Ramené à « (.+?) » : (.+?)\.?$/, (m, tr) => `Downgraded to “${tr(m[1])}”: ${tr(m[2])}.`],
  // analysis.ts : raison d'un poids réduit dans la source d'un titre
  [/^poids réduit : (.+)$/, (m, tr) => `reduced weight: ${tr(m[1])}`],
  // targets-v2.ts : colonnes de piliers abrégées, avec la flèche de tri éventuelle
  [/^(Tech\.|Tend\.|Fond\.|Cons\.|Dyn\.|Actu\.)( ?[▲▼])?$/, m => SHORT[m[1]] + (m[2] ?? '')],
  // ledger.ts : avertissement de vente supérieure à la position
  [/^(\d{4}-\d{2}-\d{2}) : vente de (\S+) (.+) pour (\S+) détenu\(s\)\.$/, m => `${m[1]}: sale of ${m[2]} ${m[3]} with ${m[4]} held.`],
  // services : erreurs avec message technique
  [/^Cours indisponibles : (.+)$/, (m, tr) => `Prices unavailable: ${tr(m[1])}`],
  [/^Chargement impossible : (.+)$/, (m, tr) => `Loading failed: ${tr(m[1])}`],
  [/^Enregistrement impossible : (.+)$/, (m, tr) => `Save failed: ${tr(m[1])}`],
  // server : erreurs avec symbole, hôte ou liste
  [/^Source (\S+) : HTTP (\d+)$/, m => `Source ${m[1]}: HTTP ${m[2]}`],
  [/^Symbole inconnu : (.+)$/, m => `Unknown symbol: ${m[1]}`],
  [/^Pas de données fondamentales pour (.+)$/, m => `No fundamental data for ${m[1]}`],
  [/^Paramètre manquant : (.+)$/, m => `Missing parameter: ${m[1]}`],
  [/^(.+) : (\d+) valeur\(s\) non trouvée\(s\) sur Yahoo \((.*)\)$/, m => `${m[1]}: ${m[2]} stock(s) not found on Yahoo (${m[3]})`],
  [/^(\S+) : HTTP (\d+)$/, m => `${m[1]}: HTTP ${m[2]}`],
  // Source « Google Actualités » au milieu d'un texte (« Le Monde (Google Actualités) », « Google Actualités 4 »)
  [/^(.*)\bGoogle Actualités\b(.*)$/, (m, tr) => tr(`${m[1]}Google News${m[2]}`)],
  // Génériques (en dernier) : textes composés de libellés du cœur, séparés par « · » ou « : »
  // (source et âge d'un titre, pays · secteur, zone · indice, « symbole : erreur », arguments « signal : valeur »).
  [/^(.+?) · (.+)$/, (m, tr) => {
    const parts = m[0].split(' · ');
    const out = parts.map(p => tr(p));
    return out.some((x, i) => x !== parts[i]) ? out.join(' · ') : m[0];
  }],
  [/^([^:]{1,80}?) : (.+)$/, (m, tr) => {
    const a = tr(m[1]), b = tr(m[2]);
    return a !== m[1] || b !== m[2] ? `${a}: ${b}` : m[0];
  }],
];
