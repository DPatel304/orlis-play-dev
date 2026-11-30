/* Draw-time bench for Tiny Dash in the playroom: the real game (tools/tiny-dash-play.html, its `auto` player, with the shell's HUD and move card) at 1080p in software canvas, the way
   tools/draw-bench.mjs times the games. Pop Party is timed in the same run, to compare on this machine today (frame rates in headless Chromium mean nothing; compare ratios).

     cd app && npx vite --port 5191 --strictPort &            # the dev server, first
     node tools/tiny-dash-bench.mjs --zones                    # every zone and every transition of the 3:00 round, 4 runners, and Pop Party
     node tools/tiny-dash-bench.mjs --zones --zplayers 2 --frames 60 --out /tmp/td-bench.json
     node tools/tiny-dash-bench.mjs --zones --stages           # where the time goes in each zone (a paint forced after each stage of a frame)
     node tools/tiny-dash-bench.mjs --pop-only                 # just Pop Party

   Each frame is step(1/30) then draw() then a 1-pixel getImageData, which forces the canvas to really paint (software canvas paints late): the same as draw-bench.mjs. "draw" is the median
   in milliseconds and "p90" the slowest tenth. Each spot is warmed up for 100 frames first (so every still of the stomp, every toy picture and every room is made and kept), then timed from the second shown.
   Options: (the server: DRAW_URL, default http://127.0.0.1:5191/)  --only regex (just the spots whose name matches)  --zones  --zplayers 4  --frames 90  --out file.json  --chrome /path/to/chrome  --stages  --no-pop  --pop-only */
import { writeFileSync } from 'node:fs';
import { launch, prepare, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const FRAMES = +opt('frames', 90);
const STAGES = !!opt('stages');

/* in the page: warm up, then time frames */
const TIME = ({ frames }) => {
  const W = 1920, H = 1080, B = window.__bench, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const st = [], dr = [];
  for (let i = 0; i < 100; i++){ B.step(1 / 30); B.draw(c); c.getImageData(0, 0, 1, 1); }
  for (let i = 0; i < frames; i++){ const a = performance.now(); B.step(1 / 30); const m = performance.now(); B.draw(c); c.getImageData(0, 0, 1, 1); const e = performance.now(); st.push(m - a); dr.push(e - m); }
  const q = (a, f) => { a = [...a].sort((x, y) => x - y); return +a[Math.min(a.length - 1, Math.floor(a.length * f))].toFixed(2); };
  return { step: q(st, 0.5), draw: q(dr, 0.5), drawP90: q(dr, 0.9) };
};
/* in the page: where the time goes. After each stage of a frame the scene calls window.__probe(name); here that forces a real paint and notes the time since the last. */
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

/* every zone and every transition of the round: [name, the second the timed frames begin, how many frames]. A transition is timed over just the seconds it takes. */
export const SPOTS = [
  ['start (the crayon box, the tumble)', 0.3, 60], ['start (the dash begins)', 3.2, 90], ['start (warm-up, treats)', 7, 90], ['start (the first ball)', 22.5, 90],
  ['rug race', 30, 90], ['rug race (ball, treats)', 33, 90], ['rug -> bridge (the bridge arrives)', 47.5, 60],
  ['bridge (the train crosses)', 53, 90], ['bridge -> train (the riders hop in)', 59.2, 54],
  ['train ride', 64, 90], ['train ride (star shower)', 64.4, 60], ['train ride (the cat\'s tail)', 75.5, 60], ['train -> city (the riders hop out)', 78.8, 54],
  ['city', 84, 90], ['city (towers, treats)', 90, 90], ['city (the tower wobbles)', 88.3, 60], ['city -> bed (the fringe, the dark)', 102.3, 66],
  ['bed', 108, 90], ['bed (slat, sock)', 114, 90], ['bed -> float (the light floods in)', 127.5, 66],
  ['float (the balloons, lift-off)', 131, 90], ['float (past the books and toys)', 138, 90], ['float (stars, the parachutist)', 143, 90], ['float -> shelf (the landing)', 148.5, 66],
  ['shelf-top', 151, 90], ['shelf-top (the mobile)', 154.5, 60], ['shelf -> slide (the plank ends)', 158.8, 45],
  ['slide', 160.2, 60], ['slide -> dash (the floor comes up)', 162.4, 54],
  ['final dash', 165, 90], ['final dash (sweets)', 168, 90], ['dash -> finish (the toy box)', 170.8, 60],
  ['toy-box finish', 173.5, 90]
];

async function main(){
  const b = await launch(opt('chrome'));
  const out = {};
  if (opt('zones')){
    const n = +opt('zplayers', 4);
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    p.on('pageerror', e => console.log('  pageerror', e.message.slice(0, 160)));
    await p.goto(URL + `tools/tiny-dash-play.html?shot=1&players=${n}&t=0`);
    await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
    const only = opt('only') ? new RegExp(String(opt('only')), 'i') : null;
    for (const [name, t0, frames] of SPOTS){
      if (only && !only.test(name)) continue;
      await p.evaluate((t) => window.__bench.seek(t), Math.max(0, t0 - 100 / 30));
      const r = await p.evaluate(TIME, { frames });
      out['zone-' + name] = r; console.log('zone', name.padEnd(40), JSON.stringify(r));
      if (STAGES){ await p.evaluate((t) => window.__bench.seek(t), Math.max(0, t0 - 100 / 30)); const s = await p.evaluate(STAGE, { frames: 30 }); out['stages-' + name] = s; console.log('   stages (ms, a paint forced after each):', s.map(([k, v]) => k + ' ' + v).join(' | ')); }
    }
    await p.close();
  }
  if (!opt('no-pop')){
    /* Pop Party before and after (the machine drifts; the worse of the two is the one to compare against) */
    for (const tag of ['pop-party', 'pop-party (again)']){
      const p = await prepare(b, 'pop-party');
      const r = await p.evaluate(({ frames }) => {
        const W = 1920, H = 1080, B = window.__bench, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), dr = [];
        for (let i = 0; i < 100; i++){ B.step(1 / 30, W, H); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); }
        for (let i = 0; i < frames; i++){ B.step(1 / 30, W, H); const m = performance.now(); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); dr.push(performance.now() - m); }
        dr.sort((x, y) => x - y); return { draw: +dr[Math.floor(dr.length * 0.5)].toFixed(2), drawP90: +dr[Math.floor(dr.length * 0.9)].toFixed(2) };
      }, { frames: FRAMES });
      out[tag] = r; console.log(tag, JSON.stringify(r));
      await p.close();
    }
  }
  await b.close();
  if (opt('out')) writeFileSync(String(opt('out')), JSON.stringify(out, null, 1));
}
main();
