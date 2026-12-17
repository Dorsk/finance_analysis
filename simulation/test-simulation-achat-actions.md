# Simulation de portefeuille : test des « Meilleures convictions »

Dernière mise à jour : **2026-12-16** · 1117 actions analysées sur 1117 (0 échecs) en 4 min.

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
| Lignes détenues | 48 (27 Amérique, 21 Europe) |
| Lignes vendues | 11 |
| Investi (lignes détenues) | 14 055,37 € |
| Valeur actuelle | 13 831,56 € |
| Plus-value latente | −223,81 € (−1,59 %) |
| Plus-value réalisée | −139,98 € |
| **Plus-value totale** | **−363,79 €** |
| Opérations de ce jour | ventes : EUROB.AT, VTRS · achats : DHR, WAT, BFT.WA, ENX.PA, DEMANT.CO, REY.MI |

## Comparaison des règles de vente

Deux portefeuilles fictifs, mêmes achats, règles de vente différentes (détail des nouvelles règles en fin de rapport).

| | Règles actuelles | Nouvelles règles |
|---|---|---|
| Valeur des lignes détenues | 13 831,56 € | 14 246,77 € |
| Lignes détenues / vendues | 48 / 11 | 53 / 6 |
| Plus-value réalisée | −139,98 € | −193,25 € |
| **Plus-value totale** | **−363,79 €** | **−387,67 €** |
| Plus-value 1 mois (depuis le début) | −361,94 € (−3,35 %) | −385,63 € (−3,40 %) |
| Plus-value 3 mois (depuis le début) | −361,94 € (−3,35 %) | −385,63 € (−3,40 %) |
| Plus-value 1 an (depuis le début) | −361,94 € (−3,35 %) | −385,63 € (−3,40 %) |
| Pire recul de la plus-value | −528,43 € | −557,13 € |
| Opérations de ce jour | ventes : EUROB.AT, VTRS · achats : DHR, WAT, BFT.WA, ENX.PA, DEMANT.CO, REY.MI | ventes : ROP, RCL · achats : DHR, WAT, BFT.WA, ENX.PA, DEMANT.CO, REY.MI |

## Plus-values par période

| Période | Depuis | Plus-value | En % du capital investi | S&P 500 | STOXX 600 |
|---|---|---|---|---|---|
| 1 jour | 2026-12-15 | +166,48 € | +1,18 % | +0,65 % | −0,89 % |
| 1 mois (depuis le début) | 2026-12-04 | −361,94 € | −3,35 % | −4,92 % | −4,20 % |
| 3 mois (depuis le début) | 2026-12-04 | −361,94 € | −3,35 % | −4,92 % | −4,20 % |
| 6 mois (depuis le début) | 2026-12-04 | −361,94 € | −3,35 % | −4,92 % | −4,20 % |
| 1 an (depuis le début) | 2026-12-04 | −361,94 € | −3,35 % | −4,92 % | −4,20 % |

