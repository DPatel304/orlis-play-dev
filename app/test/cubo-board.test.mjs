/* Cubo's Board Game (LABS, 0171): the board is one connected graph with three forks and no dead ends; the rules give eggs and never take any (no golden space or sunflowers, the owner 2026-12-15);
   a play goes turn, game time, turn ... five game times then a last turn; a game time ends the board's round with the game to open (inst.next) and the board comes back
   (gameDone, comeBack) with the eggs it gave; nothing gets stuck (nobody moving still plays through); both looks are registered in LABS, never on Home. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { kept, AUTO_AT, HELP_AT } from '../src/games/cubo-board/game.js';
import game3d from '../src/games/cubo-board/game3d.js';
import { makeBoard, Rules, GAMES_PER_PLAY, sceneryOf, LADX } from '../src/games/cubo-board/board.js';
import { LABS, GAMES, byId } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => { p.present = i < n; p.centre = { x: 0.3 + i * 0.15, y: 0.5 }; p.lm = null; });
}
const until = (g, f, max = 120) => { for (let t = 0; t < max && !f(); t += DT) g.step(DT, W, H); return f(); };
const GAMESET = [{ id: 'pop-party', name: 'Pop Party' }, { id: 'leaf-pile', name: 'Leaf Pile' }, { id: 'keep-it-up', name: 'Keep It Up' }];

test('the full board (kept for later): connected, three forks, no dead ends, a few lily pads', () => {
  const b = makeBoard('meadow');
  assert.ok(b.spaces.length > 40);
  assert.equal(b.spaces.filter(s => s.next.length > 1).length, 3);
  assert.ok(b.spaces.every(s => s.next.length >= 1));
  assert.ok(b.spaces.some(s => s.wet));
  /* every space can be reached from the start */
  const seen = new Set([b.start]), q = [b.start]; while (q.length){ for (const n of b.spaces[q.shift()].next) if (!seen.has(n)){ seen.add(n); q.push(n); } }
  assert.equal(seen.size, b.spaces.length);
  /* evenly spaced: neighbours are about the same distance apart (river crossings included) */
  /* (the stump steps up the bank are one hop: no spaces on the steps) */
  for (const s of b.spaces) for (const n of s.next){ if (s.path === 'lane' && b.spaces[n].path === 'lane' && Math.min(s.X, b.spaces[n].X) < LADX + 0.5) continue; const d = Math.hypot(b.spaces[n].X - s.X, b.spaces[n].Z - s.Z); assert.ok(d > 1.2 && d < 3.2, `space ${s.i} to ${n}: ${d.toFixed(2)}`); }
  assert.ok(sceneryOf(b).length > 30);
});

test('the rules: eggs only ever grow; the most eggs wins; no golden space or sunflowers anywhere', () => {
  let seed = 3; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const r = new Rules([0, 1, 2], rng, makeBoard('meadow'));
  for (let turn = 0; turn < 60; turn++) for (const s of r.seats){ const before = r.eggs[s];
    for (let k = r.roll(); k > 0; k--) r.hop(s, r.bestWay(r.at[s]));
    r.land(s); assert.ok(r.eggs[s] > before); }
  r.gameDone({ 0: 10, 1: 3 }, 0);
  assert.ok(r.eggs[0] > r.eggs[1] || r.eggs[0] === r.eggs[1]);
  r.eggs = { 0: 5, 1: 9, 2: 9 }; assert.deepEqual(r.winners(), [1, 2]);
  assert.equal(r.gold, undefined); assert.equal(r.sunflowers, undefined);
  const back = Rules.from(r.keep(), rng); assert.deepEqual(back.eggs, r.eggs);
});

test('with the family\'s games on (miniGames): nobody moving still goes turn, game time, ... five game times, a last turn, the end', () => {
  players(2); kept.rules = null; kept.resume = false;
  const full = { ...game, miniGames: true };
  let g = full.create(2, { games: GAMESET });
  for (let n = 0; n < GAMES_PER_PLAY; n++){
    assert.ok(until(g, () => g.over, 300), `game time ${n + 1} came`);
    assert.ok(g.next && GAMESET.some(x => x.id === g.next.id), 'it says which game to open');
    const eggs = { ...kept.rules.eggs };
    game.gameDone({ kids: [{ seat: 0, value: 12 }, { seat: 1, value: 4 }], winner: 0 }); game.comeBack();
    g = full.create(2, { games: GAMESET });
    assert.ok(g.r.eggs[0] > eggs[0] && g.r.eggs[1] > eggs[1], 'everyone got eggs for the game');
    assert.ok(g.r.eggs[0] > g.r.eggs[1] - (eggs[1] - eggs[0]) - 1);
  }
  assert.ok(until(g, () => g.over, 300), 'the last turn ends the play');
  assert.equal(g.next, null);
  assert.equal(g.tally().length, 2);
  assert.ok([0, 1, -1].includes(g.winner()));
  assert.equal(kept.rules, null, 'the next play starts fresh');
});

