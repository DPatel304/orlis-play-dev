import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import keepItUp, { GROUND, LIFT, COOL, BALL_EVERY, ALONE_SLOWER, MAX_BALLS, RAIN_N, ROUND, STAGES, SCHEDULE, ZONES, BEAT, BEATS, WORDS, SAY_MIN, SPREAD, timeline, IDLE_FROM, TAP, REACH } from '../src/games/keep-it-up/game.js';
import { SONG_DATA } from '../src/audio/songs/data.js';
import { checkTimeline } from '../src/games/pacing.js';
import { gridOf, slot } from '../src/games/grid.js';

const DT = 1 / 30, W = 1920, H = 1080;
const SONG = SONG_DATA['keep-it-up'], SPB = 60 / SONG.bpm;      /* a beat, in seconds: a new ball comes in within one of being made */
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
    for (const x of g.balls) if (!x.arrive && !x.fade){ assert.ok(x.x >= 0.04 && x.x <= 0.96 && x.y >= 0.09 && x.y <= GROUND, `on screen: ${x.x}, ${x.y}`); }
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
  /* the banners are text only: the first words and the ending. No caption before the giant ball or the rain (owner, 2026-12-08) */
  assert.deepEqual(WORDS.map(w => w.text), ['Keep it up!', 'Hooray!']);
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
  bat(g, 0, b.x, b.y); run(g, SPB + 2 * DT);                /* (a new ball comes in on the next beat) */
  assert.equal(g.balls.length, 2, 'the second at 10');
  assert.ok(Math.abs(g.balls[1].x - g.balls[0].x) > 0.1, 'it starts away from the other');
  g.streak = 2 * BALL_EVERY - 1;
  b = g.balls[0]; put(b, { x: 0.45, y: 0.6 });
  bat(g, 1, b.x, b.y); run(g, SPB + 2 * DT);
  assert.equal(g.balls.length, 3, 'the third at 20');
  g.streak = 5 * BALL_EVERY - 1;
  b = g.balls[0]; put(b, { x: 0.45, y: 0.6 });
  bat(g, 0, b.x, b.y); run(g, SPB + 2 * DT);
  assert.equal(g.balls.length, MAX_BALLS, 'three is the most in this stage');
});

test('alone the extra balls come a little slower', () => {
  players(1);
  const g = keepItUp.create(1);
  g.streak = BALL_EVERY;
  run(g, SPB + 2 * DT);
  assert.equal(g.balls.length, 1, 'not yet at 10');
  g.streak = Math.round(BALL_EVERY * ALONE_SLOWER);
  run(g, SPB + 2 * DT);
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
    const b = ball(g); put(b, { x: 0.5, y: 0.6 });
    bat(g, i, b.x, b.y);
    assert.equal(g.score[i], 1, `player ${i + 1} batted it`);
    assert.ok(b.vy < 0);
  }
  assert.equal(g.streak, 3);
});

/* ---------- free hitting: no locks, no gaps (the owner, 2026-12-01) ---------- */
test('anyone can hit any ball whenever: the same player can hit the same ball twice in a row, and again and again', () => {
  for (const n of [1, 2, 4]){
    players(n);
    const g = keepItUp.create(n);
    run(g, 0.5);
    const b = ball(g); put(b, { x: 0.5, y: 0.6 });
    bat(g, 0, b.x, b.y);
    assert.equal(g.score[0], 1);
    /* it is still on its way up, above their chest: the same player's hand on it counts (once the touch is over) */
    for (let k = 2; k <= 6; k++){
      put(b, { x: 0.5, y: 0.5, vy: k % 2 ? 0.3 : -0.3 });
      bat(g, 0, b.x, b.y);
      assert.equal(g.score[0], k, `${n} here: hit ${k} by the same player in a row`);
    }
    assert.equal(g.streak, 6);
  }
});

test('no gap between one player\'s hits on different balls: a rain of balls can be batted as fast as the hands reach them', () => {
  players(2);
  const g = keepItUp.create(2);
  run(g, 1);
  g.balls.push(g._ball('big', 0.5, 0.6));
  const [a, c] = g.balls; put(a, { x: 0.4, y: 0.6 }); put(c, { x: 0.4, y: 0.6 });
  const h = pose.players[0].hands.right;
  Object.assign(h, { x: 0.4, y: 0.6, vx: 0, vy: -0.8, speed: 0.8 });
  g.step(DT, W, H);
  assert.equal(g.score[0], 2, 'both balls, in the same moment');
});

