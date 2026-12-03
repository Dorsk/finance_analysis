// Construit la composition des indices (data/universe.json) au moment du déploiement, pour que le site en ligne
// réponde tout de suite au premier visiteur. Un échec ne bloque pas le déploiement : le serveur la construira lui-même.
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getUniverse } from '../server/universe.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = process.env.FA_DATA_DIR ? resolve(process.env.FA_DATA_DIR) : join(ROOT, 'data');

try {
  const u = await getUniverse(dataDir, true);
  console.log(`Univers : ${u.stocks.length} valeurs`, u.counts, u.errors.length ? u.errors : '');
} catch (err) {
  console.warn('Univers non construit (le serveur le fera au premier besoin) :', err.message);
}
