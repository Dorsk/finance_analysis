// Lance le serveur local et le serveur de développement Angular ensemble (Ctrl+C arrête les deux).
import { spawn } from 'node:child_process';

const procs = [
  // --watch : le serveur local redémarre seul quand son code change (nouvelles routes, correctifs).
  spawn(process.execPath, ['--watch-path=server', 'server/server.mjs'], { stdio: 'inherit' }),
  spawn('npx', ['ng', 'serve', ...(process.env.VSCODE_PID ? [] : ['--open'])], { stdio: 'inherit', shell: true }),
];

const stop = () => {
  for (const p of procs) if (!p.killed) p.kill();
  process.exit();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
for (const p of procs) p.on('exit', code => code && stop());
