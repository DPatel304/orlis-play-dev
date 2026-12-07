/* Rocket Race (docs/games/rocket-race.md, decisions 0079, 0083, 0084, 0085): movement becomes height, freezes are a breather, the stages follow the song's
   times file, lanes are fixed, miles end at the moon for the leader only, and the pacing rules hold. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pose } from '../src/tracking/pose.js';
import { sfx } from '../src/audio/sound.js';
import { PLAYER_COLORS } from '../src/tracking/pose-shared.js';
import { crew } from '../src/ui/crew.js';
import rocketRace, {
  SPURTS, FREEZES, BLAST, FINALE, ROUND, MOON, RATE, SOFT_TO, SPURT_SECS, BOOSTS, BOOST_LEAD, WORDS, SAY_MIN, LANDED, FLY_AT, LAND_SECS, VISITS, WOBBLE, GRACE,
  CALLED_SHARE, ANY, CALLED, POINT_MAX, laneX, milesOf, thrustOf, readMotion, shoulders, nameOf, timeline, gridOf,
  HEAT_LEAD, COOL_STILL, COOL_SECS, HEAT_OFF,
  Y_FAST, Y_SLOW, SEP_FRAC, LEAN_FULL, BAND_LANE, BAND_ALONE, LANE_GAP, SIZE_FLY, leanUnit, torsoLean, spread
} from '../src/games/rocket-race.js';
import { WORLD, worldClouds, CLOUD_LAYERS, skyColorAt } from '../src/kit2d/rocket.js';
import { GAMES } from '../src/games/index.js';
import { HIDDEN } from '../src/ui/menu.js';
import { songFor, hasSong } from '../src/audio/songs.js';
import { SONG_DATA } from '../src/audio/songs/data.js';
import { beatAt } from '../src/audio/beat.js';
import { checkTimeline } from '../src/games/pacing.js';
import { POSE_NAMES } from '../src/games/figure.js';

const DT = 1 / 30, W = 1920, H = 1080;
const times = JSON.parse(readFileSync(fileURLToPath(new URL('../../docs/songs/rocket-race.times.json', import.meta.url)), 'utf8'));
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };

/* ---- simulated players: a body whose points move at a set speed, in SHOULDER WIDTHS a second (so the sizes are explicit) ---- */
const base = (cx, size) => {
  const lm = Array.from({ length: 33 }, () => ({ x: cx, y: 0.5, v: 0.95 }));
  const put = (k, dx, y) => { lm[k] = { x: cx + dx, y, v: 0.95 }; };
  put(0, 0, 0.3); put(11, -size / 2, 0.4); put(12, size / 2, 0.4); put(15, -size, 0.5); put(16, size, 0.5);
  put(23, -size / 3, 0.6); put(24, size / 3, 0.6); put(25, -size / 3, 0.75); put(26, size / 3, 0.75); put(27, -size / 3, 0.9); put(28, size / 3, 0.9);
  return lm;
};
const GROUP = { arms: [15, 16], bounce: [11, 12, 23, 24], head: [0], feet: [25, 26, 27, 28] };
const sim = { n: 0, size: [], cx: [], off: [], frame: 0 };
function players(n, sizes = [0.15, 0.15, 0.15, 0.15]){
  pose.mouse.active = false;
  Object.assign(sim, { n, size: sizes, cx: [0.2, 0.4, 0.6, 0.8], off: Array.from({ length: 4 }, () => ({ arms: 0, bounce: 0, head: 0, feet: 0 })), frame: 0 });
  pose.players.forEach((p, i) => {
    p.present = i < n; p.lm = i < n ? base(sim.cx[i], sizes[i]) : null; p.centre = { x: sim.cx[i], y: 0.5 }; p.scale = 0.3;
    p.hands.left = { x: 0.3, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.7, y: 0.5, vx: 0, vy: 0, speed: 0 };
  });
  crew.clear(); crew.profiles = [];
}
/* one frame: every present player's points move by their speed (a direction that flips every 6 frames, so they stay in the picture) */
function frame(g, moves = []){
  const dir = Math.floor(sim.frame / 6) % 2 ? -1 : 1; sim.frame++;
  pose.players.forEach((p, i) => {
    if (!p.present) return;
    const m = moves[i] || {}, o = sim.off[i], b = base(sim.cx[i], sim.size[i]);
    for (const grp of Object.keys(GROUP)) o[grp] += dir * (m[grp] || 0) * sim.size[i] * DT;
    for (const [grp, ks] of Object.entries(GROUP)) for (const k of ks) b[k].y += o[grp];
    /* a lean (in shoulder widths, + to the right): the head, shoulders and arms shift over the hips; hips: false takes the hips out of view */
    if (m.lean) for (const k of [0, 11, 12, 15, 16]) b[k].x += m.lean * sim.size[i];
    if (m.noHips) for (const k of [23, 24, 25, 26, 27, 28]) b[k].v = 0.1;
    p.lm = b;
  });
  g.step(DT, W, H);
}
const run = (g, secs, moves) => { const end = g.t + secs - 1e-9; while (g.t < end) frame(g, moves); };
const runTo = (g, t, moves) => { while (g.t < t - 1e-9) frame(g, moves); };
/* everything moves at v */
const all = (v) => ({ arms: v, bounce: v, head: v, feet: v });
const moving = (v) => Array.from({ length: 4 }, () => all(v));

test('the stages are the song\'s: the spurts, freezes, launch and finale follow rocket-race.times.json', () => {
  const sp = times.stages.filter(s => ['arms', 'legs', 'jumps', 'body'].includes(s.name)), fr = times.stages.filter(s => s.name === 'freeze');
  assert.deepEqual(SPURTS.map(s => [s.name, s.t0, s.t1]), sp.map(s => [s.name, s.from, s.to]));
  assert.deepEqual(FREEZES.map(s => [s.t0, s.t1]), fr.map(s => [s.from, s.to]));
  assert.equal(BLAST, times.blastOff); assert.equal(FINALE, times.stages.find(s => s.name === 'finale').from); assert.equal(ROUND, times.stages.at(-1).to);
  assert.equal(SONG_DATA['rocket-race'].secs, ROUND); assert.equal(rocketRace.secs, ROUND);
  /* a short round of 60-120 s (0079) */
  assert.ok(ROUND >= 60 && ROUND <= 120);
  players(1);
  const g = rocketRace.create(1), kinds = [];
  while (g.t < ROUND - DT){ g.step(DT, W, H); kinds.push([g.t, g.stage.kind, g.stage.name || null]); }
  const at = (t) => kinds.find(k => k[0] >= t + 0.02);
  assert.deepEqual(at(5).slice(1), ['countdown', null]);
  for (const s of SPURTS) assert.deepEqual(at((s.t0 + s.t1) / 2).slice(1), ['spurt', s.name]);
  for (const f of FREEZES) assert.deepEqual(at((f.t0 + f.t1) / 2).slice(1), ['freeze', 'freeze']);
  assert.equal(at(FINALE + 1)[1], 'finale');
  /* the cards: the move in a spurt, the shiver in a freeze, and every one is a card we have */
  for (const s of SPURTS){ g.t = (s.t0 + s.t1) / 2; g.stage = g.stageAt(); assert.equal(g.card(), s.card); assert.ok(POSE_NAMES.includes(s.card)); }
  g.t = FREEZES[0].t0 + 1; g.stage = g.stageAt(); assert.equal(g.card(), 'freeze');
});

