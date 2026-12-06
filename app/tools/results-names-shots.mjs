/* Mockup stills for "how should names look on the results stands" (docs/results-names/): the REAL results stage (decision 0088) and the REAL How to play screen,
   with the crew's names set from outside the app, in the page, by this tool only (no app code changes; the shipped behaviour is untouched).
   The four options: a (no names), b (only the picked profile is named), c (everyone picked, matched by where they stand), d (colour is the name: a guest is unlabelled).
   A blank name is a single space: the stage then draws nothing under the stand.
     cd app && npx vite --port 6453 --strictPort &   then
     DRAW_URL=http://127.0.0.1:6453/ node tools/results-names-shots.mjs [--out ../docs/results-names] [--dpr 1|2] [--only a,b,c,d] */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2), opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', '../docs/results-names')), DPR = +opt('dpr', 1), ONLY = opt('only', 'a,b,c,d').split(',');
mkdirSync(OUT, { recursive: true });
const SUF = DPR === 1 ? '' : '@' + DPR + 'x';
/* the names each option sets, by seat (left to right), and the band colours (the same in every option so the stills compare) */
const COLOURS = ['sky', 'green', 'yellow'];
const OPTIONS = {
  a: { file: 'a-colour-only', names: [' ', ' ', ' '] },
  b: { file: 'b-names-where-known', names: ['Maya', ' ', ' '] },
  c: { file: 'c-pick-everyone', names: ['Maya', 'Leo', 'Ava'], howto: true },
  d: { file: 'd-colour-is-the-name', names: ['Maya', 'Leo', ' '] }
};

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

/* the built stills (colour only, option A): the real reveal of a game, by case; a tie is the stage itself drawn on a canvas (a tie cannot be steered in a real game) */
const CASES = {
  winner: { id: 'pop-party', lineup: '3m' }, team: { tie: true, team: true }, solo: { id: 'pop-party', lineup: '1c' }, tie: { tie: true }
};
const CASE = opt('case', null);

async function tieStill(team){
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DPR });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
  await p.goto(URL + '?splash=0');
  await p.evaluate(async (team) => {
    const m = await import('/src/games/results-stage.js');
    const kid = (seat, name, color, value) => ({ seat, name, look: { colour: 'sky' }, color, value });
    const plan = team ? m.planFrom({ kids: [kid(0, 'Maya', '#3da9ff', null), kid(1, 'Leo', '#4ade80', null), kid(2, 'Ava', '#facc15', null)], total: 12, team: true }) : m.planFrom({ kids: [kid(0, 'Maya', '#3da9ff', 3), kid(1, 'Leo', '#4ade80', 9), kid(2, 'Ava', '#facc15', 9)], winner: -1 });
    const st = new m.ResultsStage(plan); st.t = m.timesOf(plan).reveal + m.T.lettersAt + 1.2;
    document.body.innerHTML = '<canvas id="tie" width="' + 1920 * devicePixelRatio + '" height="' + 1080 * devicePixelRatio + '" style="width:1920px;height:1080px;display:block"></canvas>';
    const cv = document.getElementById('tie'), c = cv.getContext('2d'); c.scale(devicePixelRatio, devicePixelRatio);
    m.draw(c, 1920, 1080, st, { backdrop: null, poseOf: () => null });
  }, !!team);
  await p.screenshot({ path: join(OUT, `${team ? 'team' : 'tie'}${SUF}.jpg`), type: 'jpeg', quality: 88 }); console.log('still tie', DPR);
  await p.close();
}

