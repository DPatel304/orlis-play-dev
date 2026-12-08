/* Snowman Rescue: a whole game with one melt, as a video (the game alone, not the shell): BASE=http://127.0.0.1:<vite port>/ node tools/snowman-rescue-movie.mjs [--n 2] [--out file.mp4]
   Frames from tools/snowman-rescue-stills.html?shot=movie at 20 fps, put together with ffmpeg. */
import { mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const N = opt('n', '2'), OUT = opt('out', '/tmp/snowman-rescue.mp4'), FPS = 20, DIR = '/tmp/sr-movie';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR, { recursive: true });
const b = await chromium.launch({ args: ['--no-sandbox'] });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto(`${process.env.BASE}tools/snowman-rescue-stills.html?shot=movie&n=${N}`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  for (let f = 0, tail = 0; f < FPS * 600 && tail < FPS * 1.5; f++){
    const st = await p.evaluate((dt) => window.__step(dt), 1 / FPS);
    if (st.over) tail++;
    await p.locator('#c').screenshot({ path: `${DIR}/${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
  }
} finally { await b.close(); }
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${DIR}/%05d.jpg`, '-vf', 'scale=1280:720', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', OUT]);
console.log(OUT);
