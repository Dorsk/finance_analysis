# Simulation de portefeuille : test des « Meilleures convictions »

Dernière mise à jour : **2026-12-17** · 1117 actions analysées sur 1117 (0 échecs) en 3 min.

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
| Lignes détenues | 51 (28 Amérique, 23 Europe) |
| Lignes vendues | 12 |
| Investi (lignes détenues) | 15 366,77 € |
| Valeur actuelle | 15 263,23 € |
| Plus-value latente | −103,54 € (−0,67 %) |
| Plus-value réalisée | −159,86 € |
| **Plus-value totale** | **−263,40 €** |
| Opérations de ce jour | ventes : GALD.SW · achats : MPWR, MYCR.ST, HILS.L, SCT.L |

## Comparaison des règles de vente

Deux portefeuilles fictifs, mêmes achats, règles de vente différentes (détail des nouvelles règles en fin de rapport).

| | Règles actuelles | Nouvelles règles |
|---|---|---|
| Valeur des lignes détenues | 15 263,23 € | 15 870,14 € |
| Lignes détenues / vendues | 51 / 12 | 56 / 7 |
| Plus-value réalisée | −159,86 € | −193,35 € |
| **Plus-value totale** | **−263,40 €** | **−283,85 €** |
| Plus-value 1 mois (depuis le début) | −263,33 € (−2,33 %) | −283,79 € (−2,39 %) |
| Plus-value 3 mois (depuis le début) | −263,33 € (−2,33 %) | −283,79 € (−2,39 %) |
| Plus-value 1 an (depuis le début) | −263,33 € (−2,33 %) | −283,79 € (−2,39 %) |
| Pire recul de la plus-value | −528,43 € | −557,13 € |
| Opérations de ce jour | ventes : GALD.SW · achats : MPWR, MYCR.ST, HILS.L, SCT.L | ventes : EUROB.AT · achats : MPWR, MYCR.ST, HILS.L, SCT.L |

## Plus-values par période

| Période | Depuis | Plus-value | En % du capital investi | S&P 500 | STOXX 600 |
|---|---|---|---|---|---|
| 1 jour | 2026-12-16 | +168,32 € | +1,10 % | +3,19 % | +1,20 % |
| 1 mois (depuis le début) | 2026-12-04 | −263,33 € | −2,33 % | −1,38 % | −3,05 % |
| 3 mois (depuis le début) | 2026-12-04 | −263,33 € | −2,33 % | −1,38 % | −3,05 % |
| 6 mois (depuis le début) | 2026-12-04 | −263,33 € | −2,33 % | −1,38 % | −3,05 % |
| 1 an (depuis le début) | 2026-12-04 | −263,33 € | −2,33 % | −1,38 % | −3,05 % |

