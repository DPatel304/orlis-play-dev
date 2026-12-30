/* Stills of the real, built Pop Party and Stack It High (decision 0111: patterned balloons and blocks; capture only, changes no app code).
     PORT=6411 node tools/pop-party-built-shots.mjs [--out docs/pop-party-balloons/built]
   The real app on a page whose clock is moved by hand (as round-capture.mjs): the game is played with the tools/playtest bodies to a time, then frozen and photographed. Writes JPGs:
   pop-2p (blue + pink hands) and pop-4p at pixel ratio 1, pop-2p-dpr2 at pixel ratio 2, pop-giant, pop-rainbow, pop-pop (a pop close-up), stack-2p, and the two covers. */
import { spawn } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', join(app, '..', 'docs', 'pop-party-balloons', 'built')));
const VPORT = Number(process.env.PORT || 6411), BASE = `http://127.0.0.1:${VPORT}/`, sleep = (ms) => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
let vite = null;
try { if (!(await fetch(BASE)).ok) throw 0; } catch (e) {
  vite = spawn('npx', ['vite', '--port', String(VPORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
  for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch (e2) { /* not up */ } if (i > 120) throw new Error('vite did not start'); await sleep(500); }
}
process.on('exit', () => { if (vite) try { process.kill(-vite.pid); } catch (e) { /* gone */ } });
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
/* a page with the game played to `at` seconds of the round, then frozen */
async function session(id, lineup, dpr, vw, vh, at, names){
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
  await p.addInitScript(`(${VIRTUAL})()`);
  await p.goto(BASE + `?game=${id}&splash=0`);
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate(({ lineup, id }) => window.__ptm.start({ lineup, seed: 1, id }), { lineup, id });
  let done = false; started.then(() => { done = true; });
  for (let i = 0; i < 4000 && !done; i++){ await pump(2); await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); }); await p.waitForTimeout(1); }
  await started;
  for (let g = 0; g < 6000; g++){
    await pump(2);
    const going = await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went){ window.__ptm.live(1 / 30); return false; } return true; });
    if (going && await p.evaluate(() => window.__round().t > 0.2)) break;
  }
  await p.evaluate((at) => window.__ptm.ff(at - window.__round().t), at);
  await p.evaluate(() => { const r = window.__round(); r.step = () => {}; });
  if (names) await p.evaluate(async (names) => {
    const pcm = await import('/src/tracking/player-colours.js'), ps = await import('/src/tracking/pose-shared.js'), r = window.__round();
    pcm.setPlayerColours(names); for (const e of r.avatars.feel.orbs.values()) e.col = ps.PLAYER_COLORS[e.who] || e.col;
  }, names);
  await pump(300);
  return { p, pump };
}
/* a busy moment: the game's own balloons (random looks and sizes, as the round makes them) spread over the sky, so a still always has some */
const busy = (s) => s.p.evaluate(() => { const r = window.__round(); const out = [];
  [[0.08, 0.2], [0.2, 0.12], [0.33, 0.3], [0.46, 0.14], [0.58, 0.28], [0.71, 0.12], [0.84, 0.26], [0.93, 0.1], [0.14, 0.45], [0.27, 0.62], [0.52, 0.5], [0.66, 0.58], [0.8, 0.5], [0.92, 0.42], [0.1, 0.72], [0.4, 0.78], [0.74, 0.82], [0.9, 0.74], [0.6, 0.75], [0.04, 0.55]].forEach(([x, y], i) => {
    const b = r._make(x); Object.assign(b, { x, y, r: [0.052, 0.063, 0.074, 0.09][i % 4] + (i % 3) * 0.004, tilt: 0, age: 1, giant: false, kind: i === 10 ? 'rainbow' : 'normal', worth: 1, str: [] }); out.push(b); });
  r.balloons = out; });
const shot = async (s, file) => { await s.pump(3); await s.p.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 86 }); console.log('wrote', file); };

