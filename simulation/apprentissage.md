# Apprentissage de la simulation : ce qui prédit vraiment la performance

Photos d'analyse : **9** séance(s) (du 2026-12-04 au 2026-12-17), dans `simulation/analyses/` (toutes les actions, notes complètes, piliers, sous-notes, note rapide et ses facteurs, pièges). Mesures recalculées à chaque `npm run simulation` avec les cours connus depuis ; données brutes dans `apprentissage.json`.

## Pistes d'amélioration

- Pas encore assez de recul : 0 séance(s) évaluable(s) à 20 séances, il en faut au moins 20 pour conclure.

## Pouvoir prédictif de chaque indicateur

Corrélation de rang (Spearman) entre l'indicateur et la performance des séances suivantes, calculée par zone et par séance, puis moyennée. Au-delà de +0,03 c'est déjà utile en bourse ; |t| ≥ 2 : peu probablement dû au hasard ; « > 0 » : part des séances où elle est positive.

| Indicateur | 1 séance (corr. · t · > 0) | 5 séances (corr. · t · > 0) | 20 séances (corr. · t · > 0) | 60 séances (corr. · t · > 0) |
|---|---|---|---|---|
| Note complète (synthèse) | −0.017 · -0,5 · 44 % | +0.024 · 1,1 · 60 % | — | — |
| Note rapide du Hall of Targets | −0.043 · -1,3 · 38 % | −0.055 · -2,1 · 20 % | — | — |
| Pilier technique | +0.001 · 0,0 · 56 % | +0.089 · 3,1 · 90 % | — | — |
| Pilier tendance de fond | −0.037 · -0,7 · 44 % | +0.013 · 0,4 · 70 % | — | — |
| Pilier fondamentaux | −0.000 · -0,0 · 50 % | −0.111 · -2,8 · 20 % | — | — |
| Pilier consensus analystes | +0.033 · 0,5 · 50 % | +0.048 · 1,1 · 50 % | — | — |
| Pilier dynamique (révisions, initiés) | −0.007 · -0,3 · 50 % | −0.066 · -2,1 · 20 % | — | — |
| Pilier actualité | +0.036 · 1,8 · 69 % | +0.005 · 0,3 · 60 % | — | — |
| Pilier contexte de marché | −0.018 · -0,7 · 50 % | +0.034 · 2,2 · 80 % | — | — |
| Pilier Congrès américain | +0.044 · 1,4 · 63 % | +0.096 · 2,6 · 80 % | — | — |
| Note rapide : tendance | −0.028 · -0,6 · 44 % | −0.014 · -0,5 · 40 % | — | — |
| Note rapide : analystes | +0.020 · 0,5 · 50 % | +0.095 · 3,7 · 90 % | — | — |
| Note rapide : valorisation | −0.023 · -0,7 · 44 % | −0.186 · -6,7 · 0 % | — | — |
| Note rapide : croissance | −0.012 · -0,5 · 44 % | +0.028 · 1,6 · 80 % | — | — |
| Technique : moyennes mobiles | −0.013 · -0,3 · 56 % | +0.089 · 2,5 · 90 % | — | — |
| Technique : oscillateurs | +0.033 · 1,0 · 63 % | +0.064 · 2,2 · 80 % | — | — |
| Fondamentaux : valorisation | +0.004 · 0,1 · 56 % | −0.150 · -6,6 · 0 % | — | — |
| Fondamentaux : croissance | +0.004 · 0,1 · 50 % | −0.015 · -0,3 · 50 % | — | — |
| Fondamentaux : rentabilité | +0.010 · 0,4 · 56 % | −0.028 · -0,8 · 40 % | — | — |
| Fondamentaux : santé financière | −0.018 · -0,5 · 44 % | −0.043 · -1,1 · 40 % | — | — |
| Couverture des données | −0.030 · -2,6 · 25 % | +0.001 · 0,2 · 40 % | — | — |

Séances évaluables : 8 à 1 séance · 5 à 5 séances · 0 à 20 séances · 0 à 60 séances.

## Note complète par quintile

Surperformance moyenne par rapport à la moyenne de la zone, du quintile le moins bien noté (Q1) au mieux noté (Q5). Une notation utile monte de Q1 à Q5.

| Horizon | Q1 | Q2 | Q3 | Q4 | Q5 | Q5 − Q1 |
|---|---|---|---|---|---|---|
| 1 séance | +0,03 % | −0,02 % | +0,07 % | +0,01 % | −0,09 % | −0,11 % |
| 5 séances | +0,18 % | −0,14 % | +0,14 % | −0,02 % | −0,16 % | −0,34 % |
| 20 séances | — | — | — | — | — | — |
| 60 séances | — | — | — | — | — | — |

## Groupes d'actions

Surperformance moyenne par rapport à la zone (même séance, même horizon) ; « > 0 » : part des cas où le groupe bat sa zone.

| Groupe | 1 séance (moy. · > 0 · n) | 5 séances (moy. · > 0 · n) | 20 séances (moy. · > 0 · n) | 60 séances (moy. · > 0 · n) |
|---|---|---|---|---|
| Meilleures convictions (top 10) | −0,07 % · 50 % · 160 | +0,21 % · 51 % · 98 | — | — |
| Toutes les notes à l'achat (> 55/100, confiance au moins moyenne) | −0,02 % · 51 % · 4529 | −0,00 % · 50 % · 3189 | — | — |
| Ventes confirmées (< 45/100, confiance au moins moyenne) | +0,03 % · 50 % · 1704 | +0,44 % · 47 % · 835 | — | — |
| Pièges potentiels | −0,07 % · 50 % · 1997 | −0,27 % · 46 % · 1199 | — | — |
| Note rapide ≥ 60/100 sans piège | −0,05 % · 50 % · 3283 | −0,25 % · 47 % · 2307 | — | — |

