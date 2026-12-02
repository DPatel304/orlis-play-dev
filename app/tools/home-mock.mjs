/* Renders tools/home-mock.html (the improved home screen and the game-launch sequence, a mock: no app change):
     node tools/home-mock.mjs stills              -> ../docs/home/mock/home-rocket-race.jpg, home-keep-it-up.jpg, home-library.jpg, cubo-faces.jpg, launch-1..4.jpg
     node tools/home-mock.mjs video [out.mp4]     -> 1920x1080 30 fps mp4 with the tile sounds and the launch sting muxed in (ffmpeg)
   Starts vite on port 6199 itself and stops it afterwards (its own process group). The page draws itself at an exact second, so frames are exact. */
import { spawn, spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), docs = resolve(app, '../docs');
const mode = process.argv[2] || 'stills', PORT = 6199, base = `http://127.0.0.1:${PORT}/tools/home-mock.html`;
const outDir = resolve(docs, 'home/mock'); mkdirSync(outDir, { recursive: true });

/* the timeline of the video (seconds): the highlight moves across three tiles, a pick, the dark, the cubes, the wait, the game */
const NAV = [1.5, 3.1];                    /* Pop Party -> Rocket Race -> Keep It Up (today's tile sound plays on each move) */
const PICK = 5.0;                          /* the pick (OK) */
const LAND = PICK + 2.0;                   /* the sting's strike (0.06 s into the file) = the logo lands */
const STING_START = LAND - 0.06;
const WAIT = 3.2;                          /* "as long as the camera takes": about three seconds with the logo breathing */
const OPEN = LAND + 1.4 + WAIT;            /* the card is in about 1.4 s after the landing; then the wait; then it opens into the game */
const END = OPEN + 0.8 + 1.4;
const FPS = 30;

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const open = async (qs = '') => { await p.goto(base + qs); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 }); await p.evaluate(() => document.fonts.ready); await p.evaluate((f) => window.__frameImage(f), frame); };
  const frame = 'data:image/jpeg;base64,' + readFileSync(resolve(docs, 'keep-it-up/game/01-warmup-seagull.jpg')).toString('base64');   /* the picked game's first frame */
  const shot = (name) => p.screenshot({ path: resolve(outDir, name), type: 'jpeg', quality: 90 });

  if (mode === 'stills'){
    await open();
    await p.evaluate(() => window.__home(5.0, { hi: 1, since: 0.9 }));
    await shot('home-rocket-race.jpg');
    await p.evaluate(() => window.__home(7.0, { hi: 2, since: 1.5, face: { eyes: 'wink', mouth: 'smile' } }));
    await shot('home-keep-it-up.jpg');
    await p.evaluate(() => window.__home(6.0, { hi: { row: 'lib', i: 2 }, since: 2.2 }));
    await shot('home-library.jpg');
    /* the launch: the cubes mid-hop, the landing, the card and breathing, the opening */
    const frames = [['launch-1.jpg', -0.45], ['launch-2.jpg', 0.12], ['launch-3.jpg', 2.4], ['launch-4.jpg', 3.65]];
    for (const [n, t] of frames){
      await p.evaluate((t) => window.__launch(t, { land: 0, open: 3.4, game: window.__game('keep-it-up') }), t);
      await shot(n);
    }
    await open('?faces=1'); await p.screenshot({ path: resolve(outDir, 'cubo-faces.jpg'), type: 'jpeg', quality: 90, clip: { x: 0, y: 380, width: 1920, height: 320 } });
  } else if (mode === 'video'){
    await open();
    const out = resolve(process.argv[3] || 'home-mock.mp4');
    const tmp = resolve(process.env.TMPDIR || '/tmp', 'home-mock-frames'); rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
    const n = Math.ceil(END * FPS);
    for (let f = 0; f < n; f++){
      const t = f / FPS;
      await p.evaluate(([t, T]) => {
        const hi = t >= T.nav[1] ? 2 : t >= T.nav[0] ? 1 : 0;
        const since = hi === 2 ? T.nav[1] : hi === 1 ? T.nav[0] : -3;
        if (t < T.pick + 0.6){
          const face = t > 3.9 && t < 4.8 ? { eyes: 'wink', mouth: 'smile' } : null;
          const press = t >= T.pick ? Math.sin(Math.min(1, (t - T.pick) / 0.35) * Math.PI) : null;
          window.__home(Math.min(t, T.pick + 0.6), { hi, since, prev: hi ? hi - 1 : null, prevSince: hi === 2 ? T.nav[0] : -3, face, press });
        }
        if (t >= T.pick + 0.05) window.__launch(t - T.land, { land: 0, fallAt: T.pick + 0.05 - T.land, open: T.open - T.land, game: window.__game('keep-it-up') });
      }, [t, { nav: NAV, pick: PICK, land: LAND, open: OPEN }]);
      await p.screenshot({ path: `${tmp}/f${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
    }
    /* the sound: today's tile sound (sfx.nav: a sine 520 to 640 Hz over 0.07 s, plus a soft hiss) at each move, then the sting on the strike */
    const sr = 44100, buf = new Float32Array(Math.ceil(sr * END));
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    const navSound = (t0) => {
      const at = Math.round(t0 * sr), n1 = Math.round(sr * 0.07); let ph = 0;
      for (let i = 0; i < n1; i++){
        const x = i / sr, f = 520 * Math.pow(640 / 520, x / 0.07); ph += 2 * Math.PI * f / sr;
        const env = x < 0.012 ? 0.0001 * Math.pow(0.1 / 0.0001, x / 0.012) : 0.1 * Math.pow(0.0001 / 0.1, (x - 0.012) / (0.07 - 0.012));
        buf[at + i] += Math.sin(ph) * env;
      }
      const n2 = Math.round(sr * 0.08), a = Math.exp(-2 * Math.PI * 2400 / sr); let y = 0, px = 0;
      for (let i = 0; i < n2; i++){ const v = rnd(); y = a * (y + v - px); px = v; buf[at + i] += y * 0.03 * Math.pow(0.0001 / 0.03, i / n2) * 8; }
    };
    NAV.forEach(navSound);
    const raw = resolve(tmp, 'nav.raw'); writeFileSync(raw, Buffer.from(buf.buffer));
    const mp3 = resolve(docs, 'songs/audio/orlis/launch-sting.mp3'), ms = Math.round(STING_START * 1000);
    const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', `${tmp}/f%05d.jpg`, '-f', 'f32le', '-ar', String(sr), '-ac', '1', '-i', raw, '-i', mp3,
      '-filter_complex', `[2:a]aformat=channel_layouts=stereo,adelay=${ms}|${ms}[s];[1:a]aformat=channel_layouts=stereo[n];[n][s]amix=inputs=2:normalize=0[a]`,
      '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-r', String(FPS), '-c:a', 'aac', '-b:a', '192k', '-t', String(END), out], { stdio: 'inherit' });
    if (r.status) throw new Error('ffmpeg failed');
    console.log(out, `${END.toFixed(2)} s, ${n} frames; frames kept in ${tmp}`);
  }
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