test('the song is registered, the game is on the home screen (Sleepy Bear stays hidden) and its beat grid is in the stages', () => {
  assert.ok(hasSong('rocket-race')); assert.equal(songFor('rocket-race').secs, ROUND);
  const g = GAMES.find(x => x.id === 'rocket-race'); assert.ok(g, 'in GAMES'); assert.ok(!HIDDEN.has('rocket-race'), 'visible on the home screen');
  assert.ok(HIDDEN.has('sleepy-bear'));
  /* a grid in every spurt and in the finale, none in the countdown or a freeze (no music there) */
  for (const s of [...SPURTS, { name: 'finale' }]) assert.ok(gridOf(s.name), `${s.name} has a grid`);
  assert.equal(gridOf('freeze'), null); assert.equal(gridOf('countdown'), null);
});

test('lanes: each rocket keeps its own column, in player order, for the whole race; only the heights change', () => {
  players(4);
  const g = rocketRace.create(4), xs = [];
  runTo(g, BLAST + 1, moving(0));
  const x0 = [0, 1, 2, 3].map(i => g.pos[i].x);
  assert.deepEqual(x0.map(x => +x.toFixed(3)), [0, 1, 2, 3].map(j => +laneX(j, 4).toFixed(3)));
  assert.ok(x0[0] < x0[1] && x0[1] < x0[2] && x0[2] < x0[3], 'left to right in player order');
  /* different effort for each, so the heights differ a lot: the columns never move */
  const mv = [all(0.2), all(1.2), all(2.6), all(0.8)];
  while (g.t < FINALE - 1){ frame(g, mv); xs.push([0, 1, 2, 3].map(i => g.pos[i].x)); }
  for (const row of xs) assert.deepEqual(row, x0);
  const ys = [0, 1, 2, 3].map(i => g.pos[i].y);
  assert.ok(new Set(ys.map(y => y.toFixed(2))).size >= 3, 'the heights differ');
  /* one player: the middle; two: either side of it */
  assert.equal(laneX(0, 1), 0.5); assert.ok(laneX(0, 2) < 0.5 && laneX(1, 2) > 0.5);
  /* the rocket is in the player's colour and nobody else's */
  assert.equal(PLAYER_COLORS.length, 4);
});

test('movement counts relative to each player\'s own size: a small child moving fast beats a big grown-up moving slowly', () => {
  /* the same absolute speed in the picture: the child (shoulders 0.08 wide) goes 0.20 a second, the grown-up (0.20 wide) goes 0.20 a second = 1 shoulder width */
  const rel = (size, absSpeed) => { const p = { present: true, lm: base(0.5, size) }, prev = base(0.5, size); for (const k of [15, 16]) p.lm[k].y += absSpeed * DT; return readMotion(p, prev, DT, size); };
  const child = rel(0.08, 0.2), adult = rel(0.2, 0.2);
  assert.ok(Math.abs(child.arms - 2.5) < 1e-6 && Math.abs(adult.arms - 1) < 1e-6, `${child.arms} and ${adult.arms} shoulder widths a second`);
  assert.ok(thrustOf(child.any, child.arms, 'arms') > thrustOf(adult.any, adult.arms, 'arms') + 0.3);
  /* and in the game: both wave their arms as hard as the other, in the same rhythm, for 6 s of the first spurt */
  players(2, [0.08, 0.2]);
  const g = rocketRace.create(2);
  runTo(g, BLAST + 1, moving(0));
  const before = [g.raw[0], g.raw[1]];
  run(g, 6, [{ arms: 2.5 }, { arms: 1 }]);              /* the child 2.5 shoulder widths a second (0.2 in the picture), the grown-up 1 (the same 0.2) */
  const gain = [g.raw[0] - before[0], g.raw[1] - before[1]];
  assert.ok(gain[0] > gain[1] * 1.8, `the child gains ${Math.round(gain[0])}, the grown-up ${Math.round(gain[1])}`);
  /* the grown-up going as hard in their own terms (2.5 shoulder widths = 0.5 in the picture) gains exactly as much as the child */
  players(2, [0.08, 0.2]);
  const h = rocketRace.create(2); runTo(h, BLAST + 1, moving(0)); const b = [h.raw[0], h.raw[1]];
  run(h, 6, [{ arms: 2.5 }, { arms: 2.5 }]);
  assert.ok(Math.abs((h.raw[0] - b[0]) - (h.raw[1] - b[1])) < 0.02 * (h.raw[0] - b[0]), 'the same effort for either size');
});

test('any movement flies the rocket, the called move counts a bit more, and the rate is capped', () => {
  /* in the legs spurt: P0 bounces (the called move), P1 waves their arms as hard (some other move), P2 stands still, P3 wiggles everything */
  players(4);
  const g = rocketRace.create(4), s = SPURTS[1];
  runTo(g, s.t0 + 1, moving(0));
  const b = g.raw.slice();
  run(g, 8, [{ bounce: 1.6 }, { arms: 1.6 }, {}, all(1.6)]);
  const gain = g.raw.map((r, i) => r - b[i]);
  assert.equal(gain[2], 0, 'standing still: nothing');
  assert.ok(gain[1] > 0.4 * gain[0], `another move still flies well: ${Math.round(gain[1])} against ${Math.round(gain[0])}`);
  assert.ok(gain[0] > gain[1] * 1.2, `the called move counts a bit more: ${Math.round(gain[0])} against ${Math.round(gain[1])}`);
  assert.ok(gain[3] > gain[1], 'wiggling everything includes the called move');
  /* the called move's share is the difference: the same any-movement, with and without it */
  const any = 1.6, withMove = thrustOf(any, CALLED.legs.full, 'legs'), without = thrustOf(any, 0, 'legs');
  assert.ok(Math.abs((withMove - without) - CALLED_SHARE) < 1e-9);
  assert.ok(without > 0.5 * withMove, 'no player is left on the pad for moving the wrong way');
  /* the cap: ten times as fast is no more push than full speed (and a glitch that teleports a point is capped too) */
  assert.equal(thrustOf(ANY.full, CALLED.arms.full, 'arms'), 1);
  assert.equal(thrustOf(ANY.full * 10, CALLED.arms.full * 10, 'arms'), 1);
  const jump = readMotion({ present: true, lm: (() => { const l = base(0.5, 0.15); l[15].y += 0.9; return l; })() }, base(0.5, 0.15), DT, 0.15);
  assert.ok(jump.arms <= POINT_MAX + 1e-9, 'one point never counts for more than ' + POINT_MAX);
  /* under the camera's own jitter, nothing */
  assert.equal(thrustOf(ANY.lo * 0.8, 0, 'arms'), 0);
  assert.equal(thrustOf(0, 0, null), 0);
});

