/* The Tiny Dash look's pictures (revision 3), written to docs/tiny-dash/:
     1-aisle-cereal.png ... 5-aisle-bakery.png       one still of each themed aisle, 1920 x 1080
     6-cart-entering-the-cross-aisle.png             the cart coming in from the right, clear of Cubo's corner
     7-cart-overhead-runners-crouched.png            the cart over the two runners, who crouch (wire basket from below: few thick wires, groceries through the bottom)
     8-grapes-falling-runner-reaching.png            grapes and O's falling, one runner reaching
     contact-sheet-12-frames.png                     12 frames of the preview, 4 x 3
     contact-sheet-stomp-12-frames.png               the stomp, 12 frames a twelfth of a second apart, cropped large on two runners
     contact-sheet-run-card-12-frames.png            the same 12 frames of Cubo's Run card (the front view of the same stomp)
     preview-aisles-and-cart.webm                    about 8 s: the end of the cereal aisle (an orange and spilled cereal to jump), the cross-aisle with the cart coming in
                                                     from the right and passing over, the start of the fruit aisle (its sign, props, a wet-floor sign); players = 2
   and it runs the overlap check (window.__td.check: one whole lap, 1 to 4 runners, every 0.05 s) and prints its count: 0 is right.
   Needs the dev server (below), Playwright (as the other tools) and ffmpeg on the machine (for the sheets and the preview).

     cd app && npx vite --port 5191 --strictPort &
     node tools/tiny-dash-shots.mjs                 # everything
     node tools/tiny-dash-shots.mjs --stills        # only the stills
     node tools/tiny-dash-shots.mjs --out /tmp/td   # somewhere else

   The pictures are the page's real canvas (tools/tiny-dash-look.html), nothing drawn twice. Frame rates in headless Chromium mean nothing: the preview's frames
   are drawn one by one at 30 a second of the aisle's own time and joined, so it plays at the speed the aisle really runs at. */
import { mkdirSync, mkdtempSync, rmSync, existsSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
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
/* the old revision's files go: the folder holds exactly this revision's pictures */
for (const f of readdirSync(OUT)) if (/\.(png|webm)$/.test(f)) unlinkSync(join(OUT, f));

const b = await launch(opt('chrome'));
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('  pageerror', e.message.slice(0, 160)));
const open = async (q) => { await p.goto(URL + 'tools/tiny-dash-look.html?shot=1&' + q); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.waitForTimeout(200); };
const shot = (path, clip) => p.screenshot({ path, ...(clip ? { clip } : {}) });

/* the stills */
const STILLS = [['cereal', '1-aisle-cereal.png'], ['fruit', '2-aisle-fruit-and-veg.png'], ['frozen', '3-aisle-frozen.png'], ['toys', '4-aisle-toys-and-party.png'], ['bakery', '5-aisle-bakery.png'],
  ['gap', '6-cart-entering-the-cross-aisle.png'], ['cart', '7-cart-overhead-runners-crouched.png'], ['grapes', '8-grapes-falling-runner-reaching.png']];
for (const [scene, file] of STILLS){ await open('scene=' + scene); await shot(join(OUT, file)); console.log('wrote', join(OUT, file)); }

if (!STILLS_ONLY){
  await open('scene=dash&t=3');
  const dir = mkdtempSync(join(tmpdir(), 'tiny-dash-'));
  const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
  const FPS = 30, SECS = 8;
  const T0 = (await p.evaluate(() => window.__td.T_OVER)) - 5.2;          /* from 5.2 s before the cart is over them to 2.8 s after */
  const N = Math.round(FPS * SECS);
  for (let i = 0; i < N; i++){
    await p.evaluate((t) => window.__td.draw('dash', t), T0 + i / FPS);
    await shot(join(dir, 'f' + String(i).padStart(3, '0') + '.png'));
  }
  /* the contact sheet: 12 frames, 4 x 3 */
  const picks = Array.from({ length: 12 }, (_, i) => 'f' + String(Math.round(i * (N - 1) / 11)).padStart(3, '0') + '.png');
  const list = join(dir, 'pick.txt');
  writeFileSync(list, picks.map(f => `file '${join(dir, f)}'\nduration 1`).join('\n') + `\nfile '${join(dir, picks[11])}'\n`);
  ff(['-f', 'concat', '-safe', '0', '-i', list, '-vf', 'fps=1,scale=480:270,tile=4x3:padding=6:margin=6:color=0x2f2b45', '-frames:v', '1', join(OUT, 'contact-sheet-12-frames.png')]);
  console.log('wrote', join(OUT, 'contact-sheet-12-frames.png'));
  /* the preview: webm, 1280 x 720, 30 a second */
  ff(['-framerate', String(FPS), '-i', join(dir, 'f%03d.png'), '-vf', 'scale=1280:720', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-pix_fmt', 'yuv420p', '-an', join(OUT, 'preview-aisles-and-cart.webm')]);
  console.log('wrote', join(OUT, 'preview-aisles-and-cart.webm'));
  /* the stomp: the first stretch of the cereal aisle (before Cubo's first call), 12 frames a twelfth of a second apart (one full cycle of two steps and a bit). Two sheets: the two runners cropped large
     (3 x 4, each frame 620 wide), and Cubo's Run card (the front view of the same stomp). */
  const sdir = mkdtempSync(join(tmpdir(), 'tiny-dash-stomp-')), cdir = mkdtempSync(join(tmpdir(), 'tiny-dash-card-'));
  for (let i = 0; i < 12; i++){
    await p.evaluate((t) => window.__td.draw("dash", t), 0.3 + i / 12);
    await shot(join(sdir, 's' + String(i).padStart(2, '0') + '.png'), { x: 640, y: 660, width: 640, height: 370 });
    await shot(join(cdir, 'c' + String(i).padStart(2, '0') + '.png'), { x: 140, y: 690, width: 270, height: 260 });
  }
  ff(['-framerate', '1', '-i', join(sdir, 's%02d.png'), '-vf', 'tile=3x4:padding=6:margin=6:color=0x2f2b45', '-frames:v', '1', join(OUT, 'contact-sheet-stomp-12-frames.png')]);
  console.log('wrote', join(OUT, 'contact-sheet-stomp-12-frames.png'));
  ff(['-framerate', '1', '-i', join(cdir, 'c%02d.png'), '-vf', 'scale=iw*1.5:-1:flags=lanczos,tile=4x3:padding=6:margin=6:color=0x2f2b45', '-frames:v', '1', join(OUT, 'contact-sheet-run-card-12-frames.png')]);
  console.log('wrote', join(OUT, 'contact-sheet-run-card-12-frames.png'));
  for (const d of [dir, sdir, cdir]) if (existsSync(d)) rmSync(d, { recursive: true, force: true });
  /* the overlap check */
  const r = await p.evaluate(() => window.__td.check());
  console.log(`overlap check: ${r.violations.length} violation${r.violations.length === 1 ? '' : 's'} in ${r.frames} frames (a whole lap, 1 to 4 runners)`, r.violations.slice(0, 5));
}
await b.close();
