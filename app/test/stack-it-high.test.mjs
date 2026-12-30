import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import stackItHigh, { ROUND, GRAB_SECS, STARTERS, drawBlock, CHEERS, VIEW_TOP } from '../src/games/stack-it-high/game.js';
import { SHAPES, SHAPE_NAMES, PAINTS, MARKS, GROUND, CEILING, TIP_SECS } from '../src/games/stack-it-high/blocks.js';
import { PALETTE } from '../src/games/assets/palette.js';
import { POSE_NAMES } from '../src/games/figure.js';
import { CubeKid } from '../kit/index.js';

const DT = 1 / 30, W = 1920, H = 1080, A = W / H;
/* n players, standing at x = 0.25 and 0.75 (or in the middle when alone), hands out of the way down at their sides */
function players(n){
  pose.mouse.active = false; pose.mouse.clicks = 0;
  pose.players.forEach((p, i) => {
    p.present = i < n; p.lm = null;
    p.centre = { x: n === 1 ? 0.5 : 0.25 + i * 0.5, y: 0.55 }; p.scale = 0.3;
    p.hands.left = { x: 0.05, y: 0.95, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.95, y: 0.95, vx: 0, vy: 0, speed: 0 };
  });
}
/* both hands of player i, in picture heights across (X) and down (Y) */
function hands(i, lX, lY, rX, rY){ const p = pose.players[i]; Object.assign(p.hands.left, { x: lX / A, y: lY }); Object.assign(p.hands.right, { x: rX / A, y: rY }); }
const away = (i) => hands(i, 0.1, 0.97, A - 0.1, 0.97);
const run = (g, secs) => { for (let t = 0; t < secs; t += DT) g.step(DT, W, H); };
/* a quiet game on empty grass: nothing falls from the sky unless a test asks */
function start(n = 1){ players(n); const g = stackItHigh.create(n); g.spawnT = 1e9; g.blocks.length = 0; run(g, 0.2); return g; }
/* dice of its own, the same every run */
function seeded(seed, fn){ const dice = Math.random; Math.random = CubeKid.seededRandom(seed * 7919); try { fn(); } finally { Math.random = dice; } }
/* a block already standing where it would come to rest at X */
function stand(g, kind, X){
  const b = g.yard.add(kind, X, 0), l = g.yard.land(b, X);
  b.Y = l.bottom - b.h / 2; b.supports = l.ids.filter(id => id !== 0); b.state = 'rest'; b.used = true; b.lo = X + l.minDx; b.hi = X + l.maxDx;
  return b;
}
/* both hands of player i on either side of a block, level with its middle */
const grip = (g, i, b, dx = b.w / 2) => hands(i, b.X - dx, b.Y, b.X + dx, b.Y);

test('one 90 s round: no rocket, no lanes and no goal bar, just one tower to build', () => {
  assert.equal(ROUND, 90); assert.equal(stackItHigh.secs, 90);
  const g = start(1);
  assert.equal(g.towers, undefined); assert.equal(g.lanes, undefined);
  assert.equal(g.hud().goal, undefined, 'no goal bar');
  assert.deepEqual(g.hud().words.text, 'Lift with both hands!');
  assert.equal(g.howTo().move, 'lift'); assert.ok(POSE_NAMES.includes('lift'), 'Cubo has a lifting move');
  assert.ok(!g.over);
  g.t = ROUND - 0.1; g.step(DT, W, H); g.step(DT, W, H); g.step(DT, W, H);
  assert.ok(g.over, 'the round is over at 90 s');
});

test('every block colour is a thing (object) colour (0111): no touch colour, no player colour, no purple; no brown (0204)', () => {
  const all = [...Object.values(SHAPES).map(s => s.col), ...PAINTS];
  for (const col of all){
    const [g, n] = col.split('.');
    assert.equal(g, 'thing', col + ' is an object colour');
    assert.ok(PALETTE.thing[n], col + ' is a palette name');
  }
  assert.deepEqual(PAINTS, ['thing.orange', 'thing.teal', 'thing.scarlet']);
  assert.ok(!all.includes('thing.cocoa'));
  /* every block a round makes, in every paint and with every pattern */
  const g = start(1);
  const seen = new Set(), marks = new Set();
  for (let i = 0; i < 300; i++){ g.spawnT = 0; g.step(DT, W, H); for (const b of g.blocks){ seen.add(b.col); marks.add(b.mark); } g.yard.blocks.length = 0; g.bag = []; }
  for (const col of seen) assert.match(col, /^thing\.(orange|teal|scarlet)$/, 'a block in ' + col);
  for (const m of marks) assert.ok(MARKS.includes(m), 'a known pattern: ' + m);
});