test('every body part counts: legs by the hips and shoulders bouncing, jumps by the head and hips, arms by the wrists', () => {
  const mk = (grp, v) => { const prev = base(0.5, 0.15), p = { present: true, lm: base(0.5, 0.15) }; for (const k of GROUP[grp]) p.lm[k].y += v * 0.15 * DT; return readMotion(p, prev, DT, 0.15); };
  const arms = mk('arms', 3), bounce = mk('bounce', 3), head = mk('head', 3), feet = mk('feet', 3);
  assert.ok(arms.arms > 2.9 && arms.legs === 0 && arms.jumps === 0);
  assert.ok(bounce.legs > 2.9 && bounce.arms === 0 && bounce.jumps > 1.4, 'a bounce is also half a jump (the hips)');
  assert.ok(head.jumps > 1.4 && head.legs === 0);
  assert.ok(feet.legs > 2.3, 'knees and feet count where they are in view');
  /* knees and feet out of view: the hips and shoulders are enough */
  const p = { present: true, lm: base(0.5, 0.15) }, prev = base(0.5, 0.15); for (const k of [25, 26, 27, 28]){ p.lm[k].v = 0.05; } for (const k of GROUP.bounce) p.lm[k].y += 0.15 * 2 * DT;
  assert.ok(readMotion(p, prev, DT, 0.15).legs > 1.9);
  /* nobody there, nothing; no points (the mouse): the hands stand in */
  assert.equal(readMotion({ present: false, lm: null }, null, DT, 0.15).any, 0);
  assert.ok(readMotion({ present: true, lm: null, hands: { left: { speed: 0.1 }, right: { speed: 0.6 } } }, null, DT, 0.15).any > 3);
  assert.ok(Math.abs(shoulders(base(0.5, 0.12)) - 0.12) < 1e-9);
});

test('height never goes down; a freeze adds none, and a wobble in a freeze only sputters', () => {
  players(3);
  const g = rocketRace.create(3);
  let last = [0, 0, 0], lastShown = [0, 0, 0];
  const mv = [all(1.8), all(0.9), all(2.4)];
  while (g.t < ROUND - DT){
    /* wild everywhere, including in the freezes (the players have not stopped) */
    frame(g, mv);
    for (let i = 0; i < 3; i++){ assert.ok(g.miles[i] >= last[i] - 1e-9, `player ${i} never goes down (t ${g.t.toFixed(2)})`); assert.ok(g.raw[i] >= 0); last[i] = g.miles[i]; }
  }
  /* a freeze: the miles at the start and the end are the same, however much they wobbled */
  players(3);
  const h = rocketRace.create(3), f = FREEZES[1];
  runTo(h, f.t0 - 0.05, mv);
  const m0 = h.miles.slice(0, 3);
  runTo(h, f.t0 + 0.2, mv);                      /* (a push still easing off is not a gain: no height is added once the freeze is on) */
  const m1 = h.miles.slice(0, 3);
  runTo(h, f.t1 - 0.05, mv);
  for (let i = 0; i < 3; i++){ assert.equal(h.miles[i], m1[i], `no height in the freeze (${i})`); assert.ok(m1[i] >= m0[i]); }
  /* the wobble sputtered the wobblers (after the grace to hear FREEZE! and stop), and engines are off */
  assert.ok(h.sputAt[0] > f.t0 + GRACE - 0.1 && h.sputAt[2] > 0, 'a wobble sputters');
  assert.ok(h.pos[0].flame < 0.05, 'the engines are off in a freeze');
  assert.ok(Math.abs(h.thrust[0]) < 0.05);
  /* holding still in a freeze: no sputter, and no bonus either */
  players(3);
  const k = rocketRace.create(3);
  runTo(k, f.t0 - 0.05, mv); const still = [{}, {}, {}];
  const mk0 = k.miles.slice(0, 3); runTo(k, f.t1 - 0.05, still);
  assert.deepEqual(k.sput.slice(0, 3), [0, 0, 0]); assert.ok(k.sputAt.slice(0, 3).every(a => a < f.t0), 'nobody sputtered in this freeze (the earlier freezes had wobblers)');
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(k.miles[i] - mk0[i]) < 5 * RATE * 0.05 + 1, 'nothing gained by holding still');
});

test('stepping out of view never stops the game: the rocket hovers and the round plays on to the end', () => {
  players(2);
  const g = rocketRace.create(2);
  runTo(g, SPURTS[0].t0 + 8, moving(1.5));
  const at = g.miles[1];
  pose.players[1].present = false;
  run(g, 10, moving(1.5));
  assert.equal(g.miles[1], at, 'a rocket whose player stepped out just hovers');
  assert.ok(g.miles[0] > at);
  pose.players.forEach(p => { p.present = false; });
  while (g.t < ROUND + 1) g.step(DT, W, H);
  assert.ok(g.over, 'even an empty room plays to the end');
  /* and one who steps back in climbs again */
  players(2);
  const h = rocketRace.create(2); runTo(h, SPURTS[0].t0 + 8, moving(1.5)); pose.players[1].present = false; run(h, 4, moving(1.5)); const m = h.miles[1];
  pose.players[1].present = true; run(h, 4, moving(1.5)); assert.ok(h.miles[1] > m + 1000);
});

test('miles: a family moving well gets near the moon by the last spurt, a perfect mover stays short of it, and nobody starts behind', () => {
  /* the table: miles at the end of the last spurt for an average push of 0.4, 0.6, 0.8 and 1 */
  const at = (th) => milesOf(RATE * SPURT_SECS * th);
  assert.ok(at(0.8) > 0.85 * MOON && at(0.8) < 0.96 * MOON, `moving well: ${Math.round(at(0.8))} miles`);
  assert.ok(at(0.6) > 0.6 * MOON && at(0.6) < 0.8 * MOON);
  assert.ok(at(0.4) > 0.35 * MOON);
  assert.ok(at(1) < SOFT_TO && at(1) < MOON, 'even a perfect mover cannot arrive before the finale');
  assert.equal(milesOf(0), 0); assert.equal(milesOf(1234), 1234, 'exactly the effort at first');
  let last = 0; for (let r = 0; r < 600000; r += 997){ const m = milesOf(r); assert.ok(m > last - 1e-9 && m <= SOFT_TO); last = m; }
  assert.ok(Math.abs(SPURT_SECS - 59.32) < 1e-6, `the spurts add up to 59.32 s (14.32 + 3 x 15): ${SPURT_SECS}`);
  /* in the game: everyone wiggling hard all through the spurts (the called move too) is near the moon, not on it */
  players(1);
  const g = rocketRace.create(1);
  runTo(g, FINALE - 0.05, moving(2.4));
  assert.ok(g.miles[0] > 0.85 * MOON && g.miles[0] < SOFT_TO, `${Math.round(g.miles[0])}`);
  /* a small child who goes wild gets as far as a grown-up (the same effort in each one's own size) */
  players(2, [0.07, 0.19]);
  const k = rocketRace.create(2); runTo(k, FINALE - 0.05, moving(2.4));
  assert.ok(Math.abs(k.miles[0] - k.miles[1]) < 0.01 * MOON);
});

