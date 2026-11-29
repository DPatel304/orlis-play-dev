/* How well does the body tracker (MediaPipe pose_landmarker lite / full / heavy) work on grayscale and (simulated) near-infrared pictures, compared
   with colour? Measurement only: nothing in the app uses this. Writes numbers only (test/fixtures/ir-pose-results.json); no picture is kept.

     cd app && node tools/ir-pose-bench.mjs [--models lite,full,heavy] [--jitter-models lite,full] [--out file] [--cache dir] [--only 3,5] [--quick] [--dump dir (PNG of every variant, to look at; then stops)]

   Pictures: downloaded again every run from the URLs in PICS below (cached in <tmp>/orlis-ir-pose, never in the repo). Models: downloaded the same way
   from storage.googleapis.com/mediapipe-models (cached, never committed). Headless Chromium (Playwright, CPU delegate) like jitter-capture.mjs.
   The report with the licences, the recipe and the findings is docs/ir-pose-test.md.

   Variants (every picture is first placed on a 1280x800 frame, the OV9281's size, picture centred, dark grey sides):
     a  colour (the reference)                      b  plain grayscale (luminance 0.2126 R + 0.7152 G + 0.0722 B)
     c1 simulated NIR, mild                         c2 simulated NIR, strong        (recipe: see simIR() below and the report)
     d1 c2 + one illuminator by the camera (inverse-square-like fall-off from the centre) + sensor noise 5/255
     d2 the same with noise 12/255
     e  d1 with the noise added at 1280x800 and the frame then shrunk to 640x400 (canvas drawImage: what the tracker does to a bigger picture)
     controls: d0 (c2 + illuminator, no noise), k (colour + illuminator + noise 5), g (gray + illuminator + noise 5), f (k shrunk to 640x400):
               what colour does under the same vignette, noise and shrinking, so the effect of the infrared recipe itself can be told apart
   Agreement: a pose of a variant is matched to a colour pose (same model) when the mean distance of shoulders and hips is under 0.5 torso lengths;
   per-landmark distance / torso length, only for landmarks the colour result saw (visibility >= 0.5). The noisy variants (d1, d2, e) use 3 noise seeds.
   Jitter: one still picture, 20 warm + 100 looks in VIDEO mode, fresh noise every look (Gaussian 6/255, brightness flicker about 2 %): RMS of a landmark
   about its own mean, as a share of the torso length. */
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
const HERE = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const flag = (n) => argv.includes('--' + n);
const MODELS = opt('models', 'lite,full,heavy').split(',');
const JMODELS = opt('jitter-models', 'lite,full').split(',').filter(Boolean);
const OUT = resolve(opt('out', resolve(HERE, '../test/fixtures/ir-pose-results.json')));
const CACHE = resolve(opt('cache', join(tmpdir(), 'orlis-ir-pose')));
const QUICK = flag('quick');
const ONLY = opt('only') ? opt('only').split(',').map(Number) : null;
const TV = resolve(HERE, '../node_modules/@mediapipe/tasks-vision');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');

