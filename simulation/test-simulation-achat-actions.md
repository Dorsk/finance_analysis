# Simulation de portefeuille : test des « Meilleures convictions »

Dernière mise à jour : **2026-12-06** · 1120 actions analysées sur 1120 (0 échecs) en 3 min.

> Simulation seulement : aucun ordre réel. Règles appliquées à chaque passage (`npm run simulation`) :
>
> - Analyse complète de toutes les actions du Hall of Targets avec l'algorithme de l'application (horizon swing).
> - Ventes d'abord : « Vente confirmée » (note complète < 45/100, confiance au moins moyenne) ou « Piège potentiel » du Hall of Targets ; chute violente (−7 % sur la séance, −12 % sur 5 séances ou −15 % depuis l'achat) quand la note n'est plus à l'achat (≤ 55/100).
> - Achats ensuite : une action de chaque valeur des « Meilleures convictions » (top 10 Amérique S&P 500 + Nasdaq 100, top 10 Europe STOXX 600) qui n'est pas détenue, ni vendue depuis moins de 10 jours.
> - Prix : dernier cours connu (clôture de la dernière séance si la bourse est fermée). Montants convertis en euros au change du jour. Ni frais ni impôts.

## Synthèse

| | Valeur |
|---|---|
| Début de la simulation | 2026-12-06 |
| Lignes détenues | 21 (11 Amérique, 10 Europe) |
| Lignes vendues | 0 |
| Investi (lignes détenues) | 6 211,05 € |
| Valeur actuelle | 6 211,04 € |
| Plus-value latente | −0,01 € (−0,00 %) |
| Plus-value réalisée | +0,00 € |
| **Plus-value totale** | **−0,01 €** |
| Opérations de ce jour | ventes : aucune · achats : DGX |

## Comparaison des règles de vente

Deux portefeuilles fictifs, mêmes achats, règles de vente différentes (détail des nouvelles règles en fin de rapport).

| | Règles actuelles | Nouvelles règles |
|---|---|---|
| Valeur des lignes détenues | 6 211,04 € | 6 211,04 € |
| Lignes détenues / vendues | 21 / 0 | 21 / 0 |
| Plus-value réalisée | +0,00 € | +0,00 € |
| **Plus-value totale** | **−0,01 €** | **−0,01 €** |
| Plus-value 1 mois (depuis le début) | +0,00 € (+0,00 %) | +0,00 € (+0,00 %) |
| Plus-value 3 mois (depuis le début) | +0,00 € (+0,00 %) | +0,00 € (+0,00 %) |
| Plus-value 1 an (depuis le début) | +0,00 € (+0,00 %) | +0,00 € (+0,00 %) |
| Pire recul de la plus-value | 0,00 € | 0,00 € |
| Opérations de ce jour | ventes : aucune · achats : DGX | ventes : aucune · achats : aucun |

## Plus-values par période

| Période | Depuis | Plus-value | En % du capital investi | S&P 500 | STOXX 600 |
|---|---|---|---|---|---|
| 1 jour (depuis le début) | 2026-12-04 | +0,00 € | +0,00 % | +0,00 % | +0,00 % |
| 1 mois (depuis le début) | 2026-12-04 | +0,00 € | +0,00 % | +0,00 % | +0,00 % |
| 3 mois (depuis le début) | 2026-12-04 | +0,00 € | +0,00 % | +0,00 % | +0,00 % |
| 6 mois (depuis le début) | 2026-12-04 | +0,00 € | +0,00 % | +0,00 % | +0,00 % |
| 1 an (depuis le début) | 2026-12-04 | +0,00 € | +0,00 % | +0,00 % | +0,00 % |

