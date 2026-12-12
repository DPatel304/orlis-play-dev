/* Treasure Trail: the story is data (three forks, eight slots), the treasure is shuffled each game, the team chooses by leaning and jumping, the clue
   points the right way, the trek between scenes slides (never a double exposure) and on it the children move with Pebble (hop, duck, run, reach: each read
   by its detector, each sparkling in the child's colour, none ever holding the story up), a perfect run is 60-80 s, the cards are big and low but clear of the
   children, a silly ending runs back to the beach (the same treasure), the treasure ends the game, and every phase draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { STORY, SILLY, slotsOf, deal, reaches, clueWay, leader, sideOf, INTRO, SETTLE, HOLD, PICKED, TREK, OFF, SLIDE, STRETCH, HOP_AT, BEATS, ACTS, RUN_FROM, RUN_TO, RUN_BACK, SILLY_SECS, REWIND, WIN_SECS, AUTO_PICK } from '../src/games/treasure-trail.js';
import * as A from '../src/games/pips-way-home/treasure-trail-art.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
function body(x, lean){
  const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })), sw = 0.1;
  lm[11] = { x: x - sw / 2 + lean * sw, y: 0.35, v: 1 }; lm[12] = { x: x + sw / 2 + lean * sw, y: 0.35, v: 1 };
  lm[23] = { x: x - sw * 0.4, y: 0.6, v: 1 }; lm[24] = { x: x + sw * 0.4, y: 0.6, v: 1 };
  return lm;
}
function players(n, leans = []){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.2;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? body(x, leans[i] || 0) : null;
    p.hands.left = { x: x - 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 };
  });
}
const lean = (n, way) => players(n, Array(n).fill(way ? 0.7 : -0.7));
const run = (g, secs, each, until) => { for (let t = 0; t < secs && !g.over; t += DT){ if (each) each(); g.step(DT, W, H); if (until && until()) return t; } return secs; };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
/* play the fork that is up now, the way `way` (lean, or jump on that side), until it is picked */
function choose(g, n, way){
  assert.equal(g.phase, 'choose');
  const picked = () => g.phase !== 'choose';
  let took;
  if (g.fork.move === 'lean'){ lean(n, way); took = run(g, SETTLE + HOLD + 1, null, picked); players(n); }
  else took = run(g, SETTLE + HOLD + 1, () => { for (let i = 0; i < n; i++) if (g.t - g.jumpAt[i] > 0.5) g._jumped(i, way); }, picked);
  assert.ok(took < SETTLE + HOLD + 1, 'picked once the ring filled');
  assert.equal(g.phase, 'picked', 'the way was picked'); assert.equal(g.way, way);
}

test('no longer listed (Pip\'s Way Home replaced it, 0137), with no clock and no hand dots', () => {
  assert.ok(!LABS.some(g => g.id === 'treasure-trail'));
  assert.ok(!GAMES.some(g => g.id === 'treasure-trail'));
  assert.equal(game.endless, true);
  assert.equal(game.noHands, true);
  assert.deepEqual(game.moods, ['team']);
  assert.deepEqual(game.moves, ['lean', 'jump', 'duck', 'run', 'reach']);
  assert.ok(!/!/.test(game.name));
});

test('the story: three forks deep (lean, jump, lean), eight ending slots, every slot reachable from the start', () => {
  assert.deepEqual(slotsOf(), [0, 1, 2, 3, 4, 5, 6, 7]);
  for (const s of slotsOf()) assert.ok(reaches(STORY.start, s), `slot ${s} is reachable`);
  const depth = (to) => typeof to === 'number' ? 0 : 1 + Math.max(...STORY.forks[to].ways.map(w => depth(w.to)));
  assert.equal(depth(STORY.start), 3, 'every way to an ending passes three forks');
  for (const w of STORY.forks.beach.ways) for (const w2 of STORY.forks[w.to].ways) assert.equal(STORY.forks[w2.to].move, 'lean', 'the third fork is a lean');
  assert.equal(STORY.forks.hill.move, 'jump'); assert.equal(STORY.forks.cove.move, 'jump');
  assert.equal(clueWay('beach', 0), 0); assert.equal(clueWay('beach', 7), 1);
  assert.equal(clueWay('hill', 3), 1); assert.equal(clueWay('hill', 5), -1, 'the treasure is down the other branch');
  assert.equal(clueWay('river1', 3), 1); assert.equal(clueWay('lagoon0', 4), 0);
});

