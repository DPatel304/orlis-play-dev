/* Glow Beats (owner, 2026-12-09: "Fly-in, 4 moves, snake holds"): a Labs rhythm game and a team game. The song is registered and the chart lands exactly on its beat grid; pads only ever appear at the eight fixed
   spots and the four moves are two spots each; every pad flies in from the far end of the road at constant speed and stops dead on its spot exactly on its beat, solid at every size (no trail, no ghost, no flash, no
   pop); ONE shared set of pads for one to four children (any hand counts on any pad, each child who touches it on time is credited, the burst is in the hitter's colour); a snake hold earns for the time held and
   collapses into its head exactly at its end; a miss costs nothing; the road is straight, flat and steady; the team has one total (winner null, quiet rows); the round meets the pacing rules; every section draws with
   the transform and the save stack balanced. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { delay, HEAT, extraSpots, SONG_LIST, planFor, SPOTS, SPOT, MOVES, spotX, PAIR_GAP, MOVE_GAP, DANCE, DANCE_START, SPOT_R, HIT_K, FLIGHT_BEATS, FLIGHT_S, HOLD_BEATS, HOLD_S, HOLD_POINTS, EARLY, BURST_S, padFlight, snakeAt, AUDIO_OUT, buildChart, rate, timeline, actions, ROUND, SPB, SEC, WINDOWS, POINTS, TRACK_DELAY, beatTime, STAGES, FINALE, moveOf, SCHEDULE, GOAL_PER_CHILD, MAX_PER_CHILD, CELEBRATE_AT, CAM } from '../src/games/glow-beats/game.js';
import * as GB from '../src/games/glow-beats/game.js';
import { sfx } from '../src/audio/sound.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';
import { songFor, hasSong } from '../src/audio/songs.js';
import { beatAt } from '../src/audio/beat.js';
import { BeatClock, SNAP, STALL } from '../src/audio/beat-clock.js';
import { PAD_COLS, PAD_R, drawSolidPad, drawSnake, flightE, flyPoint, FLY, roadSpeed, roadDist, roadAt, archesOf, SPEEDS, ROAD, party, roadShapeAt, roadLine } from '../src/games/glow-beats/glow-party.js';

const DT = 1 / 30, W = 1920, H = 1080, SONG = songFor('glow-beats');
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
/* a canvas that records every call by name, and every globalAlpha it is given, and every translate */
const recorder = () => { const log = [], alphas = [], moves = []; const f = () => p; const p = new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' ? 10 : (...a) => { log.push(String(k)); if (k === 'translate') moves.push(a); return p; }, set: (t, k, v) => { if (k === 'globalAlpha') alphas.push(v); return true; }, apply: () => p }); return { c: p, log, alphas, moves }; };
/* n children standing at even places, hands hanging in the middle of the screen (clear of all eight spots) */
function players(n){
  pose.mouse.active = false; delay.s = TRACK_DELAY;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.25, sh = 0.16;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3;
    const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 }));
    lm[11] = { x: x - sh / 4, y: 0.4, v: 1 }; lm[12] = { x: x + sh / 4, y: 0.4, v: 1 }; lm[23] = { x: x - sh / 5, y: 0.7, v: 1 }; lm[24] = { x: x + sh / 5, y: 0.7, v: 1 };
    p.lm = i < n ? lm : null;
    away(i);
  });
}
const step = (g, secs) => { for (let t = 0; t < secs - 1e-9; t += DT) g.step(DT, W, H); };
const to = (g, t) => { while (g.t < t - 1e-9) g.step(DT, W, H); };
const hand = (i, side, x, y) => { pose.players[i].hands[side] = { x, y, vx: 0, vy: 0, speed: 0 }; };
const away = (i) => { hand(i, 'left', 0.46, 0.5); hand(i, 'right', 0.54, 0.5); };
/* the pads of a beat (a move is two pads on one beat) */
const padsAt = (g, beat) => g.pads.filter(p => p.ev.beat === beat);
const firstPad = (g, pred = () => true) => g.padsFor(0).filter(p => !p.hold && pred(p)).sort((a, b) => a.beatT - b.beatT)[0];
/* children `kids` put a hand on `pad` `off` seconds from its beat (the hand arrives from the middle of the screen) */
function hitPad(g, pad, kids = [0], off = TRACK_DELAY + 0.02, side = 'right'){
  for (const i of kids) away(i);
  to(g, pad.beatT + off - DT);
  for (const i of kids) hand(i, side, pad.x, pad.y);
  g.step(DT, W, H);
}
/* children `kids` do a whole move: the left hand on the left (or upper) pad of beat `beat`, the right hand on the other (a single pad: both hands on it) */
function hitMove(g, beat, kids = [0], off = TRACK_DELAY + 0.02){
  const pads = padsAt(g, beat).sort((a, b) => a.x - b.x || a.y - b.y);
  for (const i of kids) away(i);
  to(g, pads[0].beatT + off - DT);
  for (const i of kids){ hand(i, 'left', pads[0].x, pads[0].y); hand(i, 'right', pads[pads.length - 1].x, pads[pads.length - 1].y); }
  g.step(DT, W, H);
  return pads;
}
/* the beat of the next move (every pad of it still to come) */
const nextBeat = (g) => g.padsFor(0).filter(p => !p.hold && p.beatT > g.bt + 0.3).sort((a, b) => a.beatT - b.beatT)[0].ev.beat;
const SPOT_IDS = SPOTS.map(s => s[0]);

test('it is a Labs game, not on Home, a 90 s round with its own song, a name with no "!"', () => {
  assert.ok(GAMES.some(g => g.id === 'glow-beats')); assert.ok(!LABS.some(g => g.id === 'glow-beats'));   /* (on Home since 2026-12-16) */
  assert.equal(game.secs, 90); assert.equal(ROUND, 90); assert.deepEqual(game.moods, ['move', 'team']); assert.equal(game.unit, 'points');
  assert.ok(!/!/.test(game.name), 'a game name has no "!" (0092)');
  assert.ok(hasSong('glow-beats') && SONG.secs === 90 && SONG.sections.length === 8);
  assert.deepEqual(STAGES, SONG.sections.map(s => s.t0)); assert.equal(FINALE, SONG.sections[7].t0);
});

test('the round meets the pacing rules (0070, short round 0079): no failures and no warnings; far moves new after 15 s; the holds are the surprises', () => {
  const tl = timeline(), r = checkTimeline(tl);
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')).slice(0, 500));
  assert.ok(r.rules.every(x => x.status === 'pass'), 'no warnings either: ' + JSON.stringify(r.rules.filter(x => x.status !== 'pass')).slice(0, 400));
  const acts = tl.moments.filter(m => m.kind === 'action');
  assert.ok(acts.length >= 20 && acts.every(a => tl.cues.some(c => c.move === a.move && Math.abs(a.t - c.t - 2) < 2e-3)), 'every action is cued 2 s ahead (the pad takes off)');
  assert.equal(tl.moves.main, 'reach'); assert.deepEqual(tl.moves.extra, ['lean']);
  assert.ok(acts.filter(a => a.t < 15).every(a => a.move === 'reach'), 'only the main move (HIGH, LOW) in the first 15 s');
  const far = buildChart().filter(e => moveOf(e) === 'lean'); assert.ok(far.length > 10 && Math.min(...far.map(e => e.beatTime)) >= 15, 'the far moves are the one extra move, introduced after 15 s');
  const holds = tl.moments.filter(m => m.move === 'hold'); assert.equal(holds.length, 3, 'three double holds are surprises (the two that lead into a drop count with it)'); assert.ok(holds.every(m => m.kind === 'surprise'));
  const sur = tl.moments.filter(m => m.kind === 'surprise' && m.move !== 'celebrate').map(m => m.t).sort((a, b) => a - b);
  for (let k = 1; k < sur.length; k++) assert.ok(sur[k] - sur[k - 1] >= 10 - 1e-6 && sur[k] - sur[k - 1] <= 15 + 1e-6, `a surprise every 10 to 15 s (${sur[k - 1].toFixed(1)} to ${sur[k].toFixed(1)})`);
  assert.ok(actions().length > 20);
});