/* Pop Party: two players (blue + pink hands) and four, pixel ratio 1; two players at pixel ratio 2 */
let s = await session('pop-party', '2m', 1, 1920, 1080, 60, ['sky', 'pink']);
await busy(s);
await shot(s, 'pop-2p.jpg');
/* the giant balloon, up and whole */
await s.p.evaluate(() => { const r = window.__round(), g = r._giant(); g.x = 0.5; g.y = 0.55; g.age = 1; g.str = []; r.balloons = [g, ...r.balloons.filter(b => Math.hypot(b.x - 0.5, b.y - 0.55) > 0.5)]; });
await shot(s, 'pop-giant.jpg');
/* the rainbow balloon, and a few around it */
await s.p.evaluate(() => { const r = window.__round(), mk = (x, y, rr, extra) => { const b = r._make(x); Object.assign(b, { x, y, r: rr, tilt: 0, age: 1, giant: false, str: [] }, extra); return b; };
  r.balloons = [mk(0.5, 0.45, 0.13, { kind: 'rainbow', worth: 5 }), mk(0.25, 0.3, 0.09), mk(0.75, 0.35, 0.1), mk(0.3, 0.65, 0.07), mk(0.7, 0.68, 0.08), mk(0.12, 0.5, 0.05), mk(0.88, 0.55, 0.05)]; });
await shot(s, 'pop-rainbow.jpg');
/* a pop close-up: a balloon bursting, a moment after the hit */
await s.p.evaluate(() => { const r = window.__round(), W = innerWidth, H = innerHeight;
  const mk = (x, y, rr, look) => { const b = r._make(x); Object.assign(b, { x, y, r: rr, tilt: 0, age: 1, giant: false, str: [], look }); return b; };
  const hit = mk(0.5, 0.5, 0.11, { c: 3, p: 'stripes', c2: 0 });
  r.balloons = [hit, mk(0.33, 0.45, 0.085, { c: 1, p: 'hearts', c2: 0 }), mk(0.68, 0.5, 0.09, { c: 0, p: 'dots', c2: 1 }), mk(0.42, 0.74, 0.07, { c: 2, p: 'cap', c2: 0 }), mk(0.6, 0.27, 0.07, { c: 1, p: 'stars', c2: 0 }), mk(0.22, 0.68, 0.065, { c: 3, p: 'band', c2: 0 })];
  r._hit(hit, 0, W, H); r.balloons = r.balloons.filter(b => !b.dead); for (let i = 0; i < 6; i++) r._stepFx(1 / 60, H); });
await shot(s, 'pop-pop.jpg');
await s.p.close();
s = await session('pop-party', '4m', 1, 1920, 1080, 60, null);
await busy(s);
await shot(s, 'pop-4p.jpg'); await s.p.close();
s = await session('pop-party', '2m', 2, 1280, 720, 60, ['sky', 'pink']);
await busy(s);
await shot(s, 'pop-2p-dpr2.jpg'); await s.p.close();

/* Stack It High mid-round */
s = await session('stack-it-high', '2m', 1, 1920, 1080, 70, null);
await shot(s, 'stack-2p.jpg');
/* the covers, as the Home screen makes them (960 x 600) */
const cover = async (id, file) => {
  const data = await s.p.evaluate(async (id) => { const { drawCover: makeCover, liveArt } = await import('/src/toolbox/covers.js'); await liveArt(id); const cv = makeCover({ id, name: id === 'pop-party' ? 'Pop Party' : 'Stack It High' }, {}); return cv ? cv.cover.toDataURL('image/jpeg', 0.9) : null; }, id);
  if (!data){ console.log('no cover for', id); return; }
  writeFileSync(join(OUT, file), Buffer.from(data.split(',')[1], 'base64')); console.log('wrote', file);
};
await cover('pop-party', 'cover-pop-party.jpg');
await cover('stack-it-high', 'cover-stack-it-high.jpg');
await s.p.close();
await b.close();
process.exit(0);
