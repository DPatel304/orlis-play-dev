/* Where a game's draw time goes, by the game's own methods: wraps the named methods of the round (and of its scene, `inst.scene` if it has one)
   so each one's time includes the canvas really painting it (a 1-pixel read after each), and prints the median per frame of each.

     node tools/draw-where.mjs sleepy-bear                  # every method of the round and its scene that draws (draw*, _draw*, and any given with --methods)
     node tools/draw-where.mjs pop-party --methods _sun,_clouds,_hills

   Coarse (the reads add a little to each) but it shows which of a game's own parts cost most. Used for docs/draw-speed.md. */
import { launch, prepare } from './draw-common.mjs';
const argv = process.argv.slice(2);
const game = argv[0];
const mi = argv.indexOf('--methods');
const wanted = mi >= 0 ? argv[mi + 1].split(',') : null;
const b = await launch();
const p = await prepare(b, game);
const rows = await p.evaluate(({ wanted }) => {
  const inst = window.__round ? window.__round() : null;
  const objs = [['', inst], ['scene.', inst && inst.scene], ['avatars.', inst && inst.avatars], ['feel.', inst && inst.feel]].filter(x => x[1]);
  const W = 1920, H = 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const times = {}, nest = [];
  for (const [pre, o] of objs){
    const names = new Set(); for (let q = o; q && q !== Object.prototype; q = Object.getPrototypeOf(q)) for (const k of Object.getOwnPropertyNames(q)) names.add(k);
    for (const k of names){
      if (typeof o[k] !== 'function' || k === 'constructor') continue;
      if (wanted ? !wanted.includes(k) : !/^_?(draw|paint|render)|^(_?(sun|clouds|rainbow|mountains|mist|birds|hills|grass|flowers|petals|grain|cave|notes|pile|leaf|world|hud|back|front))/i.test(k)) continue;
      const f = o[k].bind(o); times[pre + k] = [];
      o[k] = (...a) => { const s = performance.now(); const r = f(...a); c.getImageData(0, 0, 1, 1); const e = performance.now() - s; times[pre + k].push(e); return r; };
    }
  }
  for (let i = 0; i < 20; i++){ inst.step(1 / 30, W, H); inst.draw(c, W, H); }
  for (const k in times) times[k].length = 0;
  for (let i = 0; i < 60; i++){ inst.step(1 / 30, W, H); inst.draw(c, W, H); }
  const med = (a) => { a = [...a].sort((x, y) => x - y); return a.length ? +a[a.length >> 1].toFixed(2) : 0; };
  return Object.entries(times).map(([k, a]) => [k, med(a), a.length / 60]).sort((x, y) => y[1] - x[1]);
}, { wanted });
for (const [k, ms, n] of rows.slice(0, 25)) console.log(String(ms).padStart(6), 'ms', k, n !== 1 ? `(${n} calls a frame)` : '');
await b.close();
