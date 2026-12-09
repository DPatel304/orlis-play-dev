/* Apple Catch: the team's average lean steers the one basket everyone holds, a catch counts for every holder, nothing is lost,
   the round meets the pacing rules, and every stage draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { timeline, steerOf, basketFor, xFor, ROUND, FINALE, GRASS, BEATS, BIG_AT, DROPS, GOAL, CHEER } from '../src/games/apple-catch.js';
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

test('the basket and its holders are big: one child is 0.4 of the picture tall, four still leave the basket room to travel', () => {
  const one = basketFor(1, W, H), four = basketFor(4, W, H);
  assert.ok(one.h >= 0.38 * H, `one holder ${one.h / H}`);
  assert.ok(four.h >= 0.32 * H, `four holders ${four.h / H}`);
  assert.ok(four.hi - four.lo >= 0.5, `four can still steer across half the picture (${(four.hi - four.lo).toFixed(2)})`);
  assert.ok(one.rim > 0.75 && one.rim < 0.9 && four.rim > 0.75, 'the rim stays low, with the sky above it to see the apples fall');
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

test('more to chase: from early on two or three apples are up at once, and each is in reach of the one before', () => {
  /* the first few seconds: one every 2 s; then every 1.33 s, but never closer than that before the shower */
  for (let k = 1; k < DROPS.length; k++) assert.ok(DROPS[k].at - DROPS[k - 1].at >= (DROPS[k].at <= 8 ? 1.95 : 1.3), 'staggered');
  assert.ok(DROPS.length >= 40, `${DROPS.length} apples before the shower`);
  players(1);
  const g = game.create(1);
  let busy = 0, falling = 0, frames = 0, gaps = [], last = null;
  for (let t = 0; t < 50; t += DT){
    g.step(DT, W, H);
    if (t > 8){ frames++; if (g.items.length >= 2) busy++; if (g.items.filter(a => a.state === 'fall').length >= 2) falling++; }
    /* (an apple is first seen hanging: where it lands is where it starts plus its drift on the way down) */
    for (const a of g.items) if (!a.seen && !a.squirrel && a.kind !== 'big'){
      a.seen = true; const x = a.x + a.vx * (a.at - a.drop);
      if (last) gaps.push([Math.abs(x - last.x), a.at - last.at]);
      last = { x, at: a.at };
    }
  }
  assert.ok(busy / frames > 0.95, `two or more apples up (hanging or falling) ${Math.round(busy / frames * 100)} % of the time`);
  assert.ok(falling / frames > 0.6, `two or more falling ${Math.round(falling / frames * 100)} % of the time`);
  /* where each lands is at most a basket's quick move from the one before (about 0.3 of the picture in 1.3 s) */
  for (const [dx, dt] of gaps) assert.ok(dx <= 0.33 || dt > 3, `a jump of ${dx.toFixed(2)} in ${dt.toFixed(2)} s`);
});

test('the holders cheer on a catch: a hop and a grin, a bigger hop with arms up for a golden one', () => {
  players(2);
  const g = game.create(2);
  run(g, 0.3);
  const drop = (kind) => { const b = g.basket(); g.items.push({ ...g._apple(kind, g.x, g.t + 0.2, { secs: 0.2 }), state: 'fall', y: b.rim - 0.03, vy: 0.3 }); };
  drop('apple'); run(g, 0.2);
  const plain = g.cheerOf(0);
  assert.ok(plain.hop > 0 && !plain.arms, 'a plain apple: a hop, still holding on');
  assert.ok(g.joy[0] > 0, 'and a grin');
  run(g, 1);
  assert.equal(g.cheerOf(0).hop, 0, 'then back down');
  drop('gold'); run(g, 0.3);
  const gold = g.cheerOf(0);
  assert.ok(gold.arms && gold.hop > CHEER.apple.hop, 'a golden one: arms up, a bigger hop');
  drop('apple'); run(g, 0.15);
  assert.ok(g.cheerOf(0).arms, 'a plain apple straight after does not cut the golden cheer short');
});

test('the goal bar: three stars want most of the round caught', () => {
  /* everything that can come down: the drops (the big one 5), the squirrel's three, the shower's (every fourth golden) */
  const shower = Math.ceil((ROUND - 2.5 - FINALE) / 0.7), most = DROPS.length + 4 + 3 + shower + Math.floor(shower / 4) * 2;
  assert.ok(GOAL >= most * 0.55 && GOAL <= most * 0.75, `goal ${GOAL} of about ${most}`);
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
