# Simulation de portefeuille : test des « Meilleures convictions »

Dernière mise à jour : **2026-12-11** · 1117 actions analysées sur 1117 (0 échecs) en 3 min.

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
| Lignes détenues | 41 (25 Amérique, 16 Europe) |
| Lignes vendues | 6 |
| Investi (lignes détenues) | 11 227,49 € |
| Valeur actuelle | 11 043,10 € |
| Plus-value latente | −184,38 € (−1,64 %) |
| Plus-value réalisée | −125,24 € |
| **Plus-value totale** | **−309,63 €** |
| Opérations de ce jour | ventes : A, URI, SHELL.AS, ETE.AT · achats : META, RCL, DG, TDY, SAN.PA, LOOMIS.ST |

## Comparaison des règles de vente

Deux portefeuilles fictifs, mêmes achats, règles de vente différentes (détail des nouvelles règles en fin de rapport).

| | Règles actuelles | Nouvelles règles |
|---|---|---|
| Valeur des lignes détenues | 11 043,10 € | 12 392,90 € |
| Lignes détenues / vendues | 41 / 6 | 45 / 2 |
| Plus-value réalisée | −125,24 € | −23,68 € |
| **Plus-value totale** | **−309,63 €** | **−310,75 €** |
| Plus-value 1 mois (depuis le début) | −311,39 € (−3,17 %) | −313,03 € (−3,06 %) |
| Plus-value 3 mois (depuis le début) | −311,39 € (−3,17 %) | −313,03 € (−3,06 %) |
| Plus-value 1 an (depuis le début) | −311,39 € (−3,17 %) | −313,03 € (−3,06 %) |
| Pire recul de la plus-value | −364,42 € | −366,76 € |
| Opérations de ce jour | ventes : A, URI, SHELL.AS, ETE.AT · achats : META, RCL, DG, TDY, SAN.PA, LOOMIS.ST | ventes : NUE, SHELL.AS · achats : META, RCL, DG, TDY, SAN.PA, LOOMIS.ST |

## Plus-values par période

| Période | Depuis | Plus-value | En % du capital investi | S&P 500 | STOXX 600 |
|---|---|---|---|---|---|
| 1 jour | 2026-12-10 | +53,03 € | +0,47 % | +0,48 % | −0,64 % |
| 1 mois (depuis le début) | 2026-12-04 | −311,39 € | −3,17 % | −2,97 % | −1,97 % |
| 3 mois (depuis le début) | 2026-12-04 | −311,39 € | −3,17 % | −2,97 % | −1,97 % |
| 6 mois (depuis le début) | 2026-12-04 | −311,39 € | −3,17 % | −2,97 % | −1,97 % |
| 1 an (depuis le début) | 2026-12-04 | −311,39 € | −3,17 % | −2,97 % | −1,97 % |