test('one touch is one hit: a hand passing through a ball counts once, not every frame', () => {
  players(2);
  const g = keepItUp.create(2);
  run(g, 0.5);
  const b = ball(g); put(b, { x: 0.5, y: 0.6 });
  const h = pose.players[0].hands.right;
  Object.assign(h, { x: 0.5, y: 0.6, vx: 0, vy: -0.8, speed: 0.8 });
  g.step(DT, W, H);
  assert.equal(g.score[0], 1);
  /* the hand stays on the ball's spot, moving, for a quarter of a second (the touch): still the one hit */
  for (let t = 0; t < COOL - 2 * DT; t += DT){ Object.assign(h, { x: b.x, y: b.y, vx: 0, vy: -0.8, speed: 0.8 }); g.step(DT, W, H); }
  assert.equal(g.score[0], 1, 'a single touch');
  assert.ok(COOL > 0 && COOL < 0.5);
  Object.assign(h, { x: 0.9, y: 0.2, vx: 0, vy: 0, speed: 0 });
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

/* ---------- fair shares (playtest 2026-12-11: grown-ups outscored children about 5 to 1) ---------- */
/* a grown-up (tall, on the left) and a small child (low, on the right), settled */
function family(){
  players(2);
  pose.players[0].centre = { x: 0.3, y: 0.35 };
  pose.players[1].centre = { x: 0.7, y: 0.68 }; pose.players[1].scale = 0.17;     /* (a child is about 60% of a grown-up's size in the picture) */
  const g = keepItUp.create(2);
  run(g, 1);
  return g;
}

test('a ball a grown-up meets above the child\'s reach is only tapped on, so it comes down to the child instead of staying up out of reach', () => {
  const g = family();
  const top = g.reach[1].top, b = ball(g); put(b, { x: 0.3, y: top - 0.15 });
  const h = pose.players[0].hands.right; Object.assign(h, { x: b.x, y: b.y, vx: 0, vy: -0.8, speed: 0.8 });
  g.step(DT, W, H);
  assert.equal(g.score[0], 1, 'it still counts: anyone can bat any ball');
  assert.ok(b.vy < 0 && b.vy >= -TAP - 0.01, 'a tap, not a lift: ' + b.vy);
  /* met at the child's height it goes up as before */
  const c = ball(g); put(c, { x: 0.3, y: top + 0.25, cool: 0 }); g.lastHit[0] = g.t - 5;
  Object.assign(h, { x: c.x, y: c.y, vx: 0, vy: -0.8, speed: 0.8 });
  g.step(DT, W, H);
  assert.ok(c.vy < -0.2, 'a real lift from lower down: ' + c.vy);
});

test('a bat goes toward whoever has had the fewest hits lately, even if they hit one a moment ago', () => {
  const g = family();
  g.recent[0] = 6; g.recent[1] = 1; g.lastHit[1] = g.t - 0.5; g.lastHit[0] = g.t - 0.5;     /* the grown-up has had far more lately */
  const b = ball(g); put(b, { x: 0.3, y: g.reach[1].top + 0.2 });
  const h = pose.players[0].hands.right; Object.assign(h, { x: b.x, y: b.y, vx: 0, vy: -0.8, speed: 0.8 });
  g.step(DT, W, H);
  assert.ok(b.vx > 0.05, 'sent across to the child on the right: ' + b.vx);
});

test('a small child\'s hand meets a ball from a little further away than a grown-up\'s; alone, it is the same reach as ever', () => {
  const near = (g, i) => {
    const b = ball(g); put(b, { x: 0.5, y: 0.6 });
    const d = b.r + REACH * 1.3, h = pose.players[i].hands.right;
    Object.assign(h, { x: b.x - d / (W / H), y: b.y, vx: 0, vy: -0.8, speed: 0.8 });
    g.step(DT, W, H);
    Object.assign(h, { x: 0.9, y: 0.2, vx: 0, vy: 0, speed: 0 });
    return g.score[i];
  };
  assert.equal(near(family(), 1), 1, 'the child reaches it');
  assert.equal(near(family(), 0), 0, 'the grown-up does not, from as far');
  players(1); pose.players[0].centre = { x: 0.5, y: 0.68 }; pose.players[0].scale = 0.17;
  const one = keepItUp.create(1); run(one, 1);
  assert.equal(near(one, 0), 0, 'a child alone: the usual reach');
});

/* ---------- stage 2: the giant ball ---------- */
test('at 0:26 a huge, slow, floaty ball arrives, and the other balls are few', () => {
  players(2);
  const g = keepItUp.create(2);
  g._add([0, 1]); g._add([0, 1]);                 /* three balls in play before it comes */
  run(g, SPB + 2 * DT);                           /* (they come in on the next beat) */
  assert.equal(g.balls.length, 3);
  run(g, STAGES[1] - 0.2 - g.t);
  assert.ok(!g.balls.some(b => b.kind === 'giant'));
  run(g, 0.5 + SPB);                              /* (it floats in on the beat after 0:26: at most one beat late) */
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
  put(giant, { x: 0.5, y: 0.6, arrive: 0 });
  bat(g, 1, giant.x, giant.y + giant.r * 0.5);
  assert.equal(g.score[1], 1);
  assert.equal(g.j.pops.length, 1, 'a big +1'); assert.equal(g.j.pops[0].text, '+1'); assert.equal(g.j.pops[0].color, PLAYER_COLORS[1], 'in the batter\'s colour');
  assert.ok(giant.y >= 0.1 && giant.y <= GROUND - giant.r + 1e-9);
});

test('the giant ball is slower: it hangs in the air longer than a small one', () => {
  players(1);
  const g = keepItUp.create(1);
  run(g, STAGES[1] + 0.5 + SPB);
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
    if (k % 45 === 0 && b){ put(b, { x: b.x, y: 0.6 }); bat(g, (k / 45) % 2, b.x, b.y); } else g.step(DT, W, H);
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
    const b = ball(g); put(b, { x: 0.5, y: 0.6 });
    for (const x of g.balls) if (x !== b) Object.assign(x, { y: 0.3, vy: -0.2, x: 0.1 });   /* (parked off to the side: the count at the top centre keeps balls below it, so a ball up there would fall onto the hand) */
    g.say.t = SAY_MIN;                                   /* (a banner waits until the last has been read: this test is about the count, so let it show at once) */
    bat(g, n % 2, b.x, b.y);
    if (g.streak === 10 || g.streak === 25 || g.streak === 50) assert.match(g.say.text, new RegExp(`^${g.streak} in a row`));
    for (const x of g.balls) x.cool = 0;
  }
  assert.equal(g.streak, 60);
  assert.equal(g.score[0] + g.score[1], 60); assert.equal(g.score[0], 30);
  assert.equal(g.hud().goal, undefined, 'no goal bar at the top (owner removed it, 2026-12-02)');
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

test('a ball landing never puts up a banner (owner removed "Up we go again!", 2026-12-02)', () => {
  const src = readFileSync(new URL('../src/games/keep-it-up/game.js', import.meta.url), 'utf8');
  assert.ok(!/Up we go again/.test(src));
});

/* ---- the team count: look B, big at the top centre, no "in a row" words, no badge (owner, 2026-12-02) ---- */
/* a canvas that writes down every call (name and arguments); gradients and measurements come back as harmless things */
const recorder = () => {
  const calls = [], f = () => p;
  const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : (...a) => { calls.push([String(k), ...a]); return p; }, set: (t, k, v) => { calls.push(['set:' + String(k), v]); return true; }, apply: () => p });
  return { c: p, calls };
};
const withMedia = (reduced, fn) => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  globalThis.matchMedia = (q) => ({ matches: !!reduced && /reduce/.test(q), media: q, addEventListener(){}, removeEventListener(){} });
  try { return fn(); } finally { if (had) Object.defineProperty(globalThis, 'matchMedia', had); else delete globalThis.matchMedia; }
};
const texts = (calls) => calls.filter(k => k[0] === 'fillText' || k[0] === 'strokeText').map(k => k[1]);

