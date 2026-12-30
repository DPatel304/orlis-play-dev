/* Drawing-speed bench: how long each game's step() and draw() take at 1080p in software canvas (the machine with no graphics chip),
   and, with --profile, where the draw time goes.

     cd app && npx vite --port 5191 --strictPort &            # the dev server, first
     node tools/draw-bench.mjs                                 # all play games + Create + Last Known Position, scale 1 and 0.6667
     node tools/draw-bench.mjs --games pop-party,leaf-pile --scales 1 --out /tmp/bench.json
     node tools/draw-bench.mjs --profile --games sleepy-bear   # per game: canvas call counts, what-if (shadows off, filters off, paper cut off), JS hot spots

   Output: one line per game and scale ("step" and "draw" medians and p90s, milliseconds), and a JSON file (--out, default stdout only).
   Each frame is step(1/30) then draw() then a 1-pixel getImageData, which forces the canvas to really paint (software canvas paints late).
   The play games are driven by the playtest rig's bodies (tools/playtest/page.mjs), 20 seconds into a round with four players, seed 1.
   Frame rates in headless Chromium mean nothing; the milliseconds are for comparing before and after on the same machine.

   Options: (the server: DRAW_URL, default http://127.0.0.1:5191/)  --games a,b  --scales 1,0.6667  --frames 90  --profile  --out file.json  --chrome /path/to/chrome
   Playwright is found through PLAYWRIGHT_PATH (default /opt/node-tools/node_modules/playwright). */
import { writeFileSync } from 'node:fs';
import { launch, prepare as prep, PLAY, EXTRA, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const GAMES = opt('games') ? String(opt('games')).split(',') : [...PLAY, ...EXTRA];
const SCALES = String(opt('scales', '1,0.6667')).split(',').map(Number);
const FRAMES = +opt('frames', 90);
const PROFILE = !!opt('profile');
const OUT = opt('out');

/* the page, with the timing function in it */
const prepare = (b, g) => prep(b, g, { init: `window.__TIME = ${TIME};` });

/* in the page: warm up, then time frames. Returns medians and p90s. */
const TIME = ({ scale, frames }) => {
  const W = 1920 * scale, H = 1080 * scale, B = window.__bench;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const st = [], dr = [];
  for (let i = 0; i < 20; i++){ B.step(1 / 30, W, H); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); }
  for (let i = 0; i < frames; i++){ const a = performance.now(); B.step(1 / 30, W, H); const m = performance.now(); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); const e = performance.now(); st.push(m - a); dr.push(e - m); }
  const q = (a, f) => { a = [...a].sort((x, y) => x - y); return +a[Math.min(a.length - 1, Math.floor(a.length * f))].toFixed(2); };
  return { step: q(st, 0.5), stepP90: q(st, 0.9), draw: q(dr, 0.5), drawP90: q(dr, 0.9) };
};

/* ---------- profiling ---------- */
/* In the page: count what a frame asks of the canvas. A frame's calls by method (with the pixels a drawImage covers), shadowBlur draws, filters,
   gradients; and, forcing a paint after each call of the costly kinds, how long the canvas takes to really do them (that is where software
   canvas spends its time: calls themselves are recorded and painted later). */
