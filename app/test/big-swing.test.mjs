/* Big Swing: a Labs versus game with no clock (record 0129). One child bats at a time: three balls a turn, three turns each, round the children; the score is
   each child's longest hit in feet, and the longest wins. the bear winds up before every ball; a hit flies off (the camera follows) and a fielder fetches it.
   A ball not hit is a swing used, never anything worse; the game always ends; every phase draws for one to four players. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { SWINGS, TURNS, SWINGS_MANY, swingsFor, turnsFor, BRISK, WINDUP, PITCH, distanceOf, powerOf, qualityOf, POWER, feetOf, BIG_ONE, HAND, LEVELS, TRICK } from '../src/games/big-swing/game.js';
import { FENCE, HOME_CAM, MOUND_Z, view, project, inPond } from '../src/games/big-swing/ballfield.js';
import { pawAt } from '../src/games/big-swing/animal-team.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* a body with shoulders `sw` wide and the hands' middle `off` shoulder widths to the side */
function lmFor(cx, sw, off){
  const lm = Array.from({ length: 33 }, () => ({ x: cx, y: 0.5, v: 1 }));
  lm[11] = { x: cx - sw / 2, y: 0.4, v: 1 }; lm[12] = { x: cx + sw / 2, y: 0.4, v: 1 };
  lm[23] = { x: cx - sw / 3, y: 0.7, v: 1 }; lm[24] = { x: cx + sw / 3, y: 0.7, v: 1 };
  lm[15] = { x: cx + off * sw - 0.02, y: 0.55, v: 1 }; lm[16] = { x: cx + off * sw + 0.02, y: 0.55, v: 1 };
  return lm;
}
const SW = 0.12;
/* (the same dice every time) */
const create = (n) => game.create(n, { seed: 23 });
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.22;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? lmFor(x, SW, 0.8) : null;
    p.hands.left = { x, y: 0.55, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x, y: 0.55, vx: 0, vy: 0, speed: 0 };
  });
}
/* run the round to `until`, everyone holding the bat ready (hands to the right), and swinging across when `swing(i, t)` says so */
function run(g, until, swing = () => false, cap = 2000){
  while (g.t < until && !g.over && cap > 0){
    pose.players.forEach((p, i) => { if (i < g.players && p.present) p.lm = lmFor(p.centre.x, SW, swing(i, g.t) ? -0.9 : 0.8); });
    g.step(DT, W, H);
  }
}
/* swing at your own ball as it arrives (whoever is up) */
const atMine = (g, who = () => true, off = 0) => (i, t) => { if (!who(i)) return false; const b = g.nextBall(i); return !!b && t >= b.tA + off - 0.15 && t < b.tA + off + 0.15; };

const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };


test('it is a Home game (left LABS 2026-12-15, 0176) with no clock, no "!" in its name and no hand dots', () => {
  assert.ok(!LABS.some(g => g.id === 'big-swing')); assert.ok(GAMES.some(g => g.id === 'big-swing'));
  assert.equal(game.endless, true); assert.equal(game.hideClock, true); assert.deepEqual(game.moods, ['move', 'versus']);
  assert.ok(!/!/.test(game.name)); assert.equal(game.noHands, true); assert.deepEqual(game.moves, ['sweep']);
  assert.equal(SWINGS, 3); assert.equal(TURNS, 3); assert.equal(SWINGS_MANY, 2); assert.deepEqual([1, 2, 3, 4].map(turnsFor), [3, 3, 3, 2], 'four batting: two turns each (the playtest, 2026-12-16)'); assert.deepEqual([1, 2, 3, 4].map(swingsFor), [3, 3, 2, 2]);
});

test('a hit right on time goes over the fence; a late or early one goes less far', () => {
  assert.ok(distanceOf(1, 0.5) > FENCE); assert.ok(distanceOf(0, 0.5) < 30);
  for (let q = 0.1; q <= 1; q += 0.1) assert.ok(distanceOf(q, 0.5) >= distanceOf(q - 0.1, 0.5));
});

