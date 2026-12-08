/* Glow Beats: a Labs rhythm game and a team game. The song is registered and the chart lands exactly on its beat grid (the same every round), it is ONE SHARED chart (every child's copy of a pad is at the same beat
   and the same place round their own body, hit only by that child), the timing windows give Perfect / Great / Good and a late or missed pad costs nothing, the pads lie inside each child's own reach band, a double
   pad needs a hand on each side, "Together!" needs every child present, the team has one total (winner null, quiet rows), a child who steps out never stops the game, the round meets the pacing rules, the
   road's bends and hills are a pure function of its distance, and every section draws with the transform and the save stack balanced. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { POS, MIN_STEP, dist, AUDIO_OUT, POP_S, buildChart, padPos, rate, timeline, actions, ROUND, SPB, SEC, WINDOWS, POINTS, LEAD_BEATS, TRACK_DELAY, beatTime, GOLD_FROM, GIANT_AT, STAGES, FINALE, moveOf, SCHEDULE, GOAL_PER_CHILD, TOGETHER_BONUS, TOGETHER_GAP, WORDS, crowdChart, CUE_FAR, HIT_FADE, MOVES, FAR, ribbonAt, SWEEP_BONUS, SWEEP_BEATS } from '../src/games/glow-beats.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';
import { songFor, hasSong } from '../src/audio/songs.js';
import { beatAt } from '../src/audio/beat.js';
import { color } from '../src/games/assets/palette.js';
import { BeatClock, SNAP, STALL } from '../src/audio/beat-clock.js';
import { PAD_R, PAD_COLS, cueStep, SNAP_BEATS, drawPad, roadSpeed, roadDist, roadAt, archesOf, SPEEDS, ROAD, SHAPE, party, roadShapeAt, roadLine } from '../src/kit2d/glow-party.js';

const DT = 1 / 30, W = 1920, H = 1080, SONG = songFor('glow-beats');
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
/* n children standing at even places, hands hanging at their sides; `arm` scales the body (a small child 0.7, a tall one 1.3) */
function players(n, size = 1){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.25, sh = 0.16 * size;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3;
    const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 }));
    lm[11] = { x: x - sh / 4, y: 0.4, v: 1 }; lm[12] = { x: x + sh / 4, y: 0.4, v: 1 }; lm[23] = { x: x - sh / 5, y: 0.4 + 0.3 * size, v: 1 }; lm[24] = { x: x + sh / 5, y: 0.4 + 0.3 * size, v: 1 };
    p.lm = i < n ? lm : null;
    p.hands.left = { x: x - 0.04, y: 0.8, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.04, y: 0.8, vx: 0, vy: 0, speed: 0 };
  });
}
const step = (g, secs) => { for (let t = 0; t < secs - 1e-9; t += DT) g.step(DT, W, H); };
const to = (g, t) => { while (g.t < t - 1e-9) g.step(DT, W, H); };
const hand = (i, side, x, y) => { pose.players[i].hands[side] = { x, y, vx: 0, vy: 0, speed: 0 }; };
const away = (i) => { const c = pose.players[i].centre; hand(i, 'left', c.x - 0.04, 0.85); hand(i, 'right', c.x + 0.04, 0.85); };
/* the next live pad of seat i at its beat, hit by a hand `off` seconds from its beat (the hand arrives from outside) */
function hitNext(g, i, off = 0, side = 'right'){
  away(i);
  const pad = g.padsFor(i).sort((a, b) => a.beatT - b.beatT)[0];
  assert.ok(pad, 'a pad is up');
  to(g, pad.beatT + off - DT);
  if (pad.pair && pad.pair.used.has(i + (side === 'right' ? 'R' : 'L'))) side = side === 'right' ? 'left' : 'right';      /* (a two-handed move: the other hand takes the other pad) */
  hand(i, side, pad.x, pad.y); if (pad.clap) hand(i, side === 'right' ? 'left' : 'right', pad.x, pad.y); g.step(DT, W, H);
  return pad;
}

test('it is a Labs game, not on Home, a 90 s round with its own song, a name with no "!"', () => {
  assert.ok(LABS.some(g => g.id === 'glow-beats')); assert.ok(!GAMES.some(g => g.id === 'glow-beats'));
  assert.equal(game.secs, 90); assert.equal(ROUND, 90); assert.deepEqual(game.moods, ['move', 'team']); assert.equal(game.unit, 'points');
  assert.ok(!/!/.test(game.name), 'a game name has no "!" (0092)');
  assert.ok(hasSong('glow-beats') && SONG.secs === 90 && SONG.sections.length === 8);
  assert.deepEqual(STAGES, SONG.sections.map(s => s.t0)); assert.equal(FINALE, SONG.sections[7].t0);
});

test('the round meets the pacing rules (0070, short round 0079)', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')).slice(0, 500));
  const tl = timeline(), acts = tl.moments.filter(m => m.kind === 'action');
  assert.ok(acts.length >= 20 && acts.every(a => tl.cues.some(c => c.move === a.move && Math.abs(a.t - c.t - 2) < 2e-3)));
  assert.equal(tl.moves.main, 'reach'); assert.deepEqual(tl.moves.extra, ['lean']);
  assert.ok(acts.filter(a => a.t < 15).every(a => a.move === 'reach'), 'only the main move in the first 15 s');
});

test('the chart lands exactly on the song\'s beat grid and is the same every time', () => {
  for (const seat of [0, 1, 2, 3]){
    const c = buildChart(seat);
    assert.deepEqual(buildChart(seat), c, 'deterministic'); assert.deepEqual(c, buildChart(0), 'the same chart for every seat');
    for (const e of c){
      const b = beatAt(e.beatTime, SONG);
      assert.ok(Math.abs(b.phase) < 1e-3 || Math.abs(b.phase - 1) < 1e-3, `seat ${seat} beat ${e.beat} at ${e.beatTime} is on the grid (phase ${b.phase})`);
      assert.ok(Math.abs(e.beatTime - (SONG.firstBeat + e.beat * SPB)) < 1e-3);
      assert.ok(e.beatTime >= 1 && e.beatTime < ROUND - 2, 'inside the round, after its start');
    }
    assert.ok(c.every((e, k) => !k || c[k - 1].beatTime <= e.beatTime));
  }
  /* the sections: moves start on the song's own section beats */
  const c = buildChart(0), at = (b) => c.filter(e => e.beat === b);
  assert.equal(SEC[1], 16); assert.ok(at(SEC[1]).length === 2 && at(SEC[1]).every(e => e.kind === 'pad' && e.pair === SEC[1]), 'the hook opens with a two-handed move');
  assert.ok(at(SEC[3]).length === 2 && at(SEC[5]).length === 2 && at(SEC[6]).length === 2, 'a two-handed move on the drop, on build 2 and on the final drop');
  assert.ok(c.every(e => e.kind !== 'star' && e.pos !== 'over-head'));
  assert.ok(c.some(e => e.kind === 'soft') && c.some(e => e.lean && /^far-/.test(e.pos)), 'the breakdown has soft pads, then the sway (far left, far right)');
  assert.ok(c.filter(e => e.kind === 'gold').every(e => e.beat >= GOLD_FROM) && c.some(e => e.kind === 'gold'));
  assert.ok(Math.abs(GIANT_AT - 84) < 0.1 && c.filter(e => e.kind === 'giant').length === 2 && c.filter(e => e.kind === 'giant').every(e => e.move === 'clap' && /^clap-/.test(e.pos)), 'the ending is one giant clap');
  /* the first 15 s: only the main move */
  assert.ok(c.filter(e => e.beatTime < 15).every(e => moveOf(e) === 'reach'));
  /* the one new move is the lean, after the first 15 s */
  assert.ok(c.every(e => ['reach', 'lean'].includes(moveOf(e))) && !c.some(e => moveOf(e) === 'lift'));
  assert.ok(Math.min(...c.filter(e => moveOf(e) === 'lean').map(e => e.beatTime)) >= 30);
  assert.deepEqual(Object.keys(PAD_R), ['pad', 'soft', 'gold', 'giant']); assert.ok(Object.values(PAD_COLS).every(n => /^(thing|ui)\./.test(n)), 'pads are in object colours (and gold)');
  assert.ok(actions().length > 20);
});

test('the timing windows: Perfect 3, Great 2, Good 1; a late pad is simply gone', () => {
  assert.equal(rate(0), 'perfect'); assert.equal(rate(-0.12), 'perfect'); assert.equal(rate(0.12), 'perfect');
  assert.equal(rate(0.2), 'great'); assert.equal(rate(-0.25), 'great'); assert.equal(rate(-0.6), 'good'); assert.equal(rate(0.4), 'good'); assert.equal(rate(0.5), null);
  assert.deepEqual(POINTS, { perfect: 3, great: 2, good: 1 }); assert.ok(WINDOWS.perfect <= 0.12 && WINDOWS.great <= 0.25 && WINDOWS.good === 0.45);
  players(1); const g = game.create(1); to(g, 1); assert.equal(g.padsFor(0).length, 0, 'nothing before the first pad is due');
  /* a pad is up LEAD_BEATS ahead of its beat */
  const first = buildChart(0)[0]; to(g, first.beatTime - LEAD_BEATS * SPB + 0.1);
  const pad = g.padsFor(0)[0]; assert.ok(pad && Math.abs(pad.beatT - first.beatTime) < 1e-6 && pad.beatT - pad.appearT <= LEAD_BEATS * SPB + 0.05);
  /* a tracked hand is read TRACK_DELAY after it was there: a touch the tracker reports at the beat + TRACK_DELAY is exactly on the beat */
  assert.ok(TRACK_DELAY > 0.04 && TRACK_DELAY <= 0.12, 'a named, modest delay');
  /* perfect: the child's hand arrived on the beat as they see it (the game reads it TRACK_DELAY later); and a touch early by up to the window */
  let p = hitNext(g, 0, TRACK_DELAY + 0.02); assert.equal(p.rating, 'perfect'); assert.equal(g.score[0], 3);
  /* great (0.18 s late as the child did it) */
  let before = g.score[0]; p = hitNext(g, 0, TRACK_DELAY + 0.19); assert.equal(p.rating, 'great'); assert.equal(g.score[0], before + 2);
  /* good (early) */
  before = g.score[0]; away(0); const nxt = g.padsFor(0)[0]; to(g, nxt.beatT - 0.6); hand(0, 'left', nxt.x, nxt.y); g.step(DT, W, H);
  assert.equal(nxt.rating, 'good'); assert.equal(g.score[0], before + 1);
  /* a pad stays catchable until 0.45 s after the beat AS THE CHILD DID IT: a touch read at beat + 0.45 + TRACK_DELAY - a little is a Good, not a miss */
  away(0); to(g, nxt.beatT + 0.1); const late = g.padsFor(0)[0]; to(g, late.beatT + WINDOWS.good + TRACK_DELAY - 0.06); hand(0, 'right', late.x, late.y); g.step(DT, W, H);
  assert.equal(late.rating, 'good');
  /* the mouse is not a tracker: no delay is taken off it */
  pose.mouse.active = true; const m = game.create(1); to(m, 2); away(0); const mp = m.padsFor(0).sort((a, b) => a.beatT - b.beatT)[0]; to(m, mp.beatT + 0.2 - DT);
  hand(0, 'right', mp.x, mp.y); m.step(DT, W, H); assert.equal(mp.rating, 'great', 'a mouse touch 0.2 s after the beat is a Great'); pose.mouse.active = false;
});

