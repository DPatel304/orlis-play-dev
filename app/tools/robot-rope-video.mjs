/* Robot Rope on film: tools/robot-rope-video.html stepped frame by frame, three stretches at once, 30 pictures a second, joined with ffmpeg (no sound).
     cd app && node tools/robot-rope-video.mjs out.mp4            the whole round (another game: from 0:12)
     cd app && node tools/robot-rope-video.mjs dir --stills 14,26,...   just these seconds, as jpegs
     GAME=<id> before either: another game, played by the same pretend children. ENTER=<seconds> too: its entrance instead.
     WHOLE=1: one real round from its first second until it is over (slower); without it three parts are three rounds, and scores can jump at the joins */
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { launch } from './draw-common.mjs';

const [OUT, flag, list] = process.argv.slice(2), PORT = 6461, BASE = `http://127.0.0.1:${PORT}/`, FPS = 30, ENTER = process.env.ENTER, FROM = process.env.GAME && !ENTER ? 12 : 0, TO = +ENTER || 90, PARTS = 3, WHOLE = process.env.WHOLE;
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true });
process.on('exit', () => { try { process.kill(-vite.pid); } catch { /* gone */ } });
for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch { /* not up */ } if (i > 120) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
const b = await launch();
const film = async (times, name) => {
  const p = await b.newPage(); p.on('pageerror', e => console.log('page error', String(e)));
  await p.goto(BASE + 'tools/robot-rope-video.html?game=' + (process.env.GAME || 'robot-rope') + (ENTER ? '&entrance' : '') + (WHOLE ? '&whole' : '')); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  for (const [k, t] of times.entries()) if (WHOLE && !flag && await p.evaluate(() => window.__over > 3)) break; else writeFileSync(name(k, t), Buffer.from((await p.evaluate(s => window.__to(s), t)).split(',')[1], 'base64'));
};
if (flag === '--stills'){ mkdirSync(OUT, { recursive: true }); await film(list.split(',').map(Number), (k, t) => join(OUT, `t${String(t).padStart(5, '0')}.jpg`)); }
else {
  const dir = mkdtempSync(join(tmpdir(), 'robot-rope-')), n = Math.round((TO - FROM) * FPS), per = Math.ceil(n / PARTS);
  if (WHOLE) await film(Array.from({ length: 300 * FPS }, (_, k) => (k + 1) / FPS), (k) => join(dir, String(k).padStart(5, '0') + '.jpg'));
  else await Promise.all(Array.from({ length: PARTS }, (_, q) => film(Array.from({ length: Math.min(per, n - q * per) }, (_, k) => FROM + (q * per + k + 1) / FPS), (k) => join(dir, String(q * per + k).padStart(5, '0') + '.jpg'))));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', OUT]);
}
await b.close(); process.exit(0);
