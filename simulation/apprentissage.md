# Apprentissage de la simulation : ce qui prédit vraiment la performance

Photos d'analyse : **3** séance(s) (du 2026-12-04 au 2026-12-08), dans `simulation/analyses/` (toutes les actions, notes complètes, piliers, sous-notes, note rapide et ses facteurs, pièges). Mesures recalculées à chaque `npm run simulation` avec les cours connus depuis ; données brutes dans `apprentissage.json`.

## Pistes d'amélioration

- Pas encore assez de recul : 0 séance(s) évaluable(s) à 20 séances, il en faut au moins 20 pour conclure.

## Pouvoir prédictif de chaque indicateur

Corrélation de rang (Spearman) entre l'indicateur et la performance des séances suivantes, calculée par zone et par séance, puis moyennée. Au-delà de +0,03 c'est déjà utile en bourse ; |t| ≥ 2 : peu probablement dû au hasard ; « > 0 » : part des séances où elle est positive.

| Indicateur | 1 séance (corr. · t · > 0) | 5 séances (corr. · t · > 0) | 20 séances (corr. · t · > 0) | 60 séances (corr. · t · > 0) |
|---|---|---|---|---|
| Note complète (synthèse) | +0.141 · 9,6 · 100 % | — | — | — |
| Note rapide du Hall of Targets | +0.120 · 13,7 · 100 % | — | — | — |
| Pilier technique | +0.146 · 28,1 · 100 % | — | — | — |
| Pilier tendance de fond | +0.184 · 9,2 · 100 % | — | — | — |
| Pilier fondamentaux | −0.011 · -0,3 · 50 % | — | — | — |
| Pilier consensus analystes | −0.192 · -2,2 · 25 % | — | — | — |
| Pilier dynamique (révisions, initiés) | +0.006 · 0,2 · 50 % | — | — | — |
| Pilier actualité | +0.078 · 1,7 · 75 % | — | — | — |
| Pilier contexte de marché | +0.017 · 1,0 · 100 % | — | — | — |
| Pilier Congrès américain | +0.012 · 1,1 · 100 % | — | — | — |
| Note rapide : tendance | +0.198 · 5,1 · 100 % | — | — | — |
| Note rapide : analystes | −0.121 · -1,5 · 25 % | — | — | — |
| Note rapide : valorisation | +0.019 · 0,3 · 75 % | — | — | — |
| Note rapide : croissance | −0.043 · -0,9 · 25 % | — | — | — |
| Technique : moyennes mobiles | +0.144 · 11,5 · 100 % | — | — | — |
| Technique : oscillateurs | +0.100 · 2,5 · 100 % | — | — | — |
| Fondamentaux : valorisation | +0.047 · 1,0 · 75 % | — | — | — |
| Fondamentaux : croissance | −0.083 · -1,4 · 25 % | — | — | — |
| Fondamentaux : rentabilité | +0.062 · 2,7 · 100 % | — | — | — |
| Fondamentaux : santé financière | −0.080 · -2,0 · 25 % | — | — | — |
| Couverture des données | −0.032 · -1,6 · 25 % | — | — | — |

Séances évaluables : 2 à 1 séance · 0 à 5 séances · 0 à 20 séances · 0 à 60 séances.

## Note complète par quintile

Surperformance moyenne par rapport à la moyenne de la zone, du quintile le moins bien noté (Q1) au mieux noté (Q5). Une notation utile monte de Q1 à Q5.

| Horizon | Q1 | Q2 | Q3 | Q4 | Q5 | Q5 − Q1 |
|---|---|---|---|---|---|---|
| 1 séance | −0,24 % | −0,34 % | +0,09 % | +0,26 % | +0,24 % | +0,49 % |
| 5 séances | — | — | — | — | — | — |
| 20 séances | — | — | — | — | — | — |
| 60 séances | — | — | — | — | — | — |

## Groupes d'actions

Surperformance moyenne par rapport à la zone (même séance, même horizon) ; « > 0 » : part des cas où le groupe bat sa zone.

| Groupe | 1 séance (moy. · > 0 · n) | 5 séances (moy. · > 0 · n) | 20 séances (moy. · > 0 · n) | 60 séances (moy. · > 0 · n) |
|---|---|---|---|---|
| Meilleures convictions (top 10) | +0,33 % · 53 % · 40 | — | — | — |
| Toutes les notes à l'achat (> 55/100, confiance au moins moyenne) | +0,16 % · 58 % · 1383 | — | — | — |
| Ventes confirmées (< 45/100, confiance au moins moyenne) | −0,34 % · 44 % · 278 | — | — | — |
| Pièges potentiels | +0,04 % · 56 % · 466 | — | — | — |
| Note rapide ≥ 60/100 sans piège | +0,19 % · 58 % · 993 | — | — | — |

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