## Portefeuille S&P 500 + Nasdaq 100

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | S&P 500 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **REGN** Regeneron Pharmaceuticals, Inc. | 2026-12-06 (2026-12-04) | 1 018,84 USD | 1 044,35 USD | 1 | +2,50 % | +26,91 € | −2,97 % | +5,83 % | 80 → 75 | n° 2 | — |
| **ABNB** Airbnb, Inc. | 2026-12-10 (2026-12-10) | 184,07 USD | 188,70 USD | 1 | +2,51 % | +3,94 € | +0,48 % | +1,82 % | 70 → 75 | n° 1 | — |
| **CBOE** Cboe Global Markets, Inc. | 2026-12-06 (2026-12-04) | 371,25 USD | 371,84 USD | 1 | +0,16 % | +1,73 € | −2,97 % | +3,48 % | 77 → 69 | non | — |
| **BIIB** Biogen Inc. | 2026-12-10 (2026-12-10) | 301,41 USD | 303,00 USD | 1 | +0,53 % | +0,90 € | +0,48 % | −0,16 % | 71 → 71 | n° 7 | — |
| **VRSK** Verisk Analytics, Inc. | 2026-12-10 (2026-12-10) | 211,29 USD | 212,04 USD | 1 | +0,35 % | +0,29 € | +0,48 % | −0,33 % | 74 → 73 | n° 5 | — |
| **HAS** Hasbro, Inc. | 2026-12-09 (2026-12-09) | 119,90 USD | 119,11 USD | 1 | −0,66 % | +0,16 € | −2,27 % | +2,41 % | 75 → 73 | n° 6 | — |
| **DIS** The Walt Disney Company | 2026-12-07 (2026-12-07) | 132,94 USD | 132,06 USD | 1 | −0,66 % | +0,15 € | −1,97 % | +2,10 % | 75 → 71 | n° 10 | — |
| **META** Meta Platforms, Inc. | 2026-12-11 (2026-12-11) | 682,24 USD | 682,24 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 73 → 73 | n° 3 | — |
| **RCL** Royal Caribbean Cruises Ltd. | 2026-12-11 (2026-12-11) | 330,20 USD | 330,20 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 73 → 73 | n° 4 | — |
| **DG** Dollar General Corporation | 2026-12-11 (2026-12-11) | 139,82 USD | 139,82 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 71 → 71 | n° 8 | — |
| **TDY** Teledyne Technologies Incorporated | 2026-12-11 (2026-12-11) | 656,31 USD | 656,31 USD | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 71 → 71 | n° 9 | — |
| **PLTR** Palantir Technologies Inc. | 2026-12-08 (2026-12-08) | 183,14 USD | 179,98 USD | 1 | −1,72 % | −1,72 € | −2,27 % | +1,25 % | 76 → 67 | non | — |
| **DGX** Quest Diagnostics Incorporated | 2026-12-06 (2026-12-04) | 270,37 USD | 266,62 USD | 1 | −1,39 % | −2,62 € | −2,97 % | +1,92 % | 75 → 68 | non | — |
| **EW** Edwards Lifesciences Corporation | 2026-12-06 (2026-12-04) | 107,67 USD | 105,58 USD | 1 | −1,94 % | −1,59 € | −2,97 % | +1,37 % | 76 → 69 | non | — |
| **IR** Ingersoll Rand Inc. | 2026-12-08 (2026-12-08) | 87,25 USD | 85,11 USD | 1 | −2,45 % | −1,41 € | −2,27 % | +0,51 % | 77 → 70 | non | — |
| **LLY** Eli Lilly and Company | 2026-12-07 (2026-12-07) | 1 428,54 USD | 1 374,84 USD | 1 | −3,76 % | −39,36 € | −1,97 % | −1,03 % | 76 → 65 | non | — |
| **HUM** Humana Inc. | 2026-12-06 (2026-12-04) | 429,61 USD | 413,97 USD | 1 | −3,64 % | −13,13 € | −2,97 % | −0,34 % | 78 → 64 | non | — |
| **ANET** Arista Networks, Inc. | 2026-12-06 (2026-12-04) | 196,05 USD | 188,79 USD | 1 | −3,70 % | −6,10 € | −2,97 % | −0,40 % | 75 → 69 | non | — |
| **SN** SharkNinja, Inc. | 2026-12-10 (2026-12-10) | 246,83 USD | 237,68 USD | 1 | −3,71 % | −8,95 € | +0,48 % | −4,38 % | 71 → 67 | non | — |
| **ULTA** Ulta Beauty, Inc. | 2026-12-06 (2026-12-04) | 673,89 USD | 644,82 USD | 1 | −4,31 % | −24,79 € | −2,97 % | −1,01 % | 76 → 65 | non | — |
| **ROP** Roper Technologies, Inc. | 2026-12-06 (2026-12-04) | 492,57 USD | 468,87 USD | 1 | −4,81 % | −20,40 € | −2,97 % | −1,51 % | 76 → 63 | non | — |
| **CPAY** Corpay, Inc. | 2026-12-06 (2026-12-04) | 465,63 USD | 442,30 USD | 1 | −5,01 % | −20,14 € | −2,97 % | −1,71 % | 75 → 66 | non | — |
| **TRGP** Targa Resources Corp. | 2026-12-07 (2026-12-07) | 309,38 USD | 292,10 USD | 1 | −5,59 % | −13,76 € | −1,97 % | −2,87 % | 75 → 60 | non | — |
| **VTRS** Viatris Inc. | 2026-12-08 (2026-12-08) | 20,55 USD | 19,24 USD | 1 | −6,40 % | −1,08 € | −2,27 % | −3,46 % | 77 → 63 | non | — |
| **P** Everpure, Inc. | 2026-12-09 (2026-12-09) | 113,98 USD | 103,76 USD | 1 | −8,97 % | −8,62 € | −2,27 % | −5,96 % | 76 → 60 | non | — |

