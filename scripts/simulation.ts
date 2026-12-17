// Simulation de portefeuille : teste les « Meilleures convictions » du Hall of Targets sur de vraies évolutions de cours.
//
// À chaque exécution (npm run simulation) :
//  1. analyse complète de TOUTES les actions de l'univers (S&P 500, Nasdaq 100, Dow Jones, STOXX 600), avec exactement
//     le code de notation de l'application (mêmes piliers, horizon swing, mêmes sources) ;
//  2. VENTES d'abord, pour chaque ligne détenue (règle sellDecision, src/app/core/simulation.ts) :
//     « Vente confirmée » ou « Piège potentiel » du Hall of Targets, ou chute violente (−7 % sur la séance, −12 % sur
//     5 séances, −15 % depuis l'achat) quand l'algorithme ne la voit plus à l'achat ;
//  3. « Meilleures convictions » par zone, comme le Hall of Targets : note complète > 0,1 et confiance au moins moyenne,
//     10 meilleures notes — Amérique (S&P 500 + Nasdaq 100) et Europe (STOXX 600) ;
//  4. ACHAT d'UNE action de chaque valeur du top 10 qui n'est pas déjà détenue (ni vendue depuis moins de 10 jours) ;
//  5. valorisation : courbe journalière depuis le début (cours et changes de clôture), plus-values par période,
//     comparaison avec l'indice de la zone ;
//  6. écriture de simulation/portefeuille.json (état et vue calculée, lue par la page Tools → Simulation)
//     et simulation/test-simulation-achat-actions.md (rapport) ;
//  7. apprentissage : photo de l'analyse de toutes les actions (simulation/analyses/AAAA-MM-JJ.json.gz, une par séance),
//     signaux de vente (simulation/signaux.json), puis rapport simulation/apprentissage.md : quels piliers, facteurs et
//     règles ont réellement prédit la performance des séances suivantes (src/app/core/simulation-learn.ts).
// Simulation seulement : aucun ordre réel, pas de frais ni d'impôts.

import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
// Modules du serveur (JavaScript, sans dépendance).
// @ts-ignore
import { getChart, getFundamentals, getSentiment } from '../server/market.mjs';
// @ts-ignore
import { getTargets } from '../server/universe.mjs';
// @ts-ignore
import { getCongress } from '../server/congress.mjs';
import { Candle } from '../src/app/core/indicators';
import {
  Fundamentals, Horizon, Pillar, VERDICT_LABELS, Verdict, benchmarkFor, breadthOf, buildPillars, macroPillar,
} from '../src/app/core/analysis';
import { summarize, subjectOf, SentimentSummary } from '../src/app/core/sentiment';
import { CongressTrade, byTicker } from '../src/app/core/congress';
import { FactorId, TargetStock, regionOf, scoreStock } from '../src/app/core/targets';
import { Deep, deepOf, quickScore, trapReason } from '../src/app/core/targets-v2';
import {
  SIM_PERIODS, SIM_VARIANTS, SIM_ZONES, SimClosed, SimLot, SimPeriod, SimPoint, SimPosition, SimRun, SimSnapshot, SimState, SimTop, SimTrade,
  SimVariant, SimZone, V2, atr, maxDrawdown, periodGain, sellDecision, sellDecisionV2,
} from '../src/app/core/simulation';
import {
  DailyAnalysis, DailyRow, LEARN_HORIZONS, Learn, MAIN_HORIZON, SellSignal, Series, Stat, learn, suggestions,
} from '../src/app/core/simulation-learn';

const ROOT = resolve(process.cwd());
const DATA_DIR = process.env.FA_DATA_DIR ? resolve(process.env.FA_DATA_DIR) : join(ROOT, 'data');
const OUT_DIR = join(ROOT, 'simulation');
const STATE = join(OUT_DIR, 'portefeuille.json');
const REPORT = join(OUT_DIR, 'test-simulation-achat-actions.md');
const PHOTOS = join(OUT_DIR, 'analyses');
const SIGNALS = join(OUT_DIR, 'signaux.json');
const LEARN_MD = join(OUT_DIR, 'apprentissage.md');
const LEARN_JSON = join(OUT_DIR, 'apprentissage.json');
/** Horizon et profil par défaut du Hall of Targets. */
const HORIZON: Horizon = 'swing';
const TOP = 10;
/** Jours sans rachat après une vente (évite les allers-retours). */
const COOLDOWN_DAYS = 10;
/** Analyses simultanées : comme l'application, pour ne pas se faire bloquer par Yahoo / Google. */
const CONCURRENCY = 3;

const ZONES = Object.keys(SIM_ZONES) as SimZone[];
const zoneOf = (s: TargetStock): SimZone | null =>
  regionOf(s.country)?.id === 'us' && s.indices.some(i => i === 'SP500' || i === 'NDX') ? 'us'
  : regionOf(s.country)?.zone === 'Europe' ? 'eu' : null;
const MACRO_ZONE: Record<SimZone, 'Amérique du Nord' | 'Europe'> = { us: 'Amérique du Nord', eu: 'Europe' };

const RULES = [
  'Analyse complète de toutes les actions du Hall of Targets avec l\'algorithme de l\'application (horizon swing).',
  'Ventes d\'abord : « Vente confirmée » (note complète < 45/100, confiance au moins moyenne) ou « Piège potentiel » du Hall of Targets ; '
    + 'chute violente (−7 % sur la séance, −12 % sur 5 séances ou −15 % depuis l\'achat) quand la note n\'est plus à l\'achat (≤ 55/100).',
  'Achats ensuite : une action de chaque valeur des « Meilleures convictions » (top 10 Amérique S&P 500 + Nasdaq 100, top 10 Europe STOXX 600) '
    + `qui n'est pas détenue, ni vendue depuis moins de ${COOLDOWN_DAYS} jours.`,
  'Prix : dernier cours connu (clôture de la dernière séance si la bourse est fermée). Montants convertis en euros au change du jour. Ni frais ni impôts.',
];

