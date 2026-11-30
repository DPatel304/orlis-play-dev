/* Draw-time bench: the flat look against the painted look ("now") for the three flat zones, 2 and 4 runners, at 1080p in software canvas, with Pop Party timed in the same run (twice, before and after:
   the machine drifts, so read ratios). The same game, HUD and Cubo's card in both looks (tools/playroom-flat.html; ?look=now is the painted look drawn by the game itself).

     cd app && npx vite --port 5191 --strictPort &
     node tools/playroom-flat-bench.mjs [--frames 90] [--out file.json] [--players 2,4] [--zones rug,city,bed]

   Each spot is warmed for 100 frames (every still of the stomp, every toy picture and every room made and kept), then timed: step(1/30), draw(), a 1-pixel getImageData to force the paint (as tools/draw-bench.mjs does).
   Two spots a zone, the moments being in different places: rug race 8 s and 12.2 s (balls, sweets), block city 30 s and 35.2 s (towers, stars), under the bed 46 s and 49.6 s (fringe, slat, sock).
   Prints the median draw milliseconds and the slowest tenth (p90) for each. */
import { writeFileSync } from 'node:fs';
import { launch, prepare, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const FRAMES = +opt('frames', 90), PLAYERS = String(opt('players', '2,4')).split(',').map(Number);
export const SPOTS = Object.fromEntries(Object.entries({ rug: [8, 12.2], city: [30, 35.2], bed: [46, 49.6] }).filter(([z]) => String(opt('zones', 'rug,city,bed')).split(',').includes(z)));

const TIME = ({ frames }) => {
  const W = 1920, H = 1080, B = window.__bench, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), dr = [];
  for (let i = 0; i < 100; i++){ B.step(1 / 30); B.draw(c); c.getImageData(0, 0, 1, 1); }
  for (let i = 0; i < frames; i++){ B.step(1 / 30); const m = performance.now(); B.draw(c); c.getImageData(0, 0, 1, 1); dr.push(performance.now() - m); }
  dr.sort((x, y) => x - y); return { draw: +dr[Math.floor(dr.length * 0.5)].toFixed(2), p90: +dr[Math.floor(dr.length * 0.9)].toFixed(2) };
};
async function pop(b, tag, out){
  const p = await prepare(b, 'pop-party');
  const r = await p.evaluate(({ frames }) => {
    const W = 1920, H = 1080, B = window.__bench, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), dr = [];
    for (let i = 0; i < 100; i++){ B.step(1 / 30, W, H); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); }
    for (let i = 0; i < frames; i++){ B.step(1 / 30, W, H); const m = performance.now(); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); dr.push(performance.now() - m); }
    dr.sort((x, y) => x - y); return { draw: +dr[Math.floor(dr.length * 0.5)].toFixed(2), p90: +dr[Math.floor(dr.length * 0.9)].toFixed(2) };
  }, { frames: FRAMES });
  out[tag] = r; console.log(tag.padEnd(34), JSON.stringify(r)); await p.close();
}
const b = await launch(opt('chrome'));
const out = {};
await pop(b, 'pop-party (before)', out);
for (const n of PLAYERS) for (const look of ['now', 'flat']){
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('  pageerror', e.message.slice(0, 160)));
  await p.goto(URL + `tools/playroom-flat.html?players=${n}&look=${look}&shot=1&t=0`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  for (const [zone, ts] of Object.entries(SPOTS)) for (const t of ts){
    await p.evaluate((t) => window.__bench.seek(t), Math.max(0, t - 100 / 30));
    const r = await p.evaluate(TIME, { frames: FRAMES });
    out[`${zone} ${n}p ${look} @${t}`] = r; console.log(`${zone} ${n} runners ${look} @${t}`.padEnd(34), JSON.stringify(r));
  }
  await p.close();
}
await pop(b, 'pop-party (after)', out);
await b.close();
if (opt('out')) writeFileSync(String(opt('out')), JSON.stringify(out, null, 1));
