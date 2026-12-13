import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { TUNING, AREAS, tune, tuned, setTune, resetTune, resetAllTunes, changedTunes, tuningText, onTune, forceTuning, tuningOf, _reloadTunes } from '../src/tracking/tuning.js';
import { MIN_CUTOFF, BETA, oneEuro } from '../src/tracking/pose.js';
import { FEEL } from '../src/ui/handfeel.js';
import { applyHandTuning } from '../src/ui/tuning-apply.js';
import { pose } from '../src/tracking/pose.js';
import { BRUSH, THICK } from '../src/games/sky-painter/game.js';
import { STILL } from '../src/games/sleepy-bear/game.js';
import { SWEEP_SPEED, REACH } from '../src/games/leaf-pile/game.js';
import { GRAB_SECS } from '../src/games/stack-it-high/game.js';
import { BEAT, REPS } from '../src/games/save-the-harvest/animal-gym.js';
import keepItUp, { GRAV, BALL_R, BALL_EVERY } from '../src/games/keep-it-up/game.js';
import { TURN, SPEED, ALT_RATE } from '../src/games/ptero-flight/painted.js';
import { SPIN, TIME_LIMIT, HOP_FALLBACK } from '../src/games/save-the-harvest/game.js';
import { CHUNK, SAFE, makePlay } from '../src/games/play/engine.js';
import { hudZones } from '../src/games/hud.js';
import { build, clean } from '../src/create/recipe.js';

/* The owner's tuning sliders (Settings > Tuning): the store, reset, the text "Copy my tuning" makes, and that every slider starts at the number the code has. */
beforeEach(() => { forceTuning(null); resetAllTunes(); localStorage.clear(); _reloadTunes(); });

test('every slider starts at the number written in the code today', () => {
  const code = {
    'hands.smoothMin': MIN_CUTOFF, 'hands.smoothBeta': BETA, 'hands.calm': 1, 'hands.trail': FEEL.trailLife, 'hands.pull': FEEL.pullAdd,
    'sky-painter.brush': BRUSH, 'sky-painter.thick': THICK, 'sleepy-bear.still': STILL, 'sleepy-bear.freeze': 1,
    'leaf-pile.speed': SWEEP_SPEED, 'leaf-pile.reach': REACH, 'stack-it-high.grab': GRAB_SECS, 'stack-it-high.every': 1,
    'animal-gym.beat': BEAT, 'animal-gym.reps': REPS, 'keep-it-up.grav': GRAV, 'keep-it-up.ball': BALL_R, 'keep-it-up.every': BALL_EVERY,
    'ptero-flight.speed': SPEED, 'ptero-flight.turn': TURN, 'ptero-flight.climb': ALT_RATE,
    'save-the-harvest.spin': SPIN, 'save-the-harvest.time': TIME_LIMIT, 'save-the-harvest.hop': HOP_FALLBACK,
    'dodge.chunk': CHUNK, 'dodge.safe': SAFE, 'dodge.every': 1, 'pop-party.rise': 1, 'pop-party.count': 1, 'pop-party.size': 1
  };
  for (const [k, v] of Object.entries(code)){ assert.equal(tuningOf(k).def, v, k); assert.equal(tune(k), v, k); }
  for (const t of TUNING){ assert.ok(t.key in code || ['leaf-pile.leaves', 'stack-it-high.heavy'].includes(t.key), 'is checked: ' + t.key); assert.ok(t.min <= t.def && t.def <= t.max, 'default in range: ' + t.key); }
  assert.equal(tuningOf('leaf-pile.leaves').def, 46); assert.equal(tuningOf('stack-it-high.heavy').def, 1.6);
});

test('the sliders are grouped by area: the hands first, then each play game', () => {
  assert.equal(AREAS[0], 'Hands');
  for (const g of ['Pop Party', 'Sky Painter', 'Sleepy Bear', 'Leaf Pile', 'Stack It High', 'Animal Gym', 'Keep It Up', 'Pterry Flight', 'Save the Harvest']) assert.ok(AREAS.includes(g), g);
  for (const a of AREAS){ const n = TUNING.filter(t => t.area === a).length; assert.ok(n >= 1 && n <= 5, `${a}: ${n} sliders`); }
  const keys = TUNING.map(t => t.key); assert.equal(new Set(keys).size, keys.length);
});

