/* The end of a Pop Party round (decision 0087): stills of the last ten seconds, "Finished!", the hold and the fade into the results, and a short mp4 of the
   last 14 s through to the results (no sound). The real app, with the page's clock moved by hand (two 60 Hz frames per picture, 30 pictures a second),
   as tools/pop-party-beat-video.mjs does.
     cd app && npx vite --port 6091 --strictPort &   then
     DRAW_URL=http://127.0.0.1:6091/ node tools/pop-party-round-end.mjs [--out ../docs/round-end] [--no-video]
   Needs ffmpeg for the video. The pictures are the game's (balloons, avatars' hands, the meadow): never the camera's. */
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', '../docs/round-end'));
const VIDEO = !argv.includes('--no-video');
const ROUND = 90, VIDEO_FROM = ROUND - 14;
mkdirSync(OUT, { recursive: true });

const VIRTUAL = () => {
  let now = 1000, id = 1; const timers = new Map(); let rafs = [];
  let a = 1; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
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
const b = await launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
await p.addInitScript(`(${VIRTUAL})()`);
/* the results' fade is a real-time animation on #ui; held at its start here, and moved by hand below, so a picture can be taken at any point of it */
await p.addInitScript(() => { const o = Element.prototype.animate; window.__fades = []; Element.prototype.animate = function (k, opt){ const a = o.call(this, k, { ...opt, fill: 'both' }); if (this.id === 'ui'){ a.pause(); a.currentTime = 0; window.__fades.push(a); } return a; }; });
await p.goto(URL + '?game=pop-party&splash=0');          /* (no fx=0: the results page fades in, and that fade is one of the pictures) */
const pump = (n) => p.evaluate((n) => window.__pump(n), n);
for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
const started = p.evaluate(({ seed }) => window.__ptm.start({ lineup: '2m', seed, id: 'pop-party' }), { seed: +opt('seed', 1) });
for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
await started;
const clock = () => p.evaluate(() => window.__round().t);
const mode = () => p.evaluate(() => window.__mode());
const to = async (t) => {
  for (let guard = 0; guard < 600; guard++){
    const left = t - await clock();
    if (left <= 0.0001) return;
    await pump(Math.max(1, Math.min(120, Math.floor(left * 60) - 1)));
  }
};
const shot = async (name) => { await p.screenshot({ path: join(OUT, name + '.jpg'), type: 'jpeg', quality: 80 }); console.log('still', name, 'game time', (await clock()).toFixed(2), 'mode', await mode()); };

/* one run from 14 s left to the results: a picture every 1/30 s (kept for the video), and a still at each moment asked for */
await to(VIDEO_FROM); await pump(1);
const dir = mkdtempSync(join(tmpdir(), 'pp-end-'));
const stills = [[ROUND - 12, '1-twelve-seconds-left'], [ROUND - 9.4, '2-nine-seconds-left'], [ROUND - 3.2, '3-three-seconds-left'], [ROUND + 0.28, '4-finished-balloons-pop'], [ROUND + 2.0, '5-hold-two-seconds-in']];
let n = 0, fadeT = null, fadeShot = false;
for (let guard = 0; guard < 60 * 60; guard++){
  const t = await clock(), m = await mode();
  /* the results page's fade is a real-time animation; the page's clock is the virtual one, so it is set by hand to where it would be */
  if (m === 'results'){
    fadeT = fadeT == null ? 0 : fadeT + 1000 / 30;
    await p.evaluate((ms) => { for (const an of window.__fades) { try { an.currentTime = ms; } catch {} } }, fadeT);
  }
  if (VIDEO) await p.screenshot({ path: join(dir, 'f' + String(n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 86 });
  if (stills.length && t >= stills[0][0]){ await shot(stills.shift()[1]); }
  if (m === 'results' && !fadeShot && fadeT >= 100){ fadeShot = true; await shot('6-fade-into-results'); }
  if (m === 'results' && fadeT >= 1000 / 30 * 45) break;      /* a second and a half of the results, the fade first */
  await pump(2);
}
console.log('fade animations seen:', await p.evaluate(() => window.__fades.length));
await b.close();
if (VIDEO){
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(dir, 'f%05d.jpg'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(OUT, 'pop-party-ending.mp4')]);
  console.log('wrote', join(OUT, 'pop-party-ending.mp4'), n, 'frames');
}
rmSync(dir, { recursive: true, force: true });
