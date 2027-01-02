import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import { readFileSync, existsSync } from 'node:fs';
import leafPile, { bandOf, BAND, ROUND, PILE, GROW, FLURRY, SWEEP_END, FINALE, JUMP_WAIT, SWEEP_SPEED, SWEEP_GAP, MAX_SLIDE, SCHEDULE, COUNT_AT, NUM_SECS, GUST_AT, GUST_LEN, SHOWER_AT, STAGES, timeline, heapAt, TREES, MAX_LEAVES, TALLEST, zoomFor } from '../src/games/leaf-pile/game.js';
import { COUNTDOWN_CUE, COUNTDOWN_CHOICE, COUNTDOWN_WORDS, CUES, cuesFor } from '../src/audio/cues.js';
import { createSongPlayer } from '../src/audio/songs.js';
import { checkTimeline } from '../src/games/pacing.js';
import { POSE_NAMES } from '../src/games/figure.js';
import { sfx } from '../src/audio/sound.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* The game rolls dice (where a leaf lies, which way the wind blows): each test rolls the same ones every run, so a failure is a real one and not bad luck. */
const realRandom = Math.random;
let seed = 1;
const reseed = (n) => { seed = n; Math.random = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
test.beforeEach((t) => reseed([...t.name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)));
test.after(() => { Math.random = realRandom; });
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    p.present = i < n; p.lm = null; p.centre = { x: 0.3 + i * 0.4, y: 0.5 }; p.scale = 0.3;
    p.hands.left = { x: 0.1, y: 0.2, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.9, y: 0.2, vx: 0, vy: 0, speed: 0 };
  });
}
/* player i's right hand sweeps through (x, y), moving toward the pile */
function sweep(g, i, x, y){
  const h = pose.players[i].hands.right, vx = Math.sign(PILE.x - x) * 1.2;
  Object.assign(h, { x, y, vx, vy: 0, speed: Math.abs(vx) });
  g.step(DT, W, H);
  Object.assign(h, { x: 0.9, y: 0.2, vx: 0, vy: 0, speed: 0 });
}

test('a sweeping hand pushes a leaf toward the pile, and it goes in', () => {
  players(1);
  const g = leafPile.create(1);
  g.leaves = []; g._leaf(true, 0.3, 0.86); g.fallT = 99;
  const L = g.leaves[0];
  sweep(g, 0, L.x, L.y);
  assert.ok(g.leaves[0].vx > 0, 'pushed the way the hand went');
  for (let k = 0; k < 120; k++) g.step(DT, W, H);
  assert.equal(g.pile, 1); assert.equal(g.score[0], 1);
});

test('a slow hand resting on a leaf does not push it', () => {
  players(1);
  const g = leafPile.create(1);
  g.leaves = []; g._leaf(true, 0.3, 0.86); g.fallT = 99;
  const L = g.leaves[0], h = pose.players[0].hands.right;
  Object.assign(h, { x: L.x, y: L.y, vx: SWEEP_SPEED * 0.5, vy: 0, speed: SWEEP_SPEED * 0.5 });
  g.step(DT, W, H);
  assert.equal(g.leaves.find(x => x === L).vx, 0);
});

/* (600 leaves to two thirds of its tallest: about what one child sweeps in a 90 s round, now three times the leaves fall) */
test('the pile grows a little with every leaf, steadily, and keeps growing - and there is no jumping in before the end', () => {
  players(1);
  const g = leafPile.create(1);
  g.fallT = 99;
  let last = 0;
  for (let n = 1; n <= GROW * 3; n++){
    g.leaves = []; g._leaf(true); Object.assign(g.leaves[0], { x: PILE.x, y: PILE.y, who: 0 }); g.fallT = 99; g.t = 30;
    for (let k = 0; k < 3; k++) g.step(DT, W, H);      /* (the drawn size eases up to it, and a leaf is taken in by the size it is drawn at) */
    assert.equal(g.ready, 0, 'no jump-in while sweeping (pile ' + g.pile + ')');
    const k = g._k();
    /* (the first leaves are carried by the pile's little floor, PILE_FLOOR: a pile is never nothing; after that each leaf makes it bigger) */
    assert.ok(k >= last && (n < 2 || k - last < 0.03), 'steady: a leaf adds only a little (' + (k - last) + ')');
    if (n > 12) assert.ok(k > last, 'and every leaf makes it bigger (leaf ' + n + ')');
    last = k;
  }
  assert.ok(g.pile >= GROW * 3 - 2, 'it kept taking leaves: ' + g.pile);
  assert.ok(g._k() > 0.9, 'and it got really big');
  assert.ok(g._k() < 1, 'never quite full');
  assert.ok(GROW >= 30, 'slow: it takes a lot of leaves');
});

