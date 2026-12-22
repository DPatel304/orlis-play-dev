/* Snowman Rescue: a Labs co-op board game with no clock (0125). Turns pass round the children; a jump rolls the snowflake die, the active child's lean picks the way round
   the loop, landing on a part builds the snowman bottom to top (a later part waits in the basket), clouds push the sun back, puddles take the top accessory; once a try
   everyone waves the cloud over the sun; the hat on before noon wins (the snowman dances, the game ends), the sun at noon melts it and a new try starts with one sun face
   fewer. Nothing can get stuck (a game where nobody moves still ends); the board is tuned so a family usually wins the first try; the team has one total; the mouse can
   play it; every phase draws with the save stack balanced. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { Board, SPACES, PARTS, FACES, SUN_STEPS, WAVE_AT, HINT_AT, HELP_AT, AUTO_AT, WIN_SECS, LIMIT } from '../src/games/snowman-rescue/game.js';
import { LABS, GAMES } from '../src/games/index.js';
import { SnowView3D } from '../src/games/snowman-rescue/view3d.js';
import { ringSpots } from '../src/ui/board-game.js';
import { hasArt } from '../src/ui/covers.js';
import { coverArt, boardOf, spaceAt, TILE_R } from '../src/games/snowman-rescue/art.js';
import { slot } from '../src/games/grid.js';

const DT = 1 / 30, W = 1920, H = 1080;
const counting = () => { const st = { depth: 0, min: 0 }; const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'save' ? () => { st.depth++; return undefined; } : k === 'restore' ? () => { st.depth--; st.min = Math.min(st.min, st.depth); return undefined; } : f, set: () => true, apply: () => p }); return { c: p, st }; };
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.22, sh = 0.16;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3;
    const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 }));
    lm[0] = { x, y: 0.3, v: 1 }; lm[11] = { x: x - sh / 4, y: 0.4, v: 1 }; lm[12] = { x: x + sh / 4, y: 0.4, v: 1 }; lm[23] = { x: x - sh / 5, y: 0.7, v: 1 }; lm[24] = { x: x + sh / 5, y: 0.7, v: 1 };
    lm[15] = { x: x - 0.05, y: 0.62, v: 1 }; lm[16] = { x: x + 0.05, y: 0.62, v: 1 };
    p.lm = i < n ? lm : null;
    p.hands.left = { x: x - 0.04, y: 0.8, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.04, y: 0.8, vx: 0, vy: 0, speed: 0 };
  });
}
const step = (g, secs) => { for (let t = 0; t < secs - 1e-9; t += DT) g.step(DT, W, H); };
const until = (g, f, max = 300) => { for (let t = 0; t < max && !f(); t += DT) g.step(DT, W, H); return f(); };
const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };

test('a Labs game with no clock: not on Home, endless, a whole-body team game, its moves, a cover, a name with no "!"', () => {
  assert.ok(GAMES.some(g => g.id === 'snowman-rescue')); assert.ok(!LABS.some(g => g.id === 'snowman-rescue'));   /* (on Home since 2026-12-16) */
  assert.equal(game.endless, true, 'no countdown (0125)'); assert.equal(game.noHands, true, 'nothing is touched: no hand orbs (0110)');
  assert.deepEqual(game.moods, ['team', 'move']); assert.deepEqual(game.moves, ['jump', 'lean', 'wave']);
  assert.ok(!/!/.test(game.name)); assert.equal(game.songFor, undefined, 'no song of its own (0116)'); assert.ok(hasArt('snowman-rescue'), 'a cover recipe');
  assert.equal(SPACES.length, 18);
  for (const p of PARTS) assert.equal(SPACES.filter(k => k === p).length, 2, `two ${p} spaces, so no part is a long hunt`); assert.deepEqual(PARTS, ['big', 'middle', 'head', 'carrot', 'coal', 'scarf', 'hat']);
  for (const p of PARTS) assert.ok(SPACES.includes(p), `a ${p} space`);
  const g = game.create(2); assert.equal(g.hud().hideClock, true); assert.equal(g.hud().words, null, 'no words in play');
});

