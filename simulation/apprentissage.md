# Apprentissage de la simulation : ce qui prédit vraiment la performance

Photos d'analyse : **6** séance(s) (du 2026-12-04 au 2026-12-11), dans `simulation/analyses/` (toutes les actions, notes complètes, piliers, sous-notes, note rapide et ses facteurs, pièges). Mesures recalculées à chaque `npm run simulation` avec les cours connus depuis ; données brutes dans `apprentissage.json`.

## Pistes d'amélioration

- Pas encore assez de recul : 0 séance(s) évaluable(s) à 20 séances, il en faut au moins 20 pour conclure.

## Pouvoir prédictif de chaque indicateur

Corrélation de rang (Spearman) entre l'indicateur et la performance des séances suivantes, calculée par zone et par séance, puis moyennée. Au-delà de +0,03 c'est déjà utile en bourse ; |t| ≥ 2 : peu probablement dû au hasard ; « > 0 » : part des séances où elle est positive.

| Indicateur | 1 séance (corr. · t · > 0) | 5 séances (corr. · t · > 0) | 20 séances (corr. · t · > 0) | 60 séances (corr. · t · > 0) |
|---|---|---|---|---|
| Note complète (synthèse) | +0.020 · 0,5 · 50 % | +0.089 · 8,4 · 100 % | — | — |
| Note rapide du Hall of Targets | +0.009 · 0,2 · 60 % | +0.029 · 1,1 · 67 % | — | — |
| Pilier technique | +0.035 · 0,8 · 70 % | +0.191 · 8,1 · 100 % | — | — |
| Pilier tendance de fond | +0.034 · 0,6 · 60 % | +0.098 · 7,1 · 100 % | — | — |
| Pilier fondamentaux | −0.030 · -0,6 · 40 % | −0.160 · -4,7 · 0 % | — | — |
| Pilier consensus analystes | −0.028 · -0,3 · 50 % | −0.049 · -3,9 · 0 % | — | — |
| Pilier dynamique (révisions, initiés) | −0.046 · -1,4 · 40 % | −0.132 · -51,5 · 0 % | — | — |
| Pilier actualité | +0.027 · 1,0 · 60 % | +0.070 · 3,4 · 100 % | — | — |
| Pilier contexte de marché | −0.011 · -0,2 · 60 % | +0.025 · 1,3 · 100 % | — | — |
| Pilier Congrès américain | +0.012 · 0,3 · 40 % | +0.009 · — · 100 % | — | — |
| Note rapide : tendance | +0.030 · 0,5 · 50 % | +0.063 · 3,1 · 100 % | — | — |
| Note rapide : analystes | −0.005 · -0,1 · 50 % | +0.036 · 3,3 · 100 % | — | — |
| Note rapide : valorisation | −0.017 · -0,4 · 50 % | −0.094 · -2,0 · 0 % | — | — |
| Note rapide : croissance | −0.018 · -0,5 · 50 % | −0.002 · -0,3 · 33 % | — | — |
| Technique : moyennes mobiles | +0.036 · 0,7 · 80 % | +0.198 · 5,7 · 100 % | — | — |
| Technique : oscillateurs | +0.007 · 0,2 · 60 % | +0.137 · 8,1 · 100 % | — | — |
| Fondamentaux : valorisation | +0.002 · 0,0 · 60 % | −0.061 · -1,4 · 0 % | — | — |
| Fondamentaux : croissance | −0.052 · -1,2 · 30 % | −0.148 · -4,6 · 0 % | — | — |
| Fondamentaux : rentabilité | +0.021 · 0,7 · 70 % | −0.010 · -0,2 · 33 % | — | — |
| Fondamentaux : santé financière | −0.050 · -1,1 · 40 % | −0.163 · -2,9 · 0 % | — | — |
| Couverture des données | −0.009 · -0,6 · 40 % | +0.018 · 1,3 · 67 % | — | — |

Séances évaluables : 5 à 1 séance · 2 à 5 séances · 0 à 20 séances · 0 à 60 séances.

## Note complète par quintile

Surperformance moyenne par rapport à la moyenne de la zone, du quintile le moins bien noté (Q1) au mieux noté (Q5). Une notation utile monte de Q1 à Q5.

