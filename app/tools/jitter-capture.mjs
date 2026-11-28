/* Capture raw landmark streams from the REAL MediaPipe pose model, fed frames made from ONE still photo of a person plus synthetic
   camera noise and slow motion. Writes numbers only (test/fixtures/jitter-streams.json): the picture is never kept.

     cd app && node tools/jitter-capture.mjs --photo <person.jpg> --models <dir with pose_landmarker_{lite,full}.task> [--which lite,full] [--out file]

   The photo used for the committed numbers: MediaPipe's public sample "pose.jpg" (a man in a yoga pose, arms out; 1000x667)
     https://storage.googleapis.com/mediapipe-assets/pose.jpg      (licence not stated: it is NOT committed, only the numbers are)
   The models: https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_{lite,full}/float16/1/pose_landmarker_{lite,full}.task
   Runs in headless Chromium (Playwright, the CPU delegate), VIDEO mode like the app, frames of 640x360 at 30 a second (timestamps, not wall time).

   Each stream is: WARM looks of nothing moving, STILL (a person standing still), SLOW (the whole picture shifts 6 px a second out for 4 s and
   back for 4 s, and grows 0.4 % a second out and back), STEP (still, then the picture jumps 24 px, holds). Two noise levels:
     normal  Gaussian 6/255 per colour channel, brightness flicker of about +-2 % (a slow random walk)
     dim     the picture at 40 % brightness, Gaussian 11/255, flicker about +-4 % (a dim room: the camera turns its gain up)
   For every look the transform (shift in px, scale) is kept, so the truth of every landmark is known: truth = base + the transform. */
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const photo = opt('photo'), models = opt('models', resolve(HERE, '../public/models'));
const which = (opt('which', 'lite,full')).split(','), OUT = resolve(opt('out', resolve(HERE, '../test/fixtures/jitter-streams.json')));
if (!photo){ console.error('usage: node tools/jitter-capture.mjs --photo person.jpg --models dir [--which lite,full] [--out file]'); process.exit(2); }
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
const TV = resolve(HERE, '../node_modules/@mediapipe/tasks-vision');
const KEEP = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