## Portefeuille S&P 500 + Nasdaq 100

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | S&P 500 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **ANET** Arista Networks, Inc. | 2026-12-06 (2026-12-04) | 196,05 USD | 219,67 USD | 1 | +12,05 % | +23,58 € | −1,38 % | +14,40 % | 75 → 80 | n° 1 | — |
| **P** Everpure, Inc. | 2026-12-09 (2026-12-09) | 113,98 USD | 127,02 USD | 1 | +11,45 % | +13,56 € | −0,66 % | +13,60 % | 76 → 76 | n° 6 | — |
| **PLTR** Palantir Technologies Inc. | 2026-12-08 (2026-12-08) | 183,14 USD | 194,80 USD | 1 | +6,37 % | +12,96 € | −0,66 % | +8,35 % | 76 → 79 | n° 2 | — |
| **SNPS** Synopsys, Inc. | 2026-12-14 (2026-12-14) | 453,55 USD | 474,32 USD | 1 | +4,58 % | +19,85 € | +3,04 % | +1,67 % | 74 → 78 | n° 3 | — |
| **META** Meta Platforms, Inc. | 2026-12-11 (2026-12-11) | 682,24 USD | 703,80 USD | 1 | +3,16 % | +23,37 € | +1,64 % | +2,05 % | 73 → 75 | non | — |
| **SHOP** Shopify Inc. | 2026-12-14 (2026-12-14) | 164,23 USD | 166,63 USD | 1 | +1,46 % | +2,42 € | +3,04 % | −1,45 % | 72 → 71 | non | — |
| **HWM** Howmet Aerospace Inc. | 2026-12-14 (2026-12-14) | 237,61 USD | 240,92 USD | 1 | +1,39 % | +3,35 € | +3,04 % | −1,52 % | 70 → 70 | non | — |
| **WAT** Waters Corporation | 2026-12-16 (2026-12-16) | 474,85 USD | 484,42 USD | 1 | +2,02 % | +6,31 € | +3,73 % | −2,31 % | 71 → 74 | non | — |
| **REGN** Regeneron Pharmaceuticals, Inc. | 2026-12-06 (2026-12-04) | 1 018,84 USD | 1 023,72 USD | 1 | +0,48 % | +12,70 € | −1,38 % | +2,73 % | 80 → 76 | n° 8 | — |
| **DGX** Quest Diagnostics Incorporated | 2026-12-06 (2026-12-04) | 270,37 USD | 271,33 USD | 1 | +0,36 % | +3,06 € | −1,38 % | +2,60 % | 75 → 74 | non | — |
| **DHR** Danaher Corporation | 2026-12-16 (2026-12-16) | 230,21 USD | 234,16 USD | 1 | +1,72 % | +2,42 € | +3,73 % | −2,61 % | 71 → 76 | n° 9 | — |
| **DG** Dollar General Corporation | 2026-12-11 (2026-12-11) | 139,82 USD | 140,44 USD | 1 | +0,45 % | +1,25 € | +1,64 % | −0,68 % | 71 → 75 | non | — |
| **SN** SharkNinja, Inc. | 2026-12-10 (2026-12-10) | 246,83 USD | 248,44 USD | 1 | +0,65 % | +2,22 € | +2,13 % | −1,16 % | 71 → 75 | non | — |
| **TDY** Teledyne Technologies Incorporated | 2026-12-11 (2026-12-11) | 656,31 USD | 658,51 USD | 1 | +0,34 % | +5,21 € | +1,64 % | −0,79 % | 71 → 74 | non | — |
| **HUM** Humana Inc. | 2026-12-06 (2026-12-04) | 429,61 USD | 429,11 USD | 1 | −0,12 % | +2,97 € | −1,38 % | +2,13 % | 78 → 77 | n° 4 | — |
| **CPAY** Corpay, Inc. | 2026-12-06 (2026-12-04) | 465,63 USD | 462,51 USD | 1 | −0,67 % | +0,82 € | −1,38 % | +1,57 % | 75 → 75 | n° 10 | — |
| **MPWR** Monolithic Power Systems, Inc. | 2026-12-17 (2026-12-17) | 1 539,97 USD | 1 539,97 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 76 → 76 | n° 7 | — |
| **EW** Edwards Lifesciences Corporation | 2026-12-06 (2026-12-04) | 107,67 USD | 106,30 USD | 1 | −1,27 % | −0,42 € | −1,38 % | +0,96 % | 76 → 75 | non | — |
| **ABNB** Airbnb, Inc. | 2026-12-10 (2026-12-10) | 184,07 USD | 182,45 USD | 1 | −0,88 % | −0,98 € | +2,13 % | −2,70 % | 70 → 72 | non | — |
| **RMD** ResMed Inc. | 2026-12-14 (2026-12-14) | 239,58 USD | 237,10 USD | 1 | −1,04 % | −2,05 € | +3,04 % | −3,95 % | 70 → 61 | non | — |
| **BIIB** Biogen Inc. | 2026-12-10 (2026-12-10) | 301,41 USD | 296,52 USD | 1 | −1,62 % | −3,68 € | +2,13 % | −3,44 % | 71 → 69 | non | — |
| **TRGP** Targa Resources Corp. | 2026-12-07 (2026-12-07) | 309,38 USD | 298,92 USD | 1 | −3,38 % | −6,00 € | −0,36 % | −1,75 % | 75 → 73 | non | — |
| **VRSK** Verisk Analytics, Inc. | 2026-12-10 (2026-12-10) | 211,29 USD | 204,88 USD | 1 | −3,03 % | −5,36 € | +2,13 % | −4,86 % | 74 → 64 | non | — |
| **DIS** The Walt Disney Company | 2026-12-07 (2026-12-07) | 132,94 USD | 126,37 USD | 1 | −4,94 % | −4,51 € | −0,36 % | −3,33 % | 75 → 68 | non | — |
| **IR** Ingersoll Rand Inc. | 2026-12-08 (2026-12-08) | 87,25 USD | 82,73 USD | 1 | −5,18 % | −3,22 € | −0,66 % | −3,34 % | 77 → 66 | non | — |
| **LLY** Eli Lilly and Company | 2026-12-07 (2026-12-07) | 1 428,54 USD | 1 325,00 USD | 1 | −7,25 % | −79,20 € | −0,36 % | −5,67 % | 76 → 63 | non | — |
| **ULTA** Ulta Beauty, Inc. | 2026-12-06 (2026-12-04) | 673,89 USD | 620,21 USD | 1 | −7,97 % | −44,63 € | −1,38 % | −5,79 % | 76 → 61 | non | — |
| **ROP** Roper Technologies, Inc. | 2026-12-06 (2026-12-04) | 492,57 USD | 445,42 USD | 1 | −9,57 % | −40,00 € | −1,38 % | −7,41 % | 76 → 61 | non | — |