/** Nouvelles règles de vente (portefeuille parallèle, mêmes achats) : sellDecisionV2, src/app/core/simulation.ts. */
const RULES_B = [
  'Mêmes achats que les règles actuelles (une action de chaque valeur des « Meilleures convictions », pas de rachat pendant 10 jours après une vente). Volatilité = amplitude moyenne d\'une séance (ATR 14 séances).',
  'Protection du capital : stop catastrophe (−25 % ou 4 × la volatilité sous le prix d\'achat, vente dans tous les cas) ; stop suiveur une fois la ligne en gain d\'au moins 1 × la volatilité (vente à 3 × la volatilité sous le plus haut depuis l\'achat) ; stop initial à 2,5 × la volatilité sous le prix d\'achat, vente si la note est à 60/100 ou moins.',
  'Chute brutale (séance ≥ 3 × la volatilité et au moins 4 points de moins que l\'indice) : vente si l\'actualité ou les prévisions sont négatives (la baisse tend à se prolonger) ; sinon revue à la séance suivante (rebond attendu), vente sans rebond et avec une note en baisse.',
  'Dégradation de l\'analyse confirmée sur deux passages : « Vente confirmée » (note < 45/100, confiance au moins moyenne), « Piège potentiel », ou note en baisse de 20 points depuis l\'achat et à 50/100 ou moins.',
  'Stop temps : ligne détenue depuis 40 séances, sortie du top 10 et en retard sur l\'indice de sa zone depuis l\'achat.',
  'Prix : dernier cours connu (clôture de la dernière séance si la bourse est fermée). Montants convertis en euros au change du jour. Ni frais ni impôts.',
];

interface Analysis {
  stock: TargetStock;
  zone: SimZone | null;
  deep: Deep;
  score: number;
  verdict: Verdict;
  confidence: string;
  lastDay: string;
  candles: Candle[];
  pillarList: Pillar[];
  coverage: number;
  /** Note rapide du Hall of Targets (contexte de zone compris), ses facteurs, raison « piège potentiel ». */
  quick: number;
  factors: Record<FactorId, number | null>;
  trap: string | null;
}

const today = () => new Date().toISOString().slice(0, 10);
const day = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);
const addDays = (d: string, n: number) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);

/** Petite file d'exécution parallèle avec avancement. */
async function pool<T, R>(items: T[], n: number, fn: (x: T) => Promise<R>, onDone: (i: number) => void): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0, done = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
      onDone(++done);
    }
  }));
  return out;
}

/** Ancien format (sans identifiant ni ventes) : mis à niveau. */
function migrate(raw: SimState): SimState {
  raw.lots.forEach((l, i) => (l.id ??= `${l.date}-${l.symbol}-${i}`));
  raw.runs = raw.runs.map(r => ({ sold: [], realizedEur: 0, ...r }));
  return raw;
}

