/* Draw-time bench for the Tiny Dash look (tools/tiny-dash-look.html): the moving aisle at 1080p in software canvas, the way tools/draw-bench.mjs times the games.

     cd app && npx vite --port 5191 --strictPort &            # the dev server, first
     node tools/tiny-dash-bench.mjs                            # the aisle with 1, 2 and 4 runners, scale 1 and 0.6667
     node tools/tiny-dash-bench.mjs --players 2 --frames 120 --out /tmp/td-bench.json
     node tools/tiny-dash-bench.mjs --pop                      # and Pop Party in the same run, to compare on this machine today

   Each frame is step(1/30) then draw() then a 1-pixel getImageData, which forces the canvas to really paint (software canvas paints late): the same as
   draw-bench.mjs. "draw" is the median in milliseconds and "p90" the slowest tenth. Frame rates in headless Chromium mean nothing; compare on the same machine.
   --zones: the whole round's zones (tools/tiny-dash-play.html, the real game, 4 runners), each timed from the second it begins (and the dissolves between them).
   --stages: also where the time goes (ground, floor, the shelves' goods, panel, boards, the things, the runners, the HUD ...), a paint forced after each stage.
   Options: (the server: DRAW_URL, default http://127.0.0.1:5191/)  --players 1,2,4  --scales 1,0.6667  --frames 90  --out file.json  --chrome /path/to/chrome  --pop  --stages  --aisles (each themed aisle and the cart's cross-aisle, 4 runners)  --card run (only the plain Run card, no move cards: the move cards' arrows are the shell's own cost) */