const COUNT = ({ scale, frames }) => {
  const W = 1920 * scale, H = 1080 * scale, B = window.__bench;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const proto = CanvasRenderingContext2D.prototype;
  const calls = {}, ms = {}, where = {}; let blurDraws = 0, blurSum = 0, filterDraws = 0, imgPix = 0, shadowed = 0;
  const TIMED = new Set(['fill', 'stroke', 'drawImage', 'fillText', 'strokeText', 'fillRect', 'clip']);
  const orig = {};
  let timing = false;
  for (const k of Object.getOwnPropertyNames(proto)){
    const d = Object.getOwnPropertyDescriptor(proto, k);
    if (typeof d.value !== 'function' || k === 'getImageData' || k === 'constructor') continue;
    orig[k] = d.value;
    proto[k] = function (...a){
      calls[k] = (calls[k] || 0) + 1;
      if (k === 'drawImage'){ const s = a[0]; const w = a.length >= 9 ? a[7] : a.length >= 5 ? a[3] : s.width, h = a.length >= 9 ? a[8] : a.length >= 5 ? a[4] : s.height; imgPix += Math.abs(w * h); }
      if (this.shadowBlur > 0 && this.shadowColor !== 'transparent' && this.shadowColor !== 'rgba(0, 0, 0, 0)' && (k === 'fill' || k === 'stroke' || k === 'drawImage' || k === 'fillText' || k === 'strokeText' || k === 'fillRect')){ blurDraws++; blurSum += this.shadowBlur; }
      if (this.filter && this.filter !== 'none' && TIMED.has(k)) filterDraws++;
      if (timing && TIMED.has(k)){
        const t0 = performance.now(); const r = d.value.apply(this, a); this.getImageData(0, 0, 1, 1); const t1 = performance.now();
        const key = k + (this.shadowBlur > 0 && this.shadowColor !== 'transparent' ? '+shadow' : '') + (this.filter && this.filter !== 'none' ? '+filter' : '') + (k === 'fill' && this.fillStyle instanceof CanvasGradient ? '+gradient' : '');
        ms[key] = (ms[key] || 0) + (t1 - t0); calls['~' + key] = (calls['~' + key] || 0) + 1;
        /* (and who asked: the first line of our own code in the stack) */
        const at = (new Error().stack.split('\n').find(l => l.includes('/src/')) || '?').replace(/^.*\/src\//, 'src/').replace(/\?t=\d+/, '').replace(/:\d+\)?$/, (m) => m.replace(')', ''));
        where[at + ' ' + key] = (where[at + ' ' + key] || 0) + (t1 - t0); return r;
      }
      return d.value.apply(this, a);
    };
  }
  const run = (n) => { for (let i = 0; i < n; i++){ B.step(1 / 30, W, H); B.draw(c, W, H); } c.getImageData(0, 0, 1, 1); };
  run(20);
  for (const k in calls) delete calls[k]; blurDraws = blurSum = filterDraws = imgPix = 0;
  const N = Math.max(10, Math.floor(frames / 3));
  run(N);
  const counts = { perFrame: {} };
  for (const k in calls) counts.perFrame[k] = +(calls[k] / N).toFixed(1);
  counts.blurDrawsPerFrame = +(blurDraws / N).toFixed(1); counts.avgBlur = blurDraws ? +(blurSum / blurDraws).toFixed(1) : 0; counts.filterDrawsPerFrame = +(filterDraws / N).toFixed(1);
  counts.imagePixelsPerFrame = Math.round(imgPix / N);
  /* timed pass: a paint after every costly call, minus what an empty paint costs */
  for (const k in calls) delete calls[k];
  let z0 = performance.now(); for (let i = 0; i < 200; i++) c.getImageData(0, 0, 1, 1); const empty = (performance.now() - z0) / 200;
  timing = true; const T = Math.max(6, Math.floor(N / 3)); run(T); timing = false;
  counts.timed = {};
  for (const k in ms){ const n = calls['~' + k] / T; counts.timed[k] = { callsPerFrame: +n.toFixed(1), msPerFrame: +((ms[k] / T) - n * empty).toFixed(2) }; }
  for (const k in orig) proto[k] = orig[k];
  counts.callers = Object.entries(where).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => ({ at: k, msPerFrame: +(v / T - 0).toFixed(2) }));
  return counts;
};

