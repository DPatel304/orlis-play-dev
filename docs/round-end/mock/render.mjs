/* Renders the round-ending MOCK-UP (decision 0087's "Finished!", then the new shared ending): videos, stills.
     node docs/round-end/mock/render.mjs [--work DIR] [--only players|tie|team|stills]
   Needs ffmpeg and Playwright (as the app's tools do). Starts the app's vite dev server itself (port 6292) and stops it afterwards.
   1. real-run.mjs plays the REAL Pop Party to the end of the "Finished!" hold (those frames are the first seconds of ending-3-players.mp4) and keeps the
      world as a picture (bg.jpg) and the real results page's button row. Slow (a couple of minutes); its output is kept in --work and reused.
   2. ending.html / ending.mjs draw everything after that (a pure function of time, so each frame is exact): 1920x1080, 30 fps, no sound. */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync, existsSync, readdirSync, copyFileSync, rmSync } from 'node:fs';
import { launch } from '../../../app/tools/draw-common.mjs';
import { realRun } from './real-run.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '../../../app');
const argv = process.argv.slice(2), opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const WORK = resolve(opt('work', join(process.env.TMPDIR || '/tmp', 'round-end-mock-work'))), ONLY = opt('only');
const PORT = 6292, BASE = `http://127.0.0.1:${PORT}`, FPS = 30;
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
  const frames = join(WORK, 'real');
  if (!existsSync(join(WORK, 'bg.jpg')) || !existsSync(join(WORK, 'results-buttons.json'))){
    rmSync(frames, { recursive: true, force: true });
    await realRun({ url: BASE + '/', dir: frames, outDir: WORK });
  }
  const real = readdirSync(frames).filter(f => /^r\d+\.jpg$/.test(f)).sort();
  const row = JSON.parse(readFileSync(join(WORK, 'results-buttons.json'), 'utf8'));

  /* the mock page, served from here under /__mock/ (with the real buttons put in) */
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.route('**/__mock/**', async (route) => {
    const name = new URL(route.request().url()).pathname.replace('/__mock/', '');
    if (name === 'ending.html') return route.fulfill({ contentType: 'text/html', body: readFileSync(join(here, name), 'utf8').replace('%%BTNROW%%', row.html).replace('%%ACCENT%%', row.accent || '#2f2b45') });
    if (name === 'bg.jpg') return route.fulfill({ contentType: 'image/jpeg', body: readFileSync(join(WORK, 'bg.jpg')) });
    if (name === 'ending.mjs') return route.fulfill({ contentType: 'text/javascript', body: readFileSync(join(here, name)) });
    return route.fulfill({ status: 404, body: '' });
  });
  await p.goto(BASE + '/__mock/ending.html');
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const shotTo = (path, q = 90) => p.screenshot({ path, type: 'jpeg', quality: q });
  const frame = (scn, t) => p.evaluate(([s, t]) => window.__frame(s, t), [scn, t]);

  /* a clip of one scene from t0 to t1 (seconds since the blur began); `pre` = pictures of the real game to put first */
  const clip = async (scn, t0, t1, out, pre = []) => {
    const dir = join(WORK, 'clip-' + scn); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    let n = 0;
    for (const f of pre) copyFileSync(join(frames, f), join(dir, 'f' + String(n++).padStart(5, '0') + '.jpg'));
    for (let t = t0; t < t1 - 1e-6; t += 1 / FPS){ await frame(scn, t); await shotTo(join(dir, 'f' + String(n++).padStart(5, '0') + '.jpg'), 92); }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, 'f%05d.jpg'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(here, out)]);
    console.log('wrote', out, n, 'frames,', (n / FPS).toFixed(1), 's');
  };
  const tm = await p.evaluate(() => ({ players: window.__times('players'), tie: window.__times('tie'), team: window.__times('team') }));
  console.log('timeline', JSON.stringify(tm));

  if (want('stills')){
    /* the first still is a picture of the real game (the "Finished!" hold, the balloons just burst) */
    copyFileSync(join(frames, real[Math.min(real.length - 1, 96)]), join(WORK, 'm1.jpg'));
    await shotToFile('m1-finished.jpg', join(WORK, 'm1.jpg'));
    const S = tm.players;
    const still = async (name, scn, t) => { await frame(scn, t); await shotTo(join(here, name)); console.log('still', name, scn, t.toFixed(2)); };
    await still('m2-blur-rise.jpg', 'players', 0.5);
    await still('m3-counting.jpg', 'players', S.countStart + 1.4);
    await still('m4-two-left.jpg', 'players', S.countStart + 2.8);
    await still('m5-winner.jpg', 'players', S.reveal + 1.9);
    await still('m6-buttons.jpg', 'players', S.buttons + 0.7);
    await still('m7-tie.jpg', 'tie', tm.tie.reveal + 1.9);
    await still('m8-team.jpg', 'team', tm.team.reveal + 1.9);
  }
  if (want('players')) await clip('players', 0, tm.players.end, 'ending-3-players.mp4', real);
  if (want('tie')) await clip('tie', tm.tie.countStart + 2.2, tm.tie.buttons + 1.0, 'ending-tie.mp4');
  if (want('team')) await clip('team', tm.team.countStart + 1.4, tm.team.buttons + 1.0, 'ending-team.mp4');
  if (errs.length) console.log('page errors:', errs.slice(0, 5));
  await b.close();
} finally { stopVite(); }

function shotToFile(name, src){ copyFileSync(src, join(here, name)); }
