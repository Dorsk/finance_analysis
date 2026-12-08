# Simulation de portefeuille : test des « Meilleures convictions »

Dernière mise à jour : **2026-12-08** · 1117 actions analysées sur 1117 (0 échecs) en 3 min.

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
| Lignes détenues | 30 (17 Amérique, 13 Europe) |
| Lignes vendues | 0 |
| Investi (lignes détenues) | 8 862,88 € |
| Valeur actuelle | 8 844,35 € |
| Plus-value latente | −18,53 € (−0,21 %) |
| Plus-value réalisée | +0,00 € |
| **Plus-value totale** | **−18,53 €** |
| Opérations de ce jour | ventes : aucune · achats : VTRS, IR, PLTR, TLX.DE, SOON.SW |

## Comparaison des règles de vente

Deux portefeuilles fictifs, mêmes achats, règles de vente différentes (détail des nouvelles règles en fin de rapport).

| | Règles actuelles | Nouvelles règles |
|---|---|---|
| Valeur des lignes détenues | 8 844,35 € | 8 844,35 € |
| Lignes détenues / vendues | 30 / 0 | 30 / 0 |
| Plus-value réalisée | +0,00 € | +0,00 € |
| **Plus-value totale** | **−18,53 €** | **−18,53 €** |
| Plus-value 1 mois (depuis le début) | −18,28 € (−0,22 %) | −18,28 € (−0,22 %) |
| Plus-value 3 mois (depuis le début) | −18,28 € (−0,22 %) | −18,28 € (−0,22 %) |
| Plus-value 1 an (depuis le début) | −18,28 € (−0,22 %) | −18,28 € (−0,22 %) |
| Pire recul de la plus-value | −29,88 € | −29,88 € |
| Opérations de ce jour | ventes : aucune · achats : VTRS, IR, PLTR, TLX.DE, SOON.SW | ventes : aucune · achats : VTRS, IR, PLTR, TLX.DE, SOON.SW |

## Plus-values par période

| Période | Depuis | Plus-value | En % du capital investi | S&P 500 | STOXX 600 |
|---|---|---|---|---|---|
| 1 jour | 2026-12-07 | +11,60 € | +0,13 % | +0,30 % | −0,27 % |
| 1 mois (depuis le début) | 2026-12-04 | −18,28 € | −0,22 % | −0,72 % | −0,51 % |
| 3 mois (depuis le début) | 2026-12-04 | −18,28 € | −0,22 % | −0,72 % | −0,51 % |
| 6 mois (depuis le début) | 2026-12-04 | −18,28 € | −0,22 % | −0,72 % | −0,51 % |
| 1 an (depuis le début) | 2026-12-04 | −18,28 € | −0,22 % | −0,72 % | −0,51 % |