/* ---- the pictures. kind: s single person, m several people, c children. licence: as far as it could be confirmed (see the report). ---- */
const MP = 'https://storage.googleapis.com/mediapipe-assets/';
const RAW = 'https://raw.githubusercontent.com/';
const OP = RAW + 'CMU-Perceptual-Computing-Lab/openpose/master/examples/media/COCO_val2014_';
const PICS = [
  { id: 'mp-pose', url: MP + 'pose.jpg', kind: 's', lic: 'MediaPipe sample picture (Apache-2.0 repository; picture licence not stated)', what: 'man, yoga warrior pose, beach, full body' },
  { id: 'mp-fullheight', url: MP + 'male_full_height_hands.jpg', kind: 's', lic: 'MediaPipe sample picture (Apache-2.0 repository; picture licence not stated)', what: 'man standing, indoors, full body, dark clothes' },
  { id: 'coco-785-skier', url: RAW + 'open-mmlab/mmpose/main/tests/data/coco/000000000785.jpg', kind: 's', lic: 'CC BY 2.0 (COCO licence id 4, from the annotation file in the mmpose repository)', what: 'skier, outdoors, full body' },
  { id: 'coco-474-boy', url: OP + '000000000474.jpg', kind: 'sc', lic: 'COCO val2014 image, Flickr licence not confirmed here', what: 'boy playing on grass, full body' },
  { id: 'coco-564-tennis', url: OP + '000000000564.jpg', kind: 's', lic: 'COCO val2014 image, Flickr licence not confirmed here', what: 'tennis player moving, full body' },
  { id: 'coco-294-kitchen', url: OP + '000000000294.jpg', kind: 's', lic: 'COCO val2014 image, Flickr licence not confirmed here', what: 'man indoors, grey shirt, arm raised, hips and up' },
  { id: 'coco-459-suit', url: OP + '000000000459.jpg', kind: 's', lic: 'COCO val2014 image, Flickr licence not confirmed here', what: 'man in dark suit with camera, indoors, thighs up' },
  { id: 'portrait-gov', url: MP + 'portrait.jpg', kind: 's', lic: 'official US government portrait (public domain, US Government work); hosted as a MediaPipe sample', what: 'man in dark suit, arms crossed, indoors, hips up' },
  { id: 'mp-business', url: MP + 'business-person.png', kind: 's', lic: 'MediaPipe sample picture (picture licence not stated)', what: 'woman in dark blazer, white background, hips up' },
  { id: 'mp-children', url: MP + 'segmentation_input_rotation0.jpg', kind: 'mc', lic: 'MediaPipe sample picture (picture licence not stated)', what: 'two girls and a woman with a horse, upper bodies, 257x257' },
  { id: 'coco-241-room', url: OP + '000000000241.jpg', kind: 'm', lic: 'COCO val2014 image, Flickr licence not confirmed here', what: 'tall man standing, several people sitting, indoors' },
  { id: 'coco-536-women', url: OP + '000000000536.jpg', kind: 'm', lic: 'COCO val2014 image, Flickr licence not confirmed here', what: 'three women sitting, indoors' },
  { id: 'coco-328-bench', url: OP + '000000000328.jpg', kind: 'm', lic: 'COCO val2014 image, Flickr licence not confirmed here', what: 'three men on a bench, black and white photograph' },
  { id: 'coco-192-baseball', url: OP + '000000000192.jpg', kind: 'm', lic: 'COCO val2014 image, Flickr licence not confirmed here', what: 'baseball batter, catcher, umpire, outdoors' },
  { id: 'coco-196141-baseball', url: RAW + 'open-mmlab/mmpose/main/tests/data/coco/000000196141.jpg', kind: 'm', lic: 'CC BY-NC-SA 2.0 (COCO licence id 1, from the annotation file in the mmpose repository)', what: 'baseball batter and catcher, outdoors' },
  { id: 'coco-197388-skiers', url: RAW + 'open-mmlab/mmpose/main/tests/data/coco/000000197388.jpg', kind: 'm', lic: 'CC BY-NC-ND 2.0 (COCO licence id 3, from the annotation file in the mmpose repository)', what: 'cross-country skiers, outdoors' },
  { id: 'yolo-bus', url: RAW + 'ultralytics/yolov5/master/data/images/bus.jpg', kind: 'm', lic: 'Ultralytics sample picture (AGPL-3.0 repository; picture licence not stated)', what: 'people walking by a bus, street, full bodies' },
  { id: 'openpifpaf-surf', url: RAW + 'vita-epfl/openpifpaf/main/docs/coco/000000081988.jpg', kind: 'm', lic: 'COCO image shown in the openpifpaf docs, Flickr licence not confirmed here', what: 'surfers on a beach, small figures, one with arms out' },
];
const MODEL_URL = (m) => 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_' + m + '/float16/1/pose_landmarker_' + m + '.task';

mkdirSync(CACHE, { recursive: true });
function fetchTo(url, file){
  if (existsSync(file) && statSync(file).size > 1000) return true;
  try { execFileSync('curl', ['-sSL', '--fail', '-m', '300', '-o', file, url], { stdio: ['ignore', 'ignore', 'pipe'] }); return statSync(file).size > 1000; }
  catch (e){ console.error('download failed:', url, String(e.stderr || e.message).trim().slice(0, 120)); return false; }
}
const pics = [];
PICS.forEach((p, i) => { if (ONLY && !ONLY.includes(i)) return; const f = join(CACHE, 'pic' + i + extname(p.url)); if (fetchTo(p.url, f)) pics.push({ ...p, i, file: f }); else console.error('skipping', p.id); });
for (const m of new Set([...MODELS, ...JMODELS])){
  const f = join(CACHE, 'pose_landmarker_' + m + '.task');
  const lite = resolve(HERE, '../public/models/pose_landmarker_lite.task');
  if (m === 'lite' && !existsSync(f) && existsSync(lite)) copyFileSync(lite, f);
  if (!fetchTo(MODEL_URL(m), f)){ console.error('model', m, 'unavailable'); process.exit(1); }
}
console.log(pics.length + ' of ' + PICS.length + ' pictures, models ' + MODELS.join(','));

