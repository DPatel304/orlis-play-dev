/* The Juice Lab's side-by-sides as a 1280 x 720 webm (and stills, and the cost bench), stepped by hand so every frame is exact.
     cd app && npx vite --port 5191 --strictPort &   then
     node tools/juice-video.mjs [--out file.webm] [--shots docs/juice] [--bench]
   env DRAW_URL = the dev server (default http://127.0.0.1:5191/). Needs ffmpeg. */
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, URL as BASE } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', '/tmp/claude-0/-home-user/3663e17c-9ca3-50bf-aa50-d8ae32923e81/scratchpad/juice-lab.webm'));
const SHOTS = opt('shots');
mkdirSync(dirname(OUT), { recursive: true });
const b = await launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
p.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)); });
await p.goto(BASE.replace(/\/$/, '') + '/tools/juice-lab.html?clean=1&manual=1');
await p.waitForFunction(() => window.__lab, null, { timeout: 60000 });
if (argv.includes('--bench')){ console.log(JSON.stringify(await p.evaluate(() => window.__lab.bench()), null, 1)); await b.close(); process.exit(0); }
if (SHOTS){
  mkdirSync(resolve(SHOTS), { recursive: true });
  /* [scenario id, seconds in] */
  const want = [['jump', 0.95], ['treat', 1.05], ['appear', 0.78], ['land', 1.58], ['idle', 2.2], ['run', 3.4], ['card', 0.9], ['clock', 8.0], ['stars', 1.7]];
  for (const [id, at] of want){
    const i = await p.evaluate((id) => window.__lab.names.indexOf(id), id);
    await p.evaluate((i) => window.__lab.begin(i), i);
    await p.evaluate((n) => { for (let k = 0; k < n; k++) window.__lab.advance(1 / 60); window.__lab.draw(); }, Math.round(at * 60));
    await p.screenshot({ path: join(resolve(SHOTS), id + '.jpg'), type: 'jpeg', quality: 80 });
  }
  console.log('stills in', SHOTS);
  if (argv.includes('--stills')){ await b.close(); process.exit(0); }
}
const dir = mkdtempSync(join(tmpdir(), 'juice-vid-'));
const total = await p.evaluate(() => { window.__lab.begin(0); return window.__lab.total; });
const FPS = 30, frames = Math.round(total * FPS);
for (let n = 0; n < frames; n++){
  await p.evaluate(() => { window.__lab.advance(1 / 60); window.__lab.advance(1 / 60); window.__lab.draw(); });
  await p.screenshot({ path: join(dir, 'f' + String(n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 88 });
  if (n % 300 === 0) console.log('frame', n, '/', frames);
}
await b.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, 'f%05d.jpg'), '-c:v', 'libvpx-vp9', '-b:v', '1500k', '-maxrate', '2200k', '-bufsize', '3M', '-crf', '32', '-deadline', 'good', '-cpu-used', '2', '-pix_fmt', 'yuv420p', '-an', OUT], { stdio: 'inherit' });
rmSync(dir, { recursive: true, force: true });
console.log('wrote', OUT, frames, 'frames');
