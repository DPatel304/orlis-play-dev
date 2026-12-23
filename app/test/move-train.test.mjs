/* Move Train: a Labs copy-the-moves game and a team game. The schedule is fixed (the same every time, one source for the game and its timeline), the chain starts at one carriage and grows to six and then the oldest
   uncouples, the children take turns to drive, the driver picks the new move by DOING it (else Cubo's default), a move new to the game is offered alone the first time, a move done inside a carriage's window is a
   star in the child's colour (double on the golden one), a miss costs nothing, the team has one total (winner null, quiet rows), a child stepping out never stops the game, the round meets the pacing rules,
   the mouse can play it, and every part draws with the save stack balanced. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { SCHED, FULL_STEAM, SURPRISES, phaseAt, timeline, actions, defaultChain, ROUND, PICK, ROLL, MAX_CARS, beatOf, BEAT_STEPS, INTRO, NEW_GAP, DEFAULTS, FS_AT, FS_BEAT, FS_PASSES, CELEBRATE_AT, SLOT_SLACK, RING_AT, TRACK_DELAY, COW_AT, FASTER_AT, BRIDGE_AT } from '../src/games/move-train/game.js';
import { checkTimeline } from '../src/games/pacing.js';
import { layout } from '../src/games/move-train/art.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
const counting = () => { const st = { depth: 0, min: 0 }; const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'save' ? () => { st.depth++; return undefined; } : k === 'restore' ? () => { st.depth--; st.min = Math.min(st.min, st.depth); return undefined; } : f, set: () => true, apply: () => p }); return { c: p, st }; };
/* n children standing at even places, hands hanging at their sides, no landmarks that move */
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.25, sh = 0.16;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3;
    const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 }));
    lm[0] = { x, y: 0.3, v: 1 }; lm[11] = { x: x - sh / 4, y: 0.4, v: 1 }; lm[12] = { x: x + sh / 4, y: 0.4, v: 1 }; lm[23] = { x: x - sh / 5, y: 0.7, v: 1 }; lm[24] = { x: x + sh / 5, y: 0.7, v: 1 };
    lm[15] = { x: x - 0.05, y: 0.62, v: 1 }; lm[16] = { x: x + 0.05, y: 0.62, v: 1 };
    p.lm = i < n ? lm : null;
    p.hands.left = { x: x - 0.04, y: 0.8, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.04, y: 0.8, vx: 0, vy: 0, speed: 0 };
  });
}
const step = (g, secs) => { for (let t = 0; t < secs - 1e-9; t += DT) g.step(DT, W, H); };
const to = (g, t) => { while (g.t < t - 1e-9) g.step(DT, W, H); };
/* run to the middle of round r's pick (or copy phase) */
const toPick = (g, r, at = 0.3) => to(g, SCHED[r].t0 + at);
const toSlot = (g, k, frac = RING_AT) => { const s = g.slots[k]; to(g, s.s + frac * s.b); return s; };

test('it is a Labs game, not on Home, a 90 s team round with no song of its own, a name with no "!"', () => {
  assert.ok(GAMES.some(g => g.id === 'move-train')); assert.ok(!LABS.some(g => g.id === 'move-train'));   /* (on Home since 2026-12-16) */
  assert.equal(game.secs, 90); assert.equal(ROUND, 90); assert.deepEqual(game.moods, ['move', 'team']); assert.equal(game.unit, 'stars'); assert.equal(game.noHands, true);
  assert.deepEqual(game.moves, ['clap', 'jump', 'reach']); assert.ok(!/!/.test(game.name));
  assert.equal(game.songFor, undefined);
});

