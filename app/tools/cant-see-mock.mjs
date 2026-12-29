/* The looks for a player the camera can't see:   cd app && node tools/cant-see-mock.mjs <folder> */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './draw-common.mjs';
const OUT = process.argv[2], PORT = 6467, BASE = `http://127.0.0.1:${PORT}/`; mkdirSync(OUT, { recursive: true });
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true });
process.on('exit', () => { try { process.kill(-vite.pid); } catch { /* gone */ } });
for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch { /* not up */ } if (i > 120) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
const b = await launch(), p = await b.newPage(); p.on('pageerror', e => console.log('page error', String(e)));
await p.goto(BASE + 'tools/cant-see-mock.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
for (const [game, t] of [['robot-rope', 26], ['goalie-rush', 25.2]]) for (const look of ['here', 'today', 'wait', 'grey', 'outline', 'bubble'])
  writeFileSync(join(OUT, `${game}-${look}.jpg`), Buffer.from((await p.evaluate(a => window.__shot(...a), [game, look, t])).split(',')[1], 'base64'));
await b.close(); process.exit(0);