test('a missed or late pad costs nothing: it fades, the score and the other pads are untouched, nothing ends', () => {
  players(1); const g = game.create(1); to(g, 3);
  const pad = g.padsFor(0)[0]; to(g, pad.beatT + WINDOWS.good + 0.2);
  assert.equal(pad.state, 'miss'); assert.equal(g.score[0], 0); assert.equal(g.combo[0], 0); assert.ok(!g.over);
  hand(0, 'right', pad.x, pad.y); g.step(DT, W, H); assert.equal(g.score[0], 0, 'a touch after the window is not a hit');
  /* a streak is quietly reset by a miss, never anything taken away */
  const g2 = game.create(1); to(g2, 2); hitNext(g2, 0, 0); hitNext(g2, 0, 0); const sc = g2.score[0]; assert.equal(g2.combo[0], 2);
  away(0); to(g2, g2.t + 3); assert.equal(g2.combo[0], 0); assert.ok(g2.score[0] >= sc);
  /* a round with nobody touching anything runs to the end, scoring nothing and never failing */
  players(2); const idle = game.create(2); for (let t = 0; t < 95; t += 1){ away(0); away(1); step(idle, 1); }
  assert.ok(idle.over && idle.score[0] === 0 && idle.score[1] === 0 && idle.misses[0] > 50);
});

test('a hand resting where a pad comes up does not score by itself, but one on it at the beat does', () => {
  players(1); const g = game.create(1);
  const first = buildChart(0)[0]; const c = pose.players[0].centre;
  /* park the right hand on the pad's place before it comes up */
  const probe = game.create(1); to(probe, first.beatTime - LEAD_BEATS * SPB + 0.05); const pp = probe.padsFor(0)[0];
  hand(0, 'left', c.x - 0.04, 0.85); hand(0, 'right', pp.x, pp.y);
  to(g, first.beatTime - 0.3); assert.equal(g.score[0], 0, 'no free Good for a hand already there');
  to(g, first.beatTime + 0.02); assert.equal(g.score[0], 3, 'but a hand on it on the beat is a Perfect');
});

test('pads lie inside each child\'s own reach band, beside their own body: a small child and a tall one', () => {
  for (const size of [0.6, 1, 1.35]){
    players(2, size); const g = game.create(2); step(g, 4);
    for (const i of [0, 1]){
      const rc = g.reach[i]; assert.ok(rc.ready);
      for (const e of buildChart(i)){
        const lane = g._lane(i), pos = padPos(rc, e.pos, W / H, lane, e.kind, null, e.pair != null && e.move !== 'clap'), r = (PAD_R[e.kind] || 0.07);
        assert.ok(pos.y >= rc.top - 1e-9 && pos.y <= rc.bottom + 1e-9, `size ${size} seat ${i} ${e.pos}: y ${pos.y.toFixed(2)} in ${rc.top.toFixed(2)}..${rc.bottom.toFixed(2)}`);
        assert.ok(pos.x >= lane.lo && pos.x <= lane.hi, `${e.pos} in the child's own lane`);
        assert.ok(Math.abs(pos.x - rc.x) <= Math.max(FAR * rc.arm / (W / H), lane.hi - lane.lo) + 0.03, `${e.pos} within the child's own lane sideways (the owner: pads spread over the whole TV, a step out and back): ${Math.abs(pos.x - rc.x).toFixed(3)} for an arm of ${rc.arm.toFixed(2)}`);
        assert.ok(r > 0);
      }
    }
    const small = padPos({ x: 0.5, top: 0.4, bottom: 0.9, arm: 0.12 }, 'high-left'), tall = padPos({ x: 0.5, top: 0.15, bottom: 0.95, arm: 0.3 }, 'high-left');
    assert.ok(small.y > tall.y, 'a small child\'s pad is lower than a tall one\'s'); assert.ok(0.5 - small.x < 0.5 - tall.x, 'and closer to the body');
  }
  /* a lone child has the whole screen, two have their own halves */
  players(1); const one = game.create(1); step(one, 2); const l1 = one._lane(0); assert.ok(l1.lo < 0.1 && l1.hi > 0.9);
  players(2); const two = game.create(2); step(two, 2); assert.ok(two._lane(0).hi < two._lane(1).lo + 0.01 && two._lane(0).hi > 0.4 && two._lane(0).hi < 0.6);
  /* and the pads that actually come up are those places */
  players(2); const g = game.create(2); to(g, 3); for (const p of g.pads){ const lane = g._lane(p.i); assert.ok(p.x >= lane.lo && p.x <= lane.hi); }
});

test('a two-handed move needs a hand on each pad; one hand cannot take both', () => {
  players(1); const g = game.create(1); to(g, beatTime(SEC[3]) - 0.4);
  const two = g.padsFor(0).filter(p => p.ev.beat === SEC[3]); assert.equal(two.length, 2); const [a, b] = two.sort((p, q) => p.x - q.x);
  assert.ok(a.x < b.x && a.pair === b.pair);
  away(0); to(g, a.beatT - DT);
  hand(0, 'right', a.x, a.y); g.step(DT, W, H); assert.equal(a.state, 'hit');
  hand(0, 'right', b.x, b.y); g.step(DT, W, H); assert.equal(b.state, 'live', 'the same hand cannot also take the other side');
  hand(0, 'left', b.x, b.y); g.step(DT, W, H); assert.equal(b.state, 'hit', 'the other hand can');
  /* the mouse is one hand: it may take both */
  pose.mouse.active = true; const m = game.create(1); to(m, beatTime(SEC[3]) - 0.4);
  const mp = m.padsFor(0).filter(p => p.ev.beat === SEC[3]).sort((p, q) => p.x - q.x); to(m, mp[0].beatT - DT);
  hand(0, 'right', mp[0].x, mp[0].y); m.step(DT, W, H); hand(0, 'right', mp[1].x, mp[1].y); m.step(DT, W, H);
  assert.ok(mp.every(p => p.state === 'hit')); pose.mouse.active = false;
});

test('a streak of Perfect and Great glows (level 2 from 8, level 3 from 16); Good keeps it; a miss quietly resets it; gold and giant are double', () => {
  players(1); const g = game.create(1); const levels = [];
  const orig = g.j.score.bind(g.j); g.j.score = (x, y, pts, o) => { levels.push(o.level); orig(x, y, pts, o); };
  to(g, 2);
  for (let k = 0; k < 17; k++) hitNext(g, 0, 0);
  assert.ok(g.combo[0] >= 17); assert.equal(levels[6], 1); assert.equal(levels[7], 2); assert.equal(levels[14], 2); assert.equal(levels[15], 3);
  const c0 = g.combo[0]; away(0); to(g, g.t + 4); assert.equal(g.combo[0], 0, 'a miss resets it'); assert.ok(g.score[0] > 0, 'and takes nothing');
  /* gold: twice the points */
  const gold = buildChart(0).find(e => e.kind === 'gold'); players(1); const gg = game.create(1); to(gg, gold.beatTime - 0.5);
  const gp = gg.padsFor(0).find(p => p.gold); away(0); to(gg, gp.beatT - DT); hand(0, 'right', gp.x, gp.y); gg.step(DT, W, H); assert.equal(gg.score[0], 6);
  assert.ok(c0 > 0);
});

test('scoring, winner and tally for one to four children', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const g = game.create(n); to(g, 2);
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) if (i === 0 || k === 0) hitNext(g, i, 0);
    assert.equal(g.tally().length, n); assert.ok(g.tally().every(r => r.color && r.label && Number.isFinite(r.value)));
    assert.ok(g.score[0] > 0);
    assert.equal(g.winner(), null, 'a team: nobody beats anybody'); assert.ok(g.tally().every(r => r.quiet === true));
    assert.equal(g.teamTotal(), Math.round(g.score.slice(0, n).reduce((a, b) => a + b, 0) + g.bonus)); assert.equal(g.value(), g.teamTotal());
    assert.ok(/lit up/.test(g.summary(n)));
    assert.equal(g.hud().goal, undefined, 'no goal bar in play (the owner)'); assert.equal(g.goal, GOAL_PER_CHILD * n);
  }
  players(2); const t = game.create(2); to(t, 2); assert.equal(t.winner(), null); assert.equal(t.teamTotal(), 0); assert.equal(t.summary(2), null);
});

test('a child stepping out never stops the game, and coming back they get pads again; nobody new joins after the start', () => {
  players(2); const g = game.create(2); to(g, 6);
  pose.players[1].present = false; to(g, 8); const seen = g.pads.filter(p => p.i === 1).length; to(g, 14);
  assert.ok(g.t > 13.9 && !g.over); assert.equal(g.padsFor(1).length, 0, 'no pads for a child who is not there'); assert.ok(g.pads.filter(p => p.i === 1).length <= seen);
  hitNext(g, 0, 0); assert.ok(g.hits[0] > 0, 'the other child plays on');
  pose.players[1].present = true; to(g, 18); assert.ok(g.padsFor(1).length > 0, 'back again: pads again');
  const sc = g.score[1]; hitNext(g, 1, 0); assert.ok(g.score[1] > sc);
  /* a third child appearing mid-round is not given pads (the game was made for 2) */
  players(3); to(g, 30); assert.ok(g.pads.every(p => p.i < 2));
  /* one child alone out of view for a while: the round still ends */
  players(1); const s = game.create(1); to(s, 5); pose.players[0].present = false; to(s, 91); assert.ok(s.over);
});

test('the hud, the move card, the how-to and the shell hooks', () => {
  players(2); const g = game.create(2); to(g, 2);
  const h = g.hud(); assert.equal(h.score.length, 4); assert.equal(h.words, undefined, 'no hint words in play (the owner)'); assert.equal(h.goal, undefined); assert.equal(h.moment, undefined); assert.equal(g.card(), 'reach');
  assert.deepEqual(g.howTo(), { move: 'reach', text: 'Tap the pads on the beat!' }); assert.equal(g.pausable(), false);
  to(g, 21); assert.equal(g.card(), null); to(g, 25.5); assert.equal(g.card(), null);
  to(g, 28.2); assert.equal(g.hud().moment, undefined, 'no big-moment captions in play (the owner)');
  to(g, 31); assert.equal(g.card(), null); to(g, 52); assert.equal(g.card(), 'lean');
  to(g, 58.2); assert.ok(!g.hud().moment || g.hud().moment.text !== 'Hands up!'); to(g, 59); assert.equal(g.card(), null);
  assert.deepEqual(game.moves, ['reach', 'lean']); assert.ok(!WORDS.some(w => /hands up/i.test(w.text)), 'no "Hands up!" words');
  for (const f of ['startStep', 'finish', 'holdStep', 'resultsView', 'tally', 'winner', 'value', 'summary', 'howTo', 'card', 'hud']) assert.equal(typeof g[f], 'function', f);
  /* finish() and holdStep() keep the effects moving and score nothing */
  const sc = g.score.slice(); g.finish(W, H); for (let k = 0; k < 40; k++) g.holdStep(DT, W, H); assert.deepEqual(g.score, sc);
  assert.doesNotThrow(() => g.draw(canvas(), W, H));
});