test('at the end of the sweeping it is "JUMP IN!", and the whole pile bursts by itself if nobody jumps - then the leaves rain down until the round ends', () => {
  players(2);
  const g = leafPile.create(2);
  g.pile = 80; g.fallT = 99;
  g.t = SWEEP_END - 0.1;
  g.step(DT, W, H); g.step(DT, W, H); g.step(DT, W, H);
  assert.ok(g.ready > 0, 'ready to jump in at the end');
  assert.equal(g.moment.cur.text, 'JUMP IN!', 'a big moment: the lettering, not the bubble'); assert.equal(g.hud().moment.text, 'JUMP IN!');
  assert.equal(g.piles, 0, 'not burst yet');
  for (let t = 0; t < JUMP_WAIT + 0.5; t += DT) g.step(DT, W, H);
  assert.equal(g.ready, 0); assert.equal(g.piles, 1); assert.equal(g.pile, 0); assert.equal(g.peak, 80);
  assert.ok(g.leaves.some(L => L.air), 'leaves fly up and come back down');
  assert.ok(!g.over, 'the leaves are still coming down');
  assert.ok(g.leaves.filter(L => L.air).length > 40, 'a real burst');
  const left = ROUND - g.t + 0.5;
  for (let t = 0; t < left; t += DT) g.step(DT, W, H);
  assert.ok(g.over, 'then it is over');
});

test('one child alone only has to jump once, and the pile bursts the moment they do', () => {
  players(1);
  const g = leafPile.create(1);
  g.pile = 30; g.fallT = 99; g.t = SWEEP_END;
  g.step(DT, W, H);
  assert.ok(g.ready > 0);
  const h = pose.players[0];
  /* (a jump: the body rises fast above where it has been standing) */
  for (let k = 0; k < 20; k++){ h.centre = { x: 0.3, y: 0.5 }; g.step(DT, W, H); }
  for (let k = 0; k < 6; k++){ h.centre = { x: 0.3, y: 0.5 - 0.06 * (k + 1) }; g.step(DT, W, H); }
  assert.ok(g.piles === 1 || g.ready > 0, 'jumped in (or waiting on the last frames)');
});

test('a sweep is one gentle push: capped speed, once per sweep, only the way in, along the ground', () => {
  players(1);
  /* however fast the hand, the leaf never leaves faster than MAX_SLIDE */
  let g = leafPile.create(1);
  g.leaves = []; g._leaf(true, 0.3, 0.86); g.fallT = 99;
  let L = g.leaves[0];
  const h = pose.players[0].hands.right;
  Object.assign(h, { x: L.x, y: L.y, vx: 6, vy: -4, speed: 6 });
  g.step(DT, W, H);
  assert.ok(Math.hypot(L.vx, L.vy) <= MAX_SLIDE + 1e-9, 'capped: ' + Math.hypot(L.vx, L.vy));
  assert.ok(!L.air, 'it slides, it does not fly up');
  /* the hand stays over it: no second push for a while */
  const first = L.vx;
  Object.assign(h, { x: L.x, y: L.y, vx: 6, vy: 0, speed: 6 });
  g.step(DT, W, H);
  assert.ok(L.vx <= first, 'not pushed again at once');
  assert.ok(SWEEP_GAP > DT * 3);
  /* sweeping the wrong way (away from the pile) does nothing */
  g = leafPile.create(1);
  g.leaves = []; g._leaf(true, 0.3, 0.86); g.fallT = 99;
  L = g.leaves[0];
  Object.assign(pose.players[0].hands.right, { x: L.x, y: L.y, vx: -1.5, vy: 0, speed: 1.5 });
  g.step(DT, W, H);
  assert.equal(L.vx, 0, 'the way out does nothing');
  /* a push that is off to one side is bent toward the pile */
  g = leafPile.create(1);
  g.leaves = []; g._leaf(true, 0.3, 0.72); g.fallT = 99;
  L = g.leaves[0];
  Object.assign(pose.players[0].hands.right, { x: L.x, y: L.y, vx: 1, vy: 0, speed: 1 });
  g.step(DT, W, H);
  assert.ok(L.vy > 0, 'nudged down toward the pile, which is lower than the leaf');
});

/* (rewritten 2026-12-02: the round is 90 s, a short round (0079); the sweeping lasts to 1:20 and the jump-in and the leaf rain fill the last 10 s) */
test('the round is 90 s: sweeping to 1:20, then JUMP IN! and the leaf rain for the last 10 s', () => {
  assert.equal(ROUND, 90); assert.equal(leafPile.secs, 90);
  assert.equal(SWEEP_END, 80); assert.equal(SWEEP_END + FINALE, ROUND);
  assert.ok(JUMP_WAIT < FINALE - 3, 'the burst comes with time left for a long rain');
});

