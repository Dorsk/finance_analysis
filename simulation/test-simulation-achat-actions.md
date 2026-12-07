# Simulation de portefeuille : test des « Meilleures convictions »

Dernière mise à jour : **2026-12-07** · 1117 actions analysées sur 1117 (0 échecs) en 3 min.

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
| Lignes détenues | 25 (14 Amérique, 11 Europe) |
| Lignes vendues | 0 |
| Investi (lignes détenues) | 8 125,45 € |
| Valeur actuelle | 8 075,19 € |
| Plus-value latente | −50,26 € (−0,62 %) |
| Plus-value réalisée | +0,00 € |
| **Plus-value totale** | **−50,26 €** |
| Opérations de ce jour | ventes : aucune · achats : LLY, TRGP, DIS, VZN.SW |

## Comparaison des règles de vente

Deux portefeuilles fictifs, mêmes achats, règles de vente différentes (détail des nouvelles règles en fin de rapport).

| | Règles actuelles | Nouvelles règles |
|---|---|---|
| Valeur des lignes détenues | 8 075,19 € | 8 075,19 € |
| Lignes détenues / vendues | 25 / 0 | 25 / 0 |
| Plus-value réalisée | +0,00 € | +0,00 € |
| **Plus-value totale** | **−50,26 €** | **−50,26 €** |
| Plus-value 1 mois (depuis le début) | −26,64 € (−0,33 %) | −26,64 € (−0,33 %) |
| Plus-value 3 mois (depuis le début) | −26,64 € (−0,33 %) | −26,64 € (−0,33 %) |
| Plus-value 1 an (depuis le début) | −26,64 € (−0,33 %) | −26,64 € (−0,33 %) |
| Pire recul de la plus-value | −26,64 € | −26,64 € |
| Opérations de ce jour | ventes : aucune · achats : LLY, TRGP, DIS, VZN.SW | ventes : aucune · achats : LLY, TRGP, DIS, VZN.SW |

## Plus-values par période

| Période | Depuis | Plus-value | En % du capital investi | S&P 500 | STOXX 600 |
|---|---|---|---|---|---|
| 1 jour | 2026-12-04 | −26,64 € | −0,33 % | −1,02 % | +0,00 % |
| 1 mois (depuis le début) | 2026-12-04 | −26,64 € | −0,33 % | −1,02 % | +0,00 % |
| 3 mois (depuis le début) | 2026-12-04 | −26,64 € | −0,33 % | −1,02 % | +0,00 % |
| 6 mois (depuis le début) | 2026-12-04 | −26,64 € | −0,33 % | −1,02 % | +0,00 % |
| 1 an (depuis le début) | 2026-12-04 | −26,64 € | −0,33 % | −1,02 % | +0,00 % |

## Portefeuille S&P 500 + Nasdaq 100

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | S&P 500 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **CBOE** Cboe Global Markets, Inc. | 2026-12-06 (2026-12-04) | 371,25 USD | 383,52 USD | 1 | +3,31 % | +9,76 € | −1,02 % | +3,87 % | 77 → 76 | n° 4 | — |
| **REGN** Regeneron Pharmaceuticals, Inc. | 2026-12-06 (2026-12-04) | 1 018,84 USD | 1 035,23 USD | 1 | +1,61 % | +10,90 € | −1,02 % | +2,18 % | 80 → 80 | n° 1 | — |
| **LLY** Eli Lilly and Company | 2026-12-07 (2026-12-07) | 1 428,54 USD | 1 428,54 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 76 → 76 | n° 7 | — |
| **TRGP** Targa Resources Corp. | 2026-12-07 (2026-12-07) | 309,38 USD | 309,38 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 75 → 75 | n° 8 | — |
| **DIS** The Walt Disney Company | 2026-12-07 (2026-12-07) | 132,94 USD | 132,94 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 75 → 75 | n° 10 | — |
| **A** Agilent Technologies, Inc. | 2026-12-06 (2026-12-04) | 184,37 USD | 184,95 USD | 1 | +0,31 % | −0,22 € | −1,02 % | +0,89 % | 75 → 77 | n° 3 | — |
| **EW** Edwards Lifesciences Corporation | 2026-12-06 (2026-12-04) | 107,67 USD | 107,88 USD | 1 | +0,20 % | −0,25 € | −1,02 % | +0,77 % | 76 → 78 | n° 2 | — |
| **DGX** Quest Diagnostics Incorporated | 2026-12-06 (2026-12-04) | 270,37 USD | 270,64 USD | 1 | +0,10 % | −0,86 € | −1,02 % | +0,68 % | 75 → 75 | non | — |
| **CPAY** Corpay, Inc. | 2026-12-06 (2026-12-04) | 465,63 USD | 464,62 USD | 1 | −0,22 % | −2,84 € | −1,02 % | +0,36 % | 75 → 73 | non | — |
| **HUM** Humana Inc. | 2026-12-06 (2026-12-04) | 429,61 USD | 427,56 USD | 1 | −0,48 % | −3,65 € | −1,02 % | +0,10 % | 78 → 76 | n° 5 | — |
| **ROP** Roper Technologies, Inc. | 2026-12-06 (2026-12-04) | 492,57 USD | 489,66 USD | 1 | −0,59 % | −4,70 € | −1,02 % | −0,01 % | 76 → 72 | non | — |
| **ANET** Arista Networks, Inc. | 2026-12-06 (2026-12-04) | 196,05 USD | 191,20 USD | 1 | −2,47 % | −5,26 € | −1,02 % | −1,89 % | 75 → 75 | n° 9 | — |
| **NUE** Nucor Corporation | 2026-12-06 (2026-12-04) | 274,16 USD | 266,56 USD | 1 | −2,77 % | −8,11 € | −1,02 % | −2,18 % | 77 → 76 | n° 6 | — |
| **ULTA** Ulta Beauty, Inc. | 2026-12-06 (2026-12-04) | 673,89 USD | 654,76 USD | 1 | −2,84 % | −20,36 € | −1,02 % | −2,25 % | 76 → 74 | non | — |