## Portefeuille Europe (STOXX 600)

| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | STOXX 600 même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **VPK.AS** Koninklijke Vopak N.V. | 2026-12-06 (2026-12-04) | 56,00 EUR | 57,55 EUR | 1 | +2,77 % | +1,55 € | −1,97 % | +4,74 % | 83 → 78 | n° 1 | — |
| **SAGA-B.ST** AB Sagax (publ) | 2026-12-06 (2026-12-04) | 195,30 SEK | 201,00 SEK | 1 | +2,92 % | +0,41 € | −1,97 % | +4,34 % | 79 → 76 | n° 8 | — |
| **EUROB.AT** Eurobank S.A. | 2026-12-06 (2026-12-04) | 4,82 EUR | 4,85 EUR | 1 | +0,73 % | +0,04 € | −1,97 % | +2,70 % | 80 → 74 | non | — |
| **SAN.PA** Sanofi | 2026-12-11 (2026-12-11) | 98,33 EUR | 98,33 EUR | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 76 → 76 | n° 3 | — |
| **LOOMIS.ST** Loomis AB (publ) | 2026-12-11 (2026-12-11) | 566,00 SEK | 566,00 SEK | 1 | +0,00 % | +0,00 € | +0,00 % | +0,00 % | 76 → 76 | n° 5 | — |
| **BAMNB.AS** Koninklijke BAM Groep nv | 2026-12-06 (2026-12-04) | 14,00 EUR | 13,97 EUR | 1 | −0,21 % | −0,03 € | −1,97 % | +1,75 % | 80 → 74 | non | — |
| **SOF.BR** Sofina Société Anonyme | 2026-12-06 (2026-12-04) | 276,60 EUR | 275,80 EUR | 1 | −0,29 % | −0,80 € | −1,97 % | +1,68 % | 80 → 75 | non | — |
| **INDU-C.ST** AB Industrivärden (publ) | 2026-12-06 (2026-12-04) | 532,80 SEK | 530,20 SEK | 1 | −0,49 % | −0,48 € | −1,97 % | +0,95 % | 79 → 70 | non | — |
| **SECT-B.ST** Sectra AB (publ) | 2026-12-09 (2026-12-09) | 413,80 SEK | 409,20 SEK | 1 | −1,11 % | −0,51 € | −1,88 % | +0,51 % | 79 → 77 | n° 2 | — |
| **SOON.SW** Sonova Holding AG | 2026-12-08 (2026-12-08) | 307,40 CHF | 303,00 CHF | 1 | −1,43 % | −5,02 € | −1,46 % | −0,05 % | 79 → 75 | n° 10 | — |
| **TLX.DE** Talanx AG | 2026-12-08 (2026-12-08) | 138,90 EUR | 136,70 EUR | 1 | −1,58 % | −2,20 € | −1,46 % | −0,12 % | 80 → 70 | non | — |
| **ARGX.BR** argenx SE | 2026-12-06 (2026-12-04) | 1 112,50 EUR | 1 082,50 EUR | 1 | −2,70 % | −30,00 € | −1,97 % | −0,73 % | 81 → 76 | n° 6 | — |
| **ALE.WA** Allegro.eu S.A. | 2026-12-06 (2026-12-04) | 70,10 PLN | 68,57 PLN | 1 | −2,18 % | −0,44 € | −1,97 % | −0,80 % | 81 → 75 | n° 9 | — |
| **GALD.SW** Galderma Group AG | 2026-12-06 (2026-12-04) | 196,50 CHF | 192,45 CHF | 1 | −2,06 % | −6,00 € | −1,97 % | −0,85 % | 80 → 76 | n° 4 | — |
| **UCB.BR** UCB SA | 2026-12-06 (2026-12-04) | 310,40 EUR | 300,70 EUR | 1 | −3,13 % | −9,70 € | −1,97 % | −1,16 % | 82 → 76 | n° 7 | — |
| **TEN.MI** Tenaris S.A. | 2026-12-09 (2026-12-09) | 28,10 EUR | 26,49 EUR | 1 | −5,73 % | −1,61 € | −1,88 % | −3,85 % | 80 → 72 | non | — |