async function main(): Promise<void> {
  const started = Date.now();
  const date = today();
  await mkdir(OUT_DIR, { recursive: true });
  const state: SimState = existsSync(STATE) ? migrate(JSON.parse(await readFile(STATE, 'utf8'))) : { createdAt: date, lots: [], runs: [] };

  // ---- Univers et contexte (comme le Hall of Targets) --------------------------------------------
  const targets = await getTargets(DATA_DIR, true, false);
  const stocks: TargetStock[] = targets.stocks;
  const quoteDay = String(targets.at).slice(0, 10);
  console.log(`Univers : ${stocks.length} actions (cours du ${targets.at})`);
  // Univers amputé (source d'indice en panne) : le top 10 serait faussé, on s'arrête avant d'enregistrer quoi que ce soit.
  const usual = state.runs.at(-1)?.analysed ?? 0;
  if (stocks.length < usual * 0.8) {
    throw new Error(`Univers incomplet : ${stocks.length} actions contre ${usual} au passage précédent. Rien n'a été enregistré. ${(targets.errors ?? []).join(' ; ')}`);
  }
  /** Euros pour une unité de la devise de cotation (pence compris), d'après le cours converti par le serveur. */
  const fxOf = (s: TargetStock | undefined) => (s?.currency === 'EUR' ? 1 : s && s.priceEur && s.price ? s.priceEur / s.price : null);

  const [vix, world, congress] = await Promise.all([
    getChart('^VIX', '1d', '6mo').then((d: { candles: Candle[] }) => d.candles).catch(() => [] as Candle[]),
    getSentiment(null).then((r: { world: never[] }) => summarize(r.world, 24)).catch(() => null as SentimentSummary | null),
    getCongress().then((d: { trades: CongressTrade[] }) => byTicker(d.trades)).catch(() => null),
  ]);
  const breadth = {
    'Amérique du Nord': breadthOf(stocks.filter(s => regionOf(s.country)?.zone === 'Amérique du Nord')),
    Europe: breadthOf(stocks.filter(s => regionOf(s.country)?.zone === 'Europe')),
  };
  const charts = new Map<string, Promise<Candle[]>>();
  const chart = (sym: string) => {
    let p = charts.get(sym);
    if (!p) charts.set(sym, (p = getChart(sym, '1d', '2y').then((d: { candles: Candle[] }) => d.candles).catch(() => [] as Candle[])));
    return p;
  };
  // Climat de marché de chaque zone : décale la note rapide (piège potentiel), comme dans le Hall of Targets.
  const context: Record<SimZone, number | null> = { us: null, eu: null };
  for (const z of ZONES) {
    context[z] = macroPillar(vix, await chart(SIM_ZONES[z].index), SIM_ZONES[z].indexLabel, world, breadth[MACRO_ZONE[z]] ?? null).score;
  }

  // ---- Analyse complète de toutes les actions ----------------------------------------------------
  let failed = 0;
  const results = await pool(stocks, CONCURRENCY, async (s): Promise<Analysis | null> => {
    const b = benchmarkFor(s.symbol);
    const [daily, fund, news, benchDaily] = await Promise.allSettled([
      getChart(s.symbol, '1d', '2y'), getFundamentals(s.symbol), getSentiment(s.symbol, false), chart(b.symbol),
    ]);
    if (daily.status === 'rejected') { failed++; return null; }
    const candles: Candle[] = daily.value.candles;
    const f: Fundamentals | null = fund.status === 'fulfilled' ? fund.value : null;
    const pillars = buildPillars({
      symbol: s.symbol, candles, techLabel: 'Technique (journalier)', daily: candles, fund: f, price: candles.at(-1)?.c ?? null,
      bench: benchDaily.status === 'fulfilled' ? benchDaily.value : [], benchSymbol: b.symbol, benchLabel: b.label, vix,
      stockNews: news.status === 'fulfilled' ? summarize(news.value.stock, 48, undefined, 3, subjectOf(s.symbol, news.value)) : null,
      worldNews: world, kind: 'equity',
      breadth: breadth[s.symbol.includes('.') ? 'Europe' : 'Amérique du Nord'] ?? null,
      congress: congress ? (congress.get(s.symbol) ?? []) : null,
    });
    const deep = deepOf({ symbol: s.symbol, status: 'done', at: Date.now(), pillars }, HORIZON);
    if (!deep) return null;
    const scored = scoreStock(s, 'balanced');
    const quick = quickScore(scored, context[s.symbol.includes('.') ? 'eu' : 'us']).score;
    return {
      stock: s, zone: zoneOf(s), deep, score: deep.synthesis.score, verdict: deep.synthesis.verdict,
      confidence: deep.synthesis.confidence, lastDay: candles.length ? day(candles[candles.length - 1].t) : quoteDay, candles,
      pillarList: pillars, coverage: deep.synthesis.coverage, quick, factors: scored.factors, trap: trapReason(quick, deep),
    };
  }, n => { if (n % 100 === 0 || n === stocks.length) console.log(`  analyse ${n} / ${stocks.length}`); });
  const analysed = results.filter((r): r is Analysis => !!r);
  const bySymbol = new Map(analysed.map(a => [a.stock.symbol, a]));
  const quote = new Map(stocks.map(s => [s.symbol, s]));

  // ---- Meilleures convictions par zone -------------------------------------------------------------
  const top: Record<SimZone, Analysis[]> = { us: [], eu: [] };
  for (const z of ZONES) {
    top[z] = analysed.filter(a => a.zone === z && a.score > 0.1 && a.confidence !== 'Faible').sort((a, b) => b.score - a.score).slice(0, TOP);
  }
  const indexCandles: Record<SimZone, Candle[]> = { us: await chart(SIM_ZONES.us.index), eu: await chart(SIM_ZONES.eu.index) };
  const indexNow: Record<SimZone, number | null> = { us: indexCandles.us.at(-1)?.c ?? null, eu: indexCandles.eu.at(-1)?.c ?? null };
  const indexDay = (z: SimZone) => {
    const c = indexCandles[z];
    return c.length >= 2 ? c[c.length - 1].c / c[c.length - 2].c - 1 : null;
  };
  const inTopOf = (l: SimLot) => top[l.zone].findIndex(a => a.stock.symbol === l.symbol);

  // Portefeuille parallèle des nouvelles règles : créé avec les mêmes achats que le portefeuille actuel.
  if (!state.b) {
    state.b = { createdAt: date, lots: state.lots.map(l => JSON.parse(JSON.stringify({ ...l, exit: undefined, flags: undefined }))), runs: [] };
    console.log(`Nouvelles règles : portefeuille parallèle créé avec ${state.b.lots.length} lignes`);
  }
  const signals: SellSignal[] = existsSync(SIGNALS) ? JSON.parse(await readFile(SIGNALS, 'utf8')) : [];

  // ---- Ventes ------------------------------------------------------------------------------------
  const sells = (variant: SimVariant, lots: SimLot[]) => {
    const sold: string[] = [];
    const watch = new Map<string, string>();
    for (const l of lots.filter(x => !x.exit)) {
      const a = bySymbol.get(l.symbol);
      const q = quote.get(l.symbol);
      const c = a?.candles ?? [];
      const closes = c.map(x => x.c);
      const lastC = closes.at(-1) ?? null;
      const dayChg = closes.length >= 2 ? closes[closes.length - 1] / closes[closes.length - 2] - 1 : null;
      const weekChg = closes.length >= 6 ? closes[closes.length - 1] / closes[closes.length - 6] - 1 : null;
      const price = q?.price ?? lastC ?? l.price;
      const trap = a ? trapReason(quickScore(scoreStock(a.stock, 'balanced'), context[l.zone]).score, a.deep) : null;
      const move = { day: dayChg, week: weekChg, sinceBuy: price / l.price - 1 };
      let d: { sell: string | null; watch: string | null };
      if (variant === 'a') d = sellDecision({ score: a?.score ?? null, confidence: a?.confidence ?? null, trap, ...move });
      else {
        const after = c.filter(x => day(x.t) >= l.quoteDate);
        const idx = indexNow[l.zone];
        const fx = fxOf(q) ?? l.fxEur;
        const r = sellDecisionV2({
          today: date, score: a?.score ?? null, confidence: a?.confidence ?? null, trap, buyScore: l.score, price, buyPrice: l.price,
          atr: atr(c), high: Math.max(l.price, ...after.map(x => x.c)), day: dayChg, indexDay: indexDay(l.zone),
          newsBad: !!a && ((a.deep.pillars.news ?? 0) <= V2.badNews || (a.deep.pillars.revisions ?? 0) <= V2.badNews),
          held: after.filter(x => day(x.t) > l.quoteDate).length, inTop: inTopOf(l) >= 0,
          relPerf: idx ? (price * fx) / (l.price * l.fxEur) - idx / l.indexAt : null, flags: l.flags,
        });
        l.flags = Object.keys(r.flags).length ? r.flags : undefined;
        d = r;
      }
      const session = a?.lastDay ?? quoteDay;
      const signal = (action: 'sell' | 'keep', reason: string) => {
        // Un signal par jour, par action et par jeu de règles (une relance le même jour remplace le précédent).
        const i = signals.findIndex(x => x.date === date && x.symbol === l.symbol && (x.variant ?? 'a') === variant);
        const sig: SellSignal = { date, session, variant, symbol: l.symbol, zone: l.zone, action, reason, score: a?.score ?? null, ...move, price };
        if (i >= 0) signals[i] = sig;
        else signals.push(sig);
      };
      if (d.sell && q) {
        l.exit = {
          date, quoteDate: session, price, fxEur: fxOf(q) ?? l.fxEur, reason: d.sell, score: a?.score ?? null, pillars: a?.deep.pillars, move,
        };
        l.flags = undefined;
        sold.push(l.symbol);
        signal('sell', d.sell);
      } else if (d.watch) {
        watch.set(l.id, d.watch);
        if (a) signal('keep', d.watch);
      }
    }
    return { sold, watch };
  };

  // ---- Achats : une action de chaque valeur du top 10 pas détenue ni vendue récemment ------------
  const buys = (lots: SimLot[]) => {
    const held = new Set(lots.filter(l => !l.exit).map(l => l.symbol));
    const cooling = new Set(lots.filter(l => l.exit && l.exit.date > addDays(date, -COOLDOWN_DAYS)).map(l => l.symbol));
    const bought: string[] = [];
    for (const z of ZONES) {
      top[z].forEach((a, i) => {
        const s = a.stock;
        const fxEur = fxOf(s);
        if (held.has(s.symbol) || cooling.has(s.symbol) || !indexNow[z] || !fxEur) return;
        lots.push({
          id: `${date}-${s.symbol}`, symbol: s.symbol, name: s.name, zone: z, currency: s.currency, qty: 1, date, quoteDate: a.lastDay,
          price: s.price, fxEur, indexAt: indexNow[z]!, score: a.score, rank: i + 1, confidence: a.confidence,
          pillars: a.deep.pillars, quick: a.quick,
        });
        held.add(s.symbol);
        bought.push(s.symbol);
      });
    }
    return bought;
  };

  // ---- Vue calculée -------------------------------------------------------------------------------
  const topView = (z: SimZone): SimTop[] => top[z].map(a => ({
    symbol: a.stock.symbol, name: a.stock.name, currency: a.stock.currency, price: a.stock.price, score: a.score,
    verdict: VERDICT_LABELS[a.verdict], confidence: a.confidence, pros: a.deep.pros, cons: a.deep.cons,
  }));
  const view = async (lots: SimLot[], watch: Map<string, string>, rules: string[]): Promise<SimSnapshot> => {
    const positions: SimPosition[] = lots.filter(l => !l.exit).map(l => {
      const q = quote.get(l.symbol);
      const priceNow = q?.price ?? l.price;
      const costEur = l.qty * l.price * l.fxEur;
      const valueEur = l.qty * priceNow * (fxOf(q) ?? l.fxEur);
      const idx = indexNow[l.zone];
      return {
        id: l.id, symbol: l.symbol, name: l.name, zone: l.zone, currency: l.currency, qty: l.qty, date: l.date, quoteDate: l.quoteDate,
        price: l.price, priceNow, costEur, valueEur, perf: priceNow / l.price - 1, perfEur: valueEur / costEur - 1,
        indexPerf: idx ? idx / l.indexAt - 1 : null, score: l.score, nowScore: bySymbol.get(l.symbol)?.score ?? null,
        inTop: inTopOf(l), watch: watch.get(l.id) ?? null,
      };
    });
    const closed: SimClosed[] = lots.filter(l => l.exit).map(l => {
      const e = l.exit!;
      const cost = l.qty * l.price * l.fxEur, proceeds = l.qty * e.price * e.fxEur;
      return {
        id: l.id, symbol: l.symbol, name: l.name, zone: l.zone, currency: l.currency, qty: l.qty, buyDate: l.date, buyPrice: l.price,
        sellDate: e.date, sellPrice: e.price, gainEur: proceeds - cost, perf: e.price / l.price - 1, perfEur: proceeds / cost - 1, reason: e.reason,
      };
    });
    const journal: SimTrade[] = [];
    for (const l of lots) {
      journal.push({
        date: l.date, quoteDate: l.quoteDate, side: 'buy', symbol: l.symbol, name: l.name, zone: l.zone, currency: l.currency, qty: l.qty,
        price: l.price, amountEur: l.qty * l.price * l.fxEur, note: `n° ${l.rank} des meilleures convictions · note ${Math.round((l.score + 1) * 50)}/100 · confiance ${l.confidence.toLowerCase()}`,
      });
      if (l.exit) {
        const e = l.exit;
        journal.push({
          date: e.date, quoteDate: e.quoteDate, side: 'sell', symbol: l.symbol, name: l.name, zone: l.zone, currency: l.currency, qty: l.qty,
          price: e.price, amountEur: l.qty * e.price * e.fxEur, note: e.reason, gainEur: l.qty * (e.price * e.fxEur - l.price * l.fxEur),
        });
      }
    }
    journal.sort((a, b) => (a.date === b.date ? (a.side === b.side ? a.symbol.localeCompare(b.symbol) : a.side === 'sell' ? -1 : 1) : a.date < b.date ? 1 : -1));
    const history = await buildHistory(lots, chart, bySymbol);
    const periods: SimPeriod[] = [];
    for (const p of SIM_PERIODS) {
      const g = periodGain(history, p.days);
      if (!g) continue;
      const idx = (z: SimZone) => {
        const c = indexCandles[z];
        const at = (d: string) => [...c].reverse().find(x => day(x.t) <= d)?.c ?? null;
        const a = at(g.from), b = c.at(-1)?.c ?? null;
        return a && b ? b / a - 1 : null;
      };
      periods.push({ id: p.id, label: p.label, ...g, index: { us: idx('us'), eu: idx('eu') } });
    }
    return {
      updatedAt: new Date().toISOString(), universe: stocks.length,
      investedEur: positions.reduce((s, p) => s + p.costEur, 0), valueEur: positions.reduce((s, p) => s + p.valueEur, 0),
      realizedEur: closed.reduce((s, c) => s + c.gainEur, 0),
      positions, closed, journal, history, periods, top: { us: topView('us'), eu: topView('eu') }, rules,
    };
  };

  // Une relance le même jour remplace la ligne du jour (les ventes et achats déjà faits ne sont pas refaits).
  const runOf = (runs: SimRun[], sold: string[], bought: string[], v: SimSnapshot): SimRun[] => {
    const prev = runs.find(r => r.date === date);
    const run: SimRun = {
      date, analysed: analysed.length, failed,
      bought: [...new Set([...(prev?.bought ?? []), ...bought])], sold: [...new Set([...(prev?.sold ?? []), ...sold])],
      investedEur: v.investedEur, valueEur: v.valueEur, realizedEur: v.realizedEur,
    };
    return [...runs.filter(r => r.date !== date), run];
  };

  const sellsA = sells('a', state.lots);
  const bought = buys(state.lots);
  const sellsB = sells('b', state.b.lots);
  const boughtB = buys(state.b.lots);
  const sold = sellsA.sold;
  const snapshot = await view(state.lots, sellsA.watch, RULES);
  const snapshotB = await view(state.b.lots, sellsB.watch, RULES_B);
  state.runs = runOf(state.runs, sold, bought, snapshot);
  state.b.runs = runOf(state.b.runs, sellsB.sold, boughtB, snapshotB);
  state.snapshot = snapshot;
  state.b.snapshot = snapshotB;
  const run = state.runs.at(-1)!;
  const { investedEur, valueEur, realizedEur } = snapshot;
  await writeFile(STATE, JSON.stringify(state, null, 1) + '\n', 'utf8');
  await writeFile(REPORT, report(state, snapshot, run, (Date.now() - started) / 1000, snapshotB, state.b.runs.at(-1)!), 'utf8');

  // ---- Apprentissage ------------------------------------------------------------------------------
  const photo = photoOf(date, analysed, context, vix, top);
  await mkdir(PHOTOS, { recursive: true });
  await writeFile(join(PHOTOS, `${photo.session}.json.gz`), gzipSync(JSON.stringify(photo)));
  await writeFile(SIGNALS, JSON.stringify(signals, null, 1) + '\n', 'utf8');
  const photos: DailyAnalysis[] = [];
  for (const f of (await readdir(PHOTOS)).filter(x => /^\d{4}-\d{2}-\d{2}\.json\.gz$/.test(x)).sort()) {
    try { photos.push(JSON.parse(gunzipSync(await readFile(join(PHOTOS, f))).toString('utf8'))); }
    catch (e) { console.warn(`Photo illisible : ${f}`, (e as Error).message); }
  }
  const series = new Map<string, Series>(analysed.map(a => [a.stock.symbol, { days: a.candles.map(c => day(c.t)), closes: a.candles.map(c => c.c) }]));
  const learned = learn(photos, series, signals);
  await writeFile(LEARN_JSON, JSON.stringify({ updatedAt: new Date().toISOString(), ...learned, suggestions: suggestions(learned) }, null, 1) + '\n', 'utf8');
  await writeFile(LEARN_MD, learnReport(learned, state), 'utf8');
  console.log(`Analysées : ${analysed.length} (${failed} échecs) · ventes : ${sold.join(', ') || 'aucune'} · achats : ${bought.join(', ') || 'aucun'}`);
  console.log(`Portefeuille : ${eur(investedEur)} investis, ${eur(valueEur)} aujourd'hui · réalisé ${eur(realizedEur)}`);
  console.log(`Nouvelles règles : ventes : ${sellsB.sold.join(', ') || 'aucune'} · achats : ${boughtB.join(', ') || 'aucun'} · `
    + `${eur(snapshotB.investedEur)} investis, ${eur(snapshotB.valueEur)} aujourd'hui · réalisé ${eur(snapshotB.realizedEur)}`);
  console.log(`Rapport : ${REPORT}`);
  console.log(`Apprentissage : ${learned.photos} photo(s) de séance · ${LEARN_MD}`);
}

