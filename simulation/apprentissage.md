# Apprentissage de la simulation : ce qui prédit vraiment la performance

Photos d'analyse : **8** séance(s) (du 2026-12-04 au 2026-12-16), dans `simulation/analyses/` (toutes les actions, notes complètes, piliers, sous-notes, note rapide et ses facteurs, pièges). Mesures recalculées à chaque `npm run simulation` avec les cours connus depuis ; données brutes dans `apprentissage.json`.

## Pistes d'amélioration

- Pas encore assez de recul : 0 séance(s) évaluable(s) à 20 séances, il en faut au moins 20 pour conclure.

## Pouvoir prédictif de chaque indicateur

Corrélation de rang (Spearman) entre l'indicateur et la performance des séances suivantes, calculée par zone et par séance, puis moyennée. Au-delà de +0,03 c'est déjà utile en bourse ; |t| ≥ 2 : peu probablement dû au hasard ; « > 0 » : part des séances où elle est positive.

| Indicateur | 1 séance (corr. · t · > 0) | 5 séances (corr. · t · > 0) | 20 séances (corr. · t · > 0) | 60 séances (corr. · t · > 0) |
|---|---|---|---|---|
| Note complète (synthèse) | +0.012 · 0,4 · 50 % | +0.051 · 2,6 · 75 % | — | — |
| Note rapide du Hall of Targets | −0.016 · -0,5 · 43 % | −0.034 · -1,2 · 25 % | — | — |
| Pilier technique | +0.033 · 1,0 · 64 % | +0.122 · 5,9 · 100 % | — | — |
| Pilier tendance de fond | +0.014 · 0,3 · 50 % | +0.057 · 2,7 · 75 % | — | — |
| Pilier fondamentaux | −0.039 · -1,1 · 43 % | −0.147 · -4,3 · 0 % | — | — |
| Pilier consensus analystes | −0.021 · -0,4 · 43 % | −0.008 · -0,4 · 38 % | — | — |
| Pilier dynamique (révisions, initiés) | −0.026 · -1,1 · 43 % | −0.093 · -3,2 · 13 % | — | — |
| Pilier actualité | +0.045 · 2,1 · 71 % | +0.023 · 1,3 · 75 % | — | — |
| Pilier contexte de marché | −0.014 · -0,4 · 57 % | +0.028 · 1,5 · 75 % | — | — |
| Pilier Congrès américain | +0.030 · 0,9 · 57 % | +0.059 · 2,5 · 75 % | — | — |
| Note rapide : tendance | +0.016 · 0,4 · 50 % | +0.020 · 0,9 · 63 % | — | — |
| Note rapide : analystes | −0.008 · -0,2 · 43 % | +0.064 · 4,2 · 88 % | — | — |
| Note rapide : valorisation | −0.038 · -1,2 · 36 % | −0.180 · -5,8 · 0 % | — | — |
| Note rapide : croissance | −0.018 · -0,7 · 43 % | +0.011 · 1,7 · 75 % | — | — |
| Technique : moyennes mobiles | +0.028 · 0,8 · 64 % | +0.131 · 5,6 · 100 % | — | — |
| Technique : oscillateurs | +0.022 · 0,7 · 64 % | +0.048 · 1,5 · 75 % | — | — |
| Fondamentaux : valorisation | −0.011 · -0,4 · 50 % | −0.147 · -5,3 · 0 % | — | — |
| Fondamentaux : croissance | −0.030 · -0,8 · 43 % | −0.064 · -1,6 · 38 % | — | — |
| Fondamentaux : rentabilité | −0.003 · -0,1 · 50 % | −0.031 · -0,8 · 38 % | — | — |
| Fondamentaux : santé financière | −0.043 · -1,2 · 36 % | −0.083 · -2,3 · 25 % | — | — |
| Couverture des données | −0.025 · -2,0 · 29 % | +0.002 · 0,4 · 50 % | — | — |

Séances évaluables : 7 à 1 séance · 4 à 5 séances · 0 à 20 séances · 0 à 60 séances.

## Note complète par quintile

Surperformance moyenne par rapport à la moyenne de la zone, du quintile le moins bien noté (Q1) au mieux noté (Q5). Une notation utile monte de Q1 à Q5.