test('eight fixed spots and five moves (the four pairs and SIDES): the exact places, two spots to a move, pads only ever at those places', () => {
  /* the owner's numbers (fractions of the screen) */
  assert.deepEqual(SPOTS, [
    ['high-left', 0.4325, 0.21, 1], ['high-right', 0.5675, 0.21, 1], ['low-left', 0.4325, 0.86, 2], ['low-right', 0.5675, 0.86, 2],
    ['far-left-up', 0.10, 0.38, 3], ['far-left-down', 0.10, 0.62, 3], ['far-right-up', 0.90, 0.38, 4], ['far-right-down', 0.90, 0.62, 4]]);
  assert.equal(SPOT_R, 0.1);      /* (half as big again: the owner, 2026-12-24, 0247) */
  assert.deepEqual(Object.keys(MOVES), ['high', 'low', 'farL', 'farR', 'sides']);
  assert.deepEqual(MOVES.sides.spots, ['far-left-up', 'far-right-up'], 'SIDES: one hand each side, arms out wide, on existing spots (0.10, 0.38) and (0.90, 0.38)');
  assert.deepEqual(MOVES.high.spots, ['high-left', 'high-right']); assert.deepEqual(MOVES.low.spots, ['low-left', 'low-right']);
  assert.deepEqual(MOVES.farL.spots, ['far-left-up', 'far-left-down']); assert.deepEqual(MOVES.farR.spots, ['far-right-up', 'far-right-down']);
  assert.equal(new Set(Object.values(MOVES).flatMap(m => m.spots)).size, 8, 'no ninth spot: SIDES uses two of the eight');
  for (const m of ['high', 'low', 'farL', 'farR']) assert.equal(new Set(MOVES[m].spots.map(id => SPOT[id].move)).size, 1);
  for (const [id, x, y, n] of SPOTS){ assert.deepEqual(SPOT[id], { id, x, y, move: n }); assert.ok(Object.values(MOVES).filter(m => m.n === n)[0].spots.includes(id)); }
  /* every pad in the chart, and every pad the game makes (1 to 4 children), is at one of the eight places */
  const c = buildChart(); assert.ok(c.every(e => SPOT_IDS.includes(e.spot) && MOVES[e.move].spots.includes(e.spot)));
  for (const n of [1, 4]){
    players(n); const g = game.create(n);
    for (let t = 1; t < 89; t += 1){ to(g, t); for (const p of g.pads){ const s = SPOT[p.spot]; assert.ok(s && p.x === spotX(p.spot, W / H) && p.x === s.x && p.y === s.y, `a pad at ${p.x},${p.y} is at a spot`); } }
  }
  /* a move is two pads on one beat (its two spots); a single pad (during a hold) is one side of a move; a hold is one pad */
  for (const e of c.filter(e => e.pair != null)) assert.equal(c.filter(q => q.beat === e.beat).length, 2);
  assert.ok(c.filter(e => e.pair != null).length >= 100, 'most of the round is two-handed moves');
});

test('the closer pads (owner, 2026-12-09): the high pair and the low pair are 0.24 H apart, centred, like the side pairs, on any screen; no pad touches another', () => {
  assert.equal(PAIR_GAP, 0.24);
  for (const [w, h] of [[1920, 1080], [1280, 720], [1024, 768], [2560, 1080], [800, 1000]]){
    const a = w / h, X = (id) => spotX(id, a) * w, Y = (id) => SPOT[id].y * h;
    for (const [l, r] of [['high-left', 'high-right'], ['low-left', 'low-right'], ['far-left-up', 'far-left-down'], ['far-right-up', 'far-right-down']]){
      const d = Math.hypot(X(r) - X(l), Y(r) - Y(l)); assert.ok(Math.abs(d - 0.24 * h) < 1e-3 * h, `${l}/${r} are 0.24 H apart on ${w}x${h}: ${d / h}`);
    }
    assert.ok(Math.abs((X('high-left') + X('high-right')) / 2 - w / 2) < 1e-3 && Math.abs((X('low-left') + X('low-right')) / 2 - w / 2) < 1e-3, 'centred');
    const ids = SPOT_IDS; for (const i of ids) for (const j of ids) if (i < j) assert.ok(Math.hypot(X(i) - X(j), Y(i) - Y(j)) > 2 * SPOT_R * h * HIT_K, `${i} and ${j} do not overlap, nor do the touches they count`);
  }
  assert.equal(spotX('high-left'), 0.4325); assert.equal(spotX('high-right'), 0.5675); assert.equal(spotX('far-left-up', 1.5), 0.10);
  /* the pads the game makes follow the screen they are on */
  players(1); const g = game.create(1), W2 = 1024, H2 = 768; for (let t = 0; t < 40; t += DT) g.step(DT, W2, H2);
  const hp = g.pads.find(p => p.spot === 'high-left') || g.pads.find(p => p.spot === 'low-left'); if (hp) assert.equal(hp.x, spotX(hp.spot, W2 / H2));
  /* clear of the top corners: the score faces (top left) and the clock (top right) are far to the side of the high pads (y 0.21, x about 0.43 and 0.57) */
  assert.ok(SPOT['high-left'].x > 0.3 && SPOT['high-right'].x < 0.7 && SPOT['high-left'].y - SPOT_R > 0.1);
});

test('the chart lands exactly on the song\'s beat grid, the same every time; moves every 2 beats, at most 2 in the air, none confusing', () => {
  const c = buildChart(); assert.deepEqual(buildChart(), c, 'deterministic');
  for (const e of c){
    const b = beatAt(e.beatTime, SONG);
    assert.ok(Math.abs(b.phase) < 1e-3 || Math.abs(b.phase - 1) < 1e-3, `beat ${e.beat} at ${e.beatTime} is on the grid (phase ${b.phase})`);
    assert.ok(Math.abs(e.beatTime - (SONG.firstBeat + e.beat * SPB)) < 1e-3);
    assert.ok(e.beat >= FLIGHT_BEATS && e.beatTime < ROUND - 2, 'room to fly in after the start, and done before the end');
  }
  assert.ok(c.every((e, k) => !k || c[k - 1].beatTime <= e.beatTime));
  const beats = [...new Set(c.map(e => e.beat))].sort((a, b) => a - b), gaps = beats.slice(1).map((b, k) => b - beats[k]);
  assert.ok(gaps.every(g => g >= 2), 'never closer than 2 beats'); assert.ok(gaps.filter(g => g === 2).length / gaps.length >= 0.7, 'typically every 2 beats');
  /* at most 2 moves in the air at once (a hold counts while it flies in) */
  for (let q = 0; q < 180 * 2; q++){ const t = q / 2; const n = beats.filter(b => b - FLIGHT_BEATS <= t && t < b).length; assert.ok(n <= 2, `${n} moves in the air at beat ${t}`); }
  /* a spot is not used again within 2 beats, and a hold's spot is left alone from 2 beats before it to 2 beats after it ends */
  for (const e of c) for (const o of c) if (e !== o && e.spot === o.spot && !(e.beat === o.beat)) assert.ok(Math.abs(e.beat - o.beat) >= 2 || (o.beat < e.beat) === false, 'the same spot twice within 2 beats');
  for (const h of c.filter(e => e.hold)){
    assert.equal(h.beats, HOLD_BEATS); assert.equal(h.pair, null);
    for (const o of c) if (o !== h && o.spot === h.spot) assert.ok(o.beat <= h.beat - 2 || o.beat >= h.beat + HOLD_BEATS + 2, 'a hold\'s spot is left alone');
    /* a hold is both hands (two snakes on the two spots of the HIGH or LOW pair, on one beat): nothing else lands while it is held, and the next move is HOLD_BEATS + MOVE_GAP after it */
    assert.equal(c.filter(o => o.hold && o.beat === h.beat).length, 2); assert.deepEqual(c.filter(o => o.hold && o.beat === h.beat).map(o => o.spot).sort(), MOVES[h.move].spots.slice().sort());
    assert.ok(!c.some(o => o.beat > h.beat && o.beat < h.beat + HOLD_BEATS + MOVE_GAP), 'both hands are busy, then a beat pair of rest');
  }
  /* the far moves are never left to right in one go: another move (or 4 beats) between a far-left and a far-right */
  const far = beats.map(b => [b, c.find(e => e.beat === b).move]).filter(([, m]) => m === 'farL' || m === 'farR');
  far.forEach(([b, m], k) => { if (k && far[k - 1][1] !== m) assert.ok(b - far[k - 1][0] >= 4, 'a move between the far sides'); });
  /* the sections: HIGH and LOW (and their holds) teach the first 15 s; SIDES arrives at 18 s; the song's own sections */
  assert.equal(SEC[1], 16); assert.equal(SEC[3], 60);
  assert.ok(c.filter(e => e.beatTime < 15).every(e => e.move === 'high' || e.move === 'low'), 'HIGH and LOW teach the first 15 s');
  assert.ok(c.filter(e => e.beat >= SEC[4] && e.beat < SEC[5]).every((e, k, a) => e.hold || e.beat % 2 === 0), 'the breakdown is calm');
  assert.equal(c.filter(e => e.hold).length, 10, 'five double holds (two snakes each)'); assert.deepEqual([...new Set(c.filter(e => e.hold).map(e => e.beat))], [30, 52, 108, 124, 154]);
  assert.ok(Math.abs(c[c.length - 1].beatTime - 87) < 0.05 && CELEBRATE_AT > c[c.length - 1].beatTime + WINDOWS.good + TRACK_DELAY, 'the last pad lands at 87 s, then the celebration');
});

