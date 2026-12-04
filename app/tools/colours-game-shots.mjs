/* Stills of the games whose objects changed colour when purple left the object colours (decision 0108), in the REAL app (the shell, the HUD), played by the playtest rig's bodies on the page's virtual clock.
   Run once against the code before (a copy of the old app on its own port) and once against the code now; the same seeds and the same times make the same frames.
     cd app && DRAW_URL=http://127.0.0.1:PORT/ node tools/colours-game-shots.mjs --out ../docs/colours-built --prefix after [--only keep-it-up,ninja-course] [--list]
   Each entry of SHOTS is [game id, lineup, [seconds into play, name, optional page code run (async, in the page) just before the picture]...]. The pictures are JPEGs, named <prefix>-<game>-<name>. */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', '../docs/colours-built')), PREFIX = opt('prefix', 'after'), ONLY = opt('only', '') ? opt('only').split(',') : null;
const VW = +opt('w', 1920), VH = +opt('h', 1080);
mkdirSync(OUT, { recursive: true });

/* [game, lineup, [[seconds of play, name]...]] */
export const SHOTS = [
  ['keep-it-up', '3m', [[6, 'a'], [30, 'b']]],
  ['ninja-course', '3m', [[8, 'a'], [20, 'b'], [40, 'c']]],
  /* (the finale's fireworks, put on screen at once: one of each of the game's own firework colours, a little way into their burst) */
  ['rocket-race', '3m', [[10, 'a'], [20, 'fireworks', `const g = window.__round(), { FIREWORK_COLORS } = await import('/src/kit2d/rocket.js'); g.fws = FIREWORK_COLORS.map((name, i) => ({ x: 0.14 + i * 0.18, y: 0.2 + (i % 2) * 0.13, r: 0.13, name, t0: g.t - 0.65 }));`]]]
];
if (argv.includes('--list')){ console.log(SHOTS.map(s => s[0]).join(' ')); process.exit(0); }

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
async function round(id, lineup, shots){
  const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
  await p.addInitScript(`(${VIRTUAL})()`);
  await p.goto(URL + `?game=${id}&splash=0`);
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  await p.evaluate(() => window.__go.toMenu()); await pump(30);
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate(({ lineup, id }) => window.__ptm.start({ lineup, seed: 1, id }), { lineup, id });
  for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
  await started;
  const start = () => p.evaluate(() => { const s = window.__start && window.__start(); return s ? { went: s.went } : null; });
  const tick = async () => { await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); }); await pump(2); };
  for (let g = 0; g < 6000; g++){ const s = await start(); if (!s || s.went) break; await tick(); }
  const clock = () => p.evaluate(() => (window.__round() || {}).t || 0);
  for (const [secs, name, code] of shots){
    for (let g = 0; g < 30000 && (await clock()) < secs; g++) await tick();
    if (code){ await p.evaluate(`(async () => { ${code} })()`); await pump(1); }
    await p.screenshot({ path: join(OUT, `${PREFIX}-${id}-${name}.jpg`), type: 'jpeg', quality: 88 });
    console.log('still', `${PREFIX}-${id}-${name}`, 't', (await clock()).toFixed(1));
  }
  await p.close();
}
for (const [id, lineup, shots] of SHOTS) if (!ONLY || ONLY.includes(id)) await round(id, lineup, shots);
await b.close();
