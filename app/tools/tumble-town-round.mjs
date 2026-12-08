/* Tumble Town's round video frames (a copy of tumble-town-stills.mjs that takes a picture every `step` steps of 1/30 s, from the start of the round to a moment after the results begin; ffmpeg joins them):
     PORT=6411 node tools/tumble-town-round.mjs <lineup e.g. 1c> [--out dir] [--size 960x540] [--dpr 1] [--step 1] [--quality 80] [--stills 30,60]  (stills: extra full-quality pictures at these round times)
   (Original header, of the stills tool:) Tumble Town's stills: a copy of big-swing-stills.mjs for tumble-town (round-capture.mjs's page, rig bodies and transform check, pictures only at the times asked for).
     PORT=6411 node tools/tumble-town-stills.mjs <lineup e.g. 1c|2m|4m> --at 3.1,12,33.4,52 [--out dir] [--size 1280x720] [--dpr 2] [--results]
   --results also takes pictures in the results stage. (Original header:)
   A whole round of any live game, captured frame by frame (capture only: changes no app code), to look for pictures drawn inside pictures.
     PORT=6411 node tools/round-capture.mjs <game-id> <lineup e.g. 1m|4m> [--every 0.5] [--out dir] [--size 960x540] [--dpr 2]
   --dpr 1.25|1.5|2 is the pixel ratio of the page (most Windows TVs and laptops: 125-200 %; a drawing bug that only shows there hid for months). With any dpr the run also checks, after every pumped frame,
   that the shell's canvas transform is still the pixel-ratio scale the shell set (canvas pixels / css pixels): a draw that leaves it changed (the Rocket Race picture-in-picture) is counted and the exit code is 2.
   The real app (vite) on a page whose clock is moved by hand; the tools/playtest bodies stand in for the children (the game's own brain).
   One jpeg every `every` seconds of play, a denser run through the start, "Finished!" and the results stage, and one whenever the mode or stage changes. */
import { spawn } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const ID = 'tumble-town', [LINEUP] = argv.filter((a, i) => !a.startsWith('--') && !(argv[i - 1] || "").startsWith("--"));
const ATS = String(opt('at', '')).split(',').filter(Boolean).map(Number).sort((a, b) => a - b), RESULTS = argv.includes('--results');
const EVERY = +opt('every', 0.5), OUT = resolve(opt('out', '/tmp/rr-capture/' + ID + '-' + LINEUP));
const [VW, VH] = String(opt('size', '960x540')).split('x').map(Number), VPORT = Number(process.env.PORT || 6411);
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
await p.goto(BASE + `?game=${ID}&splash=0`);
const pump = (n) => p.evaluate((n) => window.__pump(n), n);
for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
const started = p.evaluate(({ lineup, id }) => window.__ptm.start({ lineup, seed: 1, id }), { lineup: LINEUP, id: ID });
let done = false; started.then(() => { done = true; });
let n = 0; const log = []; let drift = 0, driftAt = null;
const checkT = async (where) => { const r = await p.evaluate(() => { const s = document.getElementById('stage'), t = s.getContext('2d').getTransform(), k = s.width / innerWidth; return { ok: Math.abs(t.a - k) < 1e-6 && Math.abs(t.d - k) < 1e-6 && !t.b && !t.c && !t.e && !t.f, t: [t.a, t.b, t.c, t.d, t.e, t.f].map(v => +v.toFixed(3)), k: +k.toFixed(3) }; }); if (!r.ok){ drift++; if (!driftAt){ driftAt = where + ' transform ' + r.t + ' expected scale ' + r.k; console.log('TRANSFORM DRIFT', driftAt); } } };
const shot = async (label) => {
  const t = await p.evaluate(() => { const r = window.__round && window.__round(); return r ? +(r.t || 0).toFixed(2) : -1; });
  const name = `${String(n).padStart(4, '0')}-${label}-t${t}.jpg`; await p.screenshot({ path: join(OUT, name), type: 'jpeg', quality: 78 }); log.push(name); n++;
};
for (let i = 0; i < 4000 && !done; i++){
  await pump(2); await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); });
  if (i % 20 === 0) await checkT('start frame ' + i);
  await p.waitForTimeout(1);
}
await started;

const STEP = Math.max(1, Math.round(+opt('every', 1))), Q = +opt('quality', 80), STILLS = String(opt('stills', '')).split(',').filter(Boolean).map(Number).sort((a, b) => a - b);
let frame = 0, k = 0, tail = 0, last = '';
for (let g = 0; g < 200000; g++){
  await pump(2);
  const S = await p.evaluate(() => {
    const r = window.__round(), md = window.__mode(), s = window.__start && window.__start();
    if ((!s || !s.went) || md === 'results') window.__ptm.live(1 / 30);
    return { starting: !!(s && !s.went), t: r ? r.t : -1, md, over: !!(r && r.over), ph: r && r.phase ? r.phase() : '' };
  });
  if (g % 20 === 0) await checkT('game frame ' + g + ' t=' + S.t + ' mode ' + S.md);
  if (S.starting) continue;
  if (S.md !== 'play' && S.md !== 'results') break;
  if (S.ph !== last){ last = S.ph; console.log('t', S.t.toFixed(1), S.ph); }
  if (k++ % STEP === 0){ await p.screenshot({ path: join(OUT, `f${String(frame++).padStart(6, '0')}.jpg`), type: 'jpeg', quality: Q }); }
  if (STILLS.length && S.t >= STILLS[0]){ await p.screenshot({ path: join(OUT, `still-t${STILLS[0]}.png`), type: 'png' }); STILLS.shift(); }
  if (S.md === 'results'){ tail++; if (tail > 60) break; }
}
writeFileSync(join(OUT, 'log.json'), JSON.stringify({ frames: frame, drift }, null, 1));
console.log('frames', frame, OUT, 'transform drift frames', drift);
await b.close(); process.exit(drift ? 2 : 0);
