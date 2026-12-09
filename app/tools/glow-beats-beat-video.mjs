/* Glow Beats dancing to its song (v3): a 1280 x 720 mp4 of the real app (the shell, the HUD) with the song's matching seconds muxed in, so the owner can SEE the pads land on the beat. One child (1c); the child's hand is put
   on each pad as it comes due (like glow-beats-stills.mjs --perfect: every hit is Perfect), so every burst is a hit on the beat. The game's BEAT clock is the frame clock here (the page's clock is virtual and the song is not
   played in it: clock.player = null), and the song's matching seconds are cut from the first picture's beat time: a picture drawn at beat time t goes with the song's position t, which is exactly what the child
   hears at that moment on a TV whose sound takes AUDIO_OUT to get out (the game's beat clock = heard - AUDIO_OUT, audio/beat-clock.js). The original header follows.
   Pop Party dancing to its song: a 1280 x 720 mp4 of the real app (the shell, the HUD) with the song's matching seconds muxed in, and stills.
   The page's clock is virtual (moved by hand, two 60 Hz frames per picture, 30 pictures a second), and every picture is stamped with the game's
   own clock (the one the song follows), so the music is cut from exactly the seconds the pictures show: picture and beat line up.
     cd app && npx vite --port 6091 --strictPort &   then
     DRAW_URL=http://127.0.0.1:6091/ node tools/glow-beats-beat-video.mjs [--lineup 1c|4m] [--from 75] [--secs 15] [--out file.mp4] [--shots docs/pop-party/beat --at 40.07,80.07]
   Needs ffmpeg. The picture is the game's (balloons, avatars' hands, the meadow): never the camera's. Not committed (the video); the stills are. */
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(opt('out', '/tmp/claude-0/-home-user/3663e17c-9ca3-50bf-aa50-d8ae32923e81/scratchpad/glow-beats-beat-check.mp4'));
const LINEUP = opt('lineup', '1c'), FROM = +opt('from', 27), SECS = +opt('secs', 12);
const SHOTS = opt('shots'), AT = String(opt('at', '')).split(',').filter(Boolean).map(Number);
const SONG = resolve(HERE, '../src/audio/songs/glow-beats.ogg');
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
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
await p.addInitScript(`(${VIRTUAL})()`);
await p.goto(URL + '?game=glow-beats&splash=0');
const pump = (n) => p.evaluate((n) => window.__pump(n), n);
for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
const started = p.evaluate(({ seed, lineup }) => window.__ptm.start({ lineup, seed, id: 'glow-beats' }), { seed: +opt('seed', 1), lineup: LINEUP });
for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
await started;
/* the game's BEAT clock (bt) is the one the pictures are drawn on; with the song not played in the page it is the frame clock */
await p.evaluate(() => { const gm = window.__round(); if (gm.clock) gm.clock.player = null;
  const real = gm._hands.bind(gm);
  gm._hands = (i) => {
      const bt = gm.bt, off = () => real(i).map(([s, h]) => [s, { x: h.x, y: 0.97 }]), dx = (i - (gm.players - 1) / 2) * 0.012;
      /* the ideal child (the fly-in design: ONE shared set of pads on eight fixed spots, every child's hand counts on every pad): the hold that is due or held, one hand on its head the whole time; every pad of the move that is due, one hand each */
      const holds = gm.pads.filter(q => q.hold && !q.closed && bt >= q.beatT - 0.1 && bt < q.endT).sort((x, y) => x.x - y.x), hold = holds[0];   /* (a double hold: both hands, one on each head) */
      const near = gm.pads.filter(q => !q.hold && !q.closed && q.state !== 'miss' && q.beatT - bt < 0.06 && q.beatT - bt > -0.12);
      if (hold || near.length){
        const b = near.length ? Math.min(...near.map(q => q.beatT)) : 0, grp = near.filter(q => Math.abs(q.beatT - b) < 1e-6).sort((x, y) => x.x - y.x || x.y - y.y), out = [];
        if (holds.length > 1) return holds.slice(0, 2).map((q, k) => [k ? 'R' : 'L', { x: q.x + dx, y: q.y }]);
        if (hold){ const side = hold.x < 0.5 ? 'L' : 'R'; out.push([side, { x: hold.x + dx, y: hold.y }]); if (grp.length) out.push([side === 'L' ? 'R' : 'L', { x: grp[grp.length - 1].x + dx, y: grp[grp.length - 1].y }]); return out; }
        return grp.length > 1 ? [['L', { x: grp[0].x + dx, y: grp[0].y }], ['R', { x: grp[1].x + dx, y: grp[1].y }]] : [['R', { x: grp[0].x + dx, y: grp[0].y }]];
      }
      return off();
    }; });
const clock = () => p.evaluate(() => window.__round().bt);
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
  for (const t of AT.filter(t => t < FROM)){
    await to(t); await pump(2);
    const at = await clock();
    await p.screenshot({ path: join(resolve(SHOTS), `beat-${t.toFixed(2)}.jpg`), type: 'jpeg', quality: 74 });
    console.log('still at game time', at.toFixed(3));
  }
}
await to(FROM);
const dir = mkdtempSync(join(tmpdir(), 'gb-beat-'));
const stamps = [];
const N = Math.round(SECS * 30), pending = AT.filter(t => t >= FROM).sort((x, y) => x - y);
for (let n = 0; n < N; n++){
  await pump(2);
  const t = await clock();
  stamps.push(t);
  await p.screenshot({ path: join(dir, 'f' + String(n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 86 });
  if (SHOTS && pending.length && t >= pending[0] - 1 / 60){
    const want = pending.shift();
    await p.screenshot({ path: join(resolve(SHOTS), `beat-${want.toFixed(2)}.jpg`), type: 'jpeg', quality: 74 });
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
