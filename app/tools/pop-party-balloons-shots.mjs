/* Pop Party balloon look options: stills of the real game mid-round, one set per option (capture only: changes no app code).
     PORT=6411 node tools/pop-party-balloons-shots.mjs [--out docs/pop-party-balloons]
   The real app on a page whose clock is moved by hand (as round-capture.mjs); two players are played to 38 s, then the round is frozen, the sky is laid out by hand
   (tools/pop-party-balloons-lab.js) and each option replaces the balloon drawing on that one instance. Writes, per option X: X-main.png (blue + pink hands), X-alt.png
   (yellow + green hands), X-closeup.png (a crop of balloons next to the orbs, 2.5x), X-specials.png (the giant and the rainbow balloons); then the contact sheet. */
import { spawn } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', join(app, '..', 'docs', 'pop-party-balloons')));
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
const b = await launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
await p.addInitScript(`(${VIRTUAL})()`);
await p.goto(BASE + '?game=pop-party&splash=0');
const pump = (n) => p.evaluate((n) => window.__pump(n), n);
for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
const started = p.evaluate(() => window.__ptm.start({ lineup: '2m', seed: 1, id: 'pop-party' }));
let done = false; started.then(() => { done = true; });
for (let i = 0; i < 4000 && !done; i++){
  await pump(2); await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); });
  await p.waitForTimeout(1);
}
await started;
await p.evaluate(async () => { window.__lab = await import('/tools/pop-party-balloons-lab.js'); });
/* through How to play and Ready / Set / GO */
for (let g = 0; g < 6000; g++){
  await pump(2);
  const going = await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went){ window.__ptm.live(1 / 30); return false; } return true; });
  if (going && await p.evaluate(() => window.__round().t > 0.2)) break;
}
/* play on to 38 s of the round (steps only, no drawing), then freeze */
await p.evaluate(() => window.__ptm.ff(38 - window.__round().t));
await p.evaluate(() => { const r = window.__round(); r.step = () => {}; });
await pump(300);   /* (the orbs ease to rest on their hands, and GO! leaves) */

const frame = async (file) => { await pump(3); await p.screenshot({ path: join(OUT, file), type: 'png' }); };
const setup = (key, names, specials) => p.evaluate(({ key, names, specials }) => {
  const L = window.__lab, r = window.__round();
  if (!window.__saved){ window.__saved = L.orbs(r); }
  L.colours(names);
  for (const e of r.avatars.feel.orbs.values()) e.col = window.__pc[e.who] || e.col;
  const hands = [];
  for (const who of [0, 1]){ const mine = window.__saved.filter(o => o.who === who).sort((a, b2) => a.y - b2.y)[0]; if (mine) hands.push(mine); }
  /* hands drawn where they were when the round froze; the balloon sets are laid out once per scene */
  window.__hands = hands;
  if (!specials && !window.__laid){ L.layout(r, hands, false); window.__laid = r.balloons; }
  if (specials){ if (!window.__specials) { const keep = r.balloons; L.layout(r, hands, true); window.__specials = r.balloons; r.balloons = keep; } r.balloons = window.__specials; }
  else r.balloons = window.__laid;
  L.install(r, key);
  return hands;
}, { key, names, specials });
await p.evaluate(async () => { window.__pc = (await import('/src/tracking/pose-shared.js')).PLAYER_COLORS; });
const crop = async (file, hands) => {
  const data = await p.evaluate(({ hands }) => {
    const s = document.getElementById('stage'), k = s.width / innerWidth, W = innerWidth, H = innerHeight;
    const h = hands[0] || { x: 0.35, y: 0.6 }, h2 = hands[1] || h;
    const cx = (h.x + h2.x) / 2 * W, cy = (h.y + h2.y) / 2 * H;
    const w = 640, ht = 360, x0 = Math.max(0, Math.min(W - w, cx - w / 2)), y0 = Math.max(0, Math.min(H - ht, cy - ht / 2));
    const o = document.createElement('canvas'); o.width = w * 2.5; o.height = ht * 2.5; const c = o.getContext('2d'); c.imageSmoothingQuality = 'high';
    c.drawImage(s, x0 * k, y0 * k, w * k, ht * k, 0, 0, o.width, o.height);
    return o.toDataURL('image/png');
  }, { hands });
  writeFileSync(join(OUT, file), Buffer.from(data.split(',')[1], 'base64'));
};
for (const key of ['A', 'B', 'C', 'D']){
  let hands = await setup(key, ['sky', 'pink'], false); await frame(`${key}-main.png`);
  await crop(`${key}-closeup.png`, hands);
  hands = await setup(key, ['yellow', 'green'], false); await frame(`${key}-alt.png`);
  await crop(`${key}-closeup-alt.png`, hands);
  await setup(key, ['sky', 'pink'], true); await frame(`${key}-specials.png`);
}
console.log(JSON.stringify(await p.evaluate(() => window.__hands)));
await b.close();

/* the contact sheet: the four mains (blue + pink) and the four alts side by side, with names */
const b2 = await launch(), q = await b2.newPage({ viewport: { width: 1920, height: 1080 } });
const img = (f) => 'data:image/png;base64,' + readFileSync(join(OUT, f)).toString('base64');
const names = { A: 'A. Three rich colours', B: 'B. Object colours with patterns', C: 'C. Party: cream and foil', D: 'D. Five colours' };
const cell = (k, v) => `<figure><img src="${img(`${k}-${v}.png`)}"><figcaption>${names[k]}${v === 'alt' ? ' (yellow + green hands)' : v === 'specials' ? ' (giant and rainbow)' : ''}</figcaption></figure>`;
const sheet = (v) => `<style>body{margin:0;background:#2f2b45;font:600 22px system-ui;color:#fff}main{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px}figure{margin:0}img{width:100%;display:block;border-radius:6px}figcaption{padding:4px 0 2px}</style><main>${['A', 'B', 'C', 'D'].map(k => cell(k, v)).join('')}</main>`;
for (const v of ['main', 'alt', 'specials']){
  await q.setContent(sheet(v)); await q.waitForTimeout(300);
  await q.screenshot({ path: join(OUT, `contact-sheet-${v}.png`), fullPage: true });
}
await b2.close();
console.log('done', OUT);
process.exit(0);