## Portefeuille Europe (STOXX 600)

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | STOXX 600 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **VPK.AS** Koninklijke Vopak N.V. | 2026-12-06 (2026-12-04) | 56,00 EUR | 58,40 EUR | 1 | +4,29 % | +2,40 € | +0,00 % | +4,29 % | 83 → 79 | n° 8 | — |
| **ALE.WA** Allegro.eu S.A. | 2026-12-06 (2026-12-04) | 70,10 PLN | 71,12 PLN | 1 | +1,46 % | +0,28 € | +0,00 % | +1,79 % | 81 → 80 | n° 2 | — |
| **INDU-C.ST** AB Industrivärden (publ) | 2026-12-06 (2026-12-04) | 532,80 SEK | 538,80 SEK | 1 | +1,13 % | +0,51 € | +0,00 % | +1,08 % | 79 → 78 | non | — |
| **SAGA-B.ST** AB Sagax (publ) | 2026-12-06 (2026-12-04) | 195,30 SEK | 196,50 SEK | 1 | +0,61 % | +0,10 € | +0,00 % | +0,57 % | 79 → 79 | n° 10 | — |
| **VZN.SW** VZ Holding AG | 2026-12-07 (2026-12-04) | 179,40 CHF | 179,40 CHF | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 80 → 80 | n° 6 | — |
| **BAMNB.AS** Koninklijke BAM Groep nv | 2026-12-06 (2026-12-04) | 14,00 EUR | 13,92 EUR | 1 | −0,57 % | −0,08 € | +0,00 % | −0,57 % | 80 → 80 | n° 4 | — |
| **EUROB.AT** Eurobank S.A. | 2026-12-06 (2026-12-04) | 4,82 EUR | 4,79 EUR | 1 | −0,60 % | −0,03 € | +0,00 % | −0,60 % | 80 → 80 | n° 5 | — |
| **SOF.BR** Sofina Société Anonyme | 2026-12-06 (2026-12-04) | 276,60 EUR | 274,60 EUR | 1 | −0,72 % | −2,00 € | +0,00 % | −0,72 % | 80 → 79 | n° 9 | — |
| **UCB.BR** UCB SA | 2026-12-06 (2026-12-04) | 310,40 EUR | 307,00 EUR | 1 | −1,10 % | −3,40 € | +0,00 % | −1,10 % | 82 → 80 | n° 3 | — |
| **GALD.SW** Galderma Group AG | 2026-12-06 (2026-12-04) | 196,50 CHF | 195,00 CHF | 1 | −0,76 % | −2,46 € | +0,00 % | −1,16 % | 80 → 80 | n° 7 | — |
| **ARGX.BR** argenx SE | 2026-12-06 (2026-12-04) | 1 112,50 EUR | 1 092,50 EUR | 1 | −1,80 % | −20,00 € | +0,00 % | −1,80 % | 81 → 81 | n° 1 | — |

## Lignes vendues

Aucune vente pour l'instant.

## Journal des opérations

| Jour (séance) | Opération | Action | Qté | Prix | Montant | Détail |
|---|---|---|---|---|---|---|
| 2026-12-07 (2026-12-07) | Achat | **DIS** The Walt Disney Company | 1 | 132,94 USD | 122,28 € | n° 10 des meilleures convictions · note 75/100 · confiance élevée |
| 2026-12-07 (2026-12-07) | Achat | **LLY** Eli Lilly and Company | 1 | 1 428,54 USD | 1 313,97 € | n° 7 des meilleures convictions · note 76/100 · confiance élevée |
| 2026-12-07 (2026-12-07) | Achat | **TRGP** Targa Resources Corp. | 1 | 309,38 USD | 284,57 € | n° 8 des meilleures convictions · note 75/100 · confiance élevée |
| 2026-12-07 (2026-12-04) | Achat | **VZN.SW** VZ Holding AG | 1 | 179,40 CHF | 193,58 € | n° 6 des meilleures convictions · note 80/100 · confiance élevée |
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

