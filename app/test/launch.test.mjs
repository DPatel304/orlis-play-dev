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
const { launch, TIMES, STING } = await import('../src/ui/launch.js');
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

test('begin: the sting starts once, a hair before the landing so the strike and the logo meet; it never plays on release or on coming back to Home', async () => {
  const { mock } = await import('node:test');
  mock.timers.enable({ apis: ['setTimeout'] });
  const real = { shot: songPlayer.shot, prep: songPlayer.prepareShot }, calls = [];
  songPlayer.shot = (id) => { calls.push(id); return true; }; songPlayer.prepareShot = () => {};
  try {
    launch.begin({ url: 'data:x', name: 'Pop Party', blurb: 'Reach up' });
    const at = (TIMES.lead - STING_STRIKE) * 1000;
    mock.timers.tick(at - 120); assert.deepEqual(calls, [], 'not yet');
    mock.timers.tick(200); assert.deepEqual(calls, [STING], 'once, just before the landing');
    mock.timers.tick(10000); assert.deepEqual(calls, [STING], 'only once');
    launch.release(true);
    /* released before the landing (an error, a quick leave): no sting */
    calls.length = 0;
    launch.begin({ name: 'Pop Party' }); mock.timers.tick(500); launch.release(true); mock.timers.tick(10000);
    assert.deepEqual(calls, [], 'a launch that was dropped plays nothing');
    /* (coming back to Home does not call begin at all: the sting belongs to begin alone) */
    const home = readFileSync(here('../src/ui/home.js'), 'utf8'), main = readFileSync(here('../src/main.js'), 'utf8');
    assert.ok(!/\.shot\(/.test(home + main), 'only launch.js plays the sting');
  } finally { songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; mock.timers.reset(); launch.release(true); }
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

test('main.js holds the game for the sequence\'s own minimum, and the veil is dark with the logo (the old paper loading screen is gone)', () => {
  const main = readFileSync(here('../src/main.js'), 'utf8');
  assert.match(main, /const MIN = launch\.el \? launch\.minMs : 0;/);
  const veil = readFileSync(here('../src/style.css'), 'utf8').match(/\.launchveil\{[^}]*\}/)[0];
  assert.match(veil, /background:var\(--ink\)/);
  /* the cross-fade into the game only runs if the veil's fade-in does not hold its end state: with fill-mode both, removing the animation made the veil vanish at once (found by tools/launch-fade-probe.mjs) */
  assert.match(veil, /animation:fadein var\(--t-base\) ease;/, 'no fill-mode on the fade-in');
  assert.match(readFileSync(here('../src/style.css'), 'utf8'), /\.launchveil\.away\{[^}]*opacity:0;[^}]*transition:opacity var\(--t-slow\) ease/);
});
