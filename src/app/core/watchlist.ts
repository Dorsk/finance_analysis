// Liste de favoris : symboles Yahoo, avec des en-têtes de section « ###Nom » intercalés
// (même convention que l'export des listes TradingView).

export const SECTION_PREFIX = '###';
export const isSection = (entry: string) => entry.startsWith(SECTION_PREFIX);
export const sectionName = (entry: string) => entry.slice(SECTION_PREFIX.length).trim();
/** Symboles seuls, sans les en-têtes de section. */
export const watchSymbols = (list: string[]) => list.filter(e => !isSection(e));

// ---- Correspondance TradingView ↔ Yahoo -------------------------------------------------------

/** Places TradingView → suffixe Yahoo. */
const SUFFIX: Record<string, string> = {
  EURONEXT: '.PA', XETR: '.DE', FWB: '.F', GETTEX: '.DE', LSE: '.L', LSIN: '.L', MIL: '.MI', BME: '.MC', SIX: '.SW',
  EURONEXTAMS: '.AS', AMS: '.AS', EBR: '.BR', ELI: '.LS', TSX: '.TO', TSXV: '.V', OMXSTO: '.ST', OMXCOP: '.CO',
  OSL: '.OL', OMXHEX: '.HE', VIE: '.VI', TSE: '.T', HKEX: '.HK', ASX: '.AX', NSE: '.NS', BSE: '.BO', SGX: '.SI',
};
const US = new Set(['NASDAQ', 'NYSE', 'AMEX', 'ARCA', 'NYSEARCA', 'BATS', 'CBOE', 'OTC', 'NYSEMKT']);
const FOREX = new Set(['FX', 'FX_IDC', 'OANDA', 'FOREXCOM', 'SAXO', 'PEPPERSTONE', 'ICMARKETS', 'CAPITALCOM', 'FXCM']);
const CRYPTO = new Set(['BINANCE', 'COINBASE', 'BITSTAMP', 'KRAKEN', 'BITFINEX', 'BYBIT', 'CRYPTO', 'OKX']);

/** Indices, matières premières et taux : ticker TradingView (avec ou sans place) → Yahoo. */
const SPECIAL: Record<string, string> = {
  VIX: '^VIX', SPX: '^GSPC', US500: '^GSPC', SPX500: '^GSPC', NDX: '^NDX', NDQ: '^NDX', NAS100: '^NDX', US100: '^NDX',
  DJI: '^DJI', US30: '^DJI', DJ30: '^DJI', RUT: '^RUT', CAC40: '^FCHI', PX1: '^FCHI', FRA40: '^FCHI', DAX: '^GDAXI',
  DEU40: '^GDAXI', GER40: '^GDAXI', UKX: '^FTSE', UK100: '^FTSE', SX5E: '^STOXX50E', EU50: '^STOXX50E', ESTX50: '^STOXX50E',
  NI225: '^N225', JP225: '^N225', HSI: '^HSI', SMI: '^SSMI', IBEX35: '^IBEX', FTSEMIB: 'FTSEMIB.MI', AEX: '^AEX',
  GOLD: 'GC=F', XAUUSD: 'GC=F', SILVER: 'SI=F', XAGUSD: 'SI=F', USOIL: 'CL=F', WTI: 'CL=F', UKOIL: 'BZ=F', BRENT: 'BZ=F',
  NATGAS: 'NG=F', COPPER: 'HG=F', DXY: 'DX-Y.NYB', US10Y: '^TNX', US30Y: '^TYX', US05Y: '^FVX', US13W: '^IRX',
};
/** Sens inverse pour l'export (premier nom TradingView de chaque symbole Yahoo). */
const SPECIAL_TV: Record<string, string> = {
  '^VIX': 'TVC:VIX', '^GSPC': 'SP:SPX', '^NDX': 'NASDAQ:NDX', '^DJI': 'TVC:DJI', '^RUT': 'TVC:RUT', '^FCHI': 'EURONEXT:PX1',
  '^GDAXI': 'XETR:DAX', '^FTSE': 'TVC:UKX', '^STOXX50E': 'TVC:SX5E', '^N225': 'TVC:NI225', '^HSI': 'TVC:HSI', '^SSMI': 'SIX:SMI',
  '^IBEX': 'BME:IBC', '^AEX': 'EURONEXT:AEX', 'GC=F': 'TVC:GOLD', 'SI=F': 'TVC:SILVER', 'CL=F': 'TVC:USOIL', 'BZ=F': 'TVC:UKOIL',
  'NG=F': 'TVC:NATGAS', 'HG=F': 'TVC:COPPER', 'DX-Y.NYB': 'TVC:DXY', '^TNX': 'TVC:US10Y', '^TYX': 'TVC:US30Y', '^FVX': 'TVC:US05Y',
};