const r3 = (v: number | null | undefined) => (v === null || v === undefined || !Number.isFinite(v) ? null : Math.round(v * 1000) / 1000);
const r3map = <K extends string>(o: Partial<Record<K, number | null>>) => {
  const out: Partial<Record<K, number | null>> = {};
  for (const k of Object.keys(o) as K[]) out[k] = r3(o[k]);
  return out;
};

/** Photo compacte de l'analyse du jour (toutes les actions), pour mesurer plus tard ce qui prédit la performance. */
function photoOf(date: string, analysed: Analysis[], context: Record<SimZone, number | null>, vix: Candle[], top: Record<SimZone, Analysis[]>): DailyAnalysis {
  const count = new Map<string, number>();
  for (const a of analysed) count.set(a.lastDay, (count.get(a.lastDay) ?? 0) + 1);
  const session = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? date;
  const rows: DailyRow[] = analysed.map(a => {
    const part = (id: string) => a.pillarList.find(p => p.id === id)?.parts?.map(x => r3(x.score));
    return {
      s: a.stock.symbol, z: a.zone, d: a.lastDay, c: r3(a.candles.at(-1)?.c) ?? a.stock.price, sc: r3(a.score)!, cf: a.confidence, v: a.verdict,
      cov: r3(a.coverage)!, p: r3map(a.deep.pillars), tp: part('technical'), fp: part('fundamentals'),
      q: r3(a.quick), f: r3map(a.factors), trap: a.trap,
    };
  });
  return {
    date, session, horizon: HORIZON, context: { us: r3(context.us), eu: r3(context.eu) }, vix: r3(vix.at(-1)?.c),
    top: { us: top.us.map(a => a.stock.symbol), eu: top.eu.map(a => a.stock.symbol) }, rows,
  };
}

