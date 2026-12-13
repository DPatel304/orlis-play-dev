/* A short video and stills of the Spring sandbox (src/games/spring-sandbox/), walked by a script instead of the arrow keys: the real app (vite) on a page whose
   clock is moved by hand (as round-capture.mjs), the round started by the playtest rig, then Cubo steered through the game's own `input`.
     CHROME=/usr/bin/google-chrome node tools/spring-sandbox-video.mjs [--out /tmp/spring-sandbox] [--size 1280x720] [--players 1] [--secs 24]
   Writes frames, video.mp4 (30 fps) and a few stills into --out. Headless Chromium draws WebGL in software: the picture is right, the speed means nothing. */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, rmSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', '/tmp/spring-sandbox')), [VW, VH] = String(opt('size', '1280x720')).split('x').map(Number);
const N = +opt('players', 1), EVERY = +opt('every', 2), SECS = +opt('secs', 24), VPORT = Number(process.env.PORT || 6431), BASE = `http://127.0.0.1:${VPORT}/`;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
rmSync(OUT, { recursive: true, force: true }); mkdirSync(join(OUT, 'frames'), { recursive: true });
let vite = null;
try { if (!(await fetch(BASE)).ok) throw 0; } catch {
  vite = spawn('npx', ['vite', '--port', String(VPORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
  for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch { /* not up */ } if (i > 120) throw new Error('vite did not start'); await sleep(500); }
}
process.on('exit', () => { if (vite) try { process.kill(-vite.pid); } catch { /* gone */ } });
const VIRTUAL = () => {
  let now = 1000, id = 1; const timers = new Map(); let rafs = [];
  performance.now = () => now; Date.now = () => 1.7e12 + now;
  window.setTimeout = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(0, +ms || 0), r, every: 0 }); return i; };
  window.setInterval = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(1, +ms || 0), r, every: Math.max(1, +ms || 0) }); return i; };
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
  window.requestAnimationFrame = (cb) => { const i = id++; rafs.push([i, cb]); return i; };
  window.cancelAnimationFrame = (i) => { rafs = rafs.filter(r => r[0] !== i); };
  window.__pump = (frames = 1) => {
    for (let f = 0; f < frames; f++){
      now += 1000 / 60;
      for (;;){ let best = null, bi = 0; for (const [i, t] of timers) if (t.at <= now && (!best || t.at < best.at || (t.at === best.at && i < bi))){ best = t; bi = i; } if (!best) break; if (best.every) best.at += best.every; else timers.delete(bi); try { best.fn(...best.r); } catch (e) { console.error(e); } }
      const run = rafs; rafs = []; for (const [, cb] of run){ try { cb(now); } catch (e) { console.error(e); } }
    }
  };
};
/* the script: Cubo walks a round of the level (the keys' x and z), jumping whenever something to climb is just ahead on the lane */
const EDGES = [[-11.62, -9.86, 0.88], [-6.72, -3.28, 1.2], [0.38, 3.62, 0.78], [7.5, 8.5, 1.02]];
const ROUTE = [[-1.5, 0, 1.2], [5.2, 0], [9.8, 0], [12.5, 2.6], [12.5, -1.8, 0.8], [5.5, -1.8], [1.5, 2.8], [-1.5, 2.8], [-2.4, 0.1], [-8.6, 0.1], [-13.2, 1.4, 2]];
let leg = 0, waitT = 0;
function plan(t, i, C){
  if (!C || leg >= ROUTE.length) return { x: 0, z: 0, jump: false };
  const [tx, tz, wait] = ROUTE[leg], dx = tx - C.x, dz = tz - C.z, d = Math.hypot(dx, dz);
  if (d < 0.3){ waitT += 1 / 30; if (waitT >= (wait || 0)){ leg++; waitT = 0; } return { x: 0, z: 0, jump: false }; }
  const x = dx / d, z = dz / d; let jump = false;
  if (C.ground && Math.abs(C.z) < 0.8 && Math.abs(x) > 0.5){
    for (const [x0, x1, top] of EDGES){
      if (top <= C.y + 0.1) continue;
      const gap = x > 0 ? x0 - (C.x + 0.24) : (C.x - 0.24) - x1;
      if (gap > 0 && gap < 0.55) jump = true;
    }
  }
  return { x, z, jump };
}
const b = await launch(process.env.CHROME), p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
p.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
await p.addInitScript(`(${VIRTUAL})()`);
await p.goto(BASE + '?game=spring-sandbox&splash=0');
const pump = (n) => p.evaluate((n) => window.__pump(n), n);
for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
for (let i = 0; i < 600 && !(await p.evaluate(() => window.__modelsReady && window.__modelsReady())); i++) await p.waitForTimeout(50);
for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
console.log('app up, mode', await p.evaluate(() => window.__mode && window.__mode()));
await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
const started = p.evaluate(({ lineup }) => window.__ptm.start({ lineup, seed: 1, id: 'spring-sandbox' }), { lineup: N === 1 ? '1c' : N === 4 ? '4c' : N + 'm' });
let ok = false; started.then(() => { ok = true; });
for (let i = 0; i < 4000 && !ok; i++){ await pump(2); await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); }); await p.waitForTimeout(5); }
console.log('round started');
/* past How to play and the countdown: wait until the round's clock runs */
for (let i = 0; i < 2000; i++){ await pump(2); if (await p.evaluate(() => (window.__round() && window.__round().t) > 0.05)) break; }
await p.evaluate(() => { const g = window.__round(); g.input = { x: 0, z: 0, jump: false }; });
const t0 = await p.evaluate(() => window.__round().t);
let k = 0; const w0 = Date.now();
for (;;){
  if (k % 30 === 29) console.log('frame', k + 1, ((Date.now() - w0) / (k + 1) / 1000).toFixed(2), 's each');
  const t = await p.evaluate(() => window.__round().t) - t0;
  if (t > SECS) break;
  const C = await p.evaluate(() => { const c = window.__round().cubos[0]; return { x: c.x, y: c.y, z: c.z, ground: c.ground }; });
  const want = plan(t, 0, C);
  await p.evaluate((w) => { Object.assign(window.__round().input, w); }, want);
  await pump(EVERY);
  await p.screenshot({ path: join(OUT, 'frames', String(k++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 88 });
}
console.log('frames', k, JSON.stringify(await p.evaluate(() => window.__round().art3d())));
await b.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(OUT, 'frames', '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', join(OUT, 'video.mp4')]);
console.log(join(OUT, 'video.mp4'));
