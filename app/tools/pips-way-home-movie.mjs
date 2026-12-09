/* Pip's Way Home: a whole story with one wrong igloo, as a video (the game alone, not the shell): BASE=http://127.0.0.1:<vite port>/ node tools/pips-way-home-movie.mjs [--n 2] [--out file.mp4]
   Frames from tools/pips-way-home-stills.html?shot=movie at 20 fps, put together with ffmpeg. */
import { mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const N = opt('n', '2'), OUT = opt('out', '/tmp/pips-way-home.mp4'), FPS = 12, DIR = '/tmp/pwh-movie';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR, { recursive: true });
const b = await chromium.launch({ args: ['--no-sandbox'] });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto(`${process.env.BASE}tools/pips-way-home-stills.html?shot=movie&n=${N}`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  for (let f = 0, tail = 0; f < FPS * 400 && tail < FPS * 1.5; f++){
    const st = await p.evaluate((dt) => window.__step(dt), 1 / FPS);
    if (st.over) tail++;
    await p.locator('#c').screenshot({ path: `${DIR}/${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
  }
} finally { await b.close(); }
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${DIR}/%05d.jpg`, '-vf', 'scale=1280:720', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', OUT]);
console.log(OUT);
