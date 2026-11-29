/* The Tiny Dash look's pictures: the three stills at 1920 x 1080, a 12-frame contact sheet of the aisle scrolling at run speed, and a short moving preview (webm).
   Written to docs/tiny-dash/. Needs the dev server (below), Playwright (as the other tools) and ffmpeg on the machine (for the sheet and the preview).

     cd app && npx vite --port 5191 --strictPort &
     node tools/tiny-dash-shots.mjs                 # everything
     node tools/tiny-dash-shots.mjs --stills        # only the three stills
     node tools/tiny-dash-shots.mjs --out /tmp/td   # somewhere else

   The pictures are the page's real canvas (tools/tiny-dash-look.html), nothing drawn twice. Frame rates in headless Chromium mean nothing: the preview's frames
   are drawn one by one at 30 a second of the aisle's own time and joined, so it plays at the speed the aisle really runs at. */
import { mkdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const OUT = resolve(opt('out', join(dirname(fileURLToPath(import.meta.url)), '../../docs/tiny-dash')));
const STILLS_ONLY = !!opt('stills');
mkdirSync(OUT, { recursive: true });

const b = await launch(opt('chrome'));
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('  pageerror', e.message.slice(0, 160)));
const open = async (q) => { await p.goto(URL + 'tools/tiny-dash-look.html?shot=1&' + q); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.waitForTimeout(200); };
const shot = (path) => p.locator('#c').screenshot({ path });

/* the three stills */
const STILLS = [['orange', '1-orange-rolling-at-two-runners.png'], ['cart', '2-cart-across-runners-duck.png'], ['grapes', '3-grapes-falling-runner-reaching.png']];
for (const [scene, file] of STILLS){ await open('scene=' + scene); await shot(join(OUT, file)); console.log('wrote', join(OUT, file)); }

if (!STILLS_ONLY){
  /* the moving aisle, one frame at a time: 3 s of it at 30 a second, from t = 3 s (the first things are already coming) */
  await open('scene=dash&t=3');
  const dir = mkdtempSync(join(tmpdir(), 'tiny-dash-'));
  const FPS = 30, SECS = 3, T0 = 3;
  for (let i = 0; i < FPS * SECS; i++){
    await p.evaluate((t) => window.__td.draw('dash', t), T0 + i / FPS);
    await shot(join(dir, 'f' + String(i).padStart(3, '0') + '.png'));
  }
  const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
  /* the contact sheet: 12 frames, a fifth of a second apart (the aisle moves about two thirds of a shelf section between two of them), 4 x 3 */
  const picks = Array.from({ length: 12 }, (_, i) => 'f' + String(i * 6).padStart(3, '0') + '.png');
  const list = join(dir, 'pick.txt');
  const { writeFileSync } = await import('node:fs');
  writeFileSync(list, picks.map(f => `file '${join(dir, f)}'\nduration 1`).join('\n') + `\nfile '${join(dir, picks[11])}'\n`);
  ff(['-f', 'concat', '-safe', '0', '-i', list, '-vf', 'fps=1,scale=480:270,tile=4x3:padding=6:margin=6:color=0x2f2b45', '-frames:v', '1', join(OUT, 'contact-sheet-12-frames.png')]);
  console.log('wrote', join(OUT, 'contact-sheet-12-frames.png'));
  /* the preview: webm, 1280 x 720, 30 a second */
  ff(['-framerate', String(FPS), '-i', join(dir, 'f%03d.png'), '-vf', 'scale=1280:720', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-pix_fmt', 'yuv420p', '-an', join(OUT, 'preview-run-speed.webm')]);
  console.log('wrote', join(OUT, 'preview-run-speed.webm'));
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
}
await b.close();