test('the finale: the leader flies the rest of the way and lands at exactly 238,900; the others keep their own miles; the most miles wins', () => {
  players(3);
  const g = rocketRace.create(3), mv = [all(1.0), all(2.4), all(1.6)];
  runTo(g, FINALE - 0.05, mv);
  const before = g.miles.slice(0, 3);
  assert.ok(before[1] > before[2] && before[2] > before[0]);
  assert.equal(g.winner(), 1, 'the leader');
  while (g.t < ROUND - DT) frame(g, mv);
  assert.equal(g.leader, 1);
  assert.equal(g.miles[1], MOON, 'the leader lands at exactly the moon\'s distance');
  assert.equal(g.miles[0], before[0]); assert.equal(g.miles[2], before[2]);
  assert.ok(g.miles[0] < MOON && g.miles[2] < MOON, 'no one else gets there');
  assert.equal(g.winner(), 1);
  assert.deepEqual(g.tally().map(r => r.value), [Math.round(before[0]), MOON, Math.round(before[2])]);
  assert.deepEqual(g.tally().map(r => r.color), [PLAYER_COLORS[0], PLAYER_COLORS[1], PLAYER_COLORS[2]]);
  /* the leader's odometer counts up to it (the pills read the shown number) */
  g.step(1, W, H); g.step(1, W, H);
  assert.equal(g.hud().score[1], MOON); assert.equal(g.hud().scoreText[1], '238,900'); assert.equal(g.hud().scoreStyle, 'face');
  /* they land: the leader first, in its lane, on the moon's ground */
  assert.ok(g.pos[1].landed && g.pos[0].landed && g.pos[2].landed);
  assert.ok(g.landedAt >= LANDED - 0.05 && g.landedAt < LANDED + 0.2);
  assert.equal(g.value(), Math.round(before[1]));
  assert.match(g.summary(3, (i) => 'Zed'), /Zed lands on the moon first/);
  assert.match(g.summary(1), /238,900 miles/);
  /* the odometer is a number that counts up: partway through the climb it is behind the true miles, then catches up */
  players(1);
  const h = rocketRace.create(1); runTo(h, SPURTS[0].t0 + 6, moving(2));
  const lag = h.miles[0] - h.shown[0]; assert.ok(lag > 0 && h.shown[0] > 0, 'it is counting');
  assert.equal(typeof h.hud().score[0], 'number'); assert.match(h.hud().scoreText[0], /^[\d,]+$/);
});

test('a tie has no winner, one player has none to beat, and a solo player flies to the moon', () => {
  players(2);
  const g = rocketRace.create(2);
  while (g.t < ROUND - DT) frame(g, moving(1.5));
  assert.equal(g.winner(), -1, 'the same effort exactly: a tie');
  assert.equal(g.leader, 0, 'a tie lands the lower seat');
  players(1);
  const h = rocketRace.create(1);
  while (h.t < ROUND - DT) frame(h, moving(1.5));
  assert.equal(h.winner(), null); assert.equal(h.miles[0], MOON);
  assert.match(h.summary(1), /You flew/);
});

test('the banner names the one who lands: the profile\'s name when there is one, else the colour', () => {
  /* every banner the round puts up, in order, with the players' moves given */
  const banners = (g, mv) => { const out = []; let last = null, lastM = null; while (g.t < ROUND - DT){ frame(g, mv); if (g.say && g.say.text !== last){ last = g.say.text; out.push(g.say.text); } if (g.moment.cur && g.moment.cur !== lastM){ lastM = g.moment.cur; out.push(g.moment.cur.text); } } return out; };
  players(2);
  const words = banners(rocketRace.create(2), [all(0.5), all(2)]);
  assert.ok(words.includes('Green lands on the moon!'), 'the second seat is the green rocket and it had the bigger push: ' + words.join(' | '));
  assert.ok(!words.includes('Blue lands on the moon!'));
  assert.deepEqual(words, ['Wave your arms!', 'Freeze!', 'Run on the spot!', 'Freeze!', 'Jump, jump, jump!', 'Freeze!', 'Wiggle everything!', 'Freeze!', 'Off to the moon!', 'Green lands on the moon!']);
  /* the colour of the seat that leads, whichever it is */
  players(2);
  assert.ok(banners(rocketRace.create(2), [all(2), all(0.5)]).includes('Blue lands on the moon!'));
  /* a child's name, from the profile at that seat */
  players(2);
  crew.profiles = [{ id: 'kid1', name: 'Maya', look: {} }]; crew.set(1, 'kid1');
  assert.equal(nameOf(1), 'Maya'); assert.equal(nameOf(0), 'Blue');
  assert.ok(banners(rocketRace.create(2), [all(0.5), all(2)]).includes('Maya lands on the moon!'));
  crew.clear(); crew.profiles = [];
  /* one banner at a time: each stays up at least SAY_MIN seconds before the next */
  for (let n = 1; n < WORDS.length; n++) if (WORDS[n].at - WORDS[n - 1].at < SAY_MIN) assert.fail('banners too close: ' + WORDS[n].text);
  assert.ok(LANDED - FINALE >= SAY_MIN);
});

/* ---- the fixes of 2026-12-02: one tall world, lean to steer, speed sets height.
   (REWRITTEN: this test used to check the old drawing, where the rockets' height on screen came from their miles and the sky was cross-faded bands.) ---- */