test('the count is drawn big at the top centre, with no "in a row" words, and the bottom-right badge is gone', () => {
  players(2);
  const g = keepItUp.create(2); g.step(DT, W, H);
  g.streak = 23; g.popT = 99;
  const { c, calls } = recorder(); g.draw(c, W, H);
  assert.ok(texts(calls).includes('23'), 'the number is drawn');
  assert.ok(!texts(calls).some(t => /row/i.test(t)), 'no "in a row" text is drawn');
  const at = calls.find(k => k[0] === 'translate' && Math.abs(k[1] - W / 2) < 1 && k[2] < H * 0.25);
  assert.ok(at, 'centred across the top');
  const size = calls.filter(k => k[0] === 'set:font').map(k => parseInt(String(k[1]).match(/(\d+)px/)?.[1] || 0)).sort((a, b) => b - a)[0];
  assert.ok(size >= H * 0.18, `big: ${size}px`);
  assert.equal(g.hud().badge, undefined, 'no badge');
  g.streak = 0; const r = recorder(); g.draw(r.c, W, H);
  assert.ok(!texts(r.calls).includes('0'), 'nothing shown before the first hit or after a ball lands');
});

test('the banner sits just under the count (row passed to the shell), well below the shell\'s own place for it', () => {
  players(2);
  const g = keepItUp.create(2); g.step(DT, W, H);
  const words = g.hud().words, C = gridOf(W, H).C, ws = slot(W, H, 'words');
  assert.ok(words.row > 1.5, `row ${words.row}`);   /* (rows down from the top middle, where the words sit since 0162) */
  const top = ws.cy + words.row * C - C * 0.43;      /* the banner's top edge, in pixels */
  assert.ok(top >= g._countLow(H) * H, 'it starts under the count at its biggest bounce');
});