## Portefeuille S&P 500 + Nasdaq 100

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | S&P 500 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **P** Everpure, Inc. | 2026-12-09 (2026-12-09) | 113,98 USD | 116,55 USD | 1 | +2,25 % | +4,44 € | −4,23 % | +8,46 % | 76 → 73 | n° 6 | — |
| **ANET** Arista Networks, Inc. | 2026-12-06 (2026-12-04) | 196,05 USD | 201,10 USD | 1 | +2,58 % | +7,38 € | −4,92 % | +8,99 % | 75 → 78 | n° 1 | — |
| **REGN** Regeneron Pharmaceuticals, Inc. | 2026-12-06 (2026-12-04) | 1 018,84 USD | 1 026,41 USD | 1 | +0,74 % | +20,85 € | −4,92 % | +7,14 % | 80 → 73 | n° 4 | — |
| **HUM** Humana Inc. | 2026-12-06 (2026-12-04) | 429,61 USD | 431,35 USD | 1 | +0,40 % | +7,43 € | −4,92 % | +6,79 % | 78 → 74 | n° 2 | — |
| **DGX** Quest Diagnostics Incorporated | 2026-12-06 (2026-12-04) | 270,37 USD | 269,30 USD | 1 | −0,40 % | +2,65 € | −4,92 % | +5,98 % | 75 → 72 | n° 8 | — |
| **SHOP** Shopify Inc. | 2026-12-14 (2026-12-14) | 164,23 USD | 164,39 USD | 1 | +0,10 % | +1,23 € | −0,67 % | +1,47 % | 72 → 69 | non | — |
| **BIIB** Biogen Inc. | 2026-12-10 (2026-12-10) | 301,41 USD | 300,24 USD | 1 | −0,39 % | +1,44 € | −1,54 % | +2,05 % | 71 → 68 | non | — |
| **EW** Edwards Lifesciences Corporation | 2026-12-06 (2026-12-04) | 107,67 USD | 106,32 USD | 1 | −1,26 % | +0,18 € | −4,92 % | +5,10 % | 76 → 73 | n° 3 | — |
| **SNPS** Synopsys, Inc. | 2026-12-14 (2026-12-14) | 453,55 USD | 450,84 USD | 1 | −0,60 % | +0,45 € | −0,67 % | +0,77 % | 74 → 73 | n° 7 | — |
| **DG** Dollar General Corporation | 2026-12-11 (2026-12-11) | 139,82 USD | 138,38 USD | 1 | −1,03 % | +0,09 € | −2,01 % | +2,08 % | 71 → 68 | non | — |
| **DHR** Danaher Corporation | 2026-12-16 (2026-12-16) | 230,21 USD | 230,21 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 71 → 71 | n° 9 | — |
| **WAT** Waters Corporation | 2026-12-16 (2026-12-16) | 474,85 USD | 474,85 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 71 → 71 | n° 10 | — |
| **ABNB** Airbnb, Inc. | 2026-12-10 (2026-12-10) | 184,07 USD | 182,29 USD | 1 | −0,97 % | −0,12 € | −1,54 % | +1,47 % | 70 → 70 | non | — |
| **RMD** ResMed Inc. | 2026-12-14 (2026-12-14) | 239,58 USD | 237,49 USD | 1 | −0,87 % | −0,38 € | −0,67 % | +0,50 % | 70 → 60 | non | — |
| **PLTR** Palantir Technologies Inc. | 2026-12-08 (2026-12-08) | 183,14 USD | 179,31 USD | 1 | −2,09 % | −0,49 € | −4,23 % | +3,94 % | 76 → 71 | non | — |
| **VRSK** Verisk Analytics, Inc. | 2026-12-10 (2026-12-10) | 211,29 USD | 208,54 USD | 1 | −1,30 % | −0,80 € | −1,54 % | +1,13 % | 74 → 66 | non | — |
| **TDY** Teledyne Technologies Incorporated | 2026-12-11 (2026-12-11) | 656,31 USD | 645,85 USD | 1 | −1,59 % | −3,04 € | −2,01 % | +1,51 % | 71 → 66 | non | — |
| **HWM** Howmet Aerospace Inc. | 2026-12-14 (2026-12-14) | 237,61 USD | 234,57 USD | 1 | −1,28 % | −1,28 € | −0,67 % | +0,09 % | 70 → 64 | non | — |
| **SN** SharkNinja, Inc. | 2026-12-10 (2026-12-10) | 246,83 USD | 242,51 USD | 1 | −1,75 % | −1,98 € | −1,54 % | +0,68 % | 71 → 70 | non | — |
| **META** Meta Platforms, Inc. | 2026-12-11 (2026-12-11) | 682,24 USD | 666,20 USD | 1 | −2,35 % | −8,01 € | −2,01 % | +0,74 % | 73 → 71 | non | — |
| **CPAY** Corpay, Inc. | 2026-12-06 (2026-12-04) | 465,63 USD | 449,06 USD | 1 | −3,56 % | −9,25 € | −4,92 % | +2,77 % | 75 → 70 | non | — |
| **DIS** The Walt Disney Company | 2026-12-07 (2026-12-07) | 132,94 USD | 126,06 USD | 1 | −5,18 % | −4,11 € | −3,94 % | +0,58 % | 75 → 66 | non | — |
| **IR** Ingersoll Rand Inc. | 2026-12-08 (2026-12-08) | 87,25 USD | 82,06 USD | 1 | −5,95 % | −3,40 € | −4,23 % | +0,00 % | 77 → 64 | non | — |
| **TRGP** Targa Resources Corp. | 2026-12-07 (2026-12-07) | 309,38 USD | 289,65 USD | 1 | −6,38 % | −13,05 € | −3,94 % | −0,65 % | 75 → 60 | non | — |
| **LLY** Eli Lilly and Company | 2026-12-07 (2026-12-07) | 1 428,54 USD | 1 336,28 USD | 1 | −6,46 % | −61,34 € | −3,94 % | −0,73 % | 76 → 62 | non | — |
| **ULTA** Ulta Beauty, Inc. | 2026-12-06 (2026-12-04) | 673,89 USD | 618,80 USD | 1 | −8,17 % | −42,54 € | −4,92 % | −1,91 % | 76 → 57 | non | — |
| **ROP** Roper Technologies, Inc. | 2026-12-06 (2026-12-04) | 492,57 USD | 447,90 USD | 1 | −9,07 % | −35,23 € | −4,92 % | −2,82 % | 76 → 57 | non | — |