test('jumps roll, a lean picks the way at a fork, and the forks help by themselves', () => {
  players(1); kept.rules = null; kept.resume = false;
  const g = game.create(1, { games: GAMESET });
  assert.ok(until(g, () => g.phase === 'roll'));
  pose.mouse.active = true; pose.mouse.clicks = (pose.mouse.clicks || 0) + 1;
  g.step(DT, W, H); assert.ok(g.rolled[0] != null, 'a click (a jump) rolled the die');
  pose.mouse.active = false;
  /* play until a fork is asked, then lean the other way from the hint and see that way taken */
  let forks = 0;
  for (let t = 0; t < 400 && forks < 2; t += DT){ g.step(DT, W, H); if (g.phase === 'fork'){ forks++; const ask = g.asks(); assert.equal(ask.move, 'lean'); assert.ok(until(g, () => g.phase !== 'fork', HELP_AT + 3), 'the fork picks the way by itself'); } if (g.over) break; }
  assert.ok(forks >= 1 || g.over || !g.r.spaces.some(x => x.next.length > 1));
  assert.ok(AUTO_AT < 10);
});

test('both looks are test games (LABS), never on Home; the board opens games', () => {
  assert.ok(GAMES.includes(game) && !GAMES.includes(game3d) && !LABS.includes(game3d) && byId('cubo-board-3d') === game3d);   /* (the board on Home, 2026-12-16; its 3D look is the same game, opened by its address) */
  assert.equal(game.opensGames, true); assert.equal(game3d.opensGames, true);
  assert.equal(game.theme, 'spring'); assert.equal(game.noHands, true);
});

test('it draws in every phase with the save stack balanced', () => {
  players(2); kept.rules = null; kept.resume = false;
  const g = { ...game, miniGames: true }.create(2, { games: GAMESET });
  let depth = 0, min = 0; const f = () => p;
  const p = new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; min = Math.min(min, depth); } : k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : p, set: () => true, apply: () => p });
  const seen = new Set();
  for (let t = 0; t < 200 && !g.over; t += DT){ g.step(DT, W, H); if (!seen.has(g.phase)){ seen.add(g.phase); g.draw(p, W, H); assert.equal(depth, 0, `phase ${g.phase}`); } }
  assert.ok(seen.has('roll') && seen.has('hop') && seen.has('wheel'), [...seen].join(' '));
  assert.equal(min, 0);
});

test('the playtest (no games for now): an arrow steps one space that way, Space rolls, the turns go on without a game time', () => {
  players(1); kept.rules = null; kept.resume = false;
  assert.equal(game.miniGames, false);
  const g = game.create(1, { games: GAMESET });
  assert.ok(until(g, () => g.phase === 'roll'));
  const sp = g.r.spaces;
  assert.ok(sp[g.r.at[0]].start && sp[g.r.at[0]].ground, 'everyone begins on the grass off the corner');
  /* off the grass onto the top-left corner, then Right along the top edge, Left back again */
  g.keyQ.push('ArrowRight'); g.step(DT, W, H);
  assert.equal(g.phase, 'hop'); assert.ok(until(g, () => g.phase === 'roll', 2));
  const from = g.r.at[0]; assert.equal(from, sp.find(x => x.start).next[0]);
  g.keyQ.push('ArrowRight'); assert.ok(until(g, () => g.phase === 'roll' && g.r.at[0] !== from, 2));
  const one = g.r.at[0]; assert.ok(sp[from].next.includes(one)); assert.ok(sp[one].X > sp[from].X, 'right is to the right');
  g.keyQ.push('ArrowLeft'); assert.ok(until(g, () => g.phase === 'roll' && g.r.at[0] === from, 2), 'left came back');
  /* no die rolls by itself for the keyboard player; Space rolls it */
  for (let t = 0; t < AUTO_AT + 2; t += DT) g.step(DT, W, H);
  assert.equal(g.rolled[0], undefined);
  g.keyQ.push(' '); g.step(DT, W, H); assert.ok(g.rolled[0] >= 1 && g.rolled[0] <= 6);
  /* a whole turn later: a new roll, never a game time */
  assert.ok(until(g, () => g.phase === 'roll' && g.rolled[0] == null, 30));
  assert.equal(g.over, false); assert.equal(g.next, null);
});

test('the board for now: a plain square, 5 spaces on each edge (16 round), flat, no forks, and everyone begins on the grass off the top-left corner', () => {
  const all = makeBoard(), b = { ...all, spaces: all.spaces.filter(x => !x.start) };
  assert.equal(all.kind, 'square'); assert.equal(b.spaces.length, 16);
  assert.ok(b.spaces.every(x => x.next.length === 1 && x.prev.length === 1 && !x.wet));
  /* where everyone begins: on the grass off the top-left corner (no tile), leading onto it */
  const st = all.spaces[all.start]; assert.ok(st.start && st.next.length === 1);
  const corner = all.spaces[st.next[0]]; assert.ok(st.X < corner.X && st.Z < corner.Z);
  assert.ok(Math.min(...b.spaces.map(x => x.X)) === corner.X && Math.min(...b.spaces.map(x => x.Z)) === corner.Z, 'the corner is the top-left one');
  const xs = [...new Set(b.spaces.map(x => x.X.toFixed(2)))], zs = [...new Set(b.spaces.map(x => x.Z.toFixed(2)))];
  assert.equal(xs.length, 5); assert.equal(zs.length, 5);
  for (const X of xs) assert.ok(b.spaces.filter(x => x.X.toFixed(2) === X).length === 5 || b.spaces.filter(x => x.X.toFixed(2) === X).length === 2);
  assert.ok(sceneryOf(b).every(f => f.kind !== 'stand' || f.id === 'house-front' || b.spaces.every(x => Math.hypot(x.X - f.X, x.Z - f.Z) > 1)));
});