test('the schedule is fixed: the same every time, fixed phase lengths, the beat steps, Full steam at the end', () => {
  const g = game.create(1); void g;
  assert.deepEqual(game.timeline(), timeline()); assert.deepEqual(timeline(), timeline());
  SCHED.forEach((R, k) => {
    if (k) assert.ok(Math.abs(R.t0 - SCHED[k - 1].t1) < 1e-9, 'rounds follow each other without a gap');
    if (R.fs) return;
    assert.ok(Math.abs(R.pickEnd - R.t0 - PICK) < 1e-9 && PICK === 2.0, 'the pick is a fixed 2.0 s');
    assert.ok(Math.abs(R.copy0 - R.pickEnd - ROLL) < 1e-9);
    assert.equal(R.n, Math.min(MAX_CARS, R.r + 1), 'the chain grows by one a round to six');
    assert.ok(Math.abs(R.copyEnd - R.copy0 - R.n * R.b) < 1e-9, 'one carriage a beat');
    assert.equal(R.b, beatOf(R.copy0), 'the beat belongs to the time the copy starts');
    assert.ok(R.t1 - R.copyEnd >= 1.09 && R.t1 - R.copyEnd < 3, 'a short hook-on pause');
  });
  assert.deepEqual(BEAT_STEPS.map(([a, b]) => [a, b]), [[75, 0.6], [50, 0.7], [25, 0.8], [0, 0.9]]);
  assert.ok(SCHED.filter(R => !R.fs).every(R => R.b === beatOf(R.copy0)));
  assert.equal(SCHED[0].t0, 0); assert.equal(SCHED[SCHED.length - 1].t1, ROUND);
  assert.equal(FULL_STEAM.fs, true); assert.equal(FULL_STEAM.t0, FS_AT); assert.equal(FULL_STEAM.passes, FS_PASSES); assert.equal(FULL_STEAM.b, FS_BEAT); assert.equal(FULL_STEAM.n, MAX_CARS);
  assert.ok(Math.abs(CELEBRATE_AT - (FULL_STEAM.copy0 + FS_PASSES * MAX_CARS * FS_BEAT)) < 1e-9 && CELEBRATE_AT < ROUND - 1);
  assert.ok(SCHED.length >= 10, 'about ten rounds in 90 s');
  /* the phase at any time is a pure function of the clock */
  for (const t of [0, 1.9, 2.0, 2.9, 3.0, 5.4, 11.8, 44, 79.99, 80, 80.5, 88, 89.9]) assert.deepEqual(phaseAt(t), phaseAt(t));
  assert.equal(phaseAt(1).ph, 1); assert.equal(phaseAt(2.5).ph, 2); assert.equal(phaseAt(3.5).ph, 3); assert.equal(phaseAt(80.2).ph, 2); assert.equal(phaseAt(85).ph, 3); assert.equal(phaseAt(89).ph, 4);
});

test('the timeline meets the pacing rules (0070, short round 0079) and is made from the same schedule', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')).slice(0, 600));
  const tl = timeline(), acts = tl.moments.filter(m => m.kind === 'action');
  assert.equal(tl.moves.main, 'clap'); assert.deepEqual(tl.moves.extra, ['jump', 'reach']); assert.equal(tl.secs, 90); assert.equal(tl.short, true);
  assert.ok(acts.every(a => tl.cues.some(c => c.move === a.move && Math.abs(a.t - c.t - 2) < 2e-3)), 'every action is cued 2 s ahead');
  assert.ok(acts.filter(a => a.t < 15).every(a => a.move === 'clap'), 'only the main move in the first 15 s');
  const first = (m) => acts.find(a => a.move === m).t;
  assert.ok(first('jump') > 17 && first('reach') - first('jump') >= 30, 'new moves 30 s apart, jump after 0:17');
  const sur = tl.moments.filter(m => m.kind === 'surprise');
  for (const k of ['new-driver', 'tunnel', 'golden-carriage', 'cow', 'faster', 'bridge', 'full-steam', 'celebrate']) assert.ok(sur.some(s => s.move === k), k + ' is a surprise');
  assert.equal(sur.find(s => s.move === 'cow').t, COW_AT); assert.equal(sur.find(s => s.move === 'faster').t, FASTER_AT); assert.equal(sur.find(s => s.move === 'bridge').t, BRIDGE_AT);
  assert.equal(SURPRISES.length, sur.length);
  assert.ok(actions().length >= 20);
});