## Portefeuille Europe (STOXX 600)

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | STOXX 600 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **VPK.AS** Koninklijke Vopak N.V. | 2026-12-06 (2026-12-04) | 56,00 EUR | 58,25 EUR | 1 | +4,02 % | +2,25 € | −3,05 % | +7,07 % | 83 → 82 | n° 1 | — |
| **REY.MI** Reply S.p.A. | 2026-12-16 (2026-12-16) | 134,50 EUR | 139,50 EUR | 1 | +3,72 % | +5,00 € | +1,20 % | +2,52 % | 75 → 77 | non | — |
| **DEMANT.CO** Demant A/S | 2026-12-16 (2026-12-16) | 383,40 DKK | 395,60 DKK | 1 | +3,18 % | +1,63 € | +1,20 % | +1,99 % | 75 → 78 | n° 10 | — |
| **ALE.WA** Allegro.eu S.A. | 2026-12-06 (2026-12-04) | 70,10 PLN | 71,74 PLN | 1 | +2,34 % | +0,35 € | −3,05 % | +5,27 % | 81 → 79 | n° 5 | — |
| **SUBC.OL** Subsea 7 S.A. | 2026-12-14 (2026-12-11) | 377,60 NOK | 382,80 NOK | 1 | +1,38 % | +0,68 € | −1,11 % | +3,04 % | 76 → 77 | non | — |
| **BFT.WA** Benefit Systems S.A. | 2026-12-16 (2026-12-16) | 6 800,00 PLN | 6 875,00 PLN | 1 | +1,10 % | +24,82 € | +1,20 % | +0,44 % | 78 → 77 | non | — |
| **SAGA-B.ST** AB Sagax (publ) | 2026-12-06 (2026-12-04) | 195,30 SEK | 198,70 SEK | 1 | +1,74 % | +0,14 € | −3,05 % | +3,86 % | 79 → 74 | non | — |
| **SOF.BR** Sofina Société Anonyme | 2026-12-06 (2026-12-04) | 276,60 EUR | 278,80 EUR | 1 | +0,80 % | +2,20 € | −3,05 % | +3,85 % | 80 → 82 | n° 2 | — |
| **MYCR.ST** Mycronic AB (publ) | 2026-12-17 (2026-12-17) | 316,40 SEK | 316,40 SEK | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 79 → 79 | n° 4 | — |
| **HILS.L** Hill & Smith PLC | 2026-12-17 (2026-12-17) | 3 195,00 GBp | 3 195,00 GBp | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 79 → 79 | n° 6 | — |
| **SCT.L** Softcat plc | 2026-12-17 (2026-12-17) | 1 936,00 GBp | 1 936,00 GBp | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 78 → 78 | n° 8 | — |
| **SOON.SW** Sonova Holding AG | 2026-12-08 (2026-12-08) | 307,40 CHF | 307,00 CHF | 1 | −0,13 % | −0,55 € | −2,55 % | +2,39 % | 79 → 76 | non | — |
| **BBY.L** Balfour Beatty plc | 2026-12-14 (2026-12-14) | 958,00 GBp | 953,00 GBp | 1 | −0,52 % | −0,09 € | −1,11 % | +0,33 % | 76 → 75 | non | — |
| **SECT-B.ST** Sectra AB (publ) | 2026-12-09 (2026-12-09) | 413,80 SEK | 411,20 SEK | 1 | −0,63 % | −0,47 € | −2,97 % | +1,69 % | 79 → 78 | n° 9 | — |
| **LOOMIS.ST** Loomis AB (publ) | 2026-12-11 (2026-12-11) | 566,00 SEK | 557,50 SEK | 1 | −1,50 % | −0,95 € | −1,11 % | −0,78 % | 76 → 71 | non | — |
| **SAN.PA** Sanofi | 2026-12-11 (2026-12-11) | 98,33 EUR | 96,44 EUR | 1 | −1,92 % | −1,89 € | −1,11 % | −0,82 % | 76 → 71 | non | — |
| **BAMNB.AS** Koninklijke BAM Groep nv | 2026-12-06 (2026-12-04) | 14,00 EUR | 13,73 EUR | 1 | −1,93 % | −0,27 € | −3,05 % | +1,13 % | 80 → 74 | non | — |
| **INDU-C.ST** AB Industrivärden (publ) | 2026-12-06 (2026-12-04) | 532,80 SEK | 524,80 SEK | 1 | −1,50 % | −1,14 € | −3,05 % | +0,65 % | 79 → 65 | non | — |
| **TLX.DE** Talanx AG | 2026-12-08 (2026-12-08) | 138,90 EUR | 134,40 EUR | 1 | −3,24 % | −4,50 € | −2,55 % | −0,69 % | 80 → 70 | non | — |
| **ENX.PA** Euronext N.V. | 2026-12-16 (2026-12-16) | 176,80 EUR | 170,50 EUR | 1 | −3,56 % | −6,30 € | +1,20 % | −4,76 % | 77 → 63 | non | — |
| **TEN.MI** Tenaris S.A. | 2026-12-09 (2026-12-09) | 28,10 EUR | 27,08 EUR | 1 | −3,63 % | −1,02 € | −2,97 % | −0,66 % | 80 → 81 | n° 3 | — |
| **ARGX.BR** argenx SE | 2026-12-06 (2026-12-04) | 1 112,50 EUR | 1 064,00 EUR | 1 | −4,36 % | −48,50 € | −3,05 % | −1,31 % | 81 → 75 | non | — |
| **UCB.BR** UCB SA | 2026-12-06 (2026-12-04) | 310,40 EUR | 289,50 EUR | 1 | −6,73 % | −20,90 € | −3,05 % | −3,68 % | 82 → 74 | non | — |

