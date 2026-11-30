/* Draw-time bench for the playroom look options (tools/playroom-look.html): each style's moving scene at 1080p in software canvas, the way tools/tiny-dash-bench.mjs
   and tools/draw-bench.mjs time the games, and Pop Party in the same session to compare on this machine today.

     cd app && npx vite --port 5191 --strictPort &            # the dev server, first
     node tools/playroom-bench.mjs                             # styles A B C, scenes rug and train, 2 and 4 runners, and Pop Party
     node tools/playroom-bench.mjs --styles A,C --scenes rug --players 2 --frames 120 --out /tmp/pr-bench.json
     node tools/playroom-bench.mjs --stages                    # where the time goes for the rug scene (the scene alone, the HUD and Cubo's card alone)

   Each frame is step(1/30) then draw() then a 1-pixel getImageData (it forces the canvas to really paint: software canvas paints late). "draw" is the median in
   milliseconds, "p90" the slowest tenth. The timed frame is the whole picture the game would make: the scene, the runners, Cubo's card and the HUD. Frame rates in
   headless Chromium mean nothing; compare on the same machine. Options: (the server: DRAW_URL)  --styles  --scenes  --players  --frames  --out  --chrome  --no-pop  --stages */
import { writeFileSync } from 'node:fs';
import { launch, prepare, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const STYLES = String(opt('styles', 'A,B,C')).split(',');
const SCENES = String(opt('scenes', 'rug,train')).split(',');
const PLAYERS = String(opt('players', '2,4')).split(',').map(Number);
const FRAMES = +opt('frames', 90);

const TIME = ({ frames }) => {
  const W = 1920, H = 1080, B = window.__bench, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const dr = [];
  for (let i = 0; i < 100; i++){ B.step(1 / 30); B.draw(c); c.getImageData(0, 0, 1, 1); }
  for (let i = 0; i < frames; i++){ B.step(1 / 30); const m = performance.now(); B.draw(c); c.getImageData(0, 0, 1, 1); dr.push(performance.now() - m); }
  const q = (f) => +[...dr].sort((a, b) => a - b)[Math.min(dr.length - 1, Math.floor(dr.length * f))].toFixed(2);
  return { draw: q(0.5), drawP90: q(0.9) };
};
/* where the time goes: after each stage of a frame the scene calls window.__probe(name); here that forces a real paint and notes the time since the last */
const STAGE = ({ frames }) => {
  const W = 1920, H = 1080, B = window.__bench, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const acc = {}, order = []; let last = 0;
  window.__probe = (name) => { c.getImageData(0, 0, 1, 1); const now = performance.now(); if (!(name in acc)){ acc[name] = 0; order.push(name); } acc[name] += now - last; last = now; };
  for (let i = 0; i < 100; i++){ B.step(1 / 30); B.draw(c); }
  for (const k in acc) acc[k] = 0;
  for (let i = 0; i < frames; i++){ B.step(1 / 30); last = performance.now(); B.draw(c); }
  window.__probe = null;
  return order.map(k => [k, +(acc[k] / frames).toFixed(2)]);
};

const b = await launch(opt('chrome'));
const out = {};
for (const st of STYLES) for (const sc of SCENES) for (const n of PLAYERS){
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('  pageerror', e.message.slice(0, 160)));
  await p.goto(URL + `tools/playroom-look.html?shot=1&style=${st}&scene=${sc}&t=0&players=${n}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate(([s, c, k]) => { window.__bench.setup(s, c, k); window.__bench.seek(0); }, [st, sc, n]);
  const r = await p.evaluate(TIME, { frames: FRAMES });
  out[`${st}-${sc}-${n}p`] = r; console.log(`style ${st}  ${sc.padEnd(5)} ${n} runners`, JSON.stringify(r));
  if (opt('stages') && n === PLAYERS[0]){ const s2 = await p.evaluate(STAGE, { frames: 30 }); out[`stages-${st}-${sc}`] = s2; console.log('   stages (ms, a paint forced after each):', s2.map(([k, v]) => k + ' ' + v).join(' | ')); }
  await p.close();
}
if (!opt('no-pop')){
  const p = await prepare(b, 'pop-party');
  const r = await p.evaluate(({ frames }) => {
    const W = 1920, H = 1080, B = window.__bench, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), dr = [];
    for (let i = 0; i < 100; i++){ B.step(1 / 30, W, H); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); }
    for (let i = 0; i < frames; i++){ B.step(1 / 30, W, H); const m = performance.now(); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); dr.push(performance.now() - m); }
    dr.sort((x, y) => x - y); return { draw: +dr[Math.floor(dr.length * 0.5)].toFixed(2), drawP90: +dr[Math.floor(dr.length * 0.9)].toFixed(2) };
  }, { frames: FRAMES });
  out['pop-party'] = r; console.log('pop-party', JSON.stringify(r));
  await p.close();
}
await b.close();
if (opt('out')) writeFileSync(String(opt('out')), JSON.stringify(out, null, 1));
