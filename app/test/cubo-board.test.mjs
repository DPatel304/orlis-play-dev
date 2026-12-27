/* Cubo's Board Game (LABS, 0171): the board is one connected graph with three forks and no dead ends; the rules: Silver Cubos, free to whoever gets there first, never taken away (the owner, 2026-12-25; no eggs);
   a play goes turn, game time, turn ... five game times then a last turn; a game time ends the board's round with the game to open (inst.next) and the board comes back
   (gameDone, comeBack) with its winner going first; nothing gets stuck (nobody moving still plays through); both looks are registered in LABS, never on Home. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { kept, AUTO_AT, HELP_AT } from '../src/games/cubo-board/game.js';
import game3d from '../src/games/cubo-board/game3d.js';
import { makeBoard, Rules, gamesFor, sceneryOf, LADX } from '../src/games/cubo-board/board.js';
import { HALF, STEP, sideOf, fold, unfold, place } from '../src/games/cubo-board/planet.js';
import { LABS, GAMES, byId } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => { p.present = i < n; p.centre = { x: 0.3 + i * 0.15, y: 0.5 }; p.lm = null; });
}
/* (most tests play the square, which they were written for; the pond board has its own below) */
const SQ = { board: 'square' }, POND = { board: 'pond' };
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

test('the rules: one Silver Cubo waits on a free space; reaching or passing it takes it and a new one appears; the longest train wins; no eggs', () => {
  let seed = 3; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const kind of ['meadow', 'square']){
    const r = new Rules([0, 1, 2], rng, makeBoard(kind)), sp = r.spaces; let took = 0;
    for (let turn = 0; turn < 60; turn++) for (const s of r.seats){
      const g = r.golden; assert.ok(!sp[g].wet && !sp[g].ground && !r.seats.some(o => r.at[o] === g), 'it waits on a dry space nobody stands on');
      const before = { ...r.buddies };
      for (let k = r.roll(); k > 0; k--){ const g = r.golden, h = r.hop(s, r.bestWay(r.at[s])); if (h.buddy){ took++; assert.equal(h.to, g, 'taken where it waited, passing or landing'); assert.notEqual(r.golden, g, 'and a new one appears elsewhere'); } }
      for (const o of r.seats) assert.ok(r.buddies[o] >= before[o], 'nobody ever loses one');
    }
    assert.ok(took > 2, `${kind}: Silver Cubos were taken (${took})`);
    assert.equal(r.seats.reduce((a, o) => a + r.buddies[o], 0), took);
    r.buddies = { 0: 1, 1: 4, 2: 4 }; assert.deepEqual(r.winners(), [1, 2]);
    assert.equal(r.eggs, undefined);
    const back = Rules.from(r.keep(), rng, r.board); assert.deepEqual(back.buddies, r.buddies); assert.equal(back.golden, r.golden);
  }
});

test('with the family\'s games on (miniGames): nobody moving still goes turn, game time, ... ten game times for two (nine for four: about 30 minutes), a last turn, the end', () => {
  players(2); kept.rules = null; kept.resume = false;
  const full = { ...game, miniGames: true };
  let g = full.create(2, { ...SQ, games: GAMESET });
  for (let n = 0; n < gamesFor(2); n++){
    assert.ok(until(g, () => g.over, 300), `game time ${n + 1} came`);
    assert.ok(g.next && GAMESET.some(x => x.id === g.next.id), 'it says which game to open');
    const win = n % 2;
    game.gameDone({ kids: [{ seat: 0, value: win ? 4 : 12 }, { seat: 1, value: win ? 12 : 4 }], winner: win }); game.comeBack();
    g = full.create(2, { ...SQ, games: GAMESET });
    assert.equal(g.r.order[0], win, 'the game\'s winner goes first next turn');
  }
  assert.ok(until(g, () => g.over, 300), 'the last turn ends the play');
  assert.equal(g.next, null);
  assert.equal(g.tally().length, 2);
  assert.ok([0, 1, -1].includes(g.winner()));
  assert.equal(kept.rules, null, 'the next play starts fresh');
});