| Horizon | Q1 | Q2 | Q3 | Q4 | Q5 | Q5 − Q1 |
|---|---|---|---|---|---|---|
| 1 séance | −0,01 % | −0,12 % | +0,03 % | +0,11 % | −0,01 % | +0,00 % |
| 5 séances | −0,16 % | −0,58 % | +0,17 % | +0,57 % | +0,01 % | +0,16 % |
| 20 séances | — | — | — | — | — | — |
| 60 séances | — | — | — | — | — | — |

## Groupes d'actions

Surperformance moyenne par rapport à la zone (même séance, même horizon) ; « > 0 » : part des cas où le groupe bat sa zone.

| Groupe | 1 séance (moy. · > 0 · n) | 5 séances (moy. · > 0 · n) | 20 séances (moy. · > 0 · n) | 60 séances (moy. · > 0 · n) |
|---|---|---|---|---|
| Meilleures convictions (top 10) | −0,17 % · 49 % · 100 | +0,77 % · 50 % · 30 | — | — |
| Toutes les notes à l'achat (> 55/100, confiance au moins moyenne) | +0,04 % · 53 % · 3202 | +0,20 % · 53 % · 1016 | — | — |
| Ventes confirmées (< 45/100, confiance au moins moyenne) | +0,03 % · 51 % · 841 | −0,12 % · 43 % · 172 | — | — |
| Pièges potentiels | +0,03 % · 53 % · 1208 | +0,20 % · 51 % · 336 | — | — |
| Note rapide ≥ 60/100 sans piège | +0,01 % · 51 % · 2314 | +0,03 % · 52 % · 705 | — | — |

## Règles de vente

Performance de l'action après le signal : une vente est utile si l'action baisse ensuite ; garder malgré une chute est utile si elle remonte.

| Règles | Horizon | Vendues : perf. après vente (moy. · hausse · n) | Gardées sous alerte (moy. · hausse · n) |
|---|---|---|---|
| Règles actuelles | 1 séance | −0,12 % · 50 % · 2 | +0,54 % · 100 % · 1 |
| Règles actuelles | 5 séances | — | — |
| Règles actuelles | 20 séances | — | — |
| Règles actuelles | 60 séances | — | — |
| Nouvelles règles | 1 séance | — | −0,12 % · 50 % · 2 |
| Nouvelles règles | 5 séances | — | — |
| Nouvelles règles | 20 séances | — | — |
| Nouvelles règles | 60 séances | — | — |

## Lignes vendues : piliers à l'achat → à la vente

| Règles | Action | Achat → vente | Perf. | Raison | Piliers qui ont le plus baissé |
|---|---|---|---|---|---|
| Règles actuelles | **NUE** | 2026-12-06 → 2026-12-10 | −7,74 % | Piège potentiel : analyse complète bien moins bonne | — |
| Règles actuelles | **A** | 2026-12-06 → 2026-12-11 | −4,69 % | Piège potentiel : analyse complète bien moins bonne | — |
| Règles actuelles | **VZN.SW** | 2026-12-07 → 2026-12-10 | −1,00 % | Piège potentiel : actualité négative | technical -0,32 · news -0,28 · macro -0,21 |
| Règles actuelles | **URI** | 2026-12-09 → 2026-12-11 | −9,43 % | Piège potentiel : analyse complète bien moins bonne | technical -1,06 · trend -0,65 · news -0,41 |
| Règles actuelles | **SHELL.AS** | 2026-12-09 → 2026-12-11 | −5,91 % | Piège potentiel : actualité négative | technical -0,85 · trend -0,55 · news -0,52 |
| Règles actuelles | **ETE.AT** | 2026-12-10 → 2026-12-11 | −4,61 % | Piège potentiel : analyse complète bien moins bonne | technical -0,95 · trend -0,48 · news -0,12 |
| Nouvelles règles | **NUE** | 2026-12-06 → 2026-12-11 | −8,60 % | Stop initial (−8,6 %, 2,5 × volatilité) et note 58/100 | — |
| Nouvelles règles | **SHELL.AS** | 2026-12-09 → 2026-12-11 | −5,91 % | Stop initial (−5,9 %, 2,5 × volatilité) et note 59/100 | technical -0,85 · trend -0,55 · news -0,52 |

_Corrélations sur les cours de clôture (Yahoo Finance), sans frais. Les performances passées ne préjugent pas des performances futures._