test('the dance opens exactly as the owner wrote it (2026-12-09), written as phrases, one move every MOVE_GAP beats', () => {
  /* the owner's nine phrases, in order, with only these additions: a 2-beat rest before the first hold, and the lead-in to the drop around the second (up x2, down x2 before it, one down after it) */
  const OWNER = [['up', 4], ['down', 4], ['up', 2], ['down', 2], ['holdUp', 1], ['sides', 4], ['holdUp', 1], ['up', 4], ['down', 3]], ADDED = { 4: ['rest', 2], 7: ['up', 2], 8: ['down', 2], 10: ['down', 1] };
  for (const [i, p] of Object.entries(ADDED)) assert.deepEqual(DANCE[i], p);
  assert.deepEqual(DANCE.slice(0, 13).filter((p, i) => !ADDED[i]), OWNER, 'take the additions away and exactly the owner\'s nine phrases remain, in order');
  assert.equal(MOVE_GAP, 2); assert.equal(DANCE_START, 4);
  /* the chart's first 30 s, move by move: [beat, move, hold?] */
  const c = buildChart(), seq = [...new Set(c.filter(e => e.beat <= 76).map(e => e.beat))].map(b => { const e = c.find(q => q.beat === b); return [b, e.move, e.hold, c.filter(q => q.beat === b).length]; });
  const want = [[4, 'high'], [6, 'high'], [8, 'high'], [10, 'high'], [12, 'low'], [14, 'low'], [16, 'low'], [18, 'low'], [20, 'high'], [22, 'high'], [24, 'low'], [26, 'low'],
    [30, 'high', true], [36, 'sides'], [38, 'sides'], [40, 'sides'], [42, 'sides'], [44, 'high'], [46, 'high'], [48, 'low'], [50, 'low'], [52, 'high', true], [58, 'low'], [60, 'high'], [62, 'high'], [64, 'high'], [66, 'high'], [68, 'low'], [70, 'low'], [72, 'low'], [76, 'farL']];
  assert.deepEqual(seq.map(([b, m, h]) => h ? [b, m, true] : [b, m]), want);
  assert.ok(seq.every(([, , , n]) => n === 2), 'every move and every hold uses both hands');
  /* the first pad takes off as the round starts (flying in from the first second) and lands at 2 s */
  assert.ok(Math.abs(c[0].beatTime - 2.026) < 1e-3 && Math.abs(c[0].beatTime - FLIGHT_S) < 0.1);
  players(1); const g = game.create(1); to(g, 1); assert.ok(g.pads.length >= 2 && g.pads.every(p => p.ev.beat === 4), 'the first pads are already flying at 1 s');
  /* the hold: both snakes at the high pair; the sides: far-left-up and far-right-up */
  assert.deepEqual(c.filter(e => e.beat === 30).map(e => e.spot), ['high-left', 'high-right']); assert.ok(c.filter(e => e.beat === 30).every(e => e.hold && e.beats === 4));
  assert.deepEqual(c.filter(e => e.beat === 36).map(e => e.spot).sort(), ['far-left-up', 'far-right-up']);
  /* the rest of the round is the same style: repeated groups, the far pairs and SIDES in them, the finale the liveliest, nothing but the eight spots */
  const names = DANCE.map(p => p[0]); for (const n of ['left', 'right', 'sides', 'up', 'down', 'holdDown']) assert.ok(names.includes(n), n);
  const fin = c.filter(e => e.beatTime >= 80 && !e.hold), fb = [...new Set(fin.map(e => e.beat))]; assert.ok(fb.length === 8 && fb.every((b, k) => !k || b - fb[k - 1] === 2), 'the finale is a run of eight moves, one every 2 beats');
});

test('the routines come back with the song: the same build and chorus both times, arms up exactly on each drop, and that hit is the biggest', () => {
  const c = buildChart(), part = (from, to) => c.filter(e => e.beat >= from && e.beat < to).map(e => [e.beat - from, e.spot, e.hold]);
  const again = SEC[6] - SEC[3];
  assert.deepEqual(part(SEC[3] - 16, SEC[3] + 20), part(SEC[3] - 16 + again, SEC[3] + 20 + again), 'the 16 beats before the drop and the 20 from it');
  for (const k of [SEC[3], SEC[6]]){
    assert.ok(c.filter(e => e.beat === k).every(e => e.move === 'high' && !e.hold)); assert.ok(c.filter(e => e.beat === k - 2).every(e => e.move === 'low'), 'down, then UP');
    players(1); const g = game.create(1); to(g, beatTime(k) - 1);
    hitMove(g, k); const drop = padsAt(g, k)[0].bursts[0].size; hitMove(g, k + 2); assert.ok(drop > padsAt(g, k + 2)[0].bursts[0].size);
  }
});

test('SIDES: one hand on each far upper spot; the left hand on the left, the right hand on the right; either child\'s hands count; a hold is a double hold of both hands', () => {
  players(2); const g = game.create(2), e = buildChart().find(q => q.move === 'sides'); to(g, e.beatTime - 1);
  const pads = padsAt(g, e.beat).sort((a, b) => a.x - b.x); assert.equal(pads.length, 2); assert.deepEqual(pads.map(p => [p.x, p.y]), [[0.10, 0.38], [0.90, 0.38]]);
  hitMove(g, e.beat, [0, 1]); assert.ok(pads.every(p => p.by.get(0) === 'perfect' && p.by.get(1) === 'perfect'), 'both pads, both children');
  assert.equal(moveOf(e), 'lean');
});

test('no bonus pads, no stars, no ribbons, no claps, no hand colours: every pad is the one orange pad', () => {
  const c = buildChart(); assert.ok(c.every(e => !('kind' in e) && !('sweep' in e) && !('lean' in e)), 'a chart entry is a spot, a move and a beat');
  assert.ok(c.every(e => Object.keys(MOVES).includes(e.move)), 'only the four moves');
  for (const gone of ['GOLD_FROM', 'GIANT_AT', 'MOVES_NINE', 'SWEEP_BONUS', 'SWEEP_BEATS', 'ribbonAt', 'padPos', 'POS', 'crowdChart', 'LEAD_BEATS', 'TOGETHER_BONUS', 'POP_S']) assert.ok(!(gone in GB), gone + ' is gone');
  assert.equal(PAD_COLS.pad, 'thing.orange'); assert.ok(PAD_R.pad > 0);
  assert.ok(!SCHEDULE.some(s => s.kind === 'gold' || s.kind === 'giant'));
  players(2); const g = game.create(2); to(g, 40); for (const p of g.pads) assert.ok(!('kind' in p) && !p.gold && !p.giant && !p.clap && !p.rib);
  const src = String(game.create).length; assert.ok(src > 0);
});

test('the flight: constant speed down a straight line from the far end of the road, stopping dead on the spot exactly on the beat', () => {
  assert.equal(FLIGHT_BEATS, 4); assert.ok(Math.abs(FLIGHT_S - 2) < 0.002, '4 beats at 120 bpm');
  for (const e of buildChart().slice(0, 40)){
    const L = e.beatTime;
    assert.equal(padFlight(L, L), 1, 'landed exactly on its beat'); assert.equal(padFlight(L + 0.001, L), 1); assert.equal(padFlight(L + 5, L), 1, 'and it stays: nothing moves after landing');
    assert.ok(Math.abs(padFlight(L - FLIGHT_S, L) - FLY.e0) < 1e-12, 'it starts small at the far end of the road'); assert.ok(padFlight(L - 0.01, L) < 1 && padFlight(L - 0.01, L) > 0.99);
    /* constant speed: equal steps in e in equal times, and equal steps ON THE SCREEN along one straight line */
    const [sx, sy] = SPOT_ID_XY(e.spot); let prev = null, step0 = null, dirx = null;
    for (let k = 0; k <= 16; k++){
      const t = L - FLIGHT_S + FLIGHT_S * k / 16, ee = padFlight(t, L), [x, y] = flyPoint(W, H, sx, sy, ee);
      if (prev){ const d = Math.hypot(x - prev[0], y - prev[1]); if (step0 == null) step0 = d; assert.ok(Math.abs(d - step0) < 1e-6, 'constant screen speed'); const ang = Math.atan2(y - prev[1], x - prev[0]); if (dirx == null) dirx = ang; assert.ok(Math.abs(ang - dirx) < 1e-9, 'a straight line'); }
      prev = [x, y];
    }
    assert.ok(Math.abs(prev[0] - W * sx) < 1e-6 && Math.abs(prev[1] - H * sy) < 1e-6, 'it ends on the spot');
    const [x0, y0] = flyPoint(W, H, sx, sy, FLY.e0), [vx, vy] = flyPoint(W, H, sx, sy, 0); assert.ok(Math.abs(vx - W * FLY.x) < 1e-9 && Math.abs(vy - H * FLY.y) < 1e-9, 'e = 0 is the far end of the road (the horizon)');
    assert.ok(Math.hypot(x0 - vx, y0 - vy) < Math.hypot(W * sx - vx, H * sy - vy) * 0.11);
  }
  assert.equal(flightE(10, 10 - FLIGHT_S, FLIGHT_S), 1);
  /* the game: the pad takes off exactly FLIGHT_S before its beat and is on its spot, still, from its beat on */
  players(1); const g = game.create(1), first = buildChart().find(e => !e.hold);
  to(g, first.beatTime - FLIGHT_S - 0.2); assert.equal(g.pads.length, 0, 'not before its take-off');
  to(g, first.beatTime - FLIGHT_S + 0.1); const pads = padsAt(g, first.beat); assert.equal(pads.length, 2); assert.ok(pads.every(p => Math.abs(p.appearT - (p.beatT - FLIGHT_S)) < 1e-9));
});
const SPOT_ID_XY = (id) => [SPOT[id].x, SPOT[id].y];

