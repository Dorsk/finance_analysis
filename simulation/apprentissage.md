# Apprentissage de la simulation : ce qui prédit vraiment la performance

Photos d'analyse : **1** séance(s) (du 2026-12-04 au 2026-12-04), dans `simulation/analyses/` (toutes les actions, notes complètes, piliers, sous-notes, note rapide et ses facteurs, pièges). Mesures recalculées à chaque `npm run simulation` avec les cours connus depuis ; données brutes dans `apprentissage.json`.

## Pistes d'amélioration

- Pas encore assez de recul : 0 séance(s) évaluable(s) à 20 séances, il en faut au moins 20 pour conclure.

## Pouvoir prédictif de chaque indicateur

Corrélation de rang (Spearman) entre l'indicateur et la performance des séances suivantes, calculée par zone et par séance, puis moyennée. Au-delà de +0,03 c'est déjà utile en bourse ; |t| ≥ 2 : peu probablement dû au hasard ; « > 0 » : part des séances où elle est positive.

| Indicateur | 1 séance (corr. · t · > 0) | 5 séances (corr. · t · > 0) | 20 séances (corr. · t · > 0) | 60 séances (corr. · t · > 0) |
|---|---|---|---|---|
| Note complète (synthèse) | — | — | — | — |
| Note rapide du Hall of Targets | — | — | — | — |
| Pilier technique | — | — | — | — |
| Pilier tendance de fond | — | — | — | — |
| Pilier fondamentaux | — | — | — | — |
| Pilier consensus analystes | — | — | — | — |
| Pilier dynamique (révisions, initiés) | — | — | — | — |
| Pilier actualité | — | — | — | — |
| Pilier contexte de marché | — | — | — | — |
| Pilier Congrès américain | — | — | — | — |
| Note rapide : tendance | — | — | — | — |
| Note rapide : analystes | — | — | — | — |
| Note rapide : valorisation | — | — | — | — |
| Note rapide : croissance | — | — | — | — |
| Technique : moyennes mobiles | — | — | — | — |
| Technique : oscillateurs | — | — | — | — |
| Fondamentaux : valorisation | — | — | — | — |
| Fondamentaux : croissance | — | — | — | — |
| Fondamentaux : rentabilité | — | — | — | — |
| Fondamentaux : santé financière | — | — | — | — |
| Couverture des données | — | — | — | — |

Séances évaluables : 0 à 1 séance · 0 à 5 séances · 0 à 20 séances · 0 à 60 séances.

## Note complète par quintile

Surperformance moyenne par rapport à la moyenne de la zone, du quintile le moins bien noté (Q1) au mieux noté (Q5). Une notation utile monte de Q1 à Q5.

| Horizon | Q1 | Q2 | Q3 | Q4 | Q5 | Q5 − Q1 |
|---|---|---|---|---|---|---|
| 1 séance | — | — | — | — | — | — |
| 5 séances | — | — | — | — | — | — |
| 20 séances | — | — | — | — | — | — |
| 60 séances | — | — | — | — | — | — |

## Groupes d'actions

Surperformance moyenne par rapport à la zone (même séance, même horizon) ; « > 0 » : part des cas où le groupe bat sa zone.

| Groupe | 1 séance (moy. · > 0 · n) | 5 séances (moy. · > 0 · n) | 20 séances (moy. · > 0 · n) | 60 séances (moy. · > 0 · n) |
|---|---|---|---|---|
| Meilleures convictions (top 10) | — | — | — | — |
| Toutes les notes à l'achat (> 55/100, confiance au moins moyenne) | — | — | — | — |
| Ventes confirmées (< 45/100, confiance au moins moyenne) | — | — | — | — |
| Pièges potentiels | — | — | — | — |
| Note rapide ≥ 60/100 sans piège | — | — | — | — |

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