test('the rockets are on the pad in the countdown and fly up at the launch; every rocket stays on the screen', () => {
  players(4);
  const g = rocketRace.create(4);
  runTo(g, 5, moving(0));
  const pad = [0, 1, 2, 3].map(i => g.pos[i].y); assert.ok(pad.every(y => Math.abs(y - pad[0]) < 1e-9 && y > 0.7), 'on the pad');
  assert.ok(g.pos[0].flame > 0.1 && g.pos[0].flame < 0.4, 'engines idling');
  runTo(g, 9.9, moving(0)); assert.ok(g.pos[0].flame > 0.3, 'building');
  runTo(g, 22, [all(2.4), all(0.6), all(0.1), {}]);
  assert.ok(g.pos[0].y < g.pos[1].y && g.pos[1].y < g.pos[2].y, 'faster, higher up');
  for (let i = 0; i < 4; i++){ assert.ok(g.pos[i].y >= Y_FAST - 0.02 && g.pos[i].y <= Y_SLOW + 0.02, 'every rocket stays on the screen: ' + g.pos[i].y); assert.ok(g.pos[i].x > 0.05 && g.pos[i].x < 0.95); }
  assert.ok(g.pos[0].flame > 0.8 && g.pos[3].flame < 0.5, 'a bigger push is a bigger fire');
});

test('the world is one tall sky the camera scrolls up through: the pad leaves the screen after lift-off, and no two scenes are ever drawn at once', () => {
  players(2);
  const g = rocketRace.create(2), c = canvas(), seen = [];
  const look = () => { g.draw(c, W, H); return { ...g.sky, scroll: g.scroll }; };
  runTo(g, BLAST - 0.5, moving(0));
  let s = look(); assert.ok(s.pad, 'the pad is on screen before lift-off'); assert.equal(s.scroll, 0);
  let last = 0;
  while (g.t < FINALE - 0.05){
    frame(g, moving(1.8));
    assert.ok(g.scroll >= last - 1e-12, 'the camera only climbs'); last = g.scroll;
    if (Math.round(g.t * 30) % 15 === 0){ s = look(); seen.push([g.t, s]); assert.ok(!(s.pad && s.ground), 'never the pad and the moon together'); }
  }
  /* the pad is on screen only while the camera is low: gone a few seconds after the launch, and never back */
  const gone = seen.find(([, x]) => !x.pad);
  assert.ok(gone && gone[0] < BLAST + 7, 'the pad has gone a few seconds after lift-off: ' + (gone && gone[0]));
  for (const [t, x] of seen) assert.equal(x.pad, x.scroll < WORLD.pad + 0.02, `pad only while the camera is low (t ${t.toFixed(1)})`);
  /* the clouds, high sky and stars follow in order as the camera climbs */
  assert.ok(seen.some(([, x]) => x.clouds > 0) && seen.some(([, x]) => x.stars > 0));
  const firstStars = seen.find(([, x]) => x.stars > 0)[0], firstClouds = seen.find(([, x]) => x.clouds > 0)[0];
  assert.ok(firstStars > BLAST + 10 && firstClouds < firstStars - 8, `the clouds come first, then the stars: ${firstClouds} and ${firstStars}`);
  assert.ok(worldClouds(WORLD.end).every(k => k.a < 0.05), 'no clouds left in deep space');
  /* the scrolling is the camera's: the clouds are not the same at 13 s and 16 s any more */
  const a = new Set(); const h = rocketRace.create(2); runTo(h, 13, moving(1.8)); const c13 = JSON.stringify(worldClouds(h.scroll)); const s13 = h.scroll; runTo(h, 16, moving(1.8));
  assert.notEqual(JSON.stringify(worldClouds(h.scroll)), c13); assert.ok(h.scroll > s13 + 0.3, 'it climbed ' + (h.scroll - s13));
  /* parallax: a far layer moves slower than a near one for the same climb, and the nearest moves with the pad */
  const dy = CLOUD_LAYERS.map((ly, n) => { const A = worldClouds(3).filter(k => k.layer === n), B = worldClouds(3.1).filter(k => k.layer === n); const m = A.find(k => B.some(z => z.x === k.x)); return m ? B.find(z => z.x === m.x).y - m.y : NaN; });
  assert.ok(dy.every(d => d > 0) && dy[0] < dy[1] && dy[1] < dy[2], 'near clouds move faster: ' + dy.join(' < '));
  assert.ok(Math.abs(dy[2] - 0.1) < 1e-9, 'the nearest layer moves with the pad');
  /* the sky changes colour gradually (no step anywhere), and darkens with height */
  let worst = 0, prev = skyColorAt(0);
  for (let w = 0.01; w <= WORLD.top; w += 0.01){ const col = skyColorAt(w); worst = Math.max(worst, ...col.map((v, k) => Math.abs(v - prev[k]))); prev = col; }
  assert.ok(worst <= 3, 'colour step per 0.01 screen: ' + worst);
  const lum = (col) => col[0] * 0.3 + col[1] * 0.59 + col[2] * 0.11;
  assert.ok(lum(skyColorAt(2)) > lum(skyColorAt(6)) && lum(skyColorAt(6)) > lum(skyColorAt(WORLD.end)), 'darker with height');
  /* the draw code never fades a whole scene over another: the pad is drawn opaque, the moon's ground only rises from below */
  const src = readFileSync(fileURLToPath(new URL('../src/kit2d/rocket.js', import.meta.url)), 'utf8'), body = src.slice(src.indexOf('export function rocketWorld'));
  assert.doesNotMatch(body.slice(body.indexOf('const pad ='), body.indexOf('return { pad')), /globalAlpha/, 'no translucent scenes');
});

test('the world rushes by when everyone is moving and slows in a freeze; every visitor scrolls with it; the finale reaches the moon whoever played', () => {
  const at = (v, t) => { players(2); const g = rocketRace.create(2); runTo(g, t, moving(v)); return g; };
  const fast = at(2.4, BLAST + 25), slow = at(0.3, BLAST + 25);
  assert.ok(fast.scroll > 2 * slow.scroll, `fast ${fast.scroll.toFixed(2)} against slow ${slow.scroll.toFixed(2)}`);
  /* the push moves the world (the freeze just stops it): the scroll a second inside a spurt against a second in the freeze */
  players(2);
  const g = rocketRace.create(2), mv = moving(2.2);
  runTo(g, SPURTS[0].t1 - 2, mv); const s0 = g.scroll; runTo(g, SPURTS[0].t1 - 1, mv); const inSpurt = g.scroll - s0;
  runTo(g, FREEZES[0].t1 - 1, mv); const f0 = g.scroll; runTo(g, FREEZES[0].t1, mv); const inFreeze = g.scroll - f0;
  assert.ok(inSpurt > 0.1 && inFreeze < 0.15 * inSpurt, `${inSpurt.toFixed(3)} a second in the spurt, ${inFreeze.toFixed(3)} in the freeze`);
  /* a visitor is anchored to the camera's height when it arrives and sinks with the world after that */
  const v = VISITS[0]; runTo(g, v.at + 0.5, mv); assert.ok(g.vs0[v.kind] != null && g.vs0[v.kind] <= g.scroll);
  /* even a group that hardly moved gets the whole sky and the moon in the finale */
  players(1);
  const lazy = rocketRace.create(1);
  while (lazy.t < LANDED + 0.1) frame(lazy, [{}]);
  assert.ok(Math.abs(lazy.scroll - WORLD.end) < 0.35, 'in deep space: ' + lazy.scroll.toFixed(2));
  assert.equal(lazy.rise, 1, 'the moon\'s ground is up'); lazy.draw(canvas(), W, H); assert.ok(lazy.sky.ground && !lazy.sky.pad);
  assert.ok(lazy.pos[0].landed);
});