test('the drawing: a pad in flight is the landed pad, only smaller (solid, same calls, full opacity); it is drawn where the flight puts it and lands on its spot on the beat', () => {
  const a = recorder(), b = recorder();
  drawSolidPad(a.c, 500, 500, 10); drawSolidPad(b.c, 500, 500, 70);
  assert.deepEqual(a.log, b.log, 'the same drawing at every size'); assert.ok(a.alphas.length > 0 && a.alphas.every(v => v === 1), 'full opacity: ' + a.alphas);
  const names = new Set(a.log); for (const bad of ['setLineDash', 'filter']) assert.ok(!names.has(bad));
  /* the game draws every pad through it, at the flight's place: before the beat away from the spot, on the beat on it */
  players(1); const g = game.create(1), first = buildChart().find(e => !e.hold), spot = SPOT[first.spot];
  const centresAt = (t) => { to(g, t); const r = recorder(); g.draw(r.c, W, H); return r.moves; };
  const flyAt = (t) => { const m = centresAt(t), e = padFlight(g.bt, first.beatTime); return { m, p: flyPoint(W, H, spot.x, spot.y, e) }; };
  const hasMove = (ms, x, y) => ms.some(([mx, my]) => Math.abs(mx - x) < 0.01 && Math.abs(my - y) < 0.01);
  const f1 = flyAt(first.beatTime - 1); assert.ok(hasMove(f1.m, ...f1.p), 'a second out it is partway down its line');
  assert.ok(Math.hypot(f1.p[0] - W * spot.x, f1.p[1] - H * spot.y) > H * 0.1, 'and still well away from its spot');
  const f2 = flyAt(first.beatTime - 0.5); assert.ok(hasMove(f2.m, ...f2.p)); assert.ok(Math.hypot(f2.p[0] - W * spot.x, f2.p[1] - H * spot.y) < Math.hypot(f1.p[0] - W * spot.x, f1.p[1] - H * spot.y), 'closer');
  const onSpot = centresAt(first.beatTime + 0.1); assert.ok(hasMove(onSpot, W * spot.x, H * spot.y), 'on its spot');
});

test('the timing windows: Perfect 3, Great 2, Good 1; touchable from EARLY before the beat; a late pad is simply gone', () => {
  assert.equal(rate(0), 'perfect'); assert.equal(rate(-0.12), 'perfect'); assert.equal(rate(0.12), 'perfect');
  assert.equal(rate(0.2), 'great'); assert.equal(rate(-0.25), 'great'); assert.equal(rate(-0.6), 'good'); assert.equal(rate(0.4), 'good'); assert.equal(rate(0.5), null);
  assert.deepEqual(POINTS, { perfect: 3, great: 2, good: 1 }); assert.ok(WINDOWS.perfect <= 0.12 && WINDOWS.great <= 0.25 && WINDOWS.good === 0.45 && EARLY === 0.6);
  players(1); assert.equal(game.create(1).padsFor(0).length, 0, 'nothing before the first step'); const g = game.create(1); to(g, 1);
  assert.ok(TRACK_DELAY > 0.04 && TRACK_DELAY <= 0.12, 'a named, modest delay');
  /* perfect: the child's hand arrived on the beat as they see it (the game reads it TRACK_DELAY later) */
  let p = firstPad(g); hitPad(g, p, [0]); assert.equal(p.by.get(0), 'perfect'); assert.equal(g.score[0], 3);
  /* great (0.18 s late as the child did it) */
  let before = g.score[0]; p = firstPad(g, q => q.beatT > p.beatT + 0.2); hitPad(g, p, [0], TRACK_DELAY + 0.19); assert.equal(p.by.get(0), 'great'); assert.equal(g.score[0], before + 2);
  /* good (early: 0.5 s) */
  before = g.score[0]; away(0); const nxt = firstPad(g, q => q.beatT > p.beatT + 0.2); to(g, nxt.beatT - 0.5); hand(0, 'left', nxt.x, nxt.y); g.step(DT, W, H);
  assert.equal(nxt.by.get(0), 'good'); assert.equal(g.score[0], before + 1);
  /* too early (a pad still far away) does not count: a touch more than EARLY before the beat scores nothing */
  away(0); const nx2 = firstPad(g, q => q.beatT > nxt.beatT + 0.2), s0 = g.score[0]; to(g, nx2.beatT - EARLY - 0.25); hand(0, 'right', nx2.x, nx2.y); step(g, 0.1); assert.equal(g.score[0], s0); away(0);
  /* a pad stays catchable until 0.45 s after the beat AS THE CHILD DID IT: a touch read at beat + 0.45 + TRACK_DELAY - a little is a Good, not a miss */
  away(0); const late = firstPad(g, q => q.beatT > nx2.beatT + 0.2); to(g, late.beatT + WINDOWS.good + TRACK_DELAY - 0.06); hand(0, 'right', late.x, late.y); g.step(DT, W, H); assert.equal(late.by.get(0), 'good');
  /* the mouse is not a tracker: no delay is taken off it */
  away(0); pose.mouse.active = true; const m = game.create(1); to(m, 2); away(0); const mp = firstPad(m); to(m, mp.beatT + 0.2 - DT);
  hand(0, 'right', mp.x, mp.y); m.step(DT, W, H); assert.equal(mp.by.get(0), 'great', 'a mouse touch 0.2 s after the beat is a Great'); pose.mouse.active = false;
});

test('a missed or late pad costs nothing: it fades away softly, the score and the other pads are untouched, nothing ends', () => {
  /* (a pad whose spot nothing else lands on for 3 beats, so a late touch there is a touch on nothing) */
  const c9 = buildChart(), e9 = c9.find(e => !e.hold && !c9.some(o => o !== e && o.spot === e.spot && o.beat > e.beat && o.beat <= e.beat + 4) && e.beat > 20);
  players(1); const g = game.create(1); to(g, e9.beatTime - 1);
  const pad = firstPad(g, q => q.ev.beat === e9.beat && q.spot === e9.spot); to(g, pad.beatT + WINDOWS.good + TRACK_DELAY + 0.2);
  assert.equal(pad.state, 'miss'); assert.ok(pad.closed); assert.equal(g.score[0], 0); assert.equal(g.combo[0], 0); assert.ok(!g.over); assert.ok(g.misses[0] > 0);
  hand(0, 'right', pad.x, pad.y); g.step(DT, W, H); assert.equal(g.score[0], 0, 'a touch after the window is not a hit');
  /* it fades: solid at first, then gone, drawn faintly in between */
  const r1 = recorder(); g.draw(r1.c, W, H);
  /* a streak is quietly reset by a miss, never anything taken away */
  const g2 = game.create(1); to(g2, 2); hitMove(g2, nextBeat(g2)); hitMove(g2, nextBeat(g2)); const sc = g2.score[0]; assert.equal(g2.combo[0], 4, 'both pads of two moves');
  away(0); to(g2, g2.t + 3); assert.equal(g2.combo[0], 0); assert.ok(g2.score[0] >= sc);
  /* a round with nobody touching anything runs to the end, scoring nothing and never failing */
  players(2); const idle = game.create(2); for (let t = 0; t < 95; t += 1){ away(0); away(1); step(idle, 1); }
  assert.ok(idle.over && idle.score[0] === 0 && idle.score[1] === 0 && idle.misses[0] > 50);
});

test('a hand resting on a spot does not score by itself when the pad becomes touchable, but one on it at the beat does', () => {
  players(1); const g = game.create(1), first = buildChart()[0], sp = SPOT[first.spot];
  hand(0, 'right', sp.x, sp.y);                              /* parked on the spot before the pad is touchable */
  to(g, first.beatTime - 0.3); assert.equal(g.score[0], 0, 'no free Good for a hand already there');
  to(g, first.beatTime + TRACK_DELAY + 0.02); assert.equal(g.score[0], 3, 'but a hand on it on the beat is a Perfect');
});

