/* Choo Choo Crew: a team ride. The plan of bridges and bells is fixed and meets the pacing rules; each thing reaches one carriage after another, about when the plan says; a duck, a bell and three turns
   of the arms are a star (the golden bell two); rolling makes the train faster; a bridge nobody ducks for is a bump that costs nothing; a child stepping out never stops the game; the mouse can
   play it; and every part draws with the save stack balanced. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { TRACK, timeline, speedAt, ROUND, ROLL_TURNS, STEAM_AT, CELEBRATE_AT } from '../src/games/move-train/game.js';
import { layout, halfOf, ENG, KID, OVER } from '../src/games/move-train/art.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* a canvas that only counts how deep its save stack is */
const counting = () => {
  const st = { depth: 0, min: 0 }, c = new Proxy(() => c, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'save' ? () => { st.depth++; } : k === 'restore' ? () => { st.min = Math.min(st.min, --st.depth); } : () => c, set: () => true, apply: () => c });
  return { c, st };
};
/* n children standing in a row, arms down */
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = (i + 0.5) / Math.max(1, n);
    Object.assign(p, { present: i < n, centre: { x, y: 0.5 }, scale: 0.3 });
    p.lm = i < n ? Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })) : null;
    if (p.lm) p.lm[0].y = 0.3;
    p.hands.left = { x: x - 0.03, y: 0.6, speed: 0 }; p.hands.right = { x: x + 0.03, y: 0.6, speed: 0 };
  });
}
const duck = (i, on = true) => { pose.players[i].centre.y = on ? 0.58 : 0.5; };
const reach = (i, on = true) => { for (const w of [15, 16]) pose.players[i].lm[w].y = on ? 0.1 : 0.5; };
const roll = (i, t) => { const { x } = pose.players[i].centre, a = t * 9, h = pose.players[i].hands; for (const [k, s] of [['left', -1], ['right', 1]]) Object.assign(h[k], { x: x + s * 0.03 * Math.cos(a), y: 0.6 + s * 0.05 * Math.sin(a) }); };
/* play to time t; each(g) moves the bodies before every step */
const to = (g, t, each = () => {}) => { while (g.t < t - 1e-9){ each(g); g.step(DT, W, H); } return g; };
/* what a perfect child does */
const good = (i) => (g) => { const ask = g.asks(i); duck(i, ask === 'duck'); reach(i, ask === 'reach'); };

test('on Home, a 90 s whole-body team game in three moves, and no move card or words in play', () => {
  assert.ok(GAMES.some(g => g.id === 'move-train'));
  assert.equal(game.secs, ROUND); assert.equal(ROUND, 90); assert.deepEqual(game.moods, ['move', 'team']); assert.equal(game.noHands, true); assert.deepEqual(game.moves, ['scrub', 'duck', 'reach']);
  const g = game.create(2); assert.equal(g.card, undefined); assert.equal(g.hud().words, undefined); assert.equal(g.howTo().move, 'scrub');
});

test('the plan meets the pacing rules, and its timeline has every bridge and bell', () => {
  const tl = timeline(), r = checkTimeline(tl);
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
  for (const o of TRACK) assert.ok(tl.moments.some(m => m.t === o.t && m.move === (o.kind === 'bell' ? 'reach' : 'duck')));
});

test('each thing reaches the front carriage about when the plan says, then the carriages behind it one by one', () => {
  for (const n of [1, 4]){
    players(n); const g = game.create(n), L = layout(W, H, n), met = [];
    to(g, ROUND, () => { for (const q of g.things) for (let s = 0; s < n; s++) if (q.x <= L.kidX(s) && !met.some(m => m.q === q.t && m.s === s)) met.push({ q: q.t, s, at: g.t }); });
    for (const o of TRACK){
      const mine = met.filter(m => m.q === o.t);
      assert.ok(Math.abs(mine[0].at - o.t) < 1, `${n} children: ${o.kind} planned at ${o.t} came at ${mine[0].at.toFixed(2)}`);
      assert.deepEqual(mine.map(m => m.s), [...Array(mine.length).keys()], 'front to back');
      if (n > 1 && o.t < 80) assert.ok(mine[1].at - mine[0].at > 0.3, 'one at a time');
    }
  }
});

test('the child furthest right rides in front, and keeps that carriage', () => {
  players(3); pose.players[0].centre.x = 0.9; const g = to(game.create(3), 0.1);
  assert.deepEqual(g.riders, [0, 2, 1]);
  pose.players[0].centre.x = 0.1; to(g, 1); assert.deepEqual(g.riders, [0, 2, 1]);
});

test('ducking and reaching at the right time wins every star, two for the golden bell; standing still wins none and loses nothing', () => {
  players(2); const g = to(game.create(2), ROUND + 0.1, good(0));
  assert.equal(g.score[0], TRACK.length + TRACK.filter(o => o.gold).length); assert.equal(g.score[1], 0);
  assert.equal(g.over, true); assert.equal(g.winner(), null); assert.equal(g.teamTotal(), g.score[0]);
  assert.deepEqual(g.tally().map(r => [r.value, r.color, r.quiet]), [[g.score[0], PLAYER_COLORS[0], true], [0, PLAYER_COLORS[1], true]]);
});