## Portefeuille Europe (STOXX 600)

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | STOXX 600 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **VPK.AS** Koninklijke Vopak N.V. | 2026-12-06 (2026-12-04) | 56,00 EUR | 57,20 EUR | 1 | +2,14 % | +1,20 € | −4,20 % | +6,34 % | 83 → 79 | n° 1 | — |
| **SAGA-B.ST** AB Sagax (publ) | 2026-12-06 (2026-12-04) | 195,30 SEK | 200,40 SEK | 1 | +2,61 % | +0,20 € | −4,20 % | +5,35 % | 79 → 72 | non | — |
| **SOON.SW** Sonova Holding AG | 2026-12-08 (2026-12-08) | 307,40 CHF | 308,80 CHF | 1 | +0,46 % | +0,54 € | −3,70 % | +3,87 % | 79 → 75 | non | — |
| **BFT.WA** Benefit Systems S.A. | 2026-12-16 (2026-12-16) | 6 800,00 PLN | 6 800,00 PLN | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 78 → 78 | n° 2 | — |
| **ENX.PA** Euronext N.V. | 2026-12-16 (2026-12-16) | 176,80 EUR | 176,80 EUR | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 77 → 77 | n° 5 | — |
| **DEMANT.CO** Demant A/S | 2026-12-16 (2026-12-16) | 383,40 DKK | 383,40 DKK | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 75 → 75 | n° 8 | — |
| **REY.MI** Reply S.p.A. | 2026-12-16 (2026-12-16) | 134,50 EUR | 134,50 EUR | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 75 → 75 | n° 9 | — |
| **SOF.BR** Sofina Société Anonyme | 2026-12-06 (2026-12-04) | 276,60 EUR | 276,20 EUR | 1 | −0,14 % | −0,40 € | −4,20 % | +4,05 % | 80 → 77 | n° 4 | — |
| **ALE.WA** Allegro.eu S.A. | 2026-12-06 (2026-12-04) | 70,10 PLN | 70,32 PLN | 1 | +0,31 % | −0,05 € | −4,20 % | +3,87 % | 81 → 78 | n° 3 | — |
| **SUBC.OL** Subsea 7 S.A. | 2026-12-14 (2026-12-11) | 377,60 NOK | 376,80 NOK | 1 | −0,21 % | −0,17 € | −2,27 % | +1,78 % | 76 → 77 | n° 6 | — |
| **SAN.PA** Sanofi | 2026-12-11 (2026-12-11) | 98,33 EUR | 97,58 EUR | 1 | −0,76 % | −0,75 € | −2,27 % | +1,51 % | 76 → 72 | non | — |
| **BBY.L** Balfour Beatty plc | 2026-12-14 (2026-12-14) | 958,00 GBp | 950,00 GBp | 1 | −0,84 % | −0,11 € | −2,27 % | +1,30 % | 76 → 73 | non | — |
| **BAMNB.AS** Koninklijke BAM Groep nv | 2026-12-06 (2026-12-04) | 14,00 EUR | 13,86 EUR | 1 | −1,00 % | −0,14 € | −4,20 % | +3,20 % | 80 → 74 | non | — |
| **SECT-B.ST** Sectra AB (publ) | 2026-12-09 (2026-12-09) | 413,80 SEK | 410,00 SEK | 1 | −0,92 % | −0,76 € | −4,11 % | +2,04 % | 79 → 76 | n° 7 | — |
| **LOOMIS.ST** Loomis AB (publ) | 2026-12-11 (2026-12-11) | 566,00 SEK | 557,00 SEK | 1 | −1,59 % | −1,24 € | −2,27 % | −0,20 % | 76 → 69 | non | — |
| **TLX.DE** Talanx AG | 2026-12-08 (2026-12-08) | 138,90 EUR | 134,80 EUR | 1 | −2,95 % | −4,10 € | −3,70 % | +0,75 % | 80 → 69 | non | — |
| **ARGX.BR** argenx SE | 2026-12-06 (2026-12-04) | 1 112,50 EUR | 1 066,50 EUR | 1 | −4,13 % | −46,00 € | −4,20 % | +0,06 % | 81 → 75 | n° 10 | — |
| **INDU-C.ST** AB Industrivärden (publ) | 2026-12-06 (2026-12-04) | 532,80 SEK | 517,40 SEK | 1 | −2,89 % | −2,03 € | −4,20 % | −0,07 % | 79 → 51 | non | — |
| **GALD.SW** Galderma Group AG | 2026-12-06 (2026-12-04) | 196,50 CHF | 188,25 CHF | 1 | −4,20 % | −10,93 € | −4,20 % | −0,93 % | 80 → 67 | non | — |
| **UCB.BR** UCB SA | 2026-12-06 (2026-12-04) | 310,40 EUR | 291,90 EUR | 1 | −5,96 % | −18,50 € | −4,20 % | −1,76 % | 82 → 72 | non | — |
| **TEN.MI** Tenaris S.A. | 2026-12-09 (2026-12-09) | 28,10 EUR | 26,41 EUR | 1 | −6,01 % | −1,69 € | −4,11 % | −1,90 % | 80 → 72 | non | — |