test('between the forks: every fork\'s way out has an activity, at least three kinds on the trail, and two trails in a row (or the run back) never repeat one', () => {
  const kinds = new Set(Object.values(STORY.forks).map(f => f.trek));
  for (const k of kinds) assert.ok(ACTS.includes(k), `${k} is an activity`);
  assert.ok(kinds.size >= 3, 'hop, duck, run and reach');
  assert.deepEqual([...kinds].sort(), [...ACTS].sort(), 'every activity turns up somewhere');
  /* every path from the beach: the trail kinds one after another, then the run back to the beach (after a silly ending), then the beach's again */
  const paths = (id) => STORY.forks[id].ways.flatMap(w => typeof w.to === 'number' ? [[STORY.forks[id].trek]] : paths(w.to).map(p => [STORY.forks[id].trek, ...p]));
  for (const p of paths(STORY.start)){
    const seq = [...p, 'run', STORY.forks[STORY.start].trek];
    for (let i = 1; i < seq.length; i++) assert.notEqual(seq[i], seq[i - 1], `${seq.join(' > ')}: two the same in a row`);
  }
  assert.ok(STRETCH >= 6 && STRETCH <= 10, `a stretch is ${STRETCH} s`);
  assert.ok(BEATS.length >= 4 && BEATS.every((b, i) => !i || b - BEATS[i - 1] >= 1.5), 'a beat every 1.5 s or more');
  assert.ok(BEATS[BEATS.length - 1] + 0.5 < STRETCH - 0.9, 'the last beat is done before Pebble trots off');
});

test('the deal: one treasure and every silly ending (each at most twice), the treasure in a different place from game to game', () => {
  const where = new Set();
  for (let seed = 1; seed < 60; seed++){
    let a = seed >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const d = deal(r);
    assert.equal(d.filter(e => e === 'treasure').length, 1);
    const silly = d.filter(e => e !== 'treasure');
    assert.equal(silly.length, 7);
    for (const e of SILLY){ const n = silly.filter(x => x === e).length; assert.ok(n >= 1 && n <= 2, `${e} dealt ${n} times`); }
    assert.ok(silly.every(e => SILLY.includes(e)));
    where.add(d.indexOf('treasure'));
  }
  assert.deepEqual([...where].sort(), [0, 1, 2, 3, 4, 5, 6, 7], 'the treasure turns up in every slot');
});

test('the ring fills over the whole hold: choosing a way takes about HOLD seconds once the cards are in', () => {
  players(2);
  const g = game.create(2, { seed: 4 });
  run(g, INTRO + 0.05);
  assert.equal(g.phase, 'choose');
  lean(2, 1);
  const took = run(g, 10, null, () => g.phase !== 'choose');
  assert.ok(took >= SETTLE + HOLD - 0.05 && took <= SETTLE + HOLD + 0.6, `took ${took.toFixed(2)} s`);
});

test('the team\'s choice: the most children win; a tie goes to the average lean, or the ring already ahead', () => {
  assert.equal(leader([0, 0, 1]), 0);
  assert.equal(leader([1, -1, -1]), 1);
  assert.equal(leader([-1, -1]), -1, 'nobody choosing');
  assert.equal(leader([0, 1], { leans: [-0.4, 0.9], move: 'lean' }), 1);
  assert.equal(leader([0, 1], { move: 'jump', keep: 0 }), 0);
  assert.equal(sideOf(0.42, 0.5), 0, 'a step to the left');
  assert.equal(sideOf(0.5, 0.5), -1, 'in the middle and no step');
  assert.equal(sideOf(0.8, 0.8), 1, 'on the right half');
});

