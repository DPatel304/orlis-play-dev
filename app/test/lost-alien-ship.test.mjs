/* Lost Alien Ship: a Labs co-op "escape room" with no clock (0122). Four rooms in order (wires, fuel, antenna, blast off), each opening the moment it is solved; one child alone
   stretches between their own two plugs, two or more share a wire between neighbours; jumps fill the shared tank and the engine gauge; the dish follows the team's lean; nothing
   can get stuck (a round where nobody moves still ends by itself); the team has one total (winner null, quiet rows); the mouse can play it; every room draws with the save stack balanced. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { ROOMS, WIRE_SETS, HOMES, fuelNeed, launchNeed, LIFTOFF, GOODBYE, HINT_AT, AUTO_AT, NUDGE_AT } from '../src/games/labs/lost-alien-ship.js';
import { LABS, GAMES } from '../src/games/index.js';
import { hasArt } from '../src/ui/covers.js';
import { coverArt } from '../src/games/labs/lost-alien-ship-art.js';

const DT = 1 / 30, W = 1920, H = 1080;
const counting = () => { const st = { depth: 0, min: 0 }; const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'save' ? () => { st.depth++; return undefined; } : k === 'restore' ? () => { st.depth--; st.min = Math.min(st.min, st.depth); return undefined; } : f, set: () => true, apply: () => p }); return { c: p, st }; };
/* n children standing at even places, hands hanging at their sides */
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.22, sh = 0.16;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3;
    const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 }));
    lm[0] = { x, y: 0.3, v: 1 }; lm[11] = { x: x - sh / 4, y: 0.4, v: 1 }; lm[12] = { x: x + sh / 4, y: 0.4, v: 1 }; lm[23] = { x: x - sh / 5, y: 0.7, v: 1 }; lm[24] = { x: x + sh / 5, y: 0.7, v: 1 };
    lm[13] = { x: x - sh / 2, y: 0.5, v: 1 }; lm[14] = { x: x + sh / 2, y: 0.5, v: 1 }; lm[15] = { x: x - 0.05, y: 0.62, v: 1 }; lm[16] = { x: x + 0.05, y: 0.62, v: 1 };
    p.lm = i < n ? lm : null;
    p.hands.left = { x: x - 0.04, y: 0.8, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.04, y: 0.8, vx: 0, vy: 0, speed: 0 };
  });
}
const step = (g, secs) => { for (let t = 0; t < secs - 1e-9; t += DT) g.step(DT, W, H); };
const until = (g, f, max = 300) => { for (let t = 0; t < max && !f(); t += DT) g.step(DT, W, H); return f(); };
/* a helpful child: every frame each waiting plug gets a hand on it (the nearest of the owner's hands) */
function touchPlugs(g){
  const a = g.asks(); if (a.room !== 'wires') return;
  const used = new Set();
  for (const q of a.plugs){
    const p = pose.players[q.owner], key = q.owner + (q.x < g.kid[q.owner].x ? 'L' : 'R');
    if (used.has(key)) continue; used.add(key);
    const h = q.x < g.kid[q.owner].x ? p.hands.left : p.hands.right; h.x = q.x; h.y = q.y;
  }
}

test('a Labs game with no clock: not on Home, endless for the shell, a team game, its moves, a cover, a name with no "!"', () => {
  assert.ok(LABS.some(g => g.id === 'lost-alien-ship')); assert.ok(!GAMES.some(g => g.id === 'lost-alien-ship'));
  assert.equal(game.endless, true, 'no countdown (0122)'); assert.deepEqual(game.moods, ['team', 'move']); assert.deepEqual(game.moves, ['reach', 'jump', 'lean']);
  assert.ok(!/!/.test(game.name)); assert.equal(game.songFor, undefined, 'no song of its own (0116)'); assert.ok(!game.noHands, 'hands touch the plugs: the orbs stay');
  assert.ok(hasArt('lost-alien-ship'), 'a cover recipe');
  assert.deepEqual(ROOMS, ['wires', 'fuel', 'antenna', 'launch']);
  const g = game.create(2); assert.equal(g.hud().hideClock, true); assert.equal(g.hud().words, null, 'no words in play');
});

test('one child alone: one wire at a time, its two plugs either side of them; touching both sparks it, three sets open the door', () => {
  players(1); const g = game.create(1);
  until(g, () => g.wires.length > 0, 5);
  assert.equal(g.wires.length, 1);
  const w = g.wires[0]; assert.ok(w.a.x < g.kid[0].x && w.b.x > g.kid[0].x, 'a plug each side');
  assert.ok(w.a.owner === 0 && w.b.owner === 0);
  for (let k = 0; k < 400 && g.roomName === 'wires'; k++){ touchPlugs(g); g.step(DT, W, H); }
  assert.ok(g.roomName === 'fuel' || g.opening >= 0, 'the door opened');
  assert.ok(g.score[0] >= WIRE_SETS * 2, 'a star for every plug touched');
  assert.ok(g.roomT < AUTO_AT * WIRE_SETS, 'it went at the child\'s speed, not the backstop\'s');
});