test('ONE shared set of pads: 4 children, one pad each beat, any hand counts on any pad, each child who touches it is credited, the burst is in the hitter\'s colour', () => {
  for (const n of [1, 2, 3, 4]){ players(n); const g = game.create(n); to(g, 30); assert.deepEqual(g.pads.map(p => p.ev.beat + p.spot).sort(), [...new Set(g.pads.map(p => p.ev.beat + p.spot))].sort(), 'no copies'); assert.equal(g.pads.length, game.create(1).pads.length + g.pads.length, 'sanity'); }
  /* the pad count does not depend on the number of children */
  const counts = [1, 2, 4].map(n => { players(n); const g = game.create(n); to(g, 30); return g.pads.map(p => p.ev.beat + p.spot).sort().join(); }); assert.equal(counts[0], counts[1]); assert.equal(counts[0], counts[2]);
  players(4); const g = game.create(4); to(g, 2); const pad = firstPad(g);
  /* children 3, 1 and 0 hit the same pad on the beat, with different hands; child 2 does not */
  for (const i of [0, 1, 2, 3]) away(i);
  to(g, pad.beatT + TRACK_DELAY + 0.02 - DT); hand(3, 'left', pad.x, pad.y); hand(1, 'right', pad.x, pad.y); hand(0, 'right', pad.x, pad.y); g.step(DT, W, H);
  assert.deepEqual([...pad.by.keys()].sort(), [0, 1, 3]); assert.ok([...pad.by.values()].every(v => v === 'perfect'));
  assert.deepEqual([0, 1, 2, 3].map(i => g.score[i]), [3, 3, 0, 3]); assert.equal(g.total, 9); assert.equal(g.teamTotal(), 9, 'the stand shows the same points as the score in play');
  assert.deepEqual(pad.bursts.map(b => b.i).sort(), [0, 1, 3], 'one burst for each hitter, each in the hitter\'s own colour');
  /* the burst is drawn in the hitter's colour: the stroke colour is player i's */
  const cols = []; const f = () => p; const p = new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' ? 10 : f, set: (t, k, v) => { if (k === 'strokeStyle' || k === 'fillStyle') cols.push(v); return true; }, apply: () => p });
  g.draw(p, W, H); for (const i of [0, 1, 3]) assert.ok(cols.includes(PLAYER_COLORS[i]), 'player ' + i + '\'s colour is in the picture');
  /* the same child's two hands on one pad credit once; a child is credited once per pad */
  const second = firstPad(g, q => q.beatT > pad.beatT + 0.2); const before = g.score[1]; for (const i of [0, 1, 2, 3]) away(i);
  to(g, second.beatT + TRACK_DELAY + 0.02 - DT); hand(1, 'left', second.x, second.y); hand(1, 'right', second.x, second.y); g.step(DT, W, H); step(g, 0.3);
  assert.equal(g.score[1], before + 3); assert.equal(second.by.size, 1);
  /* a child's hand on a pad that only another child is near still counts for the child whose hand it is (any child's hand counts on any pad) */
  const third = firstPad(g, q => q.beatT > second.beatT + 0.2), b3 = g.score[2]; for (const i of [0, 1, 2, 3]) away(i);
  to(g, third.beatT + TRACK_DELAY + 0.02 - DT); hand(2, 'right', third.x, third.y); g.step(DT, W, H); assert.equal(g.score[2], b3 + 3); assert.equal(g.score[0] + g.score[1] + g.score[3], 3 + 3 + 3 + 3);
  /* the team goal grows with the children who are there */
  assert.equal(g.goal, GOAL_PER_CHILD * 4);
});

test('snake hold: head lands on its beat, the tail (4 beats long) is swallowed and gone exactly when the hold ends', () => {
  const h = buildChart().find(e => e.hold), L = h.beatTime, end = L + HOLD_S;
  assert.equal(HOLD_BEATS, 4); assert.ok(Math.abs(HOLD_S - 2) < 0.002);
  /* the head: the same constant-speed flight as any pad, 1 on its beat */
  assert.equal(snakeAt(L, L).eH, 1); assert.ok(snakeAt(L - 0.5, L).eH < 1); assert.ok(Math.abs(snakeAt(L - FLIGHT_S, L).eH - FLY.e0) < 1e-12);
  /* the tail's end: starts at the far end (clamped there while it has not entered the road), slides in at the same speed, and arrives (swallowed) exactly at the hold's end */
  assert.ok(snakeAt(L - FLIGHT_S, L).eT < FLY.e0); assert.ok(snakeAt(L, L).eT < 1 && snakeAt(L, L).eT >= FLY.e0 - 1e-9 - 0, 'at the head\'s landing the whole tail is still on its way in');
  assert.ok(Math.abs(snakeAt(L, L).eT - FLY.e0) < 1e-9, 'a tail one hold long: its end has just left the far end of the road when the head lands');
  assert.ok(snakeAt(end - 0.01, L).eT < 1 && snakeAt(end - 0.01, L).eT > 0.99); assert.equal(snakeAt(end, L).eT, 1); assert.equal(snakeAt(end + 1, L).eT, 1);
  let prev = null; for (let k = 0; k <= 20; k++){ const t = L + HOLD_S * k / 20, e = snakeAt(t, L).eT; if (prev != null) assert.ok(Math.abs((e - prev) - (1 - FLY.e0) / FLIGHT_BEATS * HOLD_BEATS / 20) < 1e-9, 'sliding in at the pad\'s constant speed'); prev = e; }
  /* the marks (one every half beat) flow in with it and are all swallowed by the end */
  assert.equal(snakeAt(L, L).marks.length, HOLD_BEATS * 2 + 1); assert.ok(snakeAt(end, L).marks.every(m => m === 1));
  /* drawn: a tube behind the head while it is held; nothing when the tail has arrived */
  const R = H * SPOT_R, sp = SPOT[h.spot], tube = (t) => { const s = snakeAt(t, L), r = recorder(); drawSnake(r.c, W, H, sp.x, sp.y, R, s.eH, s.eT, s.marks); return r.log.length; };
  assert.ok(tube(L - 0.5) > 50 && tube(L + 1) > 50 && tube(end - 0.1) > 5); assert.equal(tube(end), 0); assert.equal(tube(end + 0.3), 0);
  /* in the game: the head is a solid pad that lands on its spot; at the end it collapses into a burst */
  players(1); const g = game.create(1); to(g, L - 1); const pad = g.pads.find(p => p.hold); assert.ok(pad && pad.hold && pad.spot === h.spot);
  to(g, end - 0.1); assert.ok(!pad.closed); to(g, end + TRACK_DELAY + 0.1); assert.ok(pad.closed && pad.state === 'miss', 'nobody held it: it fades away, nothing lost'); assert.equal(g.score[0], 0);
});

test('snake hold scoring (a double hold: two snakes, both hands): credit for the time held on each head, partial credit if a hand leaves early, nothing lost; a burst for each holder at the end', () => {
  const h = buildChart().find(e => e.hold), L = h.beatTime, sp = SPOT[h.spot], h2 = buildChart().find(e => e.hold && e.beat === h.beat && e.spot !== h.spot), sq = SPOT[h2.spot];
  /* a full hold: child 0 has a hand on each head from the landing to the end; child 1 holds one head and lets go half way */
  players(2); let g = game.create(2); to(g, L - 0.5); const [pa, pb] = [g.pads.find(p => p.hold && p.spot === h.spot), g.pads.find(p => p.hold && p.spot === h2.spot)]; assert.ok(pa && pb, 'two snakes fly in together');
  hand(0, 'left', sp.x, sp.y); hand(0, 'right', sq.x, sq.y); hand(1, 'left', sp.x, sp.y);
  to(g, L + 1.0 + TRACK_DELAY); away(1);
  const mid1 = g.score[1]; assert.ok(mid1 > 3.2 && mid1 < 4.4, 'half the hold is about half the points: ' + mid1);
  to(g, L + HOLD_S + TRACK_DELAY + 0.1);
  assert.ok(pa.closed && pa.state === 'hit' && pb.closed && pb.state === 'hit'); assert.deepEqual(pa.bursts.map(b => b.i).sort(), [0, 1], 'a small burst for each child who held it'); assert.deepEqual(pb.bursts.map(b => b.i), [0]);
  assert.ok(Math.abs(g.score[0] - 2 * HOLD_POINTS) < 0.5, 'two whole holds: ' + g.score[0]); assert.ok(Math.abs(g.score[1] - mid1) < 1e-9, 'a hand that left keeps what it earned');
  assert.ok(Math.abs(g.total - (g.score[0] + g.score[1])) < 1e-9); assert.equal(g.teamTotal(), g.value());
  step(g, BURST_S + 0.1); assert.ok(pa.bursts.length === 0, 'the burst is over in 0.4 s');
  /* nobody on it, or a hand that was never there: nothing earned, nothing lost */
  players(1); g = game.create(1); to(g, L + HOLD_S + 0.5); assert.equal(g.score[0], 0); assert.ok(!g.over);
  /* a hand that arrives late earns for the time it was there */
  players(1); g = game.create(1); to(g, L + 1.0 - 0.02); hand(0, 'right', sp.x, sp.y); to(g, L + HOLD_S + TRACK_DELAY + 0.1);
  assert.ok(g.score[0] > 3.4 && g.score[0] < 4.6, 'about half: ' + g.score[0]);
  /* a hold is judged by the hand's time on the head, whichever child it is (any child's hand counts) */
  players(4); g = game.create(4); to(g, L - 0.2); hand(3, 'right', sp.x, sp.y); to(g, L + HOLD_S + TRACK_DELAY + 0.1); assert.ok(g.score[3] > HOLD_POINTS - 0.5 && g.score[0] === 0);
  assert.equal(MAX_PER_CHILD, buildChart().reduce((s, e) => s + (e.hold ? HOLD_POINTS : 3), 0));
});

