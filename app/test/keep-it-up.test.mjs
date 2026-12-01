import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import keepItUp, { GROUND, LIFT, CHEST, LOCK_MIN, LOCK_MAX, PLAYER_GAP, BALL_EVERY, ALONE_SLOWER, MAX_BALLS, RAIN_N, ROUND, STAGES, SCHEDULE, ZONES, BEAT, BEATS, WORDS, SPREAD, timeline, IDLE_FROM } from '../src/games/keep-it-up.js';
import { SONG_DATA } from '../src/audio/songs/data.js';
import { checkTimeline } from '../src/games/pacing.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* n players standing apart (a middling distance from the camera), no hands up */
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    p.present = i < n; p.lm = null; p.centre = { x: n === 1 ? 0.5 : 0.25 + 0.5 * i / (n - 1), y: 0.5 }; p.scale = 0.3;
    p.hands.left = { x: 0.1, y: 0.2, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.9, y: 0.2, vx: 0, vy: 0, speed: 0 };
  });
}
/* player i's right hand meets (x, y), moving up a little */
const bat = (g, i, x, y) => {
  g.lastHit[i] = Math.min(g.lastHit[i], g.t - 1);          /* (a player bats at most every PLAYER_GAP seconds: these tests are about other things, so this hit is a second after their last) */
  const h = pose.players[i].hands.right;
  Object.assign(h, { x, y, vx: 0.2, vy: -0.8, speed: 0.8 });
  g.step(DT, W, H);
  Object.assign(h, { x: 0.9, y: 0.2, vx: 0, vy: 0, speed: 0 });
};
const run = (g, secs) => { for (let t = 0; t < secs; t += DT) g.step(DT, W, H); };
const put = (b, o) => Object.assign(b, { vx: 0, vy: 0.3, cool: 0, show: 1, ...o });
/* a canvas that accepts every call (and hands back itself for gradients), to see that every stage draws without a mistake */
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
/* the first ball that is in play */
const ball = (g) => g.balls.find(b => !b.fade && !b.gone);

test('a hand meeting the ball sends it up, and the run grows', () => {
  players(1);
  const g = keepItUp.create(1);
  const b = ball(g); put(b, { x: 0.5, y: 0.6 });
  bat(g, 0, b.x, b.y);
  assert.ok(b.vy < -0.25 && b.vy >= -LIFT - 0.2, 'sent up, as far as this player reaches: ' + b.vy);
  assert.equal(g.streak, 1); assert.equal(g.score[0], 1);
  /* the same touch is one hit, not a dozen */
  bat(g, 0, b.x, b.y);
  assert.equal(g.streak, 1);
});

test('a resting hand does not bat a ball that is not falling onto it', () => {
  players(1);
  const g = keepItUp.create(1);
  const b = ball(g); put(b, { x: 0.5, y: 0.5, vy: -0.4 });
  const h = pose.players[0].hands.right; Object.assign(h, { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 });
  g.step(DT, W, H);
  assert.equal(g.streak, 0);
});

test('the ground is soft: the ball bounces back up, the run starts again, the best is kept', () => {
  players(1);
  const g = keepItUp.create(1);
  g.streak = 7; g.best = 7;
  const b = ball(g); put(b, { x: 0.5, y: GROUND - b.r - 0.01, vy: 0.8 });
  g.step(DT, W, H);
  assert.equal(g.streak, 0);
  assert.ok(b.vy < 0, 'bouncing back up');
  assert.equal(g.value(), 7, 'the best run is the round\'s best');
  assert.equal(g.balls.length, 1, 'no ball is ever lost');
});

test('a ball that lands bounces back up to where the shortest player here can meet it', () => {
  players(2);
  pose.players[0].centre = { x: 0.3, y: 0.35 };          /* a grown-up: tall in the picture */
  pose.players[1].centre = { x: 0.7, y: 0.68 };          /* a small child: low and small */
  const g = keepItUp.create(2);
  run(g, 1);
  const top = g.reach[1].top;
  assert.ok(top > g.reach[0].top + 0.1, `the child's reach tops out lower (${top.toFixed(2)}) than the grown-up's (${g.reach[0].top.toFixed(2)})`);
  const b = ball(g); put(b, { x: 0.5, y: GROUND - b.r - 0.01, vy: 0.8 });
  g.step(DT, W, H);
  const apex = b.y - b.vy * b.vy / (2 * b.gr);
  assert.ok(apex <= top + 0.12 && apex >= top - 0.12, `it peaks at ${apex.toFixed(2)}, within reach of the child (${top.toFixed(2)})`);
});