/**
 * Courbe journalière : pour chaque séance depuis le premier achat, valeur des lignes détenues (clôture du jour, change
 * de clôture), capital investi et plus-values réalisées cumulées.
 */
async function buildHistory(lots: SimLot[], chart: (s: string) => Promise<Candle[]>, analysed: Map<string, Analysis>): Promise<SimPoint[]> {
  if (!lots.length) return [];
  const first = lots.reduce((m, l) => (l.quoteDate < m ? l.quoteDate : m), lots[0].quoteDate);
  const series = new Map<string, Map<string, number>>();
  const toMap = (c: Candle[]) => new Map(c.map(x => [day(x.t), x.c]));
  for (const sym of new Set(lots.map(l => l.symbol))) series.set(sym, toMap(analysed.get(sym)?.candles ?? (await chart(sym))));
  // Changes : cours de 1 € dans la devise (pence : ×100).
  const fx = new Map<string, Map<string, number>>();
  for (const cur of new Set(lots.map(l => l.currency).filter(c => c !== 'EUR'))) {
    const base = cur === 'GBp' ? 'GBP' : cur;
    fx.set(cur, toMap(await chart(`EUR${base}=X`)));
  }
  const days = [...new Set([...series.values()].flatMap(m => [...m.keys()]))].filter(d => d >= first).sort();
  const last = new Map<string, number>();
  const lastFx = new Map<string, number>();
  const out: SimPoint[] = [];
  for (const d of days) {
    for (const [sym, m] of series) if (m.has(d)) last.set(sym, m.get(d)!);
    for (const [cur, m] of fx) if (m.has(d)) lastFx.set(cur, m.get(d)!);
    const eurPer = (l: SimLot) => {
      if (l.currency === 'EUR') return 1;
      const r = lastFx.get(l.currency);
      return r ? 1 / (l.currency === 'GBp' ? r * 100 : r) : l.fxEur;
    };
    let invested = 0, value = 0, realized = 0;
    for (const l of lots) {
      if (l.quoteDate > d) continue;
      if (l.exit && l.exit.quoteDate <= d) {
        realized += l.qty * (l.exit.price * l.exit.fxEur - l.price * l.fxEur);
        continue;
      }
      invested += l.qty * l.price * l.fxEur;
      // Le jour de l'achat, la ligne vaut son prix d'achat (pas d'écart de change ni d'arrondi fictif).
      value += l.quoteDate === d ? l.qty * l.price * l.fxEur : l.qty * (last.get(l.symbol) ?? l.price) * eurPer(l);
    }
    out.push({ date: d, investedEur: invested, valueEur: value, realizedEur: realized, gainEur: value - invested + realized });
  }
  return out;
}

