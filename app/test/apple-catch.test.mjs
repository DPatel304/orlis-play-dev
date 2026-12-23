/* Apple Catch: every child holds their own basket and their own lean steers it across the whole picture (baskets overlap and cross), any
   basket catches any apple and the catch counts for its catcher and the team, nothing pulls an apple into a basket, nothing is lost, the
   round meets the pacing rules, and every stage draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { timeline, steerOf, basketFor, xFor, xOfV, ROUND, FINALE, GRASS, BEATS, BIG_AT, DROPS, GOAL, goalFor, CHEER, CATCH, APPLE_R } from '../src/games/apple-catch/game.js';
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

test('it is a Home game (left LABS 2026-12-15, 0176), read from the whole body (no hand dots)', () => {
  assert.ok(!LABS.some(g => g.id === 'apple-catch'));
  assert.ok(GAMES.some(g => g.id === 'apple-catch'));
  assert.deepEqual(game.moods, ['team']);
  assert.deepEqual(game.moves, ['lean']);
  assert.equal(game.noHands, true);
  assert.ok(!/!/.test(game.name), 'a game name has no "!" (0092)');
});

/* an apple about to come down through the rim of child i's basket, `dx` (share of W) from the basket's middle */
const dropAt = (g, i, kind = 'apple', dx = 0, t = 0.2) => {
  const b = g.basket(i), v = (g.bx[i] + dx - b.lo) / (b.hi - b.lo);
  g.items.push({ ...g._apple(kind, v, g.t + t, { secs: t }, i), state: 'fall', y: b.rim - 0.03, vy: 0.3 });
};

test('a child\'s steer is their own lean, a little stronger so a good lean is all the way over', () => {
  assert.equal(steerOf([1]), 1);
  assert.equal(steerOf([0]), 0);
  assert.equal(steerOf([]), 0);
  assert.ok(steerOf([0.4]) > 0.4 && steerOf([0.4]) < 1);
});

test('no lanes: every basket can reach both edges of the picture, from its own home spot along the bottom', () => {
  for (const n of [1, 2, 3, 4]){
    for (let k = 0; k < n; k++){
      const b = basketFor(n, W, H, k);
      assert.ok(Math.abs(xFor(-1, b) - b.lo) < 1e-9 && Math.abs(xFor(1, b) - b.hi) < 1e-9, 'all the way over: that edge');
      assert.ok(b.lo - b.half >= 0 && b.hi + b.half <= 1, 'still on the picture');
      assert.ok(Math.abs(xFor(0, b) - b.mid) < 1e-9 && Math.abs(b.mid - Math.min(b.hi, Math.max(b.lo, (k + 0.5) / n))) < 1e-9, 'standing straight: home');
    }
  }
});

test('the holders: one child is about a third of the picture tall (zoomed out a little), a little smaller with more; the rim stays low', () => {
  const one = basketFor(1, W, H), four = basketFor(4, W, H);
  assert.ok(one.h >= 0.32 * H && one.h <= 0.36 * H, `one holder ${one.h / H}`);
  assert.ok(four.h >= 0.24 * H && four.h < one.h, `four holders ${four.h / H}`);
  assert.ok(one.rim > 0.75 && one.rim < 0.9 && four.rim > 0.75, 'the rim stays low, with the sky above it to see the apples fall');
});

test('each child\'s lean moves only their own basket, and two can cross over each other', () => {
  players(2, [0.6, -0.6]);
  const g = game.create(2);
  run(g, 1.5);
  assert.deepEqual(g.holders(), [0, 1], 'two children, a basket each');
  const b0 = g.basket(0), b1 = g.basket(1);
  assert.ok(b0.mid < b1.mid, 'child 0 is at home on the left, child 1 on the right');
  assert.ok(Math.abs(g.bx[0] - b0.hi) < 0.02, `child 0 leans right: all the way to the right edge (${g.bx[0].toFixed(3)} vs ${b0.hi.toFixed(3)})`);
  assert.ok(Math.abs(g.bx[1] - b1.lo) < 0.02, 'child 1 leans left: all the way to the left edge');
  assert.ok(g.bx[0] > g.bx[1], 'they have crossed');
  players(2, [0, 0]);
  run(g, 1.5);
  assert.ok(Math.abs(g.bx[0] - b0.mid) < 0.02 && Math.abs(g.bx[1] - b1.mid) < 0.02, 'standing straight: back home');
});

test('every child brings their own apples', () => {
  players(4);
  const g = game.create(4);
  run(g, 20);
  for (const i of [0, 1, 2, 3]) assert.ok(g.items.some(a => a.seat === i), `child ${i} has apples coming`);
});

test('any basket catches any apple: an apple from child 0\'s stream that comes down over child 1\'s basket is child 1\'s catch', () => {
  players(2);
  const g = game.create(2);
  run(g, 0.3);
  g.items = [];
  const b = g.basket(0), v = (g.bx[1] - b.lo) / (b.hi - b.lo);
  g.items.push({ ...g._apple('apple', v, g.t + 0.2, { secs: 0.2 }, 0), state: 'fall', y: b.rim - 0.03, vy: 0.3 });
  run(g, 0.4);
  assert.deepEqual([g.score[0], g.score[1]], [0, 1]);
});