## Portefeuille S&P 500 + Nasdaq 100

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | S&P 500 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **REGN** Regeneron Pharmaceuticals, Inc. | 2026-12-06 (2026-12-04) | 1 018,84 USD | 1 018,84 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 80 → 80 | n° 1 | — |
| **HUM** Humana Inc. | 2026-12-06 (2026-12-04) | 429,61 USD | 429,61 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 78 → 78 | n° 2 | — |
| **CBOE** Cboe Global Markets, Inc. | 2026-12-06 (2026-12-04) | 371,25 USD | 371,25 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 77 → 77 | n° 3 | — |
| **NUE** Nucor Corporation | 2026-12-06 (2026-12-04) | 274,16 USD | 274,16 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 77 → 77 | n° 4 | — |
| **ULTA** Ulta Beauty, Inc. | 2026-12-06 (2026-12-04) | 673,89 USD | 673,89 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 76 → 76 | n° 5 | — |
| **ROP** Roper Technologies, Inc. | 2026-12-06 (2026-12-04) | 492,57 USD | 492,57 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 76 → 76 | n° 7 | — |
| **EW** Edwards Lifesciences Corporation | 2026-12-06 (2026-12-04) | 107,67 USD | 107,67 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 76 → 76 | n° 6 | — |
| **CPAY** Corpay, Inc. | 2026-12-06 (2026-12-04) | 465,63 USD | 465,63 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 75 → 75 | n° 8 | — |
| **ANET** Arista Networks, Inc. | 2026-12-06 (2026-12-04) | 196,05 USD | 196,05 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 75 → 75 | n° 9 | — |
| **A** Agilent Technologies, Inc. | 2026-12-06 (2026-12-04) | 184,37 USD | 184,37 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 75 → 75 | n° 10 | — |
| **DGX** Quest Diagnostics Incorporated | 2026-12-06 (2026-12-04) | 270,37 USD | 270,37 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 75 → 75 | non | — |

## Portefeuille Europe (STOXX 600)

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | STOXX 600 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **VPK.AS** Koninklijke Vopak N.V. | 2026-12-06 (2026-12-04) | 56,00 EUR | 56,00 EUR | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 83 → 83 | n° 1 | — |
| **UCB.BR** UCB SA | 2026-12-06 (2026-12-04) | 310,40 EUR | 310,40 EUR | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 82 → 82 | n° 2 | — |
| **ARGX.BR** argenx SE | 2026-12-06 (2026-12-04) | 1 112,50 EUR | 1 112,50 EUR | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 81 → 82 | n° 3 | — |
| **BAMNB.AS** Koninklijke BAM Groep nv | 2026-12-06 (2026-12-04) | 14,00 EUR | 14,00 EUR | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 80 → 80 | n° 6 | — |
| **GALD.SW** Galderma Group AG | 2026-12-06 (2026-12-04) | 196,50 CHF | 196,50 CHF | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 80 → 81 | n° 5 | — |
| **EUROB.AT** Eurobank S.A. | 2026-12-06 (2026-12-04) | 4,82 EUR | 4,82 EUR | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 80 → 80 | n° 7 | — |
| **SOF.BR** Sofina Société Anonyme | 2026-12-06 (2026-12-04) | 276,60 EUR | 276,60 EUR | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 80 → 80 | n° 8 | — |
| **SAGA-B.ST** AB Sagax (publ) | 2026-12-06 (2026-12-04) | 195,30 SEK | 195,30 SEK | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 79 → 79 | n° 9 | — |
| **INDU-C.ST** AB Industrivärden (publ) | 2026-12-06 (2026-12-04) | 532,80 SEK | 532,80 SEK | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 79 → 79 | n° 10 | — |
| **ALE.WA** Allegro.eu S.A. | 2026-12-06 (2026-12-04) | 70,10 PLN | 70,10 PLN | 1 | +0,00 % | −0,01 € | +0,00 % | −0,05 % | 81 → 81 | n° 4 | — |

## Lignes vendues

Aucune vente pour l'instant.

## Journal des opérations