// ---- Rapport Markdown -------------------------------------------------------------------------------

const nf = (d: number) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const eur = (v: number) => `${v < 0 ? '−' : ''}${nf(2).format(Math.abs(v))} €`;
const signedEur = (v: number) => `${v >= 0 ? '+' : '−'}${nf(2).format(Math.abs(v))} €`;
const pct = (v: number | null | undefined) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : `${v >= 0 ? '+' : '−'}${nf(2).format(Math.abs(v * 100))} %`);
const money = (v: number, cur: string) => `${nf(2).format(v)} ${cur}`;
const note = (s: number) => Math.round((s + 1) * 50);
const esc = (s: string) => s.replace(/\|/g, '/');

function report(state: SimState, v: SimSnapshot, run: SimRun, seconds: number, vb: SimSnapshot, runB: SimRun): string {
  const L: string[] = [];
  L.push('# Simulation de portefeuille : test des « Meilleures convictions »', '');
  L.push(`Dernière mise à jour : **${run.date}** · ${run.analysed} actions analysées sur ${v.universe} (${run.failed} échecs) en ${Math.max(1, Math.round(seconds / 60))} min.`, '');
  L.push('> Simulation seulement : aucun ordre réel. Règles appliquées à chaque passage (`npm run simulation`) :', '>');
  for (const r of v.rules) L.push(`> - ${r}`);
  L.push('', '## Synthèse', '');
  L.push('| | Valeur |', '|---|---|');
  L.push(`| Début de la simulation | ${state.createdAt} |`);
  L.push(`| Lignes détenues | ${v.positions.length} (${v.positions.filter(p => p.zone === 'us').length} Amérique, ${v.positions.filter(p => p.zone === 'eu').length} Europe) |`);
  L.push(`| Lignes vendues | ${v.closed.length} |`);
  L.push(`| Investi (lignes détenues) | ${eur(v.investedEur)} |`);
  L.push(`| Valeur actuelle | ${eur(v.valueEur)} |`);
  L.push(`| Plus-value latente | ${signedEur(v.valueEur - v.investedEur)} (${pct(v.investedEur ? v.valueEur / v.investedEur - 1 : null)}) |`);
  L.push(`| Plus-value réalisée | ${signedEur(v.realizedEur)} |`);
  L.push(`| **Plus-value totale** | **${signedEur(v.valueEur - v.investedEur + v.realizedEur)}** |`);
  L.push(`| Opérations de ce jour | ventes : ${run.sold.join(', ') || 'aucune'} · achats : ${run.bought.join(', ') || 'aucun'} |`, '');

  L.push('## Comparaison des règles de vente', '');
  L.push('Deux portefeuilles fictifs, mêmes achats, règles de vente différentes (détail des nouvelles règles en fin de rapport).', '');
  const total = (x: SimSnapshot) => x.valueEur - x.investedEur + x.realizedEur;
  const per = (x: SimSnapshot, id: string) => x.periods.find(p => p.id === id);
  L.push('| | Règles actuelles | Nouvelles règles |', '|---|---|---|');
  L.push(`| Valeur des lignes détenues | ${eur(v.valueEur)} | ${eur(vb.valueEur)} |`);
  L.push(`| Lignes détenues / vendues | ${v.positions.length} / ${v.closed.length} | ${vb.positions.length} / ${vb.closed.length} |`);
  L.push(`| Plus-value réalisée | ${signedEur(v.realizedEur)} | ${signedEur(vb.realizedEur)} |`);
  L.push(`| **Plus-value totale** | **${signedEur(total(v))}** | **${signedEur(total(vb))}** |`);
  for (const id of ['1m', '3m', '1y']) {
    const a = per(v, id), b = per(vb, id);
    if (a && b) L.push(`| Plus-value ${a.label}${a.partial ? ' (depuis le début)' : ''} | ${signedEur(a.gainEur)} (${pct(a.pct)}) | ${signedEur(b.gainEur)} (${pct(b.pct)}) |`);
  }
  L.push(`| Pire recul de la plus-value | ${eur(maxDrawdown(v.history))} | ${eur(maxDrawdown(vb.history))} |`);
  L.push(`| Opérations de ce jour | ventes : ${run.sold.join(', ') || 'aucune'} · achats : ${run.bought.join(', ') || 'aucun'} | ventes : ${runB.sold.join(', ') || 'aucune'} · achats : ${runB.bought.join(', ') || 'aucun'} |`, '');

  L.push('## Plus-values par période', '');
  L.push('| Période | Depuis | Plus-value | En % du capital investi | S&P 500 | STOXX 600 |', '|---|---|---|---|---|---|');
  for (const p of v.periods) {
    L.push(`| ${p.label}${p.partial ? ' (depuis le début)' : ''} | ${p.from} | ${signedEur(p.gainEur)} | ${pct(p.pct)} | ${pct(p.index.us)} | ${pct(p.index.eu)} |`);
  }
  L.push('');

  for (const z of ZONES) {
    const r = v.positions.filter(x => x.zone === z).sort((a, b) => b.perfEur - a.perfEur);
    L.push(`## Portefeuille ${SIM_ZONES[z].label}`, '');
    if (!r.length) { L.push('Aucune ligne.', ''); continue; }
    L.push(`| Action | Achat le (séance) | Prix d'achat | Cours actuel | Qté | Plus-value | En € | ${SIM_ZONES[z].indexLabel} même période | Écart | Note achat → aujourd'hui | Top 10 | Alerte |`);
    L.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const x of r) {
      L.push(`| **${x.symbol}** ${esc(x.name)} | ${x.date} (${x.quoteDate}) | ${money(x.price, x.currency)} | ${money(x.priceNow, x.currency)} | ${x.qty} | ${pct(x.perf)} | ${signedEur(x.valueEur - x.costEur)} | ${pct(x.indexPerf)} | ${pct(x.indexPerf !== null ? x.perfEur - x.indexPerf : null)} | ${note(x.score)} → ${x.nowScore !== null ? note(x.nowScore) : '—'} | ${x.inTop >= 0 ? `n° ${x.inTop + 1}` : 'non'} | ${x.watch ? esc(x.watch) : '—'} |`);
    }
    L.push('');
  }

  L.push('## Lignes vendues', '');
  if (!v.closed.length) L.push('Aucune vente pour l\'instant.', '');
  else {
    L.push('| Action | Achat | Vente | Prix d\'achat → de vente | Plus-value | En € | Raison |', '|---|---|---|---|---|---|---|');
    for (const c of [...v.closed].sort((a, b) => (a.sellDate < b.sellDate ? 1 : -1))) {
      L.push(`| **${c.symbol}** ${esc(c.name)} | ${c.buyDate} | ${c.sellDate} | ${money(c.buyPrice, c.currency)} → ${money(c.sellPrice, c.currency)} | ${pct(c.perf)} | ${signedEur(c.gainEur)} | ${esc(c.reason)} |`);
    }
    L.push('');
  }

  L.push('## Journal des opérations', '');
  L.push('| Jour (séance) | Opération | Action | Qté | Prix | Montant | Détail |', '|---|---|---|---|---|---|---|');
  for (const t of v.journal) {
    L.push(`| ${t.date} (${t.quoteDate}) | ${t.side === 'buy' ? 'Achat' : 'Vente'} | **${t.symbol}** ${esc(t.name)} | ${t.qty} | ${money(t.price, t.currency)} | ${eur(t.amountEur)} | ${esc(t.note)}${t.gainEur !== undefined ? ` · ${signedEur(t.gainEur)}` : ''} |`);
  }
  L.push('');

  L.push(`## Meilleures convictions du ${run.date}`, '');
  for (const z of ZONES) {
    L.push(`### ${SIM_ZONES[z].label}`, '');
    if (!v.top[z].length) { L.push('Aucune valeur ne remplit les conditions.', ''); continue; }
    L.push('| # | Action | Cours | Note /100 | Verdict | Confiance | Points forts | Points faibles |', '|---|---|---|---|---|---|---|---|');
    v.top[z].forEach((a, i) => {
      L.push(`| ${i + 1} | **${a.symbol}** ${esc(a.name)} | ${money(a.price, a.currency)} | ${note(a.score)} | ${a.verdict} | ${a.confidence} | ${esc(a.pros.join(' ; ')) || '—'} | ${esc(a.cons.join(' ; ')) || '—'} |`);
    });
    L.push('');
  }

  L.push('## Nouvelles règles de vente : lignes vendues et alertes', '');
  for (const r of vb.rules) L.push(`- ${r}`);
  L.push('');
  if (!vb.closed.length) L.push('Aucune vente pour l\'instant.', '');
  else {
    L.push('| Action | Achat | Vente | Prix d\'achat → de vente | Plus-value | En € | Raison |', '|---|---|---|---|---|---|---|');
    for (const c of [...vb.closed].sort((a, b) => (a.sellDate < b.sellDate ? 1 : -1))) {
      L.push(`| **${c.symbol}** ${esc(c.name)} | ${c.buyDate} | ${c.sellDate} | ${money(c.buyPrice, c.currency)} → ${money(c.sellPrice, c.currency)} | ${pct(c.perf)} | ${signedEur(c.gainEur)} | ${esc(c.reason)} |`);
    }
    L.push('');
  }
  const alerts = vb.positions.filter(p => p.watch);
  if (alerts.length) {
    L.push('Alertes du jour :', '');
    for (const p of alerts) L.push(`- **${p.symbol}** : ${esc(p.watch!)}`);
    L.push('');
  }

  L.push('## Historique des passages', '');
  L.push('| Jour | Analysées | Ventes | Achats | Investi | Valeur | Réalisé |', '|---|---|---|---|---|---|---|');
  for (const r of state.runs) {
    L.push(`| ${r.date} | ${r.analysed} | ${r.sold.join(', ') || '—'} | ${r.bought.join(', ') || '—'} | ${eur(r.investedEur)} | ${eur(r.valueEur)} | ${signedEur(r.realizedEur)} |`);
  }
  L.push('', '_Données de marché : Yahoo Finance (cours, fondamentaux), Google Actualités et flux RSS (actualité), CapitolStockWatch.com (Congrès, CC BY 4.0)._', '');
  return L.join('\n');
}