/**
 * Symbole TradingView (« EURONEXT:MC », « TVC:VIX », « AAPL ») → symbole Yahoo, ou null si aucune règle
 * ne s'applique (à résoudre par une recherche).
 */
export function tvToYahoo(raw: string): string | null {
  const s = raw.trim().toUpperCase();
  if (!s) return null;
  const [exchange, ticker] = s.includes(':') ? (s.split(':', 2) as [string, string]) : ['', s];
  if (!ticker) return null;
  if (SPECIAL[ticker] && (!exchange || !US.has(exchange) || ticker === 'NDX')) return SPECIAL[ticker];
  if (FOREX.has(exchange) && /^[A-Z]{6}$/.test(ticker)) return `${ticker}=X`;
  if (CRYPTO.has(exchange)) {
    const m = ticker.match(/^([A-Z0-9]+?)(USDT|USDC|USD|EUR)$/);
    return m ? `${m[1]}-${m[2] === 'EUR' ? 'EUR' : 'USD'}` : null;
  }
  if (SUFFIX[exchange]) return ticker.replace(/\./g, '-') + SUFFIX[exchange];
  if (US.has(exchange)) return ticker.replace(/\./g, '-');
  // Sans place : déjà un symbole Yahoo (MC.PA, ^VIX, EURUSD=X) ou un ticker américain.
  if (!exchange && /^[\^A-Z0-9][A-Z0-9.\-=^]*$/.test(ticker)) return ticker;
  return null;
}

/** Symbole Yahoo → symbole TradingView. `exchange` : place Yahoo (« NasdaqGS », « NYSEArca »…) si connue. */
export function yahooToTv(symbol: string, exchange = ''): string {
  if (SPECIAL_TV[symbol]) return SPECIAL_TV[symbol];
  if (symbol.endsWith('=X')) return `FX:${symbol.slice(0, -2)}`;
  const crypto = symbol.match(/^([A-Z0-9]+)-(USD|EUR)$/);
  if (crypto) return `COINBASE:${crypto[1]}${crypto[2]}`;
  const dot = symbol.lastIndexOf('.');
  if (dot > 0) {
    const suffix = symbol.slice(dot);
    const place = Object.entries(SUFFIX).find(([, v]) => v === suffix)?.[0];
    if (place) return `${place}:${symbol.slice(0, dot).replace(/-/g, '.')}`;
  }
  const ex = exchange.toLowerCase();
  const tvEx = ex.startsWith('nasdaq') ? 'NASDAQ' : ex.includes('arca') ? 'AMEX' : ex.startsWith('nyse') ? 'NYSE' : ex.includes('cboe') || ex.includes('bats') ? 'CBOE' : '';
  const t = symbol.replace(/-/g, '.');
  return tvEx ? `${tvEx}:${t}` : t;
}

// ---- Import ------------------------------------------------------------------------------------

export type ImportEntry = { kind: 'section'; name: string } | { kind: 'symbol'; raw: string; yahoo: string | null };

/**
 * Lit une liste : export TradingView (.txt, symboles séparés par des virgules, sections « ###Nom »),
 * CSV avec une colonne symbole / ticker (et éventuellement section), ou un symbole par ligne.
 */
