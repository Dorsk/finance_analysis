// Serveur : persistance du portefeuille (fichier JSON) et relais des données de marché.
// Aucune dépendance : Node 22+ (fetch natif). En local, écoute uniquement sur 127.0.0.1.
// Mode public (FA_PUBLIC=1, site en ligne) : aucune donnée personnelle sur le serveur (le portefeuille de chaque
// visiteur reste dans son navigateur), application servie sur le même port, rafraîchissements forcés limités,
// nombre de requêtes par visiteur plafonné.
import { createServer } from 'node:http';
import { mkdir, readFile, rename, writeFile, copyFile, readdir, unlink, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getChart, getQuotes, getNews, searchSymbols, getFundamentals, getSentiment, clearCache } from './market.mjs';
import { getTargets } from './universe.mjs';
import { getCongress, getLeaders } from './congress.mjs';
import { gzipSync } from 'node:zlib';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = process.env.FA_DATA_DIR ? resolve(process.env.FA_DATA_DIR) : join(ROOT, 'data');
const STORE = join(DATA_DIR, 'store.json');
const BACKUPS = join(DATA_DIR, 'backups');
const DIST = join(ROOT, 'dist', 'finance-analysis', 'browser');
const PUBLIC = process.env.FA_PUBLIC === '1';
// PORT : fourni par l'hébergeur (Render…).
const PORT = Number(process.env.PORT ?? process.env.FA_PORT ?? 3210);
const HOST = process.env.FA_HOST ?? (PUBLIC ? '0.0.0.0' : '127.0.0.1');
const SERVE_DIST = PUBLIC || process.argv.includes('--serve-dist');
/** Mode public : intervalle minimal entre deux rafraîchissements forcés (caches vidés, cours de l'univers). */
const FORCE_EVERY = 5 * 60_000;
/** Mode public : requêtes /api par visiteur et par minute (une analyse complète du Hall of Targets en fait ~4 par valeur). */
const RATE_LIMIT = Number(process.env.FA_RATE_LIMIT ?? 1500);
const KEEP_BACKUPS = 30;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.ico': 'image/x-icon', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain',
};

const SECURITY_HEADERS = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' };

