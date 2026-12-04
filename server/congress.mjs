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