## Lignes vendues

| Action | Achat | Vente | Prix d'achat → de vente | Plus-value | En € | Raison |
|---|---|---|---|---|---|---|
| **GALD.SW** Galderma Group AG | 2026-12-06 | 2026-12-17 | 196,50 CHF → 179,45 CHF | −8,68 % | −19,88 € | Piège potentiel : actualité négative |
| **VTRS** Viatris Inc. | 2026-12-08 | 2026-12-16 | 20,55 USD → 19,35 USD | −5,84 % | −0,78 € | Piège potentiel : actualité négative |
| **EUROB.AT** Eurobank S.A. | 2026-12-06 | 2026-12-16 | 4,82 EUR → 4,58 EUR | −4,90 % | −0,24 € | Piège potentiel : analyse complète bien moins bonne |
| **RCL** Royal Caribbean Cruises Ltd. | 2026-12-11 | 2026-12-14 | 330,20 USD → 316,00 USD | −4,30 % | −11,99 € | Piège potentiel : analyse complète bien moins bonne |
| **HAS** Hasbro, Inc. | 2026-12-09 | 2026-12-14 | 119,90 USD → 117,73 USD | −1,81 % | −0,68 € | Piège potentiel : actualité négative |
| **CBOE** Cboe Global Markets, Inc. | 2026-12-06 | 2026-12-14 | 371,25 USD → 367,36 USD | −1,05 % | −1,06 € | Piège potentiel : actualité négative |
| **ETE.AT** National Bank of Greece S.A. | 2026-12-10 | 2026-12-11 | 17,25 EUR → 16,45 EUR | −4,61 % | −0,80 € | Piège potentiel : analyse complète bien moins bonne |
| **SHELL.AS** Shell plc | 2026-12-09 | 2026-12-11 | 45,84 EUR → 43,13 EUR | −5,91 % | −2,71 € | Piège potentiel : actualité négative |
| **URI** United Rentals, Inc. | 2026-12-09 | 2026-12-11 | 1 164,98 USD → 1 055,15 USD | −9,43 % | −93,09 € | Piège potentiel : analyse complète bien moins bonne |
| **A** Agilent Technologies, Inc. | 2026-12-06 | 2026-12-11 | 184,37 USD → 175,73 USD | −4,69 % | −7,42 € | Piège potentiel : analyse complète bien moins bonne |
| **VZN.SW** VZ Holding AG | 2026-12-07 | 2026-12-10 | 179,40 CHF → 177,60 CHF | −1,00 % | −2,91 € | Piège potentiel : actualité négative |
| **NUE** Nucor Corporation | 2026-12-06 | 2026-12-10 | 274,16 USD → 252,93 USD | −7,74 % | −18,32 € | Piège potentiel : analyse complète bien moins bonne |

## Journal des opérations