test('a hit never sends the ball down, and the balls stay in the part of the picture the players are in', () => {
  players(2);
  const g = keepItUp.create(2);
  for (let k = 0; k < 900; k++){
    const b = ball(g);
    if (k % 20 === 0) bat(g, (k / 20) % 2, b.x, b.y); else g.step(DT, W, H);
    for (const x of g.balls) if (!x.arrive){ assert.ok(x.x >= 0.04 && x.x <= 0.96 && x.y >= 0.09 && x.y <= GROUND, `on screen: ${x.x}, ${x.y}`); }
  }
});

/* ---------- the round and the song ---------- */
test('the round is as long as the song, 90 s, a short round', () => {
  players(1);
  const g = keepItUp.create(1);
  assert.equal(ROUND, 90); assert.equal(ROUND, SONG_DATA['keep-it-up'].secs); assert.equal(keepItUp.secs, 90);
  assert.equal(timeline().short, true);
  run(g, ROUND - 1);
  assert.equal(g.over, false);
  run(g, 2);
  assert.equal(g.over, true);
  assert.equal(g.winner(), null, 'one player: nobody to beat');
});

test('the stages and the surprises are on the song\'s sections, read from the song (one source of truth)', () => {
  const sec = SONG_DATA['keep-it-up'].sections.map(s => s.t0);
  assert.deepEqual(sec, [0, 14, 26, 38, 52, 64, 78]);
  assert.deepEqual(STAGES, [0, 26, 52, 78]);
  assert.deepEqual(SCHEDULE.map(s => s.kind), ['seagull', 'giant', 'crab', 'breeze', 'dolphin', 'rain', 'wink']);
  for (const e of SCHEDULE.filter(e => e.at < ROUND - 5)) assert.ok(sec.includes(e.at), `${e.kind} at ${e.at} is on a section`);
  assert.deepEqual(SCHEDULE.filter(s => s.twist).map(s => s.at), [26, 52, 78]);
  assert.deepEqual(ZONES.map(z => [z.t0, z.t1]), [[0, 26], [26, 52], [52, 78], [78, 90]]);
  assert.equal(ZONES[3].kind, 'finale');
  /* the banners are text only: the three of the brief, plus the ending */
  assert.deepEqual(WORDS.map(w => w.text), ['Keep it up!', 'Here comes a big one!', "It's raining balls!", 'Hooray!']);
  assert.equal(WORDS[1].at, 24); assert.equal(WORDS[2].at, 76);
});

test('its timeline, made from the same schedule, meets every pacing rule', () => {
  const rep = checkTimeline(keepItUp.timeline());
  assert.equal(rep.ok, true, JSON.stringify(rep.rules.filter(r => r.status !== 'pass')));
  assert.equal(rep.warns, 0);
  assert.equal(BEATS[0], BEAT.first); assert.ok(BEATS.every((t, i) => !i || t - BEATS[i - 1] === BEAT.every));
});

/* ---------- stage 1: more balls ---------- */
test('one big ball to learn on; a second joins at 10 in a row, a third at 20, no more than three', () => {
  players(2);
  const g = keepItUp.create(2);
  assert.equal(g.balls.length, 1);
  assert.ok(g.balls[0].r > g.k.ball, 'the learning ball is a big one');
  g.streak = BALL_EVERY - 1;
  let b = ball(g); put(b, { x: 0.5, y: 0.6 });
  bat(g, 0, b.x, b.y); g.step(DT, W, H);
  assert.equal(g.balls.length, 2, 'the second at 10');
  assert.ok(Math.abs(g.balls[1].x - g.balls[0].x) > 0.1, 'it starts away from the other');
  g.streak = 2 * BALL_EVERY - 1;
  b = g.balls[0]; put(b, { x: 0.45, y: 0.6, last: -1 });
  bat(g, 1, b.x, b.y); g.step(DT, W, H);
  assert.equal(g.balls.length, 3, 'the third at 20');
  g.streak = 5 * BALL_EVERY - 1;
  b = g.balls[0]; put(b, { x: 0.45, y: 0.6, last: -1 });
  bat(g, 0, b.x, b.y); g.step(DT, W, H);
  assert.equal(g.balls.length, MAX_BALLS, 'three is the most in this stage');
});