const PAGE = `<!doctype html><meta charset=utf-8><canvas id=c width=640 height=360></canvas><script type=module>
import { PoseLandmarker, FilesetResolver } from '/vision_bundle.mjs';
const W = 640, H = 360;
const img = new Image(); img.src = '/photo'; await img.decode();
const cv = document.getElementById('c'), cx = cv.getContext('2d', { willReadFrequently: true });
/* the photo scaled to the picture's height, centred; the sides filled by stretching its edge columns */
const ph = H, pw = Math.round(img.width * H / img.height), x0 = Math.round((W - pw) / 2);
const base = document.createElement('canvas'); base.width = W; base.height = H; const bx = base.getContext('2d');
bx.drawImage(img, x0, 0, pw, ph);
bx.drawImage(base, x0, 0, 1, H, 0, 0, x0, H); bx.drawImage(base, x0 + pw - 1, 0, 1, H, x0 + pw, 0, W - x0 - pw, H);
let seed = 12345; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
window.run = async (model, level, plan) => {
  const files = await FilesetResolver.forVisionTasks('/wasm');
  const lm = await PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: '/model/' + model, delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 1,
    minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
  seed = 12345 + (level.sigma * 1000 | 0);
  const out = []; let flick = 0;
  for (let k = 0; k < plan.length; k++){
    const f = plan[k];
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
    cx.setTransform(f.s, 0, 0, f.s, W / 2 * (1 - f.s) + f.dx, H / 2 * (1 - f.s) + f.dy); cx.drawImage(base, 0, 0); cx.setTransform(1, 0, 0, 1, 0, 0);
    const im = cx.getImageData(0, 0, W, H), d = im.data;
    flick = flick * 0.97 + gauss() * level.flicker * 0.25; const gain = level.gain * (1 + Math.max(-2.5 * level.flicker, Math.min(2.5 * level.flicker, flick)));
    for (let i = 0; i < d.length; i += 4){ d[i] = d[i] * gain + gauss() * level.sigma; d[i + 1] = d[i + 1] * gain + gauss() * level.sigma; d[i + 2] = d[i + 2] * gain + gauss() * level.sigma; }
    cx.putImageData(im, 0, 0);
    const r = lm.detectForVideo(cv, Math.round(k * 1000 / 30) + 1);
    out.push(r.landmarks && r.landmarks[0] ? r.landmarks[0].map(p => [p.x, p.y, p.visibility]) : null);
  }
  return out;
};
window.ready = true;
</script>`;

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.html': 'text/html' };
const srv = createServer((q, r) => {
  const u = q.url.split('?')[0];
  try {
    let f, type;
    if (u === '/'){ r.setHeader('content-type', 'text/html'); return r.end(PAGE); }
    else if (u === '/photo'){ f = photo; type = 'image/jpeg'; }
    else if (u === '/vision_bundle.mjs') f = resolve(TV, 'vision_bundle.mjs');
    else if (u.startsWith('/wasm/')) f = resolve(TV, 'wasm', u.slice(6));
    else if (u.startsWith('/model/')) f = resolve(models, u.slice(7));
    else { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', type || MIME[extname(f)] || 'application/octet-stream'); r.end(readFileSync(f));
  } catch (e){ r.statusCode = 404; r.end(String(e)); }
});
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const base = 'http://127.0.0.1:' + srv.address().port;

/* the plan: the transform of every look */
const SEG = { warm: 20, still: 180, slow: 240, step: 60 };
function makePlan(){
  const plan = [], push = (n, f) => { for (let i = 0; i < n; i++) plan.push(f(i)); };
  push(SEG.warm, () => ({ dx: 0, dy: 0, s: 1 }));
  push(SEG.still, () => ({ dx: 0, dy: 0, s: 1 }));
  push(SEG.slow, (i) => { const t = i / 30, u = t < 4 ? t : 8 - t; return { dx: 6 * u, dy: 3 * u, s: 1 + 0.004 * u }; });
  push(SEG.step, (i) => ({ dx: i < 20 ? 0 : 24, dy: 0, s: 1 }));
  return plan;
}
const LEVELS = { normal: { sigma: 6, gain: 1, flicker: 0.02 }, dim: { sigma: 11, gain: 0.4, flicker: 0.04 } };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
page.on('console', m => { if (m.type() === 'error') console.error('page:', m.text()); });
page.on('pageerror', e => console.error('pageerror:', e.message));
await page.goto(base + '/'); await page.waitForFunction('window.ready === true', null, { timeout: 60000 });
const plan = makePlan();
const result = { note: 'Landmarks (x, y as 1e-5 of the picture, v as 1e-3) that the real MediaPipe pose_landmarker (float16) gave in headless Chromium (CPU delegate, VIDEO mode) for frames made from ONE still photo of a person (MediaPipe sample pose.jpg) with synthetic noise and slow motion; no picture is kept. Made by app/tools/jitter-capture.mjs.',
  fps: 30, size: [640, 360], keep: KEEP, segs: SEG, plan: plan.map(f => [f.dx, f.dy, +f.s.toFixed(5)]), levels: LEVELS, streams: {} };
for (const m of which){
  for (const [name, lv] of Object.entries(LEVELS)){
    const t0 = Date.now();
    const raw = await page.evaluate(([model, level, p]) => window.run(model, level, p), [`pose_landmarker_${m}.task`, lv, plan]);
    const miss = raw.filter(x => !x).length;
    result.streams[`${m}-${name}`] = raw.map(f => f ? f.flatMap((p, i) => KEEP.includes(i) ? [Math.round(p[0] * 1e5), Math.round(p[1] * 1e5), Math.round((p[2] ?? 0) * 1e3)] : []) : null);
    console.log(`${m} ${name}: ${raw.length} looks, ${miss} without a body, ${(Date.now() - t0) / 1000 | 0} s`);
  }
}
await browser.close(); srv.close();
const txt = JSON.stringify(result);
writeFileSync(OUT, txt);
console.log('wrote', OUT, (txt.length / 1e6).toFixed(2), 'MB');
