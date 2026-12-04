/* Ninja Course in the real app (the shell's How to play, Ready Set GO, HUD, Cubo's cards, "Finished!" and the results stage), played by the playtest rig's bodies through the real tracker.

     cd app && npx vite --port 5191 --strictPort &
     node tools/ninja-course-app.mjs --shots [--out dir] [--lineup 1c|2m|4m] [--ghost]     the start, the finish, "Finished!" and the results stage (stills)
     node tools/ninja-course-app.mjs --video [--out file.mp4] [--lineup 1c] [--seed 1]     the whole round (1280 x 720, 30 a second, silent) as a video

   The page's clock is virtual for the video (moved by hand, two 60 Hz frames per picture), so the round is exactly as long as it is whatever the machine's speed. The stills run the round
   forward without waiting (the bodies play) and then let the shell show the end in real time. `--ghost` plays one round first so the second has a ghost to race. Needs ffmpeg for the video. */
import { mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const HERE = dirname(fileURLToPath(import.meta.url));
const LINEUP = String(opt('lineup', '1c')), SEED = +opt('seed', 1);
const OUT = resolve(opt('out', join(HERE, '../../docs/ninja-course/built')));

const VIRTUAL = () => {
  let now = 1000, id = 1; const timers = new Map(); let rafs = [];
  let a = 1; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  performance.now = () => now; Date.now = () => 1.7e12 + now;
  window.setTimeout = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(0, +ms || 0), r, every: 0 }); return i; };
  window.setInterval = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(1, +ms || 0), r, every: Math.max(1, +ms || 0) }); return i; };
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
  window.requestAnimationFrame = (cb) => { const i = id++; rafs.push([i, cb]); return i; };
  window.cancelAnimationFrame = (i) => { rafs = rafs.filter(r => r[0] !== i); };
  window.__pump = (frames = 1) => {
    for (let f = 0; f < frames; f++){
      now += 1000 / 60;
      for (;;){ let best = null, bi = 0; for (const [i, t] of timers) if (t.at <= now && (!best || t.at < best.at || (t.at === best.at && i < bi))){ best = t; bi = i; } if (!best) break; if (best.every) best.at += best.every; else timers.delete(bi); try { best.fn(...best.r); } catch (e) { console.error(e); } }
      const run = rafs; rafs = []; for (const [, cb] of run){ try { cb(now); } catch (e) { console.error(e); } }
    }
  };
};

const b = await launch();
const log = (...a) => console.log(...a);

/* open the app on the game, with the bodies; returns the page once a round has started (How to play is up) */
async function open({ virtual, width = 1920, height = 1080, ghosts = false }){
  const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
  if (virtual) await p.addInitScript(`(${VIRTUAL})()`);
  await p.goto(URL + '?game=ninja-course&fx=0&splash=0');
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  if (virtual){
    for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
    for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  } else {
    await p.waitForFunction(() => window.__pose && window.__go, null, { timeout: 60000 });
    await p.waitForFunction(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()), null, { timeout: 60000 });
  }
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate(({ lineup, seed }) => window.__ptm.start({ lineup, seed, id: 'ninja-course' }), { lineup: LINEUP, seed: SEED });
  if (virtual){ for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; } }
  log('started', JSON.stringify(await started));
  return { p, pump };
}

if (opt('shots')){
  mkdirSync(OUT, { recursive: true });
  /* a first round, so the second has a ghost (the browser's storage is the page's own: one visit) */
  const { p } = await open({ virtual: false });
  const shot = async (name) => { await p.waitForTimeout(150); await p.screenshot({ path: join(OUT, `${name}.jpg`), type: 'jpeg', quality: 86 }); log('wrote', name); };
  const go = async () => { await p.waitForFunction(() => window.__round() && window.__round().t > 0.5, null, { timeout: 60000 }); };
  /* How to play (the first thing the shell shows) */
  await p.waitForTimeout(1800); await shot(`app-${LINEUP}-01-how-to-play`);
  await go();
  await p.evaluate(() => window.__ptm.ff(14));
  await shot(`app-${LINEUP}-02-first-hurdle-cue`);
  await p.evaluate(() => window.__ptm.ff(300, (g) => g.R.slice(0, g.players).some(r => r.finishT != null)));
  await shot(`app-${LINEUP}-03-first-runner-finished`);
  await p.waitForFunction(() => window.__mode() === 'play' && window.__round().over, null, { timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(900); await shot(`app-${LINEUP}-04-finished`);
  await p.waitForFunction(() => window.__mode() === 'results', null, { timeout: 60000 }).catch(() => log('(no results screen)'));
  await p.waitForTimeout(2500); await shot(`app-${LINEUP}-05-results-counting`);
  await p.waitForTimeout(8000); await shot(`app-${LINEUP}-06-results-winner`);
  /* the page's own storage now has the ghost and the board: the next round in the same page */
  log('storage', JSON.stringify(await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('orlis_ghost') || k.startsWith('orlis_course')))));
  await b.close();
  process.exit(0);
}

if (opt('video')){
  const out = resolve(opt('out', join(HERE, '../../docs/ninja-course/built/round.mp4')));
  mkdirSync(dirname(out), { recursive: true });
  const { p, pump } = await open({ virtual: true, width: 1280, height: 720 });
  const dir = mkdtempSync(join(tmpdir(), 'nc-vid-'));
  let n = 0, tail = 0;
  for (;;){
    const mode = await p.evaluate(() => window.__mode());
    if (mode === 'results'){ if (tail++ > 30 * 14) break; }
    await pump(2);
    await p.screenshot({ path: join(dir, 'f' + String(n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 70 });
    n++; if (n % 300 === 0) log('frames', n, 'mode', mode);
    if (n > 30 * 160) break;
  }
  await b.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(dir, 'f%05d.jpg'), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
  rmSync(dir, { recursive: true, force: true });
  log('wrote', out, n, 'frames', Math.round(statSync(out).size / 1024) + ' KB');
  process.exit(0);
}
log('node tools/ninja-course-app.mjs --shots | --video');
await b.close();
