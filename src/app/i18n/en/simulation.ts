/** Tools → Simulation de portefeuille (npm run simulation) : page, journal, raisons de vente, règles. */
import type { Pattern } from './index';

/** « −7,4 % sur la séance, −12,0 % sur 5 séances » (chutes violentes). */
const drops = (s: string) =>
  s.replace(/(\d),(\d)/g, '$1.$2').replace(/sur la séance/g, 'on the session').replace(/sur (\d+) séances/g, 'over $1 sessions').replace(/depuis l'achat/g, 'since purchase');

export const SIMULATION: Record<string, string> = {
  // Menu et en-tête
  'Simulation de portefeuille': 'Portfolio simulation',
  'Achats et ventes simulés des meilleures convictions': 'Simulated buys and sells of the top convictions',
  'Test des « Meilleures convictions » du Hall of Targets': 'Testing the Hall of Targets “Top convictions”',
  "Achats et ventes simulés chaque jour d'après l'algorithme de notation : une action de chaque valeur du top {n} (Amérique et Europe), revendue si l'analyse la classe en vente, en piège potentiel ou après une chute violente.":
    'Buys and sells simulated every day from the scoring algorithm: one share of each stock in the top {n} (America and Europe), sold again if the analysis rates it a sell, a potential trap or after a violent drop.',
  // Synthèse
  'Valeur du portefeuille': 'Portfolio value',
  'Investi': 'Invested',
  'Plus-value latente': 'Unrealized gain',
  'Plus-value réalisée': 'Realized gain',
  'Plus-value totale': 'Total gain',
  '{n} lignes détenues · {n} vendues': '{n} positions held · {n} sold',
  "lignes détenues, au prix d'achat": 'positions held, at purchase price',
  'sur les lignes vendues': 'on positions sold',
  'latente + réalisée': 'unrealized + realized',
  // Périodes
  'Plus-values par période': 'Gains by period',
  '{n} jour': '{n} day',
  '(début de la simulation)': '(start of the simulation)',
  'Variation de la plus-value totale (latente + réalisée) sur la période, en % du capital investi moyen. Indices : variation sur la même période, pour comparer.':
    'Change in total gain (unrealized + realized) over the period, as a % of average invested capital. Indices: change over the same period, for comparison.',
  // Courbes
  'Valeur et capital investi': 'Value and invested capital',
  "Les courbes apparaîtront après la prochaine séance de bourse (un seul point pour l'instant).":
    'Charts will appear after the next trading session (only one point so far).',
  // Portefeuille
  'Portefeuille': 'Portfolio',
  'S&P {n} + Nasdaq {n}': 'S&P {n} + Nasdaq {n}',
  'Europe (STOXX {n})': 'Europe (STOXX {n})',
  'Achat le': 'Bought on',
  "Prix d'achat": 'Purchase price',
  'En €': 'In €',
  'Indice': 'Index',
  'Top {n}': 'Top {n}',
  'n° {n}': 'no. {n}',
  'non': 'no',
  "Note à l'achat → note du jour (/{n})": 'Score at purchase → score today (/{n})',
  'Aucune ligne détenue.': 'No positions held.',
  // Journal
  'Achats et ventes par jour': 'Buys and sells by day',
  'Aucune opération.': 'No trades.',
  'Jours précédents': 'Earlier days',
  // Lignes vendues
  'Lignes vendues': 'Positions sold',
  "Prix d'achat → de vente": 'Purchase → sale price',
  'Raison': 'Reason',
  "Aucune vente pour l'instant.": 'No sales yet.',
  // Top du jour
  'Aucune valeur ne remplit les conditions.': 'No stock meets the conditions.',
  // Règles
  'Règles de la simulation': 'Simulation rules',
  'Mise à jour :': 'Update:',
  '(environ {n} minutes). Simulation seulement : aucun ordre réel, ni frais ni impôts. Performances passées, pas un indicateur des performances futures.':
    '(about {n} minutes). Simulation only: no real orders, no fees or taxes. Past performance is no indicator of future results.',
  "Aucune simulation pour l'instant : lancez": 'No simulation yet: run',
  "Analyse complète de toutes les actions du Hall of Targets avec l'algorithme de l'application (horizon swing).":
    "Full analysis of every Hall of Targets stock with the app's algorithm (swing horizon).",
  "Ventes d'abord : « Vente confirmée » (note complète < {n}/{n}, confiance au moins moyenne) ou « Piège potentiel » du Hall of Targets ; chute violente ({n} % sur la séance, {n} % sur {n} séances ou {n} % depuis l'achat) quand la note n'est plus à l'achat (≤ {n}/{n}).":
    'Sells first: Hall of Targets “Confirmed sell” (full score < {n}/{n}, confidence at least medium) or “Potential trap”; violent drop ({n} % on the session, {n} % over {n} sessions or {n} % since purchase) when the score is no longer a buy (≤ {n}/{n}).',
  "Achats ensuite : une action de chaque valeur des « Meilleures convictions » (top {n} Amérique S&P {n} + Nasdaq {n}, top {n} Europe STOXX {n}) qui n'est pas détenue, ni vendue depuis moins de {n} jours.":
    'Then buys: one share of each “Top convictions” stock (top {n} America S&P {n} + Nasdaq {n}, top {n} Europe STOXX {n}) not held and not sold in the last {n} days.',
  // Suivi PEA : panneau « Renforcer ? »
  'Renforcer ?': 'Add to positions?',
  "Indication d'ensemble": 'Overall indication',
  'Ligne': 'Position',
  'En priorité :': 'Priority:',
  'Indice suivi': 'Tracked index',
  'Court terme': 'Short term',
  'Indication': 'Indication',
  'Pourquoi': 'Why',
  'Renforcer progressivement': 'Add gradually',
  'Ne pas renforcer': 'Do not add',
  'Analyse…': 'Analysing…',
  '⟳ Actualiser': '⟳ Refresh',
  'Contexte de marché': 'Market context',
  'vs plus haut {n} an': 'vs {n}-year high',
  'vs MM {n} j': 'vs {n}-day MA',
  'Contexte': 'Context',
  'Analyse des lignes et du contexte de marché…': 'Analysing positions and market context…',
  'Aucune ligne à analyser.': 'No positions to analyse.',
  'analyse indisponible : pas d\'indication': 'analysis unavailable: no indication',
  "Attendre : aucune ligne n'est à l'achat sur le long terme d'après l'algorithme.": 'Wait: no position is a long-term buy according to the algorithm.',
  'ETF à levier en tendance baissière : le levier quotidien amplifie les pertes et érode la valeur dans un marché agité':
    'Leveraged ETF in a downtrend: daily leverage amplifies losses and erodes value in a choppy market',
  "Notes de l'algorithme de l'application (/{n}) : court terme = quelques semaines, long terme = plusieurs années. Aide à la décision, pas un conseil en investissement.":
    "Scores from the app's algorithm (/{n}): short term = a few weeks, long term = several years. A decision aid, not investment advice.",
  'Prix : dernier cours connu (clôture de la dernière séance si la bourse est fermée). Montants convertis en euros au change du jour. Ni frais ni impôts.':
    "Prices: last known price (last session's close when the market is closed). Amounts converted to euros at the day's rate. No fees or taxes.",
  'analyse indisponible ce jour : conservée': 'analysis unavailable today: kept',
  // Deux jeux de règles de vente
  'Règles de vente': 'Sell rules',
  'Règles actuelles': 'Current rules',
  'Nouvelles règles': 'New rules',
  'vente confirmée, piège potentiel, chute violente en % fixes': 'confirmed sell, potential trap, violent drop in fixed %',
  'stops sur volatilité, stop suiveur, chute avec ou sans nouvelle, confirmation, stop temps':
    'volatility stops, trailing stop, drop with or without news, confirmation, time stop',
  'Comparaison des règles de vente': 'Sell rules comparison',
  "Deux portefeuilles fictifs : mêmes achats (top 10 du jour), règles de vente différentes. Le bouton en haut de page affiche l'un ou l'autre.":
    "Two simulated portfolios: same buys (today's top {n}), different sell rules. The switch at the top of the page shows one or the other.",
  'dont réalisée (ventes)': 'of which realized (sales)',
  'Plus-value sur 1 mois': 'Gain over {n} month',
  '(depuis le début)': '(since the start)',
  'Pire recul de la plus-value': 'Worst gain drawdown',
  'Lignes détenues / vendues': 'Positions held / sold',
  'Lignes sous alerte': 'Positions on alert',
  "Mêmes achats que les règles actuelles (une action de chaque valeur des « Meilleures convictions », pas de rachat pendant 10 jours après une vente). Volatilité = amplitude moyenne d'une séance (ATR 14 séances).":
    'Same buys as the current rules (one share of each “Top convictions” stock, no rebuy for {n} days after a sale). Volatility = average range of one session (ATR, {n} sessions).',
  "Protection du capital : stop catastrophe (−25 % ou 4 × la volatilité sous le prix d'achat, vente dans tous les cas) ; stop suiveur une fois la ligne en gain d'au moins 1 × la volatilité (vente à 3 × la volatilité sous le plus haut depuis l'achat) ; stop initial à 2,5 × la volatilité sous le prix d'achat, vente si la note est à 60/100 ou moins.":
    'Capital protection: catastrophe stop ({n} % or {n} × volatility below the purchase price, always sold); trailing stop once the position is up at least {n} × volatility (sold {n} × volatility below the high since purchase); initial stop {n} × volatility below the purchase price, sold if the score is {n}/{n} or less.',
  "Chute brutale (séance ≥ 3 × la volatilité et au moins 4 points de moins que l'indice) : vente si l'actualité ou les prévisions sont négatives (la baisse tend à se prolonger) ; sinon revue à la séance suivante (rebond attendu), vente sans rebond et avec une note en baisse.":
    'Sharp drop (session ≥ {n} × volatility and at least {n} points worse than the index): sold if news or estimates are negative (the decline tends to persist); otherwise reviewed at the next session (rebound expected), sold if there is no rebound and the score is lower.',
  "Dégradation de l'analyse confirmée sur deux passages : « Vente confirmée » (note < 45/100, confiance au moins moyenne), « Piège potentiel », ou note en baisse de 20 points depuis l'achat et à 50/100 ou moins.":
    'Analysis deterioration confirmed over two runs: “Confirmed sell” (score < {n}/{n}, confidence at least medium), “Potential trap”, or score down {n} points since purchase and at {n}/{n} or less.',
  "Stop temps : ligne détenue depuis 40 séances, sortie du top 10 et en retard sur l'indice de sa zone depuis l'achat.":
    'Time stop: position held for {n} sessions, out of the top {n} and lagging its zone index since purchase.',
};

/** Nombres français dans un texte libre (« −7,4 % ») : séparateur décimal anglais. */
const dec = (s: string) => s.replace(/(\d),(\d)/g, '$1.$2');

export const SIMULATION_PATTERNS: Pattern[] = [
  [/^(\d+) mois$/, m => `${m[1]} month${m[1] === '1' ? '' : 's'}`],
  [/^Mis à jour le (.+) · début le (.+) · (\d+) actions analysées$/, m => `Updated ${m[1]} · started ${m[2]} · ${m[3]} stocks analysed`],
  [/^Simulation indisponible : (.+)$/, m => `Simulation unavailable: ${m[1]}`],
  [/^depuis le (.+)$/, m => `since ${m[1]}`],
  [/^Cours de la séance du (.+)$/, m => `Price of the ${m[1]} session`],
  [/^(.+) sur la même période$/, m => `${m[1]} over the same period`],
  [/^(\d+) achat\(s\) · (.+)$/, m => `${m[1]} buy(s) · ${m[2]}`],
  [/^(\d+) vente\(s\) · (.+)$/, m => `${m[1]} sale(s) · ${m[2]}`],
  [/^Meilleures convictions du jour · (.+)$/, m => `Today's top convictions · ${m[1]}`],
  // Journal : achat et ventes
  [/^n° (\d+) des meilleures convictions · note (\d+)\/100 · confiance (.+)$/, (m, tr) =>
    `no. ${m[1]} of the top convictions · score ${m[2]}/100 · ${tr(m[3][0].toUpperCase() + m[3].slice(1)).toLowerCase()} confidence`],
  [/^Vente confirmée \(note (\d+)\/100\)$/, m => `Confirmed sell (score ${m[1]}/100)`],
  [/^Piège potentiel : (.+)$/, (m, tr) => `Potential trap: ${tr(m[1])}`],
  [/^Chute violente \((.+)\) et note tombée à (\d+)\/100$/, m => `Violent drop (${drops(m[1])}) and score down to ${m[2]}/100`],
  [/^chute violente \((.+)\) mais note toujours à l'achat \((\d+)\/100\) : conservée$/, m =>
    `violent drop (${drops(m[1])}) but score still a buy (${m[2]}/100): kept`],
  [/^Règles de la simulation · (.+)$/, (m, tr) => `Simulation rules · ${tr(m[1])}`],
  // Nouvelles règles : raisons de vente et alertes
  [/^Stop catastrophe \((.+) depuis l'achat\)$/, m => `Catastrophe stop (${dec(m[1])} since purchase)`],
  [/^Stop suiveur : (.+) sous le plus haut depuis l'achat \(3 × volatilité\), (.+) depuis l'achat$/, m =>
    `Trailing stop: ${dec(m[1])} below the high since purchase (3 × volatility), ${dec(m[2])} since purchase`],
  [/^Stop initial \((.+), 2,5 × volatilité\) et note (\d+)\/100$/, m => `Initial stop (${dec(m[1])}, 2.5 × volatility) and score ${m[2]}/100`],
  [/^sous le stop initial \((.+)\) mais note (\d+)\/100 : conservée$/, m => `below the initial stop (${dec(m[1])}) but score ${m[2]}/100: kept`],
  [/^Chute brutale \((.+) sur la séance\) avec actualité ou prévisions négatives$/, m => `Sharp drop (${dec(m[1])} on the session) with negative news or estimates`],
  [/^chute brutale sans mauvaise nouvelle \((.+)\) : rebond attendu, revue à la prochaine séance$/, m =>
    `sharp drop without bad news (${dec(m[1])}): rebound expected, reviewed at the next session`],
  [/^Pas de rebond après la chute brutale et note en baisse \((\d+)\/100\)$/, m => `No rebound after the sharp drop and lower score (${m[1]}/100)`],
  [/^Note en forte baisse \((\d+) → (\d+)\/100\)$/, m => `Score sharply down (${m[1]} → ${m[2]}/100)`],
  [/^Stop temps : (\d+) séances, hors du top 10 et (.+) par rapport à l'indice$/, m => `Time stop: ${m[1]} sessions, out of the top 10 and ${dec(m[2])} vs the index`],
  [/^(.+), confirmé sur 2 passages$/, (m, tr) => `${tr(m[1])}, confirmed over 2 runs`],
  [/^(.+) : à confirmer au prochain passage$/, (m, tr) => {
    const t = tr(m[1].charAt(0).toUpperCase() + m[1].slice(1));
    return `${t.charAt(0).toLowerCase()}${t.slice(1)}: to be confirmed at the next run`;
  }],
];

/** Suivi PEA : panneau « Renforcer ? » (textes avec notes et pourcentages). */
export const REINFORCE_PATTERNS: Pattern[] = [
  [/^En priorité : (.+)$/, m => `Priority: ${m[1]}`],
  [/^Analyse impossible : (.+)$/, m => `Analysis failed: ${m[1]}`],
  [/^(.+) · court terme (\S+) · long terme (\S+) · poids (.+)$/, m => `${m[1]} · short term ${m[2]} · long term ${m[3]} · weight ${m[4]}`],
  [/^VIX \(peur\) (\S+)( · moyenne 6 mois (\S+))?$/, m => `VIX (fear) ${m[1]}${m[3] ? ` · 6-month average ${m[3]}` : ''}`],
  [/^Analyse du (.+?)\.?$/, m => `Analysis of ${m[1]}`],
  [/^note long terme (\S+) : (défavorable|neutre)$/, m => `long-term score ${m[1]}: ${m[2] === 'neutre' ? 'neutral' : 'unfavourable'}`],
  [/^long terme (\S+) favorable, mais la ligne pèse déjà (\d+) % du PEA : éviter de concentrer davantage$/, m =>
    `long term ${m[1]} favourable, but the position is already ${m[2]} % of the PEA: avoid concentrating further`],
  [/^long terme (\S+) favorable, court terme (\S+) et marché (\S+) : étaler les achats$/, m =>
    `long term ${m[1]} favourable, short term ${m[2]} and market ${m[3]}: spread purchases out`],
  [/^long terme (\S+) et court terme (\S+) favorables, marché (\S+)$/, m => `long term ${m[1]} and short term ${m[2]} favourable, market ${m[3]}`],
  [/^Marché en repli \(contexte (\S+)\) mais notes long terme favorables : renforcer en plusieurs versements étalés \(par exemple 3 ou 4 sur un mois\) plutôt qu'en une fois\.$/, m =>
    `Market pulling back (context ${m[1]}) but long-term scores favourable: add in several instalments (for example 3 or 4 over a month) rather than all at once.`],
  [/^Contexte de marché (\S+) et notes long terme favorables : conditions plutôt propices pour renforcer\.$/, m =>
    `Market context ${m[1]} and long-term scores favourable: conditions rather supportive for adding.`],
];

/** En dernier recours : alertes multiples « a · b », chaque partie traduite (si toutes le sont). */
export const SIMULATION_LAST: Pattern[] = [
  [/^(.+?) · (.+)$/, (m, tr) => {
    const a = tr(m[1]), b = tr(m[2]);
    return a !== m[1] && b !== m[2] ? `${a} · ${b}` : m[0];
  }],
];