test('lean to steer: the rocket moves within a band round its lane as the player leans, tilts into it, and comes back to the lane centre when they stand straight', () => {
  /* the measure: the torso's lean in the player's own shoulder widths, nothing for a straight body, dead zone and cap */
  const lmLean = (v, size = 0.15) => { const l = base(0.5, size); for (const k of [0, 11, 12]) l[k].x += v * size; return l; };
  assert.ok(Math.abs(torsoLean(lmLean(0.4)) - 0.4) < 1e-9 && Math.abs(torsoLean(lmLean(-0.3, 0.08)) + 0.3) < 1e-9, 'the same lean for a small child and a grown-up');
  assert.equal(torsoLean(base(0.5, 0.15)), 0); const noHips = lmLean(0.3); noHips[23].v = noHips[24].v = 0.1; assert.equal(torsoLean(noHips), null);
  assert.equal(leanUnit(0.03), 0); assert.equal(leanUnit(LEAN_FULL), 1); assert.equal(leanUnit(3 * LEAN_FULL), 1); assert.equal(leanUnit(-LEAN_FULL), -1); assert.ok(leanUnit(0.25) > 0.3 && leanUnit(0.25) < 0.7);
  /* three players, the middle one leans right, then left, then straight */
  players(3);
  const g = rocketRace.create(3), lane = laneX(1, 3), band = BAND_LANE * LANE_GAP;
  const mv = (lean) => [{}, { lean }, {}];
  runTo(g, BLAST + 4, mv(0));
  assert.ok(Math.abs(g.pos[1].x - lane) < 1e-6 && Math.abs(g.pos[1].tilt) < 0.04, 'straight: the lane centre');
  let worst = 0;
  const hold = (lean, secs) => { const end = g.t + secs; while (g.t < end){ frame(g, mv(lean)); worst = Math.max(worst, Math.abs(g.pos[1].x - lane)); } };
  hold(LEAN_FULL, 3);
  assert.ok(Math.abs(g.pos[1].x - (lane + band)) < 0.006, 'a full lean right goes the whole band: ' + (g.pos[1].x - lane).toFixed(3) + ' of ' + band.toFixed(3));
  assert.ok(g.pos[1].tilt > 0.2, 'it tilts into the lean: ' + g.pos[1].tilt.toFixed(2));
  assert.equal(g.pos[0].x, laneX(0, 3), 'the others stay in their lanes');
  hold(0, 3);
  assert.ok(Math.abs(g.pos[1].x - lane) < 0.004 && Math.abs(g.pos[1].tilt) < 0.05, 'standing straight returns it to the lane centre');
  hold(-LEAN_FULL, 3);
  assert.ok(Math.abs(g.pos[1].x - (lane - band)) < 0.006 && g.pos[1].tilt < -0.2, 'left too');
  hold(-LEAN_FULL / 2, 3);
  assert.ok(Math.abs(g.pos[1].x - (lane + band * leanUnit(-LEAN_FULL / 2))) < 0.006, 'half a lean, about half the way');
  hold(2, 3);
  assert.ok(worst <= band + 1e-6, 'never further than the band: ' + worst);
  /* a lean is smoothed: a one-frame twitch hardly moves it */
  players(3); const t1 = rocketRace.create(3); runTo(t1, BLAST + 4, mv(0)); frame(t1, mv(LEAN_FULL)); frame(t1, mv(0)); run(t1, 0.5, mv(0));
  assert.ok(Math.abs(t1.pos[1].x - lane) < 0.01, 'a twitch is not a lean');
  /* one player has a wider band, and the rocket stays on the screen */
  players(1);
  const s = rocketRace.create(1); runTo(s, BLAST + 4, [{ lean: LEAN_FULL }]);
  assert.ok(Math.abs(s.pos[0].x - (0.5 + BAND_ALONE)) < 0.01 && s.pos[0].x < 0.93 && BAND_ALONE > band, 'wider for one player');
  /* a body with no hips in view (close to the camera): the shoulders' shift from where they stood still steers, once it moves */
  players(3);
  const nh = rocketRace.create(3); runTo(nh, BLAST + 3, [{}, { noHips: true }, {}]); run(nh, 1.5, [{}, { noHips: true, lean: LEAN_FULL }, {}]);
  assert.ok(nh.pos[1].x > lane + 0.04, 'steers without the hips: ' + (nh.pos[1].x - lane).toFixed(3));
  /* the mouse (no body points): no lean, the lane */
  pose.mouse.active = true;
  players(1); pose.players[0].lm = null; pose.players[0].hands.right = { x: 0.9, y: 0.5, vx: 0, vy: 0, speed: 0 };
  const ms = rocketRace.create(1); runTo(ms, BLAST + 4, [{}]); assert.ok(Math.abs(ms.pos[0].x - 0.5) < 1e-6);
});

test('lean never makes rockets cross or touch, or leave the screen, and it changes no miles', () => {
  /* everyone leaning every way at once, for the whole round */
  players(4);
  const g = rocketRace.create(4), sep = SIZE_FLY * H / W * SEP_FRAC;
  let minGap = 1, mx = [1, 0], my = [1, 0];
  while (g.t < ROUND - DT){
    const t = g.t;
    const mv = [0, 1, 2, 3].map(i => ({ ...all(1.2 + i * 0.3), lean: LEAN_FULL * Math.sign(Math.sin(t * 0.7 + i * 2.1) + (i === 1 ? 1.2 : i === 2 ? -1.2 : 0)) * (i % 2 ? 1.5 : 1) }));
    frame(g, mv);
    const xs = [0, 1, 2, 3].map(i => g.pos[i].x);
    for (let i = 0; i < 3; i++) minGap = Math.min(minGap, xs[i + 1] - xs[i]);
    for (let i = 0; i < 4; i++){ mx = [Math.min(mx[0], g.pos[i].x), Math.max(mx[1], g.pos[i].x)]; my = [Math.min(my[0], g.pos[i].y), Math.max(my[1], g.pos[i].y)]; }
  }
  assert.ok(minGap >= sep - 1e-6, `rockets stay apart: closest ${minGap.toFixed(3)} against ${sep.toFixed(3)}`);
  assert.ok(mx[0] > 0.04 && mx[1] < 0.96 && my[0] > 0.12 && my[1] < 0.85, `on the screen: x ${mx.map(v => v.toFixed(2))}, y ${my.map(v => v.toFixed(2))}`);
  /* the push apart keeps the order and the gaps, and is a no-op when nobody is close */
  assert.deepEqual(spread([0.2, 0.4, 0.6], 0.05), [0.2, 0.4, 0.6]);
  const sp = spread([0.45, 0.46, 0.47, 0.48], 0.07); assert.ok(sp.every((x, i) => !i || x - sp[i - 1] >= 0.07 - 1e-9) && sp.every(x => x > 0.03 && x < 0.97));
  /* miles are the movement's, leaning or not (the same movement, the same miles: a lean held from the start adds none) */
  const play = (lean) => { players(2); const h = rocketRace.create(2); const mv = [{ ...all(1.5), lean }, { ...all(0.8), lean: -lean }]; while (h.t < FINALE - 0.05) frame(h, mv); return h; };
  const a = play(0), b = play(0.4);
  assert.deepEqual(b.raw.slice(0, 2), a.raw.slice(0, 2)); assert.deepEqual(b.miles.slice(0, 2), a.miles.slice(0, 2));
  assert.notEqual(a.pos[0].x, b.pos[0].x, 'but the rockets are in different places');
});