| Jour (séance) | Opération | Action | Qté | Prix | Montant | Détail |
|---|---|---|---|---|---|---|
| 2026-12-06 (2026-12-04) | Achat | **A** Agilent Technologies, Inc. | 1 | 184,37 USD | 170,34 € | n° 10 des meilleures convictions · note 75/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **ALE.WA** Allegro.eu S.A. | 1 | 70,10 PLN | 15,79 € | n° 4 des meilleures convictions · note 81/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **ANET** Arista Networks, Inc. | 1 | 196,05 USD | 181,13 € | n° 9 des meilleures convictions · note 75/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **ARGX.BR** argenx SE | 1 | 1 112,50 EUR | 1 112,50 € | n° 3 des meilleures convictions · note 81/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **BAMNB.AS** Koninklijke BAM Groep nv | 1 | 14,00 EUR | 14,00 € | n° 5 des meilleures convictions · note 80/100 · confiance moyenne |
| 2026-12-06 (2026-12-04) | Achat | **CBOE** Cboe Global Markets, Inc. | 1 | 371,25 USD | 343,00 € | n° 3 des meilleures convictions · note 77/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **CPAY** Corpay, Inc. | 1 | 465,63 USD | 430,20 € | n° 8 des meilleures convictions · note 75/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **DGX** Quest Diagnostics Incorporated | 1 | 270,37 USD | 249,79 € | n° 10 des meilleures convictions · note 75/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **EUROB.AT** Eurobank S.A. | 1 | 4,82 EUR | 4,82 € | n° 7 des meilleures convictions · note 80/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **EW** Edwards Lifesciences Corporation | 1 | 107,67 USD | 99,48 € | n° 7 des meilleures convictions · note 76/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **GALD.SW** Galderma Group AG | 1 | 196,50 CHF | 212,87 € | n° 6 des meilleures convictions · note 80/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **HUM** Humana Inc. | 1 | 429,61 USD | 396,92 € | n° 2 des meilleures convictions · note 78/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **INDU-C.ST** AB Industrivärden (publ) | 1 | 532,80 SEK | 47,51 € | n° 10 des meilleures convictions · note 79/100 · confiance moyenne |
| 2026-12-06 (2026-12-04) | Achat | **NUE** Nucor Corporation | 1 | 274,16 USD | 253,30 € | n° 4 des meilleures convictions · note 77/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **REGN** Regeneron Pharmaceuticals, Inc. | 1 | 1 018,84 USD | 941,31 € | n° 1 des meilleures convictions · note 80/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **ROP** Roper Technologies, Inc. | 1 | 492,57 USD | 455,09 € | n° 6 des meilleures convictions · note 76/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **SAGA-B.ST** AB Sagax (publ) | 1 | 195,30 SEK | 17,42 € | n° 9 des meilleures convictions · note 79/100 · confiance moyenne |
| 2026-12-06 (2026-12-04) | Achat | **SOF.BR** Sofina Société Anonyme | 1 | 276,60 EUR | 276,60 € | n° 8 des meilleures convictions · note 80/100 · confiance moyenne |
| 2026-12-06 (2026-12-04) | Achat | **UCB.BR** UCB SA | 1 | 310,40 EUR | 310,40 € | n° 2 des meilleures convictions · note 82/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **ULTA** Ulta Beauty, Inc. | 1 | 673,89 USD | 622,61 € | n° 5 des meilleures convictions · note 76/100 · confiance élevée |
| 2026-12-06 (2026-12-04) | Achat | **VPK.AS** Koninklijke Vopak N.V. | 1 | 56,00 EUR | 56,00 € | n° 1 des meilleures convictions · note 83/100 · confiance élevée |

## Meilleures convictions du 2026-12-06

### S&P 500 + Nasdaq 100

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **REGN** Regeneron Pharmaceuticals, Inc. | 1 018,84 USD | 80 | Achat fort | Élevée | Cours / MM 200 j : 34,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 17,8 % | PEG : 7,16 |
| 2 | **HUM** Humana Inc. | 429,61 USD | 78 | Achat fort | Élevée | Cours / MM 200 j : 29,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,6 % | Croissance du BPA : -17,9 % ; Marge nette : 0,8 % |
| 3 | **CBOE** Cboe Global Markets, Inc. | 371,25 USD | 77 | Achat fort | Élevée | Cours / MM 200 j : 22,5 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 12,9 % | Cours / actif net : 6,5 |
| 4 | **NUE** Nucor Corporation | 274,16 USD | 77 | Achat fort | Élevée | Cours / MM 200 j : 17,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,4 % | PEG : 3,72 |
| 5 | **ULTA** Ulta Beauty, Inc. | 673,89 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 22,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 9,7 % | Cours / actif net : 11,2 |
| 6 | **EW** Edwards Lifesciences Corporation | 107,67 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 22,1 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 12,8 % | PEG : 9,16 ; PER prévisionnel : 31,6 |
| 7 | **ROP** Roper Technologies, Inc. | 492,57 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 30,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 14,1 % | Liquidité générale : 0,43 |
| 8 | **CPAY** Corpay, Inc. | 465,63 USD | 75 | Achat fort | Élevée | Cours / MM 200 j : 25,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 10,0 % | Cours / actif net : 9,1 ; Dette / capitaux propres : 311 % |
| 9 | **ANET** Arista Networks, Inc. | 196,05 USD | 75 | Achat fort | Élevée | Cours / MM 200 j : 14,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,6 % | Cours / actif net : 15,1 ; PER prévisionnel : 32,5 |
| 10 | **A** Agilent Technologies, Inc. | 184,37 USD | 75 | Achat fort | Élevée | Cours / MM 200 j : 30,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 5,3 % | PEG : 6,41 ; Cours / actif net : 6,7 |