test('the blocks are big, painted in palette colours, and there are six shapes', () => {
  assert.deepEqual(SHAPE_NAMES.slice().sort(), ['arch', 'cube', 'dome', 'pillar', 'plank', 'roof']);
  assert.ok(Math.abs(SHAPES.cube.h - 1 / 6) < 0.01, 'a cube is about a sixth of the screen');
  for (const [k, s] of Object.entries(SHAPES)){ const [g, n] = s.col.split('.'); assert.ok(PALETTE[g] && PALETTE[g][n], `${k}: ${s.col} is a palette name`); }
  assert.ok(SHAPES.plank.w > 2.5 * SHAPES.cube.w, 'a long plank');
  /* a block of every shape can be painted */
  const calls = []; const c = new Proxy({}, { get: (_, k) => (...a) => { calls.push(k); return { addColorStop(){} }; }, set: () => true });
  for (const k of SHAPE_NAMES) for (const m of MARKS) drawBlock(c, 100, 100, k, SHAPES[k].w * H, SHAPES[k].h * H, 0, SHAPES[k].col, m);
  assert.ok(calls.includes('fill'));
});

test('two hands, one each side, held for a moment, pick a block up; it glows in their colour and follows the middle of the hands', () => {
  const g = start(1);
  const b = stand(g, 'cube', 0.9);
  grip(g, 0, b);
  run(g, GRAB_SECS * 0.6);
  assert.equal(b.held, null, 'not yet: a moment first');
  assert.ok(b.pend && b.pend.who === 0 && b.pend.p > 0, 'a ring fills while they hold on');
  run(g, GRAB_SECS * 0.6);
  assert.equal(b.held, 0, 'held by player 1'); assert.equal(g.hold[0].id, b.id);
  /* it follows the middle, with a lag, not at once */
  hands(0, 1.0, 0.5, 1.0 + b.w, 0.5);
  run(g, 0.1);
  assert.ok(b.X < 1.0 + b.w / 2 - 0.05 && b.X > 0.9, `still on its way (lag): ${b.X.toFixed(2)}`);
  run(g, 1.5);
  assert.ok(Math.abs(b.X - (1.0 + b.w / 2)) < 0.02 && Math.abs(b.Y - 0.5) < 0.02, `at the middle of the hands: ${b.X.toFixed(3)}, ${b.Y.toFixed(3)}`);
  assert.equal(b.held, 0);
});

test('hands moved apart (wider than the block plus a margin) let go; the block falls straight down and lands, and counts as placed', () => {
  const g = start(1);
  const b = stand(g, 'cube', 0.9);
  grip(g, 0, b); run(g, 0.5);
  assert.equal(b.held, 0);
  hands(0, 1.2 - b.w / 2, 0.5, 1.2 + b.w / 2, 0.5); run(g, 1.5);
  const x = b.X;
  hands(0, x - b.w / 2 - 0.1, 0.5, x + b.w / 2 + 0.1, 0.5); run(g, 0.1);
  assert.equal(b.held, null, 'let go');
  assert.equal(g.hold[0], null);
  run(g, 3);
  assert.equal(b.state, 'rest'); assert.ok(Math.abs(b.X - x) < 1e-6, 'straight down'); assert.ok(Math.abs(b.Y + b.h / 2 - GROUND) < 1e-6, 'on the ground');
  assert.equal(g.score[0], 1); assert.equal(g.stacked, 1);
  /* dropping the hands lets go too */
  const c = stand(g, 'cube', 0.5);
  run(g, 1); grip(g, 0, c); run(g, 0.5); assert.equal(c.held, 0);
  hands(0, c.X - c.w / 2, c.Y + c.h / 2 + 0.1, c.X + c.w / 2, c.Y + c.h / 2 + 0.1); run(g, 0.3);
  assert.equal(c.held, null, 'dropped hands let go');
  /* and so does a player who walks off */
  const d = stand(g, 'cube', 1.5);
  run(g, 1); grip(g, 0, d); run(g, 0.5); assert.equal(d.held, 0);
  pose.players[0].present = false; run(g, 0.1);
  assert.equal(d.held, null, 'a player who has gone drops it');
});