## Lignes vendues

| Action | Achat | Vente | Prix d'achat → de vente | Plus-value | En € | Raison |
|---|---|---|---|---|---|---|
| **ETE.AT** National Bank of Greece S.A. | 2026-12-10 | 2026-12-11 | 17,25 EUR → 16,45 EUR | −4,61 % | −0,80 € | Piège potentiel : analyse complète bien moins bonne |
| **SHELL.AS** Shell plc | 2026-12-09 | 2026-12-11 | 45,84 EUR → 43,13 EUR | −5,91 % | −2,71 € | Piège potentiel : actualité négative |
| **URI** United Rentals, Inc. | 2026-12-09 | 2026-12-11 | 1 164,98 USD → 1 055,15 USD | −9,43 % | −93,09 € | Piège potentiel : analyse complète bien moins bonne |
| **A** Agilent Technologies, Inc. | 2026-12-06 | 2026-12-11 | 184,37 USD → 175,73 USD | −4,69 % | −7,42 € | Piège potentiel : analyse complète bien moins bonne |
| **VZN.SW** VZ Holding AG | 2026-12-07 | 2026-12-10 | 179,40 CHF → 177,60 CHF | −1,00 % | −2,91 € | Piège potentiel : actualité négative |
| **NUE** Nucor Corporation | 2026-12-06 | 2026-12-10 | 274,16 USD → 252,93 USD | −7,74 % | −18,32 € | Piège potentiel : analyse complète bien moins bonne |

## Journal des opérations

| Jour (séance) | Opération | Action | Qté | Prix | Montant | Détail |
|---|---|---|---|---|---|---|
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

## Meilleures convictions du 2026-12-11

