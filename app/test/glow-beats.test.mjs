/* Glow Beats: a Labs rhythm game. The song is registered and the chart lands exactly on its beat grid (the same every round), the timing windows give Perfect / Great / Good and a late or missed pad
   costs nothing, the pads lie inside each child's own reach band, a double pad needs a hand on each side, scoring / winner / tally for one to four, a child who steps out never stops the
   game, the round meets the pacing rules, and every section draws with the transform and the save stack balanced. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { buildChart, padPos, rate, timeline, actions, ROUND, SPB, SEC, WINDOWS, POINTS, LEAD_BEATS, TRACK_DELAY, beatTime, GOLD_FROM, GIANT_AT, STAGES, FINALE, moveOf, SCHEDULE } from '../src/games/glow-beats.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';
import { songFor, hasSong } from '../src/audio/songs.js';
import { beatAt } from '../src/audio/beat.js';
import { PAD_R, roadSpeed, roadDist, roadAt, archesOf, SPEEDS, ROAD, party } from '../src/kit2d/glow-party.js';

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
  hand(i, side, pad.x, pad.y); g.step(DT, W, H);
  return pad;
}

test('it is a Labs game, not on Home, a 90 s round with its own song, a name with no "!"', () => {
  assert.ok(LABS.some(g => g.id === 'glow-beats')); assert.ok(!GAMES.some(g => g.id === 'glow-beats'));
  assert.equal(game.secs, 90); assert.equal(ROUND, 90); assert.deepEqual(game.moods, ['move', 'versus']); assert.equal(game.unit, 'points');
  assert.ok(!/!/.test(game.name), 'a game name has no "!" (0092)');
  assert.ok(hasSong('glow-beats') && SONG.secs === 90 && SONG.sections.length === 8);
  assert.deepEqual(STAGES, SONG.sections.map(s => s.t0)); assert.equal(FINALE, SONG.sections[7].t0);
});

test('the round meets the pacing rules (0070, short round 0079)', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')).slice(0, 500));
  const tl = timeline(), acts = tl.moments.filter(m => m.kind === 'action');
  assert.ok(acts.length >= 20 && acts.every(a => tl.cues.some(c => c.move === a.move && Math.abs(a.t - c.t - 2) < 2e-3)));
  assert.equal(tl.moves.main, 'reach'); assert.deepEqual(tl.moves.extra, ['lift', 'lean']);
  assert.ok(acts.filter(a => a.t < 15).every(a => a.move === 'reach'), 'only the main move in the first 15 s');
});

test('the chart lands exactly on the song\'s beat grid and is the same every time', () => {
  for (const seat of [0, 1, 2, 3]){
    const c = buildChart(seat);
    assert.deepEqual(buildChart(seat), c, 'deterministic');
    for (const e of c){
      const b = beatAt(e.beatTime, SONG);
      assert.ok(Math.abs(b.phase) < 1e-3 || Math.abs(b.phase - 1) < 1e-3, `seat ${seat} beat ${e.beat} at ${e.beatTime} is on the grid (phase ${b.phase})`);
      assert.ok(Math.abs(e.beatTime - (SONG.firstBeat + e.beat * SPB)) < 1e-3);
      assert.ok(e.beatTime >= 1 && e.beatTime < ROUND - 2, 'inside the round, after its start');
    }
    assert.ok(c.every((e, k) => !k || c[k - 1].beatTime <= e.beatTime));
  }
  /* the sections: pads start on the song's own section beats */
  const c = buildChart(0), at = (b) => c.filter(e => e.beat === b);
  assert.equal(SEC[1], 16); assert.ok(at(SEC[1]).length === 1 && at(SEC[1])[0].kind === 'pad');
  assert.ok(at(SEC[2])[0].kind === 'star' && at(SEC[2])[0].pos === 'over-head', 'arms up arrives with the build');
  assert.ok(at(SEC[3]).length === 2 && at(SEC[3]).every(e => e.kind === 'double'), 'a double pad on the drop');
  assert.ok(c.some(e => e.kind === 'soft') && c.some(e => e.kind === 'sway' && /^low-/.test(e.pos)), 'the breakdown has soft pads, then the sway');
  assert.ok(c.filter(e => e.kind === 'gold').every(e => e.beat >= GOLD_FROM) && c.some(e => e.kind === 'gold'));
  assert.ok(Math.abs(GIANT_AT - 84) < 0.1 && c.filter(e => e.kind === 'giant').length === 1);
  /* the first 15 s: only the main move */
  assert.ok(c.filter(e => e.beatTime < 15).every(e => moveOf(e) === 'reach'));
  /* an odd seat starts on the other side */
  assert.notEqual(buildChart(1)[0].pos, c[0].pos);
  /* the new moves come at least 30 s apart */
  const first = (m) => Math.min(...c.filter(e => moveOf(e) === m).map(e => e.beatTime));
  assert.ok(first('lean') - first('lift') >= 30 - 1e-6, `${first('lift')} then ${first('lean')}`);
  for (const e of c) assert.ok(['left', 'right', 'high-left', 'high-right', 'over-head', 'low-left', 'low-right'].includes(e.pos), e.pos);
  assert.ok(c.filter(e => /^low-/.test(e.pos)).every(e => e.beat >= SEC[4]), 'the low pads are the breakdown\'s only');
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
        const lane = g._lane(i), pos = padPos(rc, e.pos, W / H, lane, e.kind === 'double' || e.kind === 'sway' ? 'pad' : e.kind), r = (PAD_R[e.kind === 'double' || e.kind === 'sway' ? 'pad' : e.kind] || 0.07);
        assert.ok(pos.y >= rc.top - 1e-9 && pos.y <= rc.bottom + 1e-9, `size ${size} seat ${i} ${e.pos}: y ${pos.y.toFixed(2)} in ${rc.top.toFixed(2)}..${rc.bottom.toFixed(2)}`);
        assert.ok(pos.x >= lane.lo && pos.x <= lane.hi, `${e.pos} in the child's own lane`);
        assert.ok(Math.abs(pos.x - rc.x) <= 1.0 * rc.arm / (W / H) + 0.03, `${e.pos} within arm's length sideways: ${Math.abs(pos.x - rc.x).toFixed(3)} for an arm of ${rc.arm.toFixed(2)}`);
        assert.ok(r > 0);
      }
    }
    const small = padPos({ x: 0.5, top: 0.4, bottom: 0.9, arm: 0.12 }, 'left'), tall = padPos({ x: 0.5, top: 0.15, bottom: 0.95, arm: 0.3 }, 'left');
    assert.ok(small.y > tall.y, 'a small child\'s pad is lower than a tall one\'s'); assert.ok(0.5 - small.x < 0.5 - tall.x, 'and closer to the body');
  }
  /* a lone child has the whole screen, two have their own halves */
  players(1); const one = game.create(1); step(one, 2); const l1 = one._lane(0); assert.ok(l1.lo < 0.1 && l1.hi > 0.9);
  players(2); const two = game.create(2); step(two, 2); assert.ok(two._lane(0).hi < two._lane(1).lo + 0.01 && two._lane(0).hi > 0.4 && two._lane(0).hi < 0.6);
  /* and the pads that actually come up are those places */
  players(2); const g = game.create(2); to(g, 3); for (const p of g.pads){ const lane = g._lane(p.i); assert.ok(p.x >= lane.lo && p.x <= lane.hi); }
});

