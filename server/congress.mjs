// Opérations boursières déclarées par les élus du Congrès américain (STOCK Act : déclaration sous 45 jours).
// Source : données ouvertes de CapitolStockWatch.com (licence CC BY 4.0, citer la source), Chambre et Sénat,
// tirées des déclarations officielles, mises à jour toutes les deux heures. Un seul fichier CSV pour tout le Congrès.
import { fetchText } from './market.mjs';

const SOURCE = 'https://www.capitolstockwatch.com/data/open-data/congress_trades_latest.csv';
/** Relu au plus toutes les 3 heures ; en cas d'échec, la dernière version reste servie. */
const TTL = 3 * 3600_000;

let last = null;
let job = null;

/** Lecteur CSV (guillemets doublés, virgules et retours à la ligne entre guillemets). */
export function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.length > 1);
}

const SIDES = [[/^purchase/i, 'buy'], [/^sale/i, 'sell'], [/^exchange/i, 'exchange']];

/** Symbole au format Yahoo (BRK.B → BRK-B) ; obligations, bons du Trésor et codes CUSIP écartés. */
function yahooTicker(t) {
  const s = t.trim().toUpperCase().replace('.', '-');
  return /^[A-Z]{1,5}(-[A-Z])?$/.test(s) ? s : null;
}

const num = v => (v === '' || v == null || !Number.isFinite(+v) ? null : +v);
const day = v => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

/** Lignes normalisées ; les opérations datées après leur déclaration ou dans le futur (erreurs de saisie) sont écartées. */
export function normalize(rows, today = new Date().toISOString().slice(0, 10)) {
  const [head, ...body] = rows;
  const col = Object.fromEntries(head.map((h, i) => [h.trim(), i]));
  const get = (r, k) => (r[col[k]] ?? '').trim();
  const out = [];
  for (const r of body) {
    const tx = day(get(r, 'transaction_date')), filed = day(get(r, 'filing_date'));
    if (!tx || !filed || tx > filed || tx > today) continue;
    const type = get(r, 'transaction_type');
    const party = get(r, 'party');
    out.push({
      member: get(r, 'filer_name'),
      chamber: get(r, 'chamber') === 'senate' ? 'senate' : 'house',
      party: ['D', 'R', 'I'].includes(party) ? party : '?',
      state: get(r, 'state'),
      tx,
      filed,
      delay: num(get(r, 'disclosure_delay_days')),
      late: get(r, 'is_late_filing') === 'Yes',
      ticker: yahooTicker(get(r, 'ticker')),
      asset: get(r, 'asset_name'),
      security: get(r, 'security_type') || 'stock',
      side: SIDES.find(([re]) => re.test(type))?.[1] ?? 'other',
      partial: /partial/i.test(type),
      min: num(get(r, 'amount_min_usd')),
      max: num(get(r, 'amount_max_usd')),
      url: /^https:\/\//.test(get(r, 'filing_url')) ? get(r, 'filing_url') : null,
    });
  }
  return out.sort((a, b) => (a.filed < b.filed ? 1 : a.filed > b.filed ? -1 : a.tx < b.tx ? 1 : -1));
}

/** Toutes les opérations (les plus récemment déclarées d'abord). */
export function getCongress() {
  if (last && Date.now() - last.at < TTL) return Promise.resolve(last.value);
  job ??= (async () => {
    try {
      const trades = normalize(parseCsv(await fetchText(SOURCE)));
      if (!trades.length) throw new Error('fichier vide');
      const value = { updatedAt: new Date().toISOString(), source: 'CapitolStockWatch.com', license: 'CC BY 4.0', trades };
      last = { at: Date.now(), value };
      return value;
    } catch (err) {
      if (last) return { ...last.value, stale: true };
      throw Object.assign(new Error(`Données du Congrès indisponibles : ${err.message}`), { status: 502 });
    } finally {
      job = null;
    }
  })();
  return job;
}

// ---- Meilleurs traders : plus-values latentes des achats -----------------------------------------

/** Calcul refait au plus toutes les 6 heures (un historique de cours par action achetée). */
const LEADERS_TTL = 6 * 3600_000;
const LEADERS_DAYS = 365;
const CONCURRENCY = 4;

