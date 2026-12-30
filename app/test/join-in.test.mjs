/* Hands up to play (decision 0285): on the loading screen only somebody with a hand up takes a place, and the round starts by itself with however many joined. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, sizeOf, seated, CLOSE, WATCH_AFTER, headOf } from '../src/tracking/pose.js';
import { handUp } from '../src/tracking/arms-up.js';
import { makeWorld, Feeder, resetPose } from '../tools/playtest/rig.mjs';
import { JoinIn, JOIN, HANDS_UP } from '../src/ui/loading/join-in.js';
import { StartRun } from '../src/games/round-start.js';
import { preview } from '../src/ui/loading/preview.js';
import { GAMES } from '../src/games/index.js';

const DT = 1 / 30, lib = { sizeOf, seated, CLOSE, WATCH_AFTER, headOf };
/* people in a room, let in the usual way; then the doors. up: who has their hands up (their places in the line-up) */
function room(t, lineup, opts = {}){
  const clock = pose.clock; t.after(() => { pose.clock = clock; pose.closeDoor(); resetPose(pose); pose.players.forEach(p => { p.present = false; p.goneAt = null; }); });
  resetPose(pose); pose.admit = null;
  const world = makeWorld(lineup, 3), feeder = new Feeder(pose, lib, { assist: false }), up = new Set(), log = []; world.noLapse = true;
  const brain = { act(ctx, p, now){ for (const [h, s] of [[p.L, p.J.lSh], [p.R, p.J.rSh]]) if (up.has(p.idx)) h.goal(s.x, s.y - p.armLen * p.k * 0.95, now); else h.release(now); } };
  const step = () => { world.step(DT, brain, {}); feeder.step(world, DT); };
  for (let i = 0; i < 60; i++) step();
  const was = pose.players.filter(p => p.present).length, join = new JoinIn({ pose, onJoin: (i) => log.push(i), ...opts });
  const run = (secs) => { let took = 0; for (; took < secs; took += DT){ step(); if (join.step(DT)) break; } return took; };
  return { join, up, run, log, was, idle: (s) => { for (let i = 0; i < s / DT; i++) step(); }, here: () => pose.players.filter(p => p.present).length };
}

test('standing in view joins nobody; a hand up does, one place each, and the round starts by itself soon after the last one', (t) => {
  for (const n of [1, 2, 3]){
    const r = room(t, '4c'); assert.equal(r.was, 4, 'all four were let in before');
    r.run(3); assert.equal(r.here(), 0); assert.equal(r.join.words, HANDS_UP);
    for (let i = 0; i < n; i++) r.up.add(i);
    r.run(2); assert.deepEqual([...r.join.here], [...Array(n).keys()], `${n} up`); assert.equal(r.join.words, HANDS_UP, 'no countdown yet');
    let took = r.run(4); assert.equal(r.join.words, HANDS_UP); took += r.run(2.5); assert.match(r.join.words, /^Starting in [1-5]$/);
    took += r.run(9); assert.ok(r.join.done && took < JOIN.wait && took > JOIN.wait - 2.5, 'it starts'); assert.equal(r.join.seats.size, n); assert.equal(r.log.length, n);
    r.up.add(3); r.idle(3); assert.equal(r.here(), n, 'too late: the next round');
  }
});

test('with every place taken it starts almost at once, and a hand can come down again', (t) => {
  const r = room(t, '4m'); [0, 1, 2, 3].forEach(i => r.up.add(i));
  const took = r.run(9); assert.equal(r.join.seats.size, 4); assert.ok(took < 3, `${took.toFixed(1)} s`);
  r.up.clear(); r.idle(3); assert.equal(r.here(), 4);
});

