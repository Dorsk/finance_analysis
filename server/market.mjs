// Données de marché : points d'accès publics de Yahoo Finance (non officiels, susceptibles de changer)
// et flux RSS Google Actualités. Les réponses sont mises en cache quelques secondes pour ménager les sources.

export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';
const YAHOO = 'https://query1.finance.yahoo.com';
const cache = new Map();

export async function cached(key, ttlMs, load) {
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.value;
  const value = await load();
  cache.set(key, { value, until: Date.now() + ttlMs });
  if (cache.size > 2000) cache.delete(cache.keys().next().value);
  return value;
}

export async function fetchText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: '*/*' }, signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw Object.assign(new Error(`Source ${new URL(url).host} : HTTP ${res.status}`), { status: 502 });
  return res.text();
}

const fetchJson = async url => JSON.parse(await fetchText(url));

// ---- Cours -------------------------------------------------------------------------------------

const INTERVALS = new Set(['1m', '2m', '5m', '15m', '30m', '60m', '90m', '1h', '1d', '1wk', '1mo']);
const RANGES = new Set(['1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', '10y', 'ytd', 'max']);

/** Bougies OHLCV + métadonnées. Le TTL suit la granularité : 15 s en intraday, 10 min en journalier. */
export async function getChart(symbol, interval, range, prepost = false) {
  if (!INTERVALS.has(interval) || !RANGES.has(range)) throw Object.assign(new Error('Intervalle ou période invalide'), { status: 400 });
  const intraday = /m$|h$/.test(interval);
  return cached(`chart:${symbol}:${interval}:${range}:${prepost}`, intraday ? 15_000 : 600_000, async () => {
    const url = `${YAHOO}/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${interval}&range=${range}&includePrePost=${prepost}&events=div%2Csplit`;
    const json = await fetchJson(url);
    const result = json?.chart?.result?.[0];
    if (!result) throw Object.assign(new Error(json?.chart?.error?.description ?? `Symbole inconnu : ${symbol}`), { status: 404 });
    const q = result.indicators?.quote?.[0] ?? {};
    const ts = result.timestamp ?? [];
    const candles = [];
    for (let i = 0; i < ts.length; i++) {
      const [o, h, l, c] = [q.open?.[i], q.high?.[i], q.low?.[i], q.close?.[i]];
      if (o == null || h == null || l == null || c == null) continue;
      candles.push({ t: ts[i], o, h, l, c, v: q.volume?.[i] ?? 0 });
    }
    const dividends = Object.values(result.events?.dividends ?? {}).map(d => ({ t: d.date, amount: d.amount }));
    const splits = Object.values(result.events?.splits ?? {}).map(s => ({ t: s.date, ratio: `${s.numerator}:${s.denominator}` }));
    return { meta: toQuote(symbol, result.meta), candles, dividends, splits };
  });
}

function toQuote(symbol, m) {
  return {
    symbol: m.symbol ?? symbol,
    name: m.longName ?? m.shortName ?? symbol,
    currency: m.currency ?? 'EUR',
    exchange: m.fullExchangeName ?? m.exchangeName ?? '',
    type: m.instrumentType ?? '',
    price: m.regularMarketPrice ?? null,
    previousClose: m.previousClose ?? m.chartPreviousClose ?? null,
    dayHigh: m.regularMarketDayHigh ?? null,
    dayLow: m.regularMarketDayLow ?? null,
    volume: m.regularMarketVolume ?? null,
    time: m.regularMarketTime ?? null,
    timezone: m.exchangeTimezoneName ?? '',
    tradingPeriod: m.currentTradingPeriod?.regular ?? null,
    yearHigh: m.fiftyTwoWeekHigh ?? null,
    yearLow: m.fiftyTwoWeekLow ?? null,
  };
}

/** Cours de plusieurs symboles en une requête (point d'accès « spark », 20 symboles au plus). */
async function sparkBatch(symbols) {
  const url = `${YAHOO}/v7/finance/spark?symbols=${symbols.map(encodeURIComponent).join(',')}&range=1d&interval=1d`;
  const json = await fetchJson(url);
  const out = new Map();
  for (const r of json?.spark?.result ?? []) {
    const meta = r.response?.[0]?.meta;
    if (meta?.regularMarketPrice != null) out.set(r.symbol, toQuote(r.symbol, { ...meta, previousClose: meta.chartPreviousClose }));
  }
  return out;
}

/**
 * Dernier cours de chaque symbole : par lots de 20, puis un appel individuel pour les symboles
 * absents du lot. Une erreur sur un symbole n'empêche pas les autres.
 */