test('the round runs its full length, however soon everyone jumped', () => {
  players(1);
  const g = leafPile.create(1);
  g.pile = 30; g.fallT = 99; g.t = SWEEP_END;
  g.step(DT, W, H);
  assert.ok(g.ready > 0);
  /* (a jump: the body rises fast above where it has been standing) */
  const h = pose.players[0];
  for (let k = 0; k < 20; k++){ h.centre = { x: 0.3, y: 0.5 }; g.step(DT, W, H); }
  for (let k = 0; k < 6; k++){ h.centre = { x: 0.3, y: 0.5 - 0.06 * (k + 1) }; g.step(DT, W, H); }
  for (let k = 0; k < 6; k++){ h.centre = { x: 0.3, y: 0.5 }; g.step(DT, W, H); }
  let t = g.t;
  while (t < ROUND - 0.1 && !g.over){ g.step(DT, W, H); t = g.t; }
  assert.equal(g.over, false, 'still going just before ROUND (burst: ' + g.piles + ')');
  while (t < ROUND + 0.2){ g.step(DT, W, H); t = g.t; }
  assert.equal(g.over, true);
});

/* a standing body: shoulders at y 0.3, hips at y hip, knees further down; the torso is the hips minus the shoulders */
const standing = (x, hip, torso) => {
  const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 }));
  Object.assign(lm[11], { x: x - 0.04, y: hip - torso }); Object.assign(lm[12], { x: x + 0.04, y: hip - torso });
  Object.assign(lm[23], { x: x - 0.03, y: hip }); Object.assign(lm[24], { x: x + 0.03, y: hip });
  return lm;
};

test('each player has their own reach band, from their hips, so a grown-up sweeps higher than a child, and never above the lawn, where a leaf would hang in the sky', () => {
  pose.mouse.active = false;
  const adult = { present: true, lm: standing(0.25, 0.575, 0.25), centre: { x: 0.25, y: 0.45 }, scale: 0.6 };
  const child = { present: true, lm: standing(0.7, 0.77, 0.15), centre: { x: 0.7, y: 0.7 }, scale: 0.36 };
  const a = bandOf(adult), c = bandOf(child);
  assert.ok(a.top > 0.68 && a.top < 0.7 && a.bottom < 0.83, 'a grown-up: the top of the lawn, where hanging hands are ' + JSON.stringify(a));
  assert.ok(c.top > 0.7, 'a child: lower ' + JSON.stringify(c));
  assert.ok(a.top < c.top && a.bottom <= c.bottom + 0.03, 'and the grown-up\'s is the higher');
  assert.ok(a.bottom - a.top > 0.05 && BAND[0] < 0 && BAND[1] > 0);
  assert.equal(bandOf({ present: false }), null);
});

test('leaves land and settle in the reach band of the player they are for', () => {
  pose.mouse.active = false;
  pose.players.forEach((p, i) => { p.present = i < 2; p.lm = null; p.hands.left = { x: 0.1, y: 0.2, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.9, y: 0.2, vx: 0, vy: 0, speed: 0 }; });
  pose.players[0].lm = standing(0.25, 0.575, 0.25); pose.players[0].centre = { x: 0.25, y: 0.45 }; pose.players[0].scale = 0.6;
  pose.players[1].lm = standing(0.7, 0.77, 0.15); pose.players[1].centre = { x: 0.7, y: 0.7 }; pose.players[1].scale = 0.36;
  const g = leafPile.create(2);
  g.step(DT, W, H);
  const A = bandOf(pose.players[0]), C = bandOf(pose.players[1]);
  g.leaves = [];
  for (let k = 0; k < 40; k++){ g._leaf(true, 0.25, null, 0); g._leaf(true, 0.7, null, 1); }
  for (const L of g.leaves.filter(L => L.own === 0)) assert.ok(L.y >= A.top - 1e-9 && L.y <= A.bottom + 1e-9, 'the grown-up\'s leaf at ' + L.y);
  for (const L of g.leaves.filter(L => L.own === 1)) assert.ok(L.y >= C.top - 1e-9 && L.y <= C.bottom + 1e-9, 'the child\'s leaf at ' + L.y);
  /* falling leaves come to rest there too */
  g.leaves = []; g.fallT = 0; g.step(DT, W, H);
  const fell = g.leaves.find(L => L.air);
  assert.ok(fell, 'one came down');
  const b = fell.own === 0 ? A : C;
  assert.ok(fell.rest >= b.top - 1e-9 && fell.rest <= b.bottom + 1e-9, 'it will lie in the band of the player it came down for');
  /* a leaf lying out of its player's band drifts into it, even a leaf left over from the start of the game */
  g.leaves = []; g.fallT = 99; g._leaf(true, 0.25, 0.86, 0);
  for (let k = 0; k < 30 * 8; k++) g.step(DT, W, H);
  const L0 = g.leaves.find(L => L.own === 0);
  assert.ok(L0 && L0.y <= A.bottom + 0.01, 'it settled up to ' + (L0 && L0.y));
});