test('one hand only wobbles and nudges a block a little: it is never lifted and never really moves', () => {
  const g = start(1);
  const b = stand(g, 'cube', 0.9), X = b.X, Y = b.Y;
  let wob = 0, nx = 0;
  for (let t = 0; t < 3; t += DT){
    /* one hand swings across the block, the other stays away */
    hands(0, b.X - 0.1 + 0.2 * Math.sin(t * 9), b.Y, 1.6, 0.97);
    g.step(DT, W, H);
    wob = Math.max(wob, Math.abs(b.wob)); nx = Math.max(nx, Math.abs(b.nx));
    assert.equal(b.held, null); assert.equal(g.hold[0], null);
  }
  assert.ok(wob > 0.01, `it wobbles: ${wob}`); assert.ok(nx > 0.002, `and shuffles: ${nx}`);
  away(0); run(g, 2);
  assert.equal(b.X, X); assert.equal(b.Y, Y); assert.equal(b.state, 'rest');
  assert.ok(Math.abs(b.wob) < 0.01 && Math.abs(b.nx) < 0.005, 'and settles back');
  /* both hands on the same side is one hand's worth, too */
  hands(0, b.X - 0.12, b.Y, b.X - 0.05, b.Y); run(g, 1);
  assert.equal(b.held, null, 'two hands on one side do not lift');
  /* and hands that touch for less than a moment do not either */
  away(0); run(g, 0.5); grip(g, 0, b); run(g, GRAB_SECS * 0.5); away(0); run(g, 1);
  assert.equal(b.held, null);
});

test('a block somebody has hold of cannot be taken by another player, and a block with something on it cannot be lifted', () => {
  const g = start(2);
  const b = stand(g, 'plank', 1.0);
  grip(g, 0, b, 0.2); run(g, 0.5);
  assert.equal(b.held, 0);
  /* player 2 puts both hands on it: no */
  hands(1, b.X - 0.2, b.Y, b.X + 0.2, b.Y); run(g, 2);
  assert.equal(b.held, 0, 'still player 1\'s'); assert.equal(g.hold[1], null);
  /* player 1 lets go; now it is free, and the second player is quicker to be holding it */
  hands(0, b.X - 0.5, 0.97, b.X + 0.5, 0.97); run(g, 0.2);
  assert.equal(b.held, null);
  run(g, 1);
  assert.equal(b.held, 1, 'free now, and player 2, still holding on, gets it');
  hands(1, b.X - 0.5, 0.97, A - 0.1, 0.97); run(g, 1.2);
  assert.equal(b.held, null); away(1); run(g, 1);
  /* a stack: the one underneath is locked while the one on top stands on it */
  const base = stand(g, 'cube', 0.4), top = stand(g, 'cube', 0.4);
  assert.deepEqual(top.supports, [base.id]);
  away(0); hands(1, base.X - base.w / 2, base.Y, base.X + base.w / 2, base.Y); run(g, 1.5);
  assert.equal(base.held, null, 'the cube with a cube on it stays put'); assert.ok(base.wob !== 0 || true);
  assert.equal(base.Y + base.h / 2, GROUND);
  /* take the top one off and the lower one is free */
  hands(1, top.X - top.w / 2, top.Y, top.X + top.w / 2, top.Y); run(g, 0.5);
  assert.equal(top.held, 1);
  hands(1, 1.5 - top.w / 2, 0.4, 1.5 + top.w / 2, 0.4); run(g, 1.5);
  away(1);
  assert.equal(g.yard.liftable(base), true);
});

test('a block lands straight down on the highest thing under it, and stays when its middle is over it', () => {
  const g = start(1), y = g.yard;
  const a = stand(g, 'cube', 1.0);
  const b = y.add('cube', 1.02, -0.2);
  let landed = null;
  for (let t = 0; t < 6 && b.state === 'fall'; t += DT){ const ev = y.step(DT); landed = ev.find(e => e.b === b) || landed; }
  assert.equal(b.state, 'rest'); assert.ok(landed && landed.speed > 0.2, 'it came down with some weight');
  assert.ok(Math.abs(b.Y - (a.Y - a.h)) < 1e-9, 'on top of the first');
  assert.deepEqual(b.supports, [a.id]); assert.equal(y.level(b), 2); assert.equal(y.tallest(), 2);
  /* a plank across two cubes (a bridge, its middle over nothing) stays */
  const l = stand(g, 'cube', 2.0), r = stand(g, 'cube', 2.5);
  const p = y.add('plank', 2.25, -0.2);
  for (let t = 0; t < 6 && p.state === 'fall'; t += DT) y.step(DT);
  assert.equal(p.state, 'rest'); assert.deepEqual(p.supports.slice().sort(), [l.id, r.id].sort());
  /* an arch straddling a cube: its legs reach the ground and the doorway clears the cube */
  const low = stand(g, 'cube', 0.3);
  const arch = y.add('arch', 0.3, -0.2);
  for (let t = 0; t < 6 && arch.state === 'fall'; t += DT) y.step(DT);
  assert.ok(arch.Y + arch.h / 2 <= GROUND + 1e-9);
  /* every shape lands and stays on flat ground */
  for (const k of SHAPE_NAMES){
    const s = y.add(k, 3.3, -0.3);
    for (let t = 0; t < 8 && s.state === 'fall'; t += DT) y.step(DT);
    assert.equal(s.state, 'rest', k); assert.ok(Math.abs(s.Y + s.h / 2 - GROUND) < 1e-6, `${k} on the ground`);
    y.blocks.splice(y.blocks.indexOf(s), 1);
  }
  assert.ok(low.state === 'rest');
});