/* ---- the page: renders the variants and runs the landmarker ---- */
const PAGE = `<!doctype html><meta charset=utf-8><script type=module>
import { PoseLandmarker, FilesetResolver } from '/vision_bundle.mjs';
const SW = 1280, SH = 800;
const files = await FilesetResolver.forVisionTasks('/wasm');
const clamp = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
let seed = 1; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* picture on the sensor frame: scaled to fit, centred, dark grey sides */
async function frameOf(i){
  const img = new Image(); img.src = '/pic/' + i; await img.decode();
  const c = mk(SW, SH), x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#181818'; x.fillRect(0, 0, SW, SH);
  const s = Math.min(SW / img.width, SH / img.height), w = img.width * s, h = img.height * s;
  x.imageSmoothingQuality = 'high'; x.drawImage(img, (SW - w) / 2, (SH - h) / 2, w, h);
  return { c, d: x.getImageData(0, 0, SW, SH), w, h };
}

/* Simulated near infrared (850 nm) from an RGB picture. A SIMULATION from what is known about 850 nm photos, not real IR:
   mono from mostly red (0.75 R + 0.2 G + 0.05 B); skin lifted and smoothed (skin is a weak absorber there, subsurface scatter softens it);
   saturated dyed cloth pushed toward light grey with a raised gamma and compressed contrast (many dyes are transparent to NIR);
   foliage bright (chlorophyll reflects strongly past 700 nm). Masks are soft colour rules (hue, saturation, value), so they are crude. */
const IR = {
  mild:   { skinLift: 0.06, skinSmooth: 0.40, dyeGamma: 1.25, dyeCompress: 0.45, dyeGrey: 0.25, foliage: 0.40 },
  strong: { skinLift: 0.12, skinSmooth: 0.75, dyeGamma: 1.70, dyeCompress: 0.85, dyeGrey: 0.50, foliage: 0.70 },
};
function simIR(src, level){
  const P = IR[level], d = src.data, n = SW * SH, L = new Float32Array(n), skinM = new Float32Array(n);
  for (let k = 0, i = 0; k < n; k++, i += 4){
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx, s = mx > 0 ? (mx - mn) / mx : 0;
    let h = 0; const dl = mx - mn;
    if (dl > 1e-6){ h = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4; h *= 60; if (h > 180) h -= 360; }
    const skin = ss(-8, 8, h) * (1 - ss(38, 52, h)) * ss(0.12, 0.25, s) * (1 - ss(0.62, 0.85, s)) * ss(0.2, 0.35, v);
    const fol = ss(60, 80, h) * (1 - ss(165, 185, h)) * ss(0.12, 0.3, s) * ss(0.08, 0.2, v);
    const dye = ss(0.3, 0.65, s) * (1 - skin) * (1 - fol) * ss(0.12, 0.3, v);   /* (dark pixels: hue is only noise there) */
    let l = 0.75 * r + 0.2 * g + 0.05 * b;
    const ld = 0.62 + (Math.pow(l, 1 / P.dyeGamma) - 0.62) * (1 - 0.65 * P.dyeCompress);
    l = lerp(l, ld, dye); l = lerp(l, 0.72, dye * P.dyeGrey * 0.5);
    l += fol * P.foliage * (1 - l) * 0.6;
    l += skin * P.skinLift * (1 - l);
    L[k] = l; skinM[k] = skin;
  }
  /* smoother skin: blend toward a blurred copy where the skin mask is high */
  const g1 = mk(SW, SH), x1 = g1.getContext('2d', { willReadFrequently: true }), im = x1.createImageData(SW, SH);
  for (let k = 0, i = 0; k < n; k++, i += 4){ const q = clamp(L[k]) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = q; im.data[i + 3] = 255; }
  x1.putImageData(im, 0, 0);
  const g2 = mk(SW, SH), x2 = g2.getContext('2d', { willReadFrequently: true }); x2.filter = 'blur(3px)'; x2.drawImage(g1, 0, 0); x2.filter = 'none';
  const bl = x2.getImageData(0, 0, SW, SH).data;
  for (let k = 0, i = 0; k < n; k++, i += 4) L[k] = lerp(L[k], bl[i] / 255, skinM[k] * P.skinSmooth);
  return L;
}
function lumaOf(src){ const d = src.data, n = SW * SH, L = new Float32Array(n); for (let k = 0, i = 0; k < n; k++, i += 4) L[k] = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; return L; }
/* one illuminator by the camera: brightness falls off with the distance from the centre, 1 / (1 + (r / 0.75)^2), r = 1 at the corner */
const GAIN = (() => { const g = new Float32Array(SW * SH), hd = Math.hypot(SW / 2, SH / 2); for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++){ const r = Math.hypot(x - SW / 2, y - SH / 2) / hd; g[y * SW + x] = 1 / (1 + (r / 0.75) * (r / 0.75)); } return g; })();

const cache = {};   /* per picture: its frame and the noise-free mono looks */
async function prep(i){
  if (cache.i === i) return cache;
  const f = await frameOf(i);
  cache.i = i; cache.f = f; cache.gray = lumaOf(f.d); cache.mild = simIR(f.d, 'mild'); cache.strong = simIR(f.d, 'strong');
  return cache;
}
/* a variant, noise included, as a canvas of the size the tracker is fed. spec: { mode: 'colour'|'gray'|'mild'|'strong', illum, noise, down, flick } */
function render(C, spec){
  const out = mk(SW, SH), x = out.getContext('2d', { willReadFrequently: true }), im = x.createImageData(SW, SH), o = im.data, n = SW * SH, sg = spec.noise || 0, fl = spec.flick || 1;
  if (spec.mode === 'colour'){
    const s = C.f.d.data;
    for (let k = 0, i = 0; k < n; k++, i += 4){ const q = fl * (spec.illum ? GAIN[k] : 1); o[i] = s[i] * q + (sg ? gauss() * sg : 0); o[i + 1] = s[i + 1] * q + (sg ? gauss() * sg : 0); o[i + 2] = s[i + 2] * q + (sg ? gauss() * sg : 0); o[i + 3] = 255; }
  } else {
    const L = C[spec.mode];
    for (let k = 0, i = 0; k < n; k++, i += 4){
      let q = clamp(L[k]) * 255 * (spec.illum ? GAIN[k] : 1) * fl;
      if (sg) q += gauss() * sg * (0.6 + 0.4 * Math.sqrt(q / 255));
      o[i] = o[i + 1] = o[i + 2] = q; o[i + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
  if (!spec.down) return out;
  const sm = mk(SW / 2, SH / 2); sm.getContext('2d').drawImage(out, 0, 0, SW / 2, SH / 2); return sm;
}
const pack = (r) => (r.landmarks || []).map(p => p.map(q => [+q.x.toFixed(5), +q.y.toFixed(5), +(q.visibility ?? 0).toFixed(3), q.presence == null ? null : +q.presence.toFixed(3)]));
const lms = {};
async function landmarker(model, mode, num){
  return PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: '/model/pose_landmarker_' + model + '.task', delegate: 'CPU' }, runningMode: mode, numPoses: num,
    minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
}
/* all variants of one picture in IMAGE mode (specs: list of { name, spec, seeds }) */
window.still = async (model, i, specs) => {
  const C = await prep(i); lms[model] = lms[model] || await landmarker(model, 'IMAGE', 4);
  const out = { size: [C.f.w / SW, C.f.h / SH], runs: [] };
  for (const s of specs) for (let k = 0; k < s.seeds; k++){
    seed = 1000 * (i + 1) + 17 * k + 3;
    const cv = render(C, s.spec); const t0 = performance.now(); const r = lms[model].detect(cv); const ms = performance.now() - t0;
    out.runs.push({ name: s.name, seed: k, ms: +ms.toFixed(1), w: cv.width, h: cv.height, poses: pack(r) });
  }
  return out;
};
/* JITTER: one still picture, warm + n looks in VIDEO mode, fresh noise per look; returns per look the first pose (or null) */
window.jitter = async (model, i, spec, warm, n) => {
  const C = await prep(i), lm = await landmarker(model, 'VIDEO', 1); seed = 777 + i; let flick = 0; const out = [], times = [];
  for (let k = 0; k < warm + n; k++){
    flick = flick * 0.97 + gauss() * 0.02 * 0.25; const fl = 1 + Math.max(-0.05, Math.min(0.05, flick));
    const cv = render(C, { ...spec, flick: fl }); const t0 = performance.now(); const r = lm.detectForVideo(cv, Math.round(k * 1000 / 30) + 1); const ms = performance.now() - t0;
    if (k >= warm){ const p = pack(r)[0]; out.push(p || null); times.push(ms); }
  }
  lm.close(); return { frames: out, ms: times, w: SW >> (spec.down ? 1 : 0), h: SH >> (spec.down ? 1 : 0) };
};
/* for looking at the variants (--dump dir): a small PNG of one variant */
window.dump = async (i, spec) => { const C = await prep(i); seed = 5; const cv = render(C, spec), o = mk(480, 300); o.getContext('2d').drawImage(cv, 0, 0, 480, 300); return o.toDataURL('image/png'); };
window.ready = true;
</script>`;

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png' };
const srv = createServer((q, r) => {
  const u = q.url.split('?')[0];
  try {
    let f;
    if (u === '/'){ r.setHeader('content-type', 'text/html'); return r.end(PAGE); }
    else if (u.startsWith('/pic/')) f = pics.find(p => p.i === +u.slice(5)).file;
    else if (u === '/vision_bundle.mjs') f = resolve(TV, 'vision_bundle.mjs');
    else if (u.startsWith('/wasm/')) f = resolve(TV, 'wasm', u.slice(6));
    else if (u.startsWith('/model/')) f = join(CACHE, u.slice(7));
    else { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', MIME[extname(f)] || 'application/octet-stream'); r.end(readFileSync(f));
  } catch (e){ r.statusCode = 404; r.end(String(e)); }
});
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
page.setDefaultTimeout(0);
page.on('console', m => { if (m.type() === 'error') console.error('page:', m.text()); });
page.on('pageerror', e => console.error('pageerror:', e.message));
await page.goto('http://127.0.0.1:' + srv.address().port + '/'); await page.waitForFunction('window.ready === true', null, { timeout: 60000 });

/* ---- the variants ---- */
const VARIANTS = [
  { name: 'a colour', key: 'a', spec: { mode: 'colour' }, seeds: 1 },
  { name: 'b grayscale', key: 'b', spec: { mode: 'gray' }, seeds: 1 },
  { name: 'c1 sim IR mild', key: 'c1', spec: { mode: 'mild' }, seeds: 1 },
  { name: 'c2 sim IR strong', key: 'c2', spec: { mode: 'strong' }, seeds: 1 },
  { name: 'd1 IR + illuminator + noise 5', key: 'd1', spec: { mode: 'strong', illum: true, noise: 5 }, seeds: 3 },
  { name: 'd2 IR + illuminator + noise 12', key: 'd2', spec: { mode: 'strong', illum: true, noise: 12 }, seeds: 3 },
  { name: 'e mono 640x400 (d1, shrunk)', key: 'e', spec: { mode: 'strong', illum: true, noise: 5, down: true }, seeds: 3 },
  /* controls, to tell what the infrared recipe does from what the vignette, the noise and the shrinking do on their own */
  { name: 'k colour + illuminator + noise 5 (control)', key: 'k', spec: { mode: 'colour', illum: true, noise: 5 }, seeds: 3 },
  { name: 'g grayscale + illuminator + noise 5 (control)', key: 'g', spec: { mode: 'gray', illum: true, noise: 5 }, seeds: 3 },
  { name: 'f colour + illuminator + noise 5, shrunk to 640x400 (control)', key: 'f', spec: { mode: 'colour', illum: true, noise: 5, down: true }, seeds: 3 },
  { name: 'd0 IR strong + illuminator, no noise', key: 'd0', spec: { mode: 'strong', illum: true }, seeds: 1 },
].map(v => ({ ...v, seeds: QUICK ? 1 : v.seeds }));

const DUMP = opt('dump');
if (DUMP){
  mkdirSync(DUMP, { recursive: true });
  for (const p of pics) for (const v of VARIANTS){
    const u = await page.evaluate(([i, sp]) => window.dump(i, sp), [p.i, v.spec]);
    writeFileSync(join(DUMP, p.id + '_' + v.key + '.png'), Buffer.from(u.split(',')[1], 'base64'));
  }
  await browser.close(); srv.close(); console.log('dumped to', DUMP); process.exit(0);
}

/* ---- geometry and statistics ---- */
const LM = { shoulder: [11, 12], elbow: [13, 14], wrist: [15, 16], hip: [23, 24], knee: [25, 26], ankle: [27, 28] };
const GROUPS = Object.keys(LM), ANCH = [11, 12, 23, 24], ALL12 = [].concat(...Object.values(LM));
const mean = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const pct = (a, q) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const k = (s.length - 1) * q, lo = Math.floor(k); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (k - lo); };
const r3 = (x) => x == null ? null : Math.round(x * 1000) / 1000;
const dist = (p, q, W, H) => Math.hypot((p[0] - q[0]) * W, (p[1] - q[1]) * H);
function torso(p, W, H){ const mid = (a, b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2]; return dist(mid(11, 12), mid(23, 24), W, H); }
function matchPoses(ref, got, W, H){
  const pairs = []; ref.forEach((a, ia) => got.forEach((b, ib) => { const t = torso(a, W, H) || 1; pairs.push({ ia, ib, c: mean(ANCH.map(k => dist(a[k], b[k], W, H))) / t }); }));
  pairs.sort((x, y) => x.c - y.c); const ua = new Set(), ub = new Set(), out = [];
  for (const p of pairs){ if (p.c > 0.5 || ua.has(p.ia) || ub.has(p.ib)) continue; ua.add(p.ia); ub.add(p.ib); out.push(p); }
  return out;
}