test('jumps roll, a lean picks the way at a fork, and the forks help by themselves', () => {
  players(1); kept.rules = null; kept.resume = false;
  const g = game.create(1, { ...SQ, games: GAMESET });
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
  const g = game.create(1, { ...SQ, games: GAMESET });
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

test('the square (kept until the pond board is played): a plain square, 5 spaces on each edge (16 round), flat, no forks, and everyone begins on the grass off the top-left corner', () => {
  const all = makeBoard('square'), b = { ...all, spaces: all.spaces.filter(x => !x.start) };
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
  const g = game.create(2, SQ);
  assert.ok(until(g, () => g.phase === 'roll'));
  /* (who goes first came from the opening's dice) */
  const [a, b] = g.r.order;
  assert.equal(g.mover, a); assert.deepEqual(g.asks().waiting, [a]);
  g.keyQ.push(' '); g.step(DT, W, H); assert.ok(g.rolled[a] >= 1, 'Space rolled for the first child');
  assert.equal(g.rolled[b], undefined, 'the other child waits for their go');
  assert.ok(until(g, () => g.phase === 'roll' && g.mover === b, 20), 'then it is the other child\'s go');
  assert.ok(g.r.at[a] !== g.r.board.start, 'the first child moved');
});

test('a Cubo that gets to the crystal cube takes it: a party, it floats up into their bunch, the camera shows a new one appear out of reach, then the hops left go on (the owner, 2026-12-25 and 2026-12-26)', () => {
  players(2); kept.rules = null; kept.resume = false;
  const g = game.create(2, SQ);
  assert.ok(until(g, () => g.phase === 'roll'));
  const a = g.mover, next = g.r.spaces[g.r.at[a]].next[0];
  g.r.golden = next;   /* (one hop ahead: any roll passes it) */
  g.keyQ.push(' '); g.step(DT, W, H);
  assert.ok(until(g, () => g.phase === 'buddy', 20), 'a little party');
  assert.equal(g.r.buddies[a], 1); assert.notEqual(g.r.golden, next);
  const c = new Proxy(() => c, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : c, set: () => true });
  g.draw(c, W, H); assert.equal(g.prizes.length, 1, 'while it joins, only the bunch shows (the new one appears after)');
  const left = g.left, ahead = (i) => { let n = 0; for (let k = g.r.at[a]; k !== i; k = g.r.spaces[k].next[0]) n++; return n; };
  assert.ok(ahead(g.r.golden) > left, 'the new one is out of reach of the hops left');
  assert.ok(until(g, () => g.phase !== 'buddy', 5)); assert.equal(g.phase, 'reveal', 'the camera goes to the new one as it appears');
  if (left > 0){ assert.ok(until(g, () => g.phase === 'resume', 5)); g.draw(c, W, H); assert.deepEqual(g._dice(g.t).map(d => d.n), [left], 'the hops left still show: not a new roll');
    assert.ok(until(g, () => g.phase === 'hop', 5), 'then the hops go on'); }
  else assert.ok(until(g, () => g.phase === 'pass', 5), 'none left: the next turn');
  g.draw(c, W, H); assert.equal(g.prizes.length, 2, 'the bunch and the new one waiting');
});

test('the opening: the whole board, meet the Cubos, then everyone jumps and the highest die goes first (no title or rule cards: no words in play, 0210)', () => {
  players(3);
  const g = { ...game, miniGames: true }.create(3, { games: GAMESET });
  const seen = []; const note = () => { if (seen[seen.length - 1] !== g.phase) seen.push(g.phase); };
  for (let t = 0; t < 40 && g.phase !== 'roll'; t += DT){ g.step(DT, W, H); note(); }
  assert.deepEqual(seen.slice(0, 5), ['look', 'meet', 'first', 'intro', 'roll'], 'and each go begins with its Cubo waving');
  const o = g.r.order; assert.equal(o.length, 3);
  assert.equal(g.mover, o[0], 'the highest die goes first');
  assert.deepEqual(g.order, o, 'and the turns keep that order');
});

test('a new play opens in 3D (0216), and a machine without WebGL gets the 2.5D look', () => {
  players(1);
  for (const g of [game, game3d]) assert.equal(g.create(1, { games: GAMESET }).lookName, '3d');
  const g = game.create(1, { ...SQ, games: GAMESET }), c = new Proxy(() => c, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : c, set: () => true }); g.view = { broken: true, wait: [0, 0], draw(){} };
  g.draw(c, 1920, 1080); assert.equal(g.lookName, '25d');
});

