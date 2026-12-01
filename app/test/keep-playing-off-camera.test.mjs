/* Stepping out of the camera's view never stops a game (owner, 2026-12-01): the round plays on and that player's face goes grey. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

test('an empty room no longer brings up the "where did everyone go" card: the game keeps playing', () => {
  const body = main.slice(main.indexOf('function checkLost('), main.indexOf('function checkStill('));
  assert.ok(body.length > 0, 'checkLost is still there');
  assert.ok(!/lostOverlay/.test(main), 'the lost card is never opened');
  assert.ok(!/lost\s*=\s*(?!null)/.test(body.replace(/lost\.remove\(\);\s*lost = null;/g, '')), 'checkLost never puts a card up');
  assert.match(body, /pose\.heal\(\)/, 'a long empty room still restarts the camera once');
});

test('the HUD keeps every player who joined, and greys the face of anyone the camera cannot see', () => {
  assert.match(main, /ids = \[\.\.\.joined\]/, 'players who joined stay in the row');
  assert.match(main, /present: \(i\) => !!\(pose\.players\[i\] && pose\.players\[i\]\.present\)/, 'the HUD is told who is in view');
});