test('each new one gives the others time again, and How to play is never cut short', (t) => {
  const r = room(t, '4c'); r.up.add(0); r.run(9); assert.ok(!r.join.done); r.up.add(1); r.run(6); assert.ok(!r.join.done, 'the wait began again'); r.run(6); assert.equal(r.join.seats.size, 2);
  const j = new JoinIn({ pose, room: 2 }); pose.players.slice(0, 2).forEach(p => { p.present = true; });
  for (let i = 0; i < 60; i++) assert.equal(j.step(DT, 1), false); assert.equal(j.alpha, 0, 'nothing is asked until it is over');
  let n = 0; while (!j.step(DT, 0)) n++; assert.ok(Math.abs(n * DT - JOIN.full) < 0.1, 'joined during it: in at once'); assert.equal(j.alpha, 1); assert.equal(j.words, "Everyone's in!");
  for (let i = 0; i < 30; i++) j.step(DT, 0); assert.equal(j.alpha, 0); assert.equal(j.asked, 1, 'the words of How to play do not come back');
});

test('nobody joins: after a while, or with OK, it starts with whoever is in view, as before; too few for the game is the same', (t) => {
  const r = room(t, '4c'); assert.ok(Math.abs(r.run(60) - JOIN.nobody) < 0.1); assert.equal(r.join.seats, null); r.idle(2); assert.equal(r.here(), 4);
  const s = room(t, '2m'); s.join.start(); assert.ok(s.run(1) < DT); assert.equal(s.join.seats, null);
  const u = room(t, '2m', { need: 2, room: 2 }); u.up.add(0); u.run(8); assert.ok(!u.join.done); assert.equal(u.join.words, HANDS_UP); u.up.add(1); u.run(12); assert.equal(u.join.seats.size, 2);
});

test('people on the sofa and walking by take no place, and a game for two has two', (t) => {
  const r = room(t, '4m+sp'); r.up.add(1); r.run(12); assert.equal(r.join.seats.size, 1); r.idle(3); assert.equal(r.here(), 1);
  const s = room(t, '4m', { room: 2 }); [0, 1, 2, 3].forEach(i => s.up.add(i)); s.run(9); assert.deepEqual([...s.join.seats].sort(), [0, 1]);
});

test('a hand up: over the head, one is enough, and so is one that has left the top of the picture', () => {
  const at = (wrist, elbow = 0.3, v = 0.9) => Array.from({ length: 33 }, (_, i) => ({ x: 0.5, y: i === 15 ? wrist : i === 13 ? elbow : i === 0 ? 0.25 : i === 14 || i === 16 ? 0.7 : 0.4, v: i === 15 ? v : 0.9 }));
  assert.equal(handUp(at(0.1)), true); assert.equal(handUp(at(0.35)), false, 'at the shoulder'); assert.equal(handUp(at(0.1, 0.5)), false, 'the elbow is low');
  assert.equal(handUp(at(-0.05, 0.1, 0.1)), true); assert.equal(handUp(at(0.15, 0.3, 0.1)), false, 'a guess inside the picture');
});

test('the start stands still until the doors close, then carries on as always; Cubo keeps moving', () => {
  for (const o of [{ how: true }, { how: false }, { how: false, own: true }]){
    const s = new StartRun({ ...o, wait: true, blurred: true }), free = new StartRun(o); for (let i = 0; i < 600; i++) assert.equal(s.step(DT), false);
    assert.ok(!s.went && s.age > 19); if (!o.how) assert.ok(s.veil > 0.99, 'blurred while it waits'); s.open();
    let went = 0; for (let i = 0; i < 200; i++) went += s.step(DT); assert.equal(went, 1); assert.deepEqual(s.times, free.times);
  }
  const s = new StartRun({ how: true, wait: true }); s.step(DT); s.open(); assert.ok(s.t >= s.times.still - 0.01, 'OK skips the rest of How to play');
});

test('the places show how many can play: a game for two has two (0299)', (t) => {
  t.after(() => pose.closeDoor()); const places = (room) => new JoinIn({ pose, room }).room;
  assert.equal(places(2), 2); assert.equal(places(1), 1); assert.equal(places(undefined), 4, 'a game that says nothing is for up to four');
});
test('the game still plays itself in the window while the doors are open', (t) => {
  t.after(() => pose.closeDoor()); pose.openDoor(4);
  const g = GAMES.find(x => x.id === 'apple-catch'), p = preview(g, g.create(4)), end = Date.now() + 20000;
  while (!p.step(DT, 1280, 720)) assert.ok(Date.now() < end); assert.equal(pose.joined().size, 0);
});