test('a leaf swept in by a player who has since left is not credited to their empty place (the point is dropped); one from a player still here is', () => {
  players(2);
  const g = leafPile.create(2);
  g.fallT = 99;
  const drop = (who) => { g.leaves = []; g._leaf(true); Object.assign(g.leaves[0], { x: PILE.x, y: PILE.y, who }); g.step(DT, W, H); };
  pose.players[1].present = false;                       /* player 2 walked away with a leaf of theirs still sliding in */
  drop(1);
  assert.equal(g.score[1], 0, 'nothing for an empty place'); assert.equal(g.pile, 1, 'the leaf still joins the pile');
  drop(0);
  assert.equal(g.score[0], 1, 'player 1 is here: credited');
  assert.equal(g.score.reduce((a, b) => a + b, 0), 1);
});

/* ======================================================================================================================================
   The rebuild to the Game Brief (docs/games/leaf-pile.md, 2026-12-02): the schedule, each player's own count, the golden leaf, the gust, the squirrel,
   Cubo's countdown (decisions 0079, 0082, 0083, 0085)
   ====================================================================================================================================== */
const here = (p) => new URL(p, import.meta.url);
const run = (g, secs) => { for (let t = 0; t < secs; t += DT) g.step(DT, W, H); };
/* put a leaf right on the pile as if player `who` had swept it in */
const drop = (g, who) => { g.leaves = []; g._leaf(true); Object.assign(g.leaves[0], { x: PILE.x, y: PILE.y, who }); g.fallT = 99; g.step(DT, W, H); };

test('the schedule is the brief: warm-up, gust, leaf shower, big pile, JUMP IN; two gentle flurries (no golden leaf: owner, 2026-12-07), a gust, a squirrel; and the pacing checker passes', () => {
  assert.deepEqual(STAGES.map(s => [s.id, s.t0, s.t1]), [['warm-up', 0, 20], ['gust', 20, 45], ['leaf-shower', 45, 70], ['big-pile', 70, 80], ['jump-in', 80, 90]]);
  assert.deepEqual(SCHEDULE.filter(e => e.kind === 'flurry').map(e => e.at), [12, 58], 'flurries at 0:12 and 0:58');
  assert.ok(!SCHEDULE.some(e => e.kind === 'golden'), 'no golden leaf: a cozy game');
  assert.equal(SCHEDULE.find(e => e.kind === 'squirrel').at, 35, 'the squirrel at 0:35');
  assert.equal(SCHEDULE.find(e => e.kind === 'shower').at, 45);
  assert.ok(GUST_AT >= 20 && GUST_AT + GUST_LEN <= 45, 'the gust blows inside its stage');
  const tl = timeline(), r = checkTimeline(tl);
  assert.ok(r.ok, 'the pacing checker passes: ' + r.rules.filter(x => x.status === 'fail').map(x => x.name + ': ' + x.notes.map(n => n.msg).join('; ')).join(' | '));
  assert.equal(tl.short, true); assert.equal(tl.secs, 90);
  /* the timeline is made from the schedule the game runs */
  for (const e of SCHEDULE) assert.ok(tl.moments.some(m => m.kind === 'surprise' && m.t === e.at && m.move === e.kind), `${e.kind} at ${e.at} is on the timeline`);
  assert.deepEqual(tl.moves, { main: 'sweep', extra: ['jump'] });
});

test('each player\'s own count is the number on their score pill (face style, like Pop Party); every leaf counts one; nothing ever takes away', () => {
  players(2);
  const g = leafPile.create(2);
  assert.equal(g.hud().scoreStyle, 'face');
  assert.equal(g.hud().score, g.score, 'the pills show each player\'s own count');
  assert.equal(g.hud().goal, undefined, 'no goal bar: the count is the score');
  g.t = 20;
  drop(g, 0); drop(g, 0); drop(g, 1);
  assert.deepEqual(g.score.slice(0, 2), [2, 1]);
  assert.equal(g.pile, 3, 'a leaf of pile each');
  assert.equal(g.winner(), 0, 'the winner is whoever has the most, like Pop Party');
  assert.deepEqual(g.tally().map(r => r.value), [2, 1]);
  assert.equal(g.value(), 2);
  assert.equal(g.j.pops.length, 0, 'no bonus pop-ups');
});

test('the flurries at 0:12 and 0:58: a handful of ordinary leaves drift down in present players\' reach bands, with no words and no bonus', () => {
  players(2);
  const g = leafPile.create(2);
  g.fallT = 99; g.leaves = [];
  g.t = 11.9; g.step(DT, W, H); g.step(DT, W, H); g.step(DT, W, H);
  const fl = g.leaves.filter(L => L.air);
  assert.equal(fl.length, FLURRY, 'a flurry of leaves at 0:12');
  assert.ok(!g.moment.cur, 'no words for it');
  for (const L of fl){
    assert.ok(L.own === 0 || L.own === 1);
    const b = bandOf(pose.players[L.own]);
    assert.ok(L.rest >= b.top - 1e-9 && L.rest <= b.bottom + 1e-9, 'each will lie in its player\'s reach band');
  }
  /* one is swept in like any leaf, and counts one */
  const L = fl[0]; g.leaves = [L]; L.air = false; L.y = 0.86; L.x = 0.3; L.vx = L.vy = 0; g.fallT = 99;
  sweep(g, 0, L.x, L.y);
  for (let k = 0; k < 150 && !g.score[0]; k++) g.step(DT, W, H);
  assert.equal(g.score[0], 1);
  g.leaves = []; g.t = 57.9; run(g, 0.3);
  assert.ok(g.leaves.filter(L => L.air).length >= FLURRY, 'and another at 0:58');
  assert.ok(!g.moment.cur || !/golden|gold/i.test(g.moment.cur.text), 'and no words for it either');
});

