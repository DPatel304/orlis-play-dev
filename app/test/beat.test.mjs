/* The beat clock (audio/beat.js): pure functions of the game's time and the song's grid (bpm, first beat). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { beatAt, pulse, pulseOf, accentPulse, beatsCrossed, nextBeatAt, secsPerBeat, ATTACK, SOFT, BEATS_PER_BAR } from '../src/audio/beat.js';
import { songFor } from '../src/audio/songs.js';

const G = { bpm: 120, firstBeat: 0.25 };      /* a beat every half second, the first at a quarter second */
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);

test('beats: whole beats since the first, the phase within one, and the bar', () => {
  near(secsPerBeat(G), 0.5);
  const a = beatAt(0.25, G);
  assert.deepEqual([a.beat, a.bar, a.beatInBar, a.downbeat], [0, 0, 0, true]);
  near(a.phase, 0);
  const b = beatAt(0.25 + 0.5 * 3 + 0.2, G);
  assert.deepEqual([b.beat, b.bar, b.beatInBar, b.downbeat], [3, 0, 3, false]);
  near(b.phase, 0.4); near(b.n, 3.4);
  const c = beatAt(0.25 + 0.5 * 4, G);
  assert.deepEqual([c.beat, c.bar, c.beatInBar, c.downbeat], [4, 1, 0, true]);
  /* every fourth beat is a downbeat, over a whole song's worth */
  let downs = 0;
  for (let k = 0; k < 180; k++){ const x = beatAt(0.25 + k * 0.5 + 0.01, G); assert.equal(x.beat, k); assert.equal(x.downbeat, k % BEATS_PER_BAR === 0); downs += x.downbeat; }
  assert.equal(downs, 45);
});

test('the first beat is honoured: before it the beats count down from -1, and the grid moves with firstBeat', () => {
  const x = beatAt(0.1, G);
  assert.equal(x.beat, -1); near(x.phase, 0.7); assert.equal(x.bar, -1); assert.equal(x.beatInBar, 3);
  for (const fb of [0, 0.032, 0.25, 0.4]){
    const g = { bpm: 120, firstBeat: fb };
    assert.equal(beatAt(fb + 1e-6, g).beat, 0);
    assert.equal(beatAt(fb + 2 + 1e-6, g).beat, 4);
    assert.ok(beatAt(fb + 1e-6, g).phase < 1e-4);
  }
  /* a different tempo changes the spacing */
  const slow = { bpm: 90, firstBeat: 0 };
  near(secsPerBeat(slow), 2 / 3);
  assert.equal(beatAt(2 + 1e-6, slow).beat, 3);
});

test('pulse: 0 before a beat, a quick rise to 1 ON the beat, an ease-out back to 0 by the next, never outside 0..1', () => {
  near(pulseOf(0), 0);
  near(pulseOf(ATTACK), 1);
  near(pulseOf(1 - 1e-9), 0, 1e-6);
  /* quick: most of the rise is within the attack */
  assert.ok(pulseOf(ATTACK / 2) > 0.7);
  /* and it only goes down after the peak, smoothly */
  let prev = 1;
  for (let i = 0; i <= 200; i++){ const v = pulseOf(ATTACK + (1 - ATTACK) * i / 200); assert.ok(v <= prev + 1e-12 && v >= 0 && v <= 1, `fall ${i}: ${v}`); prev = v; }
  /* the ease-out is gentle at its end: no jump from one beat's end to the next one's start */
  assert.ok(pulseOf(0.97) < 0.02 && pulseOf(0.03) > 0.3);
  /* by the clock */
  near(pulse(0.25, G), 0); near(pulse(0.25 + 0.5 * ATTACK, G), 1);
  near(pulse(0.25 + 0.5 - 1e-9, G), 0, 1e-6);
  /* no value ever leaves 0..1, over a long walk in small steps, and no step is a jump */
  let last = pulse(0, G);
  for (let t = 0; t < 30; t += 1 / 240){ const v = pulse(t, G); assert.ok(v >= 0 && v <= 1); assert.ok(Math.abs(v - last) < 0.35, `jump at ${t}`); last = v; }
});

test('accentPulse: a bar\'s first beat in full, the others softer', () => {
  const peak = (k) => accentPulse(0.25 + k * 0.5 + 0.5 * ATTACK, G);
  near(peak(0), 1); near(peak(4), peak(0));
  near(peak(1), peak(0) * SOFT); near(peak(2), peak(1)); near(peak(3), peak(1));
  assert.ok(SOFT > 0 && SOFT < 1);
});

test('beatsCrossed and nextBeatAt: what a frame step needs', () => {
  assert.equal(beatsCrossed(0, 0.2, G), 0);
  assert.equal(beatsCrossed(0.2, 0.3, G), 1);       /* the beat at 0.25 */
  assert.equal(beatsCrossed(0.25, 0.7, G), 0);      /* (a beat exactly at t0 was crossed by the step before) */
  assert.equal(beatsCrossed(0.2, 1.8, G), 4);       /* 0.25 0.75 1.25 1.75 */
  assert.equal(beatsCrossed(1, 0.5, G), 0, 'time going back crosses nothing');
  near(nextBeatAt(0, G), 0.25); near(nextBeatAt(0.25, G), 0.75); near(nextBeatAt(0.6, G), 0.75);
  /* a whole second at 60 frames a second crosses exactly two beats */
  let n = 0; for (let i = 0; i < 60; i++) n += beatsCrossed(10 + i / 60, 10 + (i + 1) / 60, G);
  assert.equal(n, 2);
});

test('Pop Party\'s song carries a grid that is close to the 120 bpm that was asked for, with its sections on bars', () => {
  const s = songFor('pop-party');
  assert.ok(Math.abs(s.bpm - 120) / 120 < 0.01, `bpm ${s.bpm}`);
  assert.ok(s.firstBeat > -0.25 && s.firstBeat < 0.25);
  /* the planned sections start on bars (whole bars from the start), so each section's start is within a frame or two of a beat */
  for (const sec of s.sections){ const x = beatAt(sec.t0, s); assert.ok(Math.min(x.phase, 1 - x.phase) * secsPerBeat(s) < 0.06, `${sec.name} starts ${x.phase} of a beat in`); }
});