| Jour (séance) | Opération | Action | Qté | Prix | Montant | Détail |
|---|---|---|---|---|---|---|
| 2026-12-17 (2026-12-17) | Vente | **GALD.SW** Galderma Group AG | 1 | 179,45 CHF | 192,99 € | Piège potentiel : actualité négative · −19,88 € |
| 2026-12-17 (2026-12-17) | Achat | **HILS.L** Hill & Smith PLC | 1 | 3 195,00 GBp | 38,12 € | n° 6 des meilleures convictions · note 79/100 · confiance élevée |
| 2026-12-17 (2026-12-17) | Achat | **MPWR** Monolithic Power Systems, Inc. | 1 | 1 539,97 USD | 1 435,10 € | n° 7 des meilleures convictions · note 76/100 · confiance élevée |
| 2026-12-17 (2026-12-17) | Achat | **MYCR.ST** Mycronic AB (publ) | 1 | 316,40 SEK | 27,96 € | n° 4 des meilleures convictions · note 79/100 · confiance élevée |
| 2026-12-17 (2026-12-17) | Achat | **SCT.L** Softcat plc | 1 | 1 936,00 GBp | 23,10 € | n° 8 des meilleures convictions · note 78/100 · confiance élevée |
| 2026-12-16 (2026-12-16) | Vente | **EUROB.AT** Eurobank S.A. | 1 | 4,58 EUR | 4,58 € | Piège potentiel : analyse complète bien moins bonne · −0,24 € |
| 2026-12-16 (2026-12-16) | Vente | **VTRS** Viatris Inc. | 1 | 19,35 USD | 18,14 € | Piège potentiel : actualité négative · −0,78 € |
| 2026-12-16 (2026-12-16) | Achat | **BFT.WA** Benefit Systems S.A. | 1 | 6 800,00 PLN | 1 521,90 € | n° 2 des meilleures convictions · note 78/100 · confiance élevée |
| 2026-12-16 (2026-12-16) | Achat | **DEMANT.CO** Demant A/S | 1 | 383,40 DKK | 51,29 € | n° 8 des meilleures convictions · note 75/100 · confiance élevée |
| 2026-12-16 (2026-12-16) | Achat | **DHR** Danaher Corporation | 1 | 230,21 USD | 215,79 € | n° 9 des meilleures convictions · note 71/100 · confiance moyenne |
| 2026-12-16 (2026-12-16) | Achat | **ENX.PA** Euronext N.V. | 1 | 176,80 EUR | 176,80 € | n° 5 des meilleures convictions · note 77/100 · confiance élevée |
| 2026-12-16 (2026-12-16) | Achat | **REY.MI** Reply S.p.A. | 1 | 134,50 EUR | 134,50 € | n° 9 des meilleures convictions · note 75/100 · confiance élevée |
| 2026-12-16 (2026-12-16) | Achat | **WAT** Waters Corporation | 1 | 474,85 USD | 445,12 € | n° 10 des meilleures convictions · note 71/100 · confiance moyenne |
| 2026-12-14 (2026-12-14) | Vente | **CBOE** Cboe Global Markets, Inc. | 1 | 367,36 USD | 341,94 € | Piège potentiel : actualité négative · −1,06 € |
| 2026-12-14 (2026-12-14) | Vente | **HAS** Hasbro, Inc. | 1 | 117,73 USD | 109,58 € | Piège potentiel : actualité négative · −0,68 € |
| 2026-12-14 (2026-12-14) | Vente | **RCL** Royal Caribbean Cruises Ltd. | 1 | 316,00 USD | 294,13 € | Piège potentiel : analyse complète bien moins bonne · −11,99 € |
| 2026-12-14 (2026-12-14) | Achat | **BBY.L** Balfour Beatty plc | 1 | 958,00 GBp | 11,46 € | n° 6 des meilleures convictions · note 76/100 · confiance élevée |
| 2026-12-14 (2026-12-14) | Achat | **HWM** Howmet Aerospace Inc. | 1 | 237,61 USD | 221,17 € | n° 10 des meilleures convictions · note 70/100 · confiance moyenne |
| 2026-12-14 (2026-12-14) | Achat | **RMD** ResMed Inc. | 1 | 239,58 USD | 223,00 € | n° 9 des meilleures convictions · note 70/100 · confiance moyenne |
| 2026-12-14 (2026-12-14) | Achat | **SHOP** Shopify Inc. | 1 | 164,23 USD | 152,87 € | n° 4 des meilleures convictions · note 72/100 · confiance moyenne |
| 2026-12-14 (2026-12-14) | Achat | **SNPS** Synopsys, Inc. | 1 | 453,55 USD | 422,16 € | n° 2 des meilleures convictions · note 74/100 · confiance moyenne |
| 2026-12-14 (2026-12-11) | Achat | **SUBC.OL** Subsea 7 S.A. | 1 | 377,60 NOK | 34,94 € | n° 5 des meilleures convictions · note 76/100 · confiance élevée |
| 2026-12-11 (2026-12-11) | Vente | **A** Agilent Technologies, Inc. | 1 | 175,73 USD | 162,92 € | Piège potentiel : analyse complète bien moins bonne · −7,42 € |
| 2026-12-11 (2026-12-11) | Vente | **ETE.AT** National Bank of Greece S.A. | 1 | 16,45 EUR | 16,45 € | Piège potentiel : analyse complète bien moins bonne · −0,80 € |
| 2026-12-11 (2026-12-11) | Vente | **SHELL.AS** Shell plc | 1 | 43,13 EUR | 43,13 € | Piège potentiel : actualité négative · −2,71 € |
| 2026-12-11 (2026-12-11) | Vente | **URI** United Rentals, Inc. | 1 | 1 055,15 USD | 978,23 € | Piège potentiel : analyse complète bien moins bonne · −93,09 € |
| 2026-12-11 (2026-12-11) | Achat | **DG** Dollar General Corporation | 1 | 139,82 USD | 129,62 € | n° 8 des meilleures convictions · note 71/100 · confiance moyenne |
| 2026-12-11 (2026-12-11) | Achat | **LOOMIS.ST** Loomis AB (publ) | 1 | 566,00 SEK | 50,20 € | n° 5 des meilleures convictions · note 76/100 · confiance élevée |
| 2026-12-11 (2026-12-11) | Achat | **META** Meta Platforms, Inc. | 1 | 682,24 USD | 632,50 € | n° 3 des meilleures convictions · note 73/100 · confiance moyenne |
| 2026-12-11 (2026-12-11) | Achat | **RCL** Royal Caribbean Cruises Ltd. | 1 | 330,20 USD | 306,12 € | n° 4 des meilleures convictions · note 73/100 · confiance moyenne |
| 2026-12-11 (2026-12-11) | Achat | **SAN.PA** Sanofi | 1 | 98,33 EUR | 98,33 € | n° 3 des meilleures convictions · note 76/100 · confiance élevée |
| 2026-12-11 (2026-12-11) | Achat | **TDY** Teledyne Technologies Incorporated | 1 | 656,31 USD | 608,46 € | n° 9 des meilleures convictions · note 71/100 · confiance moyenne |
| 2026-12-10 (2026-12-10) | Vente | **NUE** Nucor Corporation | 1 | 252,93 USD | 234,97 € | Piège potentiel : analyse complète bien moins bonne · −18,32 € |
| 2026-12-10 (2026-12-10) | Vente | **VZN.SW** VZ Holding AG | 1 | 177,60 CHF | 190,67 € | Piège potentiel : actualité négative · −2,91 € |
| 2026-12-10 (2026-12-10) | Achat | **ABNB** Airbnb, Inc. | 1 | 184,07 USD | 171,00 € | n° 10 des meilleures convictions · note 70/100 · confiance moyenne |
| 2026-12-10 (2026-12-10) | Achat | **BIIB** Biogen Inc. | 1 | 301,41 USD | 280,01 € | n° 7 des meilleures convictions · note 71/100 · confiance moyenne |
| 2026-12-10 (2026-12-10) | Achat | **ETE.AT** National Bank of Greece S.A. | 1 | 17,25 EUR | 17,25 € | n° 10 des meilleures convictions · note 76/100 · confiance élevée |
| 2026-12-10 (2026-12-10) | Achat | **SN** SharkNinja, Inc. | 1 | 246,83 USD | 229,31 € | n° 8 des meilleures convictions · note 71/100 · confiance moyenne |
| 2026-12-10 (2026-12-10) | Achat | **VRSK** Verisk Analytics, Inc. | 1 | 211,29 USD | 196,29 € | n° 2 des meilleures convictions · note 74/100 · confiance moyenne |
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