export async function getQuotes(symbols) {
  const result = new Map();
  const todo = [];
  for (const s of symbols) {
    const hit = cache.get(`quote:${s}`);
    if (hit && hit.until > Date.now()) result.set(s, hit.value);
    else todo.push(s);
  }
  const batches = [];
  for (let i = 0; i < todo.length; i += 20) batches.push(todo.slice(i, i + 20));
  await Promise.all(
    batches.map(async batch => {
      let found = new Map();
      try { found = await sparkBatch(batch); } catch { /* repli individuel ci-dessous */ }
      await Promise.all(
        batch.map(async symbol => {
          try {
            const q = found.get(symbol) ?? (await getChart(symbol, '5m', '1d')).meta;
            cache.set(`quote:${symbol}`, { value: q, until: Date.now() + 10_000 });
            result.set(symbol, q);
          } catch (err) {
            result.set(symbol, { symbol, error: err.message });
          }
        }),
      );
    }),
  );
  return { quotes: symbols.map(s => result.get(s)), at: Date.now() };
}

// ---- Recherche ---------------------------------------------------------------------------------

export async function searchSymbols(q) {
  return cached(`search:${q.toLowerCase()}`, 3_600_000, async () => {
    const json = await fetchJson(`${YAHOO}/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=10&newsCount=0&lang=fr-FR&region=FR`);
    return (json.quotes ?? [])
      .filter(r => r.symbol && ['EQUITY', 'ETF', 'INDEX', 'CURRENCY', 'MUTUALFUND'].includes(r.quoteType))
      .map(r => ({ symbol: r.symbol, name: r.longname ?? r.shortname ?? r.symbol, exchange: r.exchDisp ?? r.exchange ?? '', type: r.quoteType }));
  });
}

// ---- Actualité ---------------------------------------------------------------------------------

const decode = s =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, '').trim();