async function one(key){
  if (CASE === 'tie' || CASE === 'team') return tieStill(CASE === 'team');
  const o = CASE ? { file: CASE, names: ['Maya', 'Leo', 'Ava'], ...CASES[CASE] } : OPTIONS[key];
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DPR });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
  await p.addInitScript(`(${VIRTUAL})()`);
  await p.goto(URL + '?game=' + (o.id || 'pop-party') + '&splash=0');
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  /* the tool-only override: names and colours set on the page's crew object */
  await p.evaluate(({ names, cols }) => { const c = window.__crew; c.nameOf = (i) => names[i] || null; c.colourNames = () => cols.slice(); }, { names: o.names, cols: COLOURS });
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate((o) => window.__ptm.start({ lineup: o.lineup || '3m', seed: 1, id: o.id || 'pop-party' }), { lineup: o.lineup, id: o.id });
  let done = false; started.then(() => { done = true; });
  for (let i = 0; i < 4000 && !done; i++){ await pump(2); await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); }); await p.waitForTimeout(1); }
  await started;
  /* How to play runs after start() resolves (the mode is "starting" until GO): a name tag over each child's avatar (option c's second still) */
  let howShot = !o.howto;
  for (let i = 0; i < 3000; i++){
    const s = await p.evaluate(() => { const r = window.__start && window.__start(); return r && !r.went ? { t: r.t } : null; });
    if (!s) break;
    await pump(2); await p.evaluate(() => window.__ptm.live(1 / 30));
    if (!howShot && s.t > 2.6){ howShot = true; await tags(p, o.names); await p.screenshot({ path: join(OUT, `c-how-to-play${SUF}.jpg`), type: 'jpeg', quality: 88 }); console.log('still c-how-to-play', DPR); await p.evaluate(() => document.getElementById('nt-over').remove()); }
  }
  await p.evaluate(() => window.__game && 0);
  const secs = await p.evaluate(() => window.__game().secs);
  const clock = () => p.evaluate(() => window.__round().t);
  for (let g2 = 0; g2 < 900; g2++){ const left = secs - 1 - await clock(); if (left <= 0.0001) break; await pump(Math.max(1, Math.min(120, Math.floor(left * 60) - 1))); }
  for (let g2 = 0; g2 < 4000 && (await p.evaluate(() => window.__mode())) !== 'results'; g2++) await pump(2);
  const tm = await p.evaluate(() => window.__scene().run.times);
  const stageT = () => p.evaluate(() => { const s = window.__scene(); return s && s.run ? s.run.t : null; });
  for (let g2 = 0; g2 < 3000; g2++){ const s = await stageT(); if (s != null && s >= tm.reveal + 1.9) break; await p.evaluate(() => { if (window.__mode() === 'results') window.__ptm.live(1 / 30); }); await pump(2); }
  await p.screenshot({ path: join(OUT, `${o.file}${SUF}.jpg`), type: 'jpeg', quality: 88 }); console.log('still', o.file, DPR);
  await p.close();
}

/* name tags over the How to play avatars: where the stage draws them (the 1920 x 1080 picture: rowXs, SIZE.base and SIZE.avatar of round-start.js), in the big-lettering look (0102: white, ink outline) */
async function tags(p, names){
  await p.evaluate(async (names) => {
    const m = await import('/src/games/round-start.js'), xs = m.rowXs(3), S = m.SIZE, k = innerWidth / 1920;
    const root = document.createElement('div'); root.id = 'nt-over'; root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99999';
    xs.forEach((x, i) => {
      const t = document.createElement('div'); t.textContent = names[i].trim(); if (!t.textContent) return;
      const sz = 42 * k, ring = [];
      for (let a = 0; a < 16; a++) ring.push(`${(Math.cos(a / 16 * 6.283) * sz * 0.09).toFixed(2)}px ${(Math.sin(a / 16 * 6.283) * sz * 0.09).toFixed(2)}px 0 #1d1b2e`);
      t.style.cssText = `position:absolute;left:${x * k}px;top:${(S.base - S.avatar * 0.875 - 24) * k}px;transform:translate(-50%,-50%);font:800 ${sz}px Outfit,'Arial Rounded MT Bold',system-ui,sans-serif;color:#fff;text-shadow:${ring.join(',')},0 ${sz * 0.06}px ${sz * 0.12}px rgba(0,0,0,.4);white-space:nowrap`;
      root.appendChild(t);
    });
    document.body.appendChild(root);
  }, names);
}

for (const k of (CASE ? [CASE] : ONLY)) await one(k);
await b.close();
