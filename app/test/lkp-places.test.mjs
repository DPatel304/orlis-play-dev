import test from 'node:test';
import assert from 'node:assert/strict';
import game, { story, ROLLER, ROBOTS, SPEED } from '../src/games/last-known-position/game.js';
import { READY, HERO, LAND as LEAP_LAND, ALL_BONUS } from '../src/games/last-known-position/leap.js';
import { PAL, RUN } from '../src/games/last-known-position/art.js';
import { PATH_HALF } from '../src/games/last-known-position/world.js';
import { COUNT, LATE, HOLD, RIDE, LAND, FALL } from '../src/games/last-known-position/zip.js';
import { RELAX } from '../src/games/last-known-position/ride.js';
import { COUNT as COUNTDOWN } from '../src/games/last-known-position/home.js';
import { guideMove } from '../src/games/last-known-position/guide.js';
import { pose } from '../src/tracking/pose.js';

const W = 1920, H = 1080, DT = 1 / 30;
const fake = () => new Proxy({}, { get: (_, k) => k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}, set: () => true });
function crew(n = 1){
  pose.mouse.active = true;
  pose.players.forEach((p, i) => { p.present = i < n; p.hands.right = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.left = { ...p.hands.right }; p.centre = { x: 0.5, y: 0.6 }; p.scale = 0.3; p.lm = null; });
}
const corridor = (inst, n) => { const idx = inst.level.plan.map((k, i) => k === 'corridor' ? i : -1).filter(i => i >= 0)[n]; inst.step_ = idx - 1; inst.things = []; inst._next(); };
/* Running a corridor with nobody doing anything, past a kind of thing. */
const upTo = (inst, kind, ahead = 0.2) => { for (let k = 0; k < 4000; k++){ const th = inst.things.find(t => t.kind === kind); if (th && th.d - inst.z - RUN < ahead) return th; if (inst.levelup) inst.levelup.t = 1e9; inst.step(DT, W, H); } };
const quiet = (inst) => { inst.leanOf = () => 0; inst.duckOf = () => false; inst.jumps = { step: () => [] }; };

test('no pausing by gesture in this game: hands up is how you play', () => {
  story.on = false; crew(1);
  assert.equal(game.create(1).pausable(), false);
});

test('all of level 1 is the one place, and the only jump is the big one', () => {
  story.on = false; crew(1);
  const inst = game.create(1);
  const key = PAL.world.key, kinds = new Set(inst.things.map(t => t.kind));
  for (const n of [1, 2]){ corridor(inst, n); inst.things.forEach(t => kinds.add(t.kind)); assert.equal(PAL.world.key, key); }
  assert.ok(!kinds.has('gap') && !kinds.has('ledge'), 'no little ditches');
  for (const k of ['herd', 'ravine', 'roller']) assert.ok(kinds.has(k), k);
});

test('a herd of glimmerbacks going its own way: in from behind on the left, a few at first, building to a great many - quicker than the crew, on up the path ahead; nobody pushed about, nothing moved', () => {
  story.on = false; crew(2);
  const inst = game.create(2); quiet(inst);
  inst.scene = null;
  const herd = inst.things.find(t => t.kind === 'herd');
  while (inst.z + RUN < herd.d) inst.step(DT, W, H);
  inst.step(DT, W, H);
  assert.ok(inst.herd && !inst.herd.charge, 'the herd, calm');
  for (let k = 0; k < 1.5 / DT; k++) inst.step(DT, W, H);
  assert.equal(inst._flock().length, 1, 'one to start with');
  const one = inst._flock()[0];
  assert.ok(one.lane < 0, 'in on the left');
  for (let k = 0; k < 1.5 / DT; k++) inst.step(DT, W, H);
  assert.equal(inst._flock().length, 3, 'then two more');
  assert.ok(inst._flock()[0].rel > one.rel, 'quicker than the crew: on ahead');
  for (let k = 0; k < 8 / DT; k++) inst.step(DT, W, H);
  assert.ok(inst._flock().length > 25, `a great many (${inst._flock().length})`);
  assert.equal(inst.herdPush, 0, 'nobody pushed about');
  assert.ok(!inst.things.some(t => t.kind === 'crystal' && t.shifted), 'no crystals moved');
  inst.draw(fake(), W, H);
  for (let k = 0; k < 60 / DT && inst.herd; k++) inst.step(DT, W, H);
  assert.equal(inst.herd, null, 'and gone, on ahead');
});