function parseRss(xml, symbol, source) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 15).map(([, item]) => {
    const tag = name => decode(item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? '');
    const title = tag('title');
    const publisher = tag('source') || source;
    return {
      id: tag('link'),
      title: title.replace(new RegExp(` - ${publisher.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), ''),
      link: tag('link'),
      publisher,
      time: Math.floor(new Date(tag('pubDate')).getTime() / 1000) || null,
      symbols: symbol ? [symbol] : [],
    };
  });
}

async function yahooNews(symbol) {
  const json = await fetchJson(`${YAHOO}/v1/finance/search?q=${encodeURIComponent(symbol)}&quotesCount=0&newsCount=12`);
  // La recherche Yahoo renvoie aussi des articles sans rapport : on garde ceux qui citent la valeur.
  return (json.news ?? []).filter(n => n.relatedTickers?.includes(symbol)).map(n => ({
    id: n.uuid ?? n.link,
    title: n.title,
    link: n.link,
    publisher: n.publisher ?? 'Yahoo Finance',
    time: n.providerPublishTime ?? null,
    symbols: [...new Set([symbol, ...(n.relatedTickers ?? [])])],
  }));
}

async function googleNews(query, symbol) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=fr&gl=FR&ceid=FR:fr`;
  return parseRss(await fetchText(url), symbol, 'Google Actualités');
}

/**
 * Actualité par valeur : Yahoo (anglophone, surtout US) + Google Actualités en français
 * (recherche sur le nom de la société). Sans symbole : actualité générale des marchés.
 */
export async function getNews(symbols, names) {
  const jobs = symbols.length
    ? symbols.flatMap((symbol, i) => [
        cached(`news:y:${symbol}`, 300_000, () => yahooNews(symbol)),
        names[i] ? cached(`news:g:${names[i]}`, 300_000, () => googleNews(`"${names[i]}" bourse when:7d`, symbol)) : Promise.resolve([]),
      ])
    : [cached('news:market', 300_000, () => googleNews('bourse CAC 40 OR Wall Street when:2d', null))];
  const settled = await Promise.allSettled(jobs);
  const errors = settled.filter(s => s.status === 'rejected').map(s => s.reason.message);
  const seen = new Set();
  const items = settled
    .flatMap(s => (s.status === 'fulfilled' ? s.value : []))
    .filter(n => n.title && !seen.has(n.title.toLowerCase()) && seen.add(n.title.toLowerCase()))
    .sort((a, b) => (b.time ?? 0) - (a.time ?? 0))
    .slice(0, 60);
  return { items, errors };
}

// ---- Fondamentaux (quoteSummary) -----------------------------------------------------------------
// Point d'accès protégé par un « crumb » lié à un cookie de session : obtenus une fois puis renouvelés si refusés.

let session = null;

export async function yahooSession(force = false) {
  if (session && !force && session.until > Date.now()) return session;
  const r = await fetch('https://fc.yahoo.com', { headers: { 'User-Agent': UA }, redirect: 'manual', signal: AbortSignal.timeout(12000) });
  const cookie = (r.headers.getSetCookie?.() ?? []).map(c => c.split(';')[0]).join('; ');
  const crumb = await (await fetch('https://query2.finance.yahoo.com/v1/test/getcrumb', { headers: { 'User-Agent': UA, Cookie: cookie }, signal: AbortSignal.timeout(12000) })).text();
  if (!crumb || crumb.includes('<')) throw Object.assign(new Error('Yahoo : session refusée'), { status: 502 });
  session = { cookie, crumb, until: Date.now() + 6 * 3600_000 };
  return session;
}

/** Valeur brute Yahoo ({ raw, fmt } ou nombre) ; null si absente. */
const raw = v => (v && typeof v === 'object' ? (typeof v.raw === 'number' ? v.raw : null) : typeof v === 'number' ? v : null);

const MODULES = 'financialData,defaultKeyStatistics,summaryDetail,recommendationTrend,fundProfile,assetProfile,price';

export async function getFundamentals(symbol) {
  return cached(`fund:${symbol}`, 6 * 3600_000, async () => {
    let json;
    for (const force of [false, true]) {
      const s = await yahooSession(force);
      const res = await fetch(`https://query2.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(symbol)}?modules=${MODULES}&crumb=${encodeURIComponent(s.crumb)}`, {
        headers: { 'User-Agent': UA, Cookie: s.cookie }, signal: AbortSignal.timeout(12000),
      });
      if (res.status === 401 || res.status === 403) continue;
      if (res.status === 404) throw Object.assign(new Error(`Pas de données fondamentales pour ${symbol}`), { status: 404 });
      if (!res.ok) throw Object.assign(new Error(`Fondamentaux : HTTP ${res.status}`), { status: 502 });
      json = await res.json();
      break;
    }
    const x = json?.quoteSummary?.result?.[0];
    if (!x) throw Object.assign(new Error(`Pas de données fondamentales pour ${symbol}`), { status: 404 });
    const fd = x.financialData ?? {}, ks = x.defaultKeyStatistics ?? {}, sd = x.summaryDetail ?? {}, fp = x.fundProfile ?? {};
    const trend = x.recommendationTrend?.trend?.find(t => t.period === '0m') ?? null;
    return {
      symbol,
      type: x.price?.quoteType ?? '',
      sector: x.assetProfile?.sector ?? null,
      industry: x.assetProfile?.industry ?? null,
      country: x.assetProfile?.country ?? null,
      marketCap: raw(sd.marketCap) ?? raw(x.price?.marketCap),
      trailingPE: raw(sd.trailingPE),
      forwardPE: raw(sd.forwardPE) ?? raw(ks.forwardPE),
      peg: raw(ks.pegRatio),
      priceToBook: raw(ks.priceToBook),
      dividendYield: raw(sd.dividendYield) ?? raw(sd.yield),
      payoutRatio: raw(sd.payoutRatio),
      beta: raw(sd.beta) ?? raw(ks.beta),
      revenueGrowth: raw(fd.revenueGrowth),
      earningsGrowth: raw(fd.earningsGrowth),
      profitMargin: raw(fd.profitMargins) ?? raw(ks.profitMargins),
      operatingMargin: raw(fd.operatingMargins),
      roe: raw(fd.returnOnEquity),
      debtToEquity: raw(fd.debtToEquity),
      currentRatio: raw(fd.currentRatio),
      freeCashflow: raw(fd.freeCashflow),
      analysts: raw(fd.numberOfAnalystOpinions),
      recommendationMean: raw(fd.recommendationMean),
      recommendationKey: fd.recommendationKey ?? null,
      targetMean: raw(fd.targetMeanPrice),
      targetLow: raw(fd.targetLowPrice),
      targetHigh: raw(fd.targetHighPrice),
      recommendations: trend ? { strongBuy: trend.strongBuy, buy: trend.buy, hold: trend.hold, sell: trend.sell, strongSell: trend.strongSell } : null,
      // Fonds / ETF
      expenseRatio: raw(fp.feesExpensesInvestment?.annualReportExpenseRatio) ?? raw(ks.annualReportExpenseRatio),
      totalAssets: raw(sd.totalAssets) ?? raw(ks.totalAssets),
      fundFamily: fp.family ?? null,
      category: fp.categoryName ?? ks.category ?? null,
      ytdReturn: raw(ks.ytdReturn),
      threeYearReturn: raw(ks.threeYearAverageReturn),
      fiveYearReturn: raw(ks.fiveYearAverageReturn),
    };
  });
}
