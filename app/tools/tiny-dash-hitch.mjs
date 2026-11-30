/* Hitches in a straight play-through of the Tiny Dash round: the real game (tools/tiny-dash-play.html, its `auto` player) from second 0 to the end of the round (3:00), 30 pictures a second, NOTHING made ready beforehand (&cold=1: the game
   makes its rooms, toys and stills a few a frame as it does in play). Each picture is step() then draw() then a 1-pixel getImageData (which forces the canvas to really paint). A hitch is a picture that took more
   than 45 ms to draw. Prints the count, the worst, and where they were. (Frame rates in headless Chromium mean nothing; the count is about the frames that cost far more than their neighbours.)

     cd app && npx vite --port 5191 --strictPort &
     node tools/tiny-dash-hitch.mjs [--players 4] [--limit 45] [--out file.json]  */
import { writeFileSync } from 'node:fs';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const N = +opt('players', 4), LIMIT = +opt('limit', 45);
const b = await launch();
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
await p.goto(URL + `tools/tiny-dash-play.html?shot=1&players=${N}&t=0&cold=1`);
await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
const r = await p.evaluate(({ limit }) => {
  const W = 1920, H = 1080, B = window.__bench, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), g = window.__play.game();
  const all = [], hitches = [];
  for (let f = 0; f < Math.round(g.R.ROUND * 30); f++){
    B.step(1 / 30); const m = performance.now(); B.draw(c); c.getImageData(0, 0, 1, 1); const d = performance.now() - m;
    all.push(d); if (d > limit) hitches.push({ t: +g.t.toFixed(2), zone: g.zone.id, ms: +d.toFixed(0) });
  }
  const s = [...all].sort((x, y) => x - y), q = (k) => +s[Math.floor(s.length * k)].toFixed(1);
  return { frames: all.length, median: q(0.5), p90: q(0.9), p99: q(0.99), worst: +s[s.length - 1].toFixed(0), hitches };
}, { limit: LIMIT });
console.log(`${N} runners: ${r.frames} frames, median ${r.median} ms, p90 ${r.p90}, p99 ${r.p99}, worst ${r.worst}; hitches over ${LIMIT} ms: ${r.hitches.length}`);
for (const h of r.hitches) console.log('  ', JSON.stringify(h));
if (opt('out')) writeFileSync(String(opt('out')), JSON.stringify(r, null, 1));
await b.close();