test('a move new to the game is offered alone the first time, never early, never two within 31 s; then it joins the choices', () => {
  const alone = SCHED.filter(R => R.alone);
  assert.deepEqual(alone.map(R => R.offered[0]), ['clap', 'jump', 'reach']);
  const jump = alone[1], reach = alone[2];
  assert.ok(jump.t0 >= INTRO[0].from && jump.t0 < INTRO[0].from + 10 && jump.r > 0);
  assert.ok(reach.t0 >= INTRO[1].from && reach.t0 - jump.t0 >= NEW_GAP);
  assert.ok(SCHED.filter(R => !R.fs && R.t0 < 15).every(R => R.offered.length === 1 && R.offered[0] === 'clap'), 'only clap in the first 15 s');
  for (const R of SCHED.filter(R => !R.fs && R.t0 > jump.t0 && !R.alone)) assert.ok(R.offered.includes('jump') && R.offered.includes('clap'));
  for (const R of SCHED.filter(R => !R.fs && R.t0 > reach.t0)) assert.deepEqual(R.offered, ['clap', 'jump', 'reach']);
  for (const R of SCHED.filter(R => !R.fs && R.t0 < reach.t0)) assert.ok(!R.offered.includes('reach'));
  assert.ok(SCHED.filter(R => !R.fs).every(R => R.offered.includes(R.def)), "Cubo's default is one of the moves on offer");
  assert.ok(DEFAULTS.length >= 12 && new Set(DEFAULTS).size === 3);
});

test('with nobody picking, Cubo picks the default each round: the chain starts at one carriage, grows to six, then the oldest uncouples', () => {
  players(0); const g = game.create(1);
  const lens = [];
  for (const R of SCHED.filter(R => !R.fs)){ to(g, R.copy0 + 0.1); lens.push(g.chain.length); assert.equal(g.picks[g.picks.length - 1].move, R.def); assert.equal(g.picks[g.picks.length - 1].byDriver, false); }
  assert.deepEqual(lens, SCHED.filter(R => !R.fs).map(R => Math.min(MAX_CARS, R.r + 1)));
  assert.ok(Math.max(...lens) === MAX_CARS && lens.every(n => n <= MAX_CARS));
  assert.deepEqual(g.chain.map(c => c.move), defaultChain(), 'the train after the last pick is the default chain, oldest first');
  const nine = SCHED.filter(R => !R.fs).length;
  assert.equal(g.nextId, nine); assert.equal(g.picks.length, nine);
  /* the first carriage to uncouple is the oldest, as the 7th joins */
  const g2 = game.create(1); to(g2, SCHED[5].copy0 + 0.1); const first = g2.chain[0].id; assert.equal(g2.chain.length, 6); assert.equal(g2.sidings.length, 0);
  to(g2, SCHED[6].pickEnd + 0.1); assert.equal(g2.chain.length, 6); assert.equal(g2.sidings.length, 1); assert.equal(g2.sidings[0].car.id, first); assert.ok(!g2.chain.some(c => c.id === first));
});

test('the children take turns to drive in seat order; a child alone is always the driver; a child who stepped out is skipped', () => {
  players(3); const g = game.create(3); const drivers = [];
  for (let r = 0; r < 7; r++){ toPick(g, r); drivers.push(g.driver); }
  assert.deepEqual(drivers, [0, 1, 2, 0, 1, 2, 0]);
  players(1); const s = game.create(1); for (let r = 0; r < 5; r++){ toPick(s, r); assert.equal(s.driver, 0); }
  /* a child who steps out is skipped (not a round without a driver) and the others carry on */
  players(3); const h = game.create(3); toPick(h, 0); assert.equal(h.driver, 0);
  pose.players[1].present = false; toPick(h, 1); assert.equal(h.driver, 2, 'seat 1 is out: the next child drives');
  pose.players[1].present = true; toPick(h, 2); assert.equal(h.driver, 2);
  /* a child who joined after GO never drives, but copies */
  pose.players.forEach((p, i) => { p.present = i < 2; }); const j = game.create(4); toPick(j, 0); pose.players[3].present = true; pose.players[2].present = true; for (let r = 1; r < 8; r++){ toPick(j, r); assert.ok(j.driver === 0 || j.driver === 1); }
});

