/* The launch sequence (ui/launch.js; the owner-approved mock-up, docs/home/mock/, 2026-12-02): the Orlis launch sting is a small Opus file played once per launch through the app's own
   cue path (volume and mute), the logo lands on the sting's strike, the game is held until the landing and the card are done, reduced motion has no hops, and the sting never plays on
   coming back to Home. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resetDom } from './harness/browser.mjs';
resetDom();
globalThis.requestAnimationFrame = () => 0;
const { launch, TIMES, STING, CAP, Signature } = await import('../src/ui/launch.js');
const { songPlayer, createSongPlayer } = await import('../src/audio/songs.js');
const { CUES, STING_STRIKE, cueFor } = await import('../src/audio/cues.js');
const here = (p) => fileURLToPath(new URL(p, import.meta.url));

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

test('begin (decision 0089): the sting is started by the sequence clock a hair before the landing, exactly once, and release does not cancel it; it never plays on coming back to Home', () => {
  const raf = manualFrames();
  const real = { shot: songPlayer.shot, prep: songPlayer.prepareShot }, calls = [];
  songPlayer.shot = (id) => { calls.push(id); return true; }; songPlayer.prepareShot = () => {};
  try {
    launch.begin({ url: 'data:x', name: 'Pop Party', blurb: 'Reach up' });
    while (launch.sig.T < -(STING_STRIKE + 0.05) - 0.04) raf.frame(16);
    assert.deepEqual(calls, [], 'not yet: the clock has not reached the strike');
    raf.frame(16); raf.frame(16);
    assert.deepEqual(calls, [STING], 'once, just before the landing');
    assert.ok(launch.sig.T < 0.05, 'and the landing is at hand');
    launch.release(true);                                  /* the game was ready early and the cover goes: the sting is not taken back */
    assert.deepEqual(calls, [STING]);
    for (let k = 0; k < 400; k++) raf.frame(16);
    assert.deepEqual(calls, [STING], 'only once');
    /* a launch dropped before the strike plays nothing (there was nothing to cancel) */
    calls.length = 0;
    launch.begin({ name: 'Pop Party' }); raf.frame(16); raf.frame(16); launch.release(true); for (let k = 0; k < 400; k++) raf.frame(16);
    assert.deepEqual(calls, []);
    /* the release code has no hand on the sting: no timer to clear (0089), and only launch.js plays it (coming back to Home never calls begin) */
    const src = readFileSync(here('../src/ui/launch.js'), 'utf8'), home = readFileSync(here('../src/ui/home.js'), 'utf8'), main = readFileSync(here('../src/main.js'), 'utf8');
    assert.ok(!/this\.timer/.test(src) && !/setTimeout\(\(\) => \{ this\.timer/.test(src), 'no sting timer');
    assert.ok(!/\.shot\(/.test(home + main), 'only launch.js plays the sting');
  } finally { songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; raf.restore(); launch.release(true); }
});