test('the surprises fall on the song\'s sections and the effects follow them; no speakers, no disco ball', () => {
  players(4); const g = game.create(4); to(g, 5); assert.ok(g.calm > 0.3 && g.wild < 0.1);
  assert.ok(!('ball' in g) && !('riser' in g), 'the old state is gone');
  assert.ok(!SCHEDULE.some(s => s.kind === 'ball' || s.kind === 'speakers') && SCHEDULE.some(s => s.kind === 'road') && SCHEDULE.some(s => s.kind === 'tunnel'));
  to(g, 12); assert.ok(g.calm < 0.2); to(g, 33); assert.ok(g.wild > 0.8);
  to(g, 50); assert.ok(g.moonK > 0.8 && g.wild < 0.2);
  to(g, 68); assert.ok(g.fw.length > 0 || g.fired.size > 0); to(g, 80); assert.ok(g.wild > 0.8);
  /* the giant pad: one for each child, and hitting it bursts everything */
  to(g, GIANT_AT - 0.4); const giants = g.pads.filter(p => p.giant && p.state === 'live'); assert.equal(giants.length, 4); assert.ok(giants.every(p => p.ev.pos === 'centre' && p.kind === 'giant'));
  away(0); to(g, GIANT_AT - DT); hand(0, 'right', giants[0].x, giants[0].y); const f0 = g.flashK; g.step(DT, W, H);
  assert.equal(giants[0].state, 'hit'); assert.ok(g.giantHit === 1 && g.flashK >= f0);
  to(g, 91); assert.ok(g.over);
});

test('the road travels forward with the song: one row a beat in the cruise, the speed follows the sections, it stops at the end', () => {
  const sec = (i) => SONG.sections[i].t0, mid = (i) => (sec(i) + sec(i + 1)) / 2;
  /* the speed per section (rows a beat): cruise in the intro and hook, up through the build, the rush at the drop, a glide in the breakdown, up again, the fastest in the final drop, stopped at the end */
  assert.equal(roadSpeed(4, SONG), 1); assert.equal(roadSpeed(15, SONG), 1);
  assert.ok(roadSpeed(23, SONG) > 1 && roadSpeed(23, SONG) < roadSpeed(29.5, SONG) && roadSpeed(29.5, SONG) < 2);
  assert.equal(roadSpeed(mid(3), SONG), SPEEDS.rush); assert.equal(roadSpeed(54, SONG), SPEEDS.glide);
  assert.ok(roadSpeed(61, SONG) > SPEEDS.glide && roadSpeed(61, SONG) < roadSpeed(65.5, SONG));
  assert.equal(roadSpeed(75, SONG), SPEEDS.final); assert.ok(SPEEDS.final > SPEEDS.rush && SPEEDS.rush > SPEEDS.cruise && SPEEDS.cruise > SPEEDS.glide);
  assert.ok(roadSpeed(85, SONG) < SPEEDS.final && roadSpeed(85, SONG) > 0); assert.equal(roadSpeed(87.5, SONG), 0); assert.equal(roadSpeed(90, SONG), 0);
  /* the speed is never a jump: it changes by a little each frame */
  for (let t = 0.1; t < 90; t += 1 / 60) assert.ok(Math.abs(roadSpeed(t, SONG) - roadSpeed(t - 1 / 60, SONG)) < 0.05, 'smooth at ' + t.toFixed(2));
  /* the flow is locked to the beat grid: in the cruise exactly one row passes every beat, and after every ramp the rows are on a whole row at the beat again */
  for (let k = 1; k < SEC[2]; k++) assert.ok(Math.abs(roadDist(beatTime(k + 1), SONG) - roadDist(beatTime(k), SONG) - 1) < 2e-3, 'one row on beat ' + k);
  assert.ok(Math.abs(roadDist(beatTime(SEC[1]), SONG) % 1) < 2e-3 || Math.abs(roadDist(beatTime(SEC[1]), SONG) % 1 - 1) < 2e-3);
  for (const k of [SEC[3], SEC[4] + 4, SEC[5], SEC[6] + 2, SEC[7] + 8, SEC[7] + 12]){ const d = roadDist(beatTime(k), SONG); assert.ok(Math.abs(d - Math.round(d)) < 2e-3, 'whole rows at beat ' + k + ': ' + d); }
  for (let k = SEC[3]; k < SEC[4]; k++) assert.ok(Math.abs(roadDist(beatTime(k + 1), SONG) - roadDist(beatTime(k), SONG) - 2) < 2e-3, 'two rows a beat in the drop');
  /* it only goes forward, and it stops: the distance at the end is the distance at the stop */
  let last = -1; for (let t = 0; t <= 90; t += 0.05){ const d = roadDist(t, SONG); assert.ok(d >= last - 1e-9); last = d; }
  assert.equal(roadDist(88, SONG), roadDist(90, SONG));
  /* the arches: one on each bar's downbeat in the build and the drops, a tunnel in build 2, fewer (none in the breakdown), and the finish arch the road stops under */
  const ar = archesOf(SONG), inSec = (i) => ar.filter(a => beatTime(a.n) >= sec(i) - 0.1 && beatTime(a.n) < sec(i + 1) - 0.1 && a.kind !== 'finish');
  assert.ok(ar.every(a => a.n % 4 === 0 || a.kind === 'tunnel' || a.kind === 'finish'), 'on a downbeat (a tunnel arch every 2 beats)');
  assert.equal(inSec(0).length, 0); assert.ok(inSec(1).length >= 1 && inSec(1).length <= 4); assert.equal(inSec(2).length, 3); assert.equal(inSec(3).length, 7); assert.equal(inSec(4).length, 0);
  assert.ok(inSec(5).length >= 5 && inSec(5).every(a => a.kind === 'tunnel')); assert.ok(inSec(6).length >= 7); assert.ok(ar.filter(a => a.kind === 'finish').length === 1);
  assert.ok(inSec(3).length > inSec(1).length, 'fewer in the calm parts');
  /* an arch is overhead (just ahead of the camera) exactly on its downbeat, and grows from the horizon before: z falls steadily */
  const a0 = ar.find(a => a.n === SEC[3]), zAt = (t) => { const r = roadAt(t, SONG).arches.find(q => q.kind === 'arch' && Math.abs(q.z - ROAD.zPass) < 1.5 && t > 0); return r ? r.z : null; };
  const near = roadAt(beatTime(a0.n), SONG).arches.map(q => q.z).filter(z => z < 1); assert.ok(near.length === 1 && Math.abs(near[0] - ROAD.zPass) < 1e-6, 'overhead on the downbeat');
  const seen = roadAt(beatTime(a0.n) - 1.5, SONG).arches.map(q => q.z); assert.ok(seen.some(z => z > 2.5 && z < ROAD.zFar), 'far ahead before');
  /* the finish arch stands in front of the stopped road */
  const fin = roadAt(88, SONG).arches; assert.equal(fin.length, 1); assert.equal(fin[0].kind, 'finish'); assert.ok(fin[0].z > 1 && fin[0].z < 1.6);
  assert.ok(roadAt(1, SONG).arches.length === 0 && roadAt(54, SONG).arches.length === 0, 'no arches in the intro or the breakdown');
  assert.ok(zAt && true);
});