### S&P 500 + Nasdaq 100

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **ABNB** Airbnb, Inc. | 188,70 USD | 75 | Achat fort | Moyenne | Cours / MM 200 j : 22,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,7 % | PEG : 4,02 ; Cours / actif net : 11,9 |
| 2 | **REGN** Regeneron Pharmaceuticals, Inc. | 1 044,35 USD | 75 | Achat fort | Moyenne | Cours / MM 200 j : 36,1 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 16,8 % | PEG : 7,58 |
| 3 | **META** Meta Platforms, Inc. | 682,24 USD | 73 | Achat | Moyenne | Cours / MM 200 j : 8,7 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 4,2 % | Cours / actif net : 6,4 |
| 4 | **RCL** Royal Caribbean Cruises Ltd. | 330,20 USD | 73 | Achat | Moyenne | Cours / MM 200 j : 14,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,3 % | Flux de trésorerie disponible : négatif ; Cours / actif net : 7,5 |
| 5 | **VRSK** Verisk Analytics, Inc. | 212,04 USD | 73 | Achat | Moyenne | Cours / MM 200 j : 13,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 8,3 % | PEG : 2,91 |
| 6 | **HAS** Hasbro, Inc. | 119,11 USD | 73 | Achat | Moyenne | Cours / MM 200 j : 24,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 7,0 % | Perf. 1 mois : -4,0 % ; Recommandation vs il y a 3 mois : 1,93 → 2,14 |
| 7 | **BIIB** Biogen Inc. | 303,00 USD | 71 | Achat | Moyenne | Cours / MM 200 j : 42,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 19,6 % | PEG : 4,09 ; Rentabilité des capitaux (ROE) : 1,9 % |
| 8 | **DG** Dollar General Corporation | 139,82 USD | 71 | Achat | Moyenne | Cours / MM 200 j : 12,8 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 5,2 % | Dette / capitaux propres : 170 % |
| 9 | **TDY** Teledyne Technologies Incorporated | 656,31 USD | 71 | Achat | Moyenne | Cours / MM 200 j : 3,3 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,0 % | — |
| 10 | **DIS** The Walt Disney Company | 132,06 USD | 71 | Achat | Moyenne | Cours / MM 200 j : 24,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 12,5 % | Liquidité générale : 0,74 ; Achats / ventes (90 j) : 0 / 1 |

### Europe (STOXX 600)

| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |
|---|---|---|---|---|---|---|---|
| 1 | **VPK.AS** Koninklijke Vopak N.V. | 57,55 EUR | 78 | Achat fort | Élevée | Cours / MM 200 j : 19,5 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 6,9 % | — |
| 2 | **SECT-B.ST** Sectra AB (publ) | 409,20 SEK | 77 | Achat fort | Élevée | Cours / MM 200 j : 42,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 19,3 % | PER prévisionnel : 121,8 ; PEG : 7,04 |
| 3 | **SAN.PA** Sanofi | 98,33 EUR | 76 | Achat fort | Élevée | Cours / MM 200 j : 25,5 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 16,9 % | — |
| 4 | **GALD.SW** Galderma Group AG | 192,45 CHF | 76 | Achat fort | Élevée | Cours / MM 200 j : 13,9 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 4,5 % | PER prévisionnel : 34,9 ; Cours / actif net : 6,6 |
| 5 | **LOOMIS.ST** Loomis AB (publ) | 566,00 SEK | 76 | Achat fort | Élevée | Cours / MM 200 j : 13,6 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 3,1 % | Flux de trésorerie disponible : négatif ; Dette / capitaux propres : 167 % |
| 6 | **ARGX.BR** argenx SE | 1 082,50 EUR | 76 | Achat fort | Élevée | Cours / MM 200 j : 39,4 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 25,6 % | Cours / actif net : 9,0 ; Recommandation vs il y a 3 mois : 1,93 → 2,07 |
| 7 | **UCB.BR** UCB SA | 300,70 EUR | 76 | Achat fort | Élevée | Cours / MM 200 j : 22,1 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 12,5 % | Cours / actif net : 4,9 |
| 8 | **SAGA-B.ST** AB Sagax (publ) | 201,00 SEK | 76 | Achat fort | Moyenne | Cours / MM 200 j : 17,1 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 12,7 % | Liquidité générale : 0,12 |
| 9 | **ALE.WA** Allegro.eu S.A. | 68,57 PLN | 75 | Achat fort | Élevée | Cours / MM 200 j : 58,2 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 11,5 % | PER prévisionnel : 34,8 ; Cours / actif net : 6,3 |
| 10 | **SOON.SW** Sonova Holding AG | 303,00 CHF | 75 | Achat fort | Élevée | Cours / MM 200 j : 34,0 % ; MM 50 / MM 200 : croisement haussier ; Cours / MM 50 j : 6,7 % | PEG : 2,86 ; Cours / actif net : 6,5 |