let leaders = null;
let leadersJob = null;
let progress = { done: 0, total: 0 };

const dayOf = t => new Date(t * 1000).toISOString().slice(0, 10);

/** Clôture du jour de l'opération (ou de la séance suivante) et dernière clôture. */
function pricesFor(candles, tx) {
  const i = candles.findIndex(c => dayOf(c.t) >= tx);
  if (i < 0 || i === candles.length - 1) return null;
  const at = candles[i].c, now = candles[candles.length - 1].c;
  return at > 0 && now > 0 ? { at, now } : null;
}

async function computeLeaders(getChart) {
  const { trades } = await getCongress();
  const since = Date.now() - LEADERS_DAYS * 86400000;
  const buys = trades.filter(t => t.side === 'buy' && t.ticker && t.security === 'stock' && Date.parse(t.tx) >= since);
  const tickers = [...new Set(buys.map(t => t.ticker))];
  progress = { done: 0, total: tickers.length + 1 };
  const charts = new Map();
  const queue = ['^GSPC', ...tickers];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      try { charts.set(s, (await getChart(s, '1d', '2y')).candles); } catch { /* action retirée de la cote, symbole inconnu… */ }
      progress.done++;
    }
  }));
  const spx = charts.get('^GSPC') ?? [];
  const byMember = new Map();
  let priced = 0;
  for (const t of buys) {
    const p = pricesFor(charts.get(t.ticker) ?? [], t.tx);
    if (!p) continue;
    priced++;
    const ret = p.now / p.at - 1;
    const b = pricesFor(spx, t.tx);
    const bench = b ? b.now / b.at - 1 : null;
    const mid = t.min != null && t.max != null ? (t.min + t.max) / 2 : t.min ?? 8000;
    let m = byMember.get(t.member);
    if (!m) byMember.set(t.member, (m = { member: t.member, party: t.party, state: t.state, chamber: t.chamber, trades: [] }));
    m.trades.push({ ticker: t.ticker, asset: t.asset, tx: t.tx, filed: t.filed, min: t.min, max: t.max, mid, priceAt: p.at, priceNow: p.now, ret, bench, url: t.url });
  }
  const members = [...byMember.values()].map(m => {
    const invested = m.trades.reduce((s, x) => s + x.mid, 0);
    const gain = m.trades.reduce((s, x) => s + x.mid * x.ret, 0);
    const withBench = m.trades.filter(x => x.bench != null);
    const benchGain = withBench.reduce((s, x) => s + x.mid * x.bench, 0);
    const benchInvested = withBench.reduce((s, x) => s + x.mid, 0);
    return {
      ...m,
      buys: m.trades.length,
      invested,
      gain,
      /** Performance moyenne pondérée par les montants. */
      perf: invested ? gain / invested : 0,
      /** Même argent placé sur le S&P 500 aux mêmes dates. */
      benchPerf: benchInvested ? benchGain / benchInvested : null,
      winRate: m.trades.filter(x => x.ret > 0).length / m.trades.length,
      trades: m.trades.sort((a, b) => b.ret - a.ret),
    };
  });
  return { computedAt: new Date().toISOString(), days: LEADERS_DAYS, buys: buys.length, priced, members };
}

/**
 * Plus-values latentes des achats d'actions des élus (12 derniers mois), achat supposé conservé jusqu'à aujourd'hui.
 * Calcul en arrière-plan : tant qu'il n'est pas prêt, renvoie l'avancement.
 */
export function getLeaders(getChart) {
  const fresh = leaders && Date.now() - Date.parse(leaders.computedAt) < LEADERS_TTL;
  if (!fresh && !leadersJob) {
    leadersJob = computeLeaders(getChart)
      .then(v => { leaders = v; })
      .catch(err => console.error('[congress leaders]', err.message))
      .finally(() => { leadersJob = null; });
  }
  // Ancienne version servie pendant le recalcul.
  if (leaders) return { ...leaders, refreshing: !!leadersJob };
  return { pending: true, ...progress };
}