test('alone the extra balls come a little slower', () => {
  players(1);
  const g = keepItUp.create(1);
  g.streak = BALL_EVERY;
  g.step(DT, W, H);
  assert.equal(g.balls.length, 1, 'not yet at 10');
  g.streak = Math.round(BALL_EVERY * ALONE_SLOWER);
  g.step(DT, W, H);
  assert.equal(g.balls.length, 2, 'at 13');
  assert.ok(ALONE_SLOWER > 1);
});

/* ---------- one shared ball for everyone ---------- */
test('anyone can bat any ball: there are no balls of your own', () => {
  players(3);
  const g = keepItUp.create(3);
  run(g, 1);
  assert.equal(g.balls.length, 1, 'one ball, however many play');
  assert.ok(g.balls.every(b => b.owner == null));
  for (const i of [2, 0, 1]){
    const b = ball(g); put(b, { x: 0.5, y: 0.6, last: -1, free: true });
    bat(g, i, b.x, b.y);
    assert.equal(g.score[i], 1, `player ${i + 1} batted it`);
    assert.ok(b.vy < 0);
  }
  assert.equal(g.streak, 3);
});

test('fairness: a player who has just batted a ball can\'t bat it again until someone else has, or it has fallen below their chest', () => {
  players(2);
  const g = keepItUp.create(2);
  run(g, 0.5);
  const b = ball(g); put(b, { x: 0.5, y: 0.6, last: -1, free: true });
  bat(g, 0, b.x, b.y);
  assert.equal(g.score[0], 1);
  /* it is still on its way up: the same player's hand right on it does nothing */
  put(b, { x: 0.5, y: 0.5, vy: -0.3 });
  bat(g, 0, b.x, b.y);
  assert.equal(g.score[0], 1, 'not again');
  /* falling, but still above their chest: still not */
  put(b, { x: 0.5, y: g.reach[0].at(CHEST) - 0.1, vy: 0.3 });
  bat(g, 0, b.x, b.y);
  assert.equal(g.score[0], 1, 'above the chest: not again');
  /* someone else's hand: yes, and then the first player may bat it again */
  put(b, { x: 0.5, y: 0.5, vy: 0.3 });
  bat(g, 1, b.x, b.y);
  assert.equal(g.score[1], 1);
  put(b, { x: 0.5, y: 0.5, vy: 0.3 });
  bat(g, 0, b.x, b.y);
  assert.equal(g.score[0], 2, 'free again once someone else has had it');
  /* or when it has fallen back below their chest */
  const n = g.score[0];
  put(b, { x: 0.5, y: g.reach[0].at(CHEST) + 0.02, vy: 0.3, last: 0, free: false, lift: true, lockT: LOCK_MIN + 0.1 });
  g.step(DT, W, H);
  assert.equal(b.free, true, 'below the chest: free');
  put(b, { x: 0.5, y: g.reach[0].at(CHEST) + 0.02, vy: 0.3 });
  bat(g, 0, b.x, b.y);
  assert.equal(g.score[0], n + 1);
});

test('a ball is held back only for a short while: never for LOCK_MIN, never past LOCK_MAX, and free again once it has landed', () => {
  players(2);
  const g = keepItUp.create(2);
  run(g, 0.5);
  const b = ball(g);
  /* just batted and already down below the chest: still not free for LOCK_MIN seconds */
  put(b, { x: 0.5, y: g.reach[0].at(CHEST) + 0.05, vy: 0.3, last: 0, free: false, lift: true, lockT: 0.2 });
  g.step(DT, W, H);
  assert.equal(b.free, false, 'too soon');
  /* never hit, never come down: LOCK_MAX lets everyone have it again */
  put(b, { x: 0.5, y: 0.3, vy: -0.1, last: 0, free: false, lift: false, lockT: LOCK_MAX - 0.01 });
  g.step(DT, W, H); g.step(DT, W, H);
  assert.equal(b.free, true, 'after LOCK_MAX');
  /* landing frees it */
  put(b, { x: 0.5, y: GROUND - b.r - 0.01, vy: 0.8, last: 0, free: false, lift: false, lockT: 0 });
  g.step(DT, W, H);
  assert.equal(b.free, true, 'landed');
});

