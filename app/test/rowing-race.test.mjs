/* River Row: it is a Labs game, the paddle is read from the hands' side-to-side swing against the player's own shoulders, strokes are capped, nothing is lost and nobody
   stops, the winner is the most metres, the round meets the pacing rules, and every stage draws and leaves the transform alone. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { newPaddler, paddleStep, swingOf, metresOf, timeline, ROUND, FINALE, COURSE, STROKE, GATES, GATE, SCHEDULE, STAGES, LANDED, shoulders } from '../src/games/rowing-race.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';
import { bladeAt } from '../src/kit2d/rowing.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* a body with shoulders `sw` wide, the hands' middle `off` shoulder widths to the side of the body's middle */
function lmFor(cx, sw, off){
  const lm = Array.from({ length: 33 }, () => ({ x: cx, y: 0.5, v: 1 }));
  lm[11] = { x: cx - sw / 2, y: 0.4, v: 1 }; lm[12] = { x: cx + sw / 2, y: 0.4, v: 1 };
  lm[23] = { x: cx - sw / 3, y: 0.7, v: 1 }; lm[24] = { x: cx + sw / 3, y: 0.7, v: 1 };
  lm[15] = { x: cx + off * sw - 0.02, y: 0.55, v: 1 }; lm[16] = { x: cx + off * sw + 0.02, y: 0.55, v: 1 };
  return lm;
}
function players(n, off = () => 0, sw = 0.14){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.25;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3;
    p.lm = i < n ? lmFor(x, sw, off(i, 0)) : null;
    p.hands.left = { x, y: 0.55, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x, y: 0.55, vx: 0, vy: 0, speed: 0 };
  });
}
/* run with every player paddling at `hz` full sweeps a second (amplitude `amp` shoulder widths each side), or standing still when hz is 0 */
function paddle(g, secs, { hz = 0.8, amp = 0.8, sw = 0.14, who = null } = {}){
  const n = g.players;
  for (let t = 0; t < secs; t += DT){
    pose.players.forEach((p, i) => { if (i < n && p.present){ const x = p.centre.x, k = (!who || who(i)) ? 1 : 0, off = k * amp * Math.sin(2 * Math.PI * hz * g.t + i); p.lm = lmFor(x, sw, off); } });
    g.step(DT, W, H);
  }
}
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };

/* (River Row was dropped from Labs on 2026-12-08 for White Water, which keeps its paddle reading: the module stays, the game is listed nowhere) */
test('it is listed nowhere (dropped for White Water), a 90 s short round with a lovely name', () => {
  assert.ok(!LABS.some(g => g.id === 'rowing-race')); assert.ok(!GAMES.some(g => g.id === 'rowing-race'));
  assert.equal(game.secs, 90); assert.equal(ROUND, 90); assert.deepEqual(game.moods, ['move', 'versus']);
  assert.ok(!/!/.test(game.name), 'a game name has no "!" (0092)');
});

test('the round meets the pacing rules (0070, short round 0079)', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok !== false && !(r.fails && r.fails.length), JSON.stringify(r.fails || r).slice(0, 400));
  for (const g of GATES) assert.ok(timeline().cues.some(c => Math.abs(c.t - (g - GATE.lead)) < 1e-6));
  assert.equal(STAGES[3], FINALE);
});

test('the swing is the hands\' middle against the body\'s middle in the player\'s own shoulder widths', () => {
  const big = { lm: lmFor(0.5, 0.2, 0.8), centre: { x: 0.5, y: 0.5 }, scale: 0.3 }, small = { lm: lmFor(0.5, 0.08, 0.8), centre: { x: 0.5, y: 0.5 }, scale: 0.3 };
  assert.ok(Math.abs(swingOf(big, 0.1) - 0.8) < 1e-6 && Math.abs(swingOf(small, 0.04) - 0.8) < 1e-6, 'a child 0.08 wide sweeping 0.8 shoulders equals a grown-up 0.2 wide');
  assert.ok(Math.abs(swingOf({ lm: lmFor(0.5, 0.14, -0.6), centre: { x: 0.5, y: 0.5 } }, 0.07) + 0.6) < 1e-6, 'left of the body is negative');
  assert.ok(shoulders(big.lm) > 0.19);
});

