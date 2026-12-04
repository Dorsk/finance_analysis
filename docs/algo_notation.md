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

**Collecte (serveur)** : jusqu'à 200 titres dédoublonnés (même dépêche reprise par plusieurs médias = un seul titre). Uniquement des flux publics prévus pour être repris, jamais de récupération sur des sites qui l'interdisent (TradingView l'interdit dans ses conditions) :

| Source | Accès | Type |
|---|---|---|
| Yahoo Finance | recherche par symbole + flux RSS par symbole | presse |
| Seeking Alpha | flux RSS par symbole (valeurs américaines) | presse / analyses |
| Reuters | Google Actualités `"<nom>" site:reuters.com when:7d` (pas de flux public) | presse |
| Google Actualités | `"<nom>" when:7d` (FR) et `"<nom>" stock OR shares when:7d` (EN) | presse |
| GlobeNewswire, Business Wire | Google Actualités sur ces sites (14 j) + flux RSS Business Wire filtré sur le nom | **communiqués** |
| Invezz | flux RSS FR et EN filtrés sur le nom | presse |

Chaque titre porte sa `source` et son type `kind` : `pr` si le diffuseur est une agence de communiqués (GlobeNewswire, Business Wire, PR Newswire, Accesswire, EQS…), sinon `press`.

Le nom est raccourci pour la recherche (« LVMH Moët Hennessy - Louis Vuitton, Société Européenne » devient « LVMH Moët Hennessy »), sans forme juridique (Inc., SA, SE, plc…). Pour vérifier qu'un titre parle de la société (`subjectOf`, `mentions`), toutes les parties du nom comptent (LVMH Moët Hennessy, Louis Vuitton), plus le premier mot du nom principal et le symbole.

**Notation d'un titre (`scoreHeadline`)** :

1. Normalisation : minuscules, sans accents.
2. Lexique pondéré, français et anglais. Les **expressions** passent d'abord (`beats estimates` +1,4, `hausse des taux` −0,6, `relève ses objectifs` +1,5, `profit warning` −1,6…), puis les **racines** (`plung*` −1,5, `chute*` −1,2, `upgrad*` +1,5…). Un terme reconnu est retiré du texte, pour ne pas compter deux fois les mots d'une expression.
3. Un `!` final dans le lexique impose le mot entier : `wars?!` ne doit pas reconnaître « Warner », `miss(?:es|ed|ing)?!` ne doit pas reconnaître « mission ».
4. Une **négation** (not, no, without, pas, sans, aucun…) placée au plus 2 mots avant inverse le terme, à moitié de son poids.
5. Note du titre = `tanh(somme / 1,5)`.

**Agrégat (`summarize`)** :

Objectif : une note **juste et justifiée**, sans emballement. Chaque titre reçoit un **poids de crédibilité** (`credibility`) :

| Cas | Poids | Pourquoi |
|---|---:|---|
| Article de presse qui cite la société | 1 | référence |
| **Communiqué** de la société (GlobeNewswire, Business Wire…) | **½** (`PR_WEIGHT`) | écrit par la société, presque toujours positif |
| Communiqué qui ne la cite qu'au passage (étude de marché citant « Apple, Google… ») | ¼ | ne la concerne pas vraiment |
| Titre société qui ne cite ni la société ni son symbole | ½ (`OFF_TOPIC_WEIGHT`) | article général sur le marché |
| **Opinion ou accroche** : question, « 3 actions à acheter », « should you buy », « I'd buy », « my downgrade », « here's why », « could / might »… | ½ (`OPINION_WEIGHT`), cumulable | avis d'auteur ou piège à clics, pas une information |

Puis :

- Moyenne pondérée par crédibilité × fraîcheur (demi-vie **48 h** pour la société, **24 h** pour le monde). Les titres neutres comptent pour moitié dans le dénominateur.
- Le résultat est multiplié par 2 (les titres neutres tassent la moyenne), puis borné à ±1 : c'est la **note brute**.
- **Rappel vers 0 quand les preuves sont minces** : note = brute × n / (n + 3), où n est la somme des poids des titres non neutres (`SHRINK` = 3). Avec 3 titres utiles, la note est divisée par 2 ; avec 30, elle garde 91 %.
- Il faut au moins **3 titres non neutres**, sinon la note est `null`.
- Le détail du pilier affiche les sources, le nombre de communiqués, d'accroches et de titres hors sujet minorés, la note brute et la solidité des preuves, puis les 8 titres les plus marquants (intensité × crédibilité, divisée par 1 + âge en jours), avec la raison d'un poids réduit.
- Les étiquettes des titres indiquent un **ton** (Positif / Négatif / Neutre), pas une recommandation.

### 7. Contexte mondial : climat de marché (`macroPillar`)

Ce pilier répond à une question : **le marché est-il porteur ou dangereux en ce moment ?** Il est commun à toutes les actions d'une même zone. Il ne change donc pas leur classement, mais il décale toutes leurs notes vers le haut ou vers le bas.

**Où il sert :**

| Endroit | Indice de référence | Participation | Poids |
|---|---|---|---|
| Panneau Analyse (Trading) | indice de la place de cotation (`benchmarkFor` : CAC 40, DAX, S&P 500…) | non (univers non chargé) | ~10 % en swing (`WEIGHTS`) |
| Hall of Targets, cartes « climat » | S&P 500 (Amérique du Nord), STOXX 600 (Europe) | oui | — |
| Hall of Targets, note rapide | idem, par zone | oui | 15 % (`CONTEXT_WEIGHT`) |
| Hall of Targets, analyse complète | indice de la place de cotation | oui, celle de la zone de la valeur | ~10 % en swing |

**Trois familles de marché, qui comptent chacune autant**, quel que soit leur nombre de signaux. La note « marché » est la moyenne des familles disponibles.

| Famille | Signal | Calcul de la note (bornée à ±1) | Lecture |
|---|---|---|---|
| **Peur** | VIX | < 15 : +1 · < 20 : +0,5 · < 25 : 0 · < 30 : −0,5 · au-delà : −1 | volatilité attendue sur le S&P 500 |
| | VIX comparé à sa moyenne 20 j | −(VIX / moyenne − 1) / 25 % | la peur recule (positif) ou monte (négatif) |
| **Tendance de l'indice** | Indice / MM 200 j | écart / 6 % | **gradué** : +0,6 % ≈ +0,1 ; +6 % ou plus = +1 |
| | Indice / MM 50 j | écart / 4 % | tendance de moyen terme |
| | Indice sur 1 mois | perf. / 5 % | élan récent |
| | Indice vs plus haut 52 semaines | 0,5 + écart / 10 % | au sommet : +0,5 · −5 % : 0 · −10 % (correction) : −0,5 · −15 % : −1 |
| **Participation** | Part des actions au-dessus de leur MM 200 j | (part − 50 %) / 25 % | 75 % : +1 · 50 % : 0 · 25 % : −1 ; la hausse est-elle large ou portée par quelques géants ? |
| | Part des actions au-dessus de leur MM 50 j | idem | participation à court terme |

La participation (`breadthOf`) est calculée sur tout l'univers de la zone (S&P 500, Nasdaq 100, Dow Jones pour l'Amérique du Nord ; STOXX 600 pour l'Europe), à partir des moyennes mobiles fournies par les cotations groupées. Elle ne coûte aucun appel supplémentaire. Il faut au moins 20 actions.

**Actualité mondiale** : environ 220 titres de médias financiers (Reuters via Google Actualités, CNBC, MarketWatch, France 24 / AFP, Invezz FR et EN, Investing.com FR, ABC Bourse, recherche Fed / BCE), communiqués exclus. Notation `summarize` avec une demi-vie de 24 h et les mêmes garde-fous que l'actualité société (pilier 6).

**Note du pilier** = 0,65 × marché + 0,35 × actualité mondiale. Le marché, mesuré, compte plus que l'actualité, interprétée. Si l'un des deux manque, l'autre est utilisé seul.

**Climat affiché** (`regimeOf`) :

| Note | Climat |
|---|---|
| > 0,35 | Porteur |
| > 0,1 | Favorable |
| −0,1 … +0,1 | Neutre |
| ≥ −0,35 | Prudence |
| < −0,35 | Tempête |

**Exemple : Amérique du Nord, 1er décembre 2026**

| Famille | Signaux | Note de la famille |
|---|---|---|
| Peur | VIX 19,3 → +0,50 ; 19 % sous sa moyenne 20 j → +0,76 | +0,63 |
| Tendance | S&P 500 +0,6 % au-dessus de sa MM 200 → +0,10 ; −2,4 % sous sa MM 50 → −0,59 ; −2,3 % sur 1 mois → −0,46 ; −5,6 % sous son plus haut → −0,06 | −0,25 |
| Participation | 57 % au-dessus de leur MM 200 → +0,26 ; 62 % au-dessus de leur MM 50 → +0,46 | +0,36 |
| **Marché** | moyenne des 3 familles | **+0,25** |

Note = 0,65 × 0,25 + 0,35 × 0,28 (actualité) = **+0,26 → Favorable**. Les cartes du Hall of Targets affichent tout ce détail.

**Limites :**

- **Le VIX sert aux deux zones.** Son équivalent européen (VSTOXX) n'est pas disponible sur Yahoo.
- Il n'y a que deux zones : Amérique du Nord et Europe. Une action asiatique utilise son indice local, mais sans participation.
- Ce sont des données journalières : le climat ne voit pas un krach en cours de séance avant la clôture.
- Les seuils (6 %, 4 %, 25 %…) sont des choix raisonnés, pas optimisés par backtest.

### 8. Qualité du fonds (`fundPillar`, ETF)

Frais courants, encours, volume échangé par jour, rendement annualisé sur 3 ans. Il faut au moins 2 signaux.

### 9. Congrès américain (`congressPillar`, `congress.ts`)

Opérations boursières déclarées par les élus du Congrès (STOCK Act : déclaration sous 45 jours, montants par tranches).
**Actions américaines seulement** (symbole sans suffixe de place) : les valeurs européennes n'ont pas ce pilier.

- **Source** : données ouvertes de [CapitolStockWatch.com](https://www.capitolstockwatch.com) (licence CC BY 4.0, source à citer),
  Chambre et Sénat, tirées des déclarations officielles. Le serveur relit le fichier toutes les 3 heures (`server/congress.mjs`) ;
  en cas d'échec, la dernière version reste servie. Les opérations datées après leur déclaration ou dans le futur sont écartées.
- **Opérations retenues** : actions (pas d'options ni d'obligations), achats et ventes réalisés dans les **90 derniers jours**.
- **Poids d'une opération** = taille × fraîcheur : taille = 1 + log10(milieu de tranche / 8 000 $), soit 1 pour la tranche
  1 001–15 000 $ et environ 3 pour 0,5–1 M$ ; fraîcheur = 1 / (1 + âge en jours / 45).
- **Solde** = (achats − ventes) / (achats + ventes), pondérés. Un solde vendeur compte **pour moitié** : les ventes ont souvent
  des raisons personnelles (impôts, diversification, achat immobilier).
- **Rappel vers 0** : × n / (n + 2), n = nombre d'élus différents. Un seul élu acheteur donne au plus +0,33 ; quatre, +0,67.
- **Pilier facultatif** : sans opération récente, il est ignoré **sans réduire la couverture** (absence d'événement, pas
  donnée manquante).
- **Pourquoi un petit poids** : les élus battaient nettement le marché dans les années 1990 (Ziobrowski et al., 2004), mais les
  études récentes ne trouvent pas de surperformance moyenne (Eggers & Hainmueller, 2013 ; Belmont et al., 2022). Le délai de
  déclaration (médiane d'environ 3 semaines) retire aussi une partie du signal.
- **Page Congrès US** (`pages/congress`) : synthèse de la période, actions les plus achetées et vendues, élus les plus actifs,
  journal des déclarations avec lien vers le document officiel. Le Hall of Targets propose le filtre « Achetées par le Congrès »
  et le repère « congrès » (solde acheteur sur 90 jours).
- **Meilleurs traders** (page Congrès US, `getLeaders` dans `server/congress.mjs`) : achats d'actions des 12 derniers mois
  valorisés au dernier cours (clôture du jour de l'opération, ou de la séance suivante), au milieu de la tranche déclarée,
  comparés au S&P 500 acheté aux mêmes dates pour les mêmes montants. Au moins 5 achats valorisés. Classement par plus-value
  estimée ($), performance moyenne pondérée (%) ou écart avec le S&P 500. Hypothèse : chaque achat est conservé jusqu'à
  aujourd'hui (les reventes ne sont pas rapprochées). Calcul en arrière-plan sur le serveur, refait au plus toutes les 6 heures
  (un historique de cours par action achetée, environ 500).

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
| Congrès américain | 0,02 | 0,05 | 0,05 |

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
- **Couverture** : somme des poids des piliers disponibles / somme des poids des piliers attendus. Un pilier facultatif
  sans note (Congrès américain sans opération récente) n'est pas attendu.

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
| Actualité société | Yahoo (recherche + RSS), Seeking Alpha, Reuters, Google Actualités FR / EN, communiqués, Invezz | 10 min (flux globaux : 15 min) |
| Actualité mondiale | 8 médias financiers (voir pilier 7) | 15 min |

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
                     → convictions, meilleurs potentiels, pièges, révisions en hausse, résultats imminents, ventes confirmées
```

| Élément | Fichier |
|---|---|
| Note rapide v2, climat, synthèse d'une analyse, pièges, export CSV | [src/app/core/targets-v2.ts](../src/app/core/targets-v2.ts) |
| Facteurs de la note rapide | [src/app/core/targets.ts](../src/app/core/targets.ts) |
| File d'analyse complète (3 en parallèle, résultats gardés pendant la session) | [src/app/services/deep-analysis.ts](../src/app/services/deep-analysis.ts) |
| Page | [src/app/pages/targets-v2/](../src/app/pages/targets-v2/) |
| Assemblage commun des piliers | `buildPillars` dans [analysis.ts](../src/app/core/analysis.ts) |

**Climat de marché par zone** : le pilier « Contexte mondial » (voir pilier 7, avec la participation de chaque zone), calculé avec le S&P 500 pour l'Amérique du Nord et le STOXX 600 pour l'Europe, puis qualifié de Porteur à Tempête. Les cartes affichent chaque signal, sa note, la note de chaque famille et le calcul final.

Si la case « Contexte de marché » est cochée, la note rapide vaut `0,85 × facteurs + 0,15 × climat de la zone`.

**Sections** :

- **Meilleures convictions** : valeurs analysées en profondeur, avec une note > 0,1 et une confiance au moins moyenne.
- **Pièges potentiels** : note rapide ≥ 0,2 (60/100), alors que l'actualité ou la dynamique est ≤ −0,15, ou que la note complète est inférieure d'au moins 0,3 (15 points).
- **Meilleurs potentiels** (à droite de l'actualité mondiale, pendant des pièges) : note complète ≥ 0,2 (60/100) avec une confiance Élevée ou Moyenne, ni actualité ni dynamique ≤ −0,15, et au moins un appui : actualité ou dynamique ≥ +0,15, note complète supérieure d'au moins 0,3 à la note rapide, ou note rapide elle aussi ≥ 0,2 (« confirmé »). Classés par note finale.
- **Révisions en hausse** : pilier dynamique ≥ 0,4.
- **Résultats imminents** : publication dans moins de 10 jours, pour toutes les valeurs affichées (date issue des cotations groupées, `earningsTimestampStart`).
- **Ventes confirmées** : note < −0,1, confiance au moins moyenne.
- **Carte des secteurs** : note finale moyenne par secteur et par région.

**Tri par note finale** : les valeurs analysées en profondeur passent en premier. Leur note est plus prudente, car elle intègre plus de signaux, et n'est pas directement comparable à une note rapide.

## Limites connues

- **Notation par mots-clés** : elle ne saisit ni l'ironie ni le contexte. « BofA cuts target to EUR 500, keeps Buy rating » est compté comme négatif. Les accroches et les communiqués sont minorés, pas exclus.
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