test('four children share the wires: one between each pair of neighbours, each end by one child\'s inner hand', () => {
  players(4); const g = game.create(4);
  until(g, () => g.wires.length > 0, 5);
  assert.equal(g.wires.length, 3);
  g.wires.forEach((w, k) => { assert.equal(w.a.owner, k); assert.equal(w.b.owner, k + 1); assert.ok(w.a.x > g.kid[k].x && w.b.x < g.kid[k + 1].x); });
  /* one end touched stays lit and the wire waits for the other */
  const w = g.wires[0], h = pose.players[0].hands.right; h.x = w.a.x; h.y = w.a.y; g.step(DT, W, H);
  assert.ok(w.a.lit && !w.b.lit && !w.done); h.y = 0.9; step(g, 1); assert.ok(w.a.lit && !w.done, 'the touched end stays lit');
  const h2 = pose.players[1].hands.left; h2.x = w.b.x; h2.y = w.b.y; g.step(DT, W, H); assert.ok(w.done, 'two friends: done');
});

test('nobody can get stuck: with nobody moving at all, hints come, then help, and the whole round still ends by itself', () => {
  players(2); const g = game.create(2);
  until(g, () => g.wires.length > 0, 5);
  step(g, HINT_AT + 0.5); assert.ok(g.roomT - g.setAt > HINT_AT, 'the ghost hand is up');
  const ended = until(g, () => g.over, 400);
  assert.ok(ended, 'it ended'); assert.ok(g.t < 300, `in ${g.t.toFixed(0)} s`);
  assert.equal(g.room, ROOMS.length - 1);
  void NUDGE_AT;
});

test('the fuel: every jump is a blob up the pipe; the tank needs more jumps for more children and opens the door when full', () => {
  assert.equal(fuelNeed(1), 10); assert.equal(fuelNeed(4), 22); assert.equal(launchNeed(1), 6); assert.equal(launchNeed(4), 12);
  players(1); const g = game.create(1); g._enter(1);
  assert.equal(g.roomName, 'fuel');
  let jumps = 0; g._jumps = () => (jumps++, [0]);
  const before = g.score[0]; step(g, 0.5);
  assert.ok(g.blobs.length > 0 || g.fill > 0); assert.ok(g.score[0] > before);
  until(g, () => g.roomName !== 'fuel', 30);
  assert.equal(g.roomName, 'antenna');
});

test('the antenna follows the team\'s lean: on home the ring fills, three homes open the way out', () => {
  players(2); const g = game.create(2); g._enter(2);
  let lean = 0; g._teamLean = () => lean;
  step(g, 1); assert.equal(g.ring, 0, 'not aimed: nothing');
  for (let k = 0; k < HOMES.length; k++){
    lean = HOMES[k]; const ok = until(g, () => g.home > k, 10); assert.ok(ok, `home ${k + 1} found`);
  }
  until(g, () => g.roomName === 'launch', 5); assert.equal(g.roomName, 'launch');
  assert.equal(g.score[0], HOMES.length, 'a star each for every home found');
});

test('blast off: jumps fill the gauge, the ship lifts off, Zib waves, then the round is over', () => {
  players(1); const g = game.create(1); g._enter(3);
  g._jumps = () => [0];
  until(g, () => g.liftAt >= 0, 10); assert.ok(g.liftAt >= 0);
  g._jumps = () => [];
  step(g, LIFTOFF + GOODBYE - 0.3); assert.ok(!g.over); step(g, 0.5); assert.ok(g.over);
});

test('one team: winner null, quiet rows, the team total is everyone\'s stars, words of its own on the bar', () => {
  players(2); const g = game.create(2); g._enter(3); g._jumps = () => [0, 1]; step(g, 2);
  assert.equal(g.winner(), null); const rows = g.tally(); assert.equal(rows.length, 2); assert.ok(rows.every(r => r.quiet));
  assert.equal(g.teamTotal(), g.score[0] + g.score[1]); assert.match(g.summary(2), /Zib/);
});

test('the mouse plays it: the pointer lights plugs, a click is a jump', () => {
  players(1); pose.mouse.active = true; const g = game.create(1);
  until(g, () => g.wires.length > 0, 5);
  const q = g.wires[0].a, h = pose.players[0].hands.right; h.x = q.x; h.y = q.y; g.step(DT, W, H); assert.ok(q.lit);
  g._enter(1); pose.mouse.clicks = (pose.mouse.clicks || 0) + 1; g.step(DT, W, H); assert.ok(g.score[0] >= 2);
  pose.mouse.active = false;
});

test('every room, the fades between them and the end draw with the save stack balanced, alone and four together', () => {
  for (const n of [1, 4]){
    players(n); const g = game.create(n);
    const { c, st } = counting();
    for (let k = 0; k < 4000 && !g.over; k++){ touchPlugs(g); if (k % 15 === 0) g.draw(c, W, H); g.step(DT, W, H); }
    assert.ok(g.over, `${n}: it ended`); g.draw(c, W, H); g.resultsView(true); g.holdStep(DT, W, H); g.draw(c, W, H);
    assert.equal(st.depth, 0); assert.equal(st.min, 0);
  }
  const { c, st } = counting(); coverArt(c, 600, 600); coverArt(c, 1920, 1080); assert.equal(st.depth, 0);
});