test('the clock: each frame advances it by its own time, capped at CAP, so a 2 s stall pauses the animation and the landing frame is still drawn', () => {
  assert.ok(Math.abs(CAP - 1 / 30) < 1e-9);
  const sc = scene(), seen = [];
  const real = { shot: songPlayer.shot, prep: songPlayer.prepareShot }; songPlayer.shot = () => true; songPlayer.prepareShot = () => {};
  try {
    const sig = new Signature(sc, { reduced: false });
    const draw = sig.draw.bind(sig); sig.draw = () => { seen.push(sig.T); draw(); };
    while (sig.T < -0.04) sig.advance(1 / 60);              /* up to just before the landing... */
    const before = sig.T;
    sig.advance(2.0);                                      /* ...and the main thread stalls for two seconds */
    assert.ok(sig.T - before <= CAP + 1e-9, 'the stall moved the clock by one capped step: ' + (sig.T - before));
    assert.ok(seen.some(T => T >= -0.04 && T <= 0.05), 'a frame at the landing was drawn (' + seen.slice(-3).map(x => x.toFixed(3)) + ')');
    for (let k = 1; k < seen.length; k++) assert.ok(seen[k] - seen[k - 1] <= CAP + 1e-9, 'no frame jumps more than one step');
    const t0 = sig.T; sig.advance(5); assert.ok(sig.T - t0 <= CAP + 1e-9, 'a 5 s frame is still only one step');
    assert.match(sc.cubeB.attrs.transform, /^translate\(0 0\) rotate\(0 /, 'and the landing has happened');
  } finally { songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; }
});

test('landed(): the camera may start only after the landing and the card are in AND two more frames have gone by; the JS then stops and the cover is the still card (class still)', async () => {
  const raf = manualFrames();
  const real = { shot: songPlayer.shot, prep: songPlayer.prepareShot }; songPlayer.shot = () => true; songPlayer.prepareShot = () => {};
  try {
    launch.begin({ url: 'data:x', name: 'Pop Party', blurb: 'x' });
    let landed = false; launch.landed().then(() => { landed = true; });
    for (let k = 0; k < 20; k++) raf.frame(100);           /* long frames (the clock still steps 1/30 s at most) */
    await Promise.resolve(); assert.equal(landed, false, 'stalled frames do not get it there sooner');
    while (launch.sig.T < TIMES.holdAfter) raf.frame(16);
    await Promise.resolve(); assert.equal(landed, false, 'the card has just been drawn: not yet painted');
    raf.frame(16); await Promise.resolve(); assert.equal(landed, false, 'one frame after: not yet');
    raf.frame(16); await Promise.resolve(); assert.equal(landed, true, 'two frames after the card was drawn');
    assert.ok(launch.el.classList.contains('still'), 'the cover is now the still card');
    assert.equal(raf.pending(), 0, 'and no more JS animation frames are asked for');
    launch.release(true);
    await launch.landed();                                  /* no cover: nothing to wait for */
    /* main.js: nothing starts the camera before that moment */
    const main = readFileSync(here('../src/main.js'), 'utf8');
    const toGame = main.slice(main.indexOf('function toGame(g){'), main.indexOf("/* Who's who, once a session"));
    const wakes = [...toGame.matchAll(/pose\.wake\(\)|go\('starting'/g)].map(m => m.index), after = toGame.indexOf('launch.landed()');
    assert.ok(after > 0 && wakes.length >= 2, 'the camera is woken in toGame');
    const startFn = toGame.indexOf('const start = () => {'), firstWake = Math.min(...wakes);
    assert.ok(firstWake > startFn && startFn > 0, 'only inside start()');
    assert.ok(/launch\.landed\(\)\.then\(\(\) => \{ if \(game === g && mode !== 'play'\) start\(\); \}\)/.test(toGame), 'and start() runs only after launch.landed()');
    assert.ok(!/preparePads|stopPads/.test(toGame.slice(0, toGame.indexOf('const prepare'))), 'the phones session waits too');
  } finally { songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; raf.restore(); launch.release(true); }
});

test('the freeze screen is CSS only: a glow breathing, the logo\'s slow breath and a shimmer across the cover - compositor properties (transform, opacity), no spinner or text, nothing under reduced motion', () => {
  const css = readFileSync(here('../src/clean.css'), 'utf8');
  for (const sel of ['.launchveil.still .lglow', '.launchveil.still .llogo', '.launchveil.still .lcv::after']) assert.ok(css.includes(sel), sel);
  const frames = [...css.matchAll(/@keyframes (lbreathe|llogo|lshimmer)\{(.*)\}/g)];
  assert.equal(frames.length, 3);
  for (const f of frames) assert.ok(!/(left|top|width|height|margin|background|filter)\s*:/.test(f[2]), f[1] + ' animates only transform and opacity');
  assert.match(css, /prefers-reduced-motion: reduce\)\{[^\n]*\.launchveil\.still \.lglow[^\n]*animation:none/);
  assert.ok(!/spinner|Loading|dots/i.test(readFileSync(here('../src/ui/launch.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')), 'no spinner or Loading text');
});

/* a stand-in scene for the picture: elements that remember what was set on them */
const el = () => ({ style: {}, attrs: {}, setAttribute(k, v){ this.attrs[k] = v; }, dataset: {}, offsetWidth: 400 });
const scene = () => ({ el: { }, glow: el(), ring: el(), logoWrap: el(), lg: el(), cubeB: el(), cubeV: el(), word: el(), sparks: Array.from({ length: 10 }, el), card: el() });
test('the picture: two cubes hop in and are at rest (the logo) exactly on the strike; the ring and sparks go off on it; the card follows', () => {
  const sc = scene(); launch.scene = sc; launch.reduced = false;
  launch.frame(-TIMES.lead);
  assert.equal(+sc.cubeB.style.opacity, 0, 'before the cubes show: nothing');
  launch.frame(-1.2);
  assert.ok(+sc.cubeB.style.opacity > 0.9 && +sc.cubeV.style.opacity > 0.9, 'the cubes are in, far apart');
  assert.match(sc.cubeB.attrs.transform, /translate\(-?[\d.]+ -?[\d.]+\)/);
  const far = parseFloat(sc.cubeB.attrs.transform.match(/translate\((-?[\d.]+)/)[1]);
  launch.frame(-0.3);
  const nearer = parseFloat(sc.cubeB.attrs.transform.match(/translate\((-?[\d.]+)/)[1]);
  assert.ok(Math.abs(nearer) < Math.abs(far), 'each hop brings them nearer');
  launch.frame(0.5);
  assert.match(sc.cubeB.attrs.transform, /^translate\(0 0\) rotate\(0 /, 'the logo: no offset, no tilt left');
  assert.match(sc.cubeV.attrs.transform, /^translate\(0 0\) rotate\(0 /);
  assert.ok(Math.abs(+sc.ring.style.opacity - 0.85 * (1 - 0.5 / 0.9)) < 1e-9, 'the ring is fading out');
  launch.frame(-0.05); assert.equal(+sc.ring.style.opacity, 0, 'no ring before the strike');
  launch.frame(0.1); assert.ok(+sc.ring.style.opacity > 0.5, 'the ring goes off on the strike');
  assert.ok(sc.sparks.every(d => +d.style.opacity > 0.5), 'and the sparks');
  launch.frame(0.2); assert.equal(+sc.card.style.opacity, 0, 'the card is not in yet');
  launch.frame(TIMES.holdAfter); assert.equal(+sc.card.style.opacity, 1, 'the card is fully in by the time the game may open (the minimum hold)');
});

test('reduced motion: no hops, ring, sparks or breathing - the logo fades in with the card after; the sting still plays; the hold is shorter', async () => {
  const was = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: true });
  try {
    launch.begin({ name: 'Pop Party', blurb: 'x' });
    assert.equal(launch.reduced, true);
    assert.ok(launch.minMs < 2000 && launch.minMs >= 1500, 'a shorter hold: ' + launch.minMs);
    launch.release(true);
    const sc = scene(); launch.scene = sc; launch.reduced = true;
    for (const T of [-0.45, 0, 0.5, 2]){ launch.frame(T); assert.equal(sc.cubeB.attrs.transform, '', 'no hop at ' + T); assert.equal(+sc.ring.style.opacity, 0); assert.ok(sc.sparks.every(d => +d.style.opacity === 0)); }
    launch.frame(-0.45); assert.equal(+sc.logoWrap.style.opacity, 0); launch.frame(0); assert.equal(+sc.logoWrap.style.opacity, 1, 'the logo has faded in by the landing');
  } finally { globalThis.matchMedia = was; launch.scene = null; }
});

/* (0089 changed this test: main.js no longer holds the game for a wall-clock minimum; it waits for launch.landed(), the sequence's own clock + the card painted) */
test('main.js waits for the sequence (launch.landed()), and the veil is paper with the logo (owner, 2026-12-03, 0094: the signature on white again; it was dark under 0089)', () => {
  const main = readFileSync(here('../src/main.js'), 'utf8');
  assert.match(main, /launch\.landed\(\)\.then/);
  const veil = readFileSync(here('../src/style.css'), 'utf8').match(/\.launchveil\{[^}]*\}/)[0];
  assert.match(veil, /background:var\(--paper\)/);     /* (rewritten for 0094: the owner asked for the white ground back; this checked the dark one) */
  /* the cross-fade into the game only runs if the veil's fade-in does not hold its end state: with fill-mode both, removing the animation made the veil vanish at once (found by tools/launch-fade-probe.mjs) */
  assert.match(veil, /animation:fadein var\(--t-base\) ease;/, 'no fill-mode on the fade-in');
  assert.match(readFileSync(here('../src/style.css'), 'utf8'), /\.launchveil\.away\{[^}]*opacity:0;[^}]*transition:opacity var\(--t-slow\) ease/);
});
