/* Stills of Museum Heist on Skates (docs/museum-heist): cd app && node tools/museum-heist-shots.mjs <folder> [moment ...] */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './draw-common.mjs';
const [OUT, ...only] = process.argv.slice(2), PORT = 6467, BASE = `http://127.0.0.1:${PORT}/`; mkdirSync(OUT, { recursive: true });
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true });
process.on('exit', () => { try { process.kill(-vite.pid); } catch { /* gone */ } });
for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch { /* not up */ } if (i > 120) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
const b = await launch(), p = await b.newPage(); p.on('pageerror', e => console.log('page error', String(e))); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 300)));
await p.goto(BASE + 'tools/museum-heist-shots.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
for (const name of only.length ? only : await p.evaluate(() => window.__names)) writeFileSync(join(OUT, name + '.jpg'), Buffer.from((await p.evaluate(n => window.__shot(n), name)).split(',')[1], 'base64'));
await b.close(); process.exit(0);
