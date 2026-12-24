/* Stills for the catchables recolour (decision 0111 item 4): a balloon animal walking in Pop Party (dog, giraffe, elephant) and a Create game with the balloon prop, each at pixel ratio 1 and 2.
     PORT=6451 node tools/catchables-recolour-shots.mjs --phase before|after [--out ../docs/catchables-recolour]
   Capture only, changes no app code. It runs on any checkout: an animal is coloured by its colour name when it has one, by its old hue when it has not. */
import { spawn } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(process.env.APP || here, process.env.APP ? '.' : '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const PHASE = opt('phase', 'after');
const OUT = resolve(opt('out', join(app, '..', 'docs', 'catchables-recolour')));
const VPORT = Number(process.env.PORT || 6451), BASE = `http://127.0.0.1:${VPORT}/`, sleep = (ms) => new Promise(r => setTimeout(r, ms));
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

const OLD_HUE = { dog: 215, giraffe: 42, elephant: 205 }, NEW_COLOUR = { dog: 'thing.scarlet', giraffe: 'thing.orange', elephant: 'thing.teal' };
for (const [dpr, vw, vh] of [[1, 1920, 1080], [2, 1280, 720]]){
  const s = await session('pop-party', '2m', dpr, vw, vh, 60, ['sky', 'pink']);
  for (const kind of ['dog', 'giraffe', 'elephant']){
    await s.p.evaluate(({ kind, OLD_HUE, NEW_COLOUR }) => { const r = window.__round(); r.balloons = []; r.fx = []; r.animal = null; r._animal(kind);
      const an = r.animal;
      Object.assign(an, { x: 0.5, dir: 1, age: 1.2 });
      if ('hue' in an) an.hue = OLD_HUE[kind]; else an.colour = NEW_COLOUR[kind];
      an.y = an.y0; }, { kind, OLD_HUE, NEW_COLOUR });
    await s.pump(2);
    await s.p.screenshot({ path: join(OUT, `animal-${kind}-${PHASE}-dpr${dpr}.jpg`), type: 'jpeg', quality: 88, clip: { x: vw * 0.2, y: vh * 0.3, width: vw * 0.6, height: vh * 0.6 } });
    console.log('wrote', `animal-${kind}-${PHASE}-dpr${dpr}.jpg`);
  }
  await s.p.close();
}
/* a Create game with the balloon prop: the builder's own preview, balloons to catch, at 960 x 540 CSS pixels */
for (const dpr of [1, 2]){
  const p = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: dpr });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
  await p.goto(BASE + '?splash=0'); await p.waitForTimeout(500);
  await p.evaluate(async (dpr) => {
    document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#000';
    const { livePreview } = await import('/src/create/preview.js');
    const cv = document.createElement('canvas'); cv.width = 960 * dpr; cv.height = 540 * dpr; cv.style.cssText = 'width:960px;height:540px;display:block'; document.body.appendChild(cv);
    const pv = livePreview(); pv.set({ things: [{ id: 'balloon', job: 'collect' }], where: 'meadow', speed: 3, many: 5, size: 3, minutes: 1, mode: 'together', golden: false, bomb: false });
    for (let i = 0; i < 90; i++) pv.step(1 / 30, 960, 540);
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, 960, 540); pv.round.draw(c, 960, 540);
  }, dpr);
  await p.screenshot({ path: join(OUT, `create-balloons-${PHASE}-dpr${dpr}.jpg`), type: 'jpeg', quality: 88 });
  console.log('wrote', `create-balloons-${PHASE}-dpr${dpr}.jpg`);
  await p.close();
}
await b.close();
process.exit(0);