## Meilleures convictions du 2026-12-07

### S&P 500 + Nasdaq 100

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **REGN** Regeneron Pharmaceuticals, Inc. | 1 035,23 USD | 80 | Achat fort | Élevée | Cours / MM 200 j : 35,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 19,0 % | PEG : 7,16 |
| 2 | **EW** Edwards Lifesciences Corporation | 107,88 USD | 78 | Achat fort | Élevée | Cours / MM 200 j : 22,1 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 12,5 % | PEG : 9,16 ; PER prévisionnel : 31,7 |
| 3 | **A** Agilent Technologies, Inc. | 184,95 USD | 77 | Achat fort | Élevée | Cours / MM 200 j : 30,5 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 5,5 % | PEG : 6,41 ; Cours / actif net : 6,7 |
| 4 | **CBOE** Cboe Global Markets, Inc. | 383,52 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 26,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 15,8 % | Cours / actif net : 6,8 |
| 5 | **HUM** Humana Inc. | 427,56 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 27,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,0 % | Croissance du BPA : -17,9 % ; Marge nette : 0,8 % |
| 6 | **NUE** Nucor Corporation | 266,56 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 14,3 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 4,2 % | PEG : 3,72 |
| 7 | **LLY** Eli Lilly and Company | 1 428,54 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 25,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 8,6 % | Cours / actif net : 31,6 ; PER prévisionnel : 28,1 |
| 8 | **TRGP** Targa Resources Corp. | 309,38 USD | 75 | Achat fort | Élevée | Cours / MM 200 j : 14,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 6,5 % | Cours / actif net : 17,4 ; Dette / capitaux propres : 501 % |
| 9 | **ANET** Arista Networks, Inc. | 191,20 USD | 75 | Achat fort | Élevée | Cours / MM 200 j : 11,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 1,2 % | Cours / actif net : 14,7 ; PER prévisionnel : 31,7 |
| 10 | **DIS** The Walt Disney Company | 132,94 USD | 75 | Achat | Élevée | Cours / MM 200 j : 26,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 15,5 % | Liquidité générale : 0,74 ; Achats / ventes (90 j) : 0 / 1 |

### Europe (STOXX 600)

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **ARGX.BR** argenx SE | 1 092,50 EUR | 81 | Achat fort | Élevée | Cours / MM 200 j : 45,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 33,0 % | Cours / actif net : 9,1 ; Recommandation vs il y a 3 mois : 1,93 → 2,07 |
| 2 | **ALE.WA** Allegro.eu S.A. | 71,12 PLN | 80 | Achat fort | Élevée | Cours / MM 200 j : 65,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 17,9 % | PER prévisionnel : 36,1 ; Cours / actif net : 6,5 |
| 3 | **UCB.BR** UCB SA | 307,00 EUR | 80 | Achat fort | Élevée | Cours / MM 200 j : 26,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 20,7 % | Cours / actif net : 5,0 |
| 4 | **BAMNB.AS** Koninklijke BAM Groep nv | 13,92 EUR | 80 | Achat fort | Moyenne | Cours / MM 200 j : 26,3 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 11,8 % | Liquidité générale : 0,97 |
| 5 | **EUROB.AT** Eurobank S.A. | 4,79 EUR | 80 | Achat fort | Élevée | Cours / MM 200 j : 14,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 4,2 % | — |
| 6 | **VZN.SW** VZ Holding AG | 179,40 CHF | 80 | Achat fort | Élevée | Cours / MM 200 j : 12,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 6,9 % | Force relative 3 mois vs SMI : -5,1 % ; Cours / actif net : 5,9 |
| 7 | **GALD.SW** Galderma Group AG | 195,00 CHF | 80 | Achat fort | Élevée | Cours / MM 200 j : 17,1 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 8,4 % | PER prévisionnel : 35,4 ; Cours / actif net : 6,7 |
| 8 | **VPK.AS** Koninklijke Vopak N.V. | 58,40 EUR | 79 | Achat fort | Élevée | Cours / MM 200 j : 17,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 6,1 % | — |
| 9 | **SOF.BR** Sofina Société Anonyme | 274,60 EUR | 79 | Achat fort | Moyenne | Cours / MM 200 j : 15,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 4,9 % | — |
| 10 | **SAGA-B.ST** AB Sagax (publ) | 196,50 SEK | 79 | Achat fort | Moyenne | Cours / MM 200 j : 14,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 12,1 % | Liquidité générale : 0,12 |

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
| 2026-12-07 | 1117 | — | LLY, TRGP, DIS, VZN.SW | 8 125,45 € | 8 075,19 € | +0,00 € |

_Données de marché : Yahoo Finance (cours, fondamentaux), Google Actualités et flux RSS (actualité), CapitolStockWatch.com (Congrès, CC BY 4.0)._
