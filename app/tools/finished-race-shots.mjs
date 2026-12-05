/* A still of "Finished!" in a game that sets its own `over` at the round length (Stack It High, Sky Painter): the race the shell now wins (BACKLOG, round-end.js roundEndFrame).
   The game's own `over` and the shell's clock reach the end in the same frame (the race); the still is "Finished!" (before the fix the round
   went straight to the results). Same virtual-clock page as tools/pop-party-round-end.mjs.
     cd app && npx vite --port 6091 --strictPort &   then
     DRAW_URL=http://127.0.0.1:6091/ node tools/finished-race-shots.mjs [--out ../docs/finished-race] */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, URL } from './draw-common.mjs';
const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', '../docs/finished-race'));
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
for (const id of ['stack-it-high', 'sky-painter']){
  const p2 = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  p2.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
  await p2.addInitScript(`(${VIRTUAL})()`);
  await p2.goto(URL + `?game=${id}&splash=0`);
  const pump2 = (n) => p2.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p2.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump2(5); await p2.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p2.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump2(5); await p2.waitForTimeout(10); }
  await p2.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  p2.evaluate(({ id }) => window.__ptm.start({ lineup: '2m', seed: 1, id }), { id });
  for (let i = 0; i < 4000; i++){ await pump2(2); await p2.waitForTimeout(1); if (await p2.evaluate(() => { const s = window.__start && window.__start(); return !s || s.went; })) break; }
  for (let i = 0; i < 20; i++){ await pump2(30); await p2.evaluate(() => window.__ptm.live(1 / 30)); }
  await p2.evaluate(() => { const r = window.__round(); r.t = window.__game().secs; r.over = true; window.__finish(); });
  const seen = await p2.evaluate(() => !!window.__round().over);
  await pump2(40);                                  /* (a moment into the hold: the stamp is in) */
  const md = await p2.evaluate(() => window.__mode());
  await p2.screenshot({ path: join(OUT, id + '-finished.jpg'), type: 'jpeg', quality: 82 });
  console.log(id, 'game over flag seen:', seen, 'mode:', md);
  await p2.close();
}
await b.close(); process.exit(0);