test('the bear winds up before every ball, and the ball comes about WINDUP + fly seconds after the wait', () => {
  players(1); const g = create(1);
  run(g, 2.5); assert.equal(g.phase, 'windup');
  run(g, 2.5 + WINDUP); assert.ok(g.ball && g.ball.state === 'fly');
});

test('each child gets three turns of three balls (shorter turns of two balls with three or four children), in seat order; then the game ends by itself', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const g = create(n), seq = [];
    let last = null;
    while (!g.over && g.t < 900){ run(g, g.t + 0.5, atMine(g)); const b = g.ball; if (b && b !== last){ last = b; seq.push(b.i); } }
    assert.ok(g.over, `n=${n}: the game ended`);
    const S = swingsFor(n);
    for (let i = 0; i < n; i++) assert.equal(seq.filter(x => x === i).length, S * turnsFor(n), `n=${n} seat ${i}: ${S * turnsFor(n)} balls`);
    /* in runs of S, round the children */
    for (let k = 0; k < seq.length; k += S){ assert.ok(seq.slice(k, k + S).every(x => x === seq[k]), `n=${n}: a turn is ${S} balls`); assert.equal(seq[k], Math.floor(k / S) % n, `n=${n}: turn order`); }
  }
});

test('nobody moving still ends the game (balls not hit are swings used, nothing more)', () => {
  players(2); const g = create(2); run(g, 900, () => false, 60000);
  assert.ok(g.over); assert.equal(g.score[0], 0); assert.equal(g.score[1], 0); assert.equal(g.misses[0], 9); assert.equal(g.misses[1], 9);
  assert.equal(g.winner(), -1);
});

test('a swing in the window hits; the score is the longest hit in feet, and the longest wins', () => {
  players(2); const g = create(2);
  /* seat 0 right on time, seat 1 a little late */
  run(g, 900, (i, t) => atMine(g, () => true, i === 0 ? 0 : 0.35)(i, t), 60000);
  assert.ok(g.over);
  assert.equal(g.hits[0], 9); assert.equal(g.hits[1], 9);
  assert.equal(g.score[0], g.best[0]); assert.ok(g.score[0] > feetOf(FENCE), `${g.score[0]} ft`);
  assert.ok(g.score[0] > g.score[1], `${g.score[0]} vs ${g.score[1]}`);
  assert.equal(g.winner(), 0); assert.equal(g.tally().length, 2);
});

test('a swing far from the ball does not count', () => {
  players(1); const g = create(1);
  run(g, 900, (i, t) => { const b = g.ball; return !!b && b.state === 'fly' && t > b.t0 && t < b.t0 + 0.2; }, 60000);
  assert.equal(g.hits[0], 0);
});

test('the camera follows a hit out and comes back to the plate', () => {
  players(1); const g = create(1);
  let far = 0;
  while (!g.over && g.t < 40){ run(g, g.t + 0.1, atMine(g)); far = Math.max(far, g.cam.P[2]); }
  assert.ok(far > 5, `camera went out to z=${far.toFixed(1)}`);
  run(g, g.t + 0.1); assert.ok(g.homeness() >= 0 && g.homeness() <= 1);
});

test('a child who has stepped away when their turn comes is skipped', () => {
  players(3); const g = create(3); run(g, 1);
  pose.players[1].present = false;
  run(g, 900, atMine(g), 60000);
  assert.ok(g.over); assert.equal(g.hits[1] + g.misses[1], 0);
});

test('every phase draws for one to four players, and after the game', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const g = create(n);
    for (const at of [0.5, 2.6, 4.2, 5.5, 7, 9, 14, 30]){ run(g, at, atMine(g)); g.draw(canvas(), W, H); assert.ok(g.hud()); }
    g.resultsView(true); g.holdStep(0.1); g.draw(canvas(), W, H); g.resultsView(false);
  }
});