export function parseWatchlist(text: string): ImportEntry[] {
  const clean = text.replace(/^﻿/, '').trim();
  if (!clean) return [];
  const lines = clean.split(/\r?\n/).filter(l => l.trim());
  const sep = lines[0].includes(';') ? ';' : ',';
  const head = lines[0].split(sep).map(h => h.trim().toLowerCase().replace(/"/g, ''));
  const symCol = head.findIndex(h => ['symbole', 'symbol', 'ticker', 'code'].includes(h));
  const out: ImportEntry[] = [];
  const push = (raw: string) => {
    const v = raw.trim().replace(/^"|"$/g, '');
    if (!v) return;
    if (isSection(v)) out.push({ kind: 'section', name: sectionName(v) });
    else out.push({ kind: 'symbol', raw: v, yahoo: tvToYahoo(v) });
  };

  if (symCol >= 0 && lines.length > 1) {
    const secCol = head.findIndex(h => h === 'section' || h === 'liste' || h === 'groupe');
    let current = '';
    for (const line of lines.slice(1)) {
      const cells = line.split(sep);
      const section = secCol >= 0 ? (cells[secCol] ?? '').trim().replace(/^"|"$/g, '') : '';
      if (section && section !== current) {
        out.push({ kind: 'section', name: section });
        current = section;
      }
      push(cells[symCol] ?? '');
    }
  } else {
    for (const token of clean.split(/[\r\n,;\t]+/)) push(token);
  }
  // Doublons retirés (le premier gagne).
  const seen = new Set<string>();
  return out.filter(e => e.kind === 'section' || !(e.yahoo ?? e.raw) || (!seen.has(e.yahoo ?? e.raw) && !!seen.add(e.yahoo ?? e.raw)));
}

/** Fusionne des entrées importées dans une liste existante (les sections homonymes sont réutilisées). */
export function mergeWatchlist(current: string[], incoming: string[]): string[] {
  const out = [...current];
  const has = new Set(watchSymbols(current));
  let insertAt = out.length;
  for (const e of incoming) {
    if (isSection(e)) {
      const idx = out.findIndex(x => isSection(x) && sectionName(x).toLowerCase() === sectionName(e).toLowerCase());
      if (idx >= 0) {
        // Position juste après la dernière valeur de cette section existante.
        let end = idx + 1;
        while (end < out.length && !isSection(out[end])) end++;
        insertAt = end;
      } else {
        out.push(e);
        insertAt = out.length;
      }
    } else if (!has.has(e)) {
      out.splice(insertAt, 0, e);
      insertAt++;
      has.add(e);
    }
  }
  return out;
}

// ---- Export ------------------------------------------------------------------------------------

/** Format d'import TradingView : sections et symboles séparés par des virgules. */
export function toTradingView(list: string[], exchanges: Record<string, string>): string {
  return list.map(e => (isSection(e) ? e : yahooToTv(e, exchanges[e]))).join(',');
}

export interface WatchRow {
  symbol: string;
  name: string;
  type: string;
  exchange: string;
  currency: string;
  price: number | null;
  changePct: number | null;
}

/** CSV Excel français : une ligne par valeur, avec sa section. */
export function toWatchCsv(list: string[], info: (symbol: string) => WatchRow): string {
  const n = (v: number | null, d: number) => (v === null || !Number.isFinite(v) ? '' : v.toFixed(d).replace('.', ','));
  const q = (s: string) => (/[;"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  let section = '';
  const rows = ['section;symbole;tradingview;nom;type;place;devise;dernier;var_pct'];
  for (const e of list) {
    if (isSection(e)) { section = sectionName(e); continue; }
    const r = info(e);
    rows.push([q(section), e, yahooToTv(e, r.exchange), q(r.name), r.type, q(r.exchange), r.currency, n(r.price, 4), n(r.changePct, 2)].join(';'));
  }
  return '﻿' + rows.join('\r\n');
}