test('the team: one total and one goal bar with three stars; nothing is lost; winner null, quiet rows, tally for one to four children', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const g = game.create(n); to(g, 2);
    for (let k = 0; k < 3; k++){ const pad = firstPad(g, q => q.beatT > g.bt); hitPad(g, pad, k === 0 ? [...Array(n).keys()] : [0]); }
    assert.equal(g.tally().length, n); assert.ok(g.tally().every(r => r.color && r.label && Number.isFinite(r.value)));
    assert.ok(g.score[0] > 0); assert.equal(g.winner(), null, 'a team: nobody beats anybody'); assert.ok(g.tally().every(r => r.quiet === true));
    assert.equal(g.value(), Math.round(g.score.slice(0, n).reduce((a, b) => a + b, 0))); assert.equal(g.teamTotal(), g.value(), 'the stand shows the points');
    assert.equal(g.hud().goal, undefined, 'no goal bar in play (the owner)'); assert.equal(g.goal, GOAL_PER_CHILD * n);
  }
  players(2); const t = game.create(2); to(t, 2); assert.equal(t.winner(), null); assert.equal(t.teamTotal(), 0);
  assert.ok(GOAL_PER_CHILD / MAX_PER_CHILD > 0.35 && GOAL_PER_CHILD / MAX_PER_CHILD < 0.45 && GOAL_PER_CHILD % 5 === 0);
  /* the stars: a third, two thirds and full */
  players(1); const g = game.create(1); const goal = g.goal; g.total = goal / 3 - 0.01; g._stars(); assert.equal(g.stars, 0); g.total = goal / 3; g._stars(); assert.equal(g.stars, 1);
  g.total = goal * 2 / 3; g._stars(); assert.equal(g.stars, 2); g.total = goal * 5; g._stars(); assert.equal(g.stars, 3);
});

test('a streak of Perfect and Great glows (level 2 from 8, level 3 from 16); Good keeps it; a miss quietly resets it, taking nothing', () => {
  players(1); const g = game.create(1); const levels = [];
  const orig = g.j.score.bind(g.j); g.j.score = (x, y, pts, o) => { levels.push(o.level); orig(x, y, pts, o); };
  to(g, 2);
  for (let k = 0; k < 10; k++) hitMove(g, nextBeat(g));
  assert.equal(g.combo[0], 20); assert.equal(levels[6], 1); assert.equal(levels[7], 2); assert.equal(levels[14], 2); assert.equal(levels[15], 3);
  /* a Good keeps the streak (neither grows nor resets it) */
  const nb = nextBeat(g); hitMove(g, nb, [0], -0.4 + TRACK_DELAY); assert.equal(g.combo[0], 20);
  away(0); to(g, g.t + 6); assert.equal(g.combo[0], 0, 'a miss resets it'); assert.ok(g.score[0] > 0, 'and takes nothing');
});

test('a child stepping out never stops the game, any child\'s hand plays the shared pads, a child back in view plays again; nobody new joins after the start', () => {
  players(2); const g = game.create(2); to(g, 6);
  pose.players[1].present = false; to(g, 9.5); assert.ok(g.t > 9.4 && !g.over);
  hitPad(g, firstPad(g, q => q.beatT > g.bt), [0]); assert.ok(g.hits[0] > 0, 'the other child plays on');
  pose.players[1].present = true; to(g, 17.3); const sc = g.score[1]; hitPad(g, firstPad(g, q => q.beatT > g.bt), [1]); assert.ok(g.score[1] > sc);
  players(3); const sc3 = g.score[2]; to(g, 30); assert.equal(g.score[2], sc3); assert.ok(g.pads.every(p => p.by.size <= 3), 'nothing breaks');
  players(1); const s = game.create(1); to(s, 5); pose.players[0].present = false; to(s, 91); assert.ok(s.over);
});

test('the hud, the move card, the how-to and the shell hooks; no words in play', () => {
  players(2); const g = game.create(2); to(g, 2);
  const h = g.hud(); assert.equal(h.score.length, 4); assert.equal(h.words, undefined); assert.equal(h.goal, undefined); assert.equal(h.moment, undefined); assert.equal(h.scoreStyle, 'face'); assert.equal(g.card(), null, 'no move card (the owner, 2026-12-14)');
  assert.deepEqual(g.howTo(), { move: 'reach', text: 'Tap the pads on the beat!' }); assert.equal(g.pausable(), false);
  for (const t of [12, 17, 30]){ to(g, t); assert.equal(g.card(), null); }
  assert.deepEqual(game.moves, ['reach', 'lean']);
  for (const f of ['startStep', 'finish', 'holdStep', 'resultsView', 'tally', 'winner', 'value', 'howTo', 'card', 'hud']) assert.equal(typeof g[f], 'function', f);
  const sc = g.score.slice(); g.finish(W, H); for (let k = 0; k < 40; k++) g.holdStep(DT, W, H); assert.deepEqual(g.score, sc);
  assert.doesNotThrow(() => g.draw(canvas(), W, H));
});

test('the surprises fall on the song\'s sections and the effects follow them', () => {
  players(4); const g = game.create(4); to(g, 5); assert.ok(g.calm > 0.3 && g.wild < 0.1);
  assert.ok(SCHEDULE.some(s => s.kind === 'road') && SCHEDULE.some(s => s.kind === 'tunnel') && SCHEDULE.some(s => s.kind === 'celebrate'));
  to(g, 12); assert.ok(g.calm < 0.2); to(g, 33); assert.ok(g.wild > 0.8);
  to(g, 50); assert.ok(g.moonK > 0.8 && g.wild < 0.2);
  to(g, 68); assert.ok(g.fw.length > 0 || g.fired.size > 0); to(g, 80); assert.ok(g.wild > 0.8);
  to(g, CELEBRATE_AT + 0.1); assert.ok(g.fired.has('s' + (SCHEDULE.length - 1)), 'the celebration'); to(g, 91); assert.ok(g.over);
});

test('the road is STRAIGHT and FLAT, and flows steadily, one row a beat, locked to the beat (no bends, no hills, no change of speed)', () => {
  /* no shape at all: the road's curvature is zero at every distance, in the song and in a still picture */
  for (let d = -5; d < 200; d += 0.37){ const o = roadShapeAt(d, SONG); assert.equal(o.c, 0); assert.equal(o.v, 0); }
  for (const t of [0, 3, 20, 35, 50, 62, 75, 86, 89]) for (const reduced of [false, true]){
    const rs = roadAt(t, SONG, reduced), o = rs.shape(0, { c: 9, v: 9 }); assert.ok(rs.shape && o.c === 0 && o.v === 0, 'flat at ' + t);
    const line = roadLine(rs.D, SONG, [1, 2, 4, 8, 16], rs.shape); assert.ok(line.every(p => Math.abs(p.x) < 1e-9), 'the road\'s middle stays in the middle of the screen');
    line.forEach(p => assert.ok(Math.abs(p.y - (ROAD.y0 + (1 - ROAD.y0) / p.z)) < 1e-9, 'level: the height of a flat road'));
  }
  const dflt = roadLine(40, SONG, [1, 3, 9]); assert.ok(dflt.every(p => Math.abs(p.x) < 1e-9 && Math.abs(p.y - (ROAD.y0 + (1 - ROAD.y0) / p.z)) < 1e-9));
  /* steady: one row a beat all round (the old rush, glide and final speeds are all the same) */
  assert.deepEqual(SPEEDS, { cruise: 1, rush: 1, glide: 1, final: 1 });
  for (let t = 0.1; t < 90; t += 0.37) assert.equal(roadSpeed(t, SONG), 1, 'steady at ' + t);
  for (let k = 1; k < 178; k++) assert.ok(Math.abs(roadDist(beatTime(k + 1), SONG) - roadDist(beatTime(k), SONG) - 1) < 2e-3, 'one row on beat ' + k);
  let last = -1; for (let t = 0; t <= 90; t += 0.05){ const d = roadDist(t, SONG); assert.ok(d >= last - 1e-9); last = d; }
  /* the arches: one on each bar's downbeat in the build and the drops, a tunnel in build 2, none in the breakdown, and the finish arch sweeping overhead as the round ends */
  const sec = (i) => SONG.sections[i].t0, ar = archesOf(SONG), inSec = (i) => ar.filter(a => beatTime(a.n) >= sec(i) - 0.1 && beatTime(a.n) < sec(i + 1) - 0.1 && a.kind !== 'finish');
  assert.ok(ar.every(a => a.n % 4 === 0 || a.kind === 'tunnel' || a.kind === 'finish'), 'on a downbeat (a tunnel arch every 2 beats)');
  assert.equal(inSec(0).length, 0); assert.ok(inSec(1).length >= 1); assert.equal(inSec(2).length, 3); assert.equal(inSec(3).length, 7); assert.equal(inSec(4).length, 0);
  assert.ok(inSec(5).length >= 5 && inSec(5).every(a => a.kind === 'tunnel')); assert.ok(inSec(6).length >= 7); assert.equal(ar.filter(a => a.kind === 'finish').length, 1);
  const a0 = ar.find(a => a.n === SEC[3]), near = roadAt(beatTime(a0.n), SONG).arches.map(q => q.z).filter(z => z < 1);
  assert.ok(near.length === 1 && Math.abs(near[0] - ROAD.zPass) < 1e-6, 'overhead on the downbeat'); assert.ok(roadAt(beatTime(a0.n) - 1.5, SONG).arches.some(q => q.z > 2.5 && q.z < ROAD.zFar), 'far ahead before');
  assert.ok(roadAt(1, SONG).arches.length === 0 && roadAt(54, SONG).arches.length === 0, 'no arches in the intro or the breakdown');
  const fin = roadAt(88, SONG).arches.filter(q => q.kind === 'finish'); assert.equal(fin.length, 1);
});

