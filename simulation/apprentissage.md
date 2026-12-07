# Apprentissage de la simulation : ce qui prédit vraiment la performance

Photos d'analyse : **2** séance(s) (du 2026-12-04 au 2026-12-07), dans `simulation/analyses/` (toutes les actions, notes complètes, piliers, sous-notes, note rapide et ses facteurs, pièges). Mesures recalculées à chaque `npm run simulation` avec les cours connus depuis ; données brutes dans `apprentissage.json`.

## Pistes d'amélioration

- Pas encore assez de recul : 0 séance(s) évaluable(s) à 20 séances, il en faut au moins 20 pour conclure.

## Pouvoir prédictif de chaque indicateur

Corrélation de rang (Spearman) entre l'indicateur et la performance des séances suivantes, calculée par zone et par séance, puis moyennée. Au-delà de +0,03 c'est déjà utile en bourse ; |t| ≥ 2 : peu probablement dû au hasard ; « > 0 » : part des séances où elle est positive.

| Indicateur | 1 séance (corr. · t · > 0) | 5 séances (corr. · t · > 0) | 20 séances (corr. · t · > 0) | 60 séances (corr. · t · > 0) |
|---|---|---|---|---|
| Note complète (synthèse) | +0.063 · 0,8 · 50 % | — | — | — |
| Note rapide du Hall of Targets | +0.112 · 4,1 · 100 % | — | — | — |
| Pilier technique | +0.080 · 1,0 · 100 % | — | — | — |
| Pilier tendance de fond | +0.151 · 3,6 · 100 % | — | — | — |
| Pilier fondamentaux | −0.084 · -8,4 · 0 % | — | — | — |
| Pilier consensus analystes | −0.151 · -11,1 · 0 % | — | — | — |
| Pilier dynamique (révisions, initiés) | −0.077 · -5,5 · 0 % | — | — | — |
| Pilier actualité | −0.030 · -0,4 · 50 % | — | — | — |
| Pilier contexte de marché | −0.068 · — · 0 % | — | — | — |
| Pilier Congrès américain | +0.001 · — · 100 % | — | — | — |
| Note rapide : tendance | +0.151 · 7,6 · 100 % | — | — | — |
| Note rapide : analystes | −0.067 · -3,2 · 0 % | — | — | — |
| Note rapide : valorisation | +0.059 · 2,3 · 100 % | — | — | — |
| Note rapide : croissance | −0.048 · -4,2 · 0 % | — | — | — |
| Technique : moyennes mobiles | +0.069 · 0,9 · 50 % | — | — | — |
| Technique : oscillateurs | +0.117 · 1,7 · 100 % | — | — | — |
| Fondamentaux : valorisation | +0.040 · 3,7 · 100 % | — | — | — |
| Fondamentaux : croissance | −0.138 · -8,0 · 0 % | — | — | — |
| Fondamentaux : rentabilité | +0.042 · 3,7 · 100 % | — | — | — |
| Fondamentaux : santé financière | −0.155 · -9,5 · 0 % | — | — | — |
| Couverture des données | −0.107 · -2,1 · 0 % | — | — | — |

Séances évaluables : 1 à 1 séance · 0 à 5 séances · 0 à 20 séances · 0 à 60 séances.

## Note complète par quintile

Surperformance moyenne par rapport à la moyenne de la zone, du quintile le moins bien noté (Q1) au mieux noté (Q5). Une notation utile monte de Q1 à Q5.

| Horizon | Q1 | Q2 | Q3 | Q4 | Q5 | Q5 − Q1 |
|---|---|---|---|---|---|---|
| 1 séance | −0,08 % | −0,49 % | +0,21 % | +0,21 % | +0,15 % | +0,23 % |
| 5 séances | — | — | — | — | — | — |
| 20 séances | — | — | — | — | — | — |
| 60 séances | — | — | — | — | — | — |

## Groupes d'actions

Surperformance moyenne par rapport à la zone (même séance, même horizon) ; « > 0 » : part des cas où le groupe bat sa zone.

| Groupe | 1 séance (moy. · > 0 · n) | 5 séances (moy. · > 0 · n) | 20 séances (moy. · > 0 · n) | 60 séances (moy. · > 0 · n) |
|---|---|---|---|---|
| Meilleures convictions (top 10) | +0,68 % · 70 % · 10 | — | — | — |
| Toutes les notes à l'achat (> 55/100, confiance au moins moyenne) | +0,12 % · 61 % · 399 | — | — | — |
| Ventes confirmées (< 45/100, confiance au moins moyenne) | −0,12 % · 49 % · 69 | — | — | — |
| Pièges potentiels | +0,28 % · 59 % · 125 | — | — | — |
| Note rapide ≥ 60/100 sans piège | +0,16 % · 63 % · 304 | — | — | — |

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