test('after a game time its winner goes first; with no winner, the turns keep their order', async () => {
  const { Rules } = await import('../src/games/cubo-board/board.js');
  const r = new Rules([0, 1, 2], () => 0.5); r.order = [2, 0, 1];
  r.gameDone({ 0: 10, 1: 5, 2: 1 }); assert.deepEqual(r.order, [0, 2, 1]);
  r.gameDone({ 0: 1, 1: 5, 2: 1 }, 1); assert.deepEqual(r.order, [1, 0, 2]);
  r.gameDone({}); assert.deepEqual(r.order, [1, 0, 2]);
});

test('the roll is a moment: the die spins, slowing, and lands on the number rolled; on a child\'s go the camera is in close on them (the owner, 2026-12-26)', async () => {
  const { SPIN_SECS } = await import('../src/games/cubo-board/game.js');
  players(2); kept.rules = null; kept.resume = false;
  const g = game.create(2, SQ);
  assert.ok(until(g, () => g.phase === 'roll'));
  const far = g._camFor('far'); for (let i = 0; i < 60; i++) g.step(DT, W, H);
  assert.ok(g.cam.s > far.s * 1.5, 'zoomed in on whose go it is');
  g.r.roll = () => 2; let k = g.r.at[g.mover]; for (let i = 0; i < 6; i++) k = g.r.spaces[k].next[0]; g.r.golden = k;   /* (no crystal on the way) */
  g.keyQ.push(' '); g.step(DT, W, H); const n = g.rolled[g.mover], faces = new Set();
  for (let t = 0; t < SPIN_SECS - DT; t += DT){ g.step(DT, W, H); faces.add(g.face); }
  assert.equal(g.phase, 'roll', 'still spinning, no hop yet'); assert.ok(faces.size > 2, 'the faces change as it spins');
  assert.ok(until(g, () => g.landed, 1)); assert.equal(g.face, n, 'it lands on the number rolled');
  assert.ok(until(g, () => g.phase === 'land' || g.phase === 'space', 20)); for (let i = 0; i < 20; i++) g.step(DT, W, H);
  assert.ok(g.cam.s > far.s * 1.5, 'and stays on them as they land (the owner, 2026-12-26: turns felt rushed)');
});

test('spaces that do something (off for now, ready to come back), once a go: a spring and a gust carry the Cubo on, a gift is another roll; nothing is taken (the owner, 2026-12-26)', async () => {
  const { SPECIAL, SPRING_HOPS, WIND_HOPS } = await import('../src/games/cubo-board/board.js');
  for (const [kind, on] of [['spring', SPRING_HOPS], ['wind', WIND_HOPS], ['gift', 0]]){
    players(2); kept.rules = null; kept.resume = false;
    const g = game.create(2, SQ); assert.ok(until(g, () => g.phase === 'roll'));
    const s = g.mover, to = SPECIAL[kind][0], had = { ...g.r.buddies }; g.r.spaces[to].kind = kind;   /* (the spaces are off for now: SPECIAL_ON) */ g.r.at[s] = (to - 1 + 16) % 16; g.r.roll = () => 1; g.r.golden = 0;
    g.keyQ.push(' '); assert.ok(until(g, () => g.phase === 'space', 10), kind); assert.equal(g.r.at[s], to);
    assert.ok(until(g, () => g.phase === (kind === 'gift' ? 'roll' : 'land'), 10), kind);
    if (kind === 'gift'){ assert.equal(g.mover, s, 'the same child rolls again'); assert.equal(g.rolled[s], undefined); }
    else assert.equal(g.r.at[s], (to + on) % 16, `${kind} carries them ${on} on`);
    for (const o of g.seats) assert.ok(g.r.buddies[o] >= had[o], 'nothing taken');
  }
});

