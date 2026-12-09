# Apprentissage de la simulation : ce qui prédit vraiment la performance

Photos d'analyse : **4** séance(s) (du 2026-12-04 au 2026-12-09), dans `simulation/analyses/` (toutes les actions, notes complètes, piliers, sous-notes, note rapide et ses facteurs, pièges). Mesures recalculées à chaque `npm run simulation` avec les cours connus depuis ; données brutes dans `apprentissage.json`.

## Pistes d'amélioration

- Pas encore assez de recul : 0 séance(s) évaluable(s) à 20 séances, il en faut au moins 20 pour conclure.

## Pouvoir prédictif de chaque indicateur

Corrélation de rang (Spearman) entre l'indicateur et la performance des séances suivantes, calculée par zone et par séance, puis moyennée. Au-delà de +0,03 c'est déjà utile en bourse ; |t| ≥ 2 : peu probablement dû au hasard ; « > 0 » : part des séances où elle est positive.

| Indicateur | 1 séance (corr. · t · > 0) | 5 séances (corr. · t · > 0) | 20 séances (corr. · t · > 0) | 60 séances (corr. · t · > 0) |
|---|---|---|---|---|
| Note complète (synthèse) | +0.032 · 0,5 · 67 % | — | — | — |
| Note rapide du Hall of Targets | +0.028 · 0,5 · 83 % | — | — | — |
| Pilier technique | +0.026 · 0,4 · 67 % | — | — | — |
| Pilier tendance de fond | +0.035 · 0,4 · 67 % | — | — | — |
| Pilier fondamentaux | +0.055 · 1,2 · 67 % | — | — | — |
| Pilier consensus analystes | −0.011 · -0,1 · 50 % | — | — | — |
| Pilier dynamique (révisions, initiés) | +0.005 · 0,2 · 50 % | — | — | — |
| Pilier actualité | +0.034 · 1,0 · 67 % | — | — | — |
| Pilier contexte de marché | −0.040 · -0,7 · 67 % | — | — | — |
| Pilier Congrès américain | −0.027 · -1,3 · 33 % | — | — | — |
| Note rapide : tendance | +0.049 · 0,5 · 67 % | — | — | — |
| Note rapide : analystes | −0.004 · -0,0 · 50 % | — | — | — |
| Note rapide : valorisation | +0.024 · 0,5 · 67 % | — | — | — |
| Note rapide : croissance | −0.020 · -0,6 · 33 % | — | — | — |
| Technique : moyennes mobiles | +0.009 · 0,1 · 67 % | — | — | — |
| Technique : oscillateurs | +0.068 · 1,6 · 83 % | — | — | — |
| Fondamentaux : valorisation | +0.060 · 1,6 · 83 % | — | — | — |
| Fondamentaux : croissance | −0.009 · -0,2 · 50 % | — | — | — |
| Fondamentaux : rentabilité | +0.071 · 3,1 · 100 % | — | — | — |
| Fondamentaux : santé financière | −0.012 · -0,3 · 50 % | — | — | — |
| Couverture des données | −0.032 · -2,8 · 17 % | — | — | — |

Séances évaluables : 3 à 1 séance · 0 à 5 séances · 0 à 20 séances · 0 à 60 séances.

## Note complète par quintile

Surperformance moyenne par rapport à la moyenne de la zone, du quintile le moins bien noté (Q1) au mieux noté (Q5). Une notation utile monte de Q1 à Q5.

| Horizon | Q1 | Q2 | Q3 | Q4 | Q5 | Q5 − Q1 |
|---|---|---|---|---|---|---|
| 1 séance | −0,03 % | −0,15 % | +0,03 % | +0,11 % | +0,05 % | +0,08 % |
| 5 séances | — | — | — | — | — | — |
| 20 séances | — | — | — | — | — | — |
| 60 séances | — | — | — | — | — | — |

## Groupes d'actions

Surperformance moyenne par rapport à la zone (même séance, même horizon) ; « > 0 » : part des cas où le groupe bat sa zone.

| Groupe | 1 séance (moy. · > 0 · n) | 5 séances (moy. · > 0 · n) | 20 séances (moy. · > 0 · n) | 60 séances (moy. · > 0 · n) |
|---|---|---|---|---|
| Meilleures convictions (top 10) | +0,22 % · 50 % · 60 | — | — | — |
| Toutes les notes à l'achat (> 55/100, confiance au moins moyenne) | +0,05 % · 53 % · 2030 | — | — | — |
| Ventes confirmées (< 45/100, confiance au moins moyenne) | −0,08 % · 47 % · 432 | — | — | — |
| Pièges potentiels | +0,06 % · 55 % · 715 | — | — | — |
| Note rapide ≥ 60/100 sans piège | +0,04 % · 52 % · 1463 | — | — | — |

## Règles de vente

Performance de l'action après le signal : une vente est utile si l'action baisse ensuite ; garder malgré une chute est utile si elle remonte.

| Règles | Horizon | Vendues : perf. après vente (moy. · hausse · n) | Gardées sous alerte (moy. · hausse · n) |
|---|---|---|---|
| Règles actuelles | 1 séance | — | — |
| Règles actuelles | 5 séances | — | — |
| Règles actuelles | 20 séances | — | — |
| Règles actuelles | 60 séances | — | — |
| Nouvelles règles | 1 séance | — | — |
| Nouvelles règles | 5 séances | — | — |
| Nouvelles règles | 20 séances | — | — |
| Nouvelles règles | 60 séances | — | — |

_Corrélations sur les cours de clôture (Yahoo Finance), sans frais. Les performances passées ne préjugent pas des performances futures._