test('the board: parts go on bottom to top; a later part waits in the basket and hops on when its turn comes; one it has just bounces', () => {
  const b = new Board(() => 0);
  const at = (k) => SPACES.indexOf(k);
  let r = b.land(at('head')); assert.equal(b.parts, 0); assert.equal(r.saved, 'head'); assert.deepEqual(b.waiting, ['head']);
  r = b.land(at('head')); assert.equal(r.have, true, 'already waiting: a bounce'); assert.deepEqual(b.waiting, ['head']);
  r = b.land(at('big')); assert.deepEqual(r.put, ['big']); assert.equal(b.parts, 1);
  r = b.land(at('middle')); assert.deepEqual(r.put, ['middle', 'head'], 'the head hops on from the basket'); assert.equal(b.parts, 3); assert.deepEqual(b.waiting, []);
  r = b.land(at('big')); assert.equal(r.have, true); assert.equal(b.parts, 3);
  assert.equal(b.next, 'carrot'); assert.equal(b.worth(at('carrot')), 2); assert.equal(b.worth(at('hat')), 1); assert.equal(b.worth(at('big')), 0);
});

test('clouds push the sun back; a puddle takes only the top accessory (hat, then scarf), never a ball or the face', () => {
  const b = new Board(() => 0), at = (k) => SPACES.indexOf(k);
  b.land(at('puddle')); assert.equal(b.parts, 0, 'nothing to take');
  b.sunStep(2); const r = b.land(at('cloud')); assert.ok(r.sunBack); assert.equal(b.sun, 1);
  b.parts = 5; b.land(at('puddle')); assert.equal(b.parts, 5, 'the face stays');
  b.parts = 7; let p = b.land(at('puddle')); assert.equal(p.lost, 'hat'); assert.equal(b.parts, 6);
  p = b.land(at('puddle')); assert.equal(p.lost, 'scarf'); assert.equal(b.parts, 5);
});

test('the sun at noon melts it; each melt takes two sun faces off the die, so after two the snowman can no longer melt (four suns since the playtest, 2026-12-16)', () => {
  const b = new Board(() => 0), suns = () => b.faces.filter(f => f === 'sun').length;
  assert.equal(suns(), 4); assert.equal(FACES.length, 10);
  b.parts = 4; b.sunStep(SUN_STEPS); assert.ok(b.melted);
  b.melt(); assert.equal(b.parts, 0); assert.equal(b.sun, 0); assert.equal(b.at, 0); assert.equal(b.cloudUsed, false);
  assert.equal(suns(), 2); b.melt(); assert.equal(suns(), 0); b.melt(); assert.equal(suns(), 0); assert.ok(b.faces.length >= 6, 'the snowflake faces stay');
});

test('tuned: a family that follows the gold glow (or the help) 4 times in 5 wins the first try about 3 times in 4, in about 10-30 turns', () => {
  let s = 11; const rng = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const N = 2000; let first = 0; const turns = [];
  for (let g = 0; g < N; g++){
    const b = new Board(rng); let t = 0, try1 = true;
    for (;;){ t++; const f = b.roll(); if (f === 'sun') b.sunStep(1); if (b.melted){ try1 = false; b.melt(); continue; }
      const h = b.hopsFor(f), d = rng() < 0.8 ? b.best(h) : (rng() < 0.5 ? 1 : -1); b.land(b.landing(h, d));
      if (b.won){ if (try1) first++; break; }
      if (!b.cloudUsed && b.sun >= WAVE_AT){ b.cloudUsed = true; b.sunStep(-1); } }
    turns.push(t);
  }
  turns.sort((a, z) => a - z); const win = first / N, med = turns[N >> 1];
  assert.ok(win > 0.7 && win < 0.9, `first-try wins ${win.toFixed(2)}`); assert.ok(med >= 10 && med <= 30, `median ${med} turns`);
});