test('while a child has their go, the others stand beside their space, off the road (the owner, 2026-12-26)', () => {
  players(3); kept.rules = null; kept.resume = false;
  const g = game.create(3, SQ), sp = g.r.spaces;
  assert.ok(until(g, () => g.phase === 'roll' && g.r.turns > 1 && g.seats.some(s => s !== g.mover && !sp[g.r.at[s]].start), 200));
  for (const s of g.seats) if (s !== g.mover && !sp[g.r.at[s]].start){ const [X, Z] = g._kidXZ(s), q = sp[g.r.at[s]]; assert.ok(Math.hypot(X - q.X, Z - q.Z) > 0.9, `seat ${s} aside`); }
  for (const o of g.seats) g.r.at[o] = g.r.at[g.mover];   /* (all on one space: the one whose go it is still stands in its middle) */
  { const q = sp[g.r.at[g.mover]], [X, Z] = g._kidXZ(g.mover); assert.ok(Math.hypot(X - q.X, Z - q.Z) < 0.01, 'whose go it is: in the middle of their space'); }
});

test('the handover: the landing, the whole board, then "Pink\'s turn!" (recorded) before the die; nobody winks at their die (the owner, 2026-12-26)', async () => {
  const { turnLine, PASS_SECS, INTRO_SECS } = await import('../src/games/cubo-board/game.js');
  const { clipsFor } = await import('../src/audio/voice.js');
  players(4); kept.rules = null; kept.resume = false;
  const g = game.create(4, SQ);
  for (const s of g.seats) assert.ok(clipsFor(turnLine(s)), `"${turnLine(s)}" is recorded`);
  assert.ok(until(g, () => g.phase === 'roll', 40)); g.r.roll = () => 2;
  let k = g.r.at[g.mover]; for (let i = 0; i < 6; i++) k = g.r.spaces[k].next[0]; g.r.golden = k;   /* (no crystal on the way) */
  assert.ok(until(g, () => g.phase === 'land', 40));
  assert.ok(until(g, () => g.phase === 'pass', 5)); assert.equal(g.mover, -1, 'between goes nobody is in close');
  const t0 = g.t; assert.ok(until(g, () => g.phase === 'intro', 5)); assert.ok(g.t - t0 >= PASS_SECS - 0.05);
  assert.equal(g.dice.length, 0, 'no die while their turn is said');
  const winker = g.seats.find(s => g._lookOf(s).face.eyes === 'wink' && s !== g.mover);
  if (winker != null){ const was = g.mover; g.mover = winker; assert.equal(g._lookOf(winker).face.eyes, 'dot', 'eyes open on their go'); g.mover = was; }
  assert.ok(until(g, () => g.phase === 'roll', INTRO_SECS + 0.5));
});

