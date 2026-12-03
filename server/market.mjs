// Données de marché : points d'accès publics de Yahoo Finance (non officiels, susceptibles de changer)
// et flux RSS Google Actualités. Les réponses sont mises en cache quelques secondes pour ménager les sources.

export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';
const YAHOO = 'https://query1.finance.yahoo.com';
const cache = new Map();
/** Entrées gardées en mémoire (plus en mode public : tous les visiteurs partagent ce cache). */
const CACHE_MAX = Number(process.env.FA_CACHE_MAX ?? (process.env.FA_PUBLIC === '1' ? 6000 : 2000));

export async function cached(key, ttlMs, load) {
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.value;
  const value = await load();
  cache.set(key, { value, until: Date.now() + ttlMs });
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  return value;
}

/** Vide le cache mémoire (cours, historiques, fondamentaux, actualité) : les prochaines demandes repartent des sources. */
export function clearCache() {
  const n = cache.size;
  cache.clear();
  return n;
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
    // « max » en semaines / mois : Yahoo ne renvoie alors qu'un point par trimestre ; des dates explicites
    // donnent l'historique complet à la granularité demandée.
    const span = range === 'max' && (interval === '1mo' || interval === '1wk')
      ? `period1=-2208988800&period2=${Math.floor(Date.now() / 1000)}`
      : `range=${range}`;
    const url = `${YAHOO}/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${interval}&${span}&includePrePost=${prepost}&events=div%2Csplit`;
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
    // Entités numériques (« &#xE9; », « &#8217; »), parfois doublement encodées par les flux (« &amp;#xE9; »).
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, '').trim();

