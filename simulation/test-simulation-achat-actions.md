# Simulation de portefeuille : test des « Meilleures convictions »

Dernière mise à jour : **2026-12-09** · 1117 actions analysées sur 1117 (0 échecs) en 4 min.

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
| Lignes détenues | 36 (20 Amérique, 16 Europe) |
| Lignes vendues | 0 |
| Investi (lignes détenues) | 10 260,01 € |
| Valeur actuelle | 10 210,59 € |
| Plus-value latente | −49,42 € (−0,48 %) |
| Plus-value réalisée | +0,00 € |
| **Plus-value totale** | **−49,42 €** |
| Opérations de ce jour | ventes : aucune · achats : P, URI, HAS, SHELL.AS, TEN.MI, SECT-B.ST |

## Comparaison des règles de vente

Deux portefeuilles fictifs, mêmes achats, règles de vente différentes (détail des nouvelles règles en fin de rapport).

| | Règles actuelles | Nouvelles règles |
|---|---|---|
| Valeur des lignes détenues | 10 210,59 € | 10 210,59 € |
| Lignes détenues / vendues | 36 / 0 | 36 / 0 |
| Plus-value réalisée | +0,00 € | +0,00 € |
| **Plus-value totale** | **−49,42 €** | **−49,42 €** |
| Plus-value 1 mois (depuis le début) | −49,94 € (−0,55 %) | −49,94 € (−0,55 %) |
| Plus-value 3 mois (depuis le début) | −49,94 € (−0,55 %) | −49,94 € (−0,55 %) |
| Plus-value 1 an (depuis le début) | −49,94 € (−0,55 %) | −49,94 € (−0,55 %) |
| Pire recul de la plus-value | −49,94 € | −49,94 € |
| Opérations de ce jour | ventes : aucune · achats : P, URI, HAS, SHELL.AS, TEN.MI, SECT-B.ST | ventes : aucune · achats : P, URI, HAS, SHELL.AS, TEN.MI, SECT-B.ST |

## Plus-values par période

| Période | Depuis | Plus-value | En % du capital investi | S&P 500 | STOXX 600 |
|---|---|---|---|---|---|
| 1 jour | 2026-12-08 | −31,47 € | −0,31 % | −0,17 % | +0,43 % |
| 1 mois (depuis le début) | 2026-12-04 | −49,94 € | −0,55 % | −0,72 % | −0,09 % |
| 3 mois (depuis le début) | 2026-12-04 | −49,94 € | −0,55 % | −0,72 % | −0,09 % |
| 6 mois (depuis le début) | 2026-12-04 | −49,94 € | −0,55 % | −0,72 % | −0,09 % |
| 1 an (depuis le début) | 2026-12-04 | −49,94 € | −0,55 % | −0,72 % | −0,09 % |