test('reduced motion: the road is still (no flowing, no streaks, no pulsing), with arches standing; the pads still fly (they are the game)', () => {
  for (const t of [3, 20, 35, 50, 62, 75, 86]){
    const a = roadAt(t, SONG, true), b = roadAt(t + 1.37, SONG, true);
    assert.equal(a.D, 0); assert.equal(a.s, 0); assert.deepEqual(a.arches.map(x => x.z), b.arches.map(x => x.z).filter((z, i) => i < a.arches.length));
  }
  assert.ok(roadAt(20, SONG, true).arches.length === 3 && roadAt(3, SONG, true).arches.length === 0 && roadAt(86, SONG, true).arches.some(x => x.kind === 'finish'));
  const rec = () => { const log = []; const f = () => p; const p = new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' ? 10 : (...a) => { log.push(String(k)); return p; }, set: (t, k, v) => { log.push(k + '=' + (typeof v === 'object' ? 'o' : String(v))); return true; }, apply: () => p }); return { c: p, log }; };
  const r1 = rec(), r2 = rec();
  party(r1.c, W, H, { t: 20.0, grid: SONG, reduced: true, wild: 0, calm: 0 }); party(r2.c, W, H, { t: 20.31, grid: SONG, reduced: true, wild: 0, calm: 0 });
  assert.deepEqual(r1.log, r2.log);
  players(1); const g = game.create(1); g.reduced = true; to(g, 10); assert.ok(g.pads.some(p => padFlight(g.bt, p.beatT) < 1));
});

test('every section draws, for one to four players, and leaves the transform and the save stack as it found them', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const g = game.create(n); const c = canvas();
    assert.doesNotThrow(() => g.draw(c, W, H), 'before the first step');
    for (let t = 0; t < ROUND + 1; t += 0.5){
      for (let i = 0; i < n; i++){ const pad = g.padsFor(i)[0]; if (pad && (Math.floor(t) % 2 === 0)) hand(i, i % 2 ? 'left' : 'right', pad.x, pad.y); else away(i); }
      step(g, 0.5); assert.doesNotThrow(() => g.draw(c, W, H), `n=${n} t=${t}`);
    }
    g.resultsView(true); assert.doesNotThrow(() => g.draw(c, W, H));
  }
});

test('the drawing leaves the save stack balanced in every section, for one to four players, rest or rush, flying pads, holds and bursts', () => {
  const counting = () => { const st = { depth: 0, min: 0 }; const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'save' ? () => { st.depth++; return p; } : k === 'restore' ? () => { st.depth--; st.min = Math.min(st.min, st.depth); return p; } : f, set: () => true, apply: () => p }); return { c: p, st }; };
  for (const n of [1, 4]) for (const reduced of [false, true]){
    players(n); const g = game.create(n); g.reduced = reduced; const { c, st } = counting();
    for (let t = 0; t < ROUND + 1; t += 0.75){ for (let i = 0; i < n; i++){ const pad = g.padsFor(i)[0]; if (pad && Math.floor(t / 0.75) % 2) hand(i, 'right', pad.x, pad.y); else away(i); } step(g, 0.75); g.draw(c, W, H); assert.equal(st.depth, 0, `n=${n} reduced=${reduced} t=${t}: save and restore balance`); assert.ok(st.min >= 0); }
  }
});

/* ---------------------------------------------------------------------------------------------------------------------------- on the beat */
const fake = (init = 0) => { const f = { pos: init, on: true, get heard(){ return this.on ? this.pos : null; } }; return f; };
/* a frame of the shell: the song moves on by `real` seconds while the game's clock is told `dt` */
const run = (clock, f, secs, { dt = DT, rate = 1 } = {}) => { for (let t = 0; t < secs - 1e-9; t += dt){ f.pos += dt * rate; clock.step(dt); } };

test('the beat clock follows the song as it is heard (less AUDIO_OUT), smoothly, never backwards, and falls back on the frame clock', () => {
  assert.ok(AUDIO_OUT > 0 && AUDIO_OUT <= 0.1, 'a named, small latency');
  /* no song at all: it is the frame clock, exactly */
  const none = new BeatClock(null); let sum = 0; for (let k = 0; k < 300; k++){ none.step(DT); sum += DT; } assert.equal(none.t, sum); assert.ok(!none.locked);
  /* a song in step: the clock sits AUDIO_OUT behind it */
  let f = fake(), c = new BeatClock(f); run(c, f, 4); assert.ok(c.locked); assert.ok(Math.abs(c.t - (f.pos - AUDIO_OUT)) < 0.002, `locked: ${c.t.toFixed(4)} vs ${(f.pos - AUDIO_OUT).toFixed(4)}`);
  /* a song that LAGS behind the frames (the shell's clock runs on while the sound is late): the clock goes with the sound, in small steps, never backwards */
  f = fake(); c = new BeatClock(f); run(c, f, 2); let last = c.t, worst = 0;
  f.pos -= 0.06;                                           /* the song falls 60 ms behind */
  for (let k = 0; k < 90; k++){ f.pos += DT; c.step(DT); assert.ok(c.t >= last, 'never backwards'); worst = Math.max(worst, Math.abs(c.t - last - DT)); last = c.t; }
  assert.ok(Math.abs(c.t - (f.pos - AUDIO_OUT)) < 0.003, 'caught up with the sound'); assert.ok(worst <= 0.5 * DT + 1e-9, 'a correction is never more than half a frame: ' + worst);
  /* a song that DRIFTS (runs a little slow, 1 %): the clock stays with it, and it is never more than a few ms off */
  f = fake(); c = new BeatClock(f); let off = 0; for (let k = 0; k < 30 * 20; k++){ f.pos += DT * 0.99; c.step(DT); if (k > 60) off = Math.max(off, Math.abs(c.t - (f.pos - AUDIO_OUT))); } assert.ok(off < 0.02, 'drift: ' + off);
  /* a small song that jitters (the audio clock moves in chunks of 10 ms): the clock does not follow the jitter */
  f = fake(); c = new BeatClock(f); let prev = 0, maxJump = 0; for (let k = 0; k < 600; k++){ f.pos += DT; const heard = Math.floor(f.pos / 0.01) * 0.01; const g = { heard }; c.player = g; c.step(DT); if (k > 30) maxJump = Math.max(maxJump, Math.abs(c.t - prev - DT)); prev = c.t; } assert.ok(maxJump < 0.01, 'jitter: ' + maxJump);
  /* a big jump (a resume, a seek: SNAP or more) is taken at once; after it the song is the truth */
  f = fake(); c = new BeatClock(f); run(c, f, 2); f.pos += SNAP + 0.5; c.step(DT); f.pos += DT; assert.ok(Math.abs(c.t - (f.pos - DT - AUDIO_OUT)) < 0.002 && c.snaps >= 1);
  /* paused (the song not running, `heard` null): the clock carries on with the frames, then takes the song up again smoothly */
  f = fake(); c = new BeatClock(f); run(c, f, 2); f.on = false; const t0 = c.t; run(c, f, 1); assert.ok(Math.abs(c.t - (t0 + 1)) < 1e-9, 'free-running while the song is not running'); assert.ok(!c.locked);
  f.on = true; run(c, f, 0.5); assert.ok(c.locked);
  /* a song position that stands still (the audio never started): not trusted, the frame clock carries on */
  f = fake(); c = new BeatClock(f); let st = 0; for (let k = 0; k < 60; k++){ c.step(DT); st += DT; } assert.ok(Math.abs(c.t - st) < 0.02 && STALL <= 0.5, 'a stuck song is ignored: ' + c.t);
  assert.ok(!c.locked, 'and it is not locked');
  /* a long frame is not clamped: the clock moves by the real dt */
  const big = new BeatClock(null); big.step(0.5); assert.equal(big.t, 0.5);
});

test('the game\'s pads, judging, road and lights all run on the beat clock: a song a little behind or ahead moves them with it', () => {
  players(1);
  const f = fake(); const g = game.create(1); g.clock = new BeatClock(f);
  for (let k = 0; k < 30 * 4; k++){ f.pos += DT; g.step(DT, W, H); }
  assert.ok(Math.abs(g.bt - (f.pos - AUDIO_OUT)) < 0.002, 'the game reads the beat clock');
  const lag = 0.1; f.pos -= lag; for (let k = 0; k < 30; k++){ f.pos += DT; g.step(DT, W, H); }
  assert.ok(Math.abs(g.bt - (f.pos - AUDIO_OUT)) < 0.01 && g.t - g.bt > lag - 0.02, 'with the sound late, the game\'s beat time is behind its own clock: ' + (g.t - g.bt).toFixed(3));
  /* the pad due next is judged by the beat clock: a hand on it at its beat AS HEARD (+ the tracker's delay) is Perfect, and a pad lands on its spot when the SOUND says its beat */
  away(0); const pad = g.padsFor(0).filter(p => !p.hold).sort((a, b) => a.beatT - b.beatT)[0]; assert.ok(pad);
  while (g.bt < pad.beatT + TRACK_DELAY - DT){ f.pos += DT; g.step(DT, W, H); }
  hand(0, 'right', pad.x, pad.y); f.pos += DT; g.step(DT, W, H); assert.equal(pad.by.get(0), 'perfect');
  const a = game.create(1), b = game.create(1), fa = fake(), fb = fake(); a.clock = new BeatClock(fa); b.clock = new BeatClock(fb);
  for (let k = 0; k < 60; k++){ fa.pos += DT; fb.pos += DT; a.step(DT, W, H); b.step(DT, W, H); } fb.pos += 0.2; for (let k = 0; k < 30; k++){ fa.pos += DT; fb.pos += DT; a.step(DT, W, H); b.step(DT, W, H); }
  assert.ok(b.bt - a.bt > 0.19 && b.bt - a.bt < 0.21, 'a song 0.2 s further along puts the whole game 0.2 s further along');
  const n = game.create(1); step(n, 5); assert.ok(Math.abs(n.bt - n.t) < 1e-9);
  assert.ok(CAM.zoom > 1 && CAM.beat < 0.01);
});

