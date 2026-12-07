/* Strike a Pose's stills (docs/strike-a-pose/): the LABS game in the real app (the shell's How to play, HUD, clock, moments and results stage), 1920x1080, JPEG.
   The page's clock is moved by hand (as in round-capture.mjs), so the shell's clock, the moments and the game all keep the same time and a picture is taken at
   an exact second of the round. There is no camera: once the round starts, the children's bodies are written straight into the tracker each step, posed from
   the shapes' own angles (each child gets into the coming wall's shape a moment before it arrives, at their own pace, holds it a moment, and relaxes; one can
   be told to get every n-th wall wrong).
     cd app && npx vite --port 5197 --strictPort &   then   BASE=http://127.0.0.1:5197 node tools/strike-a-pose-shots.mjs [out dir] [--dpr 2] [--sets one,two,four] [--only name,name] */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), argv.find((a, i) => !a.startsWith('--') && !(argv[i - 1] || '').startsWith('--')) || '../docs/strike-a-pose');
const BASE = process.env.BASE || 'http://127.0.0.1:5197', DPR = +opt('dpr', 1), ONLY = opt('only', null) ? opt('only').split(',') : null;
const SETS = opt('sets', 'one,two,four').split(',');
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const sfx = DPR === 1 ? '' : `-dpr${DPR}`;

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

/* In the page: take the children over. kids: [{ lead (s before a wall they are in its shape), miss (every n-th wall they get wrong; 0 never), x (share of the picture) }] */
async function takeOver(page, kids){
  await page.evaluate(async (kids) => {
    const P = await import('/src/games/labs/strike-a-pose-poses.js'), M = await import('/src/games/labs/mirror-cubo-math.js'), { pose } = await import('/src/tracking/pose.js');
    const inst = window.__round(), step = Object.getPrototypeOf(inst).step;
    const cur = kids.map(() => ({ ...P.STAND }));
    const lerp = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
    const wrong = (k, kid) => kid.miss && k % kid.miss === kid.miss - 1;
    inst.step = function(dt, W, H){
      pose.mouse.active = false;
      const id = this.nextShape, at = this.nextAt, k0 = this.walls.findIndex(w => w.t === at);
      const prev = this.walls.filter(w => w.state !== 'coming' && this.t >= w.t).pop(), kp = this.walls.indexOf(prev);
      kids.forEach((kid, i) => {
        const p = pose.players[i];
        let want = P.STAND;
        if (prev && this.t - prev.t < 0.45) want = P.anglesOf(wrong(kp, kid) ? (prev.id === 't' ? 'y' : 't') : prev.id);     /* (holding the shape a moment after) */
        else if (id && at - this.t < kid.lead) want = P.anglesOf(wrong(k0, kid) ? (id === 't' ? 'y' : 't') : id);
        const k = Math.min(1, dt * 7), c = cur[i];
        for (const key of ['armL', 'armR', 'legL', 'legR', 'lean']) c[key] = lerp(c[key], want[key] ?? 0, k);
        const wig = Math.sin((this.t + i) * 2.1) * 3;
        const lm = M.bodyFromAngles({ armL: [c.armL[0] + wig, c.armL[1] + wig], armR: [c.armR[0] - wig, c.armR[1] - wig], legL: c.legL, legR: c.legR }, { x: kid.x, y: 0.66, torso: 0.19, lean: c.lean });
        p.present = true; p.lm = lm; p.clm = null; p.centre = { x: kid.x, y: 0.5 };
        p.hands.left = { ...p.hands.left, x: lm[15].x, y: lm[15].y }; p.hands.right = { ...p.hands.right, x: lm[16].x, y: lm[16].y };
      });
      for (let i = kids.length; i < 4; i++) pose.players[i].present = false;
      return step.call(this, dt, W, H);
    };
  }, kids);
}
const pump = (page, n) => page.evaluate((n) => window.__pump(n), n);
/* start a round through How to play and Ready, Set, GO, then hand the children over */
async function round(lineup, kids, { howTo = false } = {}){
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DPR });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.addInitScript(`(${VIRTUAL})()`);
  await page.goto(`${BASE}/?splash=0`);
  const ready = () => page.evaluate(() => !!(window.__pose && window.__go && window.__mode && window.__pump)).catch(() => false);     /* (the page may reload once while vite settles) */
  for (let i = 0; i < 600 && !(await ready()); i++){ await pump(page, 5).catch(() => {}); await page.waitForTimeout(30); }
  await page.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  let done = false;
  page.evaluate(({ lineup }) => window.__ptm.start({ lineup, seed: 3, id: 'strike-a-pose' }), { lineup }).then(() => { done = true; });
  for (let i = 0; i < 3000 && !done; i++){ await pump(page, 2); await page.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); }); }
  for (let i = 0; i < 3000; i++){
    await pump(page, 2);
    const went = await page.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); return !s || s.went; });
    if (howTo && i === 130 && (!ONLY || ONLY.includes('how-to-play'))){ await page.screenshot({ path: join(OUT, `how-to-play${sfx}.jpg`), type: 'jpeg', quality: 88 }); console.log('wrote how-to-play'); }
    if (went) break;
  }
  await takeOver(page, kids);
  return { ctx, page };
}
/* run the real app to time t of the round (the shell steps the game), then take the picture */
async function at(page, name, t){
  for (let i = 0; i < 20000; i++){
    const g = await page.evaluate(() => { const r = window.__round(); return { t: r ? r.t : 0, md: window.__mode() }; });
    if (g.t >= t - 1e-6 || g.md !== 'play') break;
    await pump(page, Math.max(1, Math.min(120, Math.floor((t - g.t) * 60))));
  }
  if (ONLY && !ONLY.includes(name)) return;
  await page.screenshot({ path: join(OUT, name + sfx + '.jpg'), type: 'jpeg', quality: 88 });
  console.log('wrote', name, await page.evaluate(() => { const g = window.__round(); return `t=${g.t.toFixed(2)} next=${g.nextShape} score=${g.score.slice(0, 4)} mode=${window.__mode()}`; }));
}
/* on to the results stage (a few seconds of the page's own time after the round ends) */
async function results(page, name, secs = 7){
  for (let i = 0; i < 400 && (await page.evaluate(() => window.__mode())) === 'play'; i++) await pump(page, 60);
  await pump(page, Math.round(secs * 60));
  if (ONLY && !ONLY.includes(name)) return;
  await page.screenshot({ path: join(OUT, name + sfx + '.jpg'), type: 'jpeg', quality: 88 });
  console.log('wrote', name, await page.evaluate(() => window.__mode()));
}
const wall = (page, fn) => page.evaluate(`window.__round().walls.find(${fn})`);

