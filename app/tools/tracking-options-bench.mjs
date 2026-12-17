/* What three heavy Testing switches cost and give, on the real MediaPipe models (2026-12-17):
     Look closer at small players (zoom.js)   a grown-up and a smaller, further-back child; the full look, then one 256 px closer look at the child
     Exact hands (hands.js)                   one person; the hand model on 208 px cut-outs around both wrists, palm vs the true palm
     Sharper camera (camera.js)               the same, with the hands and forearms smeared sideways (motion blur), as a long or short exposure gives

     cd app && node tools/tracking-options-bench.mjs [--looks 40] [--delegate CPU|GPU] [--chrome <path>]

   Needs `npm run offline` (pose_landmarker_lite and hand_landmarker in public/models) and Playwright. The photo (a MediaPipe sample of a man
   standing, hands open) and the heavy pose model (the "truth": run once on the full photo; the hand model on big cut-outs of it gives the true
   palms) are downloaded into the temp folder each run, never kept in the repo. Errors are in shares of the person's torso (shoulders to hips).
   On a headless box without a GPU use CPU; on the TV PC, --delegate GPU and a real Chrome (--chrome) gives that machine's numbers. */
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
const LOOKS = +opt('looks', 40), DELEGATE = opt('delegate', 'CPU'), CHROME = opt('chrome');
const TV = resolve(HERE, '../node_modules/@mediapipe/tasks-vision'), SRC = resolve(HERE, '../src');
const POSE = resolve(HERE, '../public/models/pose_landmarker_lite.task'), HAND = resolve(HERE, '../public/models/hand_landmarker.task');
if (!existsSync(POSE) || !existsSync(HAND)) { console.error('run `npm run offline` first (the pose and hand models)'); process.exit(1); }
const get = (file, url) => { const f = join(tmpdir(), file); if (!existsSync(f) || statSync(f).size < 1000) execFileSync('curl', ['-sSL', '--fail', '-m', '300', '-o', f, url]); return f; };
const PIC = get('orlis-tracking-cost-person.jpg', 'https://storage.googleapis.com/mediapipe-assets/male_full_height_hands.jpg');
const HEAVY = get('orlis-pose-heavy.task', 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task');

const types = { html: 'text/html', mjs: 'text/javascript', js: 'text/javascript', wasm: 'application/wasm' };
const srv = createServer((q, s) => {
  const u = q.url.split('?')[0];
  const f = u === '/' ? join(HERE, 'tracking-options/page.html') : u === '/pic' ? PIC : u === '/model' ? POSE : u === '/hand' ? HAND : u === '/heavy' ? HEAVY
    : u.includes('..') ? null : u.startsWith('/tv/') ? join(TV, u.slice(4)) : u.startsWith('/src/') ? join(SRC, u.slice(5)) : null;
  try { const b = readFileSync(f); s.writeHead(200, { 'content-type': types[f.split('.').pop()] || (u === '/pic' ? 'image/jpeg' : 'application/octet-stream') }); s.end(b); }
  catch (e){ s.writeHead(404); s.end(); }
}).listen(0);
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const browser = await chromium.launch(CHROME ? { executablePath: CHROME } : {});
const page = await browser.newPage();
page.on('pageerror', e => console.error('page:', e.message));
await page.goto(`http://localhost:${srv.address().port}/`);
await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
const pc = (v) => v == null ? '  -  ' : (v * 100).toFixed(1).padStart(5) + '%', ms = (v) => v == null ? '-' : v.toFixed(1) + ' ms';

const t = await page.evaluate((o) => window.truth(o), { heavy: '/heavy', delegate: DELEGATE });
console.log(`${DELEGATE}, ${LOOKS} looks a row, 640x360 frame, pose_landmarker_lite (truth: heavy model on the full photo; true palms found: ${t.palmsFound}/2)\n`);

console.log('LOOK CLOSER AT SMALL PLAYERS: grown-up 330 px tall + a child further back (a 256 px closer look at the child)');
console.log('child px tall   full look    closer look   found by full   by closer   by either   joint error full / closer (torso)');
for (const childH of [60, 80, 100, 130, 170]){
  const r = await page.evaluate((o) => window.zoomRun(o), { childH, looks: LOOKS, delegate: DELEGATE, model: '/model' });
  console.log(`${String(childH).padStart(6)}       ${ms(r.fullMs).padStart(9)}   ${ms(r.cropMs).padStart(9)}      ${pc(r.foundFull)}        ${pc(r.foundZoom)}     ${pc(r.foundEither)}     ${pc(r.errFull)} / ${pc(r.errZoom)}`);
}

console.log('\nEXACT HANDS: one person; the hand model on both wrists (208 px cut-outs). Distances to the TRUE PALM CENTRE, in shares of the torso');
console.log('person px tall  torso px   full look   one hand    wrist seen   hand found   wrist->palm   exact palm   (pose wrist error)   grips');
for (const h of [330, 240, 170, 120]){
  const r = await page.evaluate((o) => window.handRun(o), { h, looks: LOOKS, delegate: DELEGATE, model: '/model' });
  console.log(`${String(h).padStart(6)}         ${r.torsoPx.toFixed(0).padStart(4)}    ${ms(r.fullMs).padStart(9)}  ${ms(r.handMs).padStart(9)}     ${pc(r.wristSeen)}       ${pc(r.handSeen)}      ${pc(r.wristToPalm)}       ${pc(r.palmErr)}       ${pc(r.poseWristErr)}          ${JSON.stringify(r.grips)}`);
}

console.log('\nSHARPER CAMERA (blur part): one person 240 px tall, hands and forearms smeared sideways by N px. A hand moving 1 picture-width a second');
console.log('smears ~21 px at the usual ~33 ms exposure, ~11 px at the halved one; a fast swing (2-3 widths a second) 40-60 px vs 20-30 px.');
console.log('smear px   wrist seen   wrist error (to true wrist)   hand model found   exact palm error');
for (const blur of [0, 10, 20, 40, 60]){
  const r = await page.evaluate((o) => window.handRun(o), { h: 240, looks: LOOKS, blur, delegate: DELEGATE, model: '/model' });
  console.log(`${String(blur).padStart(5)}        ${pc(r.wristSeen)}           ${pc(r.poseWristErr)}                  ${pc(r.handSeen)}            ${pc(r.palmErr)}`);
}
await browser.close(); srv.close();
process.exit(0);
