/* Bop the Bears (id hedgehog-hollow): a reach game; a hand near a bear that is up bops it (one point, three for the golden one), a bear nobody
   bops winks and ducks away (nothing is lost), the bears pop up from the bottom and the sides and hide behind their cover, no words or goal bar
   in play, the round meets the pacing rules, and every stage draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { timeline, faceOf, ROUND, FINALE, GOLDEN_PTS, LIFE, REACH, CARD_SECS } from '../src/games/hedgehog-hollow/game.js';
import { SPOTS, PAIRS, EDGE, BANK_TOP, CUE_UP, BEAR_TALL, FACE_AT, bearS, bearX, bearTop, feetY, faceXY } from '../src/games/hedgehog-hollow/layout.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* n children standing in a row, both hands down at their sides (away from every bear) */
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.2;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = null;
    p.hands.left = { x: 0.02, y: 0.99, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.98, y: 0.99, vx: 0, vy: 0, speed: 0 };
  });
}
const run = (g, secs) => { for (let t = 0; t < secs; t += DT) g.step(DT, W, H); };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };

test('it is on Home, named Bop the Bears (no "!"), in the Autumn theme', () => {
  assert.ok(GAMES.some(g => g.id === 'hedgehog-hollow'));   /* (on Home since 2026-12-16; renamed 2026-12-17, the id kept) */
  assert.equal(game.name, 'Bop the Bears');
  assert.deepEqual(game.moves, ['reach']);
  assert.equal(game.theme, 'autumn');
  assert.equal(game.secs, 90);
  assert.ok(!/!/.test(game.name));
});

test('the round meets the pacing rules (90 s short round)', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok, JSON.stringify(r.rules.filter(x => !x.ok)));
  assert.equal(ROUND, 90);
});

test('three bears along the bottom and one at each side; every face up is in reach, clear of the edges and the score chips, and apart', () => {
  assert.equal(SPOTS.length, 5);
  assert.deepEqual(SPOTS.map(sp => sp.side || 0), [-1, 0, 0, 0, 1]);
  const r = bearS(H) * REACH;
  const faces = SPOTS.map((_, i) => faceXY(i, 1, W, H));
  faces.forEach((f, i) => {
    assert.ok(f.y > H * 0.4 && f.y < H * 0.75, 'face ' + i + ' in the reach band: ' + (f.y / H).toFixed(2));
    assert.ok(f.x > W * 0.15 && f.x < W * 0.85, 'face ' + i + ' clear of the sides: ' + (f.x / W).toFixed(2));
    assert.ok(bearTop(i, 1, W, H) > H * 0.08, 'bear ' + i + ' below the score chips');
    for (let k = i + 1; k < faces.length; k++) assert.ok(Math.hypot(f.x - faces[k].x, f.y - faces[k].y) > 2 * r, 'faces ' + i + ' and ' + k + ' apart');
  });
  for (const [a, b] of PAIRS) assert.ok(a !== b && a < SPOTS.length && b < SPOTS.length);
});

test('a bear hides behind its cover: hidden when down, only its ears (bottom) or an ear and cheek (side) while it cues', () => {
  const s = bearS(H), half = s * BEAR_TALL * (347 / 512) / 2;
  for (let i = 0; i < SPOTS.length; i++){
    if (SPOTS[i].side){
      const edge = SPOTS[i].side < 0 ? EDGE * H : W - EDGE * H, out = (up) => SPOTS[i].side < 0 ? bearX(i, up, W, H) + half - edge : edge - (bearX(i, up, W, H) - half);
      assert.ok(out(0) <= 0, 'side bear ' + i + ' wholly behind its stump when down');
      assert.ok(out(CUE_UP) > 0 && out(CUE_UP) < half * 0.6, 'side bear ' + i + ' shows a little while it cues');
      assert.ok(out(1) > half * 1.4, 'side bear ' + i + ' well out when up');
    } else {
      assert.ok(bearTop(i, 0, W, H) >= feetY(i, H), 'bear ' + i + ' wholly below its cut line when down');
      assert.ok(bearTop(i, CUE_UP, W, H) < BANK_TOP * H, 'bear ' + i + ' shows its ears above the leaves while it cues');
      assert.ok(faceXY(i, CUE_UP, W, H).y > BANK_TOP * H, 'bear ' + i + ' keeps its face behind the leaves while it cues');
      assert.ok(faceXY(i, 1, W, H).y + FACE_AT * s * 0.5 < BANK_TOP * H, 'bear ' + i + ' shows its whole face when up');
    }
  }
});

test('no words in play and no goal bar (the owner, 2026-12-14)', () => {
  players(2); const g = game.create(2); run(g, 50);
  const h = g.hud();
  assert.equal(h.words, undefined); assert.equal(h.goal, undefined); assert.equal(h.moment, undefined);
  assert.equal(h.scoreStyle, 'face');
});

