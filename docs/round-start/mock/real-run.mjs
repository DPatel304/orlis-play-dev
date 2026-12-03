/* Part 1 of the start mock-up's render: the REAL Pop Party, driven by hand as docs/round-end/mock/real-run.mjs does (virtual clock, seeded, 1920x1080), from the
   first moment of play. Writes a picture every 1/30 s of the first `frames`/30 seconds of play into `dir`, with the move card and the hint words switched off (the
   new start shows them on the "How to play" screen only, so nothing is over the play after GO) and the world's own clock moved on by `offset` seconds, so the clouds
   carry on from where the blurred world behind "How to play" left them (the mock drives a Scene of its own up to `offset` first). Used by render.mjs. */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from '../../../app/tools/draw-common.mjs';

export async function realRun({ url, dir, offset, frames = 96, seed = 4 }){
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
  await p.goto(url + '?game=pop-party&splash=0&fx=0');
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  /* every round Pop Party makes from now on has no move card and no hint words, and its scene's clock runs on from `offset` (set at the first picture, below) */
  await p.evaluate(async (offset) => {
    window.__ptm = await import('/tools/playtest/page.mjs');
    const g = (await import('/src/games/index.js')).byId('pop-party'), make = g.create.bind(g);
    window.__t0 = null;
    g.create = (...a) => {
      const inst = make(...a);
      inst.card = () => null;
      const h = inst.hud.bind(inst); inst.hud = () => ({ ...h(), words: null });
      const st = inst.scene.step.bind(inst.scene); inst.scene.step = (dt, s) => st(dt, { ...s, t: window.__t0 === null ? s.t : s.t - window.__t0 + offset });
      return inst;
    };
  }, offset);
  const started = p.evaluate(({ seed }) => window.__ptm.start({ lineup: '3m', seed, id: 'pop-party' }), { seed });
  for (let i = 0; i < 4000; i++){ await pump(1); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
  await started;
  await p.evaluate(() => { window.__t0 = window.__round().t; });
  await pump(1);
  console.log('round time at the first picture', (await p.evaluate(() => window.__round().t)).toFixed(3));
  for (let n = 0; n < frames; n++){
    await p.screenshot({ path: join(dir, 'r' + String(n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92 });
    await pump(2);
  }
  console.log('real frames', frames, 'last game time', (await p.evaluate(() => window.__round().t)).toFixed(2));
  await b.close();
  return frames;
}