## Nouvelles règles de vente : lignes vendues et alertes

- Mêmes achats que les règles actuelles (une action de chaque valeur des « Meilleures convictions », pas de rachat pendant 10 jours après une vente). Volatilité = amplitude moyenne d'une séance (ATR 14 séances).
- Protection du capital : stop catastrophe (−25 % ou 4 × la volatilité sous le prix d'achat, vente dans tous les cas) ; stop suiveur une fois la ligne en gain d'au moins 1 × la volatilité (vente à 3 × la volatilité sous le plus haut depuis l'achat) ; stop initial à 2,5 × la volatilité sous le prix d'achat, vente si la note est à 60/100 ou moins.
- Chute brutale (séance ≥ 3 × la volatilité et au moins 4 points de moins que l'indice) : vente si l'actualité ou les prévisions sont négatives (la baisse tend à se prolonger) ; sinon revue à la séance suivante (rebond attendu), vente sans rebond et avec une note en baisse.
- Dégradation de l'analyse confirmée sur deux passages : « Vente confirmée » (note < 45/100, confiance au moins moyenne), « Piège potentiel », ou note en baisse de 20 points depuis l'achat et à 50/100 ou moins.
- Stop temps : ligne détenue depuis 40 séances, sortie du top 10 et en retard sur l'indice de sa zone depuis l'achat.
- Prix : dernier cours connu (clôture de la dernière séance si la bourse est fermée). Montants convertis en euros au change du jour. Ni frais ni impôts.

| Action | Achat | Vente | Prix d'achat → de vente | Plus-value | En € | Raison |
|---|---|---|---|---|---|---|
| **SHELL.AS** Shell plc | 2026-12-09 | 2026-12-11 | 45,84 EUR → 43,13 EUR | −5,91 % | −2,71 € | Stop initial (−5,9 %, 2,5 × volatilité) et note 59/100 |
| **NUE** Nucor Corporation | 2026-12-06 | 2026-12-11 | 274,16 USD → 250,59 USD | −8,60 % | −20,97 € | Stop initial (−8,6 %, 2,5 × volatilité) et note 58/100 |

Alertes du jour :

- **A** : piège potentiel : analyse complète bien moins bonne : à confirmer au prochain passage
- **URI** : piège potentiel : analyse complète bien moins bonne : à confirmer au prochain passage
- **ETE.AT** : piège potentiel : analyse complète bien moins bonne : à confirmer au prochain passage

## Historique des passages

| Jour | Analysées | Ventes | Achats | Investi | Valeur | Réalisé |
|---|---|---|---|---|---|---|
| 2026-12-06 | 1120 | — | DGX | 6 211,05 € | 6 211,04 € | +0,00 € |
| 2026-12-07 | 1117 | — | LLY, TRGP, DIS, VZN.SW | 8 125,45 € | 8 075,19 € | +0,00 € |
| 2026-12-08 | 1117 | — | VTRS, IR, PLTR, TLX.DE, SOON.SW | 8 862,88 € | 8 844,35 € | +0,00 € |
| 2026-12-09 | 1117 | — | P, URI, HAS, SHELL.AS, TEN.MI, SECT-B.ST | 10 260,01 € | 10 210,59 € | +0,00 € |
| 2026-12-10 | 1117 | NUE, VZN.SW | VRSK, BIIB, SN, ABNB, ETE.AT | 10 706,98 € | 10 443,81 € | −21,23 € |
| 2026-12-11 | 1117 | A, URI, SHELL.AS, ETE.AT | META, RCL, DG, TDY, SAN.PA, LOOMIS.ST | 11 227,49 € | 11 043,10 € | −125,24 € |

_Données de marché : Yahoo Finance (cours, fondamentaux), Google Actualités et flux RSS (actualité), CapitolStockWatch.com (Congrès, CC BY 4.0)._