/* In the page: what-if. Time the frame with one cost removed (the picture changes; this is only to learn what each cost is worth). */
const WHATIF = async ({ scale, frames, what }) => {
  const proto = CanvasRenderingContext2D.prototype, undo = [];
  const noSet = (name) => { const d = Object.getOwnPropertyDescriptor(proto, name); Object.defineProperty(proto, name, { configurable: true, get: d.get, set(){ } }); undo.push(() => Object.defineProperty(proto, name, d)); };
  if (what === 'noShadow'){ noSet('shadowBlur'); }
  if (what === 'noFilter'){ noSet('filter'); }
  if (what === 'noPaperCut'){ const m = await import('/src/toolbox/avatar-art.js'); m.setPaperCut((c, box, S, flat) => flat(c)); undo.push(async () => { await import('/src/toolbox/paper-cut.js').then(x => x.installPaperCut()); }); }
  if (what === 'noGradient'){
    for (const k of ['createRadialGradient', 'createLinearGradient']){ const o = proto[k]; proto[k] = function (...a){ const g = o.apply(this, a); const ad = g.addColorStop.bind(g); g.addColorStop = (p, col) => ad(0, col); return g; }; undo.push(() => { proto[k] = o; }); }
  }
  const r = window.__TIME({ scale, frames });
  for (const u of undo) await u();
  return r.draw;
};

async function cpuProfile(p, scale, frames){
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  await cdp.send('Profiler.start');
  await p.evaluate((a) => window.__TIME(a), { scale, frames });
  const { profile } = await cdp.send('Profiler.stop');
  const byId = new Map(profile.nodes.map(n => [n.id, n])), self = new Map();
  profile.samples.forEach((id, i) => self.set(id, (self.get(id) || 0) + (profile.timeDeltas[i] || 0)));
  const parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const nameOf = (n) => { const f = n.callFrame; return (f.functionName || '(anon)') + ' ' + (f.url || '').replace(/^.*\/src\//, 'src/') + ':' + (f.lineNumber + 1); };
  const selfBy = {}, incBy = {}; let total = 0;
  for (const [id, us] of self){
    const n = byId.get(id), key = nameOf(n); selfBy[key] = (selfBy[key] || 0) + us; total += us;
    const seen = new Set(); for (let i = id; i; i = parent.get(i)){ const k = nameOf(byId.get(i)); if (!seen.has(k)){ seen.add(k); incBy[k] = (incBy[k] || 0) + us; } }
  }
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, us]) => ({ fn: k, ms: +(us / 1000 / frames).toFixed(2) }));
  const ours = Object.entries(incBy).filter(([k]) => /src\//.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, us]) => ({ fn: k, msPerFrame: +(us / 1000 / (frames + 20)).toFixed(2) }));
  await cdp.send('Profiler.disable'); await cdp.detach();
  return { perFrameTotalMs: +(total / 1000 / (frames + 20)).toFixed(2), self: top(selfBy, 8).map(x => ({ ...x, ms: +(x.ms * frames / (frames + 20)).toFixed(2) })), ours };
}

async function main(){
  const b = await launch(opt('chrome'));
  const out = {};
  for (const g of GAMES){
    for (const scale of SCALES){
      let p;
      try {
        p = await prepare(b, g);
        const r = await p.evaluate((a) => window.__TIME(a), { scale, frames: FRAMES });
        out[g + '@' + scale] = r; console.log(g, scale, JSON.stringify(r));
        if (PROFILE && scale === SCALES[0]){
          const prof = { base: r.draw };
          prof.counts = await p.evaluate(COUNT, { scale, frames: FRAMES });
          prof.whatIf = {};
          for (const what of ['noShadow', 'noFilter', 'noPaperCut', 'noGradient']){
            const ms = await p.evaluate(WHATIF, { scale, frames: Math.min(FRAMES, 60), what });
            prof.whatIf[what] = +(ms).toFixed(2);
          }
          prof.cpu = await cpuProfile(p, scale, Math.min(FRAMES, 60));
          out[g + '@' + scale].profile = prof;
          console.log('  profile', JSON.stringify(prof));
        }
      } catch (e){ console.log(g, scale, 'ERR', String(e.message).slice(0, 200)); out[g + '@' + scale] = { error: e.message.slice(0, 200) }; }
      if (p) await p.close();
    }
  }
  await b.close();
  if (OUT) writeFileSync(OUT, JSON.stringify(out, null, 1));
}
if (import.meta.url === 'file://' + process.argv[1]) main();