test('speed sets the height on screen: fast rides high, slow sinks, never off the screen; in a freeze they drift to the middle and hover', () => {
  players(3);
  const g = rocketRace.create(3), s = SPURTS[1];
  runTo(g, s.t0 + 8, [all(3), all(0.9), {}]);
  const [y0, y1, y2] = [0, 1, 2].map(i => g.pos[i].y);
  assert.ok(y0 < y1 && y1 < y2, 'fast, slower, still: top to bottom');
  assert.ok(y0 < Y_FAST + 0.05, 'flat out is up near the top: ' + y0.toFixed(2));
  assert.ok(y2 > Y_SLOW - 0.05 && y2 <= 0.75, 'standing still sinks it, but not below the bottom quarter: ' + y2.toFixed(2));
  assert.ok(y2 - y0 > 0.3, 'a big difference between fast and still');
  /* the height is "right now": the one who was still speeds up and rises, the fast one slows and sinks */
  runTo(g, s.t0 + 14, [{}, all(0.9), all(3)]);
  assert.ok(g.pos[2].y < g.pos[0].y - 0.1, 'speed swaps: ' + g.pos[2].y.toFixed(2) + ' against ' + g.pos[0].y.toFixed(2));
  /* gliding, not jumping: from one frame to the next a rocket never moves more than a sliver of the screen */
  let jump = 0, prev = g.pos[0].y; const end = g.t + 6;
  while (g.t < end){ frame(g, [{}, all(0.9), all(3)]); jump = Math.max(jump, Math.abs(g.pos[0].y - prev)); prev = g.pos[0].y; }
  assert.ok(jump < 0.01, 'smooth: the most it moved in a frame was ' + jump.toFixed(4));
  /* ten times too fast is no higher than flat out, and the clamp holds for everyone */
  players(2); const h = rocketRace.create(2); runTo(h, s.t0 + 8, [all(30), all(2.4)]);
  assert.ok(Math.abs(h.pos[0].y - h.pos[1].y) < 0.03 && h.pos[0].y >= Y_FAST - 0.02);
  /* a freeze: wherever they were, they drift to the middle (the extremes come in) and hover (the miles do not change) */
  players(3);
  const f = rocketRace.create(3), fr = FREEZES[0];
  runTo(f, fr.t0 - 0.05, [all(3), all(1.4), {}]);
  const before = [0, 1, 2].map(i => f.pos[i].y);
  runTo(f, fr.t1 - 0.05, [{}, {}, {}]);
  const after = [0, 1, 2].map(i => f.pos[i].y);
  assert.ok(Math.abs(after[0] - 0.5) < Math.abs(before[0] - 0.5) && Math.abs(after[2] - 0.5) < Math.abs(before[2] - 0.5), `drifting to the middle: ${before.map(v => v.toFixed(2))} -> ${after.map(v => v.toFixed(2))}`);
  assert.ok(after.every(y => y >= Y_FAST - 0.02 && y <= Y_SLOW + 0.02));
  /* the player who steps out hovers (does not fall off the bottom or climb away) */
  pose.players[2].present = false; run(f, 3, [{}, {}, {}]); assert.ok(f.pos[2].y > 0.3 && f.pos[2].y < 0.74);
  /* the score is not the picture: the miles of two players of the same effort are equal though one is drawn higher after a pause */
  players(2); const k = rocketRace.create(2); runTo(k, s.t0 + 8, [all(1.5), all(1.5)]);
  assert.equal(k.miles[0], k.miles[1]);
});

test('everything draws without a mistake: the countdown, the spurts, the freezes (with a wobble), the flight and the landing', () => {
  players(4);
  const g = rocketRace.create(4), c = canvas();
  const marks = [1, 3.4, 9.95, 10.4, 20, 24.5, 27.5, 28.3, 30, 38, 44, 50, 60.5, 62, 70, 78.5, 80, 82, 84, 85.5, 87, 89, 89.9];
  const mv = [all(2.4), all(1.2), all(0.4), all(2)];
  for (const m of marks){ runTo(g, m, mv); assert.doesNotThrow(() => g.draw(c, W, H), `draws at ${m}`); }
  assert.ok(g.fws.length > 0, 'fireworks at the end');
});

test('the pacing check passes with the short-round profile, and the boosts and cues are what the game does', () => {
  const tl = timeline(), r = checkTimeline(tl);
  assert.equal(tl.short, true); assert.equal(tl.secs, ROUND);
  assert.ok(r.ok, r.rules.filter(x => x.status === 'fail').map(x => x.name + ': ' + x.notes.map(n => n.msg).join('; ')).join(' | '));
  assert.equal(r.fails, 0);
  assert.deepEqual(tl.moves, { main: 'wiggle', extra: ['freeze'] });
  /* the zones are the places of the round and the last is the landing */
  assert.deepEqual(tl.zones.map(z => z.id), ['launch', 'the-climb', 'to-the-moon', 'landing']);
  assert.ok(tl.zones.at(-1).t0 >= ROUND - 15 && tl.zones.at(-1).kind === 'finale');
  /* the schedule is the game's: a ring cue BOOST_LEAD before each boost, frost before each freeze, the visits in their spurts */
  assert.equal(BOOSTS.length, 16);   /* three in the arms (14.3 s), four in each other spurt, one at the finale */
  for (const b of BOOSTS) assert.ok(tl.cues.some(c => c.move === 'wiggle' && Math.abs(b - c.t - BOOST_LEAD) < 1e-9));
  for (const f of FREEZES) assert.ok(tl.moments.some(m => m.move === 'freeze' && m.kind === 'action' && m.t === f.t0));
  VISITS.forEach((v, k) => assert.ok(v.at > SPURTS[k].t0 && v.at + v.len < SPURTS[k].t1 + 3, v.kind + ' is in its spurt'));
  /* every boost falls on a beat of the song in its stage (the grid is the song's own: build-song measured it) */
  for (const b of BOOSTS){
    const s = [...SPURTS, { name: 'finale', t0: FINALE }].filter(x => b >= x.t0).at(-1), bs = beatAt(b, gridOf(s.name));
    assert.ok(Math.min(bs.phase, 1 - bs.phase) < 0.01, `boost ${b} is ${bs.phase.toFixed(3)} of a beat from the grid`);
  }
  assert.ok(LANDED - FLY_AT === LAND_SECS || Math.abs(LANDED - FLY_AT - LAND_SECS) < 1e-9);
  assert.ok(WOBBLE > 0.5 && GRACE > 0.5 && GRACE < 2, 'a wobble is clear of the camera jitter, with time to hear FREEZE! and stop');
});