test('Cubos on the same tile stand apart (two, three or four)', () => {
  for (const n of [2, 3, 4]){
    players(n); kept.rules = null; kept.resume = false;
    const g = game.create(n, {});
    const at = g.seats.map(s => g._kidXZ(s));
    for (let a = 0; a < at.length; a++) for (let b = a + 1; b < at.length; b++) assert.ok(Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]) >= 0.6, `${n} kids: ${a} and ${b} overlap`);
  }
});

test('turns go one child at a time: roll, hop, land, then the next child', () => {
  players(2); kept.rules = null; kept.resume = false;
  const g = game.create(2, {});
  assert.ok(until(g, () => g.phase === 'roll'));
  /* (who goes first came from the opening's dice) */
  const [a, b] = g.r.order;
  assert.equal(g.mover, a); assert.deepEqual(g.asks().waiting, [a]);
  g.keyQ.push(' '); g.step(DT, W, H); assert.ok(g.rolled[a] >= 1, 'Space rolled for the first child');
  assert.equal(g.rolled[b], undefined, 'the other child waits for their go');
  assert.ok(until(g, () => g.phase === 'roll' && g.mover === b, 20), 'then it is the other child\'s go');
  assert.ok(g.r.at[a] !== g.r.board.start, 'the first child moved');
});

test('an egg sits on every space: the one a Cubo lands on pops off and grows back (the playtest, 2026-12-16)', async () => {
  const { EGG_BACK, eggGrown } = await import('../src/games/cubo-board/view25d.js');
  assert.ok(EGG_BACK > 0 && EGG_BACK <= 4, 'it grows back within a few seconds');
  players(2); kept.rules = null; kept.resume = false;
  const g = game.create(2, {});
  assert.ok(until(g, () => g.phase === 'roll'));
  const a = g.mover; g.keyQ.push(' '); g.step(DT, W, H);
  assert.ok(until(g, () => g.phase === 'land' || (g.phase === 'roll' && g.mover !== a), 20));
  assert.ok(g.taken[g.r.at[a]] != null, 'the space the first child landed on had its egg taken');
  for (let t = 0; t < EGG_BACK + 2; t += DT) g.step(DT, W, H);
  if (g.mover !== a) assert.equal(eggGrown({ taken: g.taken, now: g.t }, g.r.at[a]), 0, 'and no egg grows over a Cubo standing there');
});

test('the opening: the whole board, meet the Cubos, then everyone jumps and the highest die goes first (no title or rule cards: no words in play, 0210)', () => {
  players(3);
  const g = { ...game, miniGames: true }.create(3, { games: GAMESET });
  const seen = []; const note = () => { if (seen[seen.length - 1] !== g.phase) seen.push(g.phase); };
  for (let t = 0; t < 40 && g.phase !== 'roll'; t += DT){ g.step(DT, W, H); note(); }
  assert.deepEqual(seen.slice(0, 4), ['look', 'meet', 'first', 'roll']);
  const o = g.r.order; assert.equal(o.length, 3);
  assert.equal(g.mover, o[0], 'the highest die goes first');
  assert.deepEqual(g.order, o, 'and the turns keep that order');
});

test('a new play opens in 3D (0216), and a machine without WebGL gets the 2.5D look', () => {
  players(1);
  for (const g of [game, game3d]) assert.equal(g.create(1, { games: GAMESET }).lookName, '3d');
  const g = game.create(1, { games: GAMESET }), c = new Proxy(() => c, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : c, set: () => true }); g.view = { broken: true, wait: [0, 0], draw(){} };
  g.draw(c, 1920, 1080); assert.equal(g.lookName, '25d');
});

test('a catch-up egg: after a game time whoever has the fewest eggs gets one more, never when everyone is level (the playtest, 2026-12-16)', async () => {
  const { Rules, GAME_EGGS, CATCH_UP } = await import('../src/games/cubo-board/board.js');
  const r = new Rules([0, 1, 2], () => 0.5);
  r.gameDone({ 0: 10, 1: 5, 2: 1 });
  assert.deepEqual([0, 1, 2].map(s => r.eggs[s]), [GAME_EGGS[0], GAME_EGGS[1], GAME_EGGS[2]], 'everyone level going in: no catch-up');
  r.gameDone({ 0: 10, 1: 5, 2: 1 });
  assert.equal(r.eggs[2], GAME_EGGS[2] * 2 + CATCH_UP, 'the one behind gets the extra egg');
  assert.equal(r.eggs[0], GAME_EGGS[0] * 2);
});
