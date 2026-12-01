# Finance Analysis — gestion d'un compte-titres ordinaire

Outil local pour suivre un CTO en trading actif (intraday et plus long terme), actions françaises et étrangères :
frais réels, taille de position selon le risque, stops et objectifs surveillés, actualité, historique et fiscalité.

> Outil personnel d'aide à la décision, **pas un conseil en investissement**. Il ne passe aucun ordre :
> les stops de l'outil sont des **alertes locales** (onglet ouvert). Placez vos vrais stops chez votre courtier.

## Démarrage

Prérequis : Node.js 20 ou plus récent.

```bash
npm install
npm run dev        # serveur local (port 3210) + application (http://localhost:4200)
```

Autres commandes :

| Commande | Rôle |
| --- | --- |
| `npm run prod` | compile puis sert l'application optimisée sur http://localhost:3210 |
| `npm run server` | serveur local seul (API + données) |
| `npm test` | tests unitaires des calculs (frais, PMP, ordres, indicateurs, fiscalité) |

Dans VS Code : tâche **dev** (Terminal → Exécuter la tâche) ou configuration de lancement **dev**.

## Fonctions

- **Tableau de bord** : valeur du compte, liquidités, résultat du jour avec limite de perte journalière, latent, réalisé,
  frais ; positions avec PRU frais inclus, seuil de rentabilité (frais de vente compris), stop et risque par ligne ;
  liste de surveillance ; actualité des valeurs détenues.
- **Poste de trading** : chandeliers 1 min → hebdo, EMA 9/21, MM 50/200, VWAP, Bollinger, volume, RSI, MACD ;
  niveaux PRU / seuil de rentabilité / ordres sur le graphique, marqueurs d'achats et de ventes.
- **Analyse** (panneau à droite du graphique) : jauge **Achat fort / Achat / Neutre / Vente / Vente forte**
  (score de −1 à +1, seuils ±0,1 et ±0,5), avec le détail de chaque pilier :
  - *Technique* sur l'unité de temps affichée, méthode des « Technical Ratings » de TradingView : 15 moyennes
    mobiles (MMS/MME 10 à 200, Ichimoku, VWMA, Hull) et 11 oscillateurs (RSI, stochastique, CCI, ADX, Awesome,
    momentum, MACD, Stoch RSI, Williams %R, Bull Bear Power, Ultimate) votent achat / neutre / vente ;
  - *Tendance de fond* (journalier) : cours / MM 50 et 200, croisement, performances 1 à 12 mois, position 52 semaines,
    force relative face à l'indice de référence ;
  - actions : *Fondamentaux* (valorisation, croissance, rentabilité, santé financière), *Consensus analystes*
    (recommandation moyenne, potentiel vers l'objectif, répartition, fourchette d'objectifs), *Dynamique*
    (révisions du BPA, relèvements / abaissements, surprises de résultats, initiés, vente à découvert) et
    *Actualité de la société* (titres français et anglais notés par mots-clés) ;
  - ETF : *Qualité du fonds* (frais, encours, liquidité, rendement 3 ans) ;
  - tous : *Contexte mondial* (VIX, indice de référence, actualité économique et géopolitique) ;
  - pondération selon l'horizon, garde-fous (un verdict « fort » exige un consensus large des piliers), indice de
    confiance, alerte avant publication de résultats, risque (volatilité, ATR, plus forte baisse, bêta) et ratios clés.
  - Détail complet de l'algorithme : [docs/algo_notation.md](docs/algo_notation.md).
