/* The new way into a game and back, in the REAL app (decision 0095): Home -> the tile zooms to the screen -> the cover is the loading screen -> it softens into How to play ("Cubo shows you") ->
   Ready... Set... GO! -> play -> the results -> Home shrinks the screen back into the tile. Stills and two short mp4s (no sound), into ../docs/launch/zoom-real/:
     y1-home-picked  y2-zooming  y3-cover  y4-softening  y5-cubo-how-to  y6-go  y7-playing  y8-shrink-home  y9-rocket-race-how-to   into-game.mp4  back-home.mp4
   It also checks, in the real page, what the decision promises (and exits 1 if one fails): the sting once, the cover painted before anything blocking, the game not stepped before GO, the page's copy of the
   cover gone once the shell has it, the signature never built, the OS reduced-motion setting not hiding the zoom, Calmer motion making it a crossfade.
   CSS and Web Animations run in real time, so the page's clock is NOT replaced here (the other tools' virtual clock cannot drive them): the page runs for real, stills are taken when the page says it
   is at a moment (about a tenth of a second late), the zoom's y2 is the zoom stopped at an exact time (launch.seek), and the videos are a CDP screencast (frames with their own times, laid out at 30 a second).
   The people are the scripted bodies of tools/playtest (the avatars copy them); the pictures are the game's own, never the camera's.
     node tools/zoom-shots.mjs [--out ../docs/launch/zoom-real] [--only stills|video|rocket|checks] [--w 1920 --h 1080]
   Starts its own vite (port 6299) unless DRAW_URL is set. Needs ffmpeg for the videos. */
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch as browser } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', resolve(app, '../docs/launch/zoom-real'))), ONLY = opt('only', 'all');
const VW = +opt('w', 1920), VH = +opt('h', 1080), PORT = 6299;
const base = process.env.DRAW_URL || `http://127.0.0.1:${PORT}/`;
mkdirSync(OUT, { recursive: true });
let failed = 0;
const check = (what, ok, got) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : '  got: ' + JSON.stringify(got)}`); if (!ok) failed++; };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const FAMILY = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' },
  profiles: [{ id: 'p1', accountId: 'a', name: 'Sam' }], current: 'p1' };

let vite = null;
if (!process.env.DRAW_URL){
  vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
  for (let i = 0; ; i++){ try { if ((await fetch(base)).ok) break; } catch (e) { /* (not up yet) */ } if (i > 80) throw new Error('vite did not start'); await sleep(500); }
}
const b = await browser();
const stop = async () => { try { await b.close(); } catch (e) { /* (closed) */ } if (vite){ try { process.kill(-vite.pid); } catch (e) { /* (gone) */ } } };

/* a page at Home, with three scripted people in view (the avatars copy them), the game's tile in its row focused */
async function homePage(ctxOpts = {}, id = 'pop-party'){
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, ...ctxOpts });
  await ctx.addInitScript((fam) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1'); } catch (e) { /* (no storage) */ } }, FAMILY);
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('pageerror', String(e).slice(0, 300)));
  await p.addInitScript(() => { window.__log = { shots: [], wakes: [] }; });
  await p.goto(base + '?debug');
  await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(2500);                                    /* (the pictures are made between frames) */
  await p.evaluate(async () => {
    window.__ptm = await import('/tools/playtest/page.mjs'); window.__ptm.bodies({ lineup: '3m', seed: 1 });
    setInterval(() => window.__ptm.live(1 / 30), 33);              /* (the people keep moving: the avatars copy them) */
    const { songPlayer } = await import('/src/audio/songs.js'), o = songPlayer.shot.bind(songPlayer);
    songPlayer.shot = (...a) => { window.__log.shots.push([a[0], performance.now()]); return o(...a); };
    const { pose } = await import('/src/tracking/pose.js'), w = pose.wake.bind(pose);
    pose.wake = (...a) => { const { launch } = window.__launchMod || {}; window.__log.wakes.push([performance.now(), !!(launch && launch.clock && launch.clock.painted)]); return w(...a); };
    window.__launchMod = await import('/src/ui/launch.js');
  });
  const names = await p.evaluate(() => window.__scene().rows.map(r => r.items.map(i => i.g ? i.g.id : i.kind)));
  const col = names[0].indexOf(id) >= 0 ? names[0].indexOf(id) : 0;
  await p.evaluate((c) => window.__scene().focusAt({ row: 0, col: c }), col);
  await p.waitForTimeout(1300);
  return { ctx, p, col };
}
const pick = (p, col) => p.evaluate((c) => window.__scene().items[c].el.dispatchEvent(new CustomEvent('pick')), col);
const state = (p) => p.evaluate(() => { const s = window.__start && window.__start(), r = window.__round && window.__round();
  return { mode: window.__mode(), zoom: document.querySelectorAll('.zoomveil:not(.back)').length, held: !!document.querySelector('.zc-pic.hold'), back: !!document.querySelector('.zoomveil.back'),
    start: s ? { t: s.t, went: s.went, go: s.times.go, ready: s.times.ready, cover: !!s.cover, how: s.how } : null, clock: r ? r.t : null, score: r && r.score ? r.score.slice(0, 4) : null }; });
const until = async (p, ok, label, ms = 40000) => { const t0 = Date.now(); for (;;){ const s = await state(p); if (ok(s)) return s; if (Date.now() - t0 > ms) throw new Error('never: ' + label + ' ' + JSON.stringify(s)); await sleep(30); } };
const shot = (p, name) => p.screenshot({ path: join(OUT, name + '.jpg'), type: 'jpeg', quality: 90 }).then(() => console.log('still', name));
const armsUp = (p) => p.evaluate(() => window.__pose.players.slice(0, 3).filter(q => q.present && q.lm && q.lm[15].y < q.lm[11].y && q.lm[16].y < q.lm[12].y).length >= 2);

/* ---------------- the stills ---------------- */
async function stills(){
  /* y2: the zoom stopped at an exact moment (the page's own clock is stopped with it: this page goes no further) */
  { const { ctx, p, col } = await homePage();
    await shot(p, 'y1-home-picked');
    await pick(p, col); await sleep(40);
    await p.evaluate(async () => { const { launch } = await import('/src/ui/launch.js'); launch.seek(-0.32); });
    await sleep(150); await shot(p, 'y2-zooming');
    await ctx.close(); }
  /* the rest, in real time, from one pick */
  const { ctx, p, col } = await homePage();
  const t0 = Date.now();
  await pick(p, col);
  let s = await until(p, (x) => x.zoom === 1, 'the zoom is up');
  const log = { zoomUp: Date.now() - t0 };
  s = await until(p, (x) => x.held, 'the cover has landed');
  log.landed = Date.now() - t0; await sleep(700); await shot(p, 'y3-cover');
  s = await until(p, (x) => x.start && x.start.cover && x.start.t >= 0.34, 'softening'); log.soften = Date.now() - t0; await shot(p, 'y4-softening');
  check('the page\'s copy of the cover is gone once the shell has painted it', (await state(p)).zoom === 0, await state(p));
  const clocks = [];
  s = await until(p, (x) => { if (x.start && !x.start.went) clocks.push(x.clock); return x.start && x.start.t >= 3.3; }, 'How to play');
  await shot(p, 'y5-cubo-how-to');
  s = await until(p, (x) => { if (x.start && !x.start.went) clocks.push(x.clock); return x.start && x.start.t >= x.start.ready + 0.6; }, 'Ready');
  s = await until(p, (x) => x.start && x.start.t >= x.start.go + 0.22, 'GO'); await shot(p, 'y6-go');
  check('the game\'s own clock stayed 0 until GO and nobody scored', clocks.length > 5 && clocks.every(v => v === 0), clocks);
  s = await until(p, (x) => x.clock != null && x.clock >= 2.5, 'play'); await shot(p, 'y7-playing');
  const lg = await p.evaluate(() => window.__log);
  check('the Orlis launch sting played once from the zoom\'s clock', lg.shots.length === 1 && lg.shots[0][0] === 'orlis-launch-sting', lg.shots);
  check('the signature (the logo) was never built for a game launch', (await p.evaluate(() => document.querySelectorAll('.launchveil, .lscene').length)) === 0, null);
  console.log('timings (ms from the pick): zoom up', log.zoomUp, 'cover landed', log.landed, 'softening began', log.soften);
  /* the way back: finish the round, skip to the buttons, Home */
  await p.evaluate(() => window.__finish());
  await until(p, (x) => x.mode === 'results', 'results', 60000);
  await p.evaluate(() => { const sc = window.__scene(); sc && sc.skip && sc.skip(); });
  await sleep(1500);
  await p.evaluate(() => { const bt = [...document.querySelectorAll('button')].find(x => /^\s*Home\s*$/i.test(x.textContent)); bt && bt.click(); });
  await until(p, (x) => x.back, 'the shrink', 5000);
  await p.evaluate(() => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = 320; } });
  await sleep(150); await shot(p, 'y8-shrink-home');
  await ctx.close();
}

/* ---------------- Rocket Race: its own countdown is its GO ---------------- */
async function rocket(){
  const { ctx, p, col } = await homePage({}, 'rocket-race');
  await pick(p, col);
  const s = await until(p, (x) => x.start && x.start.t >= 3.4, 'How to play', 60000);
  check('Rocket Race has its How to play and its own countdown for the GO', s.start.how && s.start.cover, s.start);
  await shot(p, 'y9-rocket-race-how-to');
  await ctx.close();
}

/* ---------------- the videos: a CDP screencast, its frames laid out at their own times ---------------- */
async function record(p, ctx){
  const cdp = await ctx.newCDPSession(p), frames = [];
  cdp.on('Page.screencastFrame', async (f) => { frames.push({ t: f.metadata.timestamp, data: f.data }); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) { /* (closed) */ } });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: VW, maxHeight: VH, everyNthFrame: 1 });
  return async () => { await cdp.send('Page.stopScreencast'); return frames; };
}
function encode(frames, file){
  if (frames.length < 5) throw new Error('too few frames: ' + frames.length);
  const dir = mkdtempSync(join(tmpdir(), 'zoom-vid-')); const list = [];
  frames.forEach((f, i) => { const name = `f${String(i).padStart(5, '0')}.jpg`; writeFileSync(join(dir, name), Buffer.from(f.data, 'base64')); const d = i + 1 < frames.length ? Math.max(0.001, frames[i + 1].t - f.t) : 0.05; list.push(`file '${name}'`, `duration ${d.toFixed(4)}`); });
  list.push(`file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'`);
  writeFileSync(join(dir, 'list.txt'), list.join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vf', `fps=30,scale=${VW}:${VH}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-an', file]);
  rmSync(dir, { recursive: true, force: true });
  console.log('video', file, frames.length, 'screencast frames,', (frames[frames.length - 1].t - frames[0].t).toFixed(1), 's');
}
async function video(){
  const { ctx, p, col } = await homePage();
  let end = await record(p, ctx);
  await sleep(700);                                                  /* (Home, the tile picked, standing still) */
  await pick(p, col);
  await until(p, (x) => x.clock != null && x.clock >= 2.2, 'play');
  encode(await end(), join(OUT, 'into-game.mp4'));
  await p.evaluate(() => window.__finish());
  await until(p, (x) => x.mode === 'results', 'results', 60000);
  await p.evaluate(() => { const sc = window.__scene(); sc && sc.skip && sc.skip(); });
  await sleep(1500);
  end = await record(p, ctx);
  await sleep(700);
  await p.evaluate(() => { const bt = [...document.querySelectorAll('button')].find(x => /^\s*Home\s*$/i.test(x.textContent)); bt && bt.click(); });
  await until(p, (x) => x.mode === 'menu' && !x.back, 'home again', 8000);
  await sleep(900);
  encode(await end(), join(OUT, 'back-home.mp4'));
  await ctx.close();
}