test('a turn: a jump rolls, the active child\'s lean picks the way, the sledge hops there, then the next child\'s turn', () => {
  players(2); const g = game.create(2);
  assert.equal(g.active, 0); assert.equal(g.phase, 'roll');
  g.b.roll = () => 2; g._jumps = () => []; step(g, 0.5);
  let jumped = false; g._jumps = () => (jumped ? [] : (jumped = true, [1]));
  g.step(DT, W, H); assert.equal(g.phase, 'rolling', 'anyone\'s jump rolls'); assert.ok(g.score[1] >= 1);
  until(g, () => g.phase === 'choose', 5);
  let lean = -1; g._lean = () => lean;
  until(g, () => g.phase === 'hop', 3); assert.equal(g.dir, 1, 'leaning to the screen\'s left goes round the loop front-then-left');
  until(g, () => g.phase === 'land', 3); assert.equal(g.b.at, 2); assert.equal(SPACES[2], 'head');
  assert.deepEqual(g.b.waiting, ['head'], 'the head waits in the basket');
  until(g, () => g.phase === 'roll', 5); assert.equal(g.active, 1, 'the next child\'s turn');
  void lean;
});

test('a sun face climbs the sun a step and still hops one space', () => {
  players(1); const g = game.create(1); g.b.roll = () => 'sun'; g._jumps = seq([[0], []]);
  until(g, () => g.phase === 'choose', 5); assert.equal(g.b.sun, 1); assert.equal(g.hops, 1);
});

test('once a try, near noon, everyone waves the cloud over the sun; it slides back a step', () => {
  players(2); const g = game.create(2);
  g.b.sun = WAVE_AT; g.sunShown = WAVE_AT; g.b.roll = () => 1; g._jumps = seq([[0], []]); g._lean = () => -1;
  until(g, () => g.phase === 'wave', 10); assert.equal(g.card(), 'wave');
  g.waveTurns[0] = 8; g.waveTurns[1] = 8; g.step(DT, W, H);
  assert.equal(g.phase, 'puff'); assert.equal(g.b.sun, WAVE_AT - 1); assert.ok(g.b.cloudUsed);
});

test('the hat on wins: the snowman dances, then the game is over; the sun at noon melts it and a fresh try begins', () => {
  players(1); let g = game.create(1);
  g.b.parts = 6; g.b.at = SPACES.indexOf('hat') - 1; g.b.roll = () => 1; g._jumps = seq([[0], []]); g._lean = () => -1;
  until(g, () => g.phase === 'win', 10); assert.equal(g.scene, 'win'); step(g, WIN_SECS - 0.3); assert.ok(!g.over); step(g, 0.5); assert.ok(g.over);
  g = game.create(1); g.b.parts = 4; g.b.sun = SUN_STEPS - 1; g.b.roll = () => 'sun'; g._jumps = seq([[0], []]);
  until(g, () => g.phase === 'melt', 10); assert.equal(g.scene, 'melt');
  until(g, () => g.phase === 'roll', 10); assert.equal(g.b.parts, 0); assert.equal(g.b.sun, 0); assert.equal(g.b.tries, 1); assert.ok(!g.over);
});

test('nobody can get stuck: with nobody moving, the die rolls itself, the needed way fills itself, the cloud fills itself, and the game ends', () => {
  players(2); const g = game.create(2);
  step(g, HINT_AT + 0.5); assert.equal(g.phase, 'roll'); step(g, AUTO_AT - HINT_AT); assert.notEqual(g.phase, 'roll', 'the die rolled by itself');
  const ended = until(g, () => g.over, 3000);
  assert.ok(ended, 'it ended'); assert.ok(g.t < 1800, `in ${(g.t / 60).toFixed(1)} min`);
  void HELP_AT;
});

test('one team: winner null, quiet rows, the team total is everyone\'s stars', () => {
  players(2); const g = game.create(2); g._jumps = seq([[0, 1], []]); step(g, 2);
  assert.equal(g.winner(), null); const rows = g.tally(); assert.equal(rows.length, 2); assert.ok(rows.every(r => r.quiet));
  assert.equal(g.teamTotal(), Math.round(g.score[0] + g.score[1])); assert.match(g.summary(2), /snowman/);
});

test('the mouse plays it: a click rolls, the pointer\'s side chooses', () => {
  players(1); pose.mouse.active = true; pose.mouse.x = 0.5; const g = game.create(1); g.b.roll = () => 3;
  step(g, 0.5); pose.mouse.clicks = (pose.mouse.clicks || 0) + 1; g.step(DT, W, H); assert.equal(g.phase, 'rolling');
  until(g, () => g.phase === 'choose', 5); pose.mouse.x = 0.95; until(g, () => g.phase === 'hop', 3); assert.equal(g.dir, -1, 'the right card');
  pose.mouse.active = false;
});