- **Suivi PEA** : enveloppe séparée du compte-titres (les autres pages ne montrent que le CTO). Reprise d'un PEA existant
  (date d'ouverture, versements, espèces, lignes au PRU), puis valeur, gain total, rendement annualisé pondéré par les
  dates de versement (TRI), gain du jour et depuis janvier, plafond des versements, ancienneté et date des 5 ans,
  courbes valeur / versements, gain cumulé, gain par mois, répartition dans le temps, statistiques, éligibilité des
  lignes, fiscalité au retrait (PFU avant 5 ans, prélèvements sociaux après) et économie par rapport au CTO, journal.
- **Hall of Targets** : présélection des meilleures cibles d'achat parmi ~1 100 actions (S&P 500, Nasdaq 100,
  Dow Jones, STOXX Europe 600), découpées par zone géographique (États-Unis, France, Allemagne, Royaume-Uni et Irlande,
  Suisse, Benelux, pays nordiques, Europe du Sud, Europe centrale et de l'Est) : podium et répartition des signaux par
  zone, classement complet triable, filtres (indice, secteur, capitalisation, signal), profils Équilibré / Momentum /
  Value. Note = tendance (MM 50/200, perf. 1 an, position 52 semaines), consensus des analystes, valorisation
  (PER prévisionnel, cours / actif net), croissance attendue du BPA. Composition : Wikipédia (S&P 500, Dow Jones),
  API Nasdaq (Nasdaq 100), positions de l'ETF iShares STOXX Europe 600 ; mise en cache 7 jours (`data/universe.json`).
- **Ordre** (second onglet du panneau) : ticket avec stop (raccourcis ATR, %, plus bas du jour), objectif en multiples de R, stop suiveur,
  **taille de position calculée** pour que la perte au stop, frais aller-retour compris, reste sous le risque choisi,
  ratio gain/risque net de frais, ordre d'achat en attente (limite ou cassure).
- **Favoris** (sous le graphique, partagés avec la liste de surveillance du tableau de bord) : actions, ETF, indices
  avec cours, variation, volume et position dans la fourchette 52 semaines ; sections repliables, glisser-déposer,
  tri par colonne, filtre par type. **Import** d'un export de liste TradingView (.txt, sections « ### » comprises),
  d'un CSV ou d'une simple liste (fichier ou presse-papiers) : les symboles TradingView sont convertis
  (`EURONEXT:MC` → `MC.PA`, `TVC:VIX` → `^VIX`…), vérifiés, et recherchés si la conversion échoue ; aperçu avant
  d'ajouter ou de remplacer. **Export** au format TradingView (fichier ou presse-papiers) ou CSV.
- **Ordres et alertes** : stop loss, objectif, stop suiveur (remonte automatiquement), achat limite / sur cassure,
  alertes de cours ; OCO (stop + objectif s'annulent) ; validité séance ou jusqu'à révocation ; notification et son
  au déclenchement, puis enregistrement de l'exécution en un clic. Un seul onglet surveille les ordres.
- **Historique** : évolution de la valeur du compte face aux apports, répartition des lignes dans le temps,
  positions à une date donnée, résultat réalisé par mois, journal des transactions (modification, import/export CSV),
  plus/moins-values par cession, trades complets avec statistiques (réussite, profit factor, espérance, durée,
  séries de pertes, résultat par configuration).
- **Fiscalité** : plus-values au prix moyen pondéré (règle française), report des moins-values sur 10 ans,
  dividendes et retenue à la source, estimation au PFU (31,4 % par défaut).
- **Paramètres** : grilles de frais du courtier (paliers, minimum, change, autres frais), risque, TTF, PFU,
  sauvegarde / restauration JSON.

## Frais pris en compte

- Courtage par paliers (fixe + %, minimum), séparément pour les marchés en euros et étrangers.
- Frais de change sur les valeurs hors zone euro ; montants convertis au cours EUR/devise du jour de l'opération
  (la plus-value en euros intègre donc l'effet de change).
- TTF (0,4 %) sur les achats de valeurs cochées « TTF » (par défaut les actions cotées à Paris : à décocher pour les
  capitalisations inférieures à 1 Md€) ; pas de TTF sur un aller-retour soldé dans la séance.
- Les frais sont estimés automatiquement mais restent modifiables : reportez ceux de l'avis d'opéré.

Les grilles fournies sont des **exemples** : saisissez celle de votre courtier dans les paramètres.

## Données

- Portefeuille : `data/store.json` (exclu de Git), copie quotidienne dans `data/backups/` (30 jours).
  Variables d'environnement : `FA_DATA_DIR` (dossier des données), `FA_PORT` (port du serveur).
- Cours et historiques : points d'accès publics de Yahoo Finance (non officiels, possiblement différés selon la place).
- Actualité : Google Actualités (français, par nom de société) et Yahoo Finance (articles citant le ticker).
- Plusieurs onglets peuvent rester ouverts : ils se synchronisent, et une modification concurrente est rejouée
  sur la version la plus récente au lieu de l'écraser.

## Architecture

```
server/            Node sans dépendance : API locale, persistance JSON, relais Yahoo / Google Actualités
src/app/core/      calculs purs et testés : frais, ledger (PMP), ordres, indicateurs, historique, fiscalité
src/app/services/  état (signals) et persistance, cours en direct et surveillance des ordres, valorisation
src/app/shared/    graphiques (lightweight-charts), éditeur de transaction, recherche, actualité, formats
src/app/pages/     tableau de bord, trading, ordres, historique, fiscalité, actualité, paramètres
```

Même socle que le site StellarForge : Angular 22 (composants autonomes, signals), CSS à variables, Vitest.