## Meilleures convictions du 2026-12-17

### S&P 500 + Nasdaq 100

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **ANET** Arista Networks, Inc. | 219,67 USD | 80 | Achat fort | Élevée | Cours / MM 200 j : 26,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 17,4 % | Cours / actif net : 16,9 ; PER prévisionnel : 36,2 |
| 2 | **PLTR** Palantir Technologies Inc. | 194,80 USD | 79 | Achat fort | Élevée | Cours / MM 200 j : 23,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 8,0 % | PER prévisionnel : 75,9 ; Cours / actif net : 41,8 |
| 3 | **SNPS** Synopsys, Inc. | 474,32 USD | 78 | Achat fort | Élevée | Cours / MM 200 j : 7,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 5,5 % | Croissance du BPA : -65,0 % ; Rentabilité des capitaux (ROE) : 2,7 % |
| 4 | **HUM** Humana Inc. | 429,11 USD | 77 | Achat fort | Élevée | Cours / MM 200 j : 24,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 2,2 % | Perf. 1 mois : -3,2 % ; Croissance du BPA : -17,9 % |
| 5 | **A** Agilent Technologies, Inc. | 185,19 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 28,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 4,8 % | PEG : 6,47 ; Cours / actif net : 6,7 |
| 6 | **P** Everpure, Inc. | 127,02 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 38,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 8,6 % | Cours / actif net : 25,1 ; PER prévisionnel : 29,6 |
| 7 | **MPWR** Monolithic Power Systems, Inc. | 1 539,97 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 14,4 % ; Cours / MM 50 j : 18,8 % ; Perf. 1 mois : 16,9 % | MM 50 / MM 200 : croisement baissier ; Cours / actif net : 20,1 |
| 8 | **REGN** Regeneron Pharmaceuticals, Inc. | 1 023,72 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 32,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 11,7 % | PEG : 7,31 |
| 9 | **DHR** Danaher Corporation | 234,16 USD | 76 | Achat fort | Élevée | Cours / MM 200 j : 15,5 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 2,3 % | PER prévisionnel : 25,1 |
| 10 | **CPAY** Corpay, Inc. | 462,51 USD | 75 | Achat fort | Élevée | Cours / MM 200 j : 23,3 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 6,8 % | Cours / actif net : 9,0 ; Dette / capitaux propres : 311 % |

