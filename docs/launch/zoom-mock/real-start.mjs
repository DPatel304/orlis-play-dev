/* The REAL start of a round (decision 0091) for the zoom mock-up: Pop Party with three scripted players through How to play, Ready... Set... GO! and the first seconds of play, a picture
   every 1/30 s into `dir` (r00000.jpg ...), exactly as app/tools/round-start-shots.mjs drives it (the page's clock moved by hand, seeded, 1920x1080, scripted bodies from tools/playtest).
   One difference: the game's NAME is blanked for this run (the shell draws `game.name` over the world, so it is simply not drawn), because the mock draws the name itself, so that the
   cover's title can travel to the place where the name lands. Everything else (the world, the move card, the line, the avatars, Ready, Set, GO!, the play) is the app's own.
   Used by render.mjs. Returns { frames, goAt } (goAt: the start's own time at GO, from the first picture). */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from '../../../app/tools/draw-common.mjs';

export async function realStart({ url, dir, playSecs = 2.2, seed = 1 }){
  mkdirSync(dir, { recursive: true });
  const VIRTUAL = () => {
    let now = 1000, id = 1; const timers = new Map(); let rafs = [];
    let a = 1; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    performance.now = () => now; Date.now = () => 1.7e12 + now;
    window.setTimeout = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(0, +ms || 0), r, every: 0 }); return i; };
    window.setInterval = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(1, +ms || 0), r, every: Math.max(1, +ms || 0) }); return i; };
    window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
    window.requestAnimationFrame = (cb) => { const i = id++; rafs.push([i, cb]); return i; };
    window.cancelAnimationFrame = (i) => { rafs = rafs.filter(r => r[0] !== i); };
    window.__pump = (n = 1) => {
      for (let f = 0; f < n; f++){
        now += 1000 / 60;
        for (;;){ let best = null, bi = 0; for (const [i, t] of timers) if (t.at <= now && (!best || t.at < best.at || (t.at === best.at && i < bi))){ best = t; bi = i; } if (!best) break; if (best.every) best.at += best.every; else timers.delete(bi); try { best.fn(...best.r); } catch (e) { console.error(e); } }
        const run = rafs; rafs = []; for (const [, cb] of run){ try { cb(now); } catch (e) { console.error(e); } }
      }
    };
  };
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
  await p.addInitScript(`(${VIRTUAL})()`);
  await p.goto(url + '?game=pop-party&splash=0');
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  await p.evaluate(() => window.__go.toMenu()); await pump(30);                       /* (the address started the game once: back to Home so the rig's start is the only one) */
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); (await import('/src/games/index.js')).byId('pop-party').name = ''; });
  const started = p.evaluate(({ seed }) => window.__ptm.start({ lineup: '3m', seed, id: 'pop-party' }), { seed });
  for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
  await started;
  const start = () => p.evaluate(() => { const s = window.__start && window.__start(); return s ? { t: s.t, go: s.times.go, ready: s.times.ready, went: s.went } : null; });
  const clock = () => p.evaluate(() => window.__round().t);
  let n = 0, first = null, goAt = null;
  for (let g = 0; g < 6000; g++){
    const s = await start(), t = await clock();
    if (first === null && s) first = s.t;
    if (s && goAt === null) goAt = s.go;
    if (t >= playSecs) break;
    if (first === null){ await pump(2); continue; }                                     /* (before the start exists) */
    await p.screenshot({ path: join(dir, 'r' + String(n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92 });
    await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); });
    await pump(2);
  }
  console.log('real start frames', n, 'first start time', first && first.toFixed(3), 'GO at', goAt, 'game clock at the end', (await clock()).toFixed(2));
  await b.close();
  return { frames: n, first, goAt };
}