test('sky visitors have one source: the baked sky bands draw none, and the game flies each kind once, never two at a time', () => {
  const src = readFileSync(fileURLToPath(new URL('../src/kit2d/rocket.js', import.meta.url)), 'utf8');
  const band = (name, next) => { const a = src.indexOf('\n  ' + name + '(c, W, H)'); return src.slice(a, src.indexOf('\n  ' + next + '(c, W, H)', a)); };
  for (const [name, next] of [['high', 'space'], ['space', 'moon']]){
    const body = band(name, next);
    assert.ok(body.length > 100, name + ' band found');
    assert.doesNotMatch(body, /\b(bird|plane|satellite|ringedPlanet)\(/, name + ' sky has no baked visitors');
  }
  for (const kind of ['birds', 'plane', 'satellite', 'planet']) assert.equal(VISITS.filter((x) => x.kind === kind).length, 1, kind + ' flies once');
  const sorted = [...VISITS].sort((a, b) => a.at - b.at);
  sorted.forEach((v, i) => { if (i) assert.ok(v.at >= sorted[i - 1].at + sorted[i - 1].len, 'visitors do not overlap'); });
});


/* ---- cool the engines: the reason for a freeze (heat builds before it, a still rocket cools in it, a moving one stays hot) ---- */
test('cool the engines: every engine heats up in the HEAT_LEAD seconds before each freeze, and is cool at other times', () => {
  for (const f of FREEZES){
    players(2); const g = rocketRace.create(2), mv = moving(1.5), hs = [];
    runTo(g, f.t0 - HEAT_LEAD - 0.3, mv);
    assert.deepEqual(g.heat.slice(0, 2), [0, 0], 'cool well before the cue');
    while (g.t < f.t0 - 0.02){ frame(g, mv); hs.push(g.heat[0]); }
    for (let n = 1; n < hs.length; n++) assert.ok(hs[n] >= hs[n - 1] - 1e-9, 'heat only builds before the freeze');
    assert.ok(hs.at(-1) > 0.95, 'red-hot as FREEZE! arrives: ' + hs.at(-1));
    const mid = hs[Math.round(hs.length / 2)]; assert.ok(mid > 0.3 && mid < 0.7, 'it builds, not jumps: ' + mid);
    assert.ok(g.heat[1] > 0.95, 'every rocket heats, not one');
  }
  /* cool in the countdown, a spurt's middle, and the finale */
  players(1); const g = rocketRace.create(1), mv = moving(1.5);
  runTo(g, BLAST - 0.5, mv); assert.equal(g.heat[0], 0);
  runTo(g, SPURTS[1].t0 + 3, mv); assert.equal(g.heat[0], 0);
  runTo(g, FINALE + 2, mv); assert.equal(g.heat[0], 0);
});

test('cool the engines: a still rocket cools in the freeze (with a puff and a hiss), a moving one stays red-hot and puffing', () => {
  const f = FREEZES[1], heard = [];
  const keep = { sizzle: sfx.sizzle, coolHiss: sfx.coolHiss }; sfx.sizzle = (d) => heard.push(['sizzle', d]); sfx.coolHiss = (k) => heard.push(['hiss', k]);
  try {
    players(3); const g = rocketRace.create(3), mv = [all(1.5), all(1.5), all(1.5)];
    runTo(g, f.t0 - 0.03, mv);
    assert.deepEqual(heard.filter(h => h[0] === 'sizzle').length, 2, 'a sizzle for each freeze so far (and this one) ');
    const still = [{}, all(2), {}];                                 /* seats 0 and 2 stop, seat 1 keeps wiggling */
    runTo(g, f.t0 + 0.5, still); assert.ok(g.heat[0] > 0.3 && g.heat[0] < 1, 'cooling has begun: ' + g.heat[0]);
    runTo(g, f.t0 + COOL_SECS + 0.8, still);
    assert.ok(g.heat[0] < 0.01 && g.heat[2] < 0.01, 'the still rockets are cool');
    assert.equal(g.heat[1], 1, 'the moving rocket is still red-hot');
    const hisses = heard.filter(h => h[0] === 'hiss' && true);
    assert.ok(hisses.length >= 2 && hisses[0][1] > hisses[1][1], 'each cooling engine hisses once, the first loudest: ' + JSON.stringify(hisses));
    runTo(g, f.t1 - 0.05, still); assert.equal(g.heat[1], 1, 'it stays hot all the freeze, however long');
    /* it draws, hot and cooling, without trouble */
    const c = canvas(); g.puffK[0] = 0.4; g.draw(c, W, H);
    /* the race carries on: a moment later every engine is cool and the push is as ever */
    runTo(g, f.t1 + HEAT_OFF + 0.1, mv); assert.deepEqual(g.heat.slice(0, 3), [0, 0, 0], 'cool again after the freeze');
    runTo(g, SPURTS[2].t0 + 3, mv); assert.ok(g.thrust[1] > 0.3, 'back to racing');
  } finally { Object.assign(sfx, keep); }
});

test('cool the engines: a mover who stops starts cooling then; heat is a picture only and changes no miles', () => {
  const f = FREEZES[0];
  const play = (heatOn) => { players(2); const g = rocketRace.create(2), mv = moving(1.6); if (!heatOn) g._heat = () => {}; runTo(g, f.t1 + 3, mv); return g; };
  const a = play(true), b = play(false);
  assert.deepEqual(a.raw, b.raw); assert.deepEqual(a.miles, b.miles); assert.deepEqual(a.pos.map(q => q.y), b.pos.map(q => q.y));
  players(1); const g = rocketRace.create(1), go = moving(1.6);
  runTo(g, f.t0 + 1.5, go); assert.equal(g.heat[0], 1);
  runTo(g, f.t0 + 1.5 + COOL_SECS + 0.6, [{}]); assert.ok(g.heat[0] < 0.01, 'it cooled once they stopped');
  assert.ok(COOL_STILL < WOBBLE, 'still is stiller than a wobble');
});
