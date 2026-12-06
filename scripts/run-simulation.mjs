// Compile scripts/simulation.ts (et le code de notation de l'application qu'il importe) puis l'exécute avec Node.
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const out = join(mkdtempSync(join(tmpdir(), 'fa-sim-')), 'simulation.mjs');
await build({ entryPoints: ['scripts/simulation.ts'], bundle: true, platform: 'node', format: 'esm', target: 'node22', outfile: out, logLevel: 'warning' });
await import(pathToFileURL(out).href);
