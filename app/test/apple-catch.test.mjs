/* Apple Catch: the team's average lean steers the one basket everyone holds, a catch counts for every holder, nothing is lost,
   the round meets the pacing rules, and every stage draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { timeline, steerOf, basketFor, xFor, ROUND, FINALE, GRASS, BEATS, BIG_AT } from '../src/games/apple-catch.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* a body leaning `lean` shoulder widths (+ to the screen's right) */
function body(x, lean){
  const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })), sw = 0.1;
  lm[11] = { x: x - sw / 2 + lean * sw, y: 0.35, v: 1 }; lm[12] = { x: x + sw / 2 + lean * sw, y: 0.35, v: 1 };
  lm[23] = { x: x - sw * 0.4, y: 0.6, v: 1 }; lm[24] = { x: x + sw * 0.4, y: 0.6, v: 1 };
  return lm;
}
/* n children in a row, each leaning as `leans` says */
function players(n, leans = []){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.2;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? body(x, leans[i] || 0) : null;
    p.hands.left = { x: x - 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 };
  });
}
const run = (g, secs) => { for (let t = 0; t < secs; t += DT) g.step(DT, W, H); };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };

test('it is a Labs game, not on Home yet, read from the whole body (no hand dots)', () => {
  assert.ok(LABS.some(g => g.id === 'apple-catch'));
  assert.ok(!GAMES.some(g => g.id === 'apple-catch'));
  assert.deepEqual(game.moods, ['team']);
  assert.deepEqual(game.moves, ['lean']);
  assert.equal(game.noHands, true);
  assert.ok(!/!/.test(game.name), 'a game name has no "!" (0092)');
});

test('the steer is the team\'s average lean: all the same way is all the way, opposite ways cancel', () => {
  assert.equal(steerOf([1, 1, 1]), 1);
  assert.equal(steerOf([0.6, -0.6]), 0);
  assert.equal(steerOf([]), 0);
  assert.ok(steerOf([0.8, 0]) > 0 && steerOf([0.8, 0]) < steerOf([0.8, 0.8]), 'one child leaning moves it part of the way');
});

test('more children hold a bigger basket, always on the screen', () => {
  const one = basketFor(1), four = basketFor(4);
  assert.ok(four.w > one.w);
  for (const b of [one, four]){ assert.ok(xFor(-1, b) - b.half >= 0 && xFor(1, b) + b.half <= 1); }
});

test('leaning together moves the basket all the way over; standing straight brings it back to the middle', () => {
  players(2, [0.6, 0.6]);
  const g = game.create(2);
  run(g, 1.5);
  const b = g.basket();
  assert.ok(Math.abs(g.x - b.hi) < 0.02, `right over (${g.x.toFixed(3)} vs ${b.hi.toFixed(3)})`);
  players(2, [0, 0]);
  run(g, 1.5);
  assert.ok(Math.abs(g.x - 0.5) < 0.02, 'back in the middle');
  players(2, [0.6, -0.6]);
  run(g, 1.5);
  assert.ok(Math.abs(g.x - 0.5) < 0.03, 'leaning opposite ways: it stays near the middle');
  assert.equal(g.holders().length, 2, 'two characters hold the one basket');
});

test('an apple that falls into the basket counts for every child holding it', () => {
  players(3);
  const g = game.create(3);
  run(g, 0.2);
  const b = g.basket();
  g.items.push({ ...g._apple('apple', g.x, g.t + 0.3, { secs: 0.3 }), state: 'fall', y: b.rim - 0.05, vy: 0.3 });
  const before = g.total;
  run(g, 0.4);
  assert.equal(g.total, before + 1);
  for (const i of [0, 1, 2]) assert.equal(g.score[i], g.total);
  assert.equal(g.teamTotal(), g.total);
  assert.equal(g.winner(), null, 'one team: nobody beats anybody');
  assert.ok(g.tally().every(r => r.quiet), 'no per-child numbers on the stands');
});

test('an apple that misses lands softly and rolls away: nothing is taken away', () => {
  players(1);
  const g = game.create(1);
  run(g, 0.2);
  g.total = 4;
  g.items.push({ ...g._apple('apple', g.x > 0.5 ? 0.06 : 0.94, g.t + 0.2), state: 'fall', y: GRASS - 0.02, vy: 0.3 });
  run(g, 0.3);
  assert.equal(g.total, 4);
  assert.ok(g.rolling.length >= 1, 'it rolls away');
});

test('a beat\'s apple comes down to the side of the basket, and the team that leans to it catches it', () => {
  players(1);
  const g = game.create(1);
  /* a perfect leaner: always under the next apple (the rig's aim) */
  let caught = 0;
  for (let t = 0; t < 30; t += DT){
    const b = g.basket(), want = Math.max(-1, Math.min(1, (g.aim() - (b.lo + b.hi) / 2) / ((b.hi - b.lo) / 2)));
    pose.players[0].lm = body(0.5, 0.07 + want * 0.4);
    g.step(DT, W, H);
  }
  caught = g.caught;
  const due = BEATS.filter(t => t < 29).length;
  assert.ok(caught >= due - 1, `caught ${caught} of ${due}`);
});

test('the round passes the pacing rules (short round)', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok, r.rules.filter(x => x.status === 'fail').map(x => x.name + ': ' + x.notes.join('; ')).join(' | '));
  assert.ok(BEATS.includes(BIG_AT), 'the big golden apple comes on a beat');
});

test('every stage draws, for one to four children, and the round ends', () => {
  for (const n of [1, 2, 4]){
    players(n, [0.3, -0.1, 0.4, 0.2]);
    const g = game.create(n);
    const c = canvas();
    for (let t = 0; t < ROUND + 1; t += 0.25){ g.step(0.25, W, H); if (Math.round(t * 4) % 8 === 0) g.draw(c, W, H); }
    assert.ok(g.over);
    assert.ok(g.t > FINALE);
    g.holdStep(0.1, W, H);
    assert.ok(g.hud().goal >= 0);
  }
});