test('a mini game\'s winner goes first and rolls two dice on their next go, once; the hops count down on the two dice (the owner, 2026-12-26)', () => {
  const r = new Rules([0, 1, 2]); r.gameDone({ 0: 1, 1: 5, 2: 2 }, 1);
  assert.deepEqual(r.order.slice(0, 1), [1]); assert.deepEqual(r.two, [1]);
  players(2); kept.rules = null; kept.resume = false;
  const g = game.create(2, SQ);
  assert.ok(until(g, () => g.phase === 'roll'));
  const s = g.mover; g.r.two = [s]; g.r.roll = () => 5;
  let k = g.r.at[s]; for (let i = 0; i < 12; i++) k = g.r.spaces[k].next[0]; g.r.golden = k;   /* (no crystal on the way) */
  g.step(DT, W, H); assert.equal(g._dice(g.t).length, 2, 'two dice wait for the jump');
  g.keyQ.push(' '); g.step(DT, W, H);
  assert.equal(g.rolled[s], 10); assert.deepEqual(g.r.two, [], 'only once');
  assert.ok(until(g, () => g.phase === 'hop' && g.left === 9, 10));
  assert.deepEqual(g._dice(g.t).map(d => d.n), [5, 4], 'the right die counts down first');
  assert.ok(until(g, () => g.phase === 'land', 20), 'all ten hops, then the landing');
});

test('Round the pond (the owner, 2026-12-26): about 30 spaces, one fork, four spaces that do something, two crystals out at once, everyone begins on the grass', () => {
  const b = makeBoard('pond'), sp = b.spaces.filter(x => !x.start), forks = sp.filter(x => x.next.length > 1);
  assert.equal(b.kind, 'pond'); assert.ok(sp.length >= 28 && sp.length <= 32, `${sp.length} spaces`);
  assert.equal(forks.length, 1); assert.equal(sp.filter(x => x.kind).length, 4);
  assert.ok(sp.every(x => x.next.length >= 1 && x.prev.length >= 1 && !x.wet), 'no dead ends');
  const st = b.spaces[b.start]; assert.ok(st.start && st.ground && st.next.length === 1);
  const r = new Rules([0, 1, 2, 3], Math.random, b);
  assert.equal(r.gold.length, 2); assert.notEqual(r.gold[0], r.gold[1]); assert.ok(r.gold.every(i => !b.spaces[i].kind && !b.spaces[i].start));
  /* both ways at the fork come back to the loop, and the default way is the one nearer a crystal */
  const f = forks[0].i, [a, c] = b.spaces[f].next, near = (w) => Math.min(...r.gold.map(g => r.hops(w)[g]));
  assert.ok(r.hops(a)[f] != null && r.hops(c)[f] != null);
  assert.equal(b.spaces[f].next[r.bestWay(f)], near(a) <= near(c) ? a : c);
  /* taking one crystal leaves the other and puts a new one out of reach of the hops left */
  r.at[0] = b.spaces[r.gold[0]].prev[0]; const other = r.gold[1], got = r.stepTo(0, r.gold[0], 5);
  assert.ok(got.buddy); assert.equal(r.gold[1], other); assert.ok(r.hops(r.at[0])[r.gold[0]] > 5);
});

test('on the pond board a turn plays through, and nobody leaning at the fork goes the default way', () => {
  players(2); kept.rules = null; kept.resume = false;
  const g = game.create(2, POND);
  assert.equal(g.r.board.kind, 'pond');
  const f = g.r.spaces.findIndex(x => x.next.length > 1);
  assert.ok(until(g, () => g.phase === 'roll', 40)); const s = g.mover; g.r.at[s] = g.r.spaces[f].prev[0]; g.r.roll = () => 3; g.r.gold = g.r.spaces.filter(x => !x.start && !x.kind && !(g.r.hops(f)[x.i] < 6)).slice(0, 2).map(x => x.i);   /* (no crystal on the way) */
  const best = g.r.spaces[f].next[g.r.bestWay(f)];
  g.keyQ.push(' ');
  assert.ok(until(g, () => g.phase === 'fork', 10), 'the fork asks');
  assert.ok(until(g, () => g.phase !== 'fork', 12), 'and goes on by itself');
  assert.equal(g.r.at[s], best);
  assert.ok(until(g, () => g.phase === 'pass', 20), 'then the next child');
});

