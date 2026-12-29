/* A player the camera can't see (0277), in the games: each game 2 and 4 seconds after player 3 is lost.   cd app && node tools/cant-see-shots.mjs <folder> <game id> ... */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './draw-common.mjs';
const [OUT, ...ids] = process.argv.slice(2), PORT = 6467, BASE = `http://127.0.0.1:${PORT}/`; mkdirSync(OUT, { recursive: true });
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true });
process.on('exit', () => { try { process.kill(-vite.pid); } catch { /* gone */ } });
for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch { /* not up */ } if (i > 120) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
const b = await launch();
for (const id of ids) try {
  const p = await b.newPage(); p.on('pageerror', e => console.log(id, 'page error', String(e)));
  await p.goto(BASE + 'tools/cant-see-shots.html?game=' + id); await p.waitForFunction(() => window.__ready, null, { timeout: 90000 });
  for (const s of [2, 4]) writeFileSync(join(OUT, `${id}-${s}.jpg`), Buffer.from((await p.evaluate(n => window.__shot(n), s)).split(',')[1], 'base64'));
  await p.close();
} catch (e){ console.log(id, String(e).slice(0, 200)); }
await b.close(); process.exit(0);