test('a bigger, faster swing goes further; timing still matters most, and a gentle on-time swing is never a home run', () => {
  /* power grows with speed and with the size of the sweep (both in the child's own shoulder widths) */
  assert.equal(powerOf(0, 0), 0); assert.equal(powerOf(99, 1), 1);
  assert.ok(powerOf(5, 0.5) > powerOf(3, 0.5)); assert.ok(powerOf(5, 1) > powerOf(5, 0.2));
  assert.ok(qualityOf(1, 1) > qualityOf(1, 0.5) && qualityOf(1, 0.5) > qualityOf(1, 0));
  assert.equal(qualityOf(1, 1), 1); assert.equal(qualityOf(1, 0), POWER.floor);
  /* right on time and gentle: past the infield but short of the fence; right on time and big: over it; late and big loses to on time and medium */
  const gentle = distanceOf(qualityOf(1, 0), 0.5), big = distanceOf(qualityOf(1, 1), 0.5);
  assert.ok(gentle > 30 && gentle < FENCE, `gentle ${gentle}`); assert.ok(big > FENCE * 3, `big ${big}`);
  assert.ok(distanceOf(qualityOf(0.4, 1), 0.5) < distanceOf(qualityOf(1, 0.5), 0.5));
});

test('the world past the hedge shows only for a really big hit, and at most once per child a game', () => {
  players(1); const g = create(1);
  const seen = [];
  /* right on time with a big swing every ball: nine huge hits, but only the first big one flies over the hedge with the camera */
  let cap = 60000;
  while (!g.over && cap-- > 0){
    const b = g.nextBall(0), sw = !!b && g.t >= b.tA - 0.05 && g.t < b.tA + 0.1;
    pose.players[0].lm = lmFor(pose.players[0].centre.x, SW, sw ? -0.9 : 0.8);
    g.step(DT, W, H);
    if (g.ball && g.ball.state === 'air' && !seen.includes(g.ball)) seen.push(g.ball);
  }
  assert.ok(g.over); assert.equal(seen.length, 9);
  const big = seen.filter(b => b.reveal);
  assert.equal(big.length, 1); assert.ok(big[0].dist >= BIG_ONE);
  assert.ok(seen.some(b => !b.reveal && b.dist > big[0].dist), 'a later hit can still beat it: the longest hit wins');
});

test('the bear pitches harder to whoever hits well, and easier again after misses (the owner, 2026-12-28: "I like challenging games")', () => {
  for (let k = 1; k < LEVELS.length; k++) for (const key of ['fly', 'early', 'late']) assert.ok(LEVELS[k][key] < LEVELS[k - 1][key], `level ${k} ${key}`);
  assert.deepEqual(LEVELS[0], { fly: PITCH.fly, early: PITCH.early, late: PITCH.late }, 'everyone starts at the gentle pitch');
  players(2); const g = create(2), balls = [[], []]; let last = null;
  /* seat 0 is always right on time; seat 1 never swings */
  while (!g.over && g.t < 900){ run(g, g.t + DT, atMine(g, i => i === 0)); if (g.ball && g.ball !== last){ last = g.ball; balls[last.i].push(last); } }
  assert.equal(balls[0][0].level, 0); assert.equal(g.level[0], LEVELS.length - 1); assert.equal(g.hits[0], 9, 'every ball can be hit');
  assert.ok(balls[0].some(b => b.fly < PITCH.fly), 'fast balls');
  g.batter = 0; const more = Array.from({ length: 60 }, () => g._pitch());
  assert.ok(more.some(b => b.fly === TRICK.slow) && more.some(b => b.bend) && more.some(b => b.fly < PITCH.fly && !b.bend), 'and slow ones, curves and straight ones after the same wind-up');
  assert.ok(balls[1].every(b => b.level === 0 && b.fly === PITCH.fly && !b.bend), 'a child who misses keeps the gentle pitch');
  g._learn(0, -1); assert.equal(g.level[0], LEVELS.length - 2);
});