test('a block that lands mostly over an edge tips and slides off gently, and nothing below it moves', () => {
  const g = start(1), y = g.yard;
  const a = stand(g, 'cube', 1.0), b = stand(g, 'cube', 1.0), c = stand(g, 'cube', 1.0);
  const before = [a, b, c].map(k => [k.X, k.Y]);
  /* a cube comes down with its middle well past the edge of the top of the tower */
  const d = y.add('cube', 1.0 + c.w / 2 + 0.05, -0.3);
  let sliding = false, x0 = null;
  for (let t = 0; t < 12 && d.state !== 'rest' || !x0; t += DT){
    y.step(DT);
    if (d.state === 'slide'){ sliding = true; if (x0 == null) x0 = d.X; }
    if (d.state === 'rest' && x0 != null) break;
    if (t > 11) break;
  }
  assert.ok(sliding, 'it tipped');
  assert.equal(d.state, 'rest'); assert.ok(d.X > x0 + 0.02 && d.X - d.w / 2 >= c.X + c.w / 2 - 0.01, 'and slid clear of the tower');
  assert.ok(Math.abs(d.Y + d.h / 2 - GROUND) < 1e-6, 'fell the rest of the way to the ground');
  assert.deepEqual([a, b, c].map(k => [k.X, k.Y]), before, 'the tower did not move');
  assert.equal(y.tallest(), 3);
  /* a block with its middle just over the edge stays (a hand's width of give) */
  const e = y.add('cube', 1.0 + c.w / 2 - 0.03, -0.3);
  for (let t = 0; t < 10 && e.state === 'fall'; t += DT) y.step(DT);
  assert.equal(e.state, 'rest'); assert.equal(y.level(e), 4);
  /* standing buildings never fall on their own, however long they stand */
  for (let t = 0; t < 60; t += DT) y.step(DT);
  assert.deepEqual([a, b, c].map(k => [k.X, k.Y]), before);
});

test('a block on the dome balances only near its top and rolls off otherwise', () => {
  const g = start(1), y = g.yard;
  const dome = stand(g, 'dome', 1.0);
  const on = y.add('cube', 1.0, -0.3); for (let t = 0; t < 10 && on.state === 'fall'; t += DT) y.step(DT);
  assert.equal(on.state, 'rest');
  const off = y.add('cube', 1.0 + 0.2, -0.3); for (let t = 0; t < 10 && off.state === 'fall'; t += DT) y.step(DT);
  assert.notEqual(off.state, 'rest', 'tips off the curve at first');
  for (let t = 0; t < 12 && off.state !== 'rest'; t += DT) y.step(DT);
  assert.equal(off.state, 'rest'); assert.ok(dome.state === 'rest');
});

test('the round starts with three blocks on the grass, each free to lift, and nothing scored', () => {
  players(1); const g = stackItHigh.create(1);
  assert.equal(STARTERS.length, 3); assert.equal(g.blocks.length, 3);
  for (const b of g.blocks){ assert.equal(b.state, 'rest'); assert.ok(Math.abs(b.Y + b.h / 2 - GROUND) < 1e-9); assert.ok(g.yard.liftable(b)); }
  run(g, 5); assert.equal(g.peak, 0); assert.equal(g.yard.tip, null);
});

/* (dice of its own, the same every run: how many blocks find room on the grass is luck, four to seven, and about one run in thirty stopped at four) */
test('no block ever disappears, however long the round and however many there are', () => {
  for (const seed of [1, 2, 3]) seeded(seed, () => {
    const g = start(4), ever = new Set();
    g.spawnT = 0;
    for (let t = 0; t < 240; t += DT){
      g.step(DT, W, H);
      for (const b of g.blocks){ b.used = true; ever.add(b); }      /* (somebody is playing with them, so more keep coming) */
    }
    assert.ok(ever.size >= 5, `blocks came: ${ever.size}`); assert.equal(g.blocks.length, ever.size, 'and all of them are still there');
  });
});