## Lignes vendues

| Action | Achat | Vente | Prix d'achat → de vente | Plus-value | En € | Raison |
|---|---|---|---|---|---|---|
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

## Meilleures convictions du 2026-12-16

### S&P 500 + Nasdaq 100

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **ANET** Arista Networks, Inc. | 201,10 USD | 78 | Achat fort | Moyenne | Cours / MM 200 j : 16,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,5 % | Cours / actif net : 15,4 ; PER prévisionnel : 33,3 |
| 2 | **HUM** Humana Inc. | 431,35 USD | 74 | Achat | Moyenne | Cours / MM 200 j : 26,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,0 % | Perf. 1 mois : -6,4 % ; Croissance du BPA : -17,9 % |
| 3 | **EW** Edwards Lifesciences Corporation | 106,32 USD | 73 | Achat | Moyenne | Cours / MM 200 j : 19,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,8 % | PEG : 9,21 ; PER prévisionnel : 31,2 |
| 4 | **REGN** Regeneron Pharmaceuticals, Inc. | 1 026,41 USD | 73 | Achat | Moyenne | Cours / MM 200 j : 33,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 12,7 % | PEG : 7,39 |
| 5 | **A** Agilent Technologies, Inc. | 181,67 USD | 73 | Achat | Moyenne | Cours / MM 200 j : 26,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,0 % | PEG : 6,17 ; Cours / actif net : 6,6 |
| 6 | **P** Everpure, Inc. | 116,55 USD | 73 | Achat | Moyenne | Cours / MM 200 j : 27,8 % ; MM 50 / MM 200 : croisement haussier ; Perf. 1 mois : 12,5 % | Cours / MM 50 j : -0,6 % ; Cours / actif net : 23,1 |
| 7 | **SNPS** Synopsys, Inc. | 450,84 USD | 73 | Achat | Moyenne | Cours / MM 200 j : 2,3 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 0,2 % | Croissance du BPA : -65,0 % ; Rentabilité des capitaux (ROE) : 2,7 % |
| 8 | **DGX** Quest Diagnostics Incorporated | 269,30 USD | 72 | Achat | Moyenne | Cours / MM 200 j : 21,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 6,3 % | — |
| 9 | **DHR** Danaher Corporation | 230,21 USD | 71 | Achat | Moyenne | Cours / MM 200 j : 13,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 0,8 % | — |
| 10 | **WAT** Waters Corporation | 474,85 USD | 71 | Achat | Moyenne | Cours / MM 200 j : 22,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,7 % | Croissance du BPA : -67,0 % ; Flux de trésorerie disponible : négatif |

