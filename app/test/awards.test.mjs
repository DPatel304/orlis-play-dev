/* Every child's award on the results stage (decision 0195): measured from the camera, one each, never made up. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { track, awardsFor, AWARDS } from '../src/ui/awards.js';

/* a standing body (33 landmarks), with its wrists and hips moved by (wy, hy) */
const body = (x = 0.5, wy = 0.6, hy = 0.6, ay = 0.9) => Array.from({ length: 33 }, (_, i) => ({ x, y: [15, 16].includes(i) ? wy : [23, 24].includes(i) ? hy : [11, 12].includes(i) ? 0.35 : [27, 28].includes(i) ? ay : 0.2 }));

test('the numbers: arm movement, the highest reach above the shoulders, the biggest jump above standing, foot movement; a lost-tracking jump counts little', () => {
  const st = new Map();
  track(st, 0, body()); track(st, 0, body(0.5, 0.1)); track(st, 0, body(0.5, 0.6, 0.5));
  const s = st.get(0);
  assert.ok(Math.abs(s.motion - 2 * 0.2 - 2 * 0.2) < 1e-9, 'each wrist step capped at 0.2: ' + s.motion);
  assert.ok(Math.abs(s.reach - 0.25) < 1e-9, 'wrists 0.25 above the shoulders');
  assert.ok(s.jump > 0.09, 'the hips went up');
  track(st, 1, null); assert.ok(!st.has(1), 'nobody seen, nothing kept');
});

test('one award each, the first to whoever did most of it, then down the list among the rest; a child never seen gets none', () => {
  const st = new Map([[0, { motion: 5, reach: 0.1, jump: 0.3, feet: 1 }], [1, { motion: 9, reach: 0.4, jump: 0.1, feet: 2 }], [2, { motion: 1, reach: 0.2, jump: 0.05, feet: 3 }]]);
  assert.deepEqual(awardsFor(st, [0, 1, 2, 3]), { 1: 'Super mover', 2: 'Highest reach', 0: 'Big jumper' });
  assert.deepEqual(awardsFor(st, [2]), { 2: 'Super mover' }, 'a child alone gets the first');
  assert.equal(AWARDS.length, 4, 'enough for four children');
});

test('the shell tracks every child in the round each frame of play and hands the awards and its unit to the stage', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /inst\.step\(dt, W, H\);\s*for \(const i of joined\)\{ const p = pose\.players\[i\]; if \(p && p\.present\) track\(moves, i, p\.clm \|\| p\.lm\); \}/);
  assert.match(main, /joined = new Set\(\); moves = new Map\(\);/);
  assert.match(main, /plan\.awards = awardsFor\(moves, seats\); if \(!plan\.format\) plan\.unitOf = /);
});