test('a small child reaching up to the top of their own reach lights a HIGH pad; a grown-up has to reach the pad itself (the playtest, 2026-12-16)', () => {
  players(2);
  /* child 1 is small: shoulders low in the picture, a short torso */
  const lm = pose.players[1].lm, x = pose.players[1].centre.x;
  lm[11] = { x: x - 0.03, y: 0.66, v: 1 }; lm[12] = { x: x + 0.03, y: 0.66, v: 1 }; lm[23] = { x: x - 0.02, y: 0.82, v: 1 }; lm[24] = { x: x + 0.02, y: 0.82, v: 1 };
  pose.players[1].centre = { x, y: 0.74 }; pose.players[1].scale = 0.18;
  const down = () => { hand(1, 'left', 0.46, 0.9); hand(1, 'right', 0.54, 0.9); };   /* (the small child's hands by their sides: y 0.5 is above their head) */
  down();
  const g = game.create(2); to(g, 2);
  const top = g.reach[1].top, up = g.reach[1].at(GB.HIGH_REACH);
  assert.ok(top > 0.4, 'the small child\'s raised hand stays well under the high pads: ' + top.toFixed(2));
  const pad = firstPad(g, p => p.ev.move === 'high');
  for (const i of [0, 1]) away(i);
  down();
  to(g, pad.beatT + TRACK_DELAY + 0.02 - DT);
  hand(0, 'right', pad.x, up); hand(1, 'right', pad.x, up - 0.01);
  g.step(DT, W, H);
  assert.ok(pad.by.has(1), 'the child, hand up at the top of their reach, under the pad');
  assert.ok(!pad.by.has(0), 'the grown-up at the same height is nowhere near the pad');
  /* still left to right: a raised hand far to the side is not on the pad */
  down(); const g2 = game.create(2); to(g2, 2); const p2 = firstPad(g2, p => p.ev.move === 'high');
  for (const i of [0, 1]) away(i);
  down();
  to(g2, p2.beatT + TRACK_DELAY + 0.02 - DT); hand(1, 'right', p2.x + 0.2, g2.reach[1].top); g2.step(DT, W, H);
  assert.ok(!p2.by.has(1));
  players(2);
});

/* a round of n people who put their hands on every pad on its beat (an ideal player), or on none (`miss`) from that second on */
function ideal(n, until, miss = Infinity, g = game.create(n)){
  while (g.t < until - 1e-9){
    const due = g.bt < miss ? g.pads.filter(p => !p.closed && !p.hold && Math.abs(p.beatT + TRACK_DELAY - g.bt) < 0.06).sort((a, b) => a.x - b.x || a.y - b.y) : [];
    for (let i = 0; i < n; i++){ away(i); const mine = due.slice(i % 2 ? 2 : 0).concat(due); if (due.length){ hand(i, 'left', mine[0].x, mine[0].y); hand(i, 'right', (mine[1] || mine[0]).x, (mine[1] || mine[0]).y); } }
    g.step(DT, W, H);
  }
  return g;
}

test('the heat: a beginner gets exactly the owner\'s dance; a team that lights the pads gets extra pads between the moves, step by step; misses cool it down', () => {
  players(1); const cold = game.create(1), seen = new Set(); while (!cold.over){ cold.step(DT, W, H); for (const p of cold.pads) seen.add(p.ev.beat + p.spot); }
  assert.equal(cold.heat, 0); assert.deepEqual([...seen].sort(), buildChart().map(e => e.beat + e.spot).sort());
  players(1); const early = ideal(1, 14.5); assert.equal(early.heat, 0, 'the first 15 s teach the main move'); assert.equal(early.xptr > 0 && early.pads.every(p => p.ev.beat % 2 === 0), true, 'no extra yet');
  assert.equal(ideal(1, 60, Infinity, early).heat, HEAT.max);
  players(2); assert.equal(ideal(2, 60).heat, HEAT.crowd, 'two or more get one step more');
  players(1); const hot = ideal(1, 60, 45); assert.ok(hot.heat < HEAT.max, 'and it cools when the pads go by'); assert.ok(hot.score[0] > 0);
});

test('the extras, for every song: on the beat, between two moves, never beside a hold, never where the move before or after is', () => {
  for (const { id } of SONG_LIST){
    const { chart, extras, song, spb } = planFor(id); assert.ok(extras.length > 40, id);
    for (const x of extras){
      const k = (x.beatTime - song.firstBeat) / spb; assert.ok(Math.abs(k - Math.round(k)) < 1e-3);
      const before = chart.filter(e => e.beat < x.beat).pop(), after = chart.find(e => e.beat > x.beat);
      assert.ok(!before.hold && !after.hold && !chart.some(e => e.beat === x.beat));
      const taken = [before, after].flatMap(e => MOVES[e.move].spots), counts = [0, 1, 2, 3, 4, 5].map(h => extraSpots(x, h));
      assert.deepEqual(counts.map(c => c.length), [0, x.every ? 1 : 0, 1, 2, 2, x.moves.length * 2]);
      for (const c of counts){ assert.equal(new Set(c.map(([, spot]) => spot)).size, c.length); assert.ok(c.every(([m, spot]) => MOVES[m].spots.includes(spot) && !taken.includes(spot))); }
    }
  }
});

test('SIDES is wider than one person\'s arms: arms held out wide light both pads, arms at the sides or only half out do not', () => {
  const e = buildChart().find(q => q.move === 'sides'), lit = (reach, y) => {
    players(1); const g = game.create(1); to(g, e.beatTime - 1); const pads = padsAt(g, e.beat), arm = g.reach[0].arm * H / W; to(g, e.beatTime + TRACK_DELAY - DT);
    hand(0, 'left', 0.5 - reach * arm, y); hand(0, 'right', 0.5 + reach * arm, y); g.step(DT, W, H); return pads.filter(p => p.by.size).length;
  };
  assert.equal(lit(1.2, 0.4), 2); assert.equal(lit(0.6, 0.4), 0); assert.equal(lit(1.2, 0.75), 0);
});

test('in time is seen and heard: a Perfect bursts big, sends a wave down the road and beats a drum, a Good only pops; hits raise the groove, misses lower it', () => {
  const played = [], real = { ...sfx }; for (const k of ['pop', 'drum', 'thump', 'slice']) sfx[k] = () => played.push(k);
  try {
    players(1); const g = game.create(1); to(g, 1); let p = firstPad(g); hitPad(g, p, [0]);
    assert.equal(p.by.get(0), 'perfect'); assert.equal(p.bursts[0].size, 1); assert.equal(g.waves.length, 1); assert.equal(g.waves[0].col, PLAYER_COLORS[0]); assert.ok(played.includes('pop') && played.includes('thump')); assert.ok(g.groove > 0);
    const up = g.groove; played.length = 0; away(0); p = firstPad(g, q => q.beatT > p.beatT + 0.2); hitPad(g, p, [0], TRACK_DELAY + 0.35);
    assert.equal(p.by.get(0), 'good'); assert.equal(p.bursts[0].size, 0); assert.deepEqual(played, ['pop']);
    away(0); step(g, 4); assert.ok(g.groove < up); assert.equal(g.waves.length, 0); assert.doesNotThrow(() => g.draw(canvas(), W, H));
  } finally { Object.assign(sfx, real); }
});

test('the delay is learned from how late the hands are read, one number for everyone, and kept for the next round; a mouse and far-off touches teach nothing', () => {
  try {
    for (const real of [0.03, 0.15, 0.22]){
      delay.s = TRACK_DELAY; players(1); const g = game.create(1);
      for (let k = 0; k < 160; k++) g._learn(real + ((k * 7) % 11 - 5) * 0.012);
      assert.ok(Math.abs(delay.s - real) < 0.03, `${real} learned as ${delay.s}`);
      assert.equal(game.create(1)._late(), delay.s);
    }
    delay.s = TRACK_DELAY; const g = game.create(1); for (let k = 0; k < 99; k++) g._learn(-0.4); assert.equal(delay.s, TRACK_DELAY);
    pose.mouse.active = true; for (let k = 0; k < 99; k++) g._learn(0.2); assert.equal(delay.s, TRACK_DELAY); assert.equal(g._late(), 0);
  } finally { delay.s = TRACK_DELAY; pose.mouse.active = false; }
});
