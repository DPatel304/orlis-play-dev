/* Part 1 of the mock-up's render: the REAL Pop Party, driven by hand as app/tools/pop-party-round-end.mjs does, at 1920x1080.
   Writes (into the frames directory it is given) a picture every 1/30 s from 2 s before the clock hits 0 to the end of the "Finished!" hold, plus bg.jpg
   (the world as it is at the end of the hold, "Finished!" left out: the background the mock blurs) and results-buttons.json (the real results page's
   button row, copied so the mock's buttons are the app's own). Used by render.mjs. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from '../../../app/tools/draw-common.mjs';

export async function realRun({ url, dir, outDir, seed = 1 }){
  const ROUND = 90, FROM = ROUND - 2, HOLD = 2.5;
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
    window.__pump = (frames = 1) => {
      for (let f = 0; f < frames; f++){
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
  /* the lettering can be left out of a picture (the background the mock blurs has none) */
  await p.addInitScript(() => { window.__noFin = false; for (const k of ['fillText', 'strokeText']){ const o = CanvasRenderingContext2D.prototype[k]; CanvasRenderingContext2D.prototype[k] = function (t, ...r){ if (window.__noFin && t === 'Finished!') return; return o.call(this, t, ...r); }; } });
  await p.goto(url + '?game=pop-party&splash=0&fx=0');
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate(({ seed }) => window.__ptm.start({ lineup: '3m', seed, id: 'pop-party' }), { seed });
  for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
  await started;
  const clock = () => p.evaluate(() => window.__round().t);
  const to = async (t) => { for (let g = 0; g < 600; g++){ const left = t - await clock(); if (left <= 0.0001) return; await pump(Math.max(1, Math.min(120, Math.floor(left * 60) - 1))); } };
  await to(FROM); await pump(1);
  let n = 0;
  for (let g = 0; g < 600; g++){
    const t = await clock();
    if (t >= ROUND + HOLD - 0.02) break;
    await p.screenshot({ path: join(dir, 'r' + String(n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92 });
    await pump(2);
  }
  console.log('real frames', n, 'last game time', (await clock()).toFixed(2));
  await p.evaluate(() => { window.__noFin = true; });
  await pump(1);
  await p.screenshot({ path: join(outDir, 'bg.jpg'), type: 'jpeg', quality: 95 });
  await p.evaluate(() => { window.__noFin = false; });
  /* on to the real results page: its button row is copied, so the mock's buttons are the app's own */
  for (let g = 0; g < 400 && (await p.evaluate(() => window.__mode())) !== 'results'; g++) await pump(2);
  await pump(10);
  const row = await p.evaluate(() => { const r = document.querySelector('.btnrow'); const q = r.getBoundingClientRect(); return { html: r.outerHTML, rect: [q.x, q.y, q.width, q.height], screen: document.querySelector('#ui .screen').className, accent: getComputedStyle(document.querySelector('#ui .screen')).getPropertyValue('--accent').trim() }; });
  writeFileSync(join(outDir, 'results-buttons.json'), JSON.stringify(row, null, 1));
  await p.screenshot({ path: join(dir, 'results-real.jpg'), type: 'jpeg', quality: 85 });
  await b.close();
  return n;
}