test('a slider is kept on this PC, clamped to its range, and stored only when it is not the default', () => {
  setTune('hands.trail', 0.5);
  assert.equal(tune('hands.trail'), 0.5);
  assert.deepEqual(JSON.parse(localStorage.getItem('orlis_tuning')), { 'hands.trail': 0.5 });
  setTune('hands.trail', 99); assert.equal(tune('hands.trail'), 1, 'over the top of its range');
  setTune('hands.trail', -3); assert.equal(tune('hands.trail'), 0.05, 'under the bottom');
  setTune('hands.trail', 'x'); assert.equal(tune('hands.trail'), 0.05, 'not a number: no change');
  setTune('hands.trail', 0.24); assert.equal(tune('hands.trail'), 0.24);
  assert.equal(localStorage.getItem('orlis_tuning'), null, 'back at the default: nothing stored');
  _reloadTunes(); setTune('keep-it-up.grav', 0.8); _reloadTunes();
  assert.equal(tune('keep-it-up.grav'), 0.8, 'read again from storage');
  assert.throws(() => tune('nope.nothing'));
});

test('damaged or unknown storage gives the defaults', () => {
  localStorage.setItem('orlis_tuning', '{not json'); _reloadTunes();
  assert.equal(tune('pop-party.rise'), 1);
  localStorage.setItem('orlis_tuning', JSON.stringify({ 'nope.x': 3, 'pop-party.rise': 'fast', 'pop-party.size': 99 })); _reloadTunes();
  assert.equal(tune('pop-party.rise'), 1); assert.equal(tune('pop-party.size'), 1.8, 'an out-of-range stored value is brought into range');
});

test('reset puts one slider, or all of them, back to the usual value', () => {
  setTune('hands.pull', 0.3); setTune('dodge.chunk', 0.2); setTune('dodge.safe', 4);
  assert.equal(changedTunes().length, 3);
  resetTune('dodge.chunk'); assert.equal(tune('dodge.chunk'), 0.1); assert.equal(changedTunes().length, 2);
  resetAllTunes(); assert.equal(changedTunes().length, 0); assert.equal(tune('hands.pull'), 0.14); assert.equal(tune('dodge.safe'), 2);
  assert.equal(localStorage.getItem('orlis_tuning'), null);
});

test('a slider that moves tells the code that listens, and forceTuning wins over storage (for the replay tool)', () => {
  let n = 0; const off = onTune(() => { n++; });
  setTune('hands.calm', 2); assert.equal(n, 1);
  resetTune('hands.calm'); assert.equal(n, 2);
  resetTune('hands.calm'); assert.equal(n, 2, 'nothing changed, nothing said');
  forceTuning({ 'hands.calm': 3 }); assert.equal(tune('hands.calm'), 3);
  forceTuning(null); assert.equal(tune('hands.calm'), 1);
  assert.equal(n, 4, 'forcing a value tells the listeners too');
  off(); setTune('hands.calm', 2); assert.equal(n, 4, 'a listener that left is not told');
});

test('the tracker\'s smoothing follows its sliders at once, and at the defaults is the filter it always was', () => {
  const run = () => { const f = {}; let y = 0; for (let i = 0; i < 20; i++) y = oneEuro(f, i % 2 ? 0.51 : 0.5, 1 / 30); return y; };
  const base = run();
  setTune('hands.smoothMin', 3); const loose = run();
  assert.notEqual(loose, base, 'a higher cutoff follows the noise more');
  resetAllTunes(); assert.equal(run(), base, 'reset: exactly the same numbers');
  const f = {}; let a = 0, b = 0; for (let i = 0; i < 20; i++){ a = oneEuro(f, i * 0.01, 1 / 30); } const g = {}; for (let i = 0; i < 20; i++){ b = oneEuro(g, i * 0.01, 1 / 30, MIN_CUTOFF, BETA); }
  assert.equal(a, b, 'the explicit constants and the sliders at their defaults agree to the last digit');
});

test('the hand-feel sliders move the orb\'s trail and pull, and come back', () => {
  setTune('hands.trail', 0.6); setTune('hands.pull', 0.3);
  assert.equal(FEEL.trailLife, 0.6); assert.equal(FEEL.pullAdd, 0.3);
  resetAllTunes();
  assert.equal(FEEL.trailLife, 0.24); assert.equal(FEEL.pullAdd, 0.14);
  applyHandTuning(); assert.equal(FEEL.trailLife, 0.24);
});

