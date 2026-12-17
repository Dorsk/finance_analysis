// Univers du « Hall of Targets » : composition des indices S&P 500, Nasdaq-100, Dow Jones (Wikipédia)
// et STOXX Europe 600 (positions de l'ETF iShares STOXX Europe 600, qui réplique l'indice),
// puis indicateurs de marché de chaque valeur (cotations Yahoo par lots).
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { UA, cached, fetchText, getFundamentals, searchSymbols, yahooSession } from './market.mjs';

const UNIVERSE_TTL = 7 * 24 * 3600_000;
/** Une source a échoué : nouvel essai au bout d'un jour au lieu d'une semaine. */
const UNIVERSE_RETRY = 24 * 3600_000;

// ---- Secteurs (GICS / ICB) et pays en français ------------------------------------------------

const SECTORS = {
  'information technology': 'Technologies', technology: 'Technologies',
  'health care': 'Santé',
  financials: 'Finance', financial: 'Finance',
  'consumer discretionary': 'Consommation cyclique',
  'consumer staples': 'Consommation de base',
  industrials: 'Industrie',
  energy: 'Énergie',
  materials: 'Matériaux', 'basic materials': 'Matériaux',
  utilities: 'Services aux collectivités',
  'real estate': 'Immobilier',
  'communication services': 'Communication', communication: 'Communication', telecommunications: 'Communication',
  'consumer cyclical': 'Consommation cyclique', healthcare: 'Santé', 'financial services': 'Finance', 'consumer defensive': 'Consommation de base',
};
const sectorFr = s => SECTORS[(s ?? '').trim().toLowerCase()] ?? (s?.trim() || 'Autre');

const COUNTRIES = {
  Netherlands: 'Pays-Bas', Switzerland: 'Suisse', 'United Kingdom': 'Royaume-Uni', Germany: 'Allemagne', France: 'France',
  Spain: 'Espagne', Denmark: 'Danemark', Italy: 'Italie', Belgium: 'Belgique', Sweden: 'Suède', Finland: 'Finlande',
  Austria: 'Autriche', Norway: 'Norvège', Ireland: 'Irlande', Poland: 'Pologne', Portugal: 'Portugal', Greece: 'Grèce',
  Luxembourg: 'Luxembourg', 'Czech Republic': 'Tchéquie', 'United States': 'États-Unis', Jersey: 'Royaume-Uni',
};

/** Place de cotation (libellé iShares) → suffixe Yahoo. */
const EXCHANGE_SUFFIX = [
  [/amsterdam/i, '.AS'], [/paris/i, '.PA'], [/brussels/i, '.BR'], [/lisbon/i, '.LS'], [/irish|dublin/i, '.IR'],
  [/xetra|deutsche/i, '.DE'], [/london/i, '.L'], [/six swiss/i, '.SW'], [/borsa italiana/i, '.MI'], [/madrid/i, '.MC'],
  [/copenhagen/i, '.CO'], [/helsinki/i, '.HE'], [/omx nordic|stockholm/i, '.ST'], [/wiener/i, '.VI'], [/oslo/i, '.OL'],
  [/warsaw/i, '.WA'], [/athens/i, '.AT'],
];

// ---- Wikipédia ----------------------------------------------------------------------------------

