# Algorithme de notation : de « Vente forte » à « Achat fort »

Ce document décrit comment le panneau **Analyse** de la page Trading calcule son verdict. Il doit être tenu à jour à chaque évolution de l'algorithme : c'est le point d'entrée pour le comprendre ou le faire évoluer.

> Aide à la décision à partir de données publiques, pas un conseil en investissement.

## Vue d'ensemble

```
                     ┌──────────────────────────────┐
                     │   ACTION / ETF sélectionné   │
                     └──────────────┬───────────────┘
        ┌──────────────┬────────────┼─────────────┬──────────────┬──────────────┐
        ▼              ▼            ▼             ▼              ▼              ▼
 ┌────────────┐ ┌────────────┐ ┌──────────┐ ┌───────────┐ ┌────────────┐ ┌────────────┐
 │ TECHNIQUE  │ │ TENDANCE   │ │FONDAMEN- │ │ CONSENSUS │ │ DYNAMIQUE  │ │ ACTUALITÉ  │
 │            │ │ DE FOND    │ │  TAUX    │ │ ANALYSTES │ │ (révisions)│ │ SOCIÉTÉ    │
 │ 26 indic.  │ │ MM50/MM200 │ │ PER, PEG │ │ note 1→5  │ │ BPA révisé │ │ titres FR  │
 │ qui votent │ │ perf 1-12m │ │ croiss.  │ │ objectif  │ │ ↑ ou ↓     │ │ + EN notés │
 │ +1 / 0 / −1│ │ 52 sem.    │ │ marges   │ │ de cours  │ │ relèvements│ │ par mots-  │
 │ (RSI, MACD,│ │ force vs   │ │ dette    │ │           │ │ surprises  │ │ clés, les  │
 │ Ichimoku…) │ │ son indice │ │ trésor.  │ │           │ │ initiés    │ │ récents    │
 │            │ │            │ │          │ │           │ │ découvert  │ │ pèsent +   │
 └─────┬──────┘ └─────┬──────┘ └────┬─────┘ └─────┬─────┘ └─────┬──────┘ └─────┬──────┘
       │              │             │             │             │              │
       │     ┌────────────────────────────────────────────┐     │              │
       │     │ CONTEXTE MONDIAL (marché + actualité)      │     │              │
       │     │  VIX (peur) · indice de réf. vs MM 50/200  │     │              │
       │     │  actualité monde : Fed, BCE, guerre,       │     │              │
       │     │  récession, droits de douane… → climat ±   │     │              │
       │     └──────────────────────┬─────────────────────┘     │              │
       ▼              ▼             ▼             ▼             ▼              ▼
   ┌─────────────────────────────────────────────────────────────────────────────┐
   │   Chaque pilier = note de −1 à +1   (pilier sans données → ignoré)          │
   │   PONDÉRATION selon l'horizon (intraday / swing / long terme)               │
   └──────────────────────────────────┬──────────────────────────────────────────┘
                                      ▼
                       ┌─────────────────────────────┐
                       │  Score = moyenne pondérée   │
                       │  (poids renormalisés sur    │
                       │   les piliers disponibles)  │
                       └──────────────┬──────────────┘
                                      ▼
                  ┌──────────────────────────────────────────┐
                  │ GARDE-FOUS                               │
                  │  • « fort » seulement si consensus large │
                  │  • indice de confiance                   │
                  │  • alerte résultats < 10 jours           │
                  └────────────────────┬─────────────────────┘
                                       ▼
   ┌──────────┬──────────┬────────────┬───────────┬──────────────┐
   │ VENTE    │  VENTE   │  NEUTRE    │  ACHAT    │  ACHAT FORT  │
   │ FORTE    │          │            │           │              │
   │  < −0,5  │ −0,5…−0,1│ −0,1…+0,1  │ +0,1…+0,5 │   > +0,5     │
   └──────────┴──────────┴────────────┴───────────┴──────────────┘
```

## Où est le code

| Élément | Fichier |
|---|---|
| Piliers, pondérations, synthèse, garde-fous | [src/app/core/analysis.ts](../src/app/core/analysis.ts) |
| Notation de l'actualité (lexique, agrégation) | [src/app/core/sentiment.ts](../src/app/core/sentiment.ts) |
| Indicateurs techniques (RSI, MACD, Ichimoku…) | [src/app/core/indicators.ts](../src/app/core/indicators.ts) |
| Chargement des données et affichage | [src/app/shared/analysis-panel.ts](../src/app/shared/analysis-panel.ts), `.html`, `.css` |
| Données Yahoo (fondamentaux, dynamique) | `getFundamentals` dans [server/market.mjs](../server/market.mjs) |
| Titres d'actualité bruts (société + monde) | `getSentiment` dans [server/market.mjs](../server/market.mjs), route `GET /api/sentiment?symbol=` |
| Tests | [analysis.spec.ts](../src/app/core/analysis.spec.ts), [sentiment.spec.ts](../src/app/core/sentiment.spec.ts) |