## Règles de vente

Performance de l'action après le signal : une vente est utile si l'action baisse ensuite ; garder malgré une chute est utile si elle remonte.

| Règles | Horizon | Vendues : perf. après vente (moy. · hausse · n) | Gardées sous alerte (moy. · hausse · n) |
|---|---|---|---|
| Règles actuelles | 1 séance | −0,82 % · 30 % · 10 | +0,77 % · 100 % · 1 |
| Règles actuelles | 5 séances | +0,27 % · 100 % · 2 | +2,21 % · 100 % · 1 |
| Règles actuelles | 20 séances | — | — |
| Règles actuelles | 60 séances | — | — |
| Nouvelles règles | 1 séance | −1,16 % · 33 % · 6 | −0,69 % · 36 % · 14 |
| Nouvelles règles | 5 séances | — | +0,27 % · 100 % · 2 |
| Nouvelles règles | 20 séances | — | — |
| Nouvelles règles | 60 séances | — | — |

## Lignes vendues : piliers à l'achat → à la vente

| Règles | Action | Achat → vente | Perf. | Raison | Piliers qui ont le plus baissé |
|---|---|---|---|---|---|
| Règles actuelles | **CBOE** | 2026-12-06 → 2026-12-14 | −1,05 % | Piège potentiel : actualité négative | — |
| Règles actuelles | **NUE** | 2026-12-06 → 2026-12-10 | −7,74 % | Piège potentiel : analyse complète bien moins bonne | — |
| Règles actuelles | **A** | 2026-12-06 → 2026-12-11 | −4,69 % | Piège potentiel : analyse complète bien moins bonne | — |
| Règles actuelles | **GALD.SW** | 2026-12-06 → 2026-12-17 | −8,68 % | Piège potentiel : actualité négative | — |
| Règles actuelles | **EUROB.AT** | 2026-12-06 → 2026-12-16 | −4,90 % | Piège potentiel : analyse complète bien moins bonne | — |
| Règles actuelles | **VZN.SW** | 2026-12-07 → 2026-12-10 | −1,00 % | Piège potentiel : actualité négative | technical -0,32 · news -0,28 · macro -0,21 |
| Règles actuelles | **VTRS** | 2026-12-08 → 2026-12-16 | −5,84 % | Piège potentiel : actualité négative | news -0,75 · technical -0,68 · macro -0,31 |
| Règles actuelles | **URI** | 2026-12-09 → 2026-12-11 | −9,43 % | Piège potentiel : analyse complète bien moins bonne | technical -1,06 · trend -0,65 · news -0,41 |
| Règles actuelles | **HAS** | 2026-12-09 → 2026-12-14 | −1,81 % | Piège potentiel : actualité négative | macro -0,27 · technical -0,20 · news -0,17 |
| Règles actuelles | **SHELL.AS** | 2026-12-09 → 2026-12-11 | −5,91 % | Piège potentiel : actualité négative | technical -0,85 · trend -0,55 · news -0,52 |
| Règles actuelles | **ETE.AT** | 2026-12-10 → 2026-12-11 | −4,61 % | Piège potentiel : analyse complète bien moins bonne | technical -0,95 · trend -0,48 · news -0,12 |
| Règles actuelles | **RCL** | 2026-12-11 → 2026-12-14 | −4,30 % | Piège potentiel : analyse complète bien moins bonne | technical -0,65 · news -0,34 · trend -0,17 |
| Nouvelles règles | **NUE** | 2026-12-06 → 2026-12-11 | −8,60 % | Stop initial (−8,6 %, 2,5 × volatilité) et note 58/100 | — |
| Nouvelles règles | **ROP** | 2026-12-06 → 2026-12-16 | −9,07 % | Stop initial (−9,1 %, 2,5 × volatilité) et note 57/100 | — |
| Nouvelles règles | **EUROB.AT** | 2026-12-06 → 2026-12-17 | −2,12 % | Piège potentiel : analyse complète bien moins bonne, confirmé sur 2 passages | — |
| Nouvelles règles | **URI** | 2026-12-09 → 2026-12-14 | −11,84 % | Stop initial (−11,8 %, 2,5 × volatilité) et note 54/100 | technical -1,11 · trend -0,72 · news -0,45 |
| Nouvelles règles | **SHELL.AS** | 2026-12-09 → 2026-12-11 | −5,91 % | Stop initial (−5,9 %, 2,5 × volatilité) et note 59/100 | technical -0,85 · trend -0,55 · news -0,52 |
| Nouvelles règles | **ETE.AT** | 2026-12-10 → 2026-12-14 | −8,15 % | Piège potentiel : analyse complète bien moins bonne, confirmé sur 2 passages | technical -0,95 · trend -0,48 · news -0,02 |
| Nouvelles règles | **RCL** | 2026-12-11 → 2026-12-16 | −6,77 % | Piège potentiel : analyse complète bien moins bonne, confirmé sur 2 passages | technical -0,86 · trend -0,48 · news -0,39 |

_Corrélations sur les cours de clôture (Yahoo Finance), sans frais. Les performances passées ne préjugent pas des performances futures._