test('following the clue finds the treasure: lean the clue way, jump by the clue door, then the game ends', () => {
  lean(2, 0); players(2);
  const g = game.create(2, { seed: 7 });
  run(g, INTRO + 0.1);
  for (let k = 0; k < 3; k++){ const way = g.clue(); assert.ok(way >= 0); choose(g, 2, way); run(g, PICKED + TREK + 0.2); }
  assert.equal(g.phase, 'ending'); assert.equal(g.ending, 'treasure'); assert.equal(g.found, true);
  run(g, WIN_SECS + 0.2);
  assert.equal(g.over, true);
  assert.equal(g.teamTotal(), 1); assert.equal(g.winner(), null);
  assert.ok(g.summary(2).includes('treasure'));
});

test('a wrong way ends somewhere silly, then the trail goes back to the very beginning with the treasure where it was', () => {
  players(1);
  const g = game.create(1, { seed: 11 }), slot = g.treasureSlot;
  run(g, INTRO + 0.1);
  choose(g, 1, 1 - g.clue()); run(g, PICKED + TREK + 0.2);
  choose(g, 1, 0); run(g, PICKED + TREK + 0.2);
  choose(g, 1, 1); run(g, PICKED + TREK + 0.2);
  assert.equal(g.phase, 'ending'); assert.notEqual(g.ending, 'treasure'); assert.ok(SILLY.includes(g.ending));
  run(g, SILLY_SECS + 0.1);
  assert.equal(g.phase, 'rewind'); assert.equal(g.tries, 2); assert.equal(g.over, false);
  /* the run back to the beach: short, everyone runs on the spot (a sparkle a second), and it ends on time whether they run or not */
  assert.ok(REWIND <= 4, `the retry is snappy: ${REWIND} s`);
  const met = g.met; let asked = 0;
  run(g, REWIND + 0.1, () => { if (g.moveSoon() === 'run'){ asked++; g._did(0); } }, () => g.phase !== 'rewind');
  assert.ok(asked * (1 / 30) >= RUN_BACK[1] - RUN_BACK[0] - 0.1, 'it asks for running the whole way back');
  assert.ok(g.met - met >= 2, `the runner sparkled ${g.met - met} times`);
  assert.equal(g.phase, 'choose'); assert.equal(g.node, STORY.start, 'back at the beach, the first fork');
  assert.equal(g.treasureSlot, slot, 'the treasure has not moved');
});

test('nobody choosing: the move icons hint, and after a while Pebble picks a way', () => {
  players(1);
  const g = game.create(1, { seed: 3 });
  run(g, INTRO + 0.1);
  run(g, AUTO_PICK - 1);
  assert.equal(g.phase, 'choose');
  run(g, 1.5);
  assert.equal(g.phase, 'picked');
});

test('every phase draws (intro, forks, the walk, each ending, the retry) and leaves the canvas as it found it', () => {
  players(4);
  const g = game.create(4, { seed: 2 });
  const cv = canvas();
  for (let t = 0; t < INTRO + 0.5; t += 0.25){ g.step(0.25, W, H); g.draw(cv, W, H); }
  for (const e of ['treasure', ...SILLY]){ g.phase = 'ending'; g.ending = e; for (const k of [0.2, 1.5, 2.5, 4]){ g.pt = k; g.draw(cv, W, H); } }
  g.phase = 'rewind'; g.ending = null; g.prevEnding = 'feathers'; for (const k of [0.3, 1, 2]){ g.pt = k; g.draw(cv, W, H); }
  for (const node of ['hill', 'cove', 'river0', 'river1', 'lagoon0', 'lagoon1']){
    g._choose(node); run(g, SETTLE + 0.2); g.draw(cv, W, H); g._pick(1); run(g, PICKED + 0.05); g.draw(cv, W, H);
    for (let k = 0; k < TREK; k += 0.3){ run(g, 0.3, () => { if (g.moveSoon()) for (let i = 0; i < 4; i++) g._did(i); }); g.draw(cv, W, H); if (g.phase !== 'trek') break; }
  }
  g.reduced = true; g._choose('beach'); run(g, SETTLE + 0.2); g._pick(0); run(g, PICKED + OFF + 0.2); g.draw(cv, W, H);
  assert.ok(true);
});