## Portefeuille S&P 500 + Nasdaq 100

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | S&P 500 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **CBOE** Cboe Global Markets, Inc. | 2026-12-06 (2026-12-04) | 371,25 USD | 385,50 USD | 1 | +3,84 % | +11,85 € | −0,72 % | +4,18 % | 77 → 77 | n° 2 | — |
| **REGN** Regeneron Pharmaceuticals, Inc. | 2026-12-06 (2026-12-04) | 1 018,84 USD | 1 055,54 USD | 1 | +3,60 % | +30,32 € | −0,72 % | +3,94 % | 80 → 79 | n° 1 | — |
| **TRGP** Targa Resources Corp. | 2026-12-07 (2026-12-07) | 309,38 USD | 313,05 USD | 1 | +1,19 % | +3,59 € | +0,30 % | +0,96 % | 75 → 77 | n° 3 | — |
| **LLY** Eli Lilly and Company | 2026-12-07 (2026-12-07) | 1 428,54 USD | 1 430,10 USD | 1 | +0,11 % | +2,43 € | +0,30 % | −0,12 % | 76 → 75 | n° 10 | — |
| **DIS** The Walt Disney Company | 2026-12-07 (2026-12-07) | 132,94 USD | 132,98 USD | 1 | +0,03 % | +0,13 € | +0,30 % | −0,20 % | 75 → 73 | non | — |
| **VTRS** Viatris Inc. | 2026-12-08 (2026-12-08) | 20,55 USD | 20,55 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 77 → 77 | n° 4 | — |
| **IR** Ingersoll Rand Inc. | 2026-12-08 (2026-12-08) | 87,25 USD | 87,25 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 77 → 77 | n° 5 | — |
| **PLTR** Palantir Technologies Inc. | 2026-12-08 (2026-12-08) | 183,14 USD | 183,14 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 76 → 76 | n° 7 | — |
| **A** Agilent Technologies, Inc. | 2026-12-06 (2026-12-04) | 184,37 USD | 184,46 USD | 1 | +0,05 % | −0,54 € | −0,72 % | +0,40 % | 75 → 75 | n° 9 | — |
| **DGX** Quest Diagnostics Incorporated | 2026-12-06 (2026-12-04) | 270,37 USD | 270,47 USD | 1 | +0,04 % | −0,83 € | −0,72 % | +0,39 % | 75 → 72 | non | — |
| **EW** Edwards Lifesciences Corporation | 2026-12-06 (2026-12-04) | 107,67 USD | 107,63 USD | 1 | −0,04 % | −0,41 € | −0,72 % | +0,31 % | 76 → 75 | n° 8 | — |
| **ROP** Roper Technologies, Inc. | 2026-12-06 (2026-12-04) | 492,57 USD | 491,17 USD | 1 | −0,28 % | −2,96 € | −0,72 % | +0,07 % | 76 → 73 | non | — |
| **CPAY** Corpay, Inc. | 2026-12-06 (2026-12-04) | 465,63 USD | 463,36 USD | 1 | −0,49 % | −3,67 € | −0,72 % | −0,13 % | 75 → 71 | non | — |
| **ANET** Arista Networks, Inc. | 2026-12-06 (2026-12-04) | 196,05 USD | 193,95 USD | 1 | −1,07 % | −2,60 € | −0,72 % | −0,72 % | 75 → 77 | n° 6 | — |
| **ULTA** Ulta Beauty, Inc. | 2026-12-06 (2026-12-04) | 673,89 USD | 660,40 USD | 1 | −2,00 % | −14,71 € | −0,72 % | −1,64 % | 76 → 75 | non | — |
| **HUM** Humana Inc. | 2026-12-06 (2026-12-04) | 429,61 USD | 420,15 USD | 1 | −2,20 % | −10,17 € | −0,72 % | −1,84 % | 78 → 74 | non | — |
| **NUE** Nucor Corporation | 2026-12-06 (2026-12-04) | 274,16 USD | 261,75 USD | 1 | −4,53 % | −12,35 € | −0,72 % | −4,16 % | 77 → 74 | non | — |