### Europe (STOXX 600)

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **VPK.AS** Koninklijke Vopak N.V. | 58,25 EUR | 82 | Achat fort | Élevée | Cours / MM 200 j : 20,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,2 % | — |
| 2 | **SOF.BR** Sofina Société Anonyme | 278,80 EUR | 82 | Achat fort | Moyenne | Cours / MM 200 j : 15,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,4 % | — |
| 3 | **TEN.MI** Tenaris S.A. | 27,08 EUR | 81 | Achat fort | Élevée | Cours / MM 200 j : 7,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 2,7 % | — |
| 4 | **MYCR.ST** Mycronic AB (publ) | 316,40 SEK | 79 | Achat fort | Élevée | Cours / MM 200 j : 6,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 5,7 % | Perf. 3 mois : -5,7 % ; Cours / actif net : 7,3 |
| 5 | **ALE.WA** Allegro.eu S.A. | 71,74 PLN | 79 | Achat fort | Élevée | Cours / MM 200 j : 62,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 13,7 % | PER prévisionnel : 36,4 ; Cours / actif net : 6,6 |
| 6 | **HILS.L** Hill & Smith PLC | 3 195,00 GBp | 79 | Achat fort | Élevée | Cours / MM 200 j : 14,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,5 % | Cours / actif net : 547,0 ; Croissance du BPA : -20,9 % |
| 7 | **VZN.SW** VZ Holding AG | 178,00 CHF | 78 | Achat fort | Élevée | Cours / MM 200 j : 10,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 4,0 % | Cours / actif net : 5,8 ; Liquidité générale : 0,35 |
| 8 | **SCT.L** Softcat plc | 1 936,00 GBp | 78 | Achat fort | Élevée | Cours / MM 200 j : 15,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 14,8 % | Cours / actif net : 1044,2 ; PEG : 2,65 |
| 9 | **SECT-B.ST** Sectra AB (publ) | 411,20 SEK | 78 | Achat fort | Élevée | Cours / MM 200 j : 41,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 16,8 % | PER prévisionnel : 122,4 ; PEG : 7,12 |
| 10 | **DEMANT.CO** Demant A/S | 395,60 DKK | 78 | Achat fort | Élevée | Cours / MM 200 j : 41,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 10,3 % | PEG : 7,60 ; Cours / actif net : 7,4 |

## Nouvelles règles de vente : lignes vendues et alertes