test('the second run: off the trail, then the herd again - stampeding, a trumbler charging in behind it, giant feet and all', () => {
  story.on = false; crew(2);
  const inst = game.create(2); quiet(inst);
  corridor(inst, 1);
  assert.ok(inst.things.some(t => t.kind === 'footprint') && inst.things.some(t => t.kind === 'blocker' && t.fallen), 'the trampled trail');
  for (let k = 0; k < 120 / DT && !inst.herd; k++){ if (inst.levelup) inst.levelup.t = 1e9; inst.step(DT, W, H); }
  assert.ok(inst.herd && inst.herd.charge, 'the herd, stampeding');
  for (let k = 0; k < 30 / DT && inst.herd && !inst.trumblerAt(); k++) inst.step(DT, W, H);
  assert.ok(inst.trumblerAt(), 'the trumbler charging in');
  for (let k = 0; k < 30 / DT && inst.herd && !inst.herd.called; k++) inst.step(DT, W, H);
  assert.ok(inst.trumpT != null, 'its call');
  inst.draw(fake(), W, H);
});

/* Up to the gorge, three of them, slowing into the jump. */
function toGorge(n = 3){
  story.on = false; crew(n);
  const inst = game.create(n); quiet(inst);
  corridor(inst, 1);
  for (let k = 0; k < 4000 && !inst.leap; k++){ if (inst.levelup) inst.levelup.t = 1e9; inst.step(DT, W, H); }
  return inst;
}
const hopNow = (inst, who) => { let done = false; inst.jumps = { step: () => (done ? [] : (done = true, who)) }; inst.step(DT, W, H); inst.jumps = { step: () => [] }; };

test('the gorge: slow motion, JUMP! - one jumping is enough for the whole team to fly across', () => {
  const inst = toGorge(3);
  assert.equal(inst.leap.phase, 'ready');
  for (let k = 0; k < 15; k++) inst.step(DT, W, H);
  assert.ok(inst.speed < SPEED * 0.15, 'slow motion');
  inst.draw(fake(), W, H);
  hopNow(inst, [1]);
  assert.deepEqual(inst.leap.jumped, [1]);
  for (let k = 0; k < READY / DT && inst.leap.phase === 'ready'; k++) inst.step(DT, W, H);
  assert.equal(inst.leap.phase, 'hero');
  inst.draw(fake(), W, H);
  const th = inst.leap.th;
  for (let k = 0; k < (HERO + LEAP_LAND + 0.5) / DT && inst.leap; k++){ inst.step(DT, W, H); if (k % 20 === 0) inst.draw(fake(), W, H); }
  assert.equal(inst.leap, null, 'landed');
  assert.ok(inst.z + RUN > th.d + th.len, 'on the far side');
  assert.ok(!inst.over);
});

test('the gorge: everyone jumping is a bonus; nobody jumping, they all fly across just the same', () => {
  const a = toGorge(2), got = a.crystals;
  hopNow(a, [0, 1]);
  for (let k = 0; k < 30; k++) a.step(DT, W, H);
  assert.equal(a.leap.phase, 'hero', 'no waiting once everyone has');
  assert.ok(a.crystals + a.flyers.reduce((s, f) => s + f.n, 0) > got || a.xp > 0, 'the bonus');
  const b = toGorge(2);
  const th = b.leap.th;
  for (let k = 0; k < (READY + HERO + LEAP_LAND + 0.5) / DT && b.leap; k++) b.step(DT, W, H);
  assert.ok(b.z + RUN > th.d + th.len && !b.over && !b.lost, 'on the far side: nobody can lose');
});

