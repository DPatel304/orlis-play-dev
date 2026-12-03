/* Renders the round-START mock-up (the new standard start of every game, shown in Pop Party with three players): two videos and seven stills.
     node docs/round-start/mock/render.mjs [--work DIR] [--only first|again|stills]
   Needs ffmpeg and Playwright (as the app's tools do). Starts the app's vite dev server itself (port 6293) and stops it afterwards.
   1. real-run.mjs plays the REAL Pop Party for its first 3 s with no move card and no hint words (the seconds after GO). Kept in --work and reused.
   2. start.html / start.mjs draw everything else (a pure function of time, so each frame is exact): 1920x1080, 30 fps, no sound. */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { launch } from '../../../app/tools/draw-common.mjs';
import { realRun } from './real-run.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '../../../app'), endDir = resolve(here, '../../round-end/mock');
const argv = process.argv.slice(2), opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const WORK = resolve(opt('work', join(process.env.TMPDIR || '/tmp', 'round-start-mock-work'))), ONLY = opt('only');
const PORT = 6293, BASE = `http://127.0.0.1:${PORT}`, FPS = 30, SCENE_AT_GO = 6.8;
mkdirSync(WORK, { recursive: true });
const want = (k) => !ONLY || ONLY === k;

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
const stopVite = () => { try { process.kill(-vite.pid); } catch {} };
process.on('exit', stopVite);
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(BASE + '/')).ok) break; } catch {}
    if (i > 80) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const real = join(WORK, 'real');
  if (!existsSync(real) || readdirSync(real).length < 96){
    rmSync(real, { recursive: true, force: true });
    await realRun({ url: BASE + '/', dir: real, offset: SCENE_AT_GO });
  }

  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.route('**/__mock/**', async (route) => {
    const name = new URL(route.request().url()).pathname.replace('/__mock/', '');
    if (name === 'start.html') return route.fulfill({ contentType: 'text/html', body: readFileSync(join(here, name), 'utf8') });
    if (name === 'start.mjs') return route.fulfill({ contentType: 'text/javascript', body: readFileSync(join(here, name)) });
    if (/^real\/r\d+\.jpg$/.test(name) && existsSync(join(WORK, name))) return route.fulfill({ contentType: 'image/jpeg', body: readFileSync(join(WORK, name)) });
    return route.fulfill({ status: 404, body: '' });
  });
  /* start.mjs reuses the ending's lettering (../../round-end/mock/ending.mjs) */
  await p.route('**/round-end/mock/ending.mjs', (route) => route.fulfill({ contentType: 'text/javascript', body: readFileSync(join(endDir, 'ending.mjs')) }));
  await p.goto(BASE + '/__mock/start.html');
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const V = await p.evaluate(() => window.__variants);
  console.log('variants', JSON.stringify(V), 'real pictures', await p.evaluate(() => window.__real));
  const frame = (name, t) => p.evaluate(([n, t]) => window.__frame(n, t), [name, t]);
  const shot = (path, q = 90) => p.screenshot({ path, type: 'jpeg', quality: q });

  const clip = async (name, out) => {
    const dir = join(WORK, 'clip-' + name); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    let n = 0;
    for (let t = 0; t < V[name].end - 1e-6; t += 1 / FPS){ await frame(name, t); await shot(join(dir, 'f' + String(n++).padStart(5, '0') + '.jpg'), 92); }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, 'f%05d.jpg'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(here, out)]);
    console.log('wrote', out, n, 'frames,', (n / FPS).toFixed(1), 's');
  };
  if (want('stills')){
    const F = V.first, A = V.again;
    const still = async (file, name, t) => { await frame(name, t); await shot(join(here, file)); console.log('still', file, name, t.toFixed(2)); };
    await still('s1-how-to-play.jpg', 'first', 2.2);
    await still('s2-trying-the-move.jpg', 'first', 4.1);
    await still('s3-ready.jpg', 'first', F.ready + 0.5);
    await still('s4-set.jpg', 'first', F.set + 0.4);
    await still('s5-go.jpg', 'first', F.go + 0.22);
    await still('s6-playing.jpg', 'first', F.go + 2.4);
    await still('s7-play-again-ready.jpg', 'again', A.ready + 0.4);
  }
  if (want('first')) await clip('first', 'start-first-round.mp4');
  if (want('again')) await clip('again', 'start-play-again.mp4');
  if (errs.length) console.log('page errors:', errs.slice(0, 5));
  await b.close();
} finally { stopVite(); }