- Mêmes achats que les règles actuelles (une action de chaque valeur des « Meilleures convictions », pas de rachat pendant 10 jours après une vente). Volatilité = amplitude moyenne d'une séance (ATR 14 séances).
- Protection du capital : stop catastrophe (−25 % ou 4 × la volatilité sous le prix d'achat, vente dans tous les cas) ; stop suiveur une fois la ligne en gain d'au moins 1 × la volatilité (vente à 3 × la volatilité sous le plus haut depuis l'achat) ; stop initial à 2,5 × la volatilité sous le prix d'achat, vente si la note est à 60/100 ou moins.
- Chute brutale (séance ≥ 3 × la volatilité et au moins 4 points de moins que l'indice) : vente si l'actualité ou les prévisions sont négatives (la baisse tend à se prolonger) ; sinon revue à la séance suivante (rebond attendu), vente sans rebond et avec une note en baisse.
- Dégradation de l'analyse confirmée sur deux passages : « Vente confirmée » (note < 45/100, confiance au moins moyenne), « Piège potentiel », ou note en baisse de 20 points depuis l'achat et à 50/100 ou moins.
- Stop temps : ligne détenue depuis 40 séances, sortie du top 10 et en retard sur l'indice de sa zone depuis l'achat.
- Prix : dernier cours connu (clôture de la dernière séance si la bourse est fermée). Montants convertis en euros au change du jour. Ni frais ni impôts.

| Action | Achat | Vente | Prix d'achat → de vente | Plus-value | En € | Raison |
|---|---|---|---|---|---|---|
| **EUROB.AT** Eurobank S.A. | 2026-12-06 | 2026-12-17 | 4,82 EUR → 4,72 EUR | −2,12 % | −0,10 € | Piège potentiel : analyse complète bien moins bonne, confirmé sur 2 passages |
| **RCL** Royal Caribbean Cruises Ltd. | 2026-12-11 | 2026-12-16 | 330,20 USD → 307,84 USD | −6,77 % | −17,55 € | Piège potentiel : analyse complète bien moins bonne, confirmé sur 2 passages |
| **ROP** Roper Technologies, Inc. | 2026-12-06 | 2026-12-16 | 492,57 USD → 447,90 USD | −9,07 % | −35,23 € | Stop initial (−9,1 %, 2,5 × volatilité) et note 57/100 |
| **ETE.AT** National Bank of Greece S.A. | 2026-12-10 | 2026-12-14 | 17,25 EUR → 15,84 EUR | −8,15 % | −1,41 € | Piège potentiel : analyse complète bien moins bonne, confirmé sur 2 passages |
| **URI** United Rentals, Inc. | 2026-12-09 | 2026-12-14 | 1 164,98 USD → 1 027,01 USD | −11,84 % | −115,37 € | Stop initial (−11,8 %, 2,5 × volatilité) et note 54/100 |
| **SHELL.AS** Shell plc | 2026-12-09 | 2026-12-11 | 45,84 EUR → 43,13 EUR | −5,91 % | −2,71 € | Stop initial (−5,9 %, 2,5 × volatilité) et note 59/100 |
| **NUE** Nucor Corporation | 2026-12-06 | 2026-12-11 | 274,16 USD → 250,59 USD | −8,60 % | −20,97 € | Stop initial (−8,6 %, 2,5 × volatilité) et note 58/100 |

Alertes du jour :

- **UCB.BR** : sous le stop initial (−6,7 %) mais note 74/100 : conservée
- **GALD.SW** : sous le stop initial (−8,7 %) mais note 61/100 : conservée · piège potentiel : actualité négative : à confirmer au prochain passage
- **LLY** : sous le stop initial (−7,2 %) mais note 63/100 : conservée
- **DIS** : sous le stop initial (−4,9 %) mais note 68/100 : conservée

## Historique des passages

| Jour | Analysées | Ventes | Achats | Investi | Valeur | Réalisé |
|---|---|---|---|---|---|---|
| 2026-12-06 | 1120 | — | DGX | 6 211,05 € | 6 211,04 € | +0,00 € |
| 2026-12-07 | 1117 | — | LLY, TRGP, DIS, VZN.SW | 8 125,45 € | 8 075,19 € | +0,00 € |
| 2026-12-08 | 1117 | — | VTRS, IR, PLTR, TLX.DE, SOON.SW | 8 862,88 € | 8 844,35 € | +0,00 € |
| 2026-12-09 | 1117 | — | P, URI, HAS, SHELL.AS, TEN.MI, SECT-B.ST | 10 260,01 € | 10 210,59 € | +0,00 € |
| 2026-12-10 | 1117 | NUE, VZN.SW | VRSK, BIIB, SN, ABNB, ETE.AT | 10 706,98 € | 10 443,81 € | −21,23 € |
| 2026-12-11 | 1117 | A, URI, SHELL.AS, ETE.AT | META, RCL, DG, TDY, SAN.PA, LOOMIS.ST | 11 227,49 € | 11 043,10 € | −125,24 € |
| 2026-12-14 | 1117 | CBOE, HAS, RCL | SNPS, SHOP, RMD, HWM, SUBC.OL, BBY.L | 11 533,70 € | 11 259,41 € | −138,97 € |
| 2026-12-16 | 1117 | EUROB.AT, VTRS | DHR, WAT, BFT.WA, ENX.PA, DEMANT.CO, REY.MI | 14 055,37 € | 13 831,56 € | −139,98 € |
| 2026-12-17 | 1117 | GALD.SW | MPWR, MYCR.ST, HILS.L, SCT.L | 15 366,77 € | 15 263,23 € | −159,86 € |

_Données de marché : Yahoo Finance (cours, fondamentaux), Google Actualités et flux RSS (actualité), CapitolStockWatch.com (Congrès, CC BY 4.0)._