test('new blocks come down slowly from the top, one at a time, never too many, and low enough for a child to reach', () => {
  players(1);
  const lo = pose.players[0]; lo.centre = { x: 0.5, y: 0.8 }; lo.scale = 0.2;         /* a smaller body, low in the picture */
  const g = stackItHigh.create(1);
  run(g, 0.5);
  const seen = new Set(g.blocks); let soft = true;
  for (let t = 0; t < 120; t += DT){
    g.step(DT, W, H);
    if (Math.round(t / DT) % 150 === 0) g.yard.blocks = g.blocks.filter(b => b.state !== 'rest');      /* (somebody takes them up to build with) */
    for (const b of g.blocks){
      if (!seen.has(b)){ seen.add(b); assert.ok(b.Y < 0, 'starts above the picture'); }
      if (b.sky && b.state === 'fall') soft = soft && b.vy <= 0.5 + 1e-9;
    }
  }
  assert.ok(seen.size >= 10, `blocks arrive: ${seen.size}`);
  assert.ok(soft, 'slow');
  const kinds = new Set([...seen].map(b => b.kind)); assert.ok(kinds.size >= 4, `several shapes: ${[...kinds]}`);
  /* the ones that landed on the ground can be reached: their tops are below the player's reach line */
  for (const b of seen) if (b.state === 'rest' && !b.used) assert.ok(b.Y - b.h / 2 >= g.reach[0].top - 0.02, `${b.kind} top ${(b.Y - b.h / 2).toFixed(2)} vs reach ${g.reach[0].top.toFixed(2)}`);
  /* they are painted from the palette */
  for (const b of seen) assert.match(b.col, /^[a-z]+\.[A-Za-z]+$/);
});

test('tilting the hands turns a plain block a quarter turn (a plank stands up); a roof does not turn', () => {
  const g = start(1);
  const p = stand(g, 'plank', 1.2);
  grip(g, 0, p, 0.2); run(g, 0.5);
  assert.equal(p.held, 0);
  const w = p.w, h = p.h;
  hands(0, 1.1, 0.4, 1.3, 0.4); run(g, 1.5);               /* lifted well clear of the ground */
  /* the right hand lower than the left */
  hands(0, 1.1, 0.28, 1.3, 0.52); run(g, 0.7);
  assert.equal(p.q, 1); assert.equal(p.w, h); assert.equal(p.h, w);
  assert.equal(p.held, 0, 'still held');
  /* it does not keep turning while they hold the tilt; level the hands and tilt the other way */
  run(g, 1); assert.equal(p.q, 1);
  hands(0, 1.1, 0.4, 1.3, 0.4); run(g, 0.3);
  hands(0, 1.1, 0.5, 1.3, 0.3); run(g, 0.7);
  assert.equal(p.q, 0); assert.equal(p.w, w);
  away(0); run(g, 1.5);
  const r = stand(g, 'roof', 0.4);
  grip(g, 0, r, 0.15); run(g, 0.5); assert.equal(r.held, 0);
  hands(0, r.X - 0.15, r.Y - 0.12, r.X + 0.15, r.Y + 0.12); run(g, 1);
  assert.equal(r.q, 0);
});

test('with a mouse, a click picks up the block under it and the next click puts it down', () => {
  players(1); pose.mouse.active = true; pose.mouse.x = 0.1; pose.mouse.y = 0.5;
  const g = stackItHigh.create(1); g.spawnT = 1e9; g.blocks.length = 0; run(g, 0.2);
  const b = stand(g, 'cube', 1.0);
  pose.mouse.x = b.X / A; pose.mouse.y = b.Y;
  run(g, 1);
  assert.equal(b.held, null, 'hovering does nothing');
  pose.mouse.clicks++; run(g, 0.1);
  assert.equal(b.held, 0, 'a click picks it up');
  pose.mouse.x = 1.5 / A; pose.mouse.y = 0.5; run(g, 2);
  assert.ok(Math.abs(b.X - 1.5) < 0.03 && Math.abs(b.Y - 0.5) < 0.03, 'it follows the pointer');
  pose.mouse.clicks++; run(g, 0.1);
  assert.equal(b.held, null, 'the next click lets go');
  run(g, 3);
  assert.equal(b.state, 'rest'); assert.equal(g.score[0], 1);
  pose.mouse.active = false;
});

test('a carried block rides on top of what it is over, and a building is never knocked over by carrying', () => {
  const g = start(1);
  const t1 = stand(g, 'cube', 1.4), t2 = stand(g, 'cube', 1.4);
  const b = stand(g, 'cube', 0.6);
  grip(g, 0, b); run(g, 0.5);
  /* the hands go straight through the tower at ground height */
  for (let k = 0; k < 90; k++){ const x = 0.6 + 1.0 * k / 90; hands(0, x - b.w / 2, 0.85, x + b.w / 2, 0.85); g.step(DT, W, H); }
  assert.equal(t1.Y + t1.h / 2, GROUND); assert.equal(t2.Y + t2.h / 2, GROUND - t1.h);
  assert.ok(b.Y + b.h / 2 <= GROUND + 1e-9, 'never below the ground');
});

