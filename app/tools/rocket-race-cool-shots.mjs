/* Rocket Race, "cool the engines": stills and a clip of one heat - freeze - cool cycle (capture only: changes no app code).
     PORT=6411 node tools/rocket-race-cool-shots.mjs [--dpr 1|2] [--out dir] [--size 960x540] [--freeze 0] [--video]
   Two players (the rig's bodies): the LEFT one (blue) keeps waving through the freeze, the RIGHT one (green) holds still. The real app on a page whose clock
   is moved by hand (as round-capture.mjs). Stills: heating (1.6 s, 0.8 s and 0.1 s before FREEZE!), the freeze at 0.6 s, 1.4 s and 3.0 s, and back to racing 1.6 s after.
   --video also keeps a frame every 1/15 s from 3 s before the freeze to 2.5 s after it (frames-NNNN.jpg, for ffmpeg). */
import { spawn } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, rmSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', '/tmp/rr-cool')), [VW, VH] = String(opt('size', '960x540')).split('x').map(Number), VPORT = Number(process.env.PORT || 6411);
const FREEZE = +opt('freeze', 0), VIDEO = argv.includes('--video');
const BASE = `http://127.0.0.1:${VPORT}/`, sleep = (ms) => new Promise(r => setTimeout(r, ms));
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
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
const b = await launch(), p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +opt('dpr', 1) });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
await p.addInitScript(`(${VIRTUAL})()`);
await p.goto(BASE + '?game=rocket-race&splash=0');
const pump = (n) => p.evaluate((n) => window.__pump(n), n);
for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); window.__rig = await import('/tools/playtest/rig.mjs'); });
const started = p.evaluate(() => window.__ptm.start({ lineup: '2m', seed: 1, id: 'rocket-race' }));
let done = false; started.then(() => { done = true; });
for (let i = 0; i < 2000 && !done; i++){ await pump(2); await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); }); await p.waitForTimeout(1); }
await started;
/* the bodies: the rig's Rocket Race brain, except that seat 0 keeps waving in the freeze and seat 1 holds perfectly still */
await p.evaluate(() => {
  const brain = window.__rig.BRAINS['rocket-race'];
  window.__ptm.setBrain({ act(ctx, person, now, dt){
    const g = ctx.inst, st = g.stage || { kind: 'countdown' };
    if (st.kind === 'freeze' && person.idx === 0) return brain.act({ ...ctx, inst: { stage: { kind: 'spurt', move: 'arms' } } }, person, now, dt);
    if (st.kind === 'freeze') person.mem.nextTwitch = now + 1e9;
    return brain.act(ctx, person, now, dt);
  } });
});
const times = await p.evaluate(async () => { const m = await import('/src/games/rocket-race.js'); return { f: m.FREEZES.map(x => [x.t0, x.t1]) }; });
const [F0, F1] = times.f[FREEZE];
const stills = [['heat-1-start', F0 - 1.6], ['heat-2-building', F0 - 0.8], ['heat-3-redhot', F0 - 0.1], ['freeze-1-both-hot', F0 + 0.5], ['freeze-2-green-cools-puff', F0 + 1.45], ['freeze-3-green-cool-blue-hot', F0 + 2.6], ['freeze-4-end', F0 + 3.8], ['back-to-racing', F1 + 1.6]];
let si = 0, vi = 0, nextV = F0 - 3;
for (let g = 0; g < 40000 && si < stills.length; g++){
  await pump(2);
  const t = await p.evaluate(() => { const r = window.__round(); const s = window.__start && window.__start(); if (!s || !s.went){ /* waiting */ } return r ? r.t : -1; });
  if (VIDEO && t >= nextV && t < F0 + 2.5){ await p.screenshot({ path: join(OUT, `frames-${String(vi++).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 80 }); nextV += 1 / 15; }
  if (argv.includes('--debug') && t >= F0 && t < F1 && g % 15 === 0) console.log(t.toFixed(2), await p.evaluate(() => { const r = window.__round(); return JSON.stringify({ heat: r.heat.slice(0, 2).map(h => +h.toFixed(2)), any: r.mv.slice(0, 2).map(m => +m.any.toFixed(2)), sput: r.sput.slice(0, 2) }); }));
  if (t >= stills[si][1]){ await p.screenshot({ path: join(OUT, `${stills[si][0]}-t${t.toFixed(2)}.png`) }); si++; }
  await p.waitForTimeout(1);
}
const heat = await p.evaluate(() => window.__round().heat.slice(0, 2));
console.log('stills', si, 'video frames', vi, 'heat at the end', heat, OUT);
await b.close(); process.exit(0);