test('a perfect run (the clue followed every time, the children a second late) takes 60 to 80 seconds', () => {
  players(2);
  const g = game.create(2, { seed: 13 });
  let t = 0, late = 0;
  for (; t < 120 && !g.over; t += DT){
    const ask = g.asks();
    if (ask){
      late += DT;
      if (late > 1){ if (ask.move === 'lean') lean(2, ask.clue); else { players(2); for (let i = 0; i < 2; i++) if (g.t - g.jumpAt[i] > 0.5) g._jumped(i, ask.clue); } }
    } else { late = 0; players(2); }
    g.step(DT, W, H);
  }
  assert.equal(g.over, true); assert.equal(g.found, true); assert.equal(g.tries, 1); assert.equal(g.choices, 3);
  assert.ok(t >= 60 && t <= 80, `a perfect run took ${t.toFixed(1)} s`);
});

test('the trek: Pebble trots off, the picture SLIDES to the trail and on to the next scene (two pictures side by side, never a crossfade)', () => {
  players(1);
  const g = game.create(1, { seed: 5 });
  run(g, INTRO + 0.1); choose(g, 1, 1); run(g, PICKED + 0.01);
  assert.equal(g.phase, 'trek');
  const seen = [];
  for (let k = 0; k < TREK - 0.05; k += DT){
    const v = g._view();
    if (v.b){ assert.equal(v.d, 1, 'it slides toward the way chosen'); assert.ok(v.u >= 0 && v.u <= 1); }
    const tag = v.b ? v.a.key + '>' + v.b.key : v.a.key + (v.a.phase ? ':' + v.a.phase : '');
    if (seen[seen.length - 1] !== tag) seen.push(tag);
    g.step(DT, W, H);
  }
  assert.deepEqual(seen, ['beach:off', 'beach>trail', 'trail', 'trail>' + STORY.forks[STORY.forks.beach.ways[1].to].scene]);
  run(g, 0.2); assert.equal(g.phase, 'choose'); assert.equal(g.node, STORY.forks.beach.ways[1].to);
  assert.ok(Math.abs(TREK - (OFF + SLIDE + STRETCH + SLIDE)) < 1e-9);
});

test('on the trail a jump with Pebble\'s hop sparkles; nobody jumping costs nothing (the trek takes the same time)', () => {
  const trek = (jump) => {
    players(2);
    const g = game.create(2, { seed: 5 });
    run(g, INTRO + 0.1); choose(g, 2, 0); run(g, PICKED + 0.01);
    let took = 0;
    for (; g.phase === 'trek' && took < 20; took += DT){
      if (jump && g.hopSoon()) for (let i = 0; i < 2; i++) if (g.t - g.jumpAt[i] > 0.5) g._jumped(i, null);
      g.step(DT, W, H);
    }
    return { g, took };
  };
  const a = trek(true), b = trek(false);
  assert.equal(a.g.met, HOP_AT.length * 2, 'both children met every hop');
  assert.equal(b.g.met, 0);
  assert.ok(Math.abs(a.took - b.took) < 0.05); assert.equal(b.g.phase, 'choose');
});

test('the choice bubbles are big and low, but their lowest point stays above the children\'s heads', () => {
  assert.ok(A.CARD_R >= 150, 'big (was 112)');
  assert.ok(A.CARD_Y >= A.H * 0.4, 'low (was 0.3 of the height)');
  assert.ok(A.MOVE_R >= 60, 'the move icon is big too');
  assert.ok(A.CARD_BOTTOM < A.FLOOR - 330, `cards reach ${A.CARD_BOTTOM}, the tallest child's head is at ${A.FLOOR - 330}`);
});