function parseRss(xml, symbol, source, limit = 15) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, limit).map(([, item]) => {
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

async function yahooNews(symbol, count = 12) {
  const json = await fetchJson(`${YAHOO}/v1/finance/search?q=${encodeURIComponent(symbol)}&quotesCount=0&newsCount=${count}`);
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

async function googleNews(query, symbol, lang = 'fr', limit = 15) {
  const loc = lang === 'en' ? 'hl=en-US&gl=US&ceid=US:en' : 'hl=fr&gl=FR&ceid=FR:fr';
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&${loc}`;
  return parseRss(await fetchText(url), symbol, 'Google Actualités', limit).map(n => ({ ...n, lang }));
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

const MODULES = 'financialData,defaultKeyStatistics,summaryDetail,recommendationTrend,fundProfile,assetProfile,price,' +
  'earningsTrend,upgradeDowngradeHistory,netSharePurchaseActivity,calendarEvents,earningsHistory';

/** Note moyenne d'une ligne de recommandations (1 = achat fort … 5 = vente forte). */
function recoMean(t) {
  if (!t) return null;
  const n = t.strongBuy + t.buy + t.hold + t.sell + t.strongSell;
  return n ? (t.strongBuy + 2 * t.buy + 3 * t.hold + 4 * t.sell + 5 * t.strongSell) / n : null;
}

/** Dynamique des estimations, des recommandations et des initiés. */
function momentumData(x) {
  const now = Date.now() / 1000;
  // Révisions du BPA (exercice en cours et suivant) : analystes ayant relevé / abaissé sur 30 jours,
  // et évolution de l'estimation moyenne sur 90 jours.
  const years = (x.earningsTrend?.trend ?? []).filter(t => t.period === '0y' || t.period === '+1y');
  let up30 = 0, down30 = 0;
  const drift = {};
  for (const t of years) {
    up30 += raw(t.epsRevisions?.upLast30days) ?? 0;
    down30 += raw(t.epsRevisions?.downLast30days) ?? 0;
    const cur = raw(t.epsTrend?.current), ago = raw(t.epsTrend?.['90daysAgo']);
    drift[t.period] = cur !== null && ago ? cur / ago - 1 : null;
  }
  // Relèvements / abaissements de recommandation et d'objectif sur 90 jours.
  const all = x.upgradeDowngradeHistory?.history ?? [];
  const hist = all.filter(h => h.epochGradeDate > now - 90 * 86400);
  const trend = x.recommendationTrend?.trend ?? [];
  const ins = x.netSharePurchaseActivity ?? {};
  const buys = raw(ins.buyInfoCount) ?? 0, sells = raw(ins.sellInfoCount) ?? 0;
  const dates = (x.calendarEvents?.earnings?.earningsDate ?? []).map(raw).filter(d => d && d > now - 86400);
  return {
    epsRevisions: years.some(t => raw(t.epsTrend?.current) !== null)
      ? { up30, down30, drift0y: drift['0y'] ?? null, drift1y: drift['+1y'] ?? null }
      : null,
    gradeChanges: all.length
      ? {
          up: hist.filter(h => h.action === 'up').length,
          down: hist.filter(h => h.action === 'down').length,
          ptRaised: hist.filter(h => h.priceTargetAction === 'Raises').length,
          ptLowered: hist.filter(h => h.priceTargetAction === 'Lowers').length,
        }
      : null,
    recoTrend: trend.length > 1 ? { now: recoMean(trend[0]), before: recoMean(trend.at(-1)), months: trend.length - 1 } : null,
    insiders: buys + sells > 0 ? { buys, sells } : null,
    nextEarnings: dates.length ? Math.min(...dates) : null,
    surprises: (x.earningsHistory?.history ?? []).map(e => raw(e.surprisePercent)).filter(v => v !== null),
  };
}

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
      name: x.price?.longName ?? x.price?.shortName ?? null,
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
      shortFloat: raw(ks.shortPercentOfFloat),
      shortRatio: raw(ks.shortRatio),
      ...momentumData(x),
    };
  });
}

// ---- Actualité pour l'analyse de sentiment ---------------------------------------------------------
// Titres bruts (notés côté application). Uniquement des flux publics prévus pour être repris (RSS des éditeurs)
// et Google Actualités (qui indexe Reuters, AFP, GlobeNewswire…). Chaque titre porte sa source et son type :
//  - 'press' : article de presse ;
//  - 'pr'    : communiqué rédigé par la société elle-même (poids réduit côté notation : il est presque toujours positif).

/** Nom de société sans forme juridique, pour des recherches plus larges. */
const LEGAL = /[,.]?\s+(inc|corp|corporation|company|co|ltd|limited|plc|s\.?a|s\.?e|n\.?v|a\.?g|se|sa|ag|nv|group|holdings?|incorporated)\.?$/i;
const cleanName = n => {
  let s = n.trim();
  for (let i = 0; i < 3 && LEGAL.test(s); i++) s = s.replace(LEGAL, '').trim();
  return s || n;
};

/** Diffuseurs de communiqués de presse (contenu écrit par l'émetteur). */
const PR_WIRES = /globe ?newswire|business ?wire|pr ?newswire|accesswire|newsfile|eqs|cision|actusnews|notified/i;
const kindOf = n => (PR_WIRES.test(`${n.publisher ?? ''} ${n.link ?? ''}`) ? 'pr' : 'press');

/** Flux RSS publics d'éditeurs. */
const FEEDS = {
  yahooTicker: s => `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${encodeURIComponent(s)}&region=US&lang=en-US`,
  seekingAlpha: s => `https://seekingalpha.com/api/sa/combined/${encodeURIComponent(s)}.xml`,
  businessWire: 'https://feed.businesswire.com/rss/home/?rss=G1QFDERJXkJeGVtRWA==',
  invezzEn: 'https://invezz.com/feed/',
  invezzFr: 'https://invezz.com/fr/feed/',
  cnbc: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664',
  marketWatch: 'https://feeds.content.dowjones.io/public/rss/mw_topstories',
  investingFr: 'https://fr.investing.com/rss/news.rss',
  abcBourse: 'https://www.abcbourse.com/rss/displaynewsrss',
  france24Eco: 'https://www.france24.com/fr/%C3%A9co-tech/rss',
};

/** Lit un flux RSS (mis en cache) ; un flux indisponible renvoie une liste vide. */
async function feed(url, source, lang, ttl = 900_000, limit = 100) {
  return cached(`feed:${url}`, ttl, async () =>
    parseRss(await fetchText(url), null, source, limit).map(n => ({ ...n, lang, source })),
  ).catch(() => []);
}

const tagged = (list, source) => list.map(n => ({ ...n, source: n.source ?? source, kind: kindOf(n) }));

/** Le titre cite-t-il la société (mot entier) ? */
function mentions(title, short, symbol) {
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const words = [short, short.split(/\s+/)[0]].filter(w => w && w.length >= 3);
  const base = symbol.split('.')[0];
  const re = new RegExp(`\\b(${[...new Set(words)].map(esc).join('|')})\\b${base.length >= 2 ? `|\\b${esc(base)}\\b` : ''}`, 'i');
  return re.test(title);
}

const dedupe = list => {
  const seen = new Set();
  // Même dépêche reprise par plusieurs médias : clé sur le début du titre normalisé.
  const key = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 70);
  return list
    .filter(n => n.title && !seen.has(key(n.title)) && seen.add(key(n.title)))
    .sort((a, b) => (b.time ?? 0) - (a.time ?? 0));
};

async function worldNews() {
  const jobs = [
    // Reuters (pas de flux public : via Google Actualités) et grands médias financiers.
    googleNews('site:reuters.com (markets OR stocks OR economy OR Fed) when:1d', null, 'en', 60).then(l => tagged(l, 'Reuters')),
    googleNews('Federal Reserve OR ECB OR "central bank" rates when:2d', null, 'en', 25).then(l => tagged(l, 'Google Actualités')),
    feed(FEEDS.cnbc, 'CNBC', 'en').then(l => tagged(l, 'CNBC')),
    feed(FEEDS.marketWatch, 'MarketWatch', 'en').then(l => tagged(l, 'MarketWatch')),
    feed(FEEDS.invezzEn, 'Invezz', 'en').then(l => tagged(l, 'Invezz')),
    feed(FEEDS.invezzFr, 'Invezz', 'fr').then(l => tagged(l, 'Invezz')),
    feed(FEEDS.investingFr, 'Investing.com', 'fr').then(l => tagged(l, 'Investing.com')),
    feed(FEEDS.abcBourse, 'ABC Bourse', 'fr').then(l => tagged(l, 'ABC Bourse')),
    feed(FEEDS.france24Eco, 'France 24 (AFP)', 'fr').then(l => tagged(l, 'France 24 (AFP)')),
  ];
  const settled = await Promise.allSettled(jobs);
  // L'actualité mondiale exclut les communiqués de sociétés.
  return dedupe(settled.flatMap(s => (s.status === 'fulfilled' ? s.value : []))).filter(n => n.kind !== 'pr').slice(0, 250);
}

/** Titres récents sur la société (presse et communiqués) et sur le contexte mondial. */
export async function getSentiment(symbol, includeWorld = true) {
  const worldJob = includeWorld ? cached('sent:world', 900_000, worldNews) : Promise.resolve([]);
  let name = null;
  let short = null;
  let stock = [];
  if (symbol) {
    name = (await getFundamentals(symbol).catch(() => null))?.name ?? null;
    // « LVMH Moët Hennessy - Louis Vuitton, Société Européenne » → « LVMH Moët Hennessy ».
    short = name ? cleanName(name.split(/,| - /)[0]) : null;
    const us = !symbol.includes('.') && !symbol.startsWith('^');
    const byName = list => (short ? list.filter(n => mentions(n.title, short, symbol)) : []);
    const ttl = 600_000;
    const jobs = [
      cached(`sent:y:${symbol}`, ttl, async () => tagged((await yahooNews(symbol, 25)).map(n => ({ ...n, lang: 'en' })), 'Yahoo Finance')),
      feed(FEEDS.yahooTicker(symbol), 'Yahoo Finance', 'en', ttl).then(l => tagged(l, 'Yahoo Finance')),
      us ? feed(FEEDS.seekingAlpha(symbol), 'Seeking Alpha', 'en', ttl).then(l => tagged(l, 'Seeking Alpha')) : Promise.resolve([]),
      feed(FEEDS.businessWire, 'Business Wire', 'en').then(l => tagged(byName(l), 'Business Wire')),
      feed(FEEDS.invezzEn, 'Invezz', 'en').then(l => tagged(byName(l), 'Invezz')),
      feed(FEEDS.invezzFr, 'Invezz', 'fr').then(l => tagged(byName(l), 'Invezz')),
    ];
    if (short) {
      const q = `"${short}"`;
      jobs.push(
        cached(`sent:gfr:${short}`, ttl, () => googleNews(`${q} when:7d`, symbol, 'fr', 30)).then(l => tagged(l, 'Google Actualités')),
        cached(`sent:gen:${short}`, ttl, () => googleNews(`${q} stock OR shares when:7d`, symbol, 'en', 30)).then(l => tagged(l, 'Google Actualités')),
        cached(`sent:reu:${short}`, ttl, () => googleNews(`${q} site:reuters.com when:7d`, symbol, 'en', 40)).then(l => tagged(l, 'Reuters')),
        cached(`sent:pr:${short}`, ttl, () => googleNews(`${q} (site:globenewswire.com OR site:businesswire.com) when:14d`, symbol, 'en', 20))
          .then(l => tagged(l, 'Communiqué')),
      );
    }
    const settled = await Promise.allSettled(jobs);
    stock = dedupe(settled.flatMap(s => (s.status === 'fulfilled' ? s.value : []))).slice(0, 200);
  }
  const world = await worldJob.catch(() => []);
  return { symbol, name, short, stock, world };
}