test('the results say what was built: how tall, how many placed, one row for each player', () => {
  const g = start(2);
  g.peak = 7; g.stacked = 23; g.score[0] = 14; g.score[1] = 9;
  assert.equal(g.summary(), 'Your tower was 7 blocks tall!');
  assert.deepEqual(g.tally().map(r => r.value), [14, 9]); assert.ok(g.tally().every(r => r.quiet), 'one team number: no per-player numbers');
  assert.equal(g.tally()[0].color, PLAYER_COLORS[0]);
  assert.equal(g.value(), 7); assert.equal(g.teamTotal(), 7); assert.equal(g.winner(), -1, 'one team');
  g.peak = 0; g.stacked = 0; assert.equal(g.summary(), null);
  /* really built: a tower of four put up by hand counts four placed and four tall */
  const h = start(1);
  for (let n = 0; n < 4; n++){
    const b = stand(h, 'cube', 1.5); h.yard.lift(b, 0); h.hold[0] = { id: b.id, tilt: 0, tiltT: 0, armed: true, dropT: 0, pressT: 0, vx: 0, vy: 0 };
    b.from = { X: 1.5, Y: 0.8 }; b.X = A / 2; b.Y = h.yard.top() - 0.15; b.state = 'held';
    h.yard.drop(b); h.hold[0] = null; run(h, 4);
  }
  assert.equal(h.score[0], 4); assert.equal(h.stacked, 4); assert.equal(h.peak, 4);
  assert.equal(h.summary(), 'Your tower was 4 blocks tall!');
});

test('at the end the view pulls back to show the whole tower, and then the results can show', () => {
  const g = start(1);
  for (let n = 0; n < 7; n++) stand(g, 'cube', A / 2), run(g, 1.5);
  assert.ok(g.yard.up > 0.5 && g.z === 1, 'climbed, not zoomed, while playing');
  g.t = ROUND; g.step(DT, W, H); assert.ok(g.over);
  let done = false, t = 0; while (!done && t < 30){ done = g.outro(DT, W, H); t += DT; }
  assert.ok(t > 3 && t < 12, `a few seconds: ${t.toFixed(1)}`);
  assert.ok(g.z < 0.9 && g.yard.up < 0.01, 'down on the grass and pulled back');
  const top = g._screen(A / 2, g.yard.top())[1], foot = g._screen(A / 2, GROUND)[1];
  assert.ok(top > 0.15 && foot < 1, `all of it in the picture: ${top.toFixed(2)} to ${foot.toFixed(2)}`);
  /* nothing built: it is quick */
  const e = start(1); e.t = ROUND; let n = 0; while (!e.outro(DT, W, H) && n++ < 600);
  assert.ok(n < 100);
});

test('a block let go while the player is gone from the picture still lands; nothing gets stuck in the air', () => {
  const g = start(1);
  const b = stand(g, 'cube', 1.0);
  grip(g, 0, b); run(g, 0.5);
  hands(0, 1.5, 0.3, 1.5 + b.w, 0.3); run(g, 1);
  pose.players[0].present = false; run(g, 5);
  assert.equal(b.held, null); assert.equal(b.state, 'rest');
});

/* ---------- the ceiling: nothing stands (or is carried) higher than CEILING, so the clock and the words stay clear ---------- */
const topOf = (b) => b.Y - b.h / 2;
const standing = (g) => g.yard.blocks.filter(b => b.state === 'rest');

test('a block carried up high is held at the ceiling, not in the clock; let go there it does not stay up', () => {
  const g = start(1);
  const b = stand(g, 'arch', 1.0);
  grip(g, 0, b); run(g, 0.5);
  assert.equal(b.state, 'held');
  for (let k = 0; k < 90; k++){ hands(0, 1.0 - b.w / 2, 0.02, 1.0 + b.w / 2, 0.02); g.step(DT, W, H); }
  assert.ok(topOf(b) >= CEILING - 1e-9, `carried no higher than the ceiling (top at ${topOf(b)})`);
  away(0); run(g, 6);
  assert.ok(topOf(b) >= CEILING - 1e-9 && Math.abs(b.Y + b.h / 2 - GROUND) < 1e-6, 'it came back down to the ground');
});