test('every phase, the fades and the endings draw with the save stack balanced, alone and four together', () => {
  for (const n of [1, 4]){
    players(n); const g = game.create(n);
    const { c, st } = counting();
    g.b.sun = WAVE_AT - 1;
    for (let k = 0; k < 40000 && !g.over; k++){ if (k % 7 === 0) g.draw(c, W, H); g.step(DT, W, H); }
    assert.ok(g.over, `${n}: it ended`); g.draw(c, W, H); g.resultsView(true); g.holdStep(DT, W, H); g.draw(c, W, H);
    assert.equal(st.depth, 0); assert.equal(st.min, 0);
    /* and the melt */
    const m = game.create(n); m.b.sun = SUN_STEPS - 1; m.b.roll = () => 'sun'; m._jumps = seq([[0], []]);
    for (let k = 0; k < 600; k++){ if (k % 5 === 0) m.draw(c, W, H); m.step(DT, W, H); }
    assert.equal(st.depth, 0); assert.equal(st.min, 0);
  }
  const { c, st } = counting(); coverArt(c, 600, 600); coverArt(c, 1920, 1080); assert.equal(st.depth, 0);
});

test('a time limit (the playtest, 2026-12-11: one game of four was still going at 7 minutes): at the first roll after LIMIT the snowman finishes himself and the win plays', () => {
  assert.ok(LIMIT >= 300 && LIMIT <= 420, 'about six minutes');
  players(4); const g = game.create(4);
  g._jumps = () => []; step(g, 0.5);
  assert.equal(g.phase, 'roll'); assert.ok(!g.b.won);
  g.t = LIMIT - 0.01; step(g, 0.1);
  assert.equal(g.b.won, true); assert.equal(g.phase, 'win');
  until(g, () => g.over, WIN_SECS + 1); assert.equal(g.over, true, 'then the game ends as a win does');
});

test('the move card (left) and the sun meter (right) never cover the ring: every space and its piece stay between them', () => {
  for (const [w, h] of [[1920, 1080], [1280, 720], [1024, 768], [800, 600], [2560, 1080]]){
    const B = boardOf(w, h), card = slot(w, h, 'card'), meter = slot(w, h, 'goal'), n = SPACES.length;
    for (let i = 0; i < n; i++){
      const p = spaceAt(B, i), r = TILE_R * B.u * 1.05;
      if (p.y + r * 0.66 < card.y || p.y - r * 1.6 > card.y + card.h) continue;
      assert.ok(p.x - r > card.x + card.w, `space ${i} clears the card at ${w}x${h}`);
      assert.ok(p.x + r < meter.x, `space ${i} clears the sun meter at ${w}x${h}`);
    }
  }
});

test('the 3D board has the spaces in the 2D order and keeps the whole board on the screen, clear of the HUD', () => {
  const v = new SnowView3D(SPACES), B = boardOf(W, H); v.cam = { ...v.far };
  const flat = SPACES.map((_, i) => spaceAt(B, i)), solid = SPACES.map((_, i) => v.spot(i));
  assert.equal(ringSpots(6, 5).length, SPACES.length);
  for (let i = 0; i < SPACES.length; i++){
    const j = (i + 1) % SPACES.length, way = (a, b) => [Math.sign(Math.round((b.x - a.x) / 60)), Math.sign(Math.round((b.y - a.y) / 60))];
    assert.ok(way(flat[i], flat[j]).some((d, k) => d && d === way(solid[i], solid[j])[k]), `space ${i} to ${j} goes the same way`);
    assert.ok(solid[i].x > W * 0.12 && solid[i].x < W * 0.92 && solid[i].y > H * 0.16 && solid[i].y < H * 0.96, `space ${i} is on the screen`);
  }
});

test('without WebGL the game draws its 2D look', () => {
  players(2); const { c, st } = counting(), g = game.create(2, {}); g.step(DT, W, H);
  assert.equal(g._draw3D(c, W, H, 0), false); assert.equal(g._is3D(), false);
  g.draw(c, W, H); assert.equal(st.depth, 0); g.dispose();
});