test('with three or more, the last two batters wait, so two grown-ups can\'t just pass it between them', () => {
  players(4);
  const g = keepItUp.create(4);
  run(g, 0.5);
  const b = ball(g); put(b, { x: 0.5, y: 0.6, last: -1, free: true });
  bat(g, 0, b.x, b.y);
  put(b, { x: 0.5, y: 0.5, vy: 0.3 });
  bat(g, 1, b.x, b.y);
  assert.equal(g.score[1], 1);
  put(b, { x: 0.5, y: 0.5, vy: 0.3 });
  bat(g, 0, b.x, b.y);
  assert.equal(g.score[0], 1, 'the one before the last still waits');
  put(b, { x: 0.5, y: 0.5, vy: 0.3 });
  bat(g, 2, b.x, b.y);
  assert.equal(g.score[2], 1, 'a third player may');
  put(b, { x: 0.5, y: 0.5, vy: 0.3 });
  bat(g, 0, b.x, b.y);
  assert.equal(g.score[0], 2, 'and then the first is free again');
});

test('one pair of hands bats at most every PLAYER_GAP seconds, whichever ball: a rain of balls is shared out', () => {
  players(2);
  const g = keepItUp.create(2);
  run(g, 1);
  g.balls.push(g._ball('big', 0.5, 0.6));
  const [a, c] = g.balls; put(a, { x: 0.4, y: 0.6, last: -1, free: true }); put(c, { x: 0.4, y: 0.6, last: -1, free: true });
  const h = pose.players[0].hands.right;
  Object.assign(h, { x: 0.4, y: 0.6, vx: 0, vy: -0.8, speed: 0.8 });
  g.step(DT, W, H);
  assert.equal(g.score[0], 1, 'one ball');
  put(c, { x: 0.4, y: 0.6, last: -1, free: true });
  g.step(DT, W, H);
  assert.equal(g.score[0], 1, 'not the other one a moment later');
  run(g, PLAYER_GAP);
  put(c, { x: 0.4, y: 0.6, last: -1, free: true });
  g.step(DT, W, H);
  assert.equal(g.score[0], 2, 'a little later, yes');
  assert.ok(PLAYER_GAP < 1);
});

test('alone there is nobody else to wait for: the same player can keep batting the ball', () => {
  players(1);
  const g = keepItUp.create(1);
  const b = ball(g); put(b, { x: 0.5, y: 0.6 });
  bat(g, 0, b.x, b.y);
  put(b, { x: 0.5, y: 0.5, vy: 0.3 });
  bat(g, 0, b.x, b.y);
  assert.equal(g.score[0], 2);
});

test('a ball drifts gently toward whoever has gone longest without a hit', () => {
  players(2);
  const g = keepItUp.create(2);
  run(g, 0.2);
  g.lastHit[0] = g.t; g.lastHit[1] = g.since[1] = g.t - (IDLE_FROM + 8);            /* player 2 (on the right) has waited a long time */
  const b = ball(g); put(b, { x: 0.3, y: 0.3, vy: -0.4 });
  let x0 = b.x; run(g, 1.2);
  assert.ok(b.x > x0 + 0.01, `it moved toward the player waiting: ${x0} -> ${b.x.toFixed(3)}`);
  /* and the other way round */
  const h = keepItUp.create(2);
  run(h, 0.2);
  h.lastHit[1] = h.t; h.lastHit[0] = h.since[0] = h.t - (IDLE_FROM + 8);
  const c = ball(h); put(c, { x: 0.7, y: 0.3, vy: -0.4 });
  x0 = c.x; run(h, 1.2);
  assert.ok(c.x < x0 - 0.01, `it moved toward the other: ${x0} -> ${c.x.toFixed(3)}`);
  /* nobody has waited long: no pull */
  const k = keepItUp.create(2);
  run(k, 0.2);
  const d = ball(k); put(d, { x: 0.5, y: 0.3, vy: -0.4 });
  run(k, 1); assert.ok(Math.abs(d.x - 0.5) < 0.05, 'no drift when everyone is in it');
});