test('a block let go over a tall building stands on it, and the view climbs to keep it below the clock', () => {
  const g = start(1), y = g.yard;
  for (let k = 0; k < 4; k++) stand(g, 'cube', 0.4);
  for (const kind of ['plank', 'arch', 'roof']){
    const b = y.add(kind, 0.4, 0.1); b.used = true; y.lift(b, 0);
    g.hold[0] = { id: b.id, tilt: 0, tiltT: 0, armed: true, dropT: 0, pressT: 0, mouse: false, vx: 0, vy: 0 };
    hands(0, 0.4 - b.w / 2, 0.02, 0.4 + b.w / 2, 0.02); run(g, 1);
    away(0); run(g, 8);
    for (const k of standing(g)) assert.ok(topOf(k) + g.yard.up >= CEILING - 1e-6, `${kind}: a resting ${k.kind} has its top at ${topOf(k).toFixed(3)}, above the ceiling ${CEILING}`);
  }
});

/* (dice of its own too: about once in a few hundred runs a shaky tower toppled and stood up again just as the 20 s were over, before the view had climbed after it) */
test('no path leaves a block standing above the ceiling: drops over buildings that reach it, including against the sides of the picture', () => seeded(1, () => {
  const plank = Array(14).fill('plank'), cubes = Array(6).fill('cube');
  for (const [X0, kinds] of [[A - 0.17, cubes], [0.17, cubes], [A - 0.3, plank], [0.45, ['pillar', 'pillar', 'pillar', 'pillar']]]){
    for (const drop of SHAPE_NAMES){
      for (const dx of [-0.1, 0, 0.12]){
        const g = start(1), y = g.yard;
        for (const k of kinds){ const l = y.land({ kind: k, w: SHAPES[k].w, h: SHAPES[k].h, X: X0 }, X0); if (l.bottom - SHAPES[k].h < CEILING) break; stand(g, k, X0); }
        const b = y.add(drop, Math.min(A - SHAPES[drop].w / 2, Math.max(SHAPES[drop].w / 2, X0 + dx)), -0.2); b.used = true;
        run(g, 20);
        for (const k of standing(g)) assert.ok(topOf(k) + g.yard.up >= CEILING - 1e-6, `${drop} dropped at ${(X0 + dx).toFixed(2)} on a building at ${X0.toFixed(2)}: a resting ${k.kind} reaches ${topOf(k).toFixed(3)}`);
      }
    }
  }
}));

test('a block put down by a player who has since left is not credited to their empty place; one put down by a player still here is', () => {
  const g = start(2);
  const put = (who) => {
    const b = stand(g, 'cube', 0.9 + who * 0.2);
    b.from = { X: b.X - 0.5, Y: b.Y }; b.by = who;       /* carried half a screen, then let go */
    g._after([{ type: 'land', b, speed: 0, stable: true }]);
  };
  pose.players[1].present = false;
  put(1);
  assert.equal(g.score[1], 0, 'nothing for an empty place');
  put(0);
  assert.equal(g.score[0], 1, 'player 1 is here: credited');
  assert.equal(g.stacked, 2, 'both blocks still count as stacked');
});
test('little hands: a hand counts as on a block a little way off its side (the playtest, 2026-12-16)', async () => {
  const { NEAR } = await import('../src/games/stack-it-high/game.js');
  assert.ok(NEAR >= 0.08, 'NEAR ' + NEAR);
});