test('from level 1 only the first swing at a ball counts; at the gentle level a child can swing again', () => {
  for (const level of [0, 1]){
    players(1); const g = create(1); g.level[0] = level;
    while (g.phase !== 'pitch') run(g, g.t + DT);
    const b = g.ball; g._swung(1); assert.equal(b.state, 'fly', 'far too early: not a hit');
    g.t = b.tA; g._swung(1); assert.equal(b.state, level ? 'fly' : 'air');
  }
});

test('taking turns (2026-12-11): with four batting a child is back at the plate in under a minute, the wind-up and the camera flight unchanged; only the batter counts', () => {
  assert.ok(BRISK.gap < PITCH.gap && BRISK.afterStrike < PITCH.afterStrike && BRISK.afterLand < PITCH.afterLand && BRISK.back < PITCH.back);
  players(4); const g = create(4); const spans = [[], [], [], []]; let cur = null, sawWindup = 0;
  while (!g.over && g.t < 900){
    /* the batter swings on time; seat 3 swings along while waiting */
    run(g, g.t + DT, (i, t) => atMine(g)(i, t) || (i === 3 && g.batter !== 3 && !!g.ball && g.ball.state === 'fly' && Math.abs(t - g.ball.tA) < 0.15));
    if (g.phase === 'windup') sawWindup = Math.max(sawWindup, g.t - g.phaseAt);
    if (g.batter !== (cur && cur.i)){ if (cur) cur.end = g.t; cur = g.batter == null ? null : { i: g.batter, start: g.t }; if (cur) spans[cur.i].push(cur); }
    g.draw(canvas(), W, H);
  }
  assert.ok(g.over);
  assert.ok(sawWindup >= WINDUP - 0.05, 'the full wind-up before each ball');
  for (const s of spans){ assert.equal(s.length, turnsFor(4)); for (let k = 1; k < s.length; k++) assert.ok(s[k].start - s[k - 1].end < 60, `waited ${(s[k].start - s[k - 1].end).toFixed(0)} s`); }
  assert.equal(g.hits[3] + g.misses[3], swingsFor(4) * turnsFor(4), 'swings while waiting are not counted');
});

test('the pitch leaves the raised paw and goes to the ring; a hit in the park is caught by a fielder who got there in time, and nobody throws it back (the owner, 2026-12-23)', () => {
  const v = view(HOME_CAM, W, H), feet = project(v, [0, 0, MOUND_Z]), hand = project(v, HAND), [px, py] = pawAt(1);
  assert.ok(Math.hypot(feet.x + px * 2.6 * feet.s - hand.x, feet.y + py * 2.6 * feet.s - hand.y) < 4, 'the ball starts in the drawn paw');
  players(1); const g = create(1); let last = null, caught = 0;
  while (!g.over && g.t < 200){
    run(g, g.t + DT, atMine(g, () => true, 0.35)); const b = g.ball;
    if (b && b !== last && b.state === 'down' && b.kind === 'hit'){
      last = b; caught++;
      assert.ok(Math.hypot(b.catcher.x + px * 2.4 - b.land[0], b.catcher.z - b.land[2]) < 0.1, 'the mitt is under the ball'); assert.ok(b.catcher.mitt > 0.9, 'and up');
    }
  }
  assert.ok(caught >= 5, `${caught} caught`);
  for (const f of g.fielders) assert.ok(Math.hypot(f.x - f.home[0], f.z - f.home[1]) < 0.3, 'everyone is home again at the end');
});

test('a really big hit that comes down in the pond behind the stadium splashes; one in the woods does not (the owner, 2026-12-23)', () => {
  assert.ok(inPond(0, 155)); assert.ok(!inPond(0, 230)); assert.ok(!inPond(0, FENCE), 'and never inside the park');
});