## Portefeuille Europe (STOXX 600)

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | STOXX 600 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **VPK.AS** Koninklijke Vopak N.V. | 2026-12-06 (2026-12-04) | 56,00 EUR | 58,05 EUR | 1 | +3,66 % | +2,05 € | −0,51 % | +4,17 % | 83 → 81 | n° 2 | — |
| **EUROB.AT** Eurobank S.A. | 2026-12-06 (2026-12-04) | 4,82 EUR | 4,89 EUR | 1 | +1,47 % | +0,07 € | −0,51 % | +1,99 % | 80 → 82 | n° 1 | — |
| **SAGA-B.ST** AB Sagax (publ) | 2026-12-06 (2026-12-04) | 195,30 SEK | 197,80 SEK | 1 | +1,28 % | +0,17 € | −0,51 % | +1,50 % | 79 → 78 | non | — |
| **INDU-C.ST** AB Industrivärden (publ) | 2026-12-06 (2026-12-04) | 532,80 SEK | 537,00 SEK | 1 | +0,79 % | +0,24 € | −0,51 % | +1,01 % | 79 → 79 | n° 6 | — |
| **TLX.DE** Talanx AG | 2026-12-08 (2026-12-08) | 138,90 EUR | 138,90 EUR | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 80 → 80 | n° 3 | — |
| **SOON.SW** Sonova Holding AG | 2026-12-08 (2026-12-08) | 307,40 CHF | 307,40 CHF | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 79 → 79 | n° 9 | — |
| **ALE.WA** Allegro.eu S.A. | 2026-12-06 (2026-12-04) | 70,10 PLN | 70,19 PLN | 1 | +0,13 % | −0,03 € | −0,51 % | +0,33 % | 81 → 79 | n° 5 | — |
| **UCB.BR** UCB SA | 2026-12-06 (2026-12-04) | 310,40 EUR | 309,70 EUR | 1 | −0,23 % | −0,70 € | −0,51 % | +0,29 % | 82 → 78 | non | — |
| **SOF.BR** Sofina Société Anonyme | 2026-12-06 (2026-12-04) | 276,60 EUR | 275,80 EUR | 1 | −0,29 % | −0,80 € | −0,51 % | +0,22 % | 80 → 79 | n° 4 | — |
| **BAMNB.AS** Koninklijke BAM Groep nv | 2026-12-06 (2026-12-04) | 14,00 EUR | 13,91 EUR | 1 | −0,64 % | −0,09 € | −0,51 % | −0,13 % | 80 → 79 | n° 10 | — |
| **VZN.SW** VZ Holding AG | 2026-12-07 (2026-12-04) | 179,40 CHF | 178,40 CHF | 1 | −0,56 % | −1,64 € | −0,51 % | −0,34 % | 80 → 79 | n° 7 | — |
| **ARGX.BR** argenx SE | 2026-12-06 (2026-12-04) | 1 112,50 EUR | 1 099,00 EUR | 1 | −1,21 % | −13,50 € | −0,51 % | −0,70 % | 81 → 79 | n° 8 | — |
| **GALD.SW** Galderma Group AG | 2026-12-06 (2026-12-04) | 196,50 CHF | 193,80 CHF | 1 | −1,37 % | −4,37 € | −0,51 % | −1,54 % | 80 → 78 | non | — |

## Lignes vendues

Aucune vente pour l'instant.

## Journal des opérations

| Jour (séance) | Opération | Action | Qté | Prix | Montant | Détail |
|---|---|---|---|---|---|---|
| 2026-12-08 (2026-12-08) | Achat | **IR** Ingersoll Rand Inc. | 1 | 87,25 USD | 80,31 € | n° 5 des meilleures convictions · note 77/100 · confiance élevée |
| 2026-12-08 (2026-12-08) | Achat | **PLTR** Palantir Technologies Inc. | 1 | 183,14 USD | 168,58 € | n° 7 des meilleures convictions · note 76/100 · confiance élevée |
| 2026-12-08 (2026-12-08) | Achat | **SOON.SW** Sonova Holding AG | 1 | 307,40 CHF | 330,72 € | n° 9 des meilleures convictions · note 79/100 · confiance élevée |
| 2026-12-08 (2026-12-08) | Achat | **TLX.DE** Talanx AG | 1 | 138,90 EUR | 138,90 € | n° 3 des meilleures convictions · note 80/100 · confiance élevée |
| 2026-12-08 (2026-12-08) | Achat | **VTRS** Viatris Inc. | 1 | 20,55 USD | 18,92 € | n° 4 des meilleures convictions · note 77/100 · confiance élevée |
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

## Meilleures convictions du 2026-12-08