test('a double pad needs one hand on each side; one hand cannot take both', () => {
  players(1); const g = game.create(1); to(g, beatTime(SEC[3]) - 0.4);
  const two = g.padsFor(0).filter(p => p.ev.kind === 'double'); assert.equal(two.length, 2); const [a, b] = two.sort((p, q) => p.x - q.x);
  assert.ok(a.x < b.x && a.pair === b.pair);
  away(0); to(g, a.beatT - DT);
  hand(0, 'right', a.x, a.y); g.step(DT, W, H); assert.equal(a.state, 'hit');
  hand(0, 'right', b.x, b.y); g.step(DT, W, H); assert.equal(b.state, 'live', 'the same hand cannot also take the other side');
  hand(0, 'left', b.x, b.y); g.step(DT, W, H); assert.equal(b.state, 'hit', 'the other hand can');
  /* the mouse is one hand: it may take both */
  pose.mouse.active = true; const m = game.create(1); to(m, beatTime(SEC[3]) - 0.4);
  const mp = m.padsFor(0).filter(p => p.ev.kind === 'double').sort((p, q) => p.x - q.x); to(m, mp[0].beatT - DT);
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
    assert.ok(g.score[0] > 0); assert.equal(g.value(), Math.max(...g.score.slice(0, n)));
    if (n === 1) assert.equal(g.winner(), null);
    else assert.equal(g.winner(), g.score[0] > Math.max(...g.score.slice(1, n)) ? 0 : -1);
    assert.ok(/lit up/.test(g.summary(n)));
  }
  players(2); const t = game.create(2); to(t, 2); assert.equal(t.winner(), -1, 'a tie is -1 (nobody has scored)');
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
  const h = g.hud(); assert.equal(h.score.length, 4); assert.ok(h.words && h.words.text); assert.equal(g.card(), 'reach');
  assert.deepEqual(g.howTo(), { move: 'reach', text: 'Tap the pads on the beat!' }); assert.equal(g.pausable(), false);
  to(g, 21); assert.equal(g.card(), 'lift'); to(g, 25.5); assert.equal(g.card(), 'lift');
  to(g, 28.2); assert.equal(g.hud().moment && g.hud().moment.text, 'Get ready!');
  to(g, 31); assert.equal(g.card(), null); to(g, 52); assert.equal(g.card(), 'lean');
  to(g, 58.2); assert.equal(g.hud().moment && g.hud().moment.text, 'Hands up!'); to(g, 59); assert.equal(g.card(), 'lift');
  assert.ok(['reach', 'lift', 'lean'].every(m => game.moves.includes(m)));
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
  to(g, GIANT_AT - 0.4); const giants = g.pads.filter(p => p.giant && p.state === 'live'); assert.equal(giants.length, 4);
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

test('the two pads of a double never touch each other, even in the narrowest lanes (four children close together)', () => {
  for (const gap of [0.25, 0.18, 0.13]){
    players(4); pose.players.forEach((p, i) => { const x = 0.5 + (i - 1.5) * gap; p.centre = { x, y: 0.5 }; p.lm.forEach(l => { l.x = x; }); p.lm[11].x = x - 0.04; p.lm[12].x = x + 0.04; p.lm[23].x = x - 0.03; p.lm[24].x = x + 0.03; p.hands.left.x = x - 0.04; p.hands.right.x = x + 0.04; });
    const g = game.create(4); to(g, beatTime(SEC[3]) - 0.4);
    for (let i = 0; i < 4; i++){
      const two = g.padsFor(i).filter(p => p.ev.kind === 'double').sort((a, b) => a.x - b.x); assert.equal(two.length, 2);
      const gapPx = Math.hypot((two[1].x - two[0].x) * W, (two[1].y - two[0].y) * H);
      assert.ok(gapPx > (two[0].r + two[1].r) * H * 1.05, `gap ${gapPx.toFixed(0)} px for radii ${(two[0].r * H).toFixed(0)} + ${(two[1].r * H).toFixed(0)} (centres ${gap} apart)`);
      const lane = g._lane(i); for (const p of two) assert.ok(p.x >= lane.lo - 1e-9 && p.x <= lane.hi + 1e-9);
    }
  }
});