### Europe (STOXX 600)

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **VPK.AS** Koninklijke Vopak N.V. | 57,20 EUR | 79 | Achat fort | Élevée | Cours / MM 200 j : 18,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 5,6 % | — |
| 2 | **BFT.WA** Benefit Systems S.A. | 6 800,00 PLN | 78 | Achat fort | Élevée | Cours / MM 200 j : 35,5 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 10,4 % | PER prévisionnel : 156,3 ; Cours / actif net : 8,0 |
| 3 | **ALE.WA** Allegro.eu S.A. | 70,32 PLN | 78 | Achat fort | Élevée | Cours / MM 200 j : 59,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 12,2 % | PER prévisionnel : 35,7 ; Cours / actif net : 6,4 |
| 4 | **SOF.BR** Sofina Société Anonyme | 276,20 EUR | 77 | Achat fort | Moyenne | Cours / MM 200 j : 14,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 2,7 % | — |
| 5 | **ENX.PA** Euronext N.V. | 176,80 EUR | 77 | Achat fort | Élevée | Cours / MM 200 j : 14,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,3 % | PEG : 2,18 |
| 6 | **SUBC.OL** Subsea 7 S.A. | 376,80 NOK | 77 | Achat fort | Élevée | Cours / MM 200 j : 16,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 11,6 % | — |
| 7 | **SECT-B.ST** Sectra AB (publ) | 410,00 SEK | 76 | Achat fort | Élevée | Cours / MM 200 j : 41,5 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 17,2 % | PER prévisionnel : 122,0 ; PEG : 7,09 |
| 8 | **DEMANT.CO** Demant A/S | 383,40 DKK | 75 | Achat fort | Élevée | Cours / MM 200 j : 37,3 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,3 % | PEG : 7,45 ; Cours / actif net : 7,2 |
| 9 | **REY.MI** Reply S.p.A. | 134,50 EUR | 75 | Achat | Élevée | Cours / MM 200 j : 22,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 2,5 % | — |
| 10 | **ARGX.BR** argenx SE | 1 066,50 EUR | 75 | Achat | Élevée | Cours / MM 200 j : 36,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 21,8 % | Cours / actif net : 8,9 ; Recommandation vs il y a 3 mois : 1,93 → 2,07 |