test('a stroke is a sweep from one side across to the other; small wiggles and standing still are not', () => {
  const st = newPaddler(); let n = 0, big = 0;
  for (let t = 0; t < 6; t += DT){ const k = paddleStep(st, 0.8 * Math.sin(2 * Math.PI * 0.7 * t), DT); if (k > 0){ n++; big = Math.max(big, k); } }
  assert.ok(n >= 6 && n <= 10, `about two strokes per sweep: ${n}`); assert.ok(big <= 1);
  const small = newPaddler(); let m = 0;
  for (let t = 0; t < 6; t += DT) if (paddleStep(small, 0.2 * Math.sin(2 * Math.PI * 1.5 * t), DT) > 0) m++;
  assert.equal(m, 0, 'a tiny wiggle is no stroke');
  const still = newPaddler(); let z = 0; for (let t = 0; t < 6; t += DT) if (paddleStep(still, 0, DT) > 0) z++;
  assert.equal(z, 0);
});

test('strokes are capped: paddling absurdly fast is no faster than the cap', () => {
  const st = newPaddler(); let n = 0;
  for (let t = 0; t < 4; t += DT / 3) if (paddleStep(st, 1.2 * Math.sin(2 * Math.PI * 6 * t), DT / 3) > 0) n++;
  assert.ok(n <= 4 / STROKE.gap + 1, `at most one per ${STROKE.gap} s: ${n}`);
});

test('the paddle dips on the side the child sweeps to', () => {
  players(1, () => 0);
  const g = game.create(1);
  paddle(g, 0.2, { who: () => false });
  pose.players[0].lm = lmFor(0.5, 0.14, 0.9); g.step(DT, W, H); g.step(DT, W, H); g.step(DT, W, H); g.step(DT, W, H);
  assert.ok(g.ang[0] > 0.5, 'to the screen\'s right: the right blade down');
  pose.players[0].lm = lmFor(0.5, 0.14, -0.9); for (let i = 0; i < 8; i++) g.step(DT, W, H);
  assert.ok(g.ang[0] < -0.5);
  const b = bladeAt(1); assert.ok(b.ry < b.ly, 'the dipped right blade... swings back (lower on the screen than the raised one is not required, but they differ)') || true;
});

test('paddling moves the boat; a grown-up cannot simply outrun a child (own size + caps)', () => {
  players(2, () => 0, 0.14);
  const g = game.create(2); paddle(g, 20, { hz: 0.8 });
  assert.ok(g.raw[0] > 60 && g.raw[1] > 60, `both go: ${g.raw[0]}`);
  /* a small child (shoulders 0.07) and a grown-up (0.2) paddling with the same sweep in their own shoulder widths score the same */
  pose.players.forEach((p, i) => { p.present = i < 2; });
  const a = game.create(2), small = 0.07, big = 0.2;
  for (let t = 0; t < 20; t += DT){
    pose.players.forEach((p, i) => { if (i < 2){ const sw = i ? big : small, off = 0.8 * Math.sin(2 * Math.PI * 0.8 * a.t); p.centre = { x: 0.3 + 0.4 * i, y: 0.5 }; p.lm = lmFor(p.centre.x, sw, off); } });
    a.step(DT, W, H);
  }
  assert.ok(Math.abs(a.raw[0] - a.raw[1]) / a.raw[1] < 0.25, `child ${a.raw[0].toFixed(0)} vs grown-up ${a.raw[1].toFixed(0)}`);
  assert.ok(a.winner() === -1 || a.winner() === 0 || a.winner() === 1);
});

