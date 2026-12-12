/* Mirror Me's stills (docs/mirror-me/): the LABS game in the real app (the shell's How to play, HUD, clock, moments and results stage), 1920x1080, JPEG.
   Made like Strike a Pose's (tools/strike-a-pose-shots.mjs): the page's clock is moved by hand, and once the round starts the children's bodies are written
   straight into the tracker each step. A leader gets into their picture idea's pose (with a little twist of their own) during their pose time and holds it;
   a copier gets into the cut-out's pose a moment after the snap, at their own pace, and relaxes after the judging; one can be told to get every n-th turn wrong.
     cd app && npx vite --port 5197 --strictPort &   then   BASE=http://127.0.0.1:5197 node tools/mirror-me-shots.mjs [out dir] [--dpr 2] [--sets one,two,four] [--only name,name] */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), argv.find((a, i) => !a.startsWith('--') && !(argv[i - 1] || '').startsWith('--')) || '../docs/mirror-me');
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

/* In the page: take the children over. kids: [{ lag (s after the snap they are in the pose), miss (every n-th turn they get wrong; 0 never), x (share of the picture) }] */
async function takeOver(page, kids){
  await page.evaluate(async (kids) => {
    const R = await import('/src/games/strike-a-pose/mirror-me-round.js'), M = await import('/src/games/labs/mirror-cubo-math.js'), { pose } = await import('/src/tracking/pose.js');
    const inst = window.__round(), step = Object.getPrototypeOf(inst).step;
    const cur = kids.map(() => R.fullPose(R.STAND));
    const lerp = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
    const WRONG = R.fullPose({ armL: [-35, -120], armR: [35, 120], legL: [-30, 20], legR: [30, -20], lean: -6 });      /* (a chicken) */
    inst.step = function(dt, W, H){
      pose.mouse.active = false;
      const st = this.turn;
      kids.forEach((kid, i) => {
        const p = pose.players[i];
        let want = R.fullPose(R.STAND);
        if (st && st.seat === i){
          if (this.t - st.t0 > 0.7 && st.idea){ const a = R.CUBO_POSES[R.IDEAS[st.idea].pose]; want = R.fullPose({ ...a, armR: [a.armR[0] - 8 * i, a.armR[1]] }); }
          if (st.snapped && this.t > st.judge - 0.5) want = R.fullPose(R.STAND);
        } else if (st && st.snapped && this.target && this.t - st.snap > kid.lag && this.t < st.judge + 0.4){
          want = kid.miss && st.k % kid.miss === kid.miss - 1 ? WRONG : R.fullPose(this.target);
        }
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
  page.evaluate(({ lineup }) => window.__ptm.start({ lineup, seed: 3, id: 'mirror-me' }), { lineup }).then(() => { done = true; });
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
  console.log('wrote', name, await page.evaluate(() => { const g = window.__round(); return `t=${g.t.toFixed(2)} turn=${g.turn && g.turn.k} score=${g.score.slice(0, 4)} mode=${window.__mode()}`; }));
}
/* on to the results stage (a few seconds of the page's own time after the round ends) */
async function results(page, name, secs = 7){
  for (let i = 0; i < 400 && (await page.evaluate(() => window.__mode())) === 'play'; i++) await pump(page, 60);
  await pump(page, Math.round(secs * 60));
  if (ONLY && !ONLY.includes(name)) return;
  await page.screenshot({ path: join(OUT, name + sfx + '.jpg'), type: 'jpeg', quality: 88 });
  console.log('wrote', name, await page.evaluate(() => window.__mode()));
}
const turnAt = (page, k) => page.evaluate((k) => window.__round().plans[0][k], k);

if (SETS.includes('one')){
  const { ctx, page } = await round('1c', [{ lag: 0.9, x: 0.5 }], { howTo: true });
  await at(page, 'one-cubo-poses', 2.2);
  await at(page, 'one-copy-cubo', 6.2);
  await at(page, 'one-your-turn', 9.6);
  await at(page, 'one-cubo-copies-you', 13.6);
  await at(page, 'one-golden-finale', 77.3);
  await at(page, 'one-gallery', 89.0);
  await results(page, 'results-one');
  await ctx.close();
}
if (SETS.includes('two')){
  const { ctx, page } = await round('2m', [{ lag: 1.0, x: 0.33 }, { lag: 0.8, miss: 3, x: 0.67 }]);
  const s2 = await turnAt(page, 2);
  await at(page, 'two-golden-mirror', s2.snap + 2.4);
  await at(page, 'two-reveal-honk', s2.judge + 0.2);
  await results(page, 'results-two');
  await ctx.close();
}
if (SETS.includes('four')){
  const { ctx, page } = await round('4m', [{ lag: 1.0, x: 0.14 }, { lag: 0.7, x: 0.38 }, { lag: 1.2, miss: 2, x: 0.62 }, { lag: 0.9, x: 0.86 }]);
  const s1 = await turnAt(page, 1);
  await at(page, 'four-leader-poses', s1.t0 + 2.2);
  await at(page, 'four-snap', s1.snap + 0.12);
  await at(page, 'four-copying', s1.snap + 2.6);
  await at(page, 'four-reveal', s1.judge + 0.25);
  await at(page, 'four-cubo-jumps-in', 34.6);
  await at(page, 'four-wobbly-mirrors', 45.5);
  await at(page, 'four-cubo-copies-too', 71.4);
  await at(page, 'four-all-together', 74.0);
  await results(page, 'results-four');
  await ctx.close();
}
await browser.close();