test('two baskets under one apple: both children catch it', () => {
  players(2, [0.6, -0.6]);
  const g = game.create(2);
  run(g, 0.7);                                   /* (on their way past each other) */
  for (const i of [0, 1]) g.bx[i] = 0.5;
  g.items = [];
  const b = g.basket(0);
  g.items.push({ ...g._apple('apple', (0.5 - b.lo) / (b.hi - b.lo), g.t + 0.05, { secs: 0.05 }, 0), state: 'fall', y: b.rim - 0.005, vy: 0.3 });
  g._move(DT, W, H);
  assert.deepEqual([g.score[0], g.score[1]], [1, 1]);
  assert.equal(g.total, 2);
  assert.ok(g.inBasket[0].length === 1 && g.inBasket[1].length === 1, 'an apple in each basket');
});

test('an apple that falls into a child\'s basket counts for that child and the team', () => {
  players(3);
  const g = game.create(3);
  run(g, 0.2);
  g.items = [];
  dropAt(g, 1);
  run(g, 0.4);
  assert.equal(g.total, 1);
  assert.deepEqual([g.score[0], g.score[1], g.score[2]], [0, 1, 0]);
  assert.equal(g.teamTotal(), g.caught, 'the stand counts apples, like the line (the playtest, 2026-12-16)');
  assert.match(g.summary(3), /caught 1 apple\b/);
  assert.equal(g.winner(), null, 'one team: nobody beats anybody');
  assert.ok(g.tally().every(r => r.quiet), 'no per-child numbers on the stands');
  assert.equal(g.hud().goal, undefined, 'no goal bar (the owner, 2026-12-11: it didn\'t make sense here)');
});

test('no magnet: an apple has to come down over the basket; one just past its edge is missed', () => {
  players(1);
  const g = game.create(1);
  run(g, 0.3);
  g.items = [];
  const b = g.basket(0), r = APPLE_R * H / W;
  dropAt(g, 0, 'apple', b.half * CATCH.mouth - r * 0.2);
  run(g, 0.3);
  assert.equal(g.total, 1, 'just inside the mouth: caught');
  dropAt(g, 0, 'apple', b.half + r * 0.7, 0.4);
  run(g, 1.5);
  assert.equal(g.total, 1, 'past the edge: missed (it used to be pulled in)');
  assert.ok(g.rolling.length >= 1, 'it rolls away');
});

test('an apple that misses lands softly and rolls away: nothing is taken away', () => {
  players(1);
  const g = game.create(1);
  run(g, 0.2);
  g.total = 4;
  g.items.push({ ...g._apple('apple', g.bx[0] > 0.5 ? 0 : 1, g.t + 0.2, {}, 0), state: 'fall', y: GRASS - 0.02, vy: 0.3 });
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
    const b = g.basket(0), want = Math.max(-1, Math.min(1, (g.aim(0) - (b.lo + b.hi) / 2) / ((b.hi - b.lo) / 2)));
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
      a.seen = true; const x = xOfV(a.v + a.dv * (a.at - a.drop), g.basket(0));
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
  g.items = [];
  const drop = (kind) => dropAt(g, 0, kind);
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

test('the goal bar: three stars want most of each child\'s round caught', () => {
  /* everything that can come down in a lane: the drops (the big one 5), the squirrel's three, the shower's (every fourth golden) */
  const shower = Math.ceil((ROUND - 2.5 - FINALE) / 0.7), most = DROPS.length + 4 + 3 + shower + Math.floor(shower / 4) * 2;
  for (const n of [1, 2, 3, 4]){ const g = goalFor(n) / n; assert.ok(g >= most * 0.4 && g <= most * 0.9, `goal ${g} a child of about ${most} (${n})`); }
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
    assert.ok(g.hud().score);
  }
});

test('behind How to play it is already the opening picture: every child at their size and in their place, on any screen, and nothing jumps on GO (the owner, 2026-12-23)', () => {
  pose.players.forEach((p, i) => { p.present = i < 2; p.centre = { x: i ? 0.3 : 0.7, y: 0.5 }; });
  const g = game.create(2), at = () => g.holders().map(i => ({ i, x: Math.round(g.bx[i] * 100), h: g.basket(i).h }));
  g.startStep(1 / 60, 1280, 720);
  const before = at();
  assert.deepEqual(before.map(q => q.i), [1, 0], 'left to right as they stand');
  assert.equal(before[0].h, basketFor(2, 1280, 720).h);
  g.step(1 / 60, 1280, 720);
  assert.deepEqual(at(), before);
  assert.equal(g.card, undefined, 'no move card in play');
  pose.players.forEach(p => { p.present = false; });
});