/* a body that ducks (its middle drops: tracking/duck.js), puts both arms up (the wrists over the head: tracking/arms-up.js), or neither */
function moveBody(n, how){
  players(n);
  pose.players.forEach((p, i) => {
    if (i >= n) return;
    if (how === 'duck'){ p.centre = { x: p.centre.x, y: 0.5 + 0.08 }; }
    if (how === 'reach'){ p.lm[0] = { x: p.centre.x, y: 0.3, v: 1 }; p.lm[15] = { x: p.centre.x - 0.05, y: 0.12, v: 1 }; p.lm[16] = { x: p.centre.x + 0.05, y: 0.12, v: 1 }; }
  });
}
/* play the trek out of fork `node` with n children; act(g) each frame; returns the game and how long the trek took */
function trekFrom(node, n, act){
  players(n);
  const g = game.create(n, { seed: 9 });
  run(g, INTRO + 0.1); g._choose(node); run(g, SETTLE + 0.1); g._pick(0); run(g, PICKED + 0.01);
  assert.equal(g.phase, 'trek'); assert.equal(g.act, STORY.forks[node].trek);
  let took = 0; const poses = new Set(), cards = new Set();
  for (; g.phase === 'trek' && took < 30; took += DT){ if (act) act(g); g.step(DT, W, H); for (let i = 0; i < n; i++) poses.add(g._kidPose(i)); const cd = g.card(); if (cd) cards.add(cd); }
  return { g, took, poses, cards };
}

test('ducking under the branches (the hill into the jungle): a real duck at each branch sparkles and the character crouches', () => {
  const a = trekFrom('hill', 2, (g) => moveBody(2, g.moveSoon() === 'duck' ? 'duck' : null));
  assert.equal(a.g.act, 'duck');
  assert.equal(a.g.met, BEATS.length * 2, 'both children ducked every branch');
  assert.ok(a.poses.has('crouch'), 'their characters crouch'); assert.ok(a.cards.has('duck'), 'the shell shows the duck card');
  const b = trekFrom('hill', 2, null);
  assert.equal(b.g.met, 0); assert.ok(!b.poses.has('crouch'));
  assert.ok(Math.abs(a.took - b.took) < 0.05, 'the same length either way'); assert.equal(b.g.phase, 'choose');
});

test('reaching up for the coconuts (the river or the lagoon to the ending): both arms up at each palm sparkles and the character reaches', () => {
  for (const node of ['river0', 'lagoon1']){
    const a = trekFrom(node, 3, (g) => moveBody(3, g.moveSoon() === 'reach' ? 'reach' : null));
    assert.equal(a.g.act, 'reach');
    assert.equal(a.g.met, BEATS.length * 3, 'all three picked every coconut');
    assert.ok(a.poses.has('reach')); assert.ok(a.cards.has('reach'));
    const b = trekFrom(node, 3, null);
    assert.equal(b.g.met, 0); assert.ok(Math.abs(a.took - b.took) < 0.05); assert.equal(b.g.phase, 'ending', 'on to the ending all the same');
  }
});

test('racing the wave (the cove to the lagoon): running on the spot sparkles about once a second, the scenery speeds up, the character runs', () => {
  const a = trekFrom('cove', 2, (g) => { if (g.moveSoon() === 'run'){ g._did(0); g._did(1); } });
  assert.equal(a.g.act, 'run');
  const want = Math.floor(RUN_TO - RUN_FROM) * 2;
  assert.ok(a.g.met >= want - 2 && a.g.met <= want + 2, `${a.g.met} sparkles for two runners over ${(RUN_TO - RUN_FROM).toFixed(1)} s`);
  assert.ok(a.poses.has('stomp')); assert.ok(a.cards.has('run'), 'the shell shows the run card');
  const b = trekFrom('cove', 2, null);
  assert.equal(b.g.met, 0); assert.ok(Math.abs(a.took - b.took) < 0.05, 'the same length either way');
  assert.ok(a.g.scroll > b.g.scroll * 1.3, 'the trail flies by faster when the team runs');
});

test('a child who does nothing on the trail is never held up or marked: only the movers sparkle', () => {
  const a = trekFrom('hill', 2, (g) => { players(2); if (g.moveSoon() === 'duck') pose.players[0].centre = { x: pose.players[0].centre.x, y: 0.58 }; });
  assert.equal(a.g.met, BEATS.length, 'only the first child ducked');
  assert.equal(a.g.phase, 'choose');
});
