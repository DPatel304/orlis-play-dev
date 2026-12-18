/* Going into a game and back out (ui/launch.js; decision 0117, which replaced 0095's tile zoom, cover and shrink): whatever is on screen fades to the Orlis backdrop (the standard page fade),
   the Orlis launch sting is a small Opus file played once per launch from the launch's own clock (never cancelled), the backdrop is the loading screen (nothing on it moves), the camera starts
   only after it is painted, and the way out fades to the same backdrop and then to the next screen, with no sound. The logo's signature is power-on only (drawSignature is tested here too). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resetDom, document } from './harness/browser.mjs';
resetDom();
globalThis.requestAnimationFrame = () => 0;
const { launch, TIMES, STING, CAP, Signature, ZoomClock, FADE, drawSignature } = await import('../src/ui/launch.js');
const { PAGE_S, PAGE_MS } = await import('../src/ui/transition.js');
const { songPlayer, createSongPlayer } = await import('../src/audio/songs.js');
const { CUES, STING_STRIKE, cueFor } = await import('../src/audio/cues.js');
const { setCalmerMotion, calmerMotion } = await import('../src/ui/motion.js');
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const read = (p) => readFileSync(here('../src/' + p), 'utf8');
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

/* An Ogg Opus file: its channels and length (seconds), as the songs test reads them */
function opus(file){
  const b = readFileSync(file);
  assert.equal(b.toString('latin1', 0, 4), 'OggS');
  const h = b.indexOf('OpusHead'); assert.ok(h > 0 && h < 100);
  const channels = b[h + 9], preSkip = b.readUInt16LE(h + 10), last = b.lastIndexOf('OggS');
  return { channels, secs: (Number(b.readBigUInt64LE(last + 6)) - preSkip) / 48000, bytes: b.length };
}

