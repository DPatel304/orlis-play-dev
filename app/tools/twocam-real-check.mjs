/* A short check of the two-camera code on the REAL pose model (MediaPipe pose_landmarker lite, in headless Chromium, like tools/jitter-capture.mjs and
   tools/ir-pose-bench.mjs). Nothing in the app uses this; it writes numbers only and keeps no picture.

     cd app && node tools/twocam-real-check.mjs [--out file.json] [--cache dir] [--only 0,1]

   WHAT IT CAN AND CANNOT DO. There are no webcams here and no second view of a real room, so camera B is a VIRTUAL one made from a still photograph of one
   person (downloaded each run, cached in the temp folder, never in the repo): the person is taken as a flat figure about 3 m from the cameras (from the size
   of their torso), and a second camera 1 m to the side sees that figure moved sideways by the disparity (focal length 1.26 picture heights, as the layout
   has it), with fresh sensor noise. So the model's own look at B is real (it can differ from its look at A: different noise, a different edge), but the
   geometry is the flat-figure case, which the layout fits exactly: it shows that the real model's points go through matching and combining as the
   synthetic ones do, not that a real room's stereo is right. The occluded view is the same picture with a grey rectangle over one forearm (what a
   grown-up in front of a child does to one arm): what the real model does there (gives up on the joints, or invents them) is the real part.
   Then: what the model finds in A, B and the occluded A; whether the pair is matched; and how far the occluded arm's wrist and elbow are from where the
   model put them in the clean A, before (A occluded alone) and after (combined with B).                                                              */
