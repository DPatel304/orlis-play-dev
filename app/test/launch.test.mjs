/* Going into a game (ui/launch.js; decision 0095, the owner-approved mock-ups docs/launch/zoom-mock/ and docs/launch/calm-mock/, 2026-12-03): picking a tile grows THAT TILE's cover to fill the
   screen, the Orlis launch sting is a small Opus file played once per launch from the zoom's own clock (never cancelled), the full-screen cover is the loading screen (nothing on it moved by
   JavaScript once it has landed), the camera starts only after it is painted, Orlis's own transitions ignore Windows' "Animation effects" and Calmer motion turns them into crossfades,
   and the sting never plays on coming back to Home. The logo's signature is power-on only (the picture of it is tested here too: drawSignature). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resetDom, document } from './harness/browser.mjs';
resetDom();
globalThis.requestAnimationFrame = () => 0;
const { launch, TIMES, STING, CAP, Signature, ZoomClock, ZOOM, zoomGeometry, drawSignature, bakeSoft } = await import('../src/ui/launch.js');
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

test('begin (0095): the sting is started by the zoom\'s own clock a hair before the landing, exactly once; release does not cancel it; it never plays on coming back to Home', () => {
  const raf = manualFrames();
  const real = { shot: songPlayer.shot, prep: songPlayer.prepareShot }, calls = [];
  songPlayer.shot = (id) => { calls.push(id); return true; }; songPlayer.prepareShot = () => {};
  try {
    launch.begin({ url: 'data:x', name: 'Pop Party' });
    while (launch.clock.T < -(STING_STRIKE + 0.05) - 0.04) raf.frame(16);
    assert.deepEqual(calls, [], 'not yet: the clock has not reached the strike');
    raf.frame(16); raf.frame(16);
    assert.deepEqual(calls, [STING], 'once, just before the landing');
    assert.ok(launch.clock.T < 0.05, 'and the landing is at hand');
    launch.release(true);                                  /* the game was ready early and the cover goes: the sting is not taken back */
    assert.deepEqual(calls, [STING]);
    for (let k = 0; k < 400; k++) raf.frame(16);
    assert.deepEqual(calls, [STING], 'only once');
    /* a launch dropped before the strike plays nothing (there was nothing to cancel) */
    calls.length = 0;
    launch.begin({ name: 'Pop Party' }); raf.frame(16); raf.frame(16); launch.release(true); for (let k = 0; k < 400; k++) raf.frame(16);
    assert.deepEqual(calls, []);
    /* nothing has a hand on the sting but the clock: no timer to clear, and only launch.js plays it (coming back to Home never calls begin) */
    const src = read('ui/launch.js'), home = read('ui/home.js'), main = read('main.js');
    assert.ok(!/this\.timer/.test(src) && !/clearTimeout\([^)]*sting/i.test(src), 'no sting timer');
    assert.ok(!/\.shot\(/.test(home + main), 'only launch.js plays the sting');
    assert.equal([...stripComments(src).matchAll(/songPlayer\.shot\(/g)].length, 2, 'two places: the zoom clock and the power-on signature clock');
    const shrink = stripComments(src.slice(src.indexOf('  shrink({ snap'), src.indexOf('  dropBack(){')));
    assert.ok(!/shot\(|ZoomClock|STING/.test(shrink), 'the way back plays no sound');
  } finally { songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; raf.restore(); launch.release(true); }
});