const clean = s => s.replace(/<sup[\s\S]*?<\/sup>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#160;|&nbsp;/g, ' ').trim();

/** Première table « wikitable » dont l'en-tête contient la colonne voulue. */
function wikiTable(html, headerMatch) {
  for (const [, table] of html.matchAll(/<table[^>]*class="[^"]*wikitable[^"]*"[^>]*>([\s\S]*?)<\/table>/g)) {
    const rows = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(r => [...r[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(c => clean(c[1])));
    const head = rows[0]?.map(h => h.toLowerCase()) ?? [];
    if (head.some(h => headerMatch.test(h)) && rows.length > 20) return { head, rows: rows.slice(1) };
  }
  throw new Error('Table des composants introuvable');
}

async function wikipedia(page) {
  return fetchText(`https://en.wikipedia.org/wiki/${page}`);
}

const usSymbol = s => s.replace(/^(NYSE|NASDAQ|Nasdaq)\s*:\s*/i, '').trim().replace(/\./g, '-');

async function sp500() {
  const { head, rows } = wikiTable(await wikipedia('List_of_S%26P_500_companies'), /^symbol$/);
  const [s, n, sec] = ['symbol', 'security', 'gics sector'].map(h => head.indexOf(h));
  return rows.filter(r => r[s]).map(r => ({ symbol: usSymbol(r[s]), name: r[n], sector: r[sec] }));
}

async function nasdaq100() {
  const res = await fetch('https://api.nasdaq.com/api/quote/list-type/nasdaq100', {
    headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`api.nasdaq.com : HTTP ${res.status}`);
  const json = await res.json();
  const rows = json?.data?.data?.rows ?? json?.data?.rows ?? [];
  if (rows.length < 90) throw new Error(`liste incomplète (${rows.length})`);
  return rows.map(r => ({ symbol: usSymbol(r.symbol), name: r.companyName.replace(/ (Common Stock|Class [A-C].*|Ordinary Shares.*|American Depositary Shares.*)$/i, ''), sector: r.sector || '' }));
}

/** Nom de société normalisé pour les rapprochements (« The Coca-Cola Company » → « coca cola »). */
const normName = s =>
  s.toLowerCase().replace(/↑|\(the\)|^the\s|\.com\b/g, ' ').replace(/[^a-z0-9& ]/g, ' ')
    .replace(/\b(inc|incorporated|corporation|corp|company|co|group|holdings|plc|class [a-c])\b/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Dow Jones : Wikipédia ne donne plus que l'historique de composition (noms, sans tickers).
 * La première table est la composition en vigueur ; chaque nom est retrouvé dans le S&P 500.
 */
async function dowJones(spList) {
  const html = await wikipedia('Historical_components_of_the_Dow_Jones_Industrial_Average');
  const first = html.match(/<table[^>]*class="[^"]*wikitable[^"]*"[^>]*>([\s\S]*?)<\/table>/);
  if (!first) throw new Error('Table de composition introuvable');
  // ↓ : société sortie de l'indice à cette date (encore listée dans la table).
  const names = [...first[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)]
    .filter(c => !c[1].includes('↓'))
    .map(c => clean(c[1]).replace(/\s*[†↑]\s*/g, ' ').trim())
    .filter(n => n.length > 2);
  if (names.length < 28 || names.length > 32) throw new Error(`composition inattendue (${names.length} noms)`);
  const sp = spList.map(x => ({ ...x, key: normName(x.name) }));
  const out = [];
  for (const name of names) {
    const key = normName(name);
    const hit = sp.find(x => x.key === key) ?? sp.find(x => x.key.startsWith(key) || key.startsWith(x.key));
    if (hit) { out.push({ symbol: hit.symbol, name: hit.name, sector: hit.sector }); continue; }
    const res = await searchSymbols(name).catch(() => []);
    const eq = res.find(r => r.type === 'EQUITY' && !r.symbol.includes('.'));
    if (eq) out.push({ symbol: eq.symbol, name: eq.name, sector: '' });
  }
  return out;
}

// ---- STOXX Europe 600 (positions iShares) -------------------------------------------------------

const ISHARES_EXSA = 'https://www.ishares.com/ch/individual/en/products/251931/ishares-stoxx-europe-600-ucits-etf-de-fund/1495092304805.ajax?fileType=csv&fileName=EXSA_holdings&dataType=fund';

async function stoxx600() {
  const text = (await fetchText(ISHARES_EXSA)).replace(/^﻿/, '');
  // La ligne d'en-tête n'est pas entre guillemets, contrairement aux lignes de données.
  const lines = text.split(/\r?\n/);
  const headLine = lines.findIndex(l => l.startsWith('Ticker,'));
  if (headLine < 0) throw new Error('format du fichier iShares inattendu');
  const head = lines[headLine].split(',').map(h => h.trim().toLowerCase());
  const col = name => head.indexOf(name);
  const rows = lines.slice(headLine + 1).filter(l => l.startsWith('"')).map(l => [...l.matchAll(/"([^"]*)"/g)].map(m => m[1]));
  if (rows.length < 500) throw new Error(`liste incomplète (${rows.length})`);
  // Lignes de coupons ou de droits : pas des actions cotées.
  return rows.filter(r => r[col('asset class')] === 'Equity' && !/\b(coupon|rights?|bezugsrecht)\b/i.test(r[col('name')])).map(r => {
    const exchange = r[col('exchange')];
    const suffix = EXCHANGE_SUFFIX.find(([re]) => re.test(exchange))?.[1] ?? null;
    const ticker = r[col('ticker')].replace(/\.+$/, '').trim().replace(/\s+/g, '-');
    return {
      symbol: suffix ? ticker + suffix : null,
      name: titleCase(r[col('name')]),
      sector: r[col('sector')],
      country: COUNTRIES[r[col('location')]] ?? r[col('location')],
      weight: parseFloat(r[col('weight (%)')]) || 0,
    };
  });
}

const titleCase = s => s.toLowerCase().replace(/\b([a-zà-ÿ])/g, m => m.toUpperCase()).replace(/\b(Ag|Sa|Se|Plc|Nv|Asa|Ab|Spa|As|Oyj)\b/g, m => m.toUpperCase());

// ---- Cotations par lots (v7, avec session) -------------------------------------------------------

export async function quoteBatch(symbols) {
  const out = new Map();
  for (let i = 0; i < symbols.length; i += 100) {
    const batch = symbols.slice(i, i + 100);
    let json = null;
    for (const force of [false, true]) {
      const s = await yahooSession(force);
      const res = await fetch(`https://query2.finance.yahoo.com/v7/finance/quote?symbols=${batch.map(encodeURIComponent).join(',')}&crumb=${encodeURIComponent(s.crumb)}`, {
        headers: { 'User-Agent': UA, Cookie: s.cookie }, signal: AbortSignal.timeout(20000),
      });
      if (res.status === 401 || res.status === 403) continue;
      if (!res.ok) throw Object.assign(new Error(`Cotations : HTTP ${res.status}`), { status: 502 });
      json = await res.json();
      break;
    }
    for (const q of json?.quoteResponse?.result ?? []) out.set(q.symbol, q);
  }
  return out;
}

// ---- Construction de l'univers -----------------------------------------------------------------

let building = null;

/**
 * Composition des indices, symboles vérifiés auprès de Yahoo (recherche par nom si la conversion échoue).
 * Mise en cache 7 jours dans data/universe.json.
 */
export function getUniverse(dataDir, force = false) {
  building ??= buildOrLoad(dataDir, force).finally(() => (building = null));
  return building;
}

async function buildOrLoad(dataDir, force) {
  const file = join(dataDir, 'universe.json');
  const saved = existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : null;
  if (!force && saved && Date.now() - Date.parse(saved.builtAt) < (saved.partial ? UNIVERSE_RETRY : UNIVERSE_TTL)) return saved;
  const errors = [];
  const settle = async (label, fn) => {
    try { return await fn(); } catch (err) { errors.push(`${label} : ${err.message}`); return []; }
  };
  const [sp, ndx, stoxx] = await Promise.all([settle('S&P 500', sp500), settle('Nasdaq-100', nasdaq100), settle('STOXX 600', stoxx600)]);
  const dji = await settle('Dow Jones', () => dowJones(sp));

  const map = new Map();
  const add = (x, index, country, zone) => {
    if (!x.symbol) return;
    const cur = map.get(x.symbol);
    if (cur) { if (!cur.indices.includes(index)) cur.indices.push(index); return; }
    map.set(x.symbol, { symbol: x.symbol, name: x.name, sector: sectorFr(x.sector), country, zone, indices: [index] });
  };
  for (const x of sp) add(x, 'SP500', 'États-Unis', 'Amérique du Nord');
  for (const x of ndx) add(x, 'NDX', 'États-Unis', 'Amérique du Nord');
  for (const x of dji) add(x, 'DJI', 'États-Unis', 'Amérique du Nord');

  // Vérification des symboles européens convertis ; recherche par nom pour les autres.
  const eu = stoxx.filter(x => x.symbol);
  const found = await quoteBatch(eu.map(x => x.symbol));
  const missing = stoxx.filter(x => !x.symbol || !found.has(x.symbol));
  for (let i = 0; i < missing.length; i += 5) {
    await Promise.all(missing.slice(i, i + 5).map(async x => {
      try {
        const res = await searchSymbols(x.name.replace(/\b(AG|SA|SE|PLC|NV|ASA|AB|SPA|AS|OYJ|Class \w)\b/g, '').trim());
        const suffix = x.symbol?.match(/\.[A-Z]+$/)?.[0];
        const hit = res.find(r => r.type === 'EQUITY' && (!suffix || r.symbol.endsWith(suffix))) ?? null;
        x.symbol = hit?.symbol ?? null;
      } catch { x.symbol = null; }
    }));
  }
  const unresolved = stoxx.filter(x => !x.symbol).map(x => x.name);
  if (unresolved.length) errors.push(`STOXX 600 : ${unresolved.length} valeur(s) non trouvée(s) sur Yahoo (${unresolved.slice(0, 8).join(', ')}${unresolved.length > 8 ? '…' : ''})`);
  for (const x of stoxx) add(x, 'STOXX600', x.country, 'Europe');

  // Source en échec : la composition précédente de l'indice est conservée, sinon l'univers serait amputé.
  const counts = { SP500: sp.length, NDX: ndx.length, DJI: dji.length, STOXX600: stoxx.length };
  // Le Dow Jones est déjà contenu dans le S&P 500 : son échec ne justifie pas un nouvel essai anticipé.
  const partial = !sp.length || !ndx.length || !stoxx.length;
  for (const index of Object.keys(counts).filter(k => !counts[k])) {
    const previous = (saved?.stocks ?? []).filter(x => x.indices.includes(index));
    for (const x of previous) {
      const cur = map.get(x.symbol);
      if (!cur) map.set(x.symbol, { ...x, indices: [index] });
      else if (!cur.indices.includes(index)) cur.indices.push(index);
    }
    counts[index] = previous.length;
    if (previous.length) errors.push(`${index} : composition précédente conservée (${previous.length} valeurs)`);
  }

  const noSector = [...map.values()].filter(x => x.sector === 'Autre');
  for (let i = 0; i < noSector.length; i += 5) {
    await Promise.all(noSector.slice(i, i + 5).map(async x => {
      try { x.sector = sectorFr((await getFundamentals(x.symbol)).sector ?? ''); } catch { /* reste « Autre » */ }
    }));
  }

  const universe = { builtAt: new Date().toISOString(), stocks: [...map.values()], errors, counts, partial };
  if (universe.stocks.length > 100) {
    await mkdir(dataDir, { recursive: true });
    await writeFile(file, JSON.stringify(universe), 'utf8');
  }
  return universe;
}

// ---- Indicateurs de marché ---------------------------------------------------------------------

const FX = ['USD', 'GBP', 'CHF', 'SEK', 'DKK', 'NOK', 'PLN'];

/** Univers + indicateurs à jour (cache 10 minutes). */
export async function getTargets(dataDir, force = false, rebuildUniverse = false) {
  const universe = await getUniverse(dataDir, rebuildUniverse);
  return cached(`targets:${universe.builtAt}`, force ? 0 : 600_000, async () => {
    const quotes = await quoteBatch([...universe.stocks.map(s => s.symbol), ...FX.map(c => `EUR${c}=X`)]);
    const fx = { EUR: 1 };
    for (const c of FX) fx[c] = quotes.get(`EUR${c}=X`)?.regularMarketPrice ?? null;
    fx.GBp = fx.GBP ? fx.GBP * 100 : null;
    const stocks = universe.stocks.flatMap(s => {
      const q = quotes.get(s.symbol);
      if (!q?.regularMarketPrice) return [];
      const rating = parseFloat(q.averageAnalystRating ?? '');
      // La capitalisation des titres cotés en pence est exprimée en livres.
      const capCurrency = q.currency === 'GBp' ? 'GBP' : q.currency;
      const rate = fx[capCurrency];
      return [{
        ...s,
        name: q.longName ?? q.shortName ?? s.name,
        currency: q.currency,
        price: q.regularMarketPrice,
        // Cours converti en euros (fx.GBp gère les titres cotés en pence), pour filtrer toutes devises confondues.
        priceEur: fx[q.currency] ? q.regularMarketPrice / fx[q.currency] : null,
        changePct: q.regularMarketChangePercent ?? null,
        marketCapEur: q.marketCap && rate ? q.marketCap / rate : null,
        forwardPE: q.forwardPE ?? null,
        trailingPE: q.trailingPE ?? null,
        priceToBook: q.priceToBook ?? null,
        epsForward: q.epsForward ?? null,
        epsTrailing: q.epsTrailingTwelveMonths ?? null,
        ma50: q.fiftyDayAverage ?? null,
        ma200: q.twoHundredDayAverage ?? null,
        perf52w: q.fiftyTwoWeekChangePercent != null ? q.fiftyTwoWeekChangePercent / 100 : null,
        high52w: q.fiftyTwoWeekHigh ?? null,
        low52w: q.fiftyTwoWeekLow ?? null,
        rating: Number.isFinite(rating) ? rating : null,
        ratingLabel: q.averageAnalystRating ?? null,
        dividendYield: q.dividendYield != null ? q.dividendYield / 100 : null,
        // Prochains résultats : début de la fenêtre annoncée (earningsTimestamp est souvent la dernière publication).
        nextEarnings: [q.earningsTimestampStart, q.earningsTimestamp].find(t => t && t > Date.now() / 1000 - 86400) ?? null,
        earningsEstimated: q.isEarningsDateEstimate ?? null,
      }];
    });
    return { builtAt: universe.builtAt, at: new Date().toISOString(), counts: universe.counts, errors: universe.errors, stocks };
  });
}