### S&P 500 + Nasdaq 100

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **REGN** Regeneron Pharmaceuticals, Inc. | 1 055,54 USD | 79 | Achat fort | Élevée | Cours / MM 200 j : 38,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 20,6 % | PEG : 7,16 |
| 2 | **CBOE** Cboe Global Markets, Inc. | 385,50 USD | 77 | Achat fort | Élevée | Cours / MM 200 j : 26,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 15,5 % | Cours / actif net : 6,8 |
| 3 | **TRGP** Targa Resources Corp. | 313,05 USD | 77 | Achat fort | Élevée | Cours / MM 200 j : 15,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,6 % | Cours / actif net : 17,6 ; Dette / capitaux propres : 501 % |
| 4 | **VTRS** Viatris Inc. | 20,55 USD | 77 | Achat fort | Élevée | Cours / MM 200 j : 23,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,7 % | Marge nette : -4,1 % ; Rentabilité des capitaux (ROE) : -4,2 % |
| 5 | **IR** Ingersoll Rand Inc. | 87,25 USD | 77 | Achat fort | Élevée | Cours / MM 200 j : 9,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,7 % | — |
| 6 | **ANET** Arista Networks, Inc. | 193,95 USD | 77 | Achat fort | Élevée | Cours / MM 200 j : 13,3 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 2,7 % | Cours / actif net : 14,9 ; PER prévisionnel : 32,1 |
| 7 | **PLTR** Palantir Technologies Inc. | 183,14 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 17,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 1,0 % | PER prévisionnel : 71,4 ; Cours / actif net : 39,3 |
| 8 | **EW** Edwards Lifesciences Corporation | 107,63 USD | 75 | Achat fort | Élevée | Cours / MM 200 j : 21,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 11,7 % | PEG : 9,16 ; PER prévisionnel : 31,6 |
| 9 | **A** Agilent Technologies, Inc. | 184,46 USD | 75 | Achat | Élevée | Cours / MM 200 j : 29,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 5,1 % | PEG : 6,41 ; Cours / actif net : 6,7 |
| 10 | **LLY** Eli Lilly and Company | 1 430,10 USD | 75 | Achat | Élevée | Cours / MM 200 j : 25,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 8,4 % | Cours / actif net : 31,7 ; PER prévisionnel : 28,1 |

### Europe (STOXX 600)

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **EUROB.AT** Eurobank S.A. | 4,89 EUR | 82 | Achat fort | Élevée | Cours / MM 200 j : 15,5 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 5,7 % | — |
| 2 | **VPK.AS** Koninklijke Vopak N.V. | 58,05 EUR | 81 | Achat fort | Élevée | Cours / MM 200 j : 21,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 9,1 % | — |
| 3 | **TLX.DE** Talanx AG | 138,90 EUR | 80 | Achat fort | Élevée | Cours / MM 200 j : 19,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,9 % | — |
| 4 | **SOF.BR** Sofina Société Anonyme | 275,80 EUR | 79 | Achat fort | Moyenne | Cours / MM 200 j : 15,1 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 4,1 % | — |
| 5 | **ALE.WA** Allegro.eu S.A. | 70,19 PLN | 79 | Achat fort | Élevée | Cours / MM 200 j : 64,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 16,4 % | PER prévisionnel : 35,6 ; Cours / actif net : 6,4 |
| 6 | **INDU-C.ST** AB Industrivärden (publ) | 537,00 SEK | 79 | Achat fort | Moyenne | Cours / MM 200 j : 5,1 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,3 % | — |
| 7 | **VZN.SW** VZ Holding AG | 178,40 CHF | 79 | Achat fort | Élevée | Cours / MM 200 j : 11,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 5,9 % | Cours / actif net : 5,8 ; Liquidité générale : 0,35 |
| 8 | **ARGX.BR** argenx SE | 1 099,00 EUR | 79 | Achat fort | Élevée | Cours / MM 200 j : 42,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 29,8 % | Cours / actif net : 9,2 ; Recommandation vs il y a 3 mois : 1,93 → 2,07 |
| 9 | **SOON.SW** Sonova Holding AG | 307,40 CHF | 79 | Achat fort | Élevée | Cours / MM 200 j : 36,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 9,4 % | PEG : 2,82 ; Cours / actif net : 6,6 |
| 10 | **BAMNB.AS** Koninklijke BAM Groep nv | 13,91 EUR | 79 | Achat fort | Moyenne | Cours / MM 200 j : 25,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 10,7 % | Liquidité générale : 0,97 |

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
| 2026-12-08 | 1117 | — | VTRS, IR, PLTR, TLX.DE, SOON.SW | 8 862,88 € | 8 844,35 € | +0,00 € |

_Données de marché : Yahoo Finance (cours, fondamentaux), Google Actualités et flux RSS (actualité), CapitolStockWatch.com (Congrès, CC BY 4.0)._