## Portefeuille S&P 500 + Nasdaq 100

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | S&P 500 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **CBOE** Cboe Global Markets, Inc. | 2026-12-06 (2026-12-04) | 371,25 USD | 387,36 USD | 1 | +4,34 % | +13,21 € | −0,72 % | +4,57 % | 77 → 75 | n° 10 | — |
| **REGN** Regeneron Pharmaceuticals, Inc. | 2026-12-06 (2026-12-04) | 1 018,84 USD | 1 043,48 USD | 1 | +2,42 % | +18,28 € | −0,72 % | +2,66 % | 80 → 75 | n° 9 | — |
| **PLTR** Palantir Technologies Inc. | 2026-12-08 (2026-12-08) | 183,14 USD | 186,85 USD | 1 | +2,03 % | +3,25 € | −0,00 % | +1,93 % | 76 → 79 | n° 1 | — |
| **TRGP** Targa Resources Corp. | 2026-12-07 (2026-12-07) | 309,38 USD | 313,91 USD | 1 | +1,46 % | +4,10 € | +0,30 % | +1,14 % | 75 → 75 | non | — |
| **IR** Ingersoll Rand Inc. | 2026-12-08 (2026-12-08) | 87,25 USD | 88,24 USD | 1 | +1,13 % | +0,83 € | −0,00 % | +1,04 % | 77 → 78 | n° 3 | — |
| **P** Everpure, Inc. | 2026-12-09 (2026-12-09) | 113,98 USD | 113,98 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 76 → 76 | n° 4 | — |
| **URI** United Rentals, Inc. | 2026-12-09 (2026-12-09) | 1 164,98 USD | 1 164,98 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 76 → 76 | n° 5 | — |
| **HAS** Hasbro, Inc. | 2026-12-09 (2026-12-09) | 119,90 USD | 119,90 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 75 → 75 | n° 8 | — |
| **DIS** The Walt Disney Company | 2026-12-07 (2026-12-07) | 132,94 USD | 132,60 USD | 1 | −0,26 % | −0,34 € | +0,30 % | −0,58 % | 75 → 72 | non | — |
| **DGX** Quest Diagnostics Incorporated | 2026-12-06 (2026-12-04) | 270,37 USD | 270,76 USD | 1 | +0,14 % | −0,81 € | −0,72 % | +0,40 % | 75 → 71 | non | — |
| **ANET** Arista Networks, Inc. | 2026-12-06 (2026-12-04) | 196,05 USD | 195,82 USD | 1 | −0,12 % | −1,05 € | −0,72 % | +0,14 % | 75 → 79 | n° 2 | — |
| **CPAY** Corpay, Inc. | 2026-12-06 (2026-12-04) | 465,63 USD | 463,63 USD | 1 | −0,43 % | −3,84 € | −0,72 % | −0,17 % | 75 → 71 | non | — |
| **LLY** Eli Lilly and Company | 2026-12-07 (2026-12-07) | 1 428,54 USD | 1 414,29 USD | 1 | −1,00 % | −13,39 € | +0,30 % | −1,32 % | 76 → 72 | non | — |
| **A** Agilent Technologies, Inc. | 2026-12-06 (2026-12-04) | 184,37 USD | 182,69 USD | 1 | −0,91 % | −2,34 € | −0,72 % | −0,65 % | 75 → 73 | non | — |
| **ROP** Roper Technologies, Inc. | 2026-12-06 (2026-12-04) | 492,57 USD | 486,79 USD | 1 | −1,17 % | −7,43 € | −0,72 % | −0,91 % | 76 → 72 | non | — |
| **EW** Edwards Lifesciences Corporation | 2026-12-06 (2026-12-04) | 107,67 USD | 106,36 USD | 1 | −1,22 % | −1,67 € | −0,72 % | −0,96 % | 76 → 73 | non | — |
| **HUM** Humana Inc. | 2026-12-06 (2026-12-04) | 429,61 USD | 423,46 USD | 1 | −1,43 % | −7,51 € | −0,72 % | −1,17 % | 78 → 76 | n° 7 | — |
| **VTRS** Viatris Inc. | 2026-12-08 (2026-12-08) | 20,55 USD | 20,17 USD | 1 | −1,85 % | −0,37 € | −0,00 % | −1,94 % | 77 → 72 | non | — |
| **NUE** Nucor Corporation | 2026-12-06 (2026-12-04) | 274,16 USD | 266,85 USD | 1 | −2,67 % | −7,90 € | −0,72 % | −2,40 % | 77 → 76 | n° 6 | — |
| **ULTA** Ulta Beauty, Inc. | 2026-12-06 (2026-12-04) | 673,89 USD | 649,28 USD | 1 | −3,65 % | −25,53 € | −0,72 % | −3,38 % | 76 → 71 | non | — |

