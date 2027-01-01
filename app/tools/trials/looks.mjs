/* the looks as stills: node tools/trials/looks.mjs <dir> */
import { spawn } from 'node:child_process'; import { writeFileSync } from 'node:fs'; import { launch } from '../draw-common.mjs';
const P = 6466, B = `http://127.0.0.1:${P}/`, v = spawn('npx', ['vite', '--port', P, '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true }); process.on('exit', () => { try { process.kill(-v.pid); } catch { /* gone */ } });
for (let i = 0; i < 60; i++){ try { if ((await fetch(B)).ok) break; } catch { /* not up */ } await new Promise(r => setTimeout(r, 500)); }
const b = await launch(), p = await b.newPage(); p.on('pageerror', e => console.log(String(e))); await p.goto(B + 'tools/trials/looks.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 30000 });
for (const k of ['sea', 'ice', 'planet']) writeFileSync(`${process.argv[2]}/look-${k}.jpg`, Buffer.from((await p.evaluate(k => window.__look(k), k)).split(',')[1], 'base64')); await b.close(); process.exit(0);
