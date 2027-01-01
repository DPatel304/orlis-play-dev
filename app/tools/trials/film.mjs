/* A rough trial on film, silent: node tools/trials/film.mjs <trial> out.mp4 [from] [to] [n] [seed]   or   <trial> sheet.jpg 1,2,3.5 [n] [seed]  (a contact sheet) */
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { launch } from '../draw-common.mjs';
const [name, out, a, ...more] = process.argv.slice(2), sheet = out.endsWith('.jpg'), FPS = 30, [to, n, seed] = sheet ? [0, ...more] : more, PORT = 6470 + Math.floor(Math.random() * 400), BASE = `http://127.0.0.1:${PORT}/`;
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true });
process.on('exit', () => { try { process.kill(-vite.pid); } catch { /* gone */ } });
for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch { /* not up */ } if (i > 120) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
const b = await launch(), dir = mkdtempSync(join(tmpdir(), 'trial-')), PARTS = sheet ? 1 : 4;
const times = sheet ? a.split(',').map(Number) : Array.from({ length: Math.round((to - a) * FPS) }, (_, k) => +a + (k + 1) / FPS), per = Math.ceil(times.length / PARTS);
/* (a trial plays the same every time from its seed, so each part plays on to its own stretch) */
const film = async (q) => {
  const p = await b.newPage(); p.on('pageerror', e => console.log('page error', String(e)));
  await p.goto(`${BASE}tools/trials/trial.html?t=${name}&n=${n || 4}&seed=${seed || 1}`); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  for (let k = q * per; k < Math.min(times.length, (q + 1) * per); k++) writeFileSync(join(dir, String(k).padStart(5, '0') + '.jpg'), Buffer.from((await p.evaluate(s => window.__to(s), times[k])).split(',')[1], 'base64'));
  if (q === PARTS - 1) console.log(JSON.stringify(await p.evaluate(() => window.__log())));
};
await Promise.all(Array.from({ length: PARTS }, (_, q) => film(q)));
if (sheet) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(dir, '%05d.jpg'), '-vf', `scale=640:-1,tile=3x${Math.ceil(times.length / 3)}:padding=6`, '-frames:v', '1', out]);
else execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', out]);
await b.close(); process.exit(0);