test('the driver picks by DOING a move on offer: the first one counts, others are ignored, the rest of the train does not pick; no move: Cubo\'s default', () => {
  players(2); const g = game.create(2);
  const R = SCHED.find(R => R.offered.length === 2); assert.deepEqual(R.offered, ['clap', 'jump']);
  to(g, R.t0 + 0.5); const drv = g.driver, other = 1 - drv;
  g._did(other, 'jump'); assert.equal(g.picked, null, 'a child who is not driving cannot pick');
  g._did(drv, 'reach'); assert.equal(g.picked, null, 'a move that is not on offer is not a pick');
  const alt = R.def === 'clap' ? 'jump' : 'clap';
  g._did(drv, alt); assert.equal(g.picked, alt); g._did(drv, R.def); assert.equal(g.picked, alt, 'the first one counts');
  to(g, R.copy0 + 0.1); assert.equal(g.chain[g.chain.length - 1].move, alt); assert.equal(g.picks[g.picks.length - 1].byDriver, true);
  /* no pick: Cubo's glowing default */
  const h = game.create(2); to(h, R.copy0 + 0.1); assert.equal(h.chain[h.chain.length - 1].move, R.def); assert.equal(h.picks[h.picks.length - 1].byDriver, false);
  /* a move made before the pick or after it (in the roll) does not pick */
  const k = game.create(2); to(k, R.t0 - 0.2); k._did(k.driver, alt); to(k, R.t0 + 0.2); assert.equal(k.picked, null);
  to(k, R.pickEnd + 0.2); k._did(k.driver, alt); assert.equal(k.chain[k.chain.length - 1].move, R.def);
  /* the new move offered alone: doing it or not, it is the carriage */
  const al = SCHED.find(R => R.alone && R.r > 0); const m = game.create(1); to(m, al.copy0 + 0.1); assert.equal(m.chain[m.chain.length - 1].move, 'jump');
});

test('a move made while its carriage is lit drops a star in the child\'s colour on it; early and late by a little still count; the wrong move, or outside the window, does not', () => {
  players(2); const g = game.create(2); const R = SCHED[2];
  to(g, R.copy0 + 0.05); assert.equal(g.ph, 3); assert.equal(g.slots.length, 3);
  const s0 = toSlot(g, 0); const move = s0.move, wrong = ['clap', 'jump', 'reach'].find(m => m !== move);
  g._did(0, wrong, g.t); assert.equal(g.score[0], 0, 'the wrong move is no star');
  g._did(0, move, g.t); assert.equal(g.score[0], 1); assert.equal(s0.car.stars.length, 1); assert.equal(s0.car.stars[0].col, PLAYER_COLORS[0]);
  g._did(0, move, g.t); assert.equal(g.score[0], 1, 'one star a child a carriage');
  g._did(1, move, g.t); assert.equal(g.score[1], 1); assert.equal(s0.car.stars[1].col, PLAYER_COLORS[1]);
  /* the window: lit from s to s + b, with SLOT_SLACK either side */
  const s1 = g.slots[1]; assert.ok(s1.move === g.chain[1].move);
  assert.equal(g._credit(0, s1.move, s1.s - SLOT_SLACK - 0.05), false, 'too early');
  const s2 = g.slots[2]; assert.equal(g._credit(1, s2.move, s2.s + s2.b + SLOT_SLACK + 0.05), false, 'too late');
  assert.equal(g._credit(1, s1.move, s1.s - SLOT_SLACK + 0.02), true, 'a little early');
  assert.equal(g._credit(0, s1.move, s1.s + s1.b + SLOT_SLACK - 0.02), true, 'a little late');
  assert.equal(g.total, g.score[0] + g.score[1]);
});

test('a move the tracker reports late still counts (the move is judged TRACK_DELAY earlier), through the real detectors: a clap by two hands closing', () => {
  players(1); const g = game.create(1); const p = pose.players[0];
  to(g, SCHED[0].copy0 + 0.05); const s = g.slots[0]; assert.equal(s.move, 'clap');
  /* hands far apart, then snapped together at the ring's closing time */
  const hands = (dx, y = 0.62) => { p.hands.left = { x: 0.5 - dx, y, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.5 + dx, y, vx: 0, vy: 0, speed: 0 }; };
  hands(0.12); step(g, 0.1); const before = g.score[0]; hands(0.01); step(g, 0.1);
  assert.equal(g.score[0] - before, 1, 'the clap counted for the lit carriage');
  assert.equal(TRACK_DELAY, 0.1);
});