import { writeFileSync } from 'node:fs';
import { launch, prepare, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const PLAYERS = String(opt('players', '1,2,4')).split(',').map(Number);
const SCALES = String(opt('scales', '1,0.6667')).split(',').map(Number);
const FRAMES = +opt('frames', 90);
const STAGES = !!opt('stages');

/* in the page: warm up, then time frames */
const TIME = ({ scale, frames }) => {
  const W = 1920 * scale, H = 1080 * scale, B = window.__bench;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  /* (the scene is made for 1920 x 1080; at a smaller scale it is drawn scaled, as the app does) */
  const st = [], dr = [];
  const run = () => { c.setTransform(scale, 0, 0, scale, 0, 0); B.step(1 / 30, 1920, 1080); B.draw(c, 1920, 1080); c.getImageData(0, 0, 1, 1); };
  for (let i = 0; i < 100; i++) run();      /* (long enough for every still of the stomp to be seen twice and so kept by the paper cut) */
  for (let i = 0; i < frames; i++){ const a = performance.now(); B.step(1 / 30, 1920, 1080); const m = performance.now(); c.setTransform(scale, 0, 0, scale, 0, 0); B.draw(c, 1920, 1080); c.getImageData(0, 0, 1, 1); const e = performance.now(); st.push(m - a); dr.push(e - m); }
  const q = (a, f) => { a = [...a].sort((x, y) => x - y); return +a[Math.min(a.length - 1, Math.floor(a.length * f))].toFixed(2); };
  return { step: q(st, 0.5), draw: q(dr, 0.5), drawP90: q(dr, 0.9) };
};

/* in the page: where the time goes. After each stage of a frame the page calls window.__probe(name); here that forces a real paint and notes the time since the last. */
const STAGE = ({ frames }) => {
  const W = 1920, H = 1080, B = window.__bench, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const acc = {}, order = []; let last = 0;
  window.__probe = (name) => { c.getImageData(0, 0, 1, 1); const now = performance.now(); if (!(name in acc)){ acc[name] = 0; order.push(name); } acc[name] += now - last; last = now; };
  for (let i = 0; i < 100; i++){ B.step(1 / 30); B.draw(c); c.getImageData(0, 0, 1, 1); }
  for (const k in acc) acc[k] = 0;
  for (let i = 0; i < frames; i++){ B.step(1 / 30); last = performance.now(); B.draw(c); }
  window.__probe = null;
  return order.map(k => [k, +(acc[k] / frames).toFixed(2)]);
};

async function main(){
  const b = await launch(opt('chrome'));
  const out = {};
  for (const n of PLAYERS) for (const scale of SCALES){
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    p.on('pageerror', e => console.log('  pageerror', e.message.slice(0, 160)));
    await p.goto(URL + `tools/tiny-dash-look.html?shot=1&scene=dash&t=3&players=${n}${opt('card') ? '&card=' + opt('card') : ''}`);
    await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
    const r = await p.evaluate(TIME, { scale, frames: FRAMES });
    out[`tiny-dash-${n}p@${scale}`] = r; console.log(`tiny-dash ${n} runner${n > 1 ? 's' : ''}`, scale, JSON.stringify(r));
    if (STAGES && scale === SCALES[0]){ const st = await p.evaluate(STAGE, { frames: 30 }); out[`stages-${n}p`] = st; console.log('  stages (ms, a paint forced after each):', st.map(([k, v]) => k + ' ' + v).join(' | ')); }
    await p.close();
  }
  if (opt('aisles')){
    /* the cost of each themed aisle at 4 runners (the timed frames, after 100 of warm-up, are 6 to 33 RH into the aisle) and of the cross-aisle with the cart over the runners */
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    p.on('pageerror', e => console.log('  pageerror', e.message.slice(0, 160)));
    await p.goto(URL + 'tools/tiny-dash-look.html?shot=1&scene=dash&t=3&players=4' + (opt('card') ? '&card=' + opt('card') : ''));
    await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
    const info = await p.evaluate(() => ({ runs: window.__td.RUNS, speed: window.__td.SPEED, over: window.__td.T_OVER }));
    const spots = [...info.runs.map(r => [r.theme, (r.s0 + 6 - 30) / info.speed]), ['cross-aisle + cart', info.over - 1.5 - 100 / 30]];
    for (const [name, t0] of spots){
      await p.evaluate((t) => window.__bench.seek(t), t0);
      const r = await p.evaluate(TIME, { scale: 1, frames: FRAMES });
      out['aisle-' + name] = r; console.log('aisle', name.padEnd(20), JSON.stringify(r));
    }
    await p.close();
  }
  if (opt('zones')){
    /* the whole 2:00 round (the real game, tools/tiny-dash-play.html, its `auto` player), each zone timed at 4 runners, 1080p: 100 frames of warm-up first (so every still of the stomp and every sprite is cached), then
       the timed frames from the second shown (a zone's first seconds, its middle, the dissolves into the next zone). Used with --players (default 4 here) */
    const n = +(opt('zplayers', 4));
    const SPOTS = [['start (the bag)', 0.3, 90], ['aisle', 8, 90], ['aisle (cross-aisle + fruit)', 13, 90], ['cart', 24.2, 90], ['freezer', 30, 90], ['freezer (ice)', 35, 90], ['ramp', 44.2, 90], ['ramp -> shelf-top dissolve', 47.9, 33], ['shelf-tops', 50.5, 90], ['shelf-tops (signs)', 55, 90], ['drop (dissolve + fall + cars)', 66.9, 100],
      ['ride', 73, 90], ['ride (turbo)', 76, 45], ['ride -> belt dissolve', 88, 30], ['belt', 91, 90], ['belt (scanner glow + white)', 104.8, 66], ['doors', 107.4, 90], ['doors (open, confetti)', 111, 90]];
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    p.on('pageerror', e => console.log('  pageerror', e.message.slice(0, 160)));
    await p.goto(URL + `tools/tiny-dash-play.html?shot=1&players=${n}&t=0`);
    await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
    for (const [name, t0, frames] of SPOTS){
      await p.evaluate((t) => window.__bench.seek(t), Math.max(0, t0 - 100 / 30));
      const r = await p.evaluate(TIME, { scale: 1, frames });
      out['zone-' + name] = r; console.log('zone', name.padEnd(32), JSON.stringify(r));
    }
    await p.close();
  }
  if (opt('pop')){
    for (const scale of SCALES){
      const p = await prepare(b, 'pop-party');
      const r = await p.evaluate(({ scale, frames }) => {
        const W = 1920 * scale, H = 1080 * scale, B = window.__bench, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), dr = [];
        for (let i = 0; i < 100; i++){ B.step(1 / 30, W, H); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); }
        for (let i = 0; i < frames; i++){ B.step(1 / 30, W, H); const m = performance.now(); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); dr.push(performance.now() - m); }
        dr.sort((x, y) => x - y); return { draw: +dr[Math.floor(dr.length * 0.5)].toFixed(2), drawP90: +dr[Math.floor(dr.length * 0.9)].toFixed(2) };
      }, { scale, frames: FRAMES });
      out['pop-party@' + scale] = r; console.log('pop-party', scale, JSON.stringify(r));
      await p.close();
    }
  }
  await b.close();
  if (opt('out')) writeFileSync(String(opt('out')), JSON.stringify(out, null, 1));
}
main();