test('a child who stands under a low bridge is bumped down, then up again; one who ducks is not', () => {
  players(2); const g = game.create(2), bumped = [false, false];
  to(g, 24, () => { good(0)(g); g.kids.slice(0, 2).forEach((k, i) => { bumped[i] ||= k.bump > 0; }); });
  assert.deepEqual(bumped, [false, true]); assert.equal(g.kids[1].bump, 0); assert.deepEqual(g.score.slice(0, 2), [1, 0]);
});

test('a duck does not ring a bell, and arms up do not pass a bridge', () => {
  players(1); let g = game.create(1); to(g, 51, good(0)); const before = g.score[0];
  duck(0, false); to(g, 52); duck(0); to(g, 55.5); assert.equal(g.score[0], before);
  players(1); g = game.create(1); reach(0); to(g, 24); assert.equal(g.score[0], 0);
});

test('rolling arms drive the train faster, and every few turns are a star', () => {
  players(1); const still = to(game.create(1), 12), g = to(game.create(1), 12, (g) => roll(0, g.t));
  assert.ok(g.power > 0.9 && still.power === 0); assert.ok(g.dist > still.dist * 1.3);
  const turns = 12 * 9 / (2 * Math.PI); assert.ok(g.score[0] >= Math.floor(turns / ROLL_TURNS) - 1 && g.score[0] <= turns / ROLL_TURNS, String(g.score[0]));
  assert.ok(speedAt(STEAM_AT) > speedAt(0) && speedAt(0, 0) > 0, 'faster at the end, never stopped');
});

test('a child stepping out, or everyone, never stops the train', () => {
  players(3); const g = to(game.create(3), 20); pose.players[1].present = false; to(g, 40); assert.equal(g.riders.length, 3);
  pose.players.forEach(p => { p.present = false; }); to(g, 60); pose.players[1].present = true; to(g, 63, good(1)); assert.ok(g.score[1] > 0);
  to(g, ROUND + 0.1); assert.ok(g.over && g.celebrated && CELEBRATE_AT < ROUND);
});

test('through "Finished!" the Cubos still copy the children, and nothing more is won', () => {
  players(1); const g = to(game.create(1), ROUND + 0.1), won = g.teamTotal(); g.finish(W, H);
  for (let k = 0; k < 15; k++){ reach(0); g.holdStep(DT, W, H); } assert.equal(g.kids[0].reach, true); reach(0, false);
  for (let k = 0; k < 75; k++){ roll(0, k * DT); g.holdStep(DT, W, H); } assert.equal(g.kids[0].roll, true); assert.equal(g.teamTotal(), won);
});

test('the mouse can play it: a sweep rolls, a click ducks', () => {
  players(1); pose.mouse.active = true; pose.mouse.clicks = 0; const g = game.create(1);
  pose.players[0].hands.right.speed = 2; to(g, 5); assert.ok(g.score[0] >= 1);
  const before = g.cleared; to(g, 23, () => { if (g.asks(0) === 'duck') pose.mouse.clicks++; }); assert.equal(g.cleared - before, 1);
  pose.mouse.active = false;
});

test('the train fits the picture with room ahead, and only a child who stands meets a low bridge', () => {
  for (const [w, h] of [[1920, 1080], [1440, 1080]]) for (let n = 1; n <= 4; n++){
    const L = layout(w, h, n); assert.ok(L.slotX(n - 1) >= 0 && L.engineX + (ENG.w + ENG.nose) * L.tu <= w * 0.9);
    assert.ok(L.wy - (OVER.bell.under + 78) * L.tu > h * 0.13, 'the arch stays below the score faces'); assert.ok(halfOf('long', L) > halfOf('low', L));
    const head = (L.wy - L.rim) / L.tu + KID.h - KID.in; assert.ok(head > OVER.low.under + 20 && head < OVER.bell.under - 60);
  }
});

test('it draws with the save stack balanced all through, for none to four children', () => {
  for (const n of [0, 1, 2, 4]) for (const reduced of [false, true]){
    players(n); const g = game.create(Math.max(1, n)), { c, st } = counting(); g.reduced = reduced; g.startStep(DT, W, H); g.draw(c, W, H);
    for (let t = 3; t < ROUND; t += 3){ to(g, t, n ? good(0) : undefined); g.draw(c, W, H); assert.equal(st.depth, 0); assert.equal(st.min, 0); }
    g.finish(W, H); g.holdStep(0.4, W, H); g.resultsView(true); g.draw(c, W, H); assert.equal(st.depth, 0);
  }
});

test('only palette names in the game\'s files', () => {
  for (const f of ['game.js', 'art.js']) assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(readFileSync(new URL(`../src/games/move-train/${f}`, import.meta.url), 'utf8')), f);
});