test('the clock: each frame advances it by its own time, capped at CAP, so a 2 s stall pauses it and the landing is still reached once; the sting is not skipped', () => {
  assert.ok(Math.abs(CAP - 1 / 30) < 1e-9);
  const calls = []; const real = { shot: songPlayer.shot, prep: songPlayer.prepareShot }; songPlayer.shot = (id) => { calls.push(id); return true; }; songPlayer.prepareShot = () => {};
  try {
    const clk = new ZoomClock(ZOOM.secs), seen = [];
    while (clk.T < -0.04){ clk.advance(1 / 60); seen.push(clk.T); }
    const before = clk.T;
    clk.advance(2.0); seen.push(clk.T);                    /* ...and the main thread stalls for two seconds */
    assert.ok(clk.T - before <= CAP + 1e-9, 'the stall moved the clock by one capped step: ' + (clk.T - before));
    for (let k = 1; k < seen.length; k++) assert.ok(seen[k] - seen[k - 1] <= CAP + 1e-9, 'no frame jumps more than one step');
    const t0 = clk.T; clk.advance(5); assert.ok(clk.T - t0 <= CAP + 1e-9, 'a 5 s frame is still only one step');
    assert.deepEqual(calls, [STING], 'the sting was started by the clock, once, before the landing');
    assert.ok(clk.T > -0.04 && clk.T < 0.1, 'and the clock is at the landing');
  } finally { songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; }
});

test('landed() (0089 kept): the camera may start only after the cover has landed AND two more frames have gone by (so it is painted); the JS then stops and the CSS drift carries it', async () => {
  const raf = manualFrames(), back = quiet();
  try {
    launch.begin({ url: 'data:x', name: 'Pop Party' });
    let landed = false; launch.landed().then(() => { landed = true; });
    for (let k = 0; k < 20; k++) raf.frame(100);           /* long frames (the clock still steps 1/30 s at most) */
    await Promise.resolve(); assert.equal(landed, false, 'stalled frames do not get it there sooner');
    while (!launch.clock.landed) raf.frame(16);
    await Promise.resolve(); assert.equal(landed, false, 'it has just landed: not yet painted');
    raf.frame(16); await Promise.resolve(); assert.equal(landed, false, 'one frame after: not yet');
    raf.frame(16); await Promise.resolve(); assert.equal(landed, true, 'two frames after it landed');
    assert.equal(raf.pending(), 0, 'and no more JS animation frames are asked for: the cover is the freeze screen');
    assert.equal(launch.el.classList.contains('zoomveil'), true);
    launch.release(true);
    await launch.landed();                                  /* no cover: nothing to wait for */
    await launch.held();
  } finally { back(); raf.restore(); launch.release(true); }
});

test('the cover is held at least ZOOM.hold after landing, however quick the camera: held() waits for it', async () => {
  const raf = manualFrames(), back = quiet(), real = globalThis.setTimeout, delays = [];
  globalThis.setTimeout = (fn, ms, ...a) => { delays.push(ms); return real(fn, 0, ...a); };
  try {
    launch.begin({ url: 'data:x', name: 'Pop Party' });
    while (!launch.clock.painted) raf.frame(16);
    await launch.landed(); await launch.held();
    const hold = delays.find(d => d > 900 && d <= ZOOM.hold * 1000 + 1);
    assert.ok(hold, 'a wait of about the least hold was made: ' + delays.join(','));
    assert.ok(ZOOM.hold >= 1.0 && ZOOM.hold <= 1.6, 'about a second and a quarter');
  } finally { globalThis.setTimeout = real; back(); raf.restore(); launch.release(true); }
});