test('a game reads its sliders once, when a round is made', () => {
  pose.mouse.active = false;
  const falls = (grav) => { if (grav !== undefined) setTune('keep-it-up.grav', grav); const g = keepItUp.create(1); const b = g.balls[0]; Object.assign(b, { x: 0.5, y: 0.2, vx: 0, vy: 0 }); for (let i = 0; i < 10; i++) g.step(1 / 30, 1920, 1080); return b.vy; };
  const usual = falls();
  const heavy = falls(1);
  assert.ok(heavy > usual, `more gravity, faster fall: ${heavy} > ${usual}`);
  const g = keepItUp.create(1); setTune('keep-it-up.grav', 0.2);
  const b = g.balls[0]; Object.assign(b, { x: 0.5, y: 0.2, vx: 0, vy: 0 }); for (let i = 0; i < 10; i++) g.step(1 / 30, 1920, 1080);
  assert.equal(b.vy, heavy, 'a round that was already made keeps the numbers it started with (the next round uses the new ones)');
  resetAllTunes(); assert.equal(falls(), usual, 'after a reset, the same fall as before any slider');
  assert.deepEqual(tuned('keep-it-up'), { grav: 0.5, ball: 0.065, every: 10 });
});

test('"Copy my tuning": nothing changed says so', () => {
  assert.equal(tuningText({ build: 'test' }), 'Orlis tuning (the values I changed)\nbuild: test\nnothing changed: every slider is at its default');
});

test('"Copy my tuning": the changed values only, by area, with the old value and the key', () => {
  setTune('hands.smoothMin', 1.2); setTune('keep-it-up.grav', 0.8); setTune('dodge.chunk', 0.2); setTune('keep-it-up.every', 10);
  assert.equal(tuningText({ build: 'abc123' }), [
    'Orlis tuning (the values I changed)',
    'build: abc123',
    '',
    'Hands',
    '- Orb smoothing at rest: 1.2 Hz (default 0.7, range 0.2 to 3) [hands.smoothMin]',
    '',
    'Keep It Up',
    '- Ball gravity: 0.8 heights/s2 (default 0.5, range 0.2 to 1) [keep-it-up.grav]',
    '',
    'Dodge games (made in Create)',
    '- Size of a hit: 0.2 of a bar (default 0.1, range 0.02 to 0.34) [dodge.chunk]'
  ].join('\n'));
});

test('a made Dodge game: the size of a hit and the safe time come in through env.tuning, and without it are CHUNK and SAFE', () => {
  const DT = 1 / 30, W = 1920, H = 1080;
  const round = (tuning) => {
    const hand = (x) => ({ x, y: 0.6, vx: 0, vy: 0, speed: 0 });
    const pose = { players: Array.from({ length: 4 }, (_, i) => ({ present: i < 1, hands: { left: hand(0.45), right: hand(0.5) } })), mouse: { active: false } };
    const env = { pose, sfx: new Proxy({}, { get: () => () => {} }), assets: { scene() {}, draw() {}, text() {}, color: () => '#fff' }, ui: { say() {}, goal() {}, zones: hudZones }, colors: ['#3da9ff', '#ff8a3d', '#3fcf7f', '#c46bff'], max: 4, random: () => 0.5 };
    if (tuning) env.tuning = tuning;
    const r = makePlay(build(clean({ things: [{ id: 'bee', job: 'dodge' }] })), env).create(1); r.things.length = 0; return r;
  };
  const hit = (r) => { const th = r._make(r.defs[0], { x: 0.5, y: 0.6 }); th.x = 0.5; th.y = 0.6; th.ang = 0; r.step(DT, W, H); };
  const usual = round(); hit(usual);
  assert.ok(Math.abs(usual.hp[0] - (1 - CHUNK)) < 1e-9); assert.equal(usual.safe[0], SAFE);
  const big = round(() => tuned('dodge')); setTune('dodge.chunk', 0.3); setTune('dodge.safe', 0);
  const harder = round(() => tuned('dodge')); hit(harder);
  assert.ok(Math.abs(harder.hp[0] - 0.7) < 1e-9, 'a hit takes 0.3 of the bar: ' + harder.hp[0]); assert.equal(harder.safe[0], 0);
  assert.ok(Math.abs(big.hp[0] - 1) < 1e-9, 'untouched');
});