// ---- Rapport d'apprentissage ---------------------------------------------------------------------------

const ic = (x: Stat) => (x.mean === null ? '—' : `${x.mean >= 0 ? '+' : '−'}${Math.abs(x.mean).toFixed(3)}`);
const tv = (x: Stat) => (x.t === null ? '—' : x.t.toFixed(1).replace('.', ','));
const hit = (x: Stat) => (x.hit === null ? '—' : `${Math.round(x.hit * 100)} %`);

function learnReport(l: Learn, state: SimState): string {
  const L: string[] = [];
  L.push('# Apprentissage de la simulation : ce qui prédit vraiment la performance', '');
  L.push(`Photos d'analyse : **${l.photos}** séance(s)${l.first ? ` (du ${l.first} au ${l.last})` : ''}, dans \`simulation/analyses/\` (toutes les actions, `
    + 'notes complètes, piliers, sous-notes, note rapide et ses facteurs, pièges). Mesures recalculées à chaque `npm run simulation` '
    + 'avec les cours connus depuis ; données brutes dans `apprentissage.json`.', '');
  L.push('## Pistes d\'amélioration', '');
  for (const s of suggestions(l)) L.push(`- ${s}`);
  L.push('');
  L.push('## Pouvoir prédictif de chaque indicateur', '');
  L.push('Corrélation de rang (Spearman) entre l\'indicateur et la performance des séances suivantes, calculée par zone et par séance, '
    + 'puis moyennée. Au-delà de +0,03 c\'est déjà utile en bourse ; |t| ≥ 2 : peu probablement dû au hasard ; « > 0 » : part des séances où elle est positive.', '');
  L.push(`| Indicateur | ${LEARN_HORIZONS.map(h => `${h} séance${h > 1 ? 's' : ''} (corr. · t · > 0)`).join(' | ')} |`);
  L.push(`|---|${LEARN_HORIZONS.map(() => '---').join('|')}|`);
  const main = l.horizons.find(h => h.h === MAIN_HORIZON) ?? l.horizons[0];
  const order = [...main.ic].sort((a, b) => (b.ic.mean ?? -9) - (a.ic.mean ?? -9)).map(x => x.id);
  for (const id of order) {
    const cells = l.horizons.map(h => { const x = h.ic.find(y => y.id === id)!.ic; return x.n ? `${ic(x)} · ${tv(x)} · ${hit(x)}` : '—'; });
    L.push(`| ${main.ic.find(x => x.id === id)!.label} | ${cells.join(' | ')} |`);
  }
  L.push('', `Séances évaluables : ${l.horizons.map(h => `${h.sessions} à ${h.h} séance${h.h > 1 ? 's' : ''}`).join(' · ')}.`, '');

  L.push('## Note complète par quintile', '');
  L.push('Surperformance moyenne par rapport à la moyenne de la zone, du quintile le moins bien noté (Q1) au mieux noté (Q5). Une notation utile monte de Q1 à Q5.', '');
  L.push('| Horizon | Q1 | Q2 | Q3 | Q4 | Q5 | Q5 − Q1 |', '|---|---|---|---|---|---|---|');
  for (const h of l.horizons) {
    const q = h.quintiles;
    const spread = q[4].mean !== null && q[0].mean !== null ? q[4].mean - q[0].mean : null;
    L.push(`| ${h.h} séance${h.h > 1 ? 's' : ''} | ${q.map(x => pct(x.mean)).join(' | ')} | ${pct(spread)} |`);
  }
  L.push('');

  L.push('## Groupes d\'actions', '');
  L.push('Surperformance moyenne par rapport à la zone (même séance, même horizon) ; « > 0 » : part des cas où le groupe bat sa zone.', '');
  L.push(`| Groupe | ${LEARN_HORIZONS.map(h => `${h} séance${h > 1 ? 's' : ''} (moy. · > 0 · n)`).join(' | ')} |`);
  L.push(`|---|${LEARN_HORIZONS.map(() => '---').join('|')}|`);
  for (const g of main.groups) {
    const cells = l.horizons.map(h => { const x = h.groups.find(y => y.id === g.id)!.excess; return x.n ? `${pct(x.mean)} · ${hit(x)} · ${x.n}` : '—'; });
    L.push(`| ${g.label} | ${cells.join(' | ')} |`);
  }
  L.push('');

  L.push('## Règles de vente', '');
  L.push('Performance de l\'action après le signal : une vente est utile si l\'action baisse ensuite ; garder malgré une chute est utile si elle remonte.', '');
  L.push('| Règles | Horizon | Vendues : perf. après vente (moy. · hausse · n) | Gardées sous alerte (moy. · hausse · n) |', '|---|---|---|---|');
  for (const s of l.signals) {
    L.push(`| ${SIM_VARIANTS[s.variant].label} | ${s.h} séance${s.h > 1 ? 's' : ''} | ${s.sold.n ? `${pct(s.sold.mean)} · ${hit(s.sold)} · ${s.sold.n}` : '—'} | ${s.kept.n ? `${pct(s.kept.mean)} · ${hit(s.kept)} · ${s.kept.n}` : '—'} |`);
  }
  L.push('');

  const closedLots = [
    ...state.lots.filter(x => x.exit).map(x => ({ x, v: 'a' as SimVariant })),
    ...(state.b?.lots ?? []).filter(x => x.exit).map(x => ({ x, v: 'b' as SimVariant })),
  ];
  if (closedLots.length) {
    L.push('## Lignes vendues : piliers à l\'achat → à la vente', '');
    L.push('| Règles | Action | Achat → vente | Perf. | Raison | Piliers qui ont le plus baissé |', '|---|---|---|---|---|---|');
    for (const { x, v } of closedLots) {
      const e = x.exit!;
      const drops = Object.keys(x.pillars ?? {}).map(k => ({ k, d: ((e.pillars as Record<string, number | null> | undefined)?.[k] ?? 0) - ((x.pillars as Record<string, number | null>)[k] ?? 0) }))
        .sort((a, b) => a.d - b.d).slice(0, 3).filter(y => y.d < 0).map(y => `${y.k} ${y.d.toFixed(2).replace('.', ',')}`);
      L.push(`| ${SIM_VARIANTS[v].label} | **${x.symbol}** | ${x.date} → ${e.date} | ${pct(e.price / x.price - 1)} | ${esc(e.reason)} | ${drops.join(' · ') || '—'} |`);
    }
    L.push('');
  }
  L.push('_Corrélations sur les cours de clôture (Yahoo Finance), sans frais. Les performances passées ne préjugent pas des performances futures._', '');
  return L.join('\n');
}

main().then(
  () => process.exit(0),
  err => {
    console.error(err);
    process.exit(1);
  },
);