test('arms held up count for a lit reach carriage (and need not be raised again for the next one)', () => {
  players(1); const g = game.create(1); to(g, SCHED[8].copy0 + 0.05);
  const reach = g.chain.findIndex(c => c.move === 'reach'); assert.ok(reach >= 0 && g.slots[reach]);
  /* both wrists well above the nose, held */
  const p = pose.players[0]; p.lm[15] = { x: 0.45, y: 0.1, v: 1 }; p.lm[16] = { x: 0.55, y: 0.1, v: 1 };
  to(g, g.slots[reach].s + 0.3); assert.equal(g.held[0], true, 'the arms-up watch says held'); assert.ok(g.score[0] >= 1, 'a star for the lit reach carriage');
  assert.ok(g.slots[reach].got.has(0));
});

test('a miss costs nothing: that carriage wobbles once with a boing, no star, the train, the chain and the score are untouched, nobody is out', () => {
  players(2); const g = game.create(2); const R = SCHED[3]; to(g, R.copy0 + 0.05);
  const boings = []; const sfxMod = null; void sfxMod;
  const chain0 = g.chain.map(c => c.id).join(), s0 = g.slots[0], m0 = g.misses;
  g._did(0, s0.move, s0.s + 0.2);            /* seat 0 does it, seat 1 does not */
  to(g, s0.s + s0.b + 0.6);
  assert.equal(s0.closed, true); assert.equal(g.score[0], 1); assert.equal(g.score[1], 0); assert.ok(s0.car.wobT > 0, 'the carriage wobbles'); assert.equal(g.misses - m0, 1);
  assert.equal(g.chain.map(c => c.id).join(), chain0, 'the chain is the same');
  to(g, R.copyEnd + 0.1); assert.ok(g.score.every(s => s >= 0)); assert.ok(g.ph >= 3 && !g.over);
  /* nobody there at all: nothing to miss */
  players(0); const e = game.create(1); to(e, R.copyEnd + 1); assert.equal(e.misses, 0); assert.equal(e.total, 0);
  /* everybody does it: no wobble */
  players(2); const f = game.create(2); to(f, SCHED[1].copy0 + 0.05); const sl = f.slots[0], fm = f.misses; f._did(0, sl.move, f.t + 0.2); f._did(1, sl.move, f.t + 0.2); to(f, sl.s + sl.b + 0.6); assert.equal(f.misses - fm, 0);
});

test('the golden carriage: stars on it count double, for the team and for the child', () => {
  players(2); const g = game.create(2); const R = SCHED.find(R => R.golden); assert.ok(R.t0 >= 34 && R.t0 < 45);
  to(g, R.copy0 + 0.05); const k = g.chain.findIndex(c => c.golden); assert.ok(k >= 0 && g.chain[k].golden);
  assert.equal(g.chain.filter(c => c.golden).length, 1, 'one golden carriage');
  /* an ordinary carriage is one */
  const o = g.slots.find(x => !x.car.golden); to(g, o.s + RING_AT * o.b); const b2 = g.total; g._did(1, o.move, g.t); assert.equal(g.total - b2, 1);
  const s = g.slots.find(s => s.car.golden); to(g, s.s + RING_AT * s.b);
  const before = g.total; g._did(0, s.move, g.t); assert.equal(g.total - before, 2); assert.equal(g.score[0], 2); assert.equal(s.car.stars.length, 2);
  assert.equal(g.teamTotal(), g.total);
});

