/* What a look of the body tracker costs with and without the spare look (budget.js spareStep), and whether the points it finds differ.

     cd app && node tools/tracking-cost-bench.mjs [--looks 200] [--delegate CPU|GPU] [--chrome <path>]

   Headless Chromium (Playwright), the app's own MediaPipe and pose_landmarker_lite (run `npm run offline` first, or it is fetched from the CDN).
   The picture (a MediaPipe sample of a man standing) is downloaded each run into the temp folder, never kept in the repo. 1, 2 and 3 copies of
   it drift on a 640x360 frame; for each, the tracker is asked for the players plus one (before: what the app always asked for) and for just the
   players (after: in a round once everyone is followed). Prints the median and mean ms of a look, and how far apart the two runs' points are
   (mean over the 12 main joints, as a share of the torso). On a headless box without a GPU use CPU; on the laptop, --delegate GPU and a real
   Chrome (--chrome) shows the GPU numbers. The DIFFERENCE between the rows is the point. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
const HERE = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const LOOKS = +opt('looks', 200), DELEGATE = opt('delegate', 'CPU'), CHROME = opt('chrome');
const TV = resolve(HERE, '../node_modules/@mediapipe/tasks-vision');
const LOCAL_MODEL = resolve(HERE, '../public/models/pose_landmarker_lite.task');
const MODEL = existsSync(LOCAL_MODEL) ? '/model' : 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const PIC = join(tmpdir(), 'orlis-tracking-cost-person.jpg');
if (!existsSync(PIC) || statSync(PIC).size < 1000) execFileSync('curl', ['-sSL', '--fail', '-m', '120', '-o', PIC, 'https://storage.googleapis.com/mediapipe-assets/male_full_height_hands.jpg']);

const types = { html: 'text/html', mjs: 'text/javascript', js: 'text/javascript', wasm: 'application/wasm' };
const srv = createServer((q, s) => {
  const u = q.url.split('?')[0];
  const f = u === '/' ? join(HERE, 'tracking-cost/page.html') : u === '/pic' ? PIC : u === '/model' ? LOCAL_MODEL : u.startsWith('/tv/') && !u.includes('..') ? join(TV, u.slice(4)) : null;
  try { const b = readFileSync(f); s.writeHead(200, { 'content-type': types[f.split('.').pop()] || (u === '/pic' ? 'image/jpeg' : 'application/octet-stream') }); s.end(b); }
  catch (e){ s.writeHead(404); s.end(); }
}).listen(0);
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const browser = await chromium.launch(CHROME ? { executablePath: CHROME } : {});
const page = await browser.newPage();
await page.goto(`http://localhost:${srv.address().port}/`);
await page.waitForFunction(() => window.ready, null, { timeout: 120000 });

const JOINTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28], LEGS = [25, 26, 27, 28];
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const torso = (p) => Math.hypot((p[11][0] + p[12][0] - p[23][0] - p[24][0]) / 2 * 16 / 9, (p[11][1] + p[12][1] - p[23][1] - p[24][1]) / 2);
const hipX = (p) => (p[23][0] + p[24][0]) / 2;
/* the two runs' people matched by hip position, then the joints compared */
function apart(fa, fb){
  const d = []; let missing = 0;
  fa.forEach((a, i) => {
    const b = fb[i] || [];
    if (a.length !== b.length) missing++;
    for (const p of a){
      const q = b.reduce((best, x) => !best || Math.abs(hipX(x) - hipX(p)) < Math.abs(hipX(best) - hipX(p)) ? x : best, null);
      if (!q) continue;
      const t = torso(p) || 1;
      d.push(mean(JOINTS.map(j => Math.hypot((p[j][0] - q[j][0]) * 16 / 9, p[j][1] - q[j][1]))) / t);
    }
  });
  return { d: mean(d), missing };
}
/* steadiness: each body's joints, less the known drift of its copy of the picture, should stay put; their spread (RMS about their own mean,
   as a share of the torso) is the tracker's own wobble, the closest thing to an accuracy number a still picture gives */
function wobble(r, joints = JOINTS){
  const per = new Map();
  r.frames.forEach((f, i) => f.forEach((p) => {
    const tr = r.truth[i], k = tr.reduce((b, x, j) => Math.abs(x[0] - hipX(p)) < Math.abs(tr[b][0] - hipX(p)) ? j : b, 0);
    if (!per.has(k)) per.set(k, []);
    per.get(k).push({ p, off: [(tr[k][0] - r.truth[0][k][0]), tr[k][1]] });
  }));
  const out = [];
  for (const list of per.values()){
    const t = mean(list.map(({ p }) => torso(p))) || 1;
    for (const j of joints){
      const xs = list.map(({ p, off }) => (p[j][0] - off[0]) * 16 / 9), ys = list.map(({ p, off }) => p[j][1] - off[1]);
      const mx = mean(xs), my = mean(ys);
      out.push(Math.sqrt(mean(xs.map((x, i) => (x - mx) ** 2 + (ys[i] - my) ** 2))) / t);
    }
  }
  return mean(out);
}
console.log(`${DELEGATE}, ${LOOKS} looks each, pose_landmarker_lite, 640x360`);
for (const people of [1, 2, 3]){
  const before = await page.evaluate((a) => window.run(a), { people, numPoses: people + 1, looks: LOOKS, delegate: DELEGATE, model: MODEL });
  const after = await page.evaluate((a) => window.run(a), { people, numPoses: people, looks: LOOKS, delegate: DELEGATE, model: MODEL });
  const found = (r) => mean(r.frames.map(f => f.length)).toFixed(2), cmp = apart(before.frames, after.frames);
  console.log(`${people} player${people > 1 ? 's' : ' '}  before (asks for ${people + 1}): median ${med(before.ms).toFixed(1)} ms, mean ${mean(before.ms).toFixed(1)} ms, found ${found(before)}` +
    `   after (asks for ${people}): median ${med(after.ms).toFixed(1)} ms, mean ${mean(after.ms).toFixed(1)} ms, found ${found(after)}` +
    `   saved ${(100 * (1 - mean(after.ms) / mean(before.ms))).toFixed(0)}%   points apart ${(cmp.d * 100).toFixed(2)}% of a torso, looks with a different count ${cmp.missing}` +
    `   wobble before ${(wobble(before) * 100).toFixed(2)}%, after ${(wobble(after) * 100).toFixed(2)}% of a torso` +
    ` (legs alone: ${(wobble(before, LEGS) * 100).toFixed(2)}%, ${(wobble(after, LEGS) * 100).toFixed(2)}%)`);
}
await browser.close(); srv.close();