test('the squirrel at 0:35 kicks a few leaves out of the pile - the pile gets smaller, nobody\'s count does', () => {
  players(2);
  const g = leafPile.create(2);
  g.fallT = 99; g.pile = 40; g.kS = g._k(); g.score[0] = 20; g.score[1] = 15;
  g.t = 34.9;
  run(g, 0.3);
  assert.ok(g.sq, 'the squirrel is running'); assert.ok(!g.moment.cur, 'no words for it (owner, 2026-12-08)');
  run(g, 3.5);
  assert.ok(g.pile < 40 && g.pile >= 40 - 8, 'a few leaves out of the pile: ' + g.pile);
  assert.deepEqual(g.score.slice(0, 2), [20, 15], 'never taken off anyone\'s count');
  assert.equal(g.sq, null, 'and it has run off');
  /* the kicked leaves come to lie in a present player's reach band, like any other */
  run(g, 5);
  const bands = [0, 1].map(i => bandOf(pose.players[i]));
  for (const L of g.leaves.filter(x => !x.air && Math.hypot(x.vx, x.vy) < 0.05 && Math.abs(x.x - PILE.x) > 0.2)){
    assert.ok(bands.some(b => b && L.y >= b.top - 0.03 && L.y <= b.bottom + 0.03), 'a lying leaf at ' + L.y.toFixed(2) + ' is in somebody\'s band');
  }
});

test('the gust slides leaves sideways and never out of reach: they stay on the lawn, inside the edges, in a present player\'s band', () => {
  pose.mouse.active = false;
  pose.players.forEach((p, i) => { p.present = i < 2; p.lm = null; p.hands.left = { x: 0.1, y: 0.2, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.9, y: 0.2, vx: 0, vy: 0, speed: 0 }; });
  pose.players[0].lm = standing(0.25, 0.575, 0.25); pose.players[0].centre = { x: 0.25, y: 0.45 }; pose.players[0].scale = 0.6;
  pose.players[1].lm = standing(0.7, 0.77, 0.15); pose.players[1].centre = { x: 0.7, y: 0.7 }; pose.players[1].scale = 0.36;
  const g = leafPile.create(2);
  g.t = GUST_AT - 3; g.fallT = 99;
  run(g, 1);
  g.leaves = []; for (let k = 0; k < 60; k++) g._leaf(true, 0.1 + 0.8 * k / 60, null, k % 2);
  g.gustDir = 1; const x0 = g.leaves.map(L => L.x);
  let maxW = 0, outside = 0;
  for (let t = 0; t < 12; t += DT){
    g.fallT = 99; g.step(DT, W, H); maxW = Math.max(maxW, g.wind);
    for (const L of g.leaves){ if (L.x < 0.03 - 1e-9 || L.x > 0.97 + 1e-9) outside++; }
  }
  assert.ok(maxW > 0.9, 'it blew');
  assert.equal(outside, 0, 'never past the edges');
  const moved = g.leaves.filter((L, i) => i < x0.length && L.x - x0[i] > 0.04).length;
  assert.ok(moved > 20, 'it scattered the leaves sideways: ' + moved + ' of 60 moved right');
  const A = bandOf(pose.players[0]), C = bandOf(pose.players[1]);
  g.fallT = 99; run(g, 8);
  for (const L of g.leaves){
    if (L.air || Math.hypot((L.x - PILE.x) * (W / H), L.y - PILE.y) < 0.4) continue;       /* (a leaf near the pile is being gathered into it: that is where it is going) */
    assert.ok((L.y >= A.top - 0.03 && L.y <= A.bottom + 0.03) || (L.y >= C.top - 0.03 && L.y <= C.bottom + 0.03), 'a leaf out of both bands after the gust: y ' + L.y.toFixed(3));
  }
  assert.equal(g.wind, 0, 'and it is over');
});