test('a bat goes a little toward the player who has been waiting longest', () => {
  players(3);
  const g = keepItUp.create(3);
  run(g, 0.2);
  g.lastHit[0] = g.t - 1; g.lastHit[1] = g.t - 1; g.lastHit[2] = g.since[2] = g.t - 20;      /* player 3, on the right, waits */
  const b = ball(g); put(b, { x: 0.5, y: 0.6 });
  const h = pose.players[0].hands.right; Object.assign(h, { x: b.x, y: b.y, vx: 0, vy: -0.8, speed: 0.8 });
  g.step(DT, W, H);
  assert.ok(b.vx > 0.01, 'sent toward the right: ' + b.vx);
});

/* ---------- stage 2: the giant ball ---------- */
test('at 0:26 a huge, slow, floaty ball arrives, and the other balls are few', () => {
  players(2);
  const g = keepItUp.create(2);
  g._add([0, 1]); g._add([0, 1]);                 /* three balls in play before it comes */
  assert.equal(g.balls.length, 3);
  run(g, STAGES[1] - 0.2 - g.t);
  assert.ok(!g.balls.some(b => b.kind === 'giant'));
  run(g, 0.5);
  const giant = g.balls.find(b => b.kind === 'giant');
  assert.ok(giant, 'the giant ball is here');
  assert.ok(giant.r >= 2.5 * g.k.ball, `it is huge: ${giant.r} vs ${g.k.ball}`);
  assert.ok(giant.gr < 0.5 * g.k.grav, 'and floaty');
  run(g, 3);                                      /* the others float away */
  const live = g.balls.filter(b => !b.fade);
  assert.equal(live.length, 2, 'the giant and one small ball to practise on');
  assert.equal(live.filter(b => b.kind === 'giant').length, 1);
  /* it can be batted by anyone; each hit is a "+1" */
  run(g, 2);
  put(giant, { x: 0.5, y: 0.6, last: -1, free: true, arrive: 0 });
  bat(g, 1, giant.x, giant.y + giant.r * 0.5);
  assert.equal(g.score[1], 1);
  assert.ok(g.fly.count() > 0, 'a big +1');
  assert.ok(giant.y >= 0.1 && giant.y <= GROUND - giant.r + 1e-9);
});

test('the giant ball is slower: it hangs in the air longer than a small one', () => {
  players(1);
  const g = keepItUp.create(1);
  run(g, STAGES[1] + 0.5);
  const giant = g.balls.find(b => b.kind === 'giant'), big = g.balls.find(b => b.kind === 'big');
  assert.ok(giant && big);
  const air = (b) => 2 * Math.sqrt(2 * 0.2 / b.gr);           /* up and down over 0.2 screen heights */
  assert.ok(air(giant) > 1.5 * air(big));
});

/* ---------- stage 3: the breeze ---------- */
test('from 0:52 a gentle breeze carries the balls sideways, but never out of the players\' reach or the picture', () => {
  players(2);
  const g = keepItUp.create(2);
  run(g, STAGES[2] + 0.1 - g.t);
  assert.equal(g.stage, 2);
  run(g, 2);
  assert.ok(!g.balls.some(b => b.kind === 'giant' && !b.fade), 'the giant has floated off');
  let moved = 0, left = 0, right = 0;
  for (let k = 0; k < 30 * 24; k++){
    const b = ball(g);
    /* the players bat now and then, but mostly the breeze is on its own */
    if (k % 45 === 0 && b){ put(b, { x: b.x, y: 0.6, last: -1, free: true }); bat(g, (k / 45) % 2, b.x, b.y); } else g.step(DT, W, H);
    if (g.wind < -0.02) left++; if (g.wind > 0.02) right++;
    const lo = Math.max(0.06, g.reach[0].x - SPREAD), hi = Math.min(0.94, g.reach[1].x + SPREAD);
    for (const x of g.balls){ moved = Math.max(moved, Math.abs(x.vx)); assert.ok(x.x >= lo - 0.05 && x.x <= hi + 0.05 && x.x > 0.03 && x.x < 0.97, `ball at ${x.x.toFixed(2)} stays in ${lo.toFixed(2)}-${hi.toFixed(2)}`); }
  }
  assert.ok(left > 30 && right > 30, 'it blows both ways');
  assert.ok(moved > 0.05, 'it carries the balls');
  assert.ok(moved <= 0.45 + 1e-9, 'gently: ' + moved);
});