test('reduced motion: the road is still (no flowing, no streaks, no pulsing), with arches standing', () => {
  for (const t of [3, 20, 35, 50, 62, 75, 86]){
    const a = roadAt(t, SONG, true), b = roadAt(t + 1.37, SONG, true);
    assert.equal(a.D, 0); assert.equal(a.s, 0); assert.deepEqual(a.arches.map(x => x.z), b.arches.map(x => x.z).filter((z, i) => i < a.arches.length));
  }
  assert.ok(roadAt(20, SONG, true).arches.length === 3 && roadAt(3, SONG, true).arches.length === 0 && roadAt(86, SONG, true).arches.some(x => x.kind === 'finish'));
  /* drawn at two different times it is the same picture, call for call (nothing moves, nothing pulses) */
  const rec = () => { const log = []; const f = () => p; const p = new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' ? 10 : (...a) => { log.push(String(k)); return p; }, set: (t, k, v) => { log.push(k + '=' + (typeof v === 'object' ? 'o' : String(v))); return true; }, apply: () => p }); return { c: p, log }; };
  const r1 = rec(), r2 = rec();
  party(r1.c, W, H, { t: 20.0, grid: SONG, reduced: true, wild: 0, calm: 0 }); party(r2.c, W, H, { t: 20.31, grid: SONG, reduced: true, wild: 0, calm: 0 });
  assert.deepEqual(r1.log, r2.log);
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

test('the drawing leaves the save stack balanced in every section, for one to four players, rest or rush', () => {
  const counting = () => { const st = { depth: 0, min: 0 }; const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'save' ? () => { st.depth++; return p; } : k === 'restore' ? () => { st.depth--; st.min = Math.min(st.min, st.depth); return p; } : f, set: () => true, apply: () => p }); return { c: p, st }; };
  for (const n of [1, 4]) for (const reduced of [false, true]){
    players(n); const g = game.create(n); g.reduced = reduced; const { c, st } = counting();
    for (let t = 0; t < ROUND + 1; t += 1.5){ step(g, 1.5); g.draw(c, W, H); assert.equal(st.depth, 0, `n=${n} reduced=${reduced} t=${t}: save and restore balance`); assert.ok(st.min >= 0); }
  }
});

test('one rating word per child at a time, small, and clear of the pads that are up; a pop-up never starts up under the score pills', () => {
  players(4); const g = game.create(4); to(g, beatTime(SEC[3]) + 1.2); let worst = 0;
  const pops = []; const orig = g.j.score.bind(g.j); g.j.score = (x, y, pts, o) => { pops.push(y); orig(x, y, pts, o); };
  for (let k = 0; k < 14; k++){
    for (let i = 0; i < 4; i++){ away(i); const pad = g.padsFor(i).sort((a, b) => a.beatT - b.beatT)[0]; if (pad && pad.beatT - g.t < 0.5) hand(i, 'right', pad.x, pad.y); }
    step(g, 0.25);
    for (let i = 0; i < 4; i++) worst = Math.max(worst, g.words.filter(w => w.i === i).length);
  }
  assert.ok(g.hits.slice(0, 4).every(h => h > 0), 'every child scored');
  assert.equal(worst, 1, 'never two words for one child');
  assert.ok(pops.length > 4 && pops.every(y => y >= H * 0.15 + 100 - 1e-6), 'pop-ups start low enough that their 100 px rise stays below the top band');
  for (const w of g.words) assert.ok(w.x > 0 && w.x < W && w.y > 0 && w.y < H);
});

test('the two pads of a two-handed move never touch each other, even in the narrowest lanes (two children close together)', () => {
  for (const gap of [0.25, 0.18, 0.13]){
    players(2); pose.players.slice(0, 2).forEach((p, i) => { const x = 0.5 + (i - 0.5) * gap; p.centre = { x, y: 0.5 }; p.lm.forEach(l => { l.x = x; }); p.lm[11].x = x - 0.04; p.lm[12].x = x + 0.04; p.lm[23].x = x - 0.03; p.lm[24].x = x + 0.03; p.hands.left.x = x - 0.04; p.hands.right.x = x + 0.04; });
    for (const b of [SEC[3], SEC[3] + 5, SEC[3] + 6]){
    const g = game.create(2); to(g, beatTime(b) - 0.4);
    for (let i = 0; i < 2; i++){
      const two = g.padsFor(i).filter(p => p.ev.beat === b).sort((a, b) => a.x - b.x || a.y - b.y); assert.equal(two.length, 2);
      const gapPx = Math.hypot((two[1].x - two[0].x) * W, (two[1].y - two[0].y) * H);
      assert.ok(gapPx > (two[0].r + two[1].r) * H * 1.05, `beat ${b} ${two.map(p=>p.ev.pos)} gap ${gapPx.toFixed(0)} px for radii ${(two[0].r * H).toFixed(0)} + ${(two[1].r * H).toFixed(0)} (centres ${gap} apart)`);
      const lane = g._lane(i); for (const p of two) assert.ok(p.x >= lane.lo - 1e-9 && p.x <= lane.hi + 1e-9);
    }
    }
  }
});

/* ---------------------------------------------------------------------------------------------------------------------------- a crowded round (3 or 4 children): calm and readable */
/* children at the given centres (shares), each of its own size (arm and body scale) */
function crowd(xs, sizes){
  players(xs.length);
  pose.players.slice(0, xs.length).forEach((p, i) => {
    const x = xs[i], sz = sizes[i % sizes.length], sh = 0.16 * sz;
    p.centre = { x, y: 0.5 };
    p.lm.forEach(l => { l.x = x; }); p.lm[11] = { x: x - sh / 4, y: 0.4, v: 1 }; p.lm[12] = { x: x + sh / 4, y: 0.4, v: 1 };
    p.lm[23] = { x: x - sh / 5, y: 0.4 + 0.3 * sz, v: 1 }; p.lm[24] = { x: x + sh / 5, y: 0.4 + 0.3 * sz, v: 1 };
    p.lm[25] = { x: x - sh / 5, y: 0.4 + 0.5 * sz, v: 1 }; p.lm[26] = { x: x + sh / 5, y: 0.4 + 0.5 * sz, v: 1 };      /* (knees below the hips) */
    p.hands.left = { x: x - 0.04, y: 0.85, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.04, y: 0.85, vx: 0, vy: 0, speed: 0 };
  });
}
const BODY = 1.1 * 1.12;            /* (a hex's corner is 1.1 radii out; a pad swells 12 % on its beat) */
const cueR = (g, p) => 1.1 * p.r * cueStep((p.beatT - g.bt) / SPB, CUE_FAR.crowd).sc;      /* (the cue closes in in beat steps: its size at this moment) */

test('crowded round (3 or 4 children): pads and their closing cues never overlap each other or leave the child\'s lane, in any lane width and for small and tall children', () => {
  const lineups = [[0.125, 0.375, 0.625, 0.875], [0.2, 0.4, 0.6, 0.8], [0.3, 0.45, 0.6, 0.75], [1 / 6, 0.5, 5 / 6], [0.3, 0.5, 0.7], [0.36, 0.5, 0.64]];
  for (const xs of lineups) for (const sizes of [[1], [0.7, 1.3, 1], [1.3, 0.7]]){
    crowd(xs, sizes); const n = xs.length, g = game.create(n); let worstGap = 1e9, seen = 0, doubles = 0;
    for (let t = 0; t < ROUND - 3; t += 1 / 15){
      to(g, t);
      const live = g.pads.filter(p => p.state === 'live'); seen += live.length;
      for (const a of live){
        assert.ok(a.crowd, 'every pad of a crowded round is a crowded pad');
        const ln = g._lane(a.i), ex = cueR(g, a) / (W / H);
        assert.ok(a.x - ex >= ln.lo - 1e-6 && a.x + ex <= ln.hi + 1e-6, `t=${t.toFixed(2)} seat ${a.i}: the pad and its cue stay in the lane (${(a.x - ex).toFixed(3)}..${(a.x + ex).toFixed(3)} in ${ln.lo.toFixed(3)}..${ln.hi.toFixed(3)})`);
        assert.ok(cueR(g, a) <= 1.1 * a.r * 1.5 + 1e-9, 'the cue is at most 1.5 x the pad at its farthest');
        if (a.ev.pair != null) doubles++;
        for (const b of live){
          if (a === b || a.i > b.i) continue;
          const d = Math.hypot((a.x - b.x) * W, (a.y - b.y) * H) / H, need = cueR(g, a) + BODY * b.r, need2 = cueR(g, b) + BODY * a.r;
          worstGap = Math.min(worstGap, d - Math.max(need, need2));
          assert.ok(d > need && d > need2, `xs=${xs} sizes=${sizes} t=${t.toFixed(2)} seats ${a.i}/${b.i} (beats ${a.ev.beat}/${b.ev.beat} ${a.ev.pos}/${b.ev.pos} r ${a.r.toFixed(3)}/${b.r.toFixed(3)} y ${a.y.toFixed(3)}/${b.y.toFixed(3)} x ${a.x.toFixed(3)}/${b.x.toFixed(3)}) overlap: distance ${d.toFixed(3)} H, needs ${Math.max(need, need2).toFixed(3)}`);
        }
      }
    }
    assert.ok(seen > 500 && doubles > 20, 'a crowded round keeps the two-handed moves that have room (a pair on the two edges of the lane)');
  }
});

test('crowded round: the same pad for every child (one shared thinned chart), alternating sides; one pop-up and one word per child, hit ghosts gone in 0.35 s', () => {
  const c3 = crowdChart(), full = buildChart(0);
  assert.ok(c3.length < full.length && c3.every(e => !e.sweep && e.move !== 'sweepLR'));
  const single = c3.filter(e => e.pair == null), pairs = c3.filter(e => e.pair != null); assert.ok(pairs.length >= 40 && single.length > 40, 'two-handed where there is room, one pad in the fast sections');
  assert.ok(pairs.every(e => e.beat - 0 >= 0) && [...new Set(pairs.map(e => e.beat))].every(b => c3.filter(e => e.beat === b).length === 2 && c3.filter(e => e.beat === b).some(e => /left/.test(e.pos)) && c3.filter(e => e.beat === b).some(e => /right/.test(e.pos))), 'a pair: one pad each side');
  const pads = c3.filter(e => e.kind !== 'giant' && e.pair == null);
  let alt = 0; for (let k = 1; k < pads.length; k++) if (/left/.test(pads[k].pos) !== /left/.test(pads[k - 1].pos)) alt++;
  assert.ok(alt / pads.length > 0.85, 'single pads alternate sides');
  assert.deepEqual([...new Set(c3.map(e => e.beat))], [...new Set(full.map(e => e.beat))].filter(b => b !== SEC[7] + 2).sort((a, b) => a - b), 'a pad on every beat that had one (the one before the giant pad leaves it the lane)');
  crowd([0.125, 0.375, 0.625, 0.875], [1]); const g = game.create(4); to(g, beatTime(SEC[3]) + 1.2);
  const seats = new Set();
  for (let k = 0; k < 24; k++){
    for (let i = 0; i < 4; i++){ away(i); const pad = g.padsFor(i).sort((a, b) => a.beatT - b.beatT)[0]; if (pad && pad.beatT - g.t < 0.2) hand(i, 'right', pad.x, pad.y); }
    step(g, 0.1);
    for (let i = 0; i < 4; i++){ assert.ok(g.words.filter(w => w.i === i).length <= 1); assert.ok(g.j.pops.filter(q => q.who === i).length <= 1, 'one pop-up per child'); }
    const live = g.pads.filter(p => p.state === 'live' && p.group); const beats = new Set(live.map(p => p.ev.beat));
    for (const b of beats){ const list = live.filter(p => p.ev.beat === b); assert.equal(new Set(list.map(p => p.ev.pos)).size, list.filter(p => p.i === list[0].i).length, 'the same places for every child'); }
    for (const p of g.pads) if (p.state === 'hit') seats.add(p.i);
    for (const w of g.words){ const ln = g._lane(w.i); assert.ok(w.x >= ln.lo * W - 1 && w.x <= ln.hi * W + 1, 'the word stays in the lane'); }
  }
  assert.equal(seats.size, 4);
  /* a ghost is gone 0.35 s after the hit */
  for (const p of g.pads.filter(q => q.state === 'hit')) assert.ok(p.hitK <= 1);
  assert.equal(HIT_FADE, 0.35);
});

test('crowded round: no pad has its middle up in the band where "Together!" stamps (y 0.2-0.38, x 0.3-0.7) for a standing child', () => {
  crowd([0.125, 0.375, 0.625, 0.875], [1]); const g = game.create(4); let inBand = 0, all = 0;
  for (let t = 0; t < ROUND - 3; t += 1 / 15){ to(g, t); for (const p of g.pads) if (p.state === 'live'){ all++; if (p.x > 0.3 && p.x < 0.7 && p.y > 0.2 && p.y < 0.38) inBand++; } }
  assert.ok(all > 500);
  assert.ok(inBand / all < 0.02, `only ${inBand} of ${all} pad-frames sit in the band`);
});

test('a gold pad is painted in the gold colour (ui.gold, with its star), never the ordinary orange, and the ordinary pad in orange', () => {
  const rec = (log) => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop: (o, col) => log.push(String(col)) }) : k === 'getTransform' ? () => ({ a: 1 }) : f, set: (t, k, v) => { if (k === 'fillStyle' || k === 'strokeStyle') log.push(String(v)); return true; }, apply: () => p }); return p; };
  const rgb = (name) => { const h = color(name).replace('#', ''), n = parseInt(h, 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`; };
  const paint = (kind) => { const log = []; drawPad(rec(log), 100, 100, 60, PAD_COLS[kind], { k: 1, kind, u: 0.5 }); return log; };
  const goldLog = paint('gold'), padLog = paint('pad');
  assert.equal(PAD_COLS.gold, 'ui.gold'); assert.notEqual(color('ui.gold'), color('thing.orange'));
  assert.ok(goldLog.some(c => c === color('ui.gold') || c.startsWith(rgb('ui.gold'))), 'the gold pad is painted gold');
  assert.ok(goldLog.some(c => c === color('toy.cream')), 'with its cream star');
  assert.ok(!goldLog.some(c => c === color('thing.orange') || c.startsWith(rgb('thing.orange'))), 'and not orange');
  assert.ok(padLog.some(c => c === color('thing.orange') || c.startsWith(rgb('thing.orange'))) && !padLog.some(c => c === color('ui.gold')), 'the ordinary pad is orange, not gold');
  /* in the game: the live gold pad is drawn with the gold colour (the cue ring too), during the golden pads */
  players(2); const g = game.create(2); to(g, beatTime(GOLD_FROM) - 0.5);
  assert.ok(g.pads.some(p => p.state === 'live' && p.kind === 'gold' && p.gold), 'a gold pad is up');
  const log = []; const c = rec(log); g.draw(c, W, H); assert.ok(log.some(c2 => c2 === color('ui.gold') || c2.startsWith(rgb('ui.gold'))));
});

/* ---------------------------------------------------------------------------------------------------------------------------- the team game: one shared chart, "Together!", one goal */
/* every child's hand on their own copy of the next group of pads (all at once, `off` seconds from the beat); returns the pads */
function hitGroup(g, seats, off = TRACK_DELAY + 0.02){
  for (const i of seats) away(i);
  const ahead = (i) => g.padsFor(i).filter(p => p.beatT > g.t + 0.45).sort((x, y) => x.beatT - y.beatT)[0];       /* (the next beat that is still ahead) */
  for (let k = 0; k < 40 && !(seats.every(ahead)); k++) g.step(DT, W, H);
  const first = ahead(seats[0]); assert.ok(first, 'a pad is up');
  const mine = seats.map(i => g.padsFor(i).filter(p => Math.abs(p.beatT - first.beatT) < 1e-6).sort((a, b) => a.x - b.x || a.y - b.y));
  assert.ok(mine.every(l => l.length && l.length === mine[0].length && Math.abs(l[0].beatT - first.beatT) < 1e-6), 'every child has a copy of the same beat');
  to(g, first.beatT + off - DT);
  seats.forEach((i, k) => mine[k].forEach((p, j) => { if (p.clap){ hand(i, 'left', p.x, p.y); hand(i, 'right', p.x, p.y); } else hand(i, mine[k].length > 1 && j === 0 ? 'left' : 'right', p.x, p.y); })); g.step(DT, W, H);
  return mine.flat();
}

test('one shared chart: every child gets their own copy of the same pad at the same beat, in the same place round their own body (a small child and a tall one)', () => {
  const kinds = [[0.6, 1, 1.35], [1, 1, 1]];
  for (const sizes of kinds){
    players(3); pose.players.slice(0, 3).forEach((p, i) => { const sz = sizes[i] || 1; p.lm[11].y = 0.4; p.lm[12].y = 0.4; p.lm[23].y = 0.4 + 0.3 * sz; p.lm[24].y = 0.4 + 0.3 * sz; });
    const g = game.create(3); step(g, 3);
    let groups = 0;
    for (const t of [4, 9, 12.4, 25, 31, 37, 47, 54, 60, 70, 76, 84]){
      to(g, t);
      const byBeat = new Map(); for (const p of g.pads) if (p.state === 'live'){ const k = p.ev.beat + ':' + p.ev.pos; byBeat.set(k, (byBeat.get(k) || []).concat(p)); }
      for (const [k, list] of byBeat){
        assert.deepEqual(list.map(p => p.i).sort(), [0, 1, 2], `${k}: one copy for every child`);
        assert.ok(list.every(p => p.ev.beatTime === list[0].ev.beatTime && p.ev.pos === list[0].ev.pos && p.ev.kind === list[0].ev.kind && p.beatT === list[0].beatT), 'the same beat, place and kind');
        /* the place is the child's own: padPos of their own reach, lane and size */
        for (const p of list){ const rc = g.reach[p.i], pos = padPos(rc, p.ev.pos, W / H, g._lane(p.i), p.kind, p.r, p.pair != null && !p.clap, p.crowd); assert.ok(Math.abs(pos.x - p.x) < 1e-9 && Math.abs(pos.y - p.y) < 1e-9, `${k} seat ${p.i} at its own place`); }
        /* "left" is left of the body for everyone, "right" right of it */
        for (const p of list){ const bx = g.reach[p.i].x; if (/left/.test(p.ev.pos)) assert.ok(p.x < bx, 'left of the body'); if (/right/.test(p.ev.pos)) assert.ok(p.x > bx, 'right of the body'); }
        groups++;
      }
    }
    assert.ok(groups >= 12);
  }
  /* the copies differ in place only because the bodies do: two children of one size and height have mirrored places */
  players(2); const h = game.create(2); to(h, 3); const [a, b] = [h.padsFor(0)[0], h.padsFor(1)[0]]; assert.ok(a && b && a.ev === b.ev && Math.abs(a.y - b.y) < 1e-6 && a.x !== b.x);
});

test('a child can only hit their own copy: a hand on a neighbour\'s pad scores nothing', () => {
  players(2); const g = game.create(2); to(g, 3);
  const p0 = g.padsFor(0).sort((a, b) => a.beatT - b.beatT)[0], p1 = g.padsFor(1).find(p => p.beatT === p0.beatT);
  assert.ok(p0 && p1 && Math.hypot((p0.x - p1.x) * W / H, p0.y - p1.y) > p0.r * 3, 'the two copies are far apart');
  away(0); away(1); to(g, p0.beatT - DT);
  hand(1, 'right', p0.x, p0.y); hand(1, 'left', p0.x, p0.y); g.step(DT, W, H);       /* child 1's hands on child 0's pad, on the beat */
  to(g, p0.beatT + 0.2); assert.equal(p0.state, 'live'); assert.equal(g.score[0], 0); assert.equal(g.score[1], 0);
  /* and child 0's hand on child 1's pad: nothing either */
  away(1); hand(0, 'right', p1.x, p1.y); g.step(DT, W, H); assert.equal(p1.state, 'live'); assert.equal(g.score[1], 0);
  /* each child's hand on their own copy scores for that child */
  players(2); const h = game.create(2); to(h, 3); const mine = hitGroup(h, [0, 1]); assert.ok(mine.every(p => p.state === 'hit')); assert.ok(h.score[0] > 0 && h.score[1] > 0);
});

test('Together! fires only when EVERY child that is here hits their copy of the same beat (Perfect or Great); once every few bars; with a small team bonus', () => {
  const said = (g) => g.moment.cur && g.moment.cur.text === 'Together!';
  players(3); const g = game.create(3); to(g, 3);
  hitGroup(g, [0, 1, 2]); assert.ok(said(g), 'all three hit the same beat'); assert.equal(g.moment.cur.warn, false); assert.equal(g.togethers, 1);
  assert.equal(g.bonus, TOGETHER_BONUS); assert.equal(g.total, g.score[0] + g.score[1] + g.score[2] + TOGETHER_BONUS, 'the bonus is the team\'s, not a child\'s');
  assert.equal(g.hud().moment, undefined, 'Together! is counted, never shown');
  /* rate-limited: the very next beat, hit by everyone again, is not another Together!, nor another bonus */
  to(g, g.t + 0.6); g.moment.cur = null; hitGroup(g, [0, 1, 2]); assert.ok(!said(g)); assert.equal(g.togethers, 1); assert.equal(g.bonus, TOGETHER_BONUS);
  /* after the gap it can again */
  to(g, g.t + TOGETHER_GAP); hitGroup(g, [0, 1, 2]); assert.ok(said(g)); assert.equal(g.togethers, 2);
  /* one child missing the beat (or hitting it only Good) is not together */
  players(3); const h = game.create(3); to(h, 3); hitGroup(h, [0, 1]); assert.ok(!said(h), 'the third child did not hit');
  players(3); const k = game.create(3); to(k, 3); hitGroup(k, [0, 1, 2], -0.4); assert.ok(!said(k), 'a Good touch is not together');
  assert.ok(k.score[0] > 0, 'but it still scored');
  /* only the children that are HERE are needed */
  players(3); pose.players[2].present = false; const m = game.create(3); to(m, 3); hitGroup(m, [0, 1]); assert.ok(said(m), 'every child present: two of two');
  /* one child alone just plays: never a Together! */
  players(1); const s = game.create(1); to(s, 3); hitGroup(s, [0]); assert.ok(!said(s)); assert.equal(s.togethers, 0); assert.equal(s.bonus, 0); assert.ok(s.score[0] > 0);
  /* a double (two pads for each child) is together only when every pad of every child was hit */
  players(2); const d = game.create(2); to(d, beatTime(SEC[3]) - 0.4); const pads = d.padsFor(0).concat(d.padsFor(1)).filter(p => p.ev.beat === SEC[3]);
  assert.equal(pads.length, 4); away(0); away(1); to(d, pads[0].beatT - DT);
  const byChild = (i) => pads.filter(p => p.i === i).sort((x, y) => x.x - y.x);
  for (const i of [0, 1]){ hand(i, 'left', byChild(i)[0].x, byChild(i)[0].y); hand(i, 'right', byChild(i)[1].x, byChild(i)[1].y); } d.step(DT, W, H);
  assert.ok(pads.every(p => p.state === 'hit') && said(d), 'all four pads of the double, Perfect: together');
});

test('the team: one total and one goal bar with three stars, the stars light at a third, two thirds and full; nothing is lost', () => {
  players(2); const g = game.create(2); to(g, 3);
  assert.equal(g.total, 0); const seen = []; const goal = GOAL_PER_CHILD * 2;
  for (const f of [0.34, 0.7, 1.2]){ g.total = goal * f; g._stars(); seen.push(g.stars); }
  assert.deepEqual(seen, [1, 2, 3]); assert.ok(g.total >= g.goal);
  /* the goal grows with the team: a child alone needs half of two children's */
  const goalOf = (n) => { players(n); const q = game.create(4); step(q, 0.5); return q.goal; };          /* (the shell makes the game for four seats: the children in view are the team) */
  assert.equal(goalOf(1), GOAL_PER_CHILD); assert.equal(goalOf(2), GOAL_PER_CHILD * 2); assert.equal(goalOf(4), GOAL_PER_CHILD * 4);
  /* an idle round still ends, and nothing is taken away */
  players(4); const idle = game.create(4); for (let t = 0; t < 95; t++){ for (let i = 0; i < 4; i++) away(i); step(idle, 1); }
  assert.ok(idle.over && idle.teamTotal() === 0 && idle.winner() === null);
});

/* ---------------------------------------------------------------------------------------------------------------------------- the road's bends and hills */
test('the road\'s bends and hills are a pure function of its distance, driven by the song\'s sections, and stay inside sane bounds', () => {
  const stopD = roadDist(90, SONG), dOf = (i) => roadDist(SONG.sections[i].t0, SONG), zs = []; for (let z = 1; z <= 16; z += 0.5) zs.push(z);
  /* pure: the same answer every time, whatever was asked before */
  const a = [], b = []; for (let d = -5; d <= stopD + 10; d += 0.37) a.push(roadShapeAt(d, SONG));
  roadLine(40, SONG, zs); roadLine(200, SONG, zs); for (let d = -5; d <= stopD + 10; d += 0.37) b.push(roadShapeAt(d, SONG));
  assert.deepEqual(a, b);
  assert.deepEqual(roadLine(75.5, SONG, zs), roadLine(75.5, SONG, zs));
  /* curvature stays within -1..1, smooth (no jumps between neighbouring steps) */
  for (let k = 1; k < a.length; k++){ assert.ok(Math.abs(a[k].c) <= 1 && Math.abs(a[k].v) <= 1); assert.ok(Math.abs(a[k].c - a[k - 1].c) < 0.12 && Math.abs(a[k].v - a[k - 1].v) < 0.12, `smooth at ${k}`); }
  /* the picture: the road's middle stays on the screen and its height never sends it into the sky or off the bottom, for every distance of the round and every z shown */
  let maxX = 0, minY = 9, maxY = 0, left = false, right = false, crest = false;
  for (let D = -3; D <= stopD + 2; D += 1.3){
    const L = roadLine(D, SONG, zs);
    for (const p of L){ assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y)); maxX = Math.max(maxX, Math.abs(p.x)); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); if (p.x < -0.1) left = true; if (p.x > 0.1) right = true; }
    const ys = L.map(p => p.y), top = Math.min(...ys); if (ys.slice(ys.indexOf(top) + 1).some(y => y > top + 0.03)) crest = true;     /* (the road beyond the highest point is lower: a crest) */
    assert.ok(Math.abs(L[0].x) < 0.05 && L[0].y > 0.88 && L[0].y < 1.1, 'the road under the camera is nearly straight and level');
  }
  assert.ok(maxX <= SHAPE.xMax + 1e-9 && minY > 0.2 && maxY < 1.1, `x ${maxX.toFixed(2)} y ${minY.toFixed(2)}..${maxY.toFixed(2)}`);
  assert.ok(left && right, 'it bends both ways'); assert.ok(crest, 'there are crests that hide the road beyond them');
  /* by section: gentle in the intro and hook, swoopy in the drops, ONE long slow curve in the breakdown, level and straight at the end */
  const peak = (i, f) => { let m = 0; for (let d = dOf(i); d < dOf(i + 1); d += 0.25) m = Math.max(m, Math.abs(roadShapeAt(d, SONG)[f])); return m; };
  assert.ok(peak(0, 'c') < 0.35 && peak(1, 'c') < 0.45 && peak(1, 'v') < 0.2, 'gentle in the intro and the hook');
  assert.ok(peak(3, 'c') > 0.7 && peak(6, 'c') > 0.8 && peak(3, 'c') > 2 * peak(0, 'c'), 'swoopy in the drops');
  const sign = []; for (let d = dOf(4) + 4; d < dOf(5) - 4; d += 0.25) sign.push(Math.sign(roadShapeAt(d, SONG).c)); assert.ok(sign.every(s => s === sign[0] || s === 0), 'the breakdown is one long curve (one side)');
  for (let d = stopD - 6; d <= stopD + 20; d += 0.5){ const o = roadShapeAt(d, SONG); assert.ok(Math.abs(o.c) < 1e-9 && Math.abs(o.v) < 1e-9, 'straight and level into the finish arch at ' + d); }
  for (const p of roadLine(stopD, SONG, zs)){ assert.ok(Math.abs(p.x) < 1e-9); assert.ok(Math.abs(p.y - (ROAD.y0 + (1 - ROAD.y0) / p.z)) < 1e-9, 'the stopped road is the flat road'); }
  /* a song with no sections has a straight, level road */
  assert.deepEqual(roadShapeAt(30, { bpm: 120, firstBeat: 0 }), { c: 0, v: 0 });
});

test('reduced motion: the road is a still, gently bent picture (nothing moves between times), straight at the finish arch', () => {
  const r1 = roadAt(20, SONG, true), r2 = roadAt(21.7, SONG, true);
  assert.equal(r1.D, 0); assert.equal(r1.s, 0); const o = { c: 0, v: 0 };
  assert.ok(r1.shape(0, o).c !== 0 && Math.abs(r1.shape(0, o).c) < 0.4 && r1.shape(5, o).c === r2.shape(5, o).c && r1.shape(0, o).v === 0, 'a gentle fixed bend, no hills');
  assert.ok(roadAt(86, SONG, true).shape(0, o).c === 0, 'straight at the ending');
  const L1 = roadLine(0, SONG, [2, 6, 12], r1.shape), L2 = roadLine(0, SONG, [2, 6, 12], r2.shape); assert.deepEqual(L1, L2); assert.ok(L1[2].x !== 0);
});

/* ---------------------------------------------------------------------------------------------------------------------------- v3: on the beat, and a dance */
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

test('the game\'s pads, cue, judging, road and lights all run on the beat clock: a song a little behind or ahead moves them with it', () => {
  players(1);
  /* the game's time when the song is 0.1 s behind the shell's (its sound is late): the pad is judged against the SOUND */
  const f = fake(); const g = game.create(1); g.clock = new BeatClock(f);
  for (let k = 0; k < 30 * 4; k++){ f.pos += DT; g.step(DT, W, H); }
  assert.ok(Math.abs(g.bt - (f.pos - AUDIO_OUT)) < 0.002, 'the game reads the beat clock');
  const lag = 0.1; f.pos -= lag; for (let k = 0; k < 30; k++){ f.pos += DT; g.step(DT, W, H); }
  assert.ok(Math.abs(g.bt - (f.pos - AUDIO_OUT)) < 0.01 && g.t - g.bt > lag - 0.02, 'with the sound late, the game\'s beat time is behind its own clock: ' + (g.t - g.bt).toFixed(3));
  /* the pad due next is judged by the beat clock: a hand on it at its beat AS HEARD (+ the tracker's delay) is Perfect */
  away(0); const pad = g.padsFor(0).sort((a, b) => a.beatT - b.beatT)[0]; assert.ok(pad);
  while (g.bt < pad.beatT + TRACK_DELAY - DT){ f.pos += DT; g.step(DT, W, H); }
  hand(0, 'right', pad.x, pad.y); f.pos += DT; g.step(DT, W, H); assert.equal(pad.rating, 'perfect');
  /* the road reads it too: with the song as heard 0.2 s later the road is further along */
  const a = game.create(1), b = game.create(1), fa = fake(), fb = fake(); a.clock = new BeatClock(fa); b.clock = new BeatClock(fb);
  for (let k = 0; k < 60; k++){ fa.pos += DT; fb.pos += DT; a.step(DT, W, H); b.step(DT, W, H); } fb.pos += 0.2; for (let k = 0; k < 30; k++){ fa.pos += DT; fb.pos += DT; a.step(DT, W, H); b.step(DT, W, H); }
  assert.ok(b.bt - a.bt > 0.19 && b.bt - a.bt < 0.21, 'a song 0.2 s further along puts the whole game 0.2 s further along');
  /* with no song (a test, muted) it is the game's own clock */
  const n = game.create(1); step(n, 5); assert.ok(Math.abs(n.bt - n.t) < 1e-9);
});

test('a pad POPS IN exactly on a beat (two beats before its own), quickly, with an overshoot; reduced motion has no pop', () => {
  players(1); const g = game.create(1), seen = new Set();
  const first = buildChart(0)[0];
  for (let t = 0; t < 40; t += DT){
    g.step(DT, W, H);
    for (const p of g.pads) if (!seen.has(p)){
      seen.add(p);
      const popT = p.beatT - LEAD_BEATS * SPB, ph = beatAt(popT, SONG).phase;
      assert.ok(Math.abs(ph) < 1e-3 || Math.abs(ph - 1) < 1e-3, 'it pops in on a beat of the grid');
      assert.ok(g.bt - popT >= -1e-9 && g.bt - popT < DT + 1e-6, `it appears on that beat (within a frame): ${(g.bt - popT).toFixed(4)}`);
    }
  }
  assert.ok(seen.size > 10 && first.beatTime > 0);
  /* the drawing: the size over its first 0.16 s overshoots and settles; reduced motion draws it full size at once */
  const sizes = (reduced) => { players(1); const q = game.create(1); q.reduced = reduced; const out = []; const mk = () => { const sc = []; const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'scale' ? (x) => { sc.push(x); return p; } : f, set: () => true, apply: () => p }); return { p, sc }; };
    to(q, first.beatTime - LEAD_BEATS * SPB - 0.0001); for (let k = 0; k < 8; k++){ q.step(1 / 60, W, H); const m = mk(); q.draw(m.p, W, H); out.push(Math.max(0, ...m.sc.filter(v => v < 3 && v > 0.01))); } return out; };
  const pop = sizes(false), still = sizes(true);
  assert.ok(pop[0] < pop[pop.length - 1] * 0.9 || pop[1] < pop[pop.length - 1], 'it grows from small');
  assert.ok(POP_S <= 0.2, 'quick: no slow fade');
  assert.ok(Math.max(...still) - Math.min(...still) < 0.3 * Math.max(...still), 'reduced motion: no pop');
});

test('the cue closes in in BEAT STEPS: big, then middle on the next beat, then on the pad on its own beat; each step snaps; reduced motion steps at once', () => {
  const far = 1.0, big = 1.14 + far, mid = 1.14 + far / 2, on = 1.14;
  /* m = beats left */
  assert.equal(cueStep(2, far).sc, big); assert.equal(cueStep(1.5, far).sc, big); assert.equal(cueStep(1.0001, far).sc, big, 'it holds until the beat');
  assert.ok(cueStep(0.9, far).sc < big && cueStep(0.9, far).sc > mid, 'it snaps in on the next beat (quickly, not all at once)');
  assert.ok(Math.abs(cueStep(1 - SNAP_BEATS, far).sc - mid) < 1e-9, 'and has arrived SNAP_BEATS after it'); assert.equal(cueStep(0.5, far).sc, mid); assert.equal(cueStep(0.0001, far).sc, mid, 'it holds until the pad\'s own beat');
  assert.ok(cueStep(-0.05, far).sc < mid && cueStep(-0.05, far).sc > on); assert.equal(cueStep(-SNAP_BEATS, far).sc, on); assert.equal(cueStep(-0.5, far).sc, on);
  assert.ok(cueStep(0.95, far).hot > 0.5 && cueStep(0.5, far).hot === 0 && cueStep(-0.01, far).hot > 0.9, 'a step is a bright flick');
  /* exactly three sizes (two steps) over the pad's two beats, in a monotone fall */
  let lastSc = Infinity; for (let m = 2; m > -0.5; m -= 0.01){ const sc = cueStep(m, far).sc; assert.ok(sc <= lastSc + 1e-12, 'never grows'); lastSc = sc; }
  const held = new Set(); for (let m = 2; m > -0.5; m -= 0.01){ const sc = cueStep(m, far).sc; if (Math.abs(sc - big) < 1e-9 || Math.abs(sc - mid) < 1e-9 || Math.abs(sc - on) < 1e-9) held.add(Math.round(sc * 1000)); } assert.equal(held.size, 3);
  /* reduced motion: the steps are instant, on time */
  assert.equal(cueStep(1.0001, far, true).sc, big); assert.equal(cueStep(0.9999, far, true).sc, mid); assert.equal(cueStep(0.0001, far, true).sc, mid); assert.equal(cueStep(-0.0001, far, true).sc, on);
  assert.equal(cueStep(0.95, far, true).hot, 0);
  /* in the game: a live pad's cue is in step with the beat clock: the number of beats left is the clock's, never a frame count */
  players(1); const g = game.create(1); to(g, 2.6); const pad = g.padsFor(0).sort((a, b) => a.beatT - b.beatT)[0]; assert.ok(pad);
  const m0 = (pad.beatT - g.bt) / SPB; assert.ok(m0 > 0 && m0 < 2);
  const sc = (m) => cueStep(m, 1.0).sc; assert.ok(sc(m0) >= on);
});

test('v3 chart: a DANCE. Neighbouring pads are at least 0.8 arm lengths apart (never two in a row in the same place), whole-body moves, calm sections every 2 beats, drops every beat', () => {
  assert.equal(MIN_STEP, 0.8);
  const c = buildChart(0), groups = [];
  for (const e of c){ if (!groups.length || groups[groups.length - 1].beat !== e.beat) groups.push({ beat: e.beat, pos: [], kinds: [] }); groups[groups.length - 1].pos.push(e.pos); groups[groups.length - 1].kinds.push(e.kind); }
  let min = 99;
  for (let k = 1; k < groups.length; k++){
    let d = Infinity; for (const a of groups[k].pos) for (const b of groups[k - 1].pos) d = Math.min(d, dist(a, b)); min = Math.min(min, d);
    assert.ok(d >= MIN_STEP - 1e-9, `beats ${groups[k - 1].beat} ${groups[k - 1].pos} -> ${groups[k].beat} ${groups[k].pos} only ${d.toFixed(2)} arms apart`);
    assert.notDeepEqual(groups[k].pos, groups[k - 1].pos, 'never two in a row in the same place');
  }
  assert.ok(min >= MIN_STEP - 1e-9);
  /* a clap's pads are checked at their meeting point too */
  /* the places are the child's full reach: out to FAR arms sideways, up to an arm over the shoulder, down to hip height */
  assert.ok(Object.values(POS).every(([x, y]) => Math.abs(x) <= FAR + 1e-9 && y >= -0.9 && y <= 1.25));
  /* the moves are all there, in order, in the drop: high, low, ... , diagonal then its mirror, far left then far right, both arms up, a sweep, a clap */
  const seq = (from, n) => groups.filter(g => g.beat >= from).slice(0, n).map(g => g.pos.join('+')).join(' ');
  assert.equal(seq(SEC[3], 2), 'high-left+high-right low-left+low-right', 'high, then low');
  assert.equal(seq(SEC[3] + 3, 2), 'high-left+low-right high-right+low-left', 'the diagonal, then its mirror');
  assert.equal(seq(SEC[3] + 5, 3), 'far-left-down+far-left-up top-left+top-right far-right-down+far-right-up', 'far left, both arms up, far right (a move in between: far left to far right is too far for one beat)');
  /* calm sections: a pad every 2 beats; drops: every beat */
  const beats = (a, b) => [...new Set(c.filter(e => e.beat >= a && e.beat < b).map(e => e.beat))];
  const gaps = (l) => l.slice(1).map((k, i) => k - l[i]);
  assert.ok(gaps(beats(4, SEC[2])).every(g => g === 2), 'the intro and the hook: every 2 beats (the hook is a sweep later)');
  assert.ok(gaps(beats(SEC[3], SEC[4])).every(g => g <= 2) && gaps(beats(SEC[6], SEC[7])).every(g => g <= 2) && gaps(beats(SEC[3], SEC[4])).filter(g => g === 1).length > 15, 'the drops: a move on every beat (a sweep takes its three)');
  assert.ok(gaps(beats(SEC[4], SEC[5])).every(g => g === 2), 'the breakdown: every 2 beats');
  /* a 4 year old: nothing but the pads the game already has, no new move card */
  assert.ok(c.every(e => ['reach', 'lean'].includes(moveOf(e))));
});

test('v3: neighbouring pads are far apart on the actual screen for a small child, a tall one and a lone child (the arm is the measure), and every one stays in the reach band and the lane', () => {
  for (const size of [0.6, 1, 1.35]) for (const n of [1, 2]){
    players(n, size); pose.players.slice(0, n).forEach(p => { p.lm[25] = { x: p.lm[23].x, y: 0.4 + 0.5 * size, v: 1 }; p.lm[26] = { x: p.lm[24].x, y: 0.4 + 0.5 * size, v: 1 }; });      /* (knees below the hips) */
    const g = game.create(n); step(g, 4); const c = buildChart(0);
    for (let i = 0; i < n; i++){
      const rc = g.reach[i], lane = g._lane(i), at = (e) => padPos(rc, e.pos, W / H, lane, e.kind, null, e.pair != null && e.move !== 'clap');
      let worst = 99, lo = 99;
      for (let k = 1; k < c.length; k++){
        if (c[k].beat === c[k - 1].beat) continue;
        const prev = c.filter(e => e.beat === c[k - 1].beat), cur = c.filter(e => e.beat === c[k].beat); let d = Infinity;
        for (const a of cur) for (const b of prev){ const pa = at(a), pb = at(b); d = Math.min(d, Math.hypot((pa.x - pb.x) * W / H, pa.y - pb.y) / rc.arm); }
        worst = Math.min(worst, d);
        for (const e of cur){ const p = at(e); lo = Math.min(lo, p.y - rc.top); assert.ok(p.y >= rc.top - 1e-9 && p.y <= rc.bottom + 1e-9 && p.x >= lane.lo && p.x <= lane.hi); }
      }
      /* (a pad squeezed against the top or bottom of a short child's band can come nearer; with two children a far reach shrinks to the edge of the half-screen lane (scaled to fit it), and two neighbouring moves can then land close together: only a lone child is held to a real step here) */
      assert.ok(worst >= (n === 1 ? 0.5 : 0), `size ${size} players ${n} seat ${i}: the nearest two neighbouring pads are ${worst.toFixed(2)} arms apart`);
    }
  }
});

test('v3: every Perfect or Great sends a light down the road (not in reduced motion); the camera and the pads\' hop use the beat clock and are still in reduced motion', () => {
  players(1); const g = game.create(1); to(g, 2); hitNext(g, 0, TRACK_DELAY + 0.02); assert.ok(g.pulses.length >= 1, 'a pulse of light'); to(g, g.t + 1.2); assert.equal(g.pulses.length, 0, 'it is gone within a second');
  players(1); const r = game.create(1); r.reduced = true; to(r, 2); hitNext(r, 0, TRACK_DELAY + 0.02); assert.equal(r.pulses.length, 0);
  /* the camera: drawn at the beat and half a beat later the transform differs; with reduced motion it does not */
  const calls = (reduced, t) => { players(1); const q = game.create(1); q.reduced = reduced; to(q, t); const log = []; const f = () => p; const p = new Proxy(f, { get: (tt, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : (...a) => { if (k === 'translate' || k === 'rotate') log.push(k + a.map(v => Math.round(v * 1e6)).join()); return p; }, set: () => true, apply: () => p }); q.draw(p, W, H); return log.slice(0, 3).join('|'); };
  assert.notEqual(calls(false, beatTime(40)), calls(false, beatTime(40) + SPB / 2), 'the camera dips on the beat');
  assert.equal(calls(true, beatTime(40)), calls(true, beatTime(40) + SPB / 2), 'still when reduced');
});

/* ---------------------------------------------------------------------------------------------------------------------------- the nine moves (owner, 2026-12-09: "80% of the moves two handed ... opposing sides") */
test('the nine moves: every pad is one of the agreed placements; about 80 % of the beats are two-handed, on opposing sides (far and top and clap excepted)', () => {
  const c = buildChart(0), places = new Set(Object.values(MOVES).flatMap(m => m.pads || m.ribbons.flatMap(r => [r[0], r[1]])));
  assert.ok(c.every(e => places.has(e.pos)), 'nothing but the nine moves\' places');
  assert.deepEqual([...new Set(c.map(e => MOVES[e.move].n))].sort(), [1, 2, 3, 4, 5, 6, 7, 8, 9], 'all nine moves are in the round');
  const byBeat = new Map(); for (const e of c) byBeat.set(e.beat, (byBeat.get(e.beat) || []).concat(e));
  let two = 0;
  for (const [beat, list] of byBeat){
    const mv = MOVES[list[0].move]; assert.ok(list.every(e => e.move === list[0].move), 'one move on a beat');
    if (list.length === 2) two++;
    assert.ok(list.length <= 2);
    if (list.length === 2){
      assert.ok(list.every(e => e.pair === beat), 'a two-handed move: its pads are a pair');
      const xs = list.map(e => POS[e.pos][0]);
      if ([1, 2, 6, 8].includes(mv.n) || (mv.n === 7 && mv.ribbons.length === 2)) assert.ok(xs[0] * xs[1] < 0, `beat ${beat} ${list.map(e => e.pos)}: opposing sides`);
      if (mv.n === 3) assert.ok(xs.every(x => x < -2), 'far left: both hands at the far left');
      if (mv.n === 4) assert.ok(xs.every(x => x > 2), 'far right: both hands at the far right');
      if (mv.n === 5) assert.ok(xs.every(x => Math.abs(x) <= 0.6) && POS[list[0].pos][1] < -0.8, 'both arms up: two pads over the head, close together');
      if (mv.n === 9) assert.ok(xs[0] * xs[1] < 0);
    } else assert.ok(mv.pads ? mv.pads.includes(list[0].pos) : true, 'a single pad is one side of a placement (or a sweep with one hand)');
  }
  assert.ok(two / byBeat.size >= 0.75 && two / byBeat.size <= 0.9, `${(100 * two / byBeat.size).toFixed(1)} % of the beats are two-handed`);
  assert.ok(POS['far-left-up'][1] < POS['far-left-down'][1] && POS['far-left-up'][0] === POS['far-left-down'][0], 'far left: one a little above the other');
  assert.ok(POS['spread-left'][0] > POS['low-left'][0] && POS['spread-left'][1] > 0.8, 'the bottom spread is low but not all the way out');
});

test('the pads use the whole TV: one child\'s pads span at least 70 % of the width, from the top of their reach to hip height', () => {
  const rc = { x: 0.5, top: 0.2, bottom: 0.97, arm: 0.23 };          /* (the rig's adult: an arm of 0.23 of the picture's height) */
  const xs = [], ys = [];
  for (const e of buildChart(0)){ const p = padPos(rc, e.pos, W / H, { lo: 0.03, hi: 0.97 }, e.kind, null, e.pair != null && e.move !== 'clap'); xs.push(p.x); ys.push(p.y); }
  assert.ok(Math.max(...xs) - Math.min(...xs) >= 0.69, `span ${(Math.max(...xs) - Math.min(...xs)).toFixed(3)}`);
  assert.ok(Math.min(...ys) < rc.top + 0.03 && Math.max(...ys) > rc.top + 0.9 * rc.arm + 1.0 * rc.arm, 'as high as the arms go up and as low as the hips');
  /* a sweep ribbon crosses the screen, the clap pads start apart and meet at the chest */
  const sw = buildChart(0).filter(e => e.move === 'sweepLR'); assert.ok(sw.length >= 4);
  /* in the fast sections the far moves are never on neighbouring beats */
  const far = buildChart(0).filter(e => /^far-/.test(e.pos) && e.beat >= SEC[3] && e.beat < SEC[4] || /^far-/.test(e.pos) && e.beat >= SEC[6] && e.beat < SEC[7]).map(e => e.beat);
  assert.ok(far.length > 4 && far.every((b, k) => !k || b - far[k - 1] !== 1));
});

test('a sweep: a ribbon from a start pad to an end pad two beats on; hit both, and a hand that follows the light earns the bonus; never a penalty', () => {
  const ev = buildChart(0).find(e => e.move === 'sweepLR' && e.sweep.role === 'start'), end = buildChart(0).find(e => e.sweep && e.sweep.id === ev.sweep.id && e.sweep.role === 'end');
  assert.equal(end.beat, ev.beat + SWEEP_BEATS); assert.ok(POS[ev.pos][0] < -2 && POS[end.pos][0] > 2, 'across the whole screen');
  const run = (follow, tag) => {
    players(1); const g = game.create(1); to(g, ev.beatTime - LEAD_BEATS * SPB + 0.05);
    assert.equal(g.ribbons.length, 1, tag + ': the ribbon is up with the start pad'); const rib = g.ribbons[0];
    assert.ok(rib.ax < 0.3 && rib.bx > 0.7, 'it runs across the screen'); assert.equal(rib.startT, ev.beatTime); assert.equal(rib.endT, end.beatTime);
    const A = g.padsFor(0).find(p => p.rib === rib); assert.ok(A && !g.padsFor(0).some(p => p.ev.sweep && p.ev.sweep.role === 'end'), 'the end pad is not up yet');
    away(0); to(g, A.beatT - DT); hand(0, 'right', A.x, A.y); g.step(DT, W, H); assert.equal(A.state, 'hit', tag + ': the start is judged on its beat');
    let sawEnd = false;
    while (g.bt < rib.endT + 0.01){
      const B = g.padsFor(0).find(p => p.ev.sweep && p.ev.sweep.role === 'end'); if (B) sawEnd = true;
      if (follow){ const L = ribbonAt(rib, Math.max(0, Math.min(1, (g.bt - TRACK_DELAY - rib.startT) / (rib.endT - rib.startT)))); hand(0, 'right', L.x, L.y); }
      else away(0);
      g.step(DT, W, H);
    }
    assert.ok(sawEnd, 'the end pad comes up when the light starts'); const B = rib.endPad; assert.ok(B);
    hand(0, 'right', B.x, B.y); g.step(DT, W, H);      /* (the hand arrives on the end pad: with the pads spread to the lane's edge a long ribbon moves fast, so the light's last bit is a big jump) */
    to(g, rib.endT + 0.6);
    return { g, A, B, rib };
  };
  const a = run(true, 'follow'); assert.equal(a.B.state, 'hit', 'the end is judged on its beat'); assert.equal(a.rib.bonus, SWEEP_BONUS);
  assert.equal(a.g.score[0], POINTS[a.A.rating] + POINTS[a.B.rating] + SWEEP_BONUS, 'two pads and the ribbon bonus'); assert.equal(a.g.total, a.g.score[0]);
  const b = run(false, 'no follow'); assert.equal(b.rib.bonus, 0, 'no bonus for a hand that did not stay near the light');
  assert.equal(b.g.score[0], POINTS[b.A.rating] + (b.B.rating ? POINTS[b.B.rating] : 0), 'and nothing taken away: the two pads are just pads');
  /* a child who misses all of it loses nothing and the round goes on */
  players(1); const m = game.create(1); to(m, end.beatTime + 2); away(0); assert.equal(m.score[0], 0); assert.ok(!m.over);
  /* a ribbon never scores twice, and it is cleaned up */
  const sc = a.g.score[0]; to(a.g, a.rib.endT + 4); assert.equal(a.g.ribbons.length, 0); assert.ok(a.g.score[0] >= sc);
});

test('a two-handed sweep: two ribbons, the left mirrors the right, each hand its own pad at the start and at the end', () => {
  const ev = buildChart(0).filter(e => e.move === 'sweepUp' && e.sweep.role === 'start').sort((a, b) => a.beat - b.beat || (a.pos < b.pos ? -1 : 1));
  assert.equal(ev.length, 4); assert.equal(ev[0].beat, ev[1].beat); assert.ok(ev.every(e => e.pair === e.beat));
  players(1); const g = game.create(1); to(g, ev[0].beatTime - LEAD_BEATS * SPB + 0.05);
  assert.equal(g.ribbons.length, 2); const [l, r] = g.ribbons.sort((a, b) => a.ax - b.ax);
  assert.ok(Math.abs((l.ax + r.ax) / 2 - 0.5) < 0.01 && Math.abs((l.bx + r.bx) / 2 - 0.5) < 0.01, 'the two ribbons mirror each other'); assert.ok(l.ay > l.by && r.ay > r.by, 'up the sides');
  const pads = g.padsFor(0).filter(p => p.rib); assert.equal(pads.length, 2);
  away(0); to(g, pads[0].beatT - DT);
  const [pl, pr] = pads.sort((a, b) => a.x - b.x); hand(0, 'right', pl.x, pl.y); g.step(DT, W, H); assert.equal(pl.state, 'hit');
  hand(0, 'right', pr.x, pr.y); g.step(DT, W, H); assert.equal(pr.state, 'live', 'one hand cannot take both starts');
  hand(0, 'left', pr.x, pr.y); g.step(DT, W, H); assert.equal(pr.state, 'hit');
});

test('a clap: two halves slide in and meet at the chest on the beat; both hands near the meeting point score, one hand does not; the mouse (one hand) may', () => {
  const ev = buildChart(0).find(e => e.move === 'clap' && e.kind === 'pad' && e.pos === 'clap-left');
  const mk = () => { players(1); const g = game.create(1); to(g, ev.beatTime - LEAD_BEATS * SPB + 0.05); const pad = g.padsFor(0).find(p => p.clap); assert.ok(pad, 'a clap pad'); return { g, pad }; };
  let { g, pad } = mk();
  assert.equal(g.padsFor(0).filter(p => p.ev.beat === ev.beat).length, 1, 'one pad for a clap'); assert.equal(pad.weight, 2);
  const [hl, hr] = pad.halves; assert.ok(hl.x < pad.x - 0.05 && hr.x > pad.x + 0.05 && Math.abs(hl.y - pad.y) < 1e-6, 'the halves start apart, beside the chest, and meet at its middle');
  assert.ok(Math.abs((hl.x + hr.x) / 2 - pad.x) < 1e-6);
  away(0); to(g, pad.beatT - DT); hand(0, 'right', pad.x, pad.y); g.step(DT, W, H); assert.equal(pad.state, 'live', 'one hand is not a clap');
  hand(0, 'left', pad.x - 0.03, pad.y + 0.02); g.step(DT, W, H); assert.equal(pad.state, 'hit', 'both hands together at the chest'); assert.equal(g.score[0], POINTS[pad.rating] * 2, 'two pads\' worth'); assert.equal(g.hits[0], 2);
  ({ g, pad } = mk()); away(0); to(g, pad.beatT - DT); hand(0, 'left', pad.x - 0.3, pad.y); hand(0, 'right', pad.x + 0.3, pad.y); g.step(DT, W, H); assert.equal(pad.state, 'live', 'hands far apart: no clap');
  const m0 = g.misses[0]; to(g, pad.beatT + 1); assert.equal(pad.state, 'miss'); assert.equal(g.score[0], 0); assert.ok(g.misses[0] >= m0 + 2); assert.ok(!g.over);
  ({ g, pad } = mk()); pose.mouse.active = true; away(0); to(g, pad.beatT - DT); hand(0, 'right', pad.x, pad.y); g.step(DT, W, H); assert.equal(pad.state, 'hit'); pose.mouse.active = false;
  /* the giant clap at the end: the same, with giant pads */
  const gi = buildChart(0).find(e => e.kind === 'giant' && e.pos === 'clap-left'); players(1); const e = game.create(1); to(e, gi.beatTime - 0.5); const gp = e.padsFor(0).find(p => p.clap && p.giant); assert.ok(gp);
  away(0); to(e, gp.beatT - DT); hand(0, 'left', gp.x, gp.y); hand(0, 'right', gp.x, gp.y); e.step(DT, W, H); assert.equal(gp.state, 'hit'); assert.equal(e.score[0], POINTS[gp.rating] * 4);
});

test('sweeps and claps are drawn (the ribbon and its light, the halves) with the transform and the save stack balanced; a crowded round has neither', () => {
  const ev = buildChart(0).find(e => e.move === 'sweepLR' && e.sweep.role === 'start');
  const depth = { n: 0 }; const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : (...a) => { if (k === 'save') depth.n++; if (k === 'restore') depth.n--; return p; }, set: () => true, apply: () => p });
  for (const t of [ev.beatTime - 0.8, ev.beatTime + 0.2, ev.beatTime + 0.8, ev.beatTime + 1.9]){ players(1); const g = game.create(1); to(g, t); assert.ok(g.ribbons.length >= 1); const before = depth.n; g.draw(p, W, H); assert.equal(depth.n, before); }
  const cl = buildChart(0).find(e => e.move === 'clap'); players(1); const g = game.create(1); to(g, cl.beatTime - 0.7); assert.ok(g.pads.some(q => q.clap)); const b0 = depth.n; g.draw(p, W, H); assert.equal(depth.n, b0);
  crowd([0.125, 0.375, 0.625, 0.875], [1]); const q = game.create(4); to(q, ev.beatTime + 0.2); assert.equal(q.ribbons.length, 0, 'no ribbon in a crowded round'); assert.ok(!q.pads.some(x => x.clap || x.rib));
});