const up = (i, on = true) => { pose.players[i].hands.right = { x: 0.5, y: on ? 0.1 : 0.5, vx: 0, vy: 0, speed: 0 }; };
/* (The zip line's kept for later levels: level 1 rides Mossy there now.) */
const zipAt = (inst, n) => { inst.level = { ...inst.level, corridors: inst.level.corridors.map((c, k) => k === n ? { ...c, event: 'zip' } : c) }; };
/* Into the zip line's count, three of them. */
function toZip(n = 3){
  story.on = false; crew(n);
  const inst = game.create(n); quiet(inst);
  zipAt(inst, 2); corridor(inst, 2);
  for (let k = 0; k < 4000 && !inst.zip; k++){ if (inst.levelup) inst.levelup.t = 1e9; inst.step(DT, W, H); }
  return inst;
}

test('the zip line counts them in without stopping; hands up in time, on the cable in the order they went up', () => {
  const inst = toZip(3);
  assert.equal(inst.zip.phase, 'ready');
  const z = inst.z;
  /* 2 first, then 0; 1 not yet */
  up(2); for (let k = 0; k < 10; k++) inst.step(DT, W, H);
  up(0); for (let k = 0; k < 10; k++) inst.step(DT, W, H);
  assert.ok(inst.z > z + SPEED * 0.5, 'still running');
  assert.deepEqual(inst.zip.ready, [2, 0]);
  inst.draw(fake(), W, H);
  for (let k = 0; k < 4000 && inst.zip.phase === 'ready'; k++) inst.step(DT, W, H);
  assert.equal(inst.zip.phase, 'ride');
  assert.deepEqual(inst.zip.cable, [2, 0], 'the quickest at the front');
  /* 1, late: jumps for it, and catches the feet of the last one */
  up(1); for (let k = 0; k < (HOLD + 0.1) / DT; k++) inst.step(DT, W, H);
  assert.deepEqual(inst.zip.chain, [1]);
  inst.draw(fake(), W, H);
  crew(3);
});

/* A clap, with the mouse's two hands: apart, then together. */
function clap(inst, i){
  const p = pose.players[i];
  p.hands.left = { x: 0.2, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.8, y: 0.5, vx: 0, vy: 0, speed: 0 };
  for (let k = 0; k < 4; k++) inst.step(DT, W, H);
  p.hands.left = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 };
  for (let k = 0; k < 4; k++) inst.step(DT, W, H);
}

test('miss the zip line and you float along in a bubble, getting nothing - till your teammates clap it popped', () => {
  const inst = toZip(2);
  /* (the corridor going on long enough to see it through - at the fork it
     would pop by itself) */
  inst.seg.len = 1e9;
  up(0);
  for (let k = 0; k < 4000 && inst.zip.phase === 'ready'; k++) inst.step(DT, W, H);
  up(0, false);
  for (let k = 0; k < (LATE + 0.2) / DT; k++) inst.step(DT, W, H);
  assert.deepEqual(inst.zip.cable, [0]);
  assert.deepEqual(inst.zip.chain, []);
  assert.ok(inst.crew[1].bubble, 'in a bubble');
  assert.ok(!inst.over);
  /* clapping on the line does nothing; once they've landed, it pops */
  clap(inst, 0);
  assert.equal(inst.crew[1].bubble.claps, 0);
  for (let k = 0; k < 4000 && inst.zip; k++) inst.step(DT, W, H);
  assert.ok(inst.crew[1].bubble, 'still in it');
  inst.draw(fake(), W, H);
  /* nothing for a bubble: not a crystal right in their path */
  const got = inst.crystals;
  inst.things.push({ kind: 'crystal', d: inst.z + RUN + 0.02, lane: inst.crew[1].x });
  for (let k = 0; k < 10; k++) inst.step(DT, W, H);
  assert.equal(inst.crystals, got);
  /* standing by them (squeeze them together), clapping */
  inst.leanOf = (i) => i === 0 ? 1 : -1;
  for (let k = 0; k < 40; k++) inst.step(DT, W, H);
  for (let n = 0; n < 6 && inst.crew[1].bubble; n++) clap(inst, 0);
  assert.equal(inst.crew[1].bubble, null, 'popped');
  assert.ok(inst.crew[1].hp >= inst.crew[1].max * 0.5);
  crew(2);
});