test('a small child alone is never made to chase a ball out of the picture', () => {
  players(1);
  pose.players[0].centre = { x: 0.2, y: 0.68 }; pose.players[0].scale = 0.2;
  const g = keepItUp.create(1);
  run(g, STAGES[2] + 1 - g.t);
  const xs = [];
  for (let k = 0; k < 30 * 20; k++){ g.step(DT, W, H); for (const b of g.balls) xs.push(b.x); }
  const cx = g.reach[0].x;
  assert.ok(Math.max(...xs) <= cx + SPREAD + 0.1 && Math.min(...xs) >= cx - SPREAD - 0.1, `within ${SPREAD} of the child at ${cx.toFixed(2)}`);
});

/* ---------- stage 4: ball rain and the celebration ---------- */
test('from 0:78 about a dozen small balls rain down, and the count carries on when one lands', () => {
  players(3);
  const g = keepItUp.create(3);
  run(g, STAGES[3] - 0.1 - g.t);
  assert.equal(g.stage, 2);
  run(g, 0.3);
  assert.equal(g.stage, 3);
  run(g, RAIN_N * 0.75 + 1);
  const rain = g.balls.filter(b => b.kind === 'small');
  assert.equal(rain.length, RAIN_N, 'twelve small balls');
  assert.ok(RAIN_N >= 10 && RAIN_N <= 12);
  assert.ok(rain.every(b => b.r < g.k.ball * 1.2), 'small ones');
  assert.equal(g.balls.filter(b => !b.fade && b.kind !== 'small').length, 0, 'only rain in the finale');
  g.streak = 14;
  const b = rain[0]; put(b, { x: 0.5, y: GROUND - b.r - 0.01, vy: 0.8 });
  g.step(DT, W, H);
  assert.equal(g.streak, 14, 'bat as many as you can: a landing does not end the count');
  assert.ok(b.vy < 0, 'it bounces back up');
});

test('at the end there is a celebration: confetti, and the sun winks', () => {
  players(2);
  const g = keepItUp.create(2);
  run(g, ROUND - 2 - g.t - 0.05);
  assert.ok(!g.fired.has('s6'));
  run(g, 0.2);
  assert.ok(g.fired.has('s6'), 'the celebration started at 88 s');
  assert.equal(g.say.text, 'Hooray!');
  run(g, 3); assert.equal(g.over, true);
});

/* ---------- scoring ---------- */
test('one team count with cheers at 10, 25 and 50; each player\'s pill counts their own hits; nothing takes a point away', () => {
  players(2);
  const g = keepItUp.create(2);
  for (let n = 0; n < 60; n++){
    const b = ball(g); put(b, { x: 0.5, y: 0.6, last: -1, free: true });
    for (const x of g.balls) if (x !== b) Object.assign(x, { y: 0.3, vy: -0.2, x: 0.5 });
    bat(g, n % 2, b.x, b.y);
    if (g.streak === 10 || g.streak === 25 || g.streak === 50) assert.match(g.say.text, new RegExp(`^${g.streak} in a row`));
    for (const x of g.balls) x.cool = 0;
  }
  assert.equal(g.streak, 60);
  assert.equal(g.score[0] + g.score[1], 60); assert.equal(g.score[0], 30);
  assert.equal(g.hud().goal, 60 / 75);
  const before = g.score.slice();
  const b = ball(g); put(b, { x: 0.5, y: GROUND - b.r - 0.01, vy: 0.8 }); g.step(DT, W, H);
  assert.deepEqual(g.score, before, 'a ball landing takes nothing away');
  assert.equal(g.value(), 60);
});

test('the results speak of the best run, so the "New best!" is about the same thing', () => {
  players(1);
  const g = keepItUp.create(1);
  assert.equal(g.summary(1), null, 'nothing to say before a run');
  g.best = 17;
  assert.equal(g.summary(1), 'Your best run: 17 in a row');
  assert.equal(g.summary(2), 'Your best run together: 17 in a row');
});

/* ---------- the look ---------- */
test('every stage draws without a mistake', () => {
  players(2);
  const g = keepItUp.create(2);
  const c = canvas();
  for (const t of [1, 15, 27, 39, 53, 65, 79, 89]){
    run(g, t - g.t);
    assert.doesNotThrow(() => g.draw(c, W, H), `draws at ${t} s`);
    assert.ok(g.hud().words.text && g.hud().score);
  }
});