test('the surprises and Full steam: the tunnel hides the cards, the whole train goes twice at 0.6 s, the celebration comes last', () => {
  players(2); const g = game.create(2); const T = SCHED.find(R => R.tunnel); assert.ok(T.t0 >= 24 && !T.alone);
  to(g, T.pickEnd + 0.1); assert.equal(g.moment.spec && g.moment.spec.text, 'Tunnel!'); to(g, T.copy0 + 0.2); assert.ok(g.chain.every(c => c.hidden), 'the cards are "?" in the tunnel');
  to(g, T.copyEnd + 0.2); assert.ok(g.chain.every(c => !c.hidden), 'face up again');
  const n = SCHED.filter(R => R.tunnel).length; assert.equal(n, 1, 'one tunnel');
  to(g, FS_AT + 0.1); assert.equal(g.moment.spec && g.moment.spec.text, 'Full steam!');
  to(g, FULL_STEAM.copy0 + 0.1); assert.equal(g.slots.length, MAX_CARS * 2); assert.ok(g.slots.every((s, i) => Math.abs(s.s - (FULL_STEAM.copy0 + i * 0.6)) < 1e-9 && s.b === 0.6), 'twice, a carriage every 0.6 s');
  assert.deepEqual(g.slots.slice(0, 6).map(s => s.k), [0, 1, 2, 3, 4, 5]); assert.deepEqual(g.slots.slice(6).map(s => s.k), [0, 1, 2, 3, 4, 5]);
  assert.ok(g.chain.every(c => !c.hidden));
  to(g, CELEBRATE_AT + 0.3); assert.equal(g.celebrated, true);
  to(g, ROUND + 0.1); assert.equal(g.over, true);
});

test('a team game: quiet rows for each child, one team total (golden doubled), no winner, a short summary, the shell hooks', () => {
  players(3); const g = game.create(3);
  assert.deepEqual(g.howTo(), { move: 'clap', text: 'Copy the train!' }); assert.equal(g.pausable(), false); assert.equal(typeof g.startStep, 'function'); assert.equal(typeof g.holdStep, 'function'); assert.equal(typeof g.finish, 'function'); assert.equal(typeof g.resultsView, 'function');
  step(g, 1); assert.equal(g.card(), 'clap', 'the first move card');
  to(g, SCHED[1].copy0 + 0.05); const s = g.slots[0]; g._did(0, s.move, g.t + 0.2); g._did(1, s.move, g.t + 0.2);
  assert.equal(g.winner(), null); assert.equal(g.teamTotal(), 2); assert.equal(g.value(), 2);
  const rows = g.tally(); assert.equal(rows.length, 3); assert.ok(rows.every(r => r.quiet === true)); assert.deepEqual(rows.map(r => r.value), [1, 1, 0]); assert.deepEqual(rows.map(r => r.color), [0, 1, 2].map(i => PLAYER_COLORS[i]));
  assert.ok(/stars/.test(g.summary(3)) && /^Together/.test(g.summary(3))); assert.ok(/^You /.test(g.summary(1)));
  assert.equal(game.create(1).summary(1), null);
  const h = g.hud(); assert.deepEqual(h.score.slice(0, 3), [1, 1, 0]); assert.equal(h.showLives, false); assert.ok(h.words && typeof h.words.text === 'string');
  assert.equal(h.goal, undefined, 'no goal bar: no numbers in play');
});

test('a child stepping out (or everyone) never stops the game: the clock, the rounds and the results go on', () => {
  players(3); const g = game.create(3); to(g, 20);
  pose.players[1].present = false; pose.players[1].lm = null; to(g, 35);
  pose.players[0].present = false; pose.players[2].present = false; to(g, 50);
  assert.ok(g.t >= 49.9 && !g.over && g.ph >= 1 && g.chain.length >= 5);
  pose.players[1].present = true; to(g, 75); to(g, 90.2); assert.equal(g.over, true);
  const rows = g.tally(); assert.ok(rows.length >= 1 && rows.every(r => r.quiet));
  g.finish(W, H); g.holdStep(0.5, W, H); g.resultsView(true); g.draw(canvas(), W, H); g.resultsView(false);
});