function send(res, status, body, type = 'application/json; charset=utf-8', req = null) {
  const text = type.startsWith('application/json') ? JSON.stringify(body) : body;
  const headers = { 'Content-Type': type, 'Cache-Control': 'no-store', ...SECURITY_HEADERS };
  // Grosses réponses (univers, opérations du Congrès) compressées quand le navigateur l'accepte.
  if (req && text.length > 8192 && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''))) {
    res.writeHead(status, { ...headers, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
    return res.end(gzipSync(text));
  }
  res.writeHead(status, headers);
  res.end(text);
}

async function readBody(req, limit = 20 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Corps de requête trop volumineux'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

// ---- Persistance -------------------------------------------------------------------------------

async function loadStore() {
  if (!existsSync(STORE)) return null;
  return JSON.parse(await readFile(STORE, 'utf8'));
}

/** Une sauvegarde par jour (la première écriture du jour), les plus anciennes sont supprimées. */
async function dailyBackup() {
  if (!existsSync(STORE)) return;
  await mkdir(BACKUPS, { recursive: true });
  const day = new Date().toISOString().slice(0, 10);
  const target = join(BACKUPS, `store-${day}.json`);
  if (existsSync(target)) return;
  await copyFile(STORE, target);
  const files = (await readdir(BACKUPS)).filter(f => /^store-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
  for (const old of files.slice(0, Math.max(0, files.length - KEEP_BACKUPS))) await unlink(join(BACKUPS, old));
}

/** Écriture atomique avec contrôle de révision : refuse d'écraser une version plus récente (autre onglet). */
async function saveStore(next) {
  const current = await loadStore();
  const currentRev = current?.rev ?? 0;
  if ((next.rev ?? 0) !== currentRev) {
    throw Object.assign(new Error('Conflit : les données ont été modifiées ailleurs. Rechargez la page.'), { status: 409 });
  }
  await mkdir(DATA_DIR, { recursive: true });
  await dailyBackup();
  const saved = { ...next, rev: currentRev + 1, savedAt: new Date().toISOString() };
  const tmp = STORE + '.tmp';
  await writeFile(tmp, JSON.stringify(saved, null, 2), 'utf8');
  await rename(tmp, STORE);
  return saved;
}

// ---- Routes ------------------------------------------------------------------------------------

/** Mode public : le portefeuille n'existe pas côté serveur (le navigateur le garde). */
const noStore = () => {
  throw Object.assign(new Error('Site public : les données sont enregistrées dans votre navigateur.'), { status: 403 });
};

/** Mode public : un rafraîchissement forcé au plus toutes les FORCE_EVERY (les visiteurs partagent les caches). */
const lastForce = { cache: 0, targets: 0 };
function allowForce(kind) {
  if (!PUBLIC) return true;
  if (Date.now() - lastForce[kind] < FORCE_EVERY) return false;
  lastForce[kind] = Date.now();
  return true;
}

const routes = {
  'GET /api/health': async () => (PUBLIC ? { ok: true, public: true } : { ok: true, dataDir: DATA_DIR }),
  'GET /api/store': async () => (PUBLIC ? { rev: 0, empty: true, public: true } : (await loadStore()) ?? { rev: 0, empty: true }),
  'PUT /api/store': async (_q, req) => (PUBLIC ? noStore() : saveStore(JSON.parse(await readBody(req)))),
  'GET /api/quotes': async q => getQuotes(splitSymbols(q.get('symbols'))),
  'GET /api/chart': async q =>
    getChart(required(q, 'symbol'), q.get('interval') ?? '5m', q.get('range') ?? '1d', q.get('prepost') === '1'),
  'GET /api/news': async q => getNews(splitSymbols(q.get('symbols')), q.get('names')?.split('|').filter(Boolean) ?? []),
  'GET /api/search': async q => searchSymbols(required(q, 'q')),
  'GET /api/fundamentals': async q => getFundamentals(required(q, 'symbol')),
  'GET /api/sentiment': async q => getSentiment(q.get('symbol')?.trim().toUpperCase() || null, q.get('world') !== '0'),
  // refresh=1 : cotations à jour ; universe=1 : composition des indices reconstruite (lent, rafraîchie chaque semaine sinon).
  // Mode public : composition jamais reconstruite à la demande d'un visiteur.
  'GET /api/targets': async q =>
    getTargets(DATA_DIR, q.get('refresh') === '1' && allowForce('targets'), !PUBLIC && q.get('universe') === '1'),
  // Simulation de portefeuille (npm run simulation) : vue calculée, publique (aucune donnée personnelle).
  'GET /api/simulation': async () => {
    const file = process.env.FA_SIM_FILE ? resolve(process.env.FA_SIM_FILE) : join(ROOT, 'simulation', 'portefeuille.json');
    if (!existsSync(file)) return { empty: true };
    const { createdAt, runs, snapshot, b } = JSON.parse(await readFile(file, 'utf8'));
    if (!snapshot) return { empty: true };
    // b : portefeuille parallèle des nouvelles règles de vente (mêmes achats).
    return { createdAt, runs, ...snapshot, b: b?.snapshot ? { createdAt: b.createdAt, runs: b.runs, ...b.snapshot } : null };
  },
  'GET /api/congress': async () => getCongress(),
  'GET /api/congress/leaders': async () => getLeaders(getChart),
  'POST /api/cache/clear': async () => ({ cleared: allowForce('cache') ? clearCache() : 0 }),
};

function splitSymbols(raw) {
  return (raw ?? '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 200);
}

function required(q, name) {
  const v = q.get(name);
  if (!v) throw Object.assign(new Error(`Paramètre manquant : ${name}`), { status: 400 });
  return v;
}

async function serveStatic(pathname, res) {
  const safe = resolve(DIST, '.' + decodeURIComponent(pathname));
  let file = safe.startsWith(DIST) && existsSync(safe) && (await stat(safe)).isFile() ? safe : join(DIST, 'index.html');
  if (!existsSync(file)) return send(res, 404, 'Build introuvable : lancez « npm run build ».', 'text/plain; charset=utf-8');
  // index.html jamais mis en cache (il référence les fichiers du dernier build) ; les fichiers hachés, indéfiniment.
  const cache = file.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable';
  res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Cache-Control': cache, ...SECURITY_HEADERS });
  res.end(await readFile(file));
}

/** Requêtes par visiteur sur la minute en cours (mode public). */
const hits = new Map();
let hitsMinute = 0;
function overLimit(req) {
  const minute = Math.floor(Date.now() / 60_000);
  if (minute !== hitsMinute) {
    hits.clear();
    hitsMinute = minute;
  }
  // Derrière le proxy de l'hébergeur : adresse du visiteur en tête de X-Forwarded-For.
  const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket.remoteAddress || '?';
  const n = (hits.get(ip) ?? 0) + 1;
  hits.set(ip, n);
  return n > RATE_LIMIT;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const handler = routes[`${req.method} ${url.pathname}`];
  try {
    if (PUBLIC && url.pathname.startsWith('/api/') && overLimit(req)) {
      return send(res, 429, { error: 'Trop de requêtes : patientez une minute.' });
    }
    if (handler) return send(res, 200, await handler(url.searchParams, req), undefined, req);
    if (url.pathname.startsWith('/api/')) return send(res, 404, { error: 'Route inconnue' });
    if (SERVE_DIST && req.method === 'GET') return serveStatic(url.pathname, res);
    send(res, 404, { error: 'Introuvable' });
  } catch (err) {
    const status = err.status ?? 502;
    if (status >= 500) console.error(`[${req.method} ${url.pathname}]`, err.message);
    send(res, status, { error: err.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`API finance_analysis : http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}  (${PUBLIC ? 'mode public' : `données : ${DATA_DIR}`})`);
  if (SERVE_DIST) console.log(`Application : http://localhost:${PORT}`);
});