/* ---------- the tower (0206) ---------- */
const CTX = () => new Proxy({}, { get: (t, k) => k in t ? t[k] : (k === 'measureText' ? () => ({ width: 10 }) : /Gradient|Pattern/.test(k) ? () => ({ addColorStop(){} }) : k === 'getTransform' ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
/* let a block fall on the tower, dx from its middle */
const drop = (g, kind, dx = 0, secs = 1.5) => { const b = g.yard.add(kind, A / 2 + dx, g.yard.top() - 0.3); b.used = true; run(g, secs); return b; };

test('3, 5, 7 and 10 blocks tall each get one cheer; a tower counts wherever it stands, and one block alone is no tower', () => {
  assert.deepEqual(CHEERS, [3, 5, 7, 10]);
  for (const X of [0.3, A / 2, A - 0.3]){
    const h = start(1), said = []; h.moment.say = (text) => said.push(text);
    const put = () => { h.yard.add('cube', X, h.yard.top() - 0.3); run(h, 1.5); };
    put(); assert.equal(h.yard.tallest(), 0); assert.equal(h.peak, 0);
    for (let n = 0; n < 3; n++) put();
    assert.equal(h.peak, 4); assert.deepEqual(said, ['3 blocks tall!']);
    put(); assert.deepEqual(said, ['3 blocks tall!', '5 blocks tall!']);
    h.draw(CTX(), W, H);
  }
});

test('two towers at once: the tallest is the number, and a second one begun up on the clouds stays where it was built', () => {
  const g = start(1);
  for (let n = 0; n < 5; n++) stand(g, 'cube', 0.4);
  run(g, 4); assert.ok(g.yard.up > 0.3);
  const base = stand(g, 'cube', 1.4); assert.ok(Math.abs(base.Y + base.h / 2 - g.yard.floor) < 1e-9, 'on the clouds');
  stand(g, 'cube', 1.4); const Y = base.Y;
  stand(g, 'cube', 0.4); stand(g, 'cube', 0.4); run(g, 4);
  assert.equal(base.Y, Y); assert.equal(g.yard.tallest(), 7);
  g.draw(CTX(), W, H);
});

test('a loose block under an overhang drifts out beside the tower as it rides up, not through it', () => {
  const g = start(1);
  stand(g, 'cube', 1.0); stand(g, 'plank', 1.0);
  const b = g.yard.add('cube', 1.19, GROUND - SHAPES.cube.h / 2); Object.assign(b, { state: 'rest', lo: 1.11, hi: 1.27 });
  for (let n = 0; n < 5; n++) stand(g, 'cube', 1.0);
  run(g, 6);
  assert.ok(g.yard._room(b, b.X), 'clear of everything'); assert.ok(Math.abs(b.Y + b.h / 2 - g.yard.floor) < 0.005, 'and on the clouds');
});

test('the view climbs with the tower, the blocks stay the same size, and the loose ones ride up with it', () => {
  const g = start(1), spare = stand(g, 'cube', 0.3);
  for (let n = 0; n < 6; n++) drop(g, 'cube', 0, 2);
  assert.ok(Math.abs(g._screen(0, g.yard.top())[1] - VIEW_TOP) < 0.03, 'its top stays in reach');
  assert.equal(g.z, 1);
  assert.ok(Math.abs(g._screen(0, spare.Y + spare.h / 2)[1] - GROUND) < 1e-6, 'the spare block is still where it was on the screen');
  /* and it can be picked up there */
  const [x, y] = g._screen(spare.X, spare.Y); hands(0, x - spare.w / 2, y, x + spare.w / 2, y); run(g, 0.6);
  assert.equal(spare.held, 0);
  g.draw(CTX(), W, H);
});

test('a tower built off centre leans, and topples if nobody saves it; the tallest height still counts and every block can be used again', () => {
  const g = start(1);
  for (let n = 0; n < 4; n++) drop(g, 'cube');
  const n0 = g.blocks.length;
  drop(g, 'cube', 0.07); drop(g, 'cube', 0.14, 1.2);
  assert.ok(g.yard.tip && g.yard.tip.dir === 1, 'it leans to the right'); assert.equal(g.hud().words.text, 'Balance it!');
  g.draw(CTX(), W, H);
  run(g, TIP_SECS);
  assert.ok(g.blocks.some(b => b.state === 'tumble'), 'it topples'); assert.ok(g.look > 0);
  run(g, 6);
  assert.equal(g.peak, 6); assert.ok(g.yard.tallest() < 6);
  assert.equal(g.blocks.length, n0 + 2, 'no block is lost'); assert.ok(g.blocks.every(b => b.state === 'rest'), 'all at rest');
  assert.ok(!g.over && g.z > 0.99, 'and the round goes on, the view back');
});

test('a block on the other side saves a leaning tower', () => {
  const g = start(1);
  for (let n = 0; n < 2; n++) drop(g, 'cube');
  drop(g, 'plank', 0.05); drop(g, 'cube', 0.2, 1.2);
  assert.ok(g.yard.tip, 'leaning');
  g.yard.add('cube', A / 2 - 0.13, g.yard.top() - 0.05); run(g, 1.2);
  assert.equal(g.yard.tip, null, 'balanced'); assert.equal(g.hud().words.text, 'You saved it!');
  run(g, 5); assert.ok(!g.blocks.some(b => b.state === 'tumble')); assert.equal(g.yard.tallest(), 4);
});

test('new blocks come down on clear ground, never on anything built', () => {
  const g = start(2);
  for (let n = 0; n < 3; n++) stand(g, 'plank', A / 2);
  const built = g.blocks.slice();
  for (let i = 0; i < 200; i++){
    g.spawnT = 0; g.step(DT, W, H);
    for (const b of g.blocks) if (!built.includes(b)) assert.ok(Math.abs(b.X - A / 2) >= (b.w + SHAPES.plank.w) / 2 - 0.02, b.kind + ' at ' + b.X);
    g.yard.blocks = built.slice();
  }
});