## Nouvelles règles de vente : lignes vendues et alertes

- Mêmes achats que les règles actuelles (une action de chaque valeur des « Meilleures convictions », pas de rachat pendant 10 jours après une vente). Volatilité = amplitude moyenne d'une séance (ATR 14 séances).
- Protection du capital : stop catastrophe (−25 % ou 4 × la volatilité sous le prix d'achat, vente dans tous les cas) ; stop suiveur une fois la ligne en gain d'au moins 1 × la volatilité (vente à 3 × la volatilité sous le plus haut depuis l'achat) ; stop initial à 2,5 × la volatilité sous le prix d'achat, vente si la note est à 60/100 ou moins.
- Chute brutale (séance ≥ 3 × la volatilité et au moins 4 points de moins que l'indice) : vente si l'actualité ou les prévisions sont négatives (la baisse tend à se prolonger) ; sinon revue à la séance suivante (rebond attendu), vente sans rebond et avec une note en baisse.
- Dégradation de l'analyse confirmée sur deux passages : « Vente confirmée » (note < 45/100, confiance au moins moyenne), « Piège potentiel », ou note en baisse de 20 points depuis l'achat et à 50/100 ou moins.
- Stop temps : ligne détenue depuis 40 séances, sortie du top 10 et en retard sur l'indice de sa zone depuis l'achat.
- Prix : dernier cours connu (clôture de la dernière séance si la bourse est fermée). Montants convertis en euros au change du jour. Ni frais ni impôts.

| Action | Achat | Vente | Prix d'achat → de vente | Plus-value | En € | Raison |
|---|---|---|---|---|---|---|
| **RCL** Royal Caribbean Cruises Ltd. | 2026-12-11 | 2026-12-16 | 330,20 USD → 307,84 USD | −6,77 % | −17,55 € | Piège potentiel : analyse complète bien moins bonne, confirmé sur 2 passages |
| **ROP** Roper Technologies, Inc. | 2026-12-06 | 2026-12-16 | 492,57 USD → 447,90 USD | −9,07 % | −35,23 € | Stop initial (−9,1 %, 2,5 × volatilité) et note 57/100 |
| **ETE.AT** National Bank of Greece S.A. | 2026-12-10 | 2026-12-14 | 17,25 EUR → 15,84 EUR | −8,15 % | −1,41 € | Piège potentiel : analyse complète bien moins bonne, confirmé sur 2 passages |
| **URI** United Rentals, Inc. | 2026-12-09 | 2026-12-14 | 1 164,98 USD → 1 027,01 USD | −11,84 % | −115,37 € | Stop initial (−11,8 %, 2,5 × volatilité) et note 54/100 |
| **SHELL.AS** Shell plc | 2026-12-09 | 2026-12-11 | 45,84 EUR → 43,13 EUR | −5,91 % | −2,71 € | Stop initial (−5,9 %, 2,5 × volatilité) et note 59/100 |
| **NUE** Nucor Corporation | 2026-12-06 | 2026-12-11 | 274,16 USD → 250,59 USD | −8,60 % | −20,97 € | Stop initial (−8,6 %, 2,5 × volatilité) et note 58/100 |

Alertes du jour :

- **EUROB.AT** : piège potentiel : analyse complète bien moins bonne : à confirmer au prochain passage
- **LLY** : sous le stop initial (−6,5 %) mais note 62/100 : conservée
- **DIS** : sous le stop initial (−5,2 %) mais note 66/100 : conservée
- **VTRS** : piège potentiel : actualité négative : à confirmer au prochain passage
- **TEN.MI** : sous le stop initial (−6,0 %) mais note 72/100 : conservée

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

_Données de marché : Yahoo Finance (cours, fondamentaux), Google Actualités et flux RSS (actualité), CapitolStockWatch.com (Congrès, CC BY 4.0)._