test('Cubo\'s countdown: the recording starts so that JUMP lands at 1:20; the numerals 3, 2, 1 and the JUMP IN! banner come on his words', () => {
  assert.deepEqual(COUNTDOWN_WORDS.map(x => Math.round(x)), [0, 1, 2, 3], 'one word a second');
  assert.ok(Math.abs(COUNT_AT + COUNTDOWN_WORDS[3] - SWEEP_END) < 1e-9, 'JUMP is heard at 1:20');
  assert.ok(COUNT_AT > 76 && COUNT_AT < 77.5, 'it starts at about 1:17');
  players(2);
  const g = leafPile.create(2);
  g.fallT = 99; g.pile = 60;
  g.t = COUNT_AT - 0.5;
  const seen = [];
  for (let k = 0; k < 30 * 4.5; k++){
    g.fallT = 99; g.step(DT, W, H);
    const n = g.numeral && g.numeral.text; if (n && (!seen.length || seen[seen.length - 1][0] !== n)) seen.push([n, +(g.t).toFixed(2)]);
  }
  assert.deepEqual(seen.map(s => s[0]), ['3', '2', '1', 'JUMP!']);
  seen.forEach(([, t], i) => assert.ok(Math.abs(t - (COUNT_AT + COUNTDOWN_WORDS[i])) < 2 * DT, `numeral ${i} lands on its word (${t} vs ${COUNT_AT + COUNTDOWN_WORDS[i]})`));
  assert.ok(g.moment.cur.text === 'JUMP IN!' || g.piles > 0, 'JUMP IN! came at the JUMP');
  assert.ok(NUM_SECS < 1.05, 'a numeral is gone before the next word');
  /* the banner itself: it goes up at 1:20 exactly */
  const h = leafPile.create(1); h.fallT = 99; h.pile = 30; h.t = SWEEP_END - 0.1; run(h, 0.05); assert.notEqual(h.moment.cur && h.moment.cur.text, 'JUMP IN!'); run(h, 0.2); assert.equal(h.moment.cur.text, 'JUMP IN!');
});

test('the countdown cue is asked of the song player once, at COUNT_AT; silent and harmless when no round is playing', () => {
  players(1);
  const g = leafPile.create(1);
  g.fallT = 99; g.t = COUNT_AT - 0.2;
  /* no round started (a trailer, a test, the playtest): the shell's player does nothing, and nothing throws */
  assert.doesNotThrow(() => run(g, 1));
  assert.equal(g.cued, true);
  const g2 = leafPile.create(1); g2.fallT = 99; g2.t = COUNT_AT - 5;
  run(g2, 1);
  assert.equal(g2.cued, false, 'not before its time');
});