## Portefeuille Europe (STOXX 600)

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | STOXX 600 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **VPK.AS** Koninklijke Vopak N.V. | 2026-12-06 (2026-12-04) | 56,00 EUR | 58,70 EUR | 1 | +4,82 % | +2,70 € | −0,09 % | +4,91 % | 83 → 81 | n° 3 | — |
| **EUROB.AT** Eurobank S.A. | 2026-12-06 (2026-12-04) | 4,82 EUR | 4,93 EUR | 1 | +2,37 % | +0,11 € | −0,09 % | +2,45 % | 80 → 81 | n° 2 | — |
| **SAGA-B.ST** AB Sagax (publ) | 2026-12-06 (2026-12-04) | 195,30 SEK | 199,70 SEK | 1 | +2,25 % | +0,35 € | −0,09 % | +2,07 % | 79 → 79 | non | — |
| **INDU-C.ST** AB Industrivärden (publ) | 2026-12-06 (2026-12-04) | 532,80 SEK | 541,60 SEK | 1 | +1,65 % | +0,66 € | −0,09 % | +1,47 % | 79 → 79 | n° 8 | — |
| **ALE.WA** Allegro.eu S.A. | 2026-12-06 (2026-12-04) | 70,10 PLN | 71,09 PLN | 1 | +1,41 % | +0,20 € | −0,09 % | +1,38 % | 81 → 81 | n° 5 | — |
| **VZN.SW** VZ Holding AG | 2026-12-07 (2026-12-04) | 179,40 CHF | 181,00 CHF | 1 | +0,89 % | +1,21 € | −0,09 % | +0,71 % | 80 → 82 | n° 1 | — |
| **TLX.DE** Talanx AG | 2026-12-08 (2026-12-08) | 138,90 EUR | 139,70 EUR | 1 | +0,58 % | +0,80 € | +0,43 % | +0,15 % | 80 → 78 | non | — |
| **BAMNB.AS** Koninklijke BAM Groep nv | 2026-12-06 (2026-12-04) | 14,00 EUR | 14,05 EUR | 1 | +0,36 % | +0,05 € | −0,09 % | +0,45 % | 80 → 79 | non | — |
| **SOF.BR** Sofina Société Anonyme | 2026-12-06 (2026-12-04) | 276,60 EUR | 276,80 EUR | 1 | +0,07 % | +0,20 € | −0,09 % | +0,16 % | 80 → 81 | n° 4 | — |
| **SHELL.AS** Shell plc | 2026-12-09 (2026-12-09) | 45,84 EUR | 45,84 EUR | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 80 → 80 | n° 6 | — |
| **TEN.MI** Tenaris S.A. | 2026-12-09 (2026-12-09) | 28,10 EUR | 28,10 EUR | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 80 → 80 | n° 7 | — |
| **SECT-B.ST** Sectra AB (publ) | 2026-12-09 (2026-12-09) | 413,80 SEK | 413,80 SEK | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 79 → 79 | n° 9 | — |
| **UCB.BR** UCB SA | 2026-12-06 (2026-12-04) | 310,40 EUR | 308,90 EUR | 1 | −0,48 % | −1,50 € | −0,09 % | −0,39 % | 82 → 79 | n° 10 | — |
| **SOON.SW** Sonova Holding AG | 2026-12-08 (2026-12-08) | 307,40 CHF | 304,60 CHF | 1 | −0,91 % | −2,92 € | +0,43 % | −1,31 % | 79 → 74 | non | — |
| **ARGX.BR** argenx SE | 2026-12-06 (2026-12-04) | 1 112,50 EUR | 1 100,50 EUR | 1 | −1,08 % | −12,00 € | −0,09 % | −0,99 % | 81 → 78 | non | — |
| **GALD.SW** Galderma Group AG | 2026-12-06 (2026-12-04) | 196,50 CHF | 191,50 CHF | 1 | −2,54 % | −6,78 € | −0,09 % | −3,10 % | 80 → 78 | non | — |

## Lignes vendues

Aucune vente pour l'instant.

## Journal des opérations

| Jour (séance) | Opération | Action | Qté | Prix | Montant | Détail |
|---|---|---|---|---|---|---|
| 2026-12-09 (2026-12-09) | Achat | **HAS** Hasbro, Inc. | 1 | 119,90 USD | 110,26 € | n° 8 des meilleures convictions · note 75/100 · confiance élevée |
| 2026-12-09 (2026-12-09) | Achat | **P** Everpure, Inc. | 1 | 113,98 USD | 104,81 € | n° 4 des meilleures convictions · note 76/100 · confiance élevée |
| 2026-12-09 (2026-12-09) | Achat | **SECT-B.ST** Sectra AB (publ) | 1 | 413,80 SEK | 36,80 € | n° 9 des meilleures convictions · note 79/100 · confiance élevée |
| 2026-12-09 (2026-12-09) | Achat | **SHELL.AS** Shell plc | 1 | 45,84 EUR | 45,84 € | n° 6 des meilleures convictions · note 80/100 · confiance élevée |
| 2026-12-09 (2026-12-09) | Achat | **TEN.MI** Tenaris S.A. | 1 | 28,10 EUR | 28,10 € | n° 7 des meilleures convictions · note 80/100 · confiance élevée |
| 2026-12-09 (2026-12-09) | Achat | **URI** United Rentals, Inc. | 1 | 1 164,98 USD | 1 071,32 € | n° 5 des meilleures convictions · note 76/100 · confiance élevée |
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

## Meilleures convictions du 2026-12-09