test('nobody bops: bears come and go, nothing is lost, no score', () => {
  players(1); const g = game.create(1);
  let most = 0, seen = 0, prev = new Set();
  for (let t = 0; t < ROUND; t += DT){ g.step(DT, W, H); most = Math.max(most, g.bears.length); for (const h of g.bears) if (!prev.has(h)){ seen++; prev.add(h); } }
  assert.ok(seen >= 25, 'plenty of bears in a round: ' + seen);
  assert.ok(most <= SPOTS.length);
  assert.equal(g.total, 0); assert.ok(g.over);
});

test('one at a time in the warm-up (first 15 s)', () => {
  players(1); const g = game.create(1);
  for (let t = 0; t < 15; t += DT){ g.step(DT, W, H); assert.ok(g.bears.filter(h => h.state === 'up' || h.state === 'rise').length <= 1); }
});

test('a hand on a bear that is up bops it: dizzy, a point for that child', () => {
  players(2); const g = game.create(2);
  let h = null;
  for (let t = 0; t < 20 && !h; t += DT){ g.step(DT, W, H); h = g.bears.find(x => x.state === 'up' && !x.gold); }
  assert.ok(h);
  const f = faceOf(h, W, H);
  pose.players[1].hands.right = { x: f.x, y: f.y, vx: 0, vy: 0, speed: 0 };
  g.step(DT, W, H);
  assert.equal(h.state, 'dizzy'); assert.equal(g.score[1], 1); assert.equal(g.score[0], 0);
  g.step(DT, W, H); assert.equal(g.score[1], 1, 'one bop per bear');
});

test('a bear only peeking (its cue) cannot be bopped yet', () => {
  players(1); const g = game.create(1);
  let h = null;
  for (let t = 0; t < 10 && !h; t += DT){ g.step(DT, W, H); h = g.bears.find(x => x.state === 'cue'); }
  const f = faceOf({ ...h, up: 1 }, W, H);
  pose.players[0].hands.right = { x: f.x, y: f.y, vx: 0, vy: 0, speed: 0 };
  g.step(DT, W, H); assert.equal(g.total, 0);
});

test('the golden bear: every child can bop it once for GOLDEN_PTS', () => {
  players(2); const g = game.create(2);
  let gold = null;
  for (let t = 0; t < 60 && !gold; t += DT){ g.step(DT, W, H); gold = g.bears.find(x => x.gold && x.state === 'up'); }
  assert.ok(gold, 'a golden bear by 0:60');
  const f = faceOf(gold, W, H);
  pose.players[0].hands.left = { x: f.x, y: f.y, vx: 0, vy: 0, speed: 0 };
  pose.players[1].hands.right = { x: f.x, y: f.y, vx: 0, vy: 0, speed: 0 };
  g.step(DT, W, H); g.step(DT, W, H);
  assert.equal(g.score[0], GOLDEN_PTS); assert.equal(g.score[1], GOLDEN_PTS);
  assert.ok(g.summary(2).includes('golden'));
});

test('the party: more than one bear at once after the finale starts', () => {
  players(1); const g = game.create(1); run(g, FINALE + 4);
  assert.ok(g.bears.filter(h => h.state !== 'duck').length >= 2);
});

test('a child alone who bops every bear scores well; results are colour rows; one child has no winner', () => {
  players(1); const g = game.create(1);
  for (let t = 0; t < ROUND; t += DT){
    const h = g.bears.find(x => x.state === 'up' && !x.hitBy.has(0));
    if (h){ const f = faceOf(h, W, H); pose.players[0].hands.right = { x: f.x, y: f.y, vx: 0, vy: 0, speed: 0 }; }
    else pose.players[0].hands.right = { x: 0.98, y: 0.99, vx: 0, vy: 0, speed: 0 };
    g.step(DT, W, H);
  }
  assert.ok(g.total >= 25, 'bops: ' + g.total);
  assert.equal(g.tally().length, 1); assert.equal(g.winner(), null);
});

test('every stage draws without throwing (no pictures in Node: the code fallbacks)', () => {
  for (const n of [1, 4]){
    players(n); const g = game.create(n), c = canvas();
    for (let t = 0; t < ROUND + 1; t += 0.5){ run(g, 0.5); g.draw(c, W, H); }
    assert.ok(LIFE.cue > 1);
  }
});

test('while the reach card shows (left middle), the bears use the bottom only', () => {
  players(2); const g = game.create(2);
  for (let t = 0; t < CARD_SECS; t += DT){ g.step(DT, W, H); assert.ok(g.bears.every(b => !SPOTS[b.spot].side), 'no side bear at ' + t.toFixed(1)); }
  run(g, 20);
});