test('the ceiling keeps every ball below the count, and below the banner while one is up', () => {
  players(2);
  const g = keepItUp.create(2); g.step(DT, W, H);
  const count = g._countLow(H), banner = g._banner(W, H).bottom / H;
  assert.ok(banner > count, `banner ${banner.toFixed(3)} under count ${count.toFixed(3)}`);
  for (const kind of ['small', 'big', 'giant']){
    const b = g._ball(kind, 0.5, 0.5);
    assert.ok(g._ceil(b, W, H) - b.r >= count, `${kind}: its top stays under the count`);
    g.banLow = banner;
    assert.ok(g._ceil(b, W, H) - b.r >= banner, `${kind}: and under the banner`);
    g.banLow = 0; b.x = 0.1;
    assert.ok(g._ceil(b, W, H) - b.r < count, `${kind}: off to the side it may go up beside the count`);
  }
  /* played out: a ball thrown straight up at the centre, banner up, never gets behind either */
  g.say = { icon: 'volleyball', text: '10 in a row! Wow!', t: 0 };
  const b = ball(g); put(b, { x: 0.5, y: 0.7, vy: -1.6 });
  let top = 9, topAfter = 9;
  for (let i = 0; i < 90; i++){
    g.say.t = Math.min(g.say.t, 0.5); b.vx = 0; b.cool = 1; g.step(DT, W, H); top = Math.min(top, b.y - b.r);
    if (i > 20) topAfter = Math.min(topAfter, b.y - b.r);
  }
  assert.ok(top >= count - 0.002, `the ball's top got no higher than ${top.toFixed(3)} (count ends at ${count.toFixed(3)})`);
  assert.ok(topAfter >= banner - 0.002, `with the banner up it stays under it too (${topAfter.toFixed(3)} vs ${banner.toFixed(3)})`);
  /* the banner goes after a few seconds and the ceiling lifts again */
  g.say.t = 10; run(g, 2);
  assert.equal(g.banLow, 0);
});

test('the count pops on every count-up, big with sparkles at a milestone; with reduced motion it stays still', () => {
  for (const reduced of [false, true]){
    players(1);
    const g = withMedia(reduced, () => keepItUp.create(1));
    g.step(DT, W, H); g.streak = 8;
    const look = () => { const r = recorder(); g._count(r.c, W, H); return { k: Math.max(...r.calls.filter(x => x[0] === 'scale').map(x => x[1]), 0), fills: r.calls.filter(x => x[0] === 'fill').length }; };
    const hit = (n) => { const b = ball(g); put(b, { x: 0.5, y: 0.6, cool: 0 }); bat(g, 0, b.x, b.y); assert.equal(g.streak, n); };
    hit(9); g.popT = 0.08; const plain = look();
    g.say.t = 9; hit(10); assert.equal(g.popBig, true, 'ten is a milestone'); g.popT = 0.3; const mile = look();
    if (reduced){ assert.ok(plain.k <= 1.0001 && mile.k <= 1.0001, 'no bounce with reduced motion'); assert.equal(mile.fills, plain.fills, 'no sparkles'); continue; }
    assert.ok(plain.k > 1.02 && plain.k < 1.2, `a small bounce on an ordinary count-up (${plain.k.toFixed(2)})`);
    assert.ok(mile.k > plain.k + 0.05, `a bigger one at a milestone (${mile.k.toFixed(2)})`);
    assert.ok(mile.fills > plain.fills + 6, 'a ring of sparkles');
    g.popT = 5; assert.ok(look().k <= 1.0001, 'it settles');
    g.say.t = 9; hit(11); assert.equal(g.popBig, false);
  }
});