### Europe (STOXX 600)

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **VPK.AS** Koninklijke Vopak N.V. | 56,00 EUR | 83 | Achat fort | Élevée | Cours / MM 200 j : 17,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 6,1 % | — |
| 2 | **UCB.BR** UCB SA | 310,40 EUR | 82 | Achat fort | Élevée | Cours / MM 200 j : 26,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 20,7 % | Cours / actif net : 5,1 |
| 3 | **ARGX.BR** argenx SE | 1 112,50 EUR | 82 | Achat fort | Élevée | Cours / MM 200 j : 45,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 33,0 % | Cours / actif net : 9,3 ; Recommandation vs il y a 3 mois : 1,93 → 2,07 |
| 4 | **ALE.WA** Allegro.eu S.A. | 70,10 PLN | 81 | Achat fort | Élevée | Cours / MM 200 j : 65,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 17,9 % | PER prévisionnel : 35,6 ; Cours / actif net : 6,4 |
| 5 | **GALD.SW** Galderma Group AG | 196,50 CHF | 81 | Achat fort | Élevée | Cours / MM 200 j : 17,1 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 8,4 % | PER prévisionnel : 35,6 ; Cours / actif net : 6,8 |
| 6 | **BAMNB.AS** Koninklijke BAM Groep nv | 14,00 EUR | 80 | Achat fort | Moyenne | Cours / MM 200 j : 26,3 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 11,8 % | Liquidité générale : 0,97 |
| 7 | **EUROB.AT** Eurobank S.A. | 4,82 EUR | 80 | Achat fort | Élevée | Cours / MM 200 j : 14,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 4,2 % | — |
| 8 | **SOF.BR** Sofina Société Anonyme | 276,60 EUR | 80 | Achat fort | Moyenne | Cours / MM 200 j : 15,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 4,9 % | — |
| 9 | **SAGA-B.ST** AB Sagax (publ) | 195,30 SEK | 79 | Achat fort | Moyenne | Cours / MM 200 j : 14,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 12,1 % | Liquidité générale : 0,12 |
| 10 | **INDU-C.ST** AB Industrivärden (publ) | 532,80 SEK | 79 | Achat fort | Moyenne | Cours / MM 200 j : 4,3 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 2,5 % | — |

## Nouvelles règles de vente : lignes vendues et alertes

- Mêmes achats que les règles actuelles (une action de chaque valeur des « Meilleures convictions », pas de rachat pendant 10 jours après une vente). Volatilité = amplitude moyenne d'une séance (ATR 14 séances).
- Protection du capital : stop catastrophe (−25 % ou 4 × la volatilité sous le prix d'achat, vente dans tous les cas) ; stop suiveur une fois la ligne en gain d'au moins 1 × la volatilité (vente à 3 × la volatilité sous le plus haut depuis l'achat) ; stop initial à 2,5 × la volatilité sous le prix d'achat, vente si la note est à 60/100 ou moins.
- Chute brutale (séance ≥ 3 × la volatilité et au moins 4 points de moins que l'indice) : vente si l'actualité ou les prévisions sont négatives (la baisse tend à se prolonger) ; sinon revue à la séance suivante (rebond attendu), vente sans rebond et avec une note en baisse.
- Dégradation de l'analyse confirmée sur deux passages : « Vente confirmée » (note < 45/100, confiance au moins moyenne), « Piège potentiel », ou note en baisse de 20 points depuis l'achat et à 50/100 ou moins.
- Stop temps : ligne détenue depuis 40 séances, sortie du top 10 et en retard sur l'indice de sa zone depuis l'achat.
- Prix : dernier cours connu (clôture de la dernière séance si la bourse est fermée). Montants convertis en euros au change du jour. Ni frais ni impôts.

Aucune vente pour l'instant.

## Historique des passages

| Jour | Analysées | Ventes | Achats | Investi | Valeur | Réalisé |
|---|---|---|---|---|---|---|
| 2026-12-06 | 1120 | — | DGX | 6 211,05 € | 6 211,04 € | +0,00 € |

_Données de marché : Yahoo Finance (cours, fondamentaux), Google Actualités et flux RSS (actualité), CapitolStockWatch.com (Congrès, CC BY 4.0)._
