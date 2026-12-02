/* Keep It Up! on the beat of its song: a 1280 x 720 mp4 of the real app (the shell, the HUD) with the song's matching seconds muxed in, and stills.
   The page's clock is virtual (moved by hand, two 60 Hz frames per picture, 30 pictures a second), and every picture is stamped with the game's
   own clock (the one the song follows), so the music is cut from exactly the seconds the pictures show: picture and beat line up.
     cd app && npx vite --port 6391 --strictPort &   then
     DRAW_URL=http://127.0.0.1:6391/ node tools/keep-it-up-beat-video.mjs [--from 72] [--secs 18] [--out file.mp4] [--lineup 2m] [--seed 1]
                                                                        [--shots docs/keep-it-up/game --at 16.5:01-warmup-seagull,80:07-rain --size 1920x1080]
   --secs 0 makes the stills only. Needs ffmpeg. The picture is the game's (balls, avatars' hands, the beach): never the camera's. Not committed (the video). */
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(opt('out', '/tmp/claude-0/-home-user/3663e17c-9ca3-50bf-aa50-d8ae32923e81/scratchpad/keep-it-up-beat.mp4'));
const FROM = +opt('from', 72), SECS = +opt('secs', 18);
/* stills: `time:name` (the game's seconds, and the file's name) */
const SHOTS = opt('shots'), AT = String(opt('at', '')).split(',').filter(Boolean).map(a => { const [t, n] = a.split(':'); return { t: +t, name: n || 'still-' + (+t).toFixed(2) }; });
const [SW, SH] = String(opt('size', '1280x720')).split('x').map(Number);
const SONG = resolve(HERE, '../src/audio/songs/keep-it-up.ogg');
mkdirSync(dirname(OUT), { recursive: true });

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
const p = await b.newPage({ viewport: { width: SW, height: SH }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
await p.addInitScript(`(${VIRTUAL})()`);
await p.goto(URL + '?game=keep-it-up&fx=0&splash=0');
const pump = (n) => p.evaluate((n) => window.__pump(n), n);
for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
const started = p.evaluate(({ seed, lineup }) => window.__ptm.start({ lineup, seed, id: 'keep-it-up' }), { seed: +opt('seed', 1), lineup: opt('lineup', '2m') });
for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
await started;
const clock = () => p.evaluate(() => window.__round().t);
/* run the real app (pumping its frames, so the shell's own round clock and HUD agree with the game's) up to game time t */
const to = async (t) => {
  for (let guard = 0; guard < 400; guard++){
    const left = t - await clock();
    if (left <= 0.0001) return;
    await pump(Math.max(1, Math.min(120, Math.floor(left * 60) - 1)));
  }
};

/* stills (at game times before the video's start) */
if (SHOTS){
  mkdirSync(resolve(SHOTS), { recursive: true });
  for (const { t, name } of AT.filter(a => a.t < FROM || !SECS)){
    await to(t); await pump(2);
    const at = await clock();
    await p.screenshot({ path: join(resolve(SHOTS), `${name}.jpg`), type: 'jpeg', quality: 74 });
    console.log('still at game time', at.toFixed(3));
  }
}
/* --on-streak 25:name: a still about 0.2 s after the team count goes up to that number (the milestone's bounce and sparkles), the first time that happens */
if (SHOTS && opt('on-streak')){
  const [n, name] = String(opt('on-streak')).split(':');
  for (let i = 0; i < 12000; i++){
    await pump(1);
    const hit = await p.evaluate((n) => { const g = window.__round(); return !!g && g.streak === n && g.popT >= 0.15 && g.popT < 0.25; }, +n);
    if (hit){ await p.screenshot({ path: join(resolve(SHOTS), `${name || 'streak-' + n}.jpg`), type: 'jpeg', quality: 74 }); console.log('still at streak', n, 'game time', (await clock()).toFixed(3)); break; }
    if (i === 11999) console.log('streak', n, 'not reached');
  }
}
if (!SECS){ await b.close(); process.exit(0); }
await to(FROM);
const dir = mkdtempSync(join(tmpdir(), 'kiu-beat-'));
const stamps = [];
const N = Math.round(SECS * 30), pending = AT.filter(a => a.t >= FROM).sort((x, y) => x.t - y.t);
for (let n = 0; n < N; n++){
  await pump(2);
  const t = await clock();
  stamps.push(t);
  await p.screenshot({ path: join(dir, 'f' + String(n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 86 });
  if (SHOTS && pending.length && t >= pending[0].t - 1 / 60){
    const want = pending.shift();
    await p.screenshot({ path: join(resolve(SHOTS), `${want.name}.jpg`), type: 'jpeg', quality: 74 });
    console.log('still at game time', t.toFixed(3));
  }
  if (n % 150 === 0) console.log('frame', n, '/', N, 'game time', t.toFixed(3));
}
await b.close();
/* the pictures' game times must run at 30 a second, or the music would drift from them */
const steps = stamps.slice(1).map((t, i) => t - stamps[i]);
const worst = Math.max(...steps.map(s => Math.abs(s - 1 / 30)));
console.log(`first picture at game time ${stamps[0].toFixed(4)} s, last ${stamps[stamps.length - 1].toFixed(4)} s, worst step error ${(worst * 1000).toFixed(2)} ms`);
if (worst > 0.002) throw new Error('the game clock did not run evenly: the music would not line up');
writeFileSync(join(dir, 'stamps.json'), JSON.stringify(stamps));
/* the song's matching seconds (its own file: the one the app ships), cut at the first picture's game time */
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(dir, 'f%05d.jpg'), '-ss', stamps[0].toFixed(4), '-t', (N / 30).toFixed(4), '-i', SONG,
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-af', 'afade=t=out:st=' + (N / 30 - 0.25).toFixed(2) + ':d=0.25', '-shortest', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
rmSync(dir, { recursive: true, force: true });
console.log('wrote', OUT, N, 'frames');