if (SETS.includes('one')){
  const { ctx, page } = await round('1c', [{ lead: 0.9, x: 0.5 }], { howTo: true });
  const w1 = await page.evaluate(() => window.__round().walls[1]);
  await at(page, 'one-wall-coming', w1.t - 2.4);
  await at(page, 'one-getting-into-shape', w1.t - 0.3);
  await at(page, 'one-in-the-hole', w1.t + 0.1);
  await at(page, 'one-whoosh-past', w1.t + 0.45);
  const peek = await wall(page, 'w => w.peek');
  await at(page, 'peek-through', peek.t - 2.3);
  const gold = await wall(page, 'w => w.gold && w.t < 140');
  await at(page, 'golden-wall', gold.t + 0.1);
  await at(page, 'new-shape-lean', 32.0);
  await at(page, 'bubble-break', 57.6);
  await at(page, 'bubble-break-later', 66);
  await at(page, 'squat-shape', 79.8);
  await at(page, 'side-shape', 111.8);
  await at(page, 'golden-walls-set-piece', 151.2);
  await at(page, 'last-bit', 160.9);
  await results(page, 'results-one');
  await ctx.close();
}
if (SETS.includes('two')){
  const { ctx, page } = await round('2m', [{ lead: 1.0, x: 0.33 }, { lead: 0.8, miss: 3, x: 0.67 }]);
  const w2 = await page.evaluate(() => window.__round().walls[2]);
  await at(page, 'two-coming', w2.t - 0.5);
  await at(page, 'two-fit-and-boing', w2.t + 0.1);
  await at(page, 'two-dizzy', w2.t + 0.55);
  await results(page, 'results-two');
  await ctx.close();
}
if (SETS.includes('four')){
  const { ctx, page } = await round('4m', [{ lead: 1.0, x: 0.14 }, { lead: 0.7, x: 0.38 }, { lead: 1.2, miss: 4, x: 0.62 }, { lead: 0.9, x: 0.86 }]);
  const w = await wall(page, "w => w.move === 'lean'");
  await at(page, 'four-coming', w.t - 1.2);
  await at(page, 'four-in-the-holes', w.t + 0.1);
  await results(page, 'results-four');
  await ctx.close();
}
await browser.close();