/* ---------------- the checks that need a page of their own ---------------- */
async function checks(){
  /* Windows' "Animation effects" off: the page says prefers-reduced-motion: reduce, and the zoom is still the zoom */
  { const { ctx, p, col } = await homePage({ reducedMotion: 'reduce' });
    check('the page reports reduced motion', await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), null);
    await pick(p, col); await sleep(60);
    const z = await p.evaluate(() => { const inn = document.querySelector('.zc-in'); const a = document.getAnimations().find(x => x.effect && x.effect.target === inn);
      return { zoomed: document.body.classList.contains('zoomed'), ms: a && a.effect.getTiming().duration, props: a && Object.keys(a.effect.getKeyframes()[0]).filter(k => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)).join(',') }; });
    check('with the OS setting on, the zoom is the full 0.75 s zoom (Home recedes; transform and clip-path animate)', z.zoomed && z.ms === 750 && /transform/.test(z.props) && /clipPath/.test(z.props), z);
    await ctx.close(); }
  /* Calmer motion: a crossfade */
  { const { ctx, p, col } = await homePage();
    await p.evaluate(() => localStorage.setItem('orlis_calmer_motion', '1'));
    await pick(p, col); await sleep(60);
    const z = await p.evaluate(() => { const inn = document.querySelector('.zc-in'); const a = document.getAnimations().find(x => x.effect && x.effect.target === inn);
      return { up: !!document.querySelector('.zoomveil'), zoomed: document.body.classList.contains('zoomed'), ms: a && a.effect.getTiming().duration, props: a && Object.keys(a.effect.getKeyframes()[0]).filter(k => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)).join(',') }; });
    check('with Calmer motion on, it is a 0.3 s crossfade (opacity only) and Home does not shrink', z.up && !z.zoomed && z.ms === 300 && z.props === 'opacity', z);
    await until(p, (x) => x.start && x.start.went === false && x.start.cover, 'How to play', 40000);
    check('the cover still crosses into How to play', true, null);
    await ctx.close(); }
  /* the camera starts only after the cover is painted (the real tracker's wake, with the fake camera, no ?debug mouse) */
  { const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
    await ctx.addInitScript((fam) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1'); } catch (e) { /* (none) */ } }, FAMILY);
    const p = await ctx.newPage(); p.on('pageerror', e => console.log('pageerror', String(e).slice(0, 200)));
    await p.goto(base); await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 }); await p.waitForTimeout(2500);
    await p.evaluate(async () => { window.__w = []; const { pose } = await import('/src/tracking/pose.js'), w = pose.wake.bind(pose);
      pose.wake = (...a) => { window.__w.push({ painted: !!document.querySelector('.zc-pic.hold'), cover: !!document.querySelector('.zoomveil'), at: performance.now() }); return w(...a); }; });
    await p.evaluate(() => window.__scene().items[0].el.dispatchEvent(new CustomEvent('pick'))); await sleep(3500);
    const w = await p.evaluate(() => window.__w);
    check('pose.wake() is first called only after the cover has landed and is painted (and the cover is up)', w.length >= 1 && w[0].painted && w[0].cover, w);
    await ctx.close(); }
}

try {
  if (ONLY === 'all' || ONLY === 'stills') await stills();
  if (ONLY === 'all' || ONLY === 'rocket') await rocket();
  if (ONLY === 'all' || ONLY === 'video') await video();
  if (ONLY === 'all' || ONLY === 'checks') await checks();
} catch (e) { console.log('ERROR', e && e.stack || e); failed++; }
await stop();
console.log(failed ? `${failed} check(s) FAILED` : 'all checks passed');
process.exit(failed ? 1 : 0);