const result = { note: 'Numbers from the REAL MediaPipe pose_landmarker (float16; headless Chromium, CPU delegate) on pictures made from 18 downloaded photographs (none kept) and simulated grayscale / near-infrared variants of them. Made by app/tools/ir-pose-bench.mjs; read docs/ir-pose-test.md first: the infrared is a simulation.',
  frame: [1280, 800], variants: VARIANTS.map(v => ({ key: v.key, name: v.name, spec: v.spec, seeds: v.seeds })), pictures: pics.map(p => ({ id: p.id, kind: p.kind, url: p.url, lic: p.lic, what: p.what })), models: {}, jitter: {} };
const stat = {};  /* model -> variant -> pooled stuff */
for (const m of MODELS){
  const S = {}; VARIANTS.forEach(v => S[v.key] = { ref: 0, hit: 0, extra: 0, perKind: {}, err: Object.fromEntries(GROUPS.map(g => [g, []])), vis: [], pres: [], ms: [], poses: 0 });
  const perPic = {}; let refCount = {};
  for (const p of pics){
    const t0 = Date.now();
    const res = await page.evaluate(([model, i, specs]) => window.still(model, i, specs), [m, p.i, VARIANTS.map(v => ({ name: v.key, spec: v.spec, seeds: v.seeds }))]);
    const fw = 1280, fh = 800;   /* landmarks are shares of the 1280x800 frame (variant e is 640x400: same shape) */
    const ref = res.runs.find(r => r.name === 'a').poses; refCount[p.id] = ref.length;
    perPic[p.id] = {};
    for (const run of res.runs){
      const S1 = S[run.name], got = run.poses, pr = matchPoses(ref, got, fw, fh);
      S1.ref += ref.length; S1.hit += pr.length; S1.extra += got.length - pr.length; S1.ms.push(run.ms); S1.poses += got.length;
      for (const pose of got) for (const k of ALL12){ S1.vis.push(pose[k][2]); if (pose[k][3] != null) S1.pres.push(pose[k][3]); }
      for (const kk of p.kind){ const b = S1.perKind[kk] = S1.perKind[kk] || { ref: 0, hit: 0 }; b.ref += ref.length; b.hit += pr.length; }
      const picErr = { wrist: [], hip: [] };
      for (const q of pr){
        const a = ref[q.ia], b = got[q.ib], t = torso(a, fw, fh); if (t < 15) continue;
        for (const g of GROUPS) for (const k of LM[g]){ if (a[k][2] < 0.5) continue; const e = dist(a[k], b[k], fw, fh) / t; S1.err[g].push(e); if (picErr[g]) picErr[g].push(e); }
      }
      const pp = perPic[p.id][run.name] = perPic[p.id][run.name] || { ref: ref.length, found: [], extra: [], wrist: [], hip: [] };
      pp.found.push(pr.length); pp.extra.push(got.length - pr.length); pp.wrist.push(r3(mean(picErr.wrist))); pp.hip.push(r3(mean(picErr.hip)));
    }
    console.log(m + ' ' + p.id + ': ' + ref.length + ' in colour, ' + ((Date.now() - t0) / 1000 | 0) + ' s');
  }
  stat[m] = S;
  result.models[m] = { coloursPeople: refCount, perPicture: perPic, variants: Object.fromEntries(VARIANTS.map(v => { const s = S[v.key];
    return [v.key, { detection: r3(s.hit / s.ref), found: s.hit, ofColourPeople: s.ref, extraPoses: s.extra, meanMs: r3(mean(s.ms)), medianMs: r3(pct(s.ms, 0.5)),
      detectionByKind: Object.fromEntries(Object.entries(s.perKind).map(([k, b]) => [k, { found: b.hit, of: b.ref, rate: r3(b.hit / b.ref) }])),
      agreeMean: Object.fromEntries(GROUPS.map(g => [g, r3(mean(s.err[g]))])), agreeP90: Object.fromEntries(GROUPS.map(g => [g, r3(pct(s.err[g], 0.9))])), agreeN: Object.fromEntries(GROUPS.map(g => [g, s.err[g].length])),
      visibility: r3(mean(s.vis)), presence: r3(mean(s.pres)) }]; })) };
}