test('the sting ships as a small Opus .ogg beside the other cues, named by new URL(..., import.meta.url) (no fetch), the length the registry says', () => {
  const f = here('../src/audio/cues/orlis-launch-sting.ogg'), o = opus(f);
  assert.ok(o.bytes < 60 * 1024, 'small: ' + o.bytes);
  assert.ok(Math.abs(o.secs - CUES[STING].secs) < 0.1, `the registry's length ${CUES[STING].secs} matches the file ${o.secs}`);
  assert.ok(cueFor(STING), 'in the cue registry');
  const src = readFileSync(here('../src/audio/cues.js'), 'utf8');
  assert.match(src, /orlis-launch-sting'[^\n]*new URL\('\.\/cues\/orlis-launch-sting\.ogg', import\.meta\.url\)/);
  assert.ok(!/fetch\(/.test(src + readFileSync(here('../src/ui/launch.js'), 'utf8')), 'no fetch');
  /* the master is the owner's mp3 in docs/songs/audio/orlis/; the strike is one bright hit 0.06 s in (measured in the mock-up) */
  assert.equal(STING_STRIKE, 0.06);
  assert.ok(statSync(here('../../docs/songs/audio/orlis/launch-sting.mp3')).size > 10000, 'the master is kept');
});

test('a one-shot (the sting) plays through the song player at the app\'s volume and mute, needs no round, and is not dropped when a song loads or stops', () => {
  const made = [];
  const p = createSongPlayer({ makeAudio: (src) => { const a = { src, volume: 1, paused: true, played: 0, currentTime: 0, listeners: {}, addEventListener(e, f){ this.listeners[e] = f; }, load(){}, play(){ this.paused = false; this.played++; return Promise.resolve(); }, pause(){ this.paused = true; } }; made.push(a); return a; }, listen: false });
  p.setVolume(0.5, false);
  assert.equal(p.shot('no-such-cue'), false, 'an unknown one is silent');
  p.prepareShot(STING);
  assert.equal(made.length, 1, 'opened ahead');
  assert.equal(made[0].volume, 0.5, 'at the app\'s volume');
  assert.equal(p.started, false, 'no round');
  assert.equal(p.shot(STING), true);
  assert.equal(made[0].played, 1);
  p.setVolume(0.8, true);
  assert.equal(made[0].volume, 0, 'mute silences it');
  p.setVolume(0.8, false); assert.equal(made[0].volume, 0.8);
  /* a game's song loading and stopping leaves it ringing */
  p.prepare('pop-party'); p.stop();
  assert.equal(made[0].paused, false, 'still ringing');
  assert.equal(p.shot(STING), true); assert.equal(made.filter(a => a.src === made[0].src).length, 1, 'the same element is used again, from its start');
});

/* A frame loop we drive by hand: begin() asks for animation frames, and each call of frame(ms) is one of them (so a test can make a 2 s stall, or any frame time) */
function manualFrames(){
  const q = []; const was = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = (f) => { q.push(f); return q.length; };
  let now = 1000;
  return { frame(ms){ now += ms; const f = q.shift(); if (f) f(now); return !!f; }, pending: () => q.length, restore(){ globalThis.requestAnimationFrame = was; } };
}
const quiet = () => { const real = { shot: songPlayer.shot, prep: songPlayer.prepareShot }; songPlayer.shot = () => true; songPlayer.prepareShot = () => {}; return () => { songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; }; };
const asMedia = (reduce) => { const was = globalThis.matchMedia; globalThis.matchMedia = (q) => ({ matches: reduce && /prefers-reduced-motion/.test(q) }); return () => { globalThis.matchMedia = was; }; };

test('begin (0117): the sting is started by the launch clock a hair before the backdrop lands, exactly once; release does not cancel it; Play again and a round from the line-up have none; the way out has none', () => {
  const raf = manualFrames();
  const real = { shot: songPlayer.shot, prep: songPlayer.prepareShot }, calls = [];
  songPlayer.shot = (id) => { calls.push(id); return true; }; songPlayer.prepareShot = () => {};
  try {
    launch.begin();
    while (launch.clock.T < -(STING_STRIKE + 0.05) - 0.04) raf.frame(16);
    assert.deepEqual(calls, [], 'not yet: the clock has not reached the strike');
    raf.frame(16); raf.frame(16);
    assert.deepEqual(calls, [STING], 'once, just before the landing');
    launch.release(true);                                  /* the game was ready early and the backdrop goes: the sting is not taken back */
    for (let k = 0; k < 400; k++) raf.frame(16);
    assert.deepEqual(calls, [STING], 'only once');
    calls.length = 0;
    launch.begin({ sting: false }); for (let k = 0; k < 60; k++) raf.frame(16); launch.release(true);
    assert.deepEqual(calls, [], 'a quiet begin (Play again, a round after the line-up) plays nothing');
    const src = read('ui/launch.js'), home = read('ui/home.js'), main = read('main.js');
    assert.ok(!/\.shot\((STING|'orlis-launch-sting')/.test(home + main), 'only launch.js plays the sting');
    assert.equal([...stripComments(src).matchAll(/songPlayer\.shot\(/g)].length, 2, 'two places: the launch clock and the power-on signature clock');
    const leave = stripComments(src.slice(src.indexOf('  leave({ snap'), src.indexOf('  dropBack(){')));
    assert.ok(!/shot\(|ZoomClock|STING/.test(leave), 'the way out plays no sound');
    assert.match(main, /launch\.begin\(\{ sting: false, hold: FADE\.holdAgain \}\)/, 'Play again: the quiet begin');
    assert.match(main, /launch\.begin\(\{ under: launch\.snapshot\(\), sting: false, hold: 0 \}\)/, 'a round from a screen that is not the backdrop: the quiet begin, over a copy of that screen');
  } finally { songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; raf.restore(); launch.release(true); }
});

test('the clock: each frame advances it by its own time, capped at CAP, so a 2 s stall pauses it and the landing is still reached once; the sting is not skipped', () => {
  assert.ok(Math.abs(CAP - 1 / 30) < 1e-9);
  const calls = []; const real = { shot: songPlayer.shot, prep: songPlayer.prepareShot }; songPlayer.shot = (id) => { calls.push(id); return true; }; songPlayer.prepareShot = () => {};
  try {
    const clk = new ZoomClock(0.75), seen = [];
    while (clk.T < -0.04){ clk.advance(1 / 60); seen.push(clk.T); }
    const before = clk.T;
    clk.advance(2.0); seen.push(clk.T);                    /* ...and the main thread stalls for two seconds */
    assert.ok(clk.T - before <= CAP + 1e-9, 'the stall moved the clock by one capped step: ' + (clk.T - before));
    for (let k = 1; k < seen.length; k++) assert.ok(seen[k] - seen[k - 1] <= CAP + 1e-9, 'no frame jumps more than one step');
    assert.deepEqual(calls, [STING], 'the sting was started by the clock, once, before the landing');
    const q = new ZoomClock(FADE.secs, { sting: false }); for (let k = 0; k < 60; k++) q.advance(1 / 60);
    assert.deepEqual(calls, [STING], 'a quiet clock plays nothing');
  } finally { songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; }
});

test('landed() (0089 kept): the camera may start only after the backdrop is in AND two more frames have gone by (so it is painted); then no more JS frames: it does not move', async () => {
  const raf = manualFrames(), back = quiet();
  try {
    launch.begin();
    let landed = false; launch.landed().then(() => { landed = true; });
    while (!launch.clock.landed) raf.frame(16);
    await Promise.resolve(); assert.equal(landed, false, 'it has just landed: not yet painted');
    raf.frame(16); await Promise.resolve(); assert.equal(landed, false, 'one frame after: not yet');
    raf.frame(16); await Promise.resolve(); assert.equal(landed, true, 'two frames after it landed');
    assert.equal(raf.pending(), 0, 'and no more JS animation frames are asked for');
    assert.equal(launch.el.classList.contains('zoomveil'), true);
    launch.release(true);
    await launch.landed(); await launch.held();            /* none: nothing to wait for */
  } finally { back(); raf.restore(); launch.release(true); }
});

test('the backdrop is held at least its hold after landing, however quick the camera: held() waits for it (FADE.hold for a launch, less for Play again)', async () => {
  const raf = manualFrames(), back = quiet(), real = globalThis.setTimeout, delays = [];
  globalThis.setTimeout = (fn, ms, ...a) => { delays.push(ms); return real(fn, 0, ...a); };
  try {
    launch.begin();
    while (!launch.clock.painted) raf.frame(16);
    await launch.landed(); await launch.held();
    assert.ok(delays.some(d => d > FADE.hold * 1000 - 120 && d <= FADE.hold * 1000 + 1), 'a wait of about the hold was made: ' + delays.join(','));
    assert.ok(FADE.hold >= 0.5 && FADE.hold <= 1.2 && FADE.holdAgain < FADE.hold);
  } finally { globalThis.setTimeout = real; back(); raf.restore(); launch.release(true); }
});

test('the order of a launch in main.js: launch.begin (from Home, All games or Create), then launch.landed(), then the camera (inside start()), then the least hold, then the round; the phones wait too', () => {
  const main = read('main.js');
  /* (Home and All games pass the game's name and players, in words, for the loading screen: the owner, 2026-12-15) */
  for (const f of ['ui/home.js', 'ui/all-games.js']) assert.match(read(f), /launch\.begin\(\{ info: launchInfo\(g[^)]*\) \}\)/, f + ' begins the standard way in, with only the game\'s name and players');
  assert.match(read('ui/create-page.js'), /launch\.begin\(\)/, 'ui/create-page.js begins the standard way in, with nothing of the game');
  const toGame = main.slice(main.indexOf('function toGame(g){'), main.indexOf("/* Who's who, once a session"));
  const wakes = [...toGame.matchAll(/pose\.wake\(\)|go\('starting'/g)].map(m => m.index);
  const startFn = toGame.indexOf('const start = () => {'), firstWake = Math.min(...wakes);
  assert.ok(firstWake > startFn && startFn > 0, 'the camera is woken only inside start()');
  assert.ok(/launch\.landed\(\)\.then\(\(\) => \{ if \(game === g && mode !== 'play'\) start\(\); \}\)/.test(toGame), 'and start() runs only after launch.landed()');
  assert.ok(!/preparePads|stopPads/.test(toGame.slice(0, toGame.indexOf('const prepare'))), 'the phones session waits too');
  assert.match(toGame, /Promise\.all\(\[launch\.held\(\), loaded\]\)\.then\(\(\) => \{ if \(game === g && mode !== 'play'\) lineUpThenPlay\(\); \}/, 'the round only starts after the backdrop has been held (and the game\'s code has come)');
});

test('begin (0117): one plain picture, the Orlis backdrop, fading in by opacity alone over whatever is on screen; no zoom, no clip, no veil, no game picture; Home is left as it is', () => {
  const was = document.createElement, anims = [];
  document.createElement = (tag) => { const e = was.call(document, tag); e.animate = (kf, o) => { anims.push({ e, kf, o }); return { cancel(){}, pause(){}, currentTime: 0 }; }; return e; };
  const back = quiet();
  try {
    launch.begin({ g: { id: 'pop-party', name: 'Pop Party' }, from: document.createElement('div'), url: 'data:x' });   /* (a caller's old arguments are ignored) */
    const el = launch.el;
    assert.ok(el && el.classList.contains('zoomveil'));
    assert.ok(!el.querySelector('.zc-in, .zveil, .zc-face, .zc-title, .lscene, .lcard, .spinner'), 'no zoom frame, no veil, no tile face, no title, no logo scene, no card');
    assert.ok(!document.body.classList.contains('zoomed'), 'Home does not recede');
    assert.ok(anims.length >= 1);
    for (const a of anims){ for (const k of a.kf) assert.deepEqual(Object.keys(k).filter(x => x !== 'offset'), ['opacity'], 'opacity only'); }
    assert.equal(anims[0].o.duration, PAGE_MS, 'the standard page fade');
    assert.equal(FADE.secs, PAGE_S);
    const css = read('clean.css'); assert.ok(!/body\.zoomed|zdrift|clip-path/.test(css.slice(css.indexOf('going into a game and back'), css.indexOf('going into a game and back') + 1600)), 'no zoom, drift or clip in the CSS');
  } finally { document.createElement = was; back(); launch.release(true); }
});

test('the picture is always one and the same: takeCover() gives the backdrop (plain: no soft copy, no title), launch or not; drop() waits for the fade to finish', async () => {
  const raf = manualFrames(), back = quiet();
  try {
    const none = launch.takeCover();
    assert.ok(!none || (none.backdrop && none.cover === null && none.soft === null), 'with no launch: the backdrop all the same (or nothing where no canvas can be made)');
    launch.begin();
    const c = launch.takeCover();
    assert.ok(!c || c.backdrop);
    launch.drop();
    assert.ok(launch.el, 'still fading in: the page\'s copy stays until the fade is over');
    while (!launch.clock.painted) raf.frame(16);
    await launch.landed(); await Promise.resolve(); await Promise.resolve();
    assert.equal(launch.el, null, 'then it goes');
  } finally { back(); raf.restore(); launch.release(true); }
});

test('Orlis\'s own transitions ignore the operating system\'s reduced-motion setting, and the way in and out are fades whatever Calmer motion says (there is no movement to take away)', () => {
  const back = quiet(), media = asMedia(true), was = calmerMotion();
  try {
    for (const calm of [false, true]){
      setCalmerMotion(calm);
      launch.begin();
      assert.ok(!document.body.classList.contains('zoomed'));
      assert.equal(launch.lead, PAGE_S);
      launch.release(true);
    }
    assert.ok(!/prefers-reduced-motion/.test(stripComments(read('ui/launch.js'))));
  } finally { setCalmerMotion(was); media(); back(); launch.release(true); }
});

test('the way out (0117): the game fades to the backdrop, holds, and fades to the next screen; no sound, it finishes by itself and leaves nothing behind; every way out of every game uses it', async () => {
  const back = quiet();
  try {
    const snap = document.createElement('div'); snap.className = 'zc-snap';
    const done = launch.leave({ snap });
    assert.ok(launch.back && launch.back.classList.contains('back'));
    assert.ok(launch.back.querySelector('.zc-snap'), 'it fades from the screen as it was');
    assert.equal(await Promise.race([done, new Promise(r => setTimeout(() => r('late'), 2000))]), true, 'it ends by itself');
    assert.equal(launch.back, null); assert.equal(document.querySelectorAll('.zoomveil').length, 0, 'nothing left on the page');
    assert.ok(!('shrink' in launch), 'no shrink any more');
    const main = read('main.js');
    const fn = main.slice(main.indexOf('function leaveGame(to){'), main.indexOf('/* The menus are quiet'));
    assert.ok(fn.indexOf('launch.snapshot()') < fn.indexOf('to();') && fn.indexOf('to();') < fn.indexOf('launch.leave('), 'the screen is copied before the next is built, and faded after');
    assert.match(fn, /function toHomeFromGame\(\)\{ leaveGame\(/);
    assert.match(fn, /if \(back\) leaveGame\(back\)/, 'a game made in Create goes back to Create the same way');
    assert.match(main, /const back = exitGame, backLabel/, 'the results stage');
    assert.ok([...main.matchAll(/roundDone\(\); exitGame\(\);/g)].length >= 2, 'the pause card and "Still there?"');
    assert.ok(!/game\.back \|\| toHomeFromGame/.test(main), 'no way out skips it');
  } finally { back(); launch.dropBack(); }
});

test('the Orlis signature plays only at power-on: a game launch never builds the logo\'s scene, and boot.js is the one place that does', () => {
  const launchCode = stripComments(read('ui/launch.js'));
  assert.ok(!/launchScene/.test(launchCode), 'launch.js does not import the logo\'s scene');
  assert.ok(!/launchveil|lscene/.test(launchCode.slice(launchCode.indexOf('export const launch'))));
  const boot = stripComments(read('ui/boot.js')), main = stripComments(read('main.js')), home = stripComments(read('ui/home.js'));
  assert.match(boot, /launchScene\(\)/); assert.match(boot, /new Signature\(/);
  assert.ok(!/Signature|launchScene|launchveil/.test(main + home), 'neither the shell nor Home shows it');
  /* the zoom's element is the only thing a launch puts on the page */
  assert.match(launchCode, /div\('zoomveil'\)/);
});

/* a stand-in scene for the picture: elements that remember what was set on them */
const el = () => ({ style: {}, attrs: {}, setAttribute(k, v){ this.attrs[k] = v; }, dataset: {}, offsetWidth: 400 });
const scene = () => ({ el: { }, glow: el(), ring: el(), logoWrap: el(), lg: el(), cubeB: el(), cubeV: el(), word: el(), sparks: Array.from({ length: 10 }, el), card: el() });
test('the signature\'s picture (power-on only): two cubes hop in and are at rest (the logo) exactly on the strike; the ring and sparks go off on it', () => {
  const sc = scene();
  drawSignature(sc, -TIMES.lead, false);
  assert.equal(+sc.cubeB.style.opacity, 0, 'before the cubes show: nothing');
  drawSignature(sc, -1.2, false);
  assert.ok(+sc.cubeB.style.opacity > 0.9 && +sc.cubeV.style.opacity > 0.9, 'the cubes are in, far apart');
  assert.match(sc.cubeB.attrs.transform, /translate\(-?[\d.]+ -?[\d.]+\)/);
  const far = parseFloat(sc.cubeB.attrs.transform.match(/translate\((-?[\d.]+)/)[1]);
  drawSignature(sc, -0.3, false);
  const nearer = parseFloat(sc.cubeB.attrs.transform.match(/translate\((-?[\d.]+)/)[1]);
  assert.ok(Math.abs(nearer) < Math.abs(far), 'each hop brings them nearer');
  drawSignature(sc, 0.5, false);
  assert.match(sc.cubeB.attrs.transform, /^translate\(0 0\) rotate\(0 /, 'the logo: no offset, no tilt left');
  assert.match(sc.cubeV.attrs.transform, /^translate\(0 0\) rotate\(0 /);
  assert.ok(Math.abs(+sc.ring.style.opacity - 0.85 * (1 - 0.5 / 0.9)) < 1e-9, 'the ring is fading out');
  drawSignature(sc, -0.05, false); assert.equal(+sc.ring.style.opacity, 0, 'no ring before the strike');
  drawSignature(sc, 0.1, false); assert.ok(+sc.ring.style.opacity > 0.5, 'the ring goes off on the strike');
  assert.ok(sc.sparks.every(d => +d.style.opacity > 0.5), 'and the sparks');
});

test('Calmer motion\'s signature: no hops, ring, sparks or breathing - the logo simply fades in', () => {
  const sc = scene();
  for (const T of [-0.45, 0, 0.5, 2]){ drawSignature(sc, T, true); assert.equal(sc.cubeB.attrs.transform, '', 'no hop at ' + T); assert.equal(+sc.ring.style.opacity, 0); assert.ok(sc.sparks.every(d => +d.style.opacity === 0)); }
  drawSignature(sc, -0.45, true); assert.equal(+sc.logoWrap.style.opacity, 0); drawSignature(sc, 0, true); assert.equal(+sc.logoWrap.style.opacity, 1, 'the logo has faded in by the landing');
});