Le serveur ne fait que collecter des données brutes. Toute la notation se fait côté application, dans des fonctions pures et testables.

## Les piliers

Chaque pilier renvoie un `Pillar` : une note `score` de −1 à +1 (ou `null` s'il manque des données), la liste des `signals` affichés dans le détail et une `note` explicative éventuelle.

Quels piliers s'appliquent :

| Type de titre | Piliers |
|---|---|
| Action (`EQUITY`) | technique, tendance, fondamentaux, consensus, dynamique, actualité, contexte mondial |
| ETF / fonds | technique, tendance, qualité du fonds, contexte mondial |
| Autre (indice…) | technique, tendance, contexte mondial |

### 1. Technique (`technicalPillar`)

Reprend la méthode des « Technical Ratings » de TradingView, appliquée aux bougies de l'unité de temps affichée sur le graphique. Il faut au moins 30 bougies.

- **Moyennes mobiles** (15 votes) : MME et MMS 10/20/30/50/100/200, Ichimoku, MM pondérée volume 20, Hull 9. Le vote est **+1** si la moyenne est sous le cours, **−1** si elle est au-dessus.
- **Oscillateurs** (11 votes) : RSI 14, Stochastique, CCI 20, ADX 14, Awesome, Momentum 10, MACD, Stoch RSI, Williams %R, Bull Bear Power, Ultimate. Chacun vote d'après sa zone extrême et son sens de variation.
- Note du pilier = moyenne de la note du groupe « moyennes mobiles » et de celle du groupe « oscillateurs ».

### 2. Tendance de fond (`trendPillar`)

Calculée sur les bougies journalières (2 ans), avec au moins 60 jours d'historique. La note est la moyenne de ces signaux :

- Cours / MM 200 j, MM 50 / MM 200, cours / MM 50 j : ±1.
- Performance 1, 3, 6 et 12 mois, divisée par respectivement 6 %, 10 %, 15 % et 20 %, puis bornée à ±1.
- Position dans la fourchette 52 semaines : bas = −1, haut = +1.
- **Force relative 3 et 6 mois** face à l'indice de référence (`benchmarkFor`) : (perf. action − perf. indice) / 10 %. Les dates sont alignées sur le calendrier, car les places n'ont pas les mêmes jours de cotation.
- L'ADX est affiché, mais exclu de la moyenne : il mesure la force de la tendance, pas son sens.

Indice de référence par suffixe Yahoo : `.PA` CAC 40, `.DE/.F` DAX, `.L` FTSE 100, `.SW` SMI, `.AS` AEX, `.BR` BEL 20, `.MI` FTSE MIB, `.MC` IBEX 35, `.ST` OMXS30, `.TO` TSX, `.T` Nikkei, `.HK` Hang Seng. Autre suffixe : STOXX 600. Sans suffixe : S&P 500.

### 3. Fondamentaux (`fundamentalsPillar`)

Barèmes par paliers, **absolus** (pas de comparaison au secteur). 4 familles, qui comptent chacune autant. Il en faut au moins 2 pour noter le pilier.

| Famille | Ratios |
|---|---|
| Valorisation | PER (prévisionnel sinon courant), PEG, cours / actif net |
| Croissance | croissance du CA, croissance du BPA |
| Rentabilité | marge nette, ROE |
| Santé financière | dette / capitaux propres, flux de trésorerie disponible, liquidité générale |

### 4. Consensus des analystes (`consensusPillar`)

Il faut au moins 3 analystes. La note est la moyenne de :

- la recommandation moyenne Yahoo (1 = achat fort … 5 = vente forte) → (3 − note) / 1,5 ;
- le potentiel vers l'objectif moyen → potentiel / 25 %.

### 5. Dynamique : révisions et initiés (`revisionsPillar`)

Ce pilier mesure les **changements** d'opinion plutôt que leur niveau. Les révisions de bénéfices sont parmi les signaux les plus étudiés en finance. Il faut au moins 2 signaux.

| Groupe | Signal | Note |
|---|---|---|
| Estimations | Analystes ayant relevé / abaissé leur BPA sur 30 j (exercices en cours + suivant), à partir de 3 révisions | (↑ − ↓) / (↑ + ↓) |
| Estimations | BPA attendu comparé à il y a 90 j (exercice suivant, sinon en cours) | variation / 5 % |
| Analystes | Relèvements / abaissements de recommandation sur 90 j | (↑ − ↓) / max(2, ↑ + ↓) |
| Analystes | Objectifs de cours relevés / abaissés sur 90 j (au moins 2) | (↑ − ↓) / (↑ + ↓) |
| Analystes | Recommandation moyenne comparée à il y a 2-3 mois | baisse de la note / 0,25 |
| Résultats | Surprises de BPA, 4 derniers trimestres | ½ × (moyenne / 5 %) + ½ × (part battue × 2 − 1) |
| Initiés | Achats / ventes des dirigeants sur 6 mois (au moins 3 opérations) | net si positif ; net × 0,4 si négatif (ventes souvent routinières) |
| Découvert | Part du flottant vendue à découvert | < 3 % : +0,3 · < 8 % : 0 · < 15 % : −0,5 · au-delà : −1 |

Toutes les notes sont bornées à ±1. Ces données sont bien plus complètes pour les actions américaines.

### 6. Actualité de la société (`newsPillar` + `sentiment.ts`)

**Collecte (serveur)** : jusqu'à 80 titres dédoublonnés, sur 7 jours :

- Yahoo Finance, articles liés au symbole ;
- Google Actualités en français : `"<nom>" when:7d` ;
- Google Actualités en anglais : `"<nom>" stock OR shares when:7d`.

Le nom est raccourci (« LVMH Moët Hennessy - Louis Vuitton, Société Européenne » devient « LVMH Moët Hennessy ») et les formes juridiques sont retirées (Inc., SA, SE, plc…).

**Notation d'un titre (`scoreHeadline`)** :

1. Normalisation : minuscules, sans accents.
2. Lexique pondéré, français et anglais. Les **expressions** passent d'abord (`beats estimates` +1,4, `hausse des taux` −0,6, `relève ses objectifs` +1,5, `profit warning` −1,6…), puis les **racines** (`plung*` −1,5, `chute*` −1,2, `upgrad*` +1,5…). Un terme reconnu est retiré du texte, pour ne pas compter deux fois les mots d'une expression.
3. Un `!` final dans le lexique impose le mot entier : `wars?!` ne doit pas reconnaître « Warner », `miss(?:es|ed|ing)?!` ne doit pas reconnaître « mission ».
4. Une **négation** (not, no, without, pas, sans, aucun…) placée au plus 2 mots avant inverse le terme, à moitié de son poids.
5. Note du titre = `tanh(somme / 1,5)`.

**Agrégat (`summarize`)** :

- Moyenne pondérée par la fraîcheur, avec une demi-vie de **48 h** pour la société et **24 h** pour le monde. Les titres neutres comptent pour moitié dans le dénominateur.
- Le résultat est multiplié par 2, puis borné à ±1, car les titres neutres tassent la moyenne.
- Il faut au moins **3 titres non neutres**, sinon la note est `null`.
- Le détail affiche les 8 titres les plus marquants : intensité divisée par (1 + âge en jours).

### 7. Contexte mondial (`macroPillar`)

| Groupe | Signal | Note |
|---|---|---|
| Marché | VIX | < 15 : +1 · < 20 : +0,5 · < 25 : 0 · < 30 : −0,5 · au-delà : −1 |
| Marché | VIX comparé à sa moyenne 20 j | −variation / 25 % |
| Marché | Indice de référence / MM 200 j et / MM 50 j | ±1 |
| Marché | Indice de référence sur 1 mois | perf. / 5 % |
| Actualité mondiale | ~100 titres sur 1 à 3 jours (bourse, économie mondiale, Fed / BCE, guerre / droits de douane / sanctions), en français et en anglais | `summarize`, demi-vie 24 h |

Note = 0,65 × marché + 0,35 × actualité mondiale. Le marché, mesuré, compte plus que l'actualité, interprétée. Si l'un des deux manque, l'autre est utilisé seul. Les requêtes sont dans `WORLD_QUERIES` ([server/market.mjs](../server/market.mjs)).

### 8. Qualité du fonds (`fundPillar`, ETF)

Frais courants, encours, volume échangé par jour, rendement annualisé sur 3 ans. Il faut au moins 2 signaux.

## Synthèse (`synthesize`)

### Pondération selon l'horizon (`WEIGHTS`)

| Pilier | Intraday | Swing | Long terme |
|---|---:|---:|---:|
| Technique | 0,45 | 0,22 | 0,05 |
| Tendance de fond | 0,15 | 0,20 | 0,15 |
| Fondamentaux | 0,03 | 0,10 | 0,30 |
| Consensus | 0,03 | 0,10 | 0,12 |
| Qualité du fonds (ETF) | 0,03 | 0,10 | 0,30 |
| Dynamique | 0,04 | 0,15 | 0,18 |
| Actualité société | 0,15 | 0,10 | 0,05 |
| Contexte mondial | 0,12 | 0,10 | 0,10 |

- Les poids sont **renormalisés** sur les piliers disponibles, c'est-à-dire ceux dont la note n'est pas `null`.
- L'horizon suit par défaut l'unité de temps du graphique (`horizonFor`) : minutes et heures → intraday, jour → swing, semaine ou mois → long terme. L'utilisateur peut le changer, et son choix est mémorisé.

### Verdict (`verdictOf`)

| Score | Verdict |
|---|---|
| > +0,5 | Achat fort |
| > +0,1 | Achat |
| −0,1 … +0,1 | Neutre |
| ≥ −0,5 | Vente |
| < −0,5 | Vente forte |

### Garde-fous

On utilise ces définitions :

- **D'accord** : pilier dont la note est du même signe que le score et vaut plus de 0,1 en valeur absolue.
- **Contre** : pilier de signe opposé, à plus de 0,25 en valeur absolue.
- **Couverture** : somme des poids des piliers disponibles / somme des poids des piliers attendus.

Un verdict **fort** est ramené à Achat ou Vente simple, avec la raison affichée (`capped`), si :

1. moins de la moitié des piliers sont d'accord ;
2. ou au moins 2 piliers sont contre ;
3. ou la couverture est inférieure à 60 %.

Le score lui-même n'est pas modifié : l'aiguille de la jauge reste à sa place.

**Confiance** :

- **Élevée** : couverture ≥ 80 %, au moins 60 % des piliers d'accord et aucun contre.
- **Moyenne** : couverture ≥ 60 % et au moins 40 % des piliers d'accord.
- **Faible** : dans les autres cas.

**Alerte résultats** : si la prochaine publication (`calendarEvents`) tombe dans moins de 10 jours, un bandeau signale une forte volatilité possible.

## Données et cache

| Donnée | Source | Cache serveur |
|---|---|---|
| Bougies (titre, indice, VIX) | Yahoo v8 chart | 15 s en intraday, 10 min en journalier |
| Fondamentaux + dynamique | Yahoo v10 quoteSummary (cookie + crumb). Modules : `financialData, defaultKeyStatistics, summaryDetail, recommendationTrend, fundProfile, assetProfile, price, earningsTrend, upgradeDowngradeHistory, netSharePurchaseActivity, calendarEvents, earningsHistory` | 6 h |
| Actualité société | Yahoo search + Google Actualités FR / EN | 10 min |
| Actualité mondiale | Google Actualités, 6 requêtes | 15 min |

Les sources Yahoo ne sont pas officielles et leur format peut changer. Un module vide renvoie `{}`, que la fonction `raw()` convertit en `null`.

## Hall of Targets

La page `#/hall-of-targets-v2` applique cet algorithme à l'univers S&P 500, Nasdaq 100, Dow Jones et STOXX 600 (~1 100 valeurs), en deux étages.

```
 ~1 100 valeurs ──► NOTE RAPIDE (toutes)                         ──► classement, carte des secteurs
                     facteurs : tendance, analystes,
                     valorisation, croissance (profil)
                     + 15 % contexte de marché de la zone
                     + garde-fou : « fort » si ≥ 3 facteurs
                       connus et ≥ 60 % dans le même sens
                          │
                          ▼  100 meilleures + 25 plus mauvaises du périmètre automatiquement,
                          ▼  puis « Analyser N de plus »
                     ANALYSE COMPLÈTE (même buildPillars que le panneau Trading,
                     technique sur bougies journalières, horizon Swing ou Long terme)
                          │
                          ▼
                     NOTE FINALE = note complète si disponible, sinon note rapide
                     → convictions, pièges, révisions en hausse, résultats imminents, ventes confirmées
```

| Élément | Fichier |
|---|---|
| Note rapide v2, climat, synthèse d'une analyse, pièges, export CSV | [src/app/core/targets-v2.ts](../src/app/core/targets-v2.ts) |
| Facteurs de la note rapide | [src/app/core/targets.ts](../src/app/core/targets.ts) |
| File d'analyse complète (3 en parallèle, résultats gardés pendant la session) | [src/app/services/deep-analysis.ts](../src/app/services/deep-analysis.ts) |
| Page | [src/app/pages/targets-v2/](../src/app/pages/targets-v2/) |
| Assemblage commun des piliers | `buildPillars` dans [analysis.ts](../src/app/core/analysis.ts) |

**Climat de marché par zone** : le pilier « Contexte mondial » est calculé avec le S&P 500 pour l'Amérique du Nord et le STOXX 600 pour l'Europe. Il est ensuite qualifié par `regimeOf` :

| Note | Climat |
|---|---|
| > 0,35 | Porteur |
| > 0,1 | Favorable |
| −0,1 … +0,1 | Neutre |
| ≥ −0,35 | Prudence |
| < −0,35 | Tempête |

Si la case « Contexte de marché » est cochée, la note rapide vaut `0,85 × facteurs + 0,15 × climat de la zone`.

**Sections** :

- **Meilleures convictions** : valeurs analysées en profondeur, avec une note > 0,1 et une confiance au moins moyenne.
- **Pièges potentiels** : note rapide ≥ 0,2 (60/100), alors que l'actualité ou la dynamique est ≤ −0,15, ou que la note complète est inférieure d'au moins 0,3 (15 points).
- **Révisions en hausse** : pilier dynamique ≥ 0,4.
- **Résultats imminents** : publication dans moins de 10 jours, pour toutes les valeurs affichées (date issue des cotations groupées, `earningsTimestampStart`).
- **Ventes confirmées** : note < −0,1, confiance au moins moyenne.
- **Carte des secteurs** : note finale moyenne par secteur et par région.

**Tri par note finale** : les valeurs analysées en profondeur passent en premier. Leur note est plus prudente, car elle intègre plus de signaux, et n'est pas directement comparable à une note rapide.

## Limites connues

- **Notation par mots-clés** : elle ne saisit ni l'ironie ni le contexte. « BofA cuts target to EUR 500, keeps Buy rating » est compté comme négatif. Les titres « pièges à clics » (« If a market crash is coming… ») pèsent aussi.
- Un titre peut citer la société sans la concerner directement (articles généraux sur le marché).
- Les seuils fondamentaux sont absolus : un PER de 35 est normal dans la tech et cher dans la banque.
- La dynamique est pauvre hors des États-Unis : pas d'historique de recommandations, ni de données sur les initiés ou le découvert pour la plupart des valeurs européennes.
- Aucun backtest : les poids et les seuils sont des choix raisonnés, pas des valeurs optimisées.
- Le **Hall of Targets** n'analyse en profondeur que les valeurs demandées : environ 1 s par valeur, 3 en parallèle. Les autres n'ont que la note rapide.
- L'actualité des petites valeurs européennes est souvent trop maigre pour être notée : le pilier vaut alors « n.d. ».

## Pistes d'évolution

1. **Notation de l'actualité par une IA** (API Claude), à la place ou en complément du lexique. Elle comprendrait le sens réel du titre et le lien avec la société. Il faut une clé API, et cela a un coût par appel : à mettre en cache par titre.
2. **Fondamentaux comparés au secteur** : percentiles calculés sur l'univers du Hall of Targets, qui contient déjà les secteurs.
3. **Backtest** : rejouer le score sur l'historique (techniques et tendance au moins) pour calibrer les poids et les seuils.
4. **Hall of Targets** : garder les analyses complètes entre deux sessions (fichier côté serveur), pour ne pas tout relancer à chaque visite ; analyse planifiée chaque nuit du top 100.
5. **Régime de marché** : rendre la pondération dépendante du VIX, par exemple plus de poids au contexte quand VIX > 30.
6. Enrichir le lexique à partir des faux positifs constatés. Chaque correction doit s'accompagner d'un cas dans `sentiment.spec.ts`.

### Pour faire évoluer l'algorithme

- **Nouveau pilier** : ajouter son identifiant à `PillarId`, ses poids dans les 3 horizons de `WEIGHTS`, sa fonction dans `analysis.ts`, puis l'appeler dans `pillars` ([analysis-panel.ts](../src/app/shared/analysis-panel.ts)). Écrire un test.
- **Nouvelle donnée Yahoo** : ajouter le module à `MODULES` et le champ à `momentumData` ou au retour de `getFundamentals`, puis déclarer le champ optionnel dans l'interface `Fundamentals`.
- **Lexique** : `PHRASES` pour les expressions, `WORDS` pour les racines, dans `sentiment.ts`. Une racine courte doit être en mot entier (`!`) si elle peut figurer dans un autre mot.
- Vérifier avec `npm test` et mettre à jour ce document.