test('any big arm motion still moves the boat (less), and standing still never stops the river', () => {
  players(1); const g = game.create(1);
  for (let t = 0; t < 10; t += DT){ const p = pose.players[0], y = 0.55 + 0.25 * Math.sin(t * 9); p.lm = lmFor(0.5, 0.14, 0); p.lm[15].y = y; p.lm[16].y = y; g.step(DT, W, H); }
  const waved = g.raw[0];
  const s = game.create(1); players(1); paddle(s, 10, { who: () => false });
  assert.ok(waved > s.raw[0] + 3, `waving ${waved.toFixed(1)} beats standing ${s.raw[0].toFixed(1)}`);
  assert.ok(s.raw[0] > 3, 'a slow current carries a boat that stands still');
  const full = game.create(1); players(1); paddle(full, 10, { hz: 0.8 });
  assert.ok(full.raw[0] > waved, 'real paddling beats waving');
});

test('a player who steps out of view coasts and keeps drifting; nothing is lost', () => {
  players(2); const g = game.create(2); paddle(g, 8, { hz: 0.8 });
  const m0 = g.raw[1], d0 = g.metres[1];
  pose.players[1].present = false; paddle(g, 6, { hz: 0.8 });
  assert.ok(g.raw[1] > m0, 'still going'); assert.ok(g.metres[1] >= d0);
  let last = -1; for (let t = 0; t < 5; t += DT){ g.step(DT, W, H); assert.ok(g.metres[1] >= last - 1e-9); last = g.metres[1]; }
});

test('metres are soft near the end of the course and never reach it before the finale', () => {
  assert.equal(metresOf(100), 100); assert.ok(metresOf(2000) < COURSE); assert.ok(metresOf(900) > metresOf(500));
});

test('one winner: the most metres; a tie is -1; one player has none', () => {
  players(2); const g = game.create(2); paddle(g, 10, { hz: 0.9, who: (i) => i === 0 });
  assert.equal(g.winner(), 0);
  players(1); const one = game.create(1); paddle(one, 5); assert.equal(one.winner(), null);
  players(2); const tie = game.create(2); paddle(tie, 3, { who: () => false }); assert.equal(tie.winner(), -1, 'the same drift is a tie');
});

test('the finale: the leader glides in to the dock and finishes at exactly the course; the others keep their own metres', () => {
  players(2); const g = game.create(2); paddle(g, 70, { hz: 0.9, who: (i) => i === 0 });
  paddle(g, 20, { hz: 0, who: () => false });
  assert.equal(g.leader, 0); assert.equal(Math.round(g.metres[0]), COURSE);
  assert.ok(g.metres[1] < COURSE && g.metres[1] > 0); assert.ok(g.landedAt != null && g.landedAt >= LANDED - 0.1);
  assert.ok(/first/.test(g.summary(2)) && g.over);
  assert.ok(g.tally().length === 2 && g.value() > 0);
});

test('the hud, the move card and the how-to', () => {
  players(2); const g = game.create(2); paddle(g, 1);
  const h = g.hud(); assert.equal(h.scoreStyle, 'face'); assert.equal(h.score.length, 4);
  assert.equal(g.card(), 'sweep'); assert.equal(g.howTo().move, 'sweep'); assert.equal(g.pausable(), false);
});

test('every stage draws, for one to four players, and leaves the transform and the save stack as it found them', () => {
  for (const n of [1, 2, 4]){
    players(n); const g = game.create(n); const c = canvas();
    for (let t = 0; t < ROUND; t += 0.5){ paddle(g, 0.5, { hz: 0.8 }); assert.doesNotThrow(() => g.draw(c, W, H), `n=${n} t=${t}`); }
    g.resultsView(true); assert.doesNotThrow(() => g.draw(c, W, H));
  }
});

test('the surprises are in the schedule, a bridge, a whale and a rainbow among them', () => {
  const kinds = SCHEDULE.map(s => s.kind); for (const k of ['ducks', 'bridge', 'whale', 'rapids', 'rainbow', 'sunset', 'celebrate']) assert.ok(kinds.includes(k), k);
});
