/* Pictures, a video and the bench for the look-off's 3D styles C and D (tools/lookoff-3d.html is the page; src/lookoff/ the art).
     cd app && npx vite --port 5391 --strictPort &            # the dev server, first (DRAW_URL names it: default http://127.0.0.1:5191/)
     DRAW_URL=http://127.0.0.1:5391/ node tools/lookoff-3d.mjs shot  --style c --t 33 --lead 1.2 --out file.jpg [--players 4] [--q 0]
     DRAW_URL=... node tools/lookoff-3d.mjs stills                      # c-jump / c-treats / c-bridge and the same for d, into docs/lookoff/ (1920x1080 jpeg)
     DRAW_URL=... node tools/lookoff-3d.mjs video --style c --from 28 --secs 15 --out file.webm     # frames played by `auto`, 30 a second, to ffmpeg
     DRAW_URL=... node tools/lookoff-3d.mjs bench [--frames 60]         # draw cost at 1080p with 4 runners: C, D, the flat look and Pop Party in the same browser
   Headless Chromium draws WebGL in software (SwiftShader): the milliseconds are pessimistic; the triangle and draw-call counts are what a graphics chip would also see. */
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { launch, prepare, URL } from './draw-common.mjs';

const argv = process.argv.slice(2), cmd = argv[0];
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const HERE = dirname(fileURLToPath(import.meta.url));
const SCRATCH = process.env.LOOKOFF_OUT || tmpdir();      /* (where pictures and videos go when --out is not given) */
const DOCS = resolve(HERE, '../../docs/lookoff');

async function openPage(b, { style, t, lead, players = 4, q = 0, hud = 1 }){
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.type(), m.text().slice(0, 300)); });
  const qs = new URLSearchParams({ style, players, q, shot: 1, hud }); if (t != null) qs.set('t', t); if (lead) qs.set('lead', lead);
  await p.goto(URL + 'tools/lookoff-3d.html?' + qs);
  await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  return p;
}
const snap = async (p, out, quality = 82) => { mkdirSync(dirname(out), { recursive: true }); await p.screenshot({ path: out, type: 'jpeg', quality }); return out; };

if (cmd === 'shot'){
  const b = await launch('/usr/bin/google-chrome');
  const p = await openPage(b, { style: opt('style', 'c'), t: opt('t', 33), lead: opt('lead', 1.2), players: +opt('players', 4), q: +opt('q', 0) });
  console.log(await snap(p, resolve(opt('out', join(SCRATCH, 'shot.jpg')))), JSON.stringify(await p.evaluate(() => window.__play.info())));
  await b.close();
} else if (cmd === 'stills'){
  /* a jump (the ball is under the runners), a treat burst (the sweets are being collected), the bridge (ducking under it) */
  const MOMENTS = { jump: 32.75, treats: 27.1, bridge: 54.55 };
  const b = await launch('/usr/bin/google-chrome');
  let total = 0;
  for (const style of ['c', 'd']) for (const [name, t] of Object.entries(MOMENTS)){
    const p = await openPage(b, { style, t, lead: 1.5, q: 0 });
    const out = join(DOCS, `${style}-${name}.jpg`); await snap(p, out, 78); total += statSync(out).size;
    console.log(out, statSync(out).size, JSON.stringify(await p.evaluate(() => window.__play.info())));
    await p.close();
  }
  console.log('total bytes', total);
  await b.close();
} else if (cmd === 'video'){
  const style = opt('style', 'c'), from = +opt('from', 28), secs = +opt('secs', 15), out = resolve(opt('out', join(SCRATCH, `lookoff-${style}.webm`)));
  const b = await launch('/usr/bin/google-chrome');
  const p = await openPage(b, { style, t: from, lead: 0, players: +opt('players', 4), q: 0 });
  const dir = mkdtempSync(join(tmpdir(), 'lo3d-')); const n = Math.round(secs * 30);
  for (let k = 0; k < n; k++){
    await p.evaluate(() => { const g = window.__play.game(); g.step(1 / 30, 1920, 1080); window.__bench.draw(); });
    await p.screenshot({ path: join(dir, 'f' + String(k).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 80 });
    if (k % 60 === 59) console.log('frames', k + 1, '/', n);
  }
  await b.close();
  mkdirSync(dirname(out), { recursive: true });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(dir, 'f%05d.jpg'), '-vf', 'scale=1280:720', '-c:v', 'libvpx-vp9', '-b:v', '900k', '-deadline', 'good', '-cpu-used', '4', '-pix_fmt', 'yuv420p', out]);
  rmSync(dir, { recursive: true, force: true });
  console.log('wrote', out, statSync(out).size);
} else if (cmd === 'bench'){
  const frames = +opt('frames', 60), res = {};
  const TIME = ({ frames }) => {
    const B = window.__bench, W = 1920, H = 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const st = [], dr = [];
    for (let i = 0; i < 12; i++){ B.step(1 / 30, W, H); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); }
    for (let i = 0; i < frames; i++){ const a = performance.now(); B.step(1 / 30, W, H); const m = performance.now(); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); const e = performance.now(); st.push(m - a); dr.push(e - m); }
    const q = (a, f) => { a = [...a].sort((x, y) => x - y); return +a[Math.min(a.length - 1, Math.floor(a.length * f))].toFixed(2); };
    return { step: q(st, 0.5), draw: q(dr, 0.5), drawP90: q(dr, 0.9) };
  };
  const b = await launch('/usr/bin/google-chrome');
  for (const style of ['a', 'c', 'd']){
    const p = await openPage(b, { style, t: 33, lead: 1.2, players: 4, q: 0, hud: 0 });
    await p.evaluate(() => { window.__play.game().warmAll && window.__play.game().warmAll(document.createElement('canvas').getContext('2d')); });
    const r = await p.evaluate(TIME, { frames }); r.info = await p.evaluate(() => window.__play.info());
    res[style] = r; console.log(style, JSON.stringify(r)); await p.close();
  }
  /* Pop Party, in the same browser, 4 players, 20 s into a round (draw-bench.mjs does the same for every game) */
  const pp = await prepare(b, 'pop-party', { init: '', url: URL });
  res.pop = await pp.evaluate(TIME, { frames }); console.log('pop-party', JSON.stringify(res.pop));
  await b.close();
  writeFileSync(join(SCRATCH, 'lookoff-bench.json'), JSON.stringify(res, null, 1));
  void readFileSync;
}