/* ---- jitter at rest: the three clearest single people ---- */
const JPICS = ['mp-pose', 'mp-fullheight', 'coco-785-skier'].map(id => pics.find(p => p.id === id)).filter(Boolean);
const JV = ['a', 'b', 'd1', 'e'].map(k => VARIANTS.find(v => v.key === k)), JNOISE = 6, WARM = 20, NJ = QUICK ? 40 : 100;
for (const m of JMODELS){
  result.jitter[m] = {};
  for (const p of JPICS){
    const rows = {}; let tor = null, refMean = null;
    for (const v of JV){
      const spec = { ...v.spec, noise: JNOISE };
      const res = await page.evaluate(([model, i, sp, w, n]) => window.jitter(model, i, sp, w, n), [m, p.i, spec, WARM, NJ]);
      const fr = res.frames.filter(Boolean), W = 1280, H = 800;
      const mp = (k) => [mean(fr.map(f => f[k][0])), mean(fr.map(f => f[k][1]))];
      if (v.key === 'a'){ tor = fr.length ? mean(fr.map(f => torso(f, W, H))) : null; refMean = fr.length ? Object.fromEntries(ALL12.map(k => [k, mp(k)])) : null; }
      const rms = (k) => { const c = mp(k); return Math.sqrt(mean(fr.map(f => ((f[k][0] - c[0]) * W) ** 2 + ((f[k][1] - c[1]) * H) ** 2))) / tor; };
      rows[v.key] = { lost: NJ - fr.length, ms: r3(pct(res.ms, 0.5)),
        wrist: tor && fr.length > 10 ? r3(mean(LM.wrist.map(rms))) : null, hip: tor && fr.length > 10 ? r3(mean(LM.hip.map(rms))) : null,
        shoulder: tor && fr.length > 10 ? r3(mean(LM.shoulder.map(rms))) : null, knee: tor && fr.length > 10 ? r3(mean(LM.knee.map(rms))) : null,
        /* where the mean sits against the colour run's mean (does it settle on the same place?), as a share of the torso */
        offset: tor && refMean && fr.length > 10 ? r3(mean(ALL12.map(k => Math.hypot((mp(k)[0] - refMean[k][0]) * W, (mp(k)[1] - refMean[k][1]) * H)) ) / tor) : null };
    }
    result.jitter[m][p.id] = { torsoPx: tor == null ? null : Math.round(tor), frames: NJ, noise: JNOISE, rows };
    console.log('jitter ' + m + ' ' + p.id + ' ' + JSON.stringify(rows));
  }
}
await browser.close(); srv.close();
writeFileSync(OUT, JSON.stringify(result));
console.log('wrote', OUT, (JSON.stringify(result).length / 1e3).toFixed(0), 'kB');