| Horizon | Q1 | Q2 | Q3 | Q4 | Q5 | Q5 − Q1 |
|---|---|---|---|---|---|---|
| 1 séance | +0,00 % | −0,07 % | +0,02 % | +0,06 % | −0,01 % | −0,01 % |
| 5 séances | +0,09 % | −0,42 % | +0,11 % | +0,27 % | −0,05 % | −0,14 % |
| 20 séances | — | — | — | — | — | — |
| 60 séances | — | — | — | — | — | — |

## Groupes d'actions

Surperformance moyenne par rapport à la zone (même séance, même horizon) ; « > 0 » : part des cas où le groupe bat sa zone.

| Groupe | 1 séance (moy. · > 0 · n) | 5 séances (moy. · > 0 · n) | 20 séances (moy. · > 0 · n) | 60 séances (moy. · > 0 · n) |
|---|---|---|---|---|
| Meilleures convictions (top 10) | −0,11 % · 50 % · 140 | +0,34 % · 55 % · 80 | — | — |
| Toutes les notes à l'achat (> 55/100, confiance au moins moyenne) | +0,02 % · 52 % · 4148 | +0,11 % · 52 % · 2713 | — | — |
| Ventes confirmées (< 45/100, confiance au moins moyenne) | +0,01 % · 50 % · 1376 | +0,20 % · 48 % · 564 | — | — |
| Pièges potentiels | −0,04 % · 51 % · 1761 | −0,10 % · 48 % · 961 | — | — |
| Note rapide ≥ 60/100 sans piège | −0,00 % · 51 % · 2987 | −0,16 % · 48 % · 1953 | — | — |

## Règles de vente

Performance de l'action après le signal : une vente est utile si l'action baisse ensuite ; garder malgré une chute est utile si elle remonte.

| Règles | Horizon | Vendues : perf. après vente (moy. · hausse · n) | Gardées sous alerte (moy. · hausse · n) |
|---|---|---|---|
| Règles actuelles | 1 séance | −1,09 % · 22 % · 9 | +0,77 % · 100 % · 1 |
| Règles actuelles | 5 séances | — | — |
| Règles actuelles | 20 séances | — | — |
| Règles actuelles | 60 séances | — | — |
| Nouvelles règles | 1 séance | −1,82 % · 0 % · 4 | −1,35 % · 20 % · 10 |
| Nouvelles règles | 5 séances | — | — |
| Nouvelles règles | 20 séances | — | — |
| Nouvelles règles | 60 séances | — | — |

## Lignes vendues : piliers à l'achat → à la vente

| Règles | Action | Achat → vente | Perf. | Raison | Piliers qui ont le plus baissé |
|---|---|---|---|---|---|
| Règles actuelles | **CBOE** | 2026-12-06 → 2026-12-14 | −1,05 % | Piège potentiel : actualité négative | — |
| Règles actuelles | **NUE** | 2026-12-06 → 2026-12-10 | −7,74 % | Piège potentiel : analyse complète bien moins bonne | — |
| Règles actuelles | **A** | 2026-12-06 → 2026-12-11 | −4,69 % | Piège potentiel : analyse complète bien moins bonne | — |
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
| Nouvelles règles | **URI** | 2026-12-09 → 2026-12-14 | −11,84 % | Stop initial (−11,8 %, 2,5 × volatilité) et note 54/100 | technical -1,11 · trend -0,72 · news -0,45 |
| Nouvelles règles | **SHELL.AS** | 2026-12-09 → 2026-12-11 | −5,91 % | Stop initial (−5,9 %, 2,5 × volatilité) et note 59/100 | technical -0,85 · trend -0,55 · news -0,52 |
| Nouvelles règles | **ETE.AT** | 2026-12-10 → 2026-12-14 | −8,15 % | Piège potentiel : analyse complète bien moins bonne, confirmé sur 2 passages | technical -0,95 · trend -0,48 · news -0,02 |
| Nouvelles règles | **RCL** | 2026-12-11 → 2026-12-16 | −6,77 % | Piège potentiel : analyse complète bien moins bonne, confirmé sur 2 passages | technical -0,86 · trend -0,48 · news -0,39 |

_Corrélations sur les cours de clôture (Yahoo Finance), sans frais. Les performances passées ne préjugent pas des performances futures._
