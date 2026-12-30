/* A player the camera loses mid-round (0279): nothing changes for 3 seconds, then grey and resting, then their own look the moment they are seen. Outside a round nobody is away. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import { shown, unseen, seatColour, GRACE } from '../src/tracking/away.js';
import { PLAYER_COLORS } from '../src/tracking/pose-shared.js';
import { color } from '../src/games/assets/palette.js';
import { crew } from '../src/toolbox/crew.js';

let now = 1000; pose.clock = () => now;
const p = pose.players[0], at = (s) => { now = 1000 + (s - p.lostFor) * 1000; };
const lose = () => Object.assign(p, { present: false, lostFor: 0.6, goneAt: 1000 });

test('in a round: still on screen in colour for 3 seconds, then grey, then back at once', () => {
  pose.admit = new Set([0]); p.present = true; const own = crew.lookOf(0);
  assert.ok(shown(0) && !unseen(0));
  lose(); at(GRACE - 0.1);
  assert.ok(shown(0) && !unseen(0)); assert.deepEqual(crew.lookOf(0), own); assert.equal(seatColour(0), PLAYER_COLORS[0]);
  at(GRACE + 0.1);
  assert.ok(shown(0) && unseen(0)); assert.equal(seatColour(0), color('fav.grey'));
  const grey = crew.lookOf(0); assert.equal(grey.colour, 'grey'); assert.equal(grey.away, own.colour); assert.equal(grey.face.eyes, 'sleepy');
  assert.deepEqual(crew.ownLook(0), own);
  Object.assign(p, { present: true, goneAt: null }); assert.deepEqual(crew.lookOf(0), own);
});

test('not in the round, or no round: simply not there', () => {
  lose(); at(9);
  pose.admit = new Set([1]); assert.ok(!shown(0) && !unseen(0));
  pose.admit = null; assert.ok(!shown(0) && !unseen(0));
});

test('a camera that was started over forgets when it lost them: grey until they are found', () => {
  pose.admit = new Set([0]); Object.assign(p, { present: false, lostFor: 99, goneAt: null });
  assert.ok(shown(0) && unseen(0)); pose.admit = null;
});