test('under "Finished!" the Cubos still follow the children and show their moves, the train still rolls, and nothing scores (the owner, 2026-12-23: "the game froze")', () => {
  for (const end of [20, ROUND]){         /* (20: a Short round ends in the middle of the play) */
    players(1); const g = game.create(1), p = pose.players[0]; to(g, end); g.finish(W, H);
    const hold = (secs) => { for (let t = 0; t < secs; t += DT) g.holdStep(DT, W, H); };
    const x = g.kidX[0], d = g.dist, total = g.total;
    p.centre.x = x > 0.5 ? 0.2 : 0.8; hold(1);
    assert.ok(Math.abs(g.kidX[0] - x) > 0.2, 'the Cubo follows the child'); assert.ok(g.dist > d, 'the train rolls');
    p.lm[15] = { x: 0.45, y: 0.1, v: 1 }; p.lm[16] = { x: 0.55, y: 0.1, v: 1 }; hold(0.5);
    assert.ok(g.kidPose[0].move === 'reach' && g.kidPose[0].until > g.t, 'arms up show'); assert.equal(g.total, total, 'nothing scores');
  }
});

test('the mouse can play it: pointing at a card picks it, a click is the move for the lit carriage', () => {
  players(1); pose.mouse.active = true; pose.players[0].lm = null; pose.mouse.clicks = 0;
  const g = game.create(1); const R = SCHED.find(R => R.offered.length === 2); to(g, R.t0 + 0.2); g.step(DT, W, H);
  const q = g._offerPos(1, W, H), want = R.offered[1];
  pose.players[0].hands.right = { x: q.x / W, y: q.y / H, vx: 0, vy: 0, speed: 0 }; g.step(DT, W, H); assert.equal(g.picked, want, 'hovering a card picks it');
  to(g, R.copy0 + 0.05); const s = g.slots[0]; to(g, s.s + RING_AT * s.b); pose.players[0].hands.right = { x: 0.5, y: 0.9, vx: 0, vy: 0, speed: 0 };
  const b = g.score[0]; pose.mouse.clicks = 1; g.step(DT, W, H); assert.equal(g.score[0] - b, 1, 'a click counts for the lit carriage');
  pose.mouse.active = false;
});

test('it draws, with the save stack balanced and the transform left as found, in every phase, for none to four children, tunnel, bridge, cow, Full steam, reduced motion', () => {
  const times = [0.5, 1.5, 2.5, 4, 8, 13, 20.5, 23, 29.5, 32, 38, 45, 49, 52, 60.5, 71, 73, 78, 80.2, 84, 87.5, 89.5];
  for (const n of [0, 1, 2, 4]) for (const reduced of [false, true]){
    players(n); const g = game.create(Math.max(1, n)); g.reduced = reduced; const { c, st } = counting();
    for (const t of times){ to(g, t); g.draw(c, W, H); assert.equal(st.depth, 0, `n=${n} reduced=${reduced} t=${t}: save and restore balance`); assert.ok(st.min >= 0); }
    g.finish(W, H); g.holdStep(0.4, W, H); g.draw(c, W, H); assert.equal(st.depth, 0);
  }
  /* before the round: the world moves behind How to play and Ready, Set, GO */
  players(2); const g = game.create(2); const { c, st } = counting(); for (let i = 0; i < 10; i++) g.startStep(DT); g.draw(c, W, H); assert.equal(st.depth, 0);
});