test('the cube planet (the owner, 2026-12-27): 30 clean spaces round four sides of a cube, one shortcut over an edge, every hop the same length', () => {
  const b = makeBoard(), sp = b.spaces.filter(x => !x.start), forks = sp.filter(x => x.next.length > 1);
  assert.equal(b.kind, 'planet'); assert.equal(sp.length, 30); assert.equal(forks.length, 1); assert.equal(new Set(sp.map(x => sideOf(x.X))).size, 4);
  assert.ok(sp.every(x => !x.kind && x.next.length >= 1 && x.prev.length >= 1), 'clean, no dead ends');
  assert.equal(b.flat.spaces.length, b.spaces.length, 'the 2.5D look has every space too');
  for (const x of sp) for (const n of x.next){
    const o = unfold(x, b.spaces[n]), back = fold(o.X, o.Z); assert.ok(Math.abs(Math.hypot(o.X - x.X, o.Z - x.Z) - STEP) < 1e-6, `${x.i} to ${n}`);
    assert.ok(Math.hypot(back[0] - b.spaces[n].X, back[1] - b.spaces[n].Z) < 1e-6);
    /* a hop goes round an edge smoothly: no jump in where a Cubo is, or in which way is up */
    let was = null; for (let k = 0; k <= 50; k++){ const at = place(x.X + (o.X - x.X) * k / 50, x.Z + (o.Z - x.Z) * k / 50, 0.7), v = [...at.p, ...at.up]; if (was) assert.ok(Math.hypot(...v.map((a, i) => a - was[i])) < 0.25); was = v; }
  }
});

test('on the planet a turn plays through in the 2.5D look too, and in 3D the camera follows a hop over an edge', () => {
  players(2); kept.rules = null; kept.resume = false;
  const g = game.create(2, {}); assert.ok(until(g, () => g.phase === 'roll', 40));
  const s = g.mover, edge = g.r.spaces.find(x => x.next.some(n => !x.start && sideOf(g.r.spaces[n].X) !== sideOf(x.X))).i, seen = [];
  g.view = { P: () => [0, 0], follow: (X, Z, way) => { seen.push([X, Z, ...way]); return { x: X, z: Z }; }, whole: () => ({ x: 0, z: 0 }), wait: [0, 0] };   /* (a stand-in for the 3D look) */
  g.r.at[s] = edge; g.r.roll = () => 1; g.r.gold = [20, 21]; g.shown = {}; g.keyQ.push(' '); assert.ok(until(g, () => g.phase === 'hop', 10)); seen.length = 0; assert.ok(until(g, () => g.phase === 'land', 10));
  assert.ok(new Set(seen.map(v => sideOf(v[0]))).size === 2, 'it starts on one side and lands on the next'); assert.ok(seen.every(v => Math.abs(Math.hypot(v[2], v[3]) - 1) < 1e-6));
});

test('the camera never goes inside the planet, flying from any space to any other', async () => {
  const { viewOf } = await import('../src/games/cubo-board/planet3d.js'), b = makeBoard(), v = viewOf(b); Object.assign(v, { W: 1920, H: 1080 });
  const shots = b.spaces.flatMap(x => { const n = unfold(x, b.spaces[x.next[0]]), d = Math.hypot(n.X - x.X, n.Z - x.Z); return [() => v.follow(x.X, x.Z, [(n.X - x.X) / d, (n.Z - x.Z) / d]), () => v.whole(x.X, x.Z)]; });
  for (const from of shots) for (const to of shots){
    v.cam = {}; v.cam = { ...from() }; const want = to();
    for (let i = 0; i < 90; i++){ for (const k in want) v.cam[k] += (want[k] - v.cam[k]) * 0.07; v.P(0, 0); assert.ok(Math.max(...v.camera.position.toArray().map(Math.abs)) > HALF + 2); }
  }
});