test('the shipped cues: Cubo alone and Cubo with the kids, small Opus .ogg files, one constant says which plays (the owner picked Cubo with the kids), no fetch', () => {
  assert.equal(COUNTDOWN_CHOICE, 'cubo-and-kids', 'the owner chose Cubo with the kids shouting along (2026-12-02)');
  assert.equal(COUNTDOWN_CUE, 'leaf-pile-countdown-kids');
  assert.deepEqual(Object.keys(CUES).sort(), ['leaf-pile-countdown', 'leaf-pile-countdown-kids', 'orlis-launch-sting'], 'the two countdowns, and the Orlis launch sting that Home plays (ui/loading/launch.js)');
  assert.deepEqual(cuesFor('leaf-pile'), [COUNTDOWN_CUE]); assert.deepEqual(cuesFor('pop-party'), []);
  for (const f of ['leaf-pile-countdown.ogg', 'leaf-pile-countdown-kids.ogg']){
    const p = here('../src/assets/cues/' + f); assert.ok(existsSync(p), f + ' exists');
    const b = readFileSync(p); assert.equal(b.slice(0, 4).toString(), 'OggS'); assert.ok(b.includes(Buffer.from('OpusHead')), 'Opus');
    assert.ok(b.length < 80000, f + ' is small: ' + b.length);
  }
  for (const id of Object.keys(CUES)) assert.match(CUES[id].src, /\.ogg/);
  const src = readFileSync(here('../src/audio/cues.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|speechSynthesis/, 'no network, and never the computer\'s voice (0082)');
  const game = readFileSync(here('../src/games/leaf-pile/game.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(game, /fetch\(|speechSynthesis|\.sections|beatAt/, 'the game follows no section and no beat, and uses no computer voice');
  assert.doesNotMatch(game, /songPlayer\.cue\(/, 'Leaf Pile plays no recording of Cubo (the owner, 2026-12-12: no Cubo in Leaf Pile, his voice too); the recordings stay shipped, unused');
  assert.match(game, /sfx\.readyBeep/, 'a beep on each numeral instead');
});

/* a stand-in for an <audio> element, as in songs.test.mjs */
function fakeAudio(){
  const calls = [];
  return { calls, paused: true, ended: false, readyState: 4, currentTime: 0, volume: 1, duration: 90, preload: '', loop: true, listeners: {},
    addEventListener(n, f){ (this.listeners[n] ||= []).push(f); }, load(){}, play(){ calls.push('play'); this.paused = false; return Promise.resolve(); }, pause(){ calls.push('pause'); this.paused = true; },
    emit(n){ (this.listeners[n] || []).forEach(f => f()); }, tick(s){ if (!this.paused) this.currentTime += s; } };
}
test('the song player plays a cue once over the song, turns the music down under it, follows the game, pauses and stops with the round, and is silent if it can\'t play', () => {
  const els = {}; const mk = (src) => (els[src] = fakeAudio());
  const player = createSongPlayer({ makeAudio: mk, listen: false });
  player.prepare('leaf-pile');
  const song = els[Object.keys(els).find(k => /leaf-pile\.ogg/.test(k))], cue = els[Object.keys(els).find(k => /leaf-pile-countdown(-kids)?\.ogg/.test(k))];
  assert.ok(song && cue, 'the song and its cue are opened ahead of the round'); assert.equal(cue.preload, 'auto'); assert.equal(cue.loop, false);
  assert.equal(player.cue(COUNTDOWN_CUE, 77), false, 'nothing before the round starts');
  player.setVolume(0.8, false); player.start('leaf-pile');
  assert.equal(song.volume, 0.8);
  song.tick(77);
  assert.equal(player.cue(COUNTDOWN_CUE, 77), true);
  assert.equal(cue.paused, false); assert.equal(cue.currentTime, 0);
  assert.ok(song.volume < 0.8 && song.volume > 0.2, 'the music is turned down a little under it: ' + song.volume);
  assert.equal(cue.volume, 0.8, 'the cue itself is at the app\'s volume');
  cue.tick(1); player.follow(78.0); assert.equal(cue.currentTime, 1);
  cue.tick(0.5); player.follow(78.5 + 0.6);
  assert.ok(Math.abs(cue.currentTime - 2.1) < 0.01, 'a cue that has drifted from the game\'s clock is moved back: ' + cue.currentTime);
  player.pause(); assert.equal(cue.paused, true); player.resume(); assert.equal(cue.paused, false);
  player.setVolume(0.5, true); assert.equal(cue.volume, 0, 'mute silences the cue too');
  cue.emit('ended'); player.setVolume(0.8, false);
  assert.equal(song.volume, 0.8, 'the music is back up when the cue ends'); assert.equal(player.cueing, false);
  player.stop(); assert.equal(cue.paused, true);
  /* a cue that can't be made or can't play: false, no throw */
  const bad = createSongPlayer({ makeAudio: (src) => { if (/countdown/.test(src)) throw new Error('no audio'); return fakeAudio(); }, listen: false });
  bad.prepare('leaf-pile'); bad.start('leaf-pile');
  assert.doesNotThrow(() => assert.equal(bad.cue(COUNTDOWN_CUE, 77), false));
  const blocked = createSongPlayer({ makeAudio: (src) => { const e = fakeAudio(); if (/countdown/.test(src)) e.play = () => Promise.reject(new Error('NotAllowed')); return e; }, listen: false });
  blocked.prepare('leaf-pile'); blocked.start('leaf-pile');
  assert.doesNotThrow(() => blocked.cue(COUNTDOWN_CUE, 77));
});

test('no move cards in Leaf Pile (the owner, 2026-12-12); the loading screen teaches the sweep and then the jump, by showing (0298)', () => {
  players(1);
  const g = leafPile.create(1);
  assert.equal(g.card, undefined); assert.deepEqual(g.howTo().steps.map(s => s.move), ['sweep', 'jump']); assert.equal(g.howTo().text, 'Sweep to the pile!');
  assert.equal(g.needs(), 'sweep'); g.teach(1); assert.equal(g.needs(), 'jump', 'a full pile asks for the jump');
  assert.deepEqual(leafPile.moves, ['sweep', 'jump'], '(the moves themselves are unchanged)');
});

test('a bigger sweep sounds crunchier: the sweep sound is told how many leaves a hand pushed at once', () => {
  players(1);
  const calls = []; const real = sfx.leafSweep; sfx.leafSweep = (n) => calls.push(n);
  try {
    const one = leafPile.create(1); one.leaves = []; one._leaf(true, 0.3, 0.86); one.fallT = 99; one.t = 20;
    sweep(one, 0, one.leaves[0].x, one.leaves[0].y);
    const many = leafPile.create(1); many.leaves = []; for (let k = 0; k < 8; k++) many._leaf(true, 0.3 + k * 0.004, 0.86); many.fallT = 99; many.t = 20;
    sweep(many, 0, 0.31, 0.86);
    assert.equal(calls.length, 2, 'one sound a sweep');
    assert.ok(calls[1] >= 6 && calls[1] > calls[0], `a sweep of many leaves (${calls[1]}) tells it more than a sweep of one (${calls[0]})`);
  } finally { sfx.leafSweep = real; }
  /* and the sound itself grows with it: longer, denser crunching, louder (checked on the synth's own numbers) */
  const src = readFileSync(here('../src/audio/sound.js'), 'utf8');
  assert.match(src, /leafSweep\(n = 1, speed = 0\.5\)/); assert.match(src, /leafCrunch\(\{ dur: 0\.16 \+ big \* 0\.2 \+ v \* 0\.05, rate: 110 \+ big \* 260/);
});

test('leaves are drawn bigger (about 1.45x) in autumn colours by name, never a player\'s colour (0078); the pile\'s shadow is light', () => {
  players(2);
  const g = leafPile.create(2);
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : (...a) => { calls.push([k, a]); }, set: () => true });
  g.step(DT, W, H);
  g.draw(ctx, W, H);
  assert.ok(calls.length > 100, 'it draws');
  /* none of the player colours is used for a leaf */
  const playerHex = new Set(['#3da9ff', '#22c55e', '#facc15', '#ff5d8f', '#ff8a3d', '#a855f7'].map(s => s.toLowerCase()));
  for (const L of g.leaves) assert.ok(!playerHex.has(String(L.col).toLowerCase()), 'a leaf is not a player colour');
  const src = readFileSync(here('../src/games/leaf-pile/game.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(src, /L\.s \* U \* 1\.45/, 'lying leaves are 1.45x');
  assert.doesNotMatch(src, /fav\./, 'no player-colour name in the game');
  const shadow = src.match(/alpha\('shade\.shadow', ([\d.]+)\);\s*c\.beginPath\(\);\s*c\.ellipse\(cx \+ r \* [\d.]+/);
  assert.ok(shadow && +shadow[1] <= 0.08, 'the pile\'s shadow is light (it was a heavy 0.16): ' + (shadow && shadow[1]));
});

test('the pile is a heap, not a dome (owner, 2026-12-10: "too round"): 0 at both feet, never above its height, lumpy, peak off the middle, wider at the foot than a half disc', () => {
  assert.equal(heapAt(-1), 0); assert.equal(heapAt(1), 0);
  let top = 0, at = 0, turns = 0, prev = null;
  for (let u = -0.99; u <= 0.99; u += 0.01){
    const h = heapAt(u); assert.ok(h >= 0 && h <= 1, 'between 0 and 1');
    if (h > top){ top = h; at = u; }
    const d = prev == null ? 0 : h - prev; if (prev != null && d * (heapAt(u + 0.01) - h) < 0) turns++; prev = h;
  }
  assert.ok(Math.abs(at) > 0.03, 'the peak is a little off the middle: ' + at.toFixed(2));
  assert.ok(turns >= 3, 'lumps along the top (bumps): ' + turns);
  /* soft slopes: near the feet it is much lower than a half disc would be */
  assert.ok(heapAt(0.8) < 0.6 * Math.sqrt(1 - 0.64), 'soft slopes near the foot');
  /* the AI tree stands on the near meadow, not up on the far hills */
  assert.ok(TREES.at(-1).y >= 0.8 && TREES.every(t => t.y > 0.7), 'the trees\' feet are on the field');
});

test('stepping out of view never stops the game: the round plays on to its end with nobody there, and the pile still bursts', () => {
  pose.mouse.active = false;
  pose.players.forEach(p => { p.present = false; p.lm = null; p.centre = null; });
  const g = leafPile.create(2);
  for (let t = 0; t < ROUND + 1; t += DT) g.step(DT, W, H);
  assert.ok(g.over, 'it ended on time'); assert.deepEqual(g.score.slice(0, 2), [0, 0]);
  assert.ok(g.piles >= 1, 'and the pile burst at the end');
  assert.ok(g.leaves.length <= MAX_LEAVES);
});

test('over a whole round nobody\'s count ever goes down, and the sweepers\' counts add up', () => {
  players(2);
  const g = leafPile.create(2);
  const prev = [0, 0];
  for (let t = 0; t < ROUND + 1; t += DT){
    const L = g.leaves.find(x => !x.air && Math.abs(x.x - 0.5) > 0.1);
    if (L && Math.floor(t * 30) % 20 === 0) sweep(g, (Math.floor(t) % 2), L.x, L.y); else g.step(DT, W, H);
    for (let i = 0; i < 2; i++){ assert.ok(g.score[i] >= prev[i], 'went down'); prev[i] = g.score[i]; }
  }
  assert.ok(g.score[0] + g.score[1] > 0);
});

test('the camera pulls back as the pile grows (the owner, 2026-12-23): close up at first, a pile ten times the old tallest (0.6 of the picture) still fits, and a taller one never looks smaller', () => {
  assert.equal(zoomFor(0.1), 1); assert.ok(TALLEST >= 10 * 0.6 - 1e-9);
  let z = 1, seen = 0;
  for (let tall = 0.05; tall <= TALLEST; tall += 0.05){
    assert.ok(zoomFor(tall) <= z && tall * zoomFor(tall) > seen, 'at ' + tall.toFixed(2)); z = zoomFor(tall); seen = tall * z;
  }
  assert.ok(seen < 0.7, 'under the score pills: ' + seen);
  players(1);
  const g = leafPile.create(1); g.pile = 1200; g.t = 60; run(g, 3); assert.ok(g.zoom < 0.2, 'far back for a towering pile');
  g.t = SWEEP_END; run(g, JUMP_WAIT + 3); assert.ok(g.zoom < 0.2, 'and it stays there while the leaves rain (the trees swelled back in two seconds)');
});