import '../test/harness/browser.mjs';
import { register } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
register('../test/harness/hooks.mjs', import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const CACHE = resolve(opt('cache', join(tmpdir(), 'orlis-twocam-real')));
const ONLY = opt('only') ? opt('only').split(',').map(Number) : null;
const TV = resolve(HERE, '../node_modules/@mediapipe/tasks-vision');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
const { TwoCam } = await import('../src/tracking/crossview.js');
const { defaultCalibration, FL } = await import('../src/tracking/stereo.js');

const MP = 'https://storage.googleapis.com/mediapipe-assets/';
const PICS = [
  { id: 'mp-fullheight', url: MP + 'male_full_height_hands.jpg', what: 'man standing, indoors, full body (MediaPipe sample picture; licence not stated)', arm: 'right' },
  { id: 'mp-pose', url: MP + 'pose.jpg', what: 'man, yoga warrior pose, beach (MediaPipe sample picture; licence not stated)', arm: 'right' },
  { id: 'portrait-gov', url: MP + 'portrait.jpg', what: 'man in a dark suit, arms crossed (US government portrait, public domain)', arm: 'left' }
];
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
mkdirSync(CACHE, { recursive: true });
function fetchTo(url, file){
  if (existsSync(file) && statSync(file).size > 1000) return true;
  try { execFileSync('curl', ['-sSL', '--fail', '-m', '300', '-o', file, url], { stdio: ['ignore', 'ignore', 'pipe'] }); return statSync(file).size > 1000; }
  catch (e){ console.error('download failed:', url); return false; }
}
const pics = PICS.map((p, i) => ({ ...p, i, file: join(CACHE, 'pic' + i + extname(p.url)) })).filter(p => (!ONLY || ONLY.includes(p.i)) && fetchTo(p.url, p.file));
if (!pics.length || !fetchTo(MODEL, join(CACHE, 'lite.task'))){ console.log('the real model or the pictures could not be fetched here: no real-model check was made'); process.exit(0); }

const PAGE = `<!doctype html><meta charset=utf-8><script type=module>
import { PoseLandmarker, FilesetResolver } from '/vision_bundle.mjs';
const W = 640, H = 360;
const files = await FilesetResolver.forVisionTasks('/wasm');
const lm = await PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: '/model/lite.task', delegate: 'CPU' }, runningMode: 'IMAGE', numPoses: 2, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
let seed = 1; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
const pack = (r) => (r.landmarks || []).map(p => p.map(q => [q.x, q.y, q.visibility ?? 0]));
/* the picture on a W x H frame, scaled to the frame's height, shifted right by dx pixels (a second camera to the side), optional noise and a grey patch (x0, y0, x1, y1 in frame pixels) */
function frame(im, dx, noise, patch){
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#808080'; c.fillRect(0, 0, W, H);
  const s = Math.min(H / im.height, W / im.width), w = im.width * s, h = im.height * s;
  c.drawImage(im, (W - w) / 2 + dx, (H - h) / 2, w, h);
  if (patch){ c.fillStyle = '#7a7a7a'; c.fillRect(patch[0], patch[1], patch[2] - patch[0], patch[3] - patch[1]); }
  if (noise){ const d = c.getImageData(0, 0, W, H); for (let i = 0; i < d.data.length; i += 4){ const n = gauss() * noise; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } c.putImageData(d, 0, 0); }
  return cv;
}
window.run = async (i, dxFn, patchFn) => {
  const im = await load('/pic/' + i);
  const A = pack(lm.detect(frame(im, 0, 3, null)));
  const dx = dxFn(A);
  const B = pack(lm.detect(frame(im, dx, 3, null)));
  const patch = patchFn(A);
  const Ao = patch ? pack(lm.detect(frame(im, 0, 3, patch))) : null;
  return { A, B, Ao, dx, patch, W, H };
};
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
page.on('pageerror', e => console.error('pageerror:', e.message));
await page.goto('http://127.0.0.1:' + srv.address().port + '/');
await page.waitForFunction('window.ready === true', null, { timeout: 120000 });

const Asp = 16 / 9, hypot = Math.hypot;
const mirror = (p) => p.map(k => ({ x: 1 - k[0], y: k[1], z: 0, v: k[2] }));
const torsoOf = (lm) => hypot(((lm[23].x + lm[24].x) / 2 - (lm[11].x + lm[12].x) / 2) * Asp, (lm[23].y + lm[24].y) / 2 - (lm[11].y + lm[12].y) / 2);
const out = [];
for (const pic of pics){
  /* the shift that a second camera 1 m to the side gives a flat figure at the depth its torso size says (a 0.5 m torso): d = fl * baseline / z picture heights */
  const dxFn = `(A) => { const k = A[0]; if (!k) return 0; const t = Math.hypot(((k[23][0] + k[24][0]) / 2 - (k[11][0] + k[12][0]) / 2) * ${Asp}, (k[23][1] + k[24][1]) / 2 - (k[11][1] + k[12][1]) / 2); const z = ${FL} * 0.5 / t; return ${FL} * 1.0 / z * 360; }`;
  /* the forearm of the chosen side: a patch around the elbow and the wrist, in frame pixels */
  const side = pic.arm === 'right' ? [14, 16] : [13, 15];
  const patchFn = `(A) => { const k = A[0]; if (!k) return null; const e = k[${side[0]}], w = k[${side[1]}]; const x0 = Math.min(e[0], w[0]), x1 = Math.max(e[0], w[0]), y0 = Math.min(e[1], w[1]), y1 = Math.max(e[1], w[1]); const m = 0.04; return [(x0 - m) * 640, (y0 - m) * 360, (x1 + m) * 640, (y1 + m) * 360]; }`;
  const r = await page.evaluate(([i, d, p]) => window.run(i, eval(d), eval(p)), [pic.i, dxFn, patchFn]);
  const row = { id: pic.id, what: pic.what, arm: pic.arm, found: { A: r.A.length, B: r.B.length, occluded: r.Ao ? r.Ao.length : 0 }, shiftPx: Math.round(r.dx) };
  if (!r.A.length || !r.B.length || !r.Ao || !r.Ao.length){ row.note = 'the model found nobody in one of the pictures'; out.push(row); continue; }
  const A = mirror(r.A[0]), B = mirror(r.B[0]), Ao = mirror(r.Ao[0]);
  const tc = new TwoCam({ cal: { ...defaultCalibration(1), fitted: true }, storage: { getItem: () => null, setItem(){}, removeItem(){} } });
  let res = null, t = 1000;
  for (let k = 0; k < 6; k++){ t += 33; tc.frame('B', t - 8); tc.onLook('B', [B.map(q => ({ ...q }))], t - 8); tc.frame('A', t); tc.onLook('A', [Ao.map(q => ({ ...q }))], t); res = tc.combine(t, {}); }
  row.matched = res.info.pairs === 1; row.status = res.info.status; row.matchErr = res.info.err;
  const f = res.people[0], ids = side;
  row.joints = ids.map((j, n) => {
    const name = n ? 'wrist' : 'elbow', d = (q) => hypot((q.x - A[j].x) * Asp, q.y - A[j].y) / torsoOf(A);
    return { joint: name, refVis: +A[j].v.toFixed(2), occludedVis: +Ao[j].v.toFixed(2), errOccluded: +d(Ao[j]).toFixed(3), fusedVis: +f[j].v.toFixed(2), errFused: +d(f[j]).toFixed(3) };
  });
  /* the other joints that did not move: the combined body must not have been disturbed where A was sure */
  const calm = []; for (let j = 0; j < 33; j++){ if (ids.includes(j) || Ao[j].v < 0.5 || A[j].v < 0.5) continue; calm.push(hypot((f[j].x - Ao[j].x) * Asp, f[j].y - Ao[j].y) / torsoOf(A)); }
  row.otherJointsMoved = +(calm.reduce((s, x) => s + x, 0) / Math.max(1, calm.length)).toFixed(4);
  row.filled = res.info.filled; row.fused = res.info.fused;
  out.push(row);
}
await browser.close(); srv.close();
console.log(JSON.stringify(out, null, 1));
if (opt('out')) writeFileSync(resolve(opt('out')), JSON.stringify(out, null, 1));
process.exit(0);