test('the order of a launch in main.js: the tile zoom (launch.begin from Home), then launch.landed(), then the camera (inside start()), then the least hold, then the round; the phones wait too', () => {
  const main = read('main.js'), home = read('ui/home.js');
  assert.match(home, /launch\.begin\(\{ g, from: t\.el,/, 'Home zooms from the tile that was picked');
  const toGame = main.slice(main.indexOf('function toGame(g){'), main.indexOf("/* Who's who, once a session"));
  const wakes = [...toGame.matchAll(/pose\.wake\(\)|go\('starting'/g)].map(m => m.index);
  assert.ok(wakes.length >= 2, 'the camera is woken in toGame');
  const startFn = toGame.indexOf('const start = () => {'), firstWake = Math.min(...wakes);
  assert.ok(firstWake > startFn && startFn > 0, 'only inside start()');
  assert.ok(/launch\.landed\(\)\.then\(\(\) => \{ if \(game === g && mode !== 'play'\) start\(\); \}\)/.test(toGame), 'and start() runs only after launch.landed() (the cover is painted)');
  assert.ok(!/preparePads|stopPads/.test(toGame.slice(0, toGame.indexOf('const prepare'))), 'the phones session waits too');
  assert.match(toGame, /launch\.held\(\)\.then\(\(\) => \{ if \(game === g && mode !== 'play'\) lineUpThenPlay\(\); \}\)/, 'the round only starts after the cover has been held');
  assert.ok(!/launch\.card\(/.test(main), 'no card');
});

test('the tile zoom\'s geometry: the full-size element starts exactly on the tile (its box and its corner radius) and ends as the whole screen with square corners', () => {
  const W = 1920, H = 1080, tile = { left: 100, top: 560, width: 440, height: 275, right: 540, bottom: 835 }, r = 24;
  const g = zoomGeometry(tile, W, H, r);
  /* the visible part, on screen: the element's box after its scale and shift, less the clipped inset */
  const vis = { left: g.tx + g.insX * g.s0, top: g.ty + g.insY * g.s0, right: g.tx + (W - g.insX) * g.s0, bottom: g.ty + (H - g.insY) * g.s0 };
  for (const [k, v] of Object.entries({ left: tile.left, top: tile.top, right: tile.right, bottom: tile.bottom })) assert.ok(Math.abs(vis[k] - v) < 0.01, `${k}: ${vis[k]} is the tile's ${v}`);
  assert.ok(Math.abs(g.r * g.s0 - r) < 1e-9, 'the corner radius on screen is the tile\'s');
  assert.ok(g.insX > 0 && g.insY === 0, 'a 16:10 tile on a 16:9 screen: the sides are clipped, not the top and bottom, and nothing is stretched');
  assert.ok(g.s0 > 0.2 && g.s0 < 0.3, 'scaled uniformly: ' + g.s0);
  /* a tile as wide as the screen's shape: no clip */
  const same = zoomGeometry({ left: 10, top: 10, width: 960, height: 540 }, W, H, 10);
  assert.ok(same.insX < 1e-9 && same.insY < 1e-9 && Math.abs(same.s0 - 0.5) < 1e-9);
  /* in the source: the zoom ends on the identity transform and a clip of 0 with radius 0 (square), and the zoom is a real ease-out with a small overshoot */
  const src = read('ui/launch.js');
  assert.match(src, /clipPath: 'inset\(0px 0px round 0px\)'/);
  assert.equal(ZOOM.secs, 0.75); assert.equal(ZOOM.back, 0.65);
  const [, , , y2] = /cubic-bezier\(([\d.]+),([\d.]+),([\d.]+),([\d.]+)\)/.exec(ZOOM.ease).slice(1).map(Number);
  assert.ok(y2 > 1 && y2 < 1.25, 'a small overshoot in the easing');
});

test('begin: the cover element is a full-screen picture on a veil, with no logo, no cubes, no card and no spinner; Home recedes (a class, a veil, no blur filter)', () => {
  const raf = manualFrames(), back = quiet();
  try {
    launch.begin({ url: 'data:x', name: 'Pop Party' });
    assert.ok(launch.el.classList.contains('zoomveil'), 'the zoom\'s own element');
    assert.ok(!launch.el.classList.contains('launchveil') && !launch.el.querySelector('.lscene') && !launch.el.querySelector('.llogo') && !launch.el.querySelector('.loadcard'), 'not the logo\'s veil, no logo, no card');
    assert.ok(launch.el.querySelector('.zveil') && launch.el.querySelector('.zc-in') && launch.el.querySelector('.zc-pic'), 'a veil and the picture');
    assert.ok(document.body.classList.contains('zoomed'), 'Home recedes');
    launch.release(true);
    assert.equal(launch.el, null); assert.ok(!document.body.classList.contains('zoomed'));
    const css = read('clean.css'), zoomCss = css.slice(css.indexOf('/* ---------- going into a game and back'));
    assert.ok(!/filter\s*:\s*blur/.test(zoomCss), 'no blur filter anywhere on Home or the zoom (Home\'s heat stays as in 0086)');
    assert.match(zoomCss, /body\.zoomed \.screen\.home\{ scale:\.95; \}/);
    const code = stripComments(read('ui/launch.js'));
    assert.ok(!/launchScene|lscene|loadcard|hascard/.test(code.slice(code.indexOf('export const launch'))), 'launch.js\'s launch has no logo or card code left');
  } finally { back(); raf.restore(); launch.release(true); }
});

test('with a tile (the pick\'s element) and the Web Animations API, the zoom is animated by transform, clip-path and opacity only, on the page\'s own element', () => {
  const raf = manualFrames(), back = quiet(), animated = [];
  const wasInner = [globalThis.innerWidth, globalThis.innerHeight];
  const gcs = globalThis.getComputedStyle; globalThis.getComputedStyle = () => ({ borderTopLeftRadius: '24px', fontSize: '40px', getPropertyValue: () => '10.8' });
  const FakeEl = document.createElement('div').constructor;
  const was = FakeEl.prototype.animate;
  FakeEl.prototype.animate = function (kf, opts){ animated.push({ el: this, kf, opts }); return { cancel(){}, pause(){}, set currentTime(v){} }; };
  try {
    const tile = document.createElement('div'); tile.rect = { left: 100, top: 560, width: 440, height: 275, right: 540, bottom: 835 }; Object.defineProperty(tile, 'offsetWidth', { value: 400 });
    const name = document.createElement('div'); name.className = 'hname'; name.textContent = 'Pop Party'; name.rect = { left: 120, top: 780, width: 300, height: 40, right: 420, bottom: 820 }; tile.appendChild(name);
    launch.begin({ url: 'data:x', name: 'Pop Party', from: tile });
    const inn = animated.find(a => a.el.className === 'zc-in');
    assert.ok(inn, 'the full-screen element is animated');
    const props = new Set(animated.flatMap(a => a.kf.flatMap(f => Object.keys(f))));
    for (const p of props) assert.ok(['transform', 'clipPath', 'opacity'].includes(p), 'only compositor properties: ' + p);
    assert.ok(props.has('clipPath') && props.has('transform') && props.has('opacity'));
    assert.equal(inn.opts.duration, 750); assert.equal(inn.opts.easing, ZOOM.ease);
    assert.match(inn.kf[0].transform, /^translate\(/); assert.match(inn.kf[0].clipPath, /^inset\(/);
    assert.equal(inn.kf[1].transform, 'translate(0px, 0px) scale(1)');
    const face = launch.el.querySelector('.zc-face'); assert.ok(face && face.querySelector('b').textContent === 'Pop Party', 'the tile\'s own name goes with the zoom');
    const sting = animated.find(a => a.el.className === 'zveil'); assert.ok(sting && sting.kf[1].opacity === ZOOM.veil, 'the veil of ink (opacity)');
  } finally { FakeEl.prototype.animate = was; if (was === undefined) delete FakeEl.prototype.animate; globalThis.getComputedStyle = gcs; if (gcs === undefined) delete globalThis.getComputedStyle; back(); raf.restore(); launch.release(true); globalThis.innerWidth = wasInner[0]; globalThis.innerHeight = wasInner[1]; }
});

test('the freeze screen is CSS only (0089 kept): the cover\'s one motion after landing is a very slow compositor-only drift (transform, 1.00 to 1.03); no spinner, no text; JS moves nothing on it', () => {
  const css = read('clean.css');
  assert.match(css, /\.zoomveil \.zc-pic\.hold\{ animation:zdrift 16s linear forwards;/);
  const frames = /@keyframes zdrift\{(.*)\}/.exec(css); assert.ok(frames);
  assert.ok(!/(left|top|width|height|margin|background|filter)\s*:/.test(frames[1]), 'zdrift animates only transform');
  assert.match(frames[1], /scale\(1\)/); assert.match(frames[1], /scale\(1\.03\)/);
  assert.equal(ZOOM.drift, 1.03);
  const code = stripComments(read('ui/launch.js'));
  assert.ok(!/spinner|Loading|dots/i.test(code), 'no spinner or Loading text');
  /* after the landing the clock loop is gone: nothing writes a style on the cover (only the class `hold` is added, once, to start the CSS drift) */
  const begin = code.slice(code.indexOf('begin({ g = null'), code.indexOf('  /* resolves once the cover has landed'));
  assert.ok(/pic\.classList\.add\('hold'\)/.test(begin));
  const loop = begin.slice(begin.indexOf('const step = (now)'), begin.indexOf('requestAnimationFrame(step);'));
  assert.ok(!/\.style\./.test(loop), 'the frame loop writes no style');
});

test('Orlis\'s own transitions ignore the operating system\'s reduced-motion setting (0095): the zoom, the hold, the drift and the signature play as designed; only Orlis\'s own Calmer motion changes them', () => {
  const code = stripComments(read('ui/launch.js') + read('ui/boot.js') + read('ui/motion.js'));
  assert.ok(!/prefers-reduced-motion|matchMedia/.test(code), 'launch.js, boot.js and motion.js never ask the operating system');
  const css = read('clean.css'), zoomCss = css.slice(css.indexOf('/* ---------- the signature (power-on only'), css.indexOf('@keyframes zdrift') + 200);
  assert.ok(!/prefers-reduced-motion/.test(zoomCss), 'no reduced-motion rule over the signature, the zoom or the drift');
  /* in a page whose operating system says "reduce": the zoom is still the zoom */
  const raf = manualFrames(), back = quiet(), os = asMedia(true);
  try {
    assert.equal(calmerMotion(), false);
    launch.begin({ url: 'data:x', name: 'Pop Party' });
    assert.equal(launch.calm, false); assert.equal(launch.lead, ZOOM.secs, 'the whole 0.75 s zoom');
    assert.ok(document.body.classList.contains('zoomed'), 'Home recedes');
    launch.release(true);
    const sig = new Signature({ el: {} }, {}); assert.equal(sig.reduced, false); assert.equal(sig.lead, TIMES.lead, 'the signature\'s hops play: the full lead');
  } finally { os(); back(); raf.restore(); launch.release(true); }
});

test('Calmer motion (0095, off by default, kept on this PC) turns the zoom into a 0.3 s crossfade: nothing travels, Home does not shrink, nothing drifts; the signature is the logo fading in; the sting still plays', () => {
  assert.equal(calmerMotion(), false, 'off by default');
  setCalmerMotion(true);
  const raf = manualFrames(), calls = [], real = { shot: songPlayer.shot, prep: songPlayer.prepareShot };
  songPlayer.shot = (id) => { calls.push(id); return true; }; songPlayer.prepareShot = () => {};
  try {
    assert.equal(calmerMotion(), true); assert.equal(globalThis.localStorage.getItem('orlis_calmer_motion'), '1', 'kept on this PC');
    launch.begin({ url: 'data:x', name: 'Pop Party' });
    assert.equal(launch.calm, true); assert.equal(launch.lead, ZOOM.fade); assert.equal(ZOOM.fade, 0.3);
    assert.ok(!document.body.classList.contains('zoomed'), 'Home does not shrink');
    while (!launch.clock.painted) raf.frame(16);
    assert.ok(!launch.pic.classList.contains('hold'), 'no drift');
    assert.deepEqual(calls, [STING], 'the sting still plays, once');
    assert.equal(launch.takeCover(), null, 'no picture of its own in the tests\' little DOM: nothing to take');
    launch.release(true);
    const sig = new Signature({ el: {} }, {}); assert.equal(sig.reduced, true); assert.equal(sig.lead, TIMES.leadReduced);
    /* the picture of the signature under Calmer motion: no hops, no ring */
    const sc = scene(); drawSignature(sc, 0, sig.reduced);
    assert.equal(sc.cubeB.attrs.transform, ''); assert.equal(+sc.ring.style.opacity, 0);
  } finally { songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; raf.restore(); launch.release(true); setCalmerMotion(false); }
  assert.equal(calmerMotion(), false);
  /* the setting is in Settings, beside Display, with the other switches that are kept on the PC */
  const menu = read('ui/menu.js');
  assert.match(menu, /row\('Calmer motion', seg\)/); assert.match(menu, /setCalmerMotion\(v\)/);
});

test('the way back (0095): the shrink needs no sound, finishes by itself and leaves nothing behind; with no tile on screen it fades instead; Home un-dims', async () => {
  const back = quiet();
  try {
    const snap = document.createElement('div'); snap.className = 'zc-snap';
    const done = launch.shrink({ snap, g: null, tile: null });
    assert.ok(launch.back && launch.back.classList.contains('back'), 'the shrink\'s own element');
    assert.ok(launch.back.querySelector('.zc-snap'), 'it holds the screen as it was');
    assert.ok(!document.body.classList.contains('zoomed'), 'Home is un-dimmed (the class goes at once; its own transition does the rest)');
    assert.equal(await Promise.race([done, new Promise(r => setTimeout(() => r('late'), 1500))]), true, 'it ends by itself');
    assert.equal(launch.back, null); assert.equal(document.querySelectorAll('.zoomveil').length, 0, 'nothing left on the page');
    /* the shrink is the way back for a game picked on Home: results' Home, the pause card's Home, the remote's Back on the results, "Still there?" Home */
    const main = read('main.js');
    assert.match(main, /const back = game\.back \|\| toHomeFromGame, backLabel/);
    assert.match(main, /\(game\.back \|\| toHomeFromGame\)\(\)/);
    assert.ok([...main.matchAll(/\(game\.back \|\| toHomeFromGame\)\(\)/g)].length >= 2, 'the pause card and "Still there?"');
    assert.match(main, /else if \(mode === 'results'\) toHomeFromGame\(\)/);
    const fn = main.slice(main.indexOf('function toHomeFromGame(){'), main.indexOf('/* The menus are quiet'));
    assert.ok(fn.indexOf('launch.snapshot()') < fn.indexOf('toMenu(false)') && fn.indexOf('toMenu(false)') < fn.indexOf('launch.shrink('), 'the screen is copied before Home is built, and shrunk after');
    assert.match(fn, /scene\.tileOf\(g\.id\)/, 'into the game\'s tile on the Home that was just built');
    assert.match(fn, /!g\.back/, 'a game made in Create goes back to Create');
    assert.match(read('ui/home.js'), /tileOf\(id\)/);
    /* and the way back plays no sting: only launch.begin does */
    assert.ok(!/songPlayer|\.shot\(/.test(fn));
  } finally { back(); launch.back = null; }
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

test('the soft copy (made once, before the camera starts): the art blurred 11 px in the 1920 picture at half size, so the cover can soften with two cheap draws', () => {
  assert.equal(ZOOM.soft, 11);
  const rs = read('games/round-start.js'); assert.match(rs, /blurPx: 11/, 'the same blur as the start screen\'s and the results stage\'s');
  assert.equal(bakeSoft(null), null, 'nothing to bake: nothing');
  const calls = [];
  const was = document.createElement;
  document.createElement = (tag) => { const e = was.call(document, tag); if (tag === 'canvas') e.getContext = () => new Proxy({}, { get: (_, k) => k === 'filter' ? '' : (...a) => calls.push([k, ...a]), has: () => true, set: () => true }); return e; };
  try {
    const out = bakeSoft({ width: 1920, height: 1080 });
    assert.ok(out && out.width === 960 && out.height === 540, 'half size');
    assert.ok(calls.some(c => c[0] === 'drawImage'));
  } finally { document.createElement = was; }
});