test('a bubble nobody pops pops by itself when the run stops - at the next fork or room', () => {
  story.on = false; crew(2);
  const inst = game.create(2); quiet(inst);
  corridor(inst, 1);
  inst.crew[1].bubble = { t: 0, claps: 0 };
  /* (someone jumps the gorge on the way) */
  inst.jumps = { step: () => (inst.leap && inst.leap.phase === 'ready' ? [0] : []) };
  for (let k = 0; k < 6000 && inst.seg.kind === 'corridor'; k++){ if (inst.levelup) inst.levelup.t = 1e9; inst.step(DT, W, H); }
  assert.notEqual(inst.seg.kind, 'corridor');
  assert.equal(inst.crew[1].bubble, null);
});

test('nobody up in time, but one jumps late: they catch the cable, and everyone else hangs on below', () => {
  const inst = toZip(2);
  for (let k = 0; k < 4000 && inst.zip.phase === 'ready'; k++) inst.step(DT, W, H);
  assert.equal(inst.zip.phase, 'late');
  up(1); for (let k = 0; k < (HOLD + 0.1) / DT; k++) inst.step(DT, W, H);
  assert.deepEqual(inst.zip.cable, [1]);
  assert.equal(inst.zip.phase, 'ride');
  crew(2);
});

test('if nobody grabs the line at all, they run off the edge - and the run is over', () => {
  const inst = toZip(2);
  for (let k = 0; k < 4000 && inst.zip.phase === 'ready'; k++) inst.step(DT, W, H);
  for (let k = 0; k < (LATE + 0.2) / DT; k++) inst.step(DT, W, H);
  assert.equal(inst.zip.phase, 'fall');
  inst.draw(fake(), W, H);
  for (let k = 0; k < (FALL + 0.3) / DT && !inst.over; k++) inst.step(DT, W, H);
  assert.ok(inst.over && inst.lost);
});

test('riding, leaning swings you for the crystals along the line; then down, running again', () => {
  const inst = toZip(2);
  up(0); up(1);
  for (let k = 0; k < 4000 && inst.zip.phase === 'ready'; k++) inst.step(DT, W, H);
  up(0, false); up(1, false);
  const got = inst.crystals;
  inst.leanOf = (i) => Math.sin(inst.t * 2 + i) * 0.9;
  let swung = 0;
  for (let k = 0; k < (RIDE + LAND + 1) / DT && inst.zip; k++){
    inst.step(DT, W, H);
    if (inst.zip) swung = Math.max(swung, Math.abs(inst.zip.swing[0].a));
    if (k % 40 === 0) inst.draw(fake(), W, H);
  }
  assert.ok(swung > 0.3, 'swinging');
  assert.equal(inst.zip, null, 'landed');
  assert.ok(inst.crystals > got, 'picked some up');
});

test('a rolling log hits whoever is where it crosses, and nobody else', () => {
  story.on = false; ROBOTS.on = true; crew(2);
  const inst = game.create(2);
  corridor(inst, 1);
  inst.leanOf = () => 0;
  for (const i of [0, 1]){ inst.crew[i].x = inst._home(i); inst.crew[i].safe = 0; }
  assert.ok(inst._home(1) - inst._home(0) > ROLLER * 2 + 0.2);
  inst.things = [{ kind: 'roller', d: inst.z + RUN + 0.05, end: inst._home(0), dir: 1 }];
  const hp = inst.crew.map(rn => rn.hp);
  for (let k = 0; k < 30; k++) inst.step(DT, W, H);
  assert.ok(inst.crew[0].hp < hp[0], 'hit');
  assert.equal(inst.crew[1].hp, hp[1], 'missed');
  ROBOTS.on = false;
});