test('only palette names and the players\' own colours: no raw colour in the game\'s two files except the player colours it is given', async () => {
  const fs = await import('node:fs'), here = new URL('../src/games/move-train/', import.meta.url);
  for (const f of ['game.js', 'art.js']){
    const src = fs.readFileSync(new URL(f, here), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(src.replace(/'#' *\+|replace\('#'/g, '')), f + ' names no raw colour');
    assert.ok(!/\bthree\b|WebGL|THREE\./.test(src), f + ' is the 2D kit only');
  }
});

test('the train is big and low, close to the children, and the longest train still fits the picture (16:9 and 4:3)', async () => {
  const { layout, trainScale, CAR, ENG, RAIL, TRAIN_MAX } = await import('../src/games/move-train/art.js');
  for (const [w, h] of [[1920, 1080], [1280, 720], [1440, 1080]]){
    const u = h / 1080;
    for (let n = 1; n <= MAX_CARS; n++){
      const L = layout(w, h, n);
      assert.ok(L.slotX(n - 1) >= -1e-6, `${w}x${h} n=${n}: the last carriage is on the picture`);
      assert.ok(L.engineX + ENG.w * L.tu <= w + 1e-6, `${w}x${h} n=${n}: the engine is on the picture`);
      assert.ok(L.top >= h * 0.12, `${w}x${h} n=${n}: the cards and their stars stay below the top bar`);
      assert.ok(L.floor - L.kidH >= L.wy - 1e-6, `${w}x${h} n=${n}: the children stand below the train, in front of it`);
      if (n > 1) assert.ok(trainScale(w, h, n) <= trainScale(w, h, n - 1), 'a longer train is never drawn bigger');
    }
    assert.ok(RAIL >= 0.62, 'the rail is low on the picture');
  }
  /* on a TV picture, the longest train's cards are far bigger than the first build's 128-unit cards, a short train's bigger still */
  const L6 = layout(W, H, MAX_CARS), L1 = layout(W, H, 1);
  assert.ok(CAR.K * L6.tu >= 1.5 * 128 * L6.u, 'the longest train\'s cards are at least 1.5 times the old size');
  assert.equal(L1.s, TRAIN_MAX); assert.ok(CAR.K * L1.tu >= 2 * 128 * L1.u, 'a short train\'s cards are twice the old size');
});

test('every move has its own strong object colour on its card and its carriage, and a picked carriage takes its move\'s colour', async () => {
  const { MOVE_COL, colOf, moveCard } = await import('../src/games/move-train/art.js');
  const { PALETTE } = await import('../src/games/assets/palette.js');
  assert.deepEqual(Object.keys(MOVE_COL).sort(), [...game.moves].sort());
  const cols = game.moves.map(m => MOVE_COL[m]);
  assert.equal(new Set(cols).size, cols.length, 'no two moves share a colour');
  for (const c of cols){ assert.ok(c.startsWith('thing.') && PALETTE.thing[c.split('.')[1]], c + ' is an object colour (never a player colour)'); }
  players(1); const g = game.create(1); to(g, SCHED[3].copy0 + 0.05);
  for (const car of g.chain) assert.equal(car.col, colOf(car.move));
  const { c, st } = counting(); for (const m of game.moves){ moveCard(c, m, 176, 0, 0, 0.3); moveCard(c, m, 176, 0, 0, 0.3, { live: true }); moveCard(c, m, 176, 0, 0, 0, { hidden: true }); }
  assert.equal(st.depth, 0);
});

test('the moves on offer float in a bubble just over the driver\'s head, big, and never off the picture', () => {
  players(2); const g = game.create(2); const R = SCHED.find(R => R.offered.length === 3) || SCHED.find(R => R.offered.length === 2); to(g, R.t0 + 0.2);
  const L = layout(W, H, g.trainN);
  for (let k = 0; k < g.offered.length; k++){
    const q = g._offerPos(k, W, H);
    assert.ok(q.K >= 190 * L.u, 'big cards'); assert.ok(q.x - q.K / 2 >= 0 && q.x + q.K / 2 <= W);
    assert.ok(q.y + q.K * 0.62 <= L.floor - L.kidH, 'above the driver\'s head');
  }
});

test('two children standing in the same place are drawn side by side, never one behind the other (the playtest, 2026-12-16)', async () => {
  const { KID_GAP } = await import('../src/games/move-train/game.js'), { spreadOut } = await import('../src/math.js');
  const xs = spreadOut([0.3, 0.7, 0.71, 0.705], KID_GAP, 0.12, 0.88);
  const sorted = [...xs].sort((a, b) => a - b);
  for (let k = 1; k < sorted.length; k++) assert.ok(sorted[k] - sorted[k - 1] >= KID_GAP - 1e-6, xs.join());
  assert.ok(Math.min(...xs) >= 0.12 - 1e-6 && Math.max(...xs) <= 0.88 + 1e-6);
  assert.equal(xs[0], 0.3, 'a child with room stays where they are');
  assert.deepEqual(spreadOut([0.5], KID_GAP, 0.12, 0.88), [0.5]);
});