### S&P 500 + Nasdaq 100

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **PLTR** Palantir Technologies Inc. | 186,85 USD | 79 | Achat fort | Élevée | Cours / MM 200 j : 19,5 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,0 % | PER prévisionnel : 72,8 ; Cours / actif net : 40,1 |
| 2 | **ANET** Arista Networks, Inc. | 195,82 USD | 79 | Achat fort | Élevée | Cours / MM 200 j : 14,1 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,8 % | Cours / actif net : 15,0 ; PER prévisionnel : 32,4 |
| 3 | **IR** Ingersoll Rand Inc. | 88,24 USD | 78 | Achat fort | Élevée | Cours / MM 200 j : 10,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 8,5 % | — |
| 4 | **P** Everpure, Inc. | 113,98 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 26,4 % ; MM 50 / MM 200 : croisement haussier ; Perf. 1 mois : 10,8 % | Cours / MM 50 j : -5,3 % ; Cours / actif net : 22,5 |
| 5 | **URI** United Rentals, Inc. | 1 164,98 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 16,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 6,8 % | Cours / actif net : 7,4 ; Dette / capitaux propres : 164 % |
| 6 | **NUE** Nucor Corporation | 266,85 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 13,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,8 % | PEG : 3,88 |
| 7 | **HUM** Humana Inc. | 423,46 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 25,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 1,6 % | Croissance du BPA : -17,9 % ; Marge nette : 0,8 % |
| 8 | **HAS** Hasbro, Inc. | 119,90 USD | 75 | Achat fort | Élevée | Cours / MM 200 j : 25,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 8,8 % | Cours / actif net : 18,4 ; Dette / capitaux propres : 410 % |
| 9 | **REGN** Regeneron Pharmaceuticals, Inc. | 1 043,48 USD | 75 | Achat fort | Élevée | Cours / MM 200 j : 36,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 18,4 % | PEG : 7,28 |
| 10 | **CBOE** Cboe Global Markets, Inc. | 387,36 USD | 75 | Achat fort | Élevée | Cours / MM 200 j : 27,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 15,1 % | Cours / actif net : 6,8 |

### Europe (STOXX 600)

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **VZN.SW** VZ Holding AG | 181,00 CHF | 82 | Achat fort | Élevée | Cours / MM 200 j : 13,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,2 % | Cours / actif net : 5,9 ; Liquidité générale : 0,35 |
| 2 | **EUROB.AT** Eurobank S.A. | 4,93 EUR | 81 | Achat fort | Élevée | Cours / MM 200 j : 16,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 6,6 % | — |
| 3 | **VPK.AS** Koninklijke Vopak N.V. | 58,70 EUR | 81 | Achat fort | Élevée | Cours / MM 200 j : 22,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 9,9 % | — |
| 4 | **SOF.BR** Sofina Société Anonyme | 276,80 EUR | 81 | Achat fort | Moyenne | Cours / MM 200 j : 15,5 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 4,2 % | — |
| 5 | **ALE.WA** Allegro.eu S.A. | 71,09 PLN | 81 | Achat fort | Élevée | Cours / MM 200 j : 65,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 17,1 % | PER prévisionnel : 36,1 ; Cours / actif net : 6,5 |
| 6 | **SHELL.AS** Shell plc | 45,84 EUR | 80 | Achat fort | Élevée | Cours / MM 200 j : 14,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 1,6 % | — |
| 7 | **TEN.MI** Tenaris S.A. | 28,10 EUR | 80 | Achat fort | Élevée | Cours / MM 200 j : 11,5 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,3 % | — |
| 8 | **INDU-C.ST** AB Industrivärden (publ) | 541,60 SEK | 79 | Achat fort | Moyenne | Cours / MM 200 j : 5,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 4,1 % | — |
| 9 | **SECT-B.ST** Sectra AB (publ) | 413,80 SEK | 79 | Achat fort | Élevée | Cours / MM 200 j : 45,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 22,4 % | PER prévisionnel : 123,2 ; PEG : 7,08 |
| 10 | **UCB.BR** UCB SA | 308,90 EUR | 79 | Achat fort | Élevée | Cours / MM 200 j : 25,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 17,3 % | Cours / actif net : 5,1 |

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
| 2026-12-09 | 1117 | — | P, URI, HAS, SHELL.AS, TEN.MI, SECT-B.ST | 10 260,01 € | 10 210,59 € | +0,00 € |

_Données de marché : Yahoo Finance (cours, fondamentaux), Google Actualités et flux RSS (actualité), CapitolStockWatch.com (Congrès, CC BY 4.0)._