test('the move guide shows the move to make, as it comes up', async () => {
  story.on = false; crew(2);
  const inst = game.create(2); quiet(inst);
  inst.scene = null;
  inst.things = [{ kind: 'beam', d: inst.z + RUN + 0.2 }];
  assert.equal(guideMove(inst), 'duck');
  inst.things = [];
  assert.equal(guideMove(inst), null);
  inst.crew[1].bubble = { t: 0, claps: 0 };
  assert.equal(guideMove(inst), 'clap');
  inst.crew[1].bubble = null;
  const z = toZip(2);
  assert.equal(guideMove(z), 'handsup');
  assert.equal(z.card(), 'reach', 'on the same move card as every other game');
});

/* The ride on the giant, and home after it: n of them. */
function at(step, n = 3){
  story.on = false; crew(n);
  const inst = game.create(n); quiet(inst);
  inst.things = []; inst.step_ = inst.level.plan.indexOf(step) - 1; inst._next();
  return inst;
}
const until = (inst, part, phase, max = 60) => { let t = 0; while (t < max && inst[part] && inst[part].phase !== phase){ inst.step(DT, W, H); t += DT; } return t; };

test('the ride: up her wing they climb, sit and relax on her back, crystals drifting into their hands - then home', () => {
  const was = pose.keepSitters, inst = at('ride');
  inst.draw(fake(), W, H);
  until(inst, 'ride', 'relax');
  assert.equal(inst.ride.riders.length, 3, 'everyone on');
  assert.ok(pose.keepSitters, 'sitting down is fine');
  assert.ok(inst.cutscene(), 'and a quiet minute is not "gone"');
  const c0 = inst.crystals;
  for (let k = 0; k < 6 / DT; k++) inst.step(DT, W, H);
  assert.ok(inst.crystals > c0, 'crystals drifting into their hands');
  inst.draw(fake(), W, H);
  for (let k = 0; k < RELAX / DT && inst.ride; k++) inst.step(DT, W, H);
  assert.equal(inst.phase, 'home');
  assert.equal(pose.keepSitters, was, 'sitting down counts as stepping out again');
});

test('home: the ship is mended, everyone aboard, a jump and away - and it all goes by itself with nobody moving', () => {
  const inst = at('home', 4), seen = [];
  for (let k = 0; k < 90 / DT && !inst.over; k++){
    if (inst.home.phase !== seen[seen.length - 1]){ seen.push(inst.home.phase); inst.draw(fake(), W, H); }
    if (inst.home.phase === 'power') assert.equal(guideMove(inst), 'roll');
    if (inst.home.phase === 'count') assert.equal(guideMove(inst), 'hop');
    inst.step(DT, W, H);
  }
  assert.deepEqual(seen, ['land', 'power', 'board', 'count', 'fly', 'space']);
  assert.ok(inst.over);
  let t = 0; while (!inst.outro(DT, W, H) && t < 20) t += DT;
  assert.ok(t > 3 && t < 6, 'the last picture stays up a moment');
  inst.draw(fake(), W, H);
});

test('home: rolling arms powers the ship up sooner, and everyone jumping lifts off at once', () => {
  const inst = at('home', 2), slow = at('home', 2);
  until(inst, 'home', 'power'); until(slow, 'home', 'power');
  inst.home.cranks.forEach(k => { k.step = () => 0; Object.defineProperty(k, 'rolling', { value: true }); });
  const tq = until(inst, 'home', 'board'), ts = until(slow, 'home', 'board');
  assert.ok(tq < ts * 0.7, `${tq.toFixed(1)}s, ${ts.toFixed(1)}s`);
  until(inst, 'home', 'count');
  inst.jumps.step = () => [0, 1];
  assert.ok(until(inst, 'home', 'fly') < COUNTDOWN + 0.2);
});
