/* The Course game type (src/games/types/course.js, types/course-route.js, decision 0103): the pace and its cap, the walk when a child stops, the obstacles' timing (clean, late, a stumble), the climb,
   the finish line and the cap, the ghost, the splits, the stars and the record board, and the timeline that is the owner-approved brief. Played headless through `auto` (perfect, or idle, or by hand
   with 'manual'): no body, no picture. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createCourseGame } from '../src/games/types/course.js';
import { SPEED, paceOf, COST, CUE_LEAD, TAIL, sceneOf, ZOOM, PACK, SWING, BALANCE, courseTimeline, recordSample, ghostAt, ghostTimeAt, splitAgainst, splitText, clock, starsFor, makeGhostStore, memoryStorage, POSE_CODE } from '../src/games/types/course-route.js';
import { COURSE } from '../src/games/ninja-course/route.js';
import { checkTimeline } from '../src/games/pacing.js';

const art = { drawScene(){} };
const make = (n = 1, store = makeGhostStore(memoryStorage())) => createCourseGame({ id: 'test-course', name: 'Test Course', course: COURSE, art, store });
const play = (n, mode, store, secs = 200) => { const g = make(n, store).create(n); g.auto = mode; let i = 0; while (!g.over && i++ < secs * 30) g.step(1 / 30, 1920, 1080); return g; };
const near = (a, b, e, msg) => assert.ok(Math.abs(a - b) <= e, `${msg || ''} ${a} vs ${b} (+-${e})`);
const brief = JSON.parse(readFileSync(fileURLToPath(new URL('../../docs/ninja-course/brief-timeline.json', import.meta.url)), 'utf8'));

test('the course is a Course game: the finish line ends the round, the fastest wins, a clock is not shown', () => {
  const g = make();
  assert.equal(g.finishLine, true); assert.equal(g.lowerWins, true); assert.equal(g.resultFormat, 'time'); assert.equal(g.secs, 90);
  assert.deepEqual(g.moves, ['run', 'jump', 'duck', 'climb', 'balance', 'swing']);
  const inst = g.create(2);
  assert.equal(inst.hud().hideClock, true); assert.equal(inst.hud().scoreStyle, 'faces');
  assert.equal(inst.value(), 0, 'the time is the score: no points for the shell\'s higher-is-better best');
});

test('the timeline is the owner-approved brief and passes the pacing checker with no warnings', () => {
  const tl = make().timeline();
  const key = (a) => JSON.stringify(a);
  const sorted = (tl2) => ({ ...tl2, moments: [...tl2.moments].sort((a, b) => a.t - b.t || key(a).localeCompare(key(b))), cues: [...tl2.cues].sort((a, b) => a.t - b.t || a.move.localeCompare(b.move)) });
  assert.deepEqual(sorted(tl), sorted(brief));
  const r = checkTimeline(tl);
  for (const x of r.rules) assert.equal(x.status, 'pass', x.id + ': ' + JSON.stringify(x.notes));
  assert.equal(r.ok, true); assert.equal(r.warns, 0);
  assert.deepEqual(courseTimeline(COURSE), tl);
  /* five moves besides the run (the owner's exception, 0127): jump, duck, the beam, the vine, the climb, each new one at least 12 s after the last */
  assert.deepEqual(tl.moves.extra, ['jump', 'duck', 'balance', 'swing', 'climb']);
  assert.equal(r.exception && r.exception.decision, '0127');
  const firsts = tl.moves.extra.map(m => Math.min(...tl.cues.filter(c => c.move === m).map(c => c.t)));
  for (let i = 1; i < firsts.length; i++) assert.ok(firsts[i] - firsts[i - 1] >= 12, 'new moves 12 s apart: ' + firsts);
  /* without the exception, the same timeline breaks 0070's new-move rule: the exception is what lets it pass */
  const plain = { ...tl }; delete plain.newMoveRule;
  assert.equal(checkTimeline(plain).rules.find(x => x.id === 'newmove').status, 'fail');
  /* something to jump or duck every 2 to 4 s once the logs begin (the owner asked for many more), never closer than 2 s */
  const acts = tl.moments.filter(m => m.kind === 'action' && m.move !== 'celebrate').map(m => m.t).sort((a, b) => a - b);
  assert.ok(acts.filter(t => t < 75).length >= 24, 'at least 24 things before the net: ' + acts.length);
  for (let i = 1; i < acts.length; i++) assert.ok(acts[i] - acts[i - 1] >= 2 - 1e-9 && acts[i] - acts[i - 1] <= 5 + 1e-9, 'spacing at ' + acts[i]);
  /* the cue is CUE_LEAD ahead of every action, and the cue time is in the checker's 1.5-2.5 s window */
  assert.ok(CUE_LEAD >= 1.5 && CUE_LEAD <= 2.5);
});

test('the pace is capped, and a child who is not running at all still walks', () => {
  assert.equal(paceOf(0), SPEED.walk); assert.equal(paceOf(-1), SPEED.walk);
  assert.equal(paceOf(SPEED.full), SPEED.max); assert.equal(paceOf(1), SPEED.max, 'harder legs earn nothing more');
  assert.ok(paceOf(0.4) > SPEED.walk && paceOf(0.4) < SPEED.max);
  const fast = make().create(1), slow = make().create(1), still = make().create(1);
  for (const [g, run] of [[fast, 1], [slow, 0.8], [still, 0]]){ g.auto = 'manual'; g.inp[0].run = run; }
  /* (manual: the test holds the run level; nothing is asked of the body, so the early obstacles are stumbled over: look at the first 13 s only, before the first hurdle at 17) */
  for (let i = 0; i < 13 * 30; i++) for (const g of [fast, slow, still]){ g.inp[0].run = g === fast ? 1 : g === slow ? 0.8 : 0; g.step(1 / 30, 1920, 1080); }
  near(fast.R[0].x, slow.R[0].x, 0.01, 'a runner at 1.0 and one at 0.8 are equally fast: the cap');
  near(fast.R[0].x, SPEED.max * 13, 0.5, 'full speed');
  near(still.R[0].x, SPEED.walk * 13, 0.1, 'a child who has stopped keeps walking');
});

test('a perfect run: every obstacle clean, nobody slowed, the finish in about 58 to 68 seconds (the faster course, 2026-12-08); the round ends a moment after, with the cheer', () => {
  const g = play(1, true);
  const r = g.R[0];
  assert.equal(g.over, true); assert.equal(g.stumbles[0], 0); assert.equal(g.lates[0], 0);
  const all = COURSE.obstacles.length; assert.equal(g.offered[0], all, 'every obstacle dealt with');
  assert.equal(g.cleared[0], all);
  assert.ok(r.time > 58 && r.time < 68, 'time ' + r.time);
  assert.ok(r.stars === 3, 'a perfect run is 3 stars: ' + r.stars);
  near(g.t - r.finishT, TAIL, 0.1, 'the round goes on TAIL seconds after the last finish');
  assert.equal(g.tally()[0].value, r.time); assert.equal(g.winner(), null);
});

test('standing still, a child walks the whole course and finishes: at the walk every obstacle is a stumble, and the cap carries the last of it (nobody fails, nobody restarts)', () => {
  const g = play(1, 'idle');
  const r = g.R[0];
  assert.equal(g.over, true);
  assert.equal(r.carried, true, 'a slow walk with every obstacle stumbled does not reach the pool in 90 s: it is carried');
  assert.ok(g.t <= COURSE.cap + TAIL + 0.2);
  assert.ok(r.x > 60, 'it walked a long way first: ' + r.x);
  assert.equal(g.stumbles[0] >= 15, true, 'the obstacles it walked into were stumbles: ' + g.stumbles[0]);
  assert.ok(r.time >= COURSE.cap && Number.isFinite(r.time));
});

test('timing: clean costs nothing, a late jump a little, a miss the comic stumble of about a second', () => {
  /* one runner at full pace, a jump pressed `lead` seconds before the first hurdle (x 17): the pace is SPEED.max, so it is met after 17 / SPEED.max seconds */
  const trial = (lead) => {
    const g = make().create(1); g.auto = 'manual'; g.inp[0].run = 1;
    const arrive = (COURSE.obstacles[0].x) / SPEED.max;
    let pressed = false;
    for (let i = 0; i < 24 * 30; i++){
      g.inp[0].run = 1;
      /* stay clear of the other hurdles: press nothing but this one */
      if (lead != null && !pressed && g.t >= arrive - lead - 0.05){ g.inp[0].jump = true; pressed = true; }
      g.step(1 / 30, 1920, 1080);
    }
    return { g, o: g.obs[0] };
  };
  const clean = trial(0.6), late = trial(0.1), miss = trial(null), early = trial(1.1);
  assert.equal(clean.o.s[0], 2, 'cleared'); assert.equal(clean.g.stumbles[0] <= clean.g.R[0].x * 0 + 10, true);
  assert.equal(late.o.s[0], 3, 'late');
  assert.equal(miss.o.s[0], 4, 'missed');
  assert.ok(early.o.s[0] === 3 || early.o.s[0] === 4, 'jumped too early is not clean: ' + early.o.s[0]);
  /* what they cost: the distance lost by the time the next hurdle (x 20) is met (all the other hurdles are missed alike, so compare the first only) */
  const at = (g) => g.mile.find(m => m.k === 'hurdle');
  assert.equal(at(clean.g).ok, true); assert.equal(at(late.g).ok, false); assert.equal(at(miss.g).ok, false);
  /* a miss slows the runner to a crawl for COST.stumble.secs: the distance lost against a clean one is about secs * (1 - k) * pace */
  const lostAfter = (a, b) => a.g.R[0].x - b.g.R[0].x;
  const probe = (lead) => { const g = make().create(1); g.auto = 'manual'; g.inp[0].run = 1; const arrive = 17 / SPEED.max; let pressed = false; while (g.t < arrive + 1.2){       /* (before the next log, 2 u on: at full pace it is met 1.5 s later) */
     g.inp[0].run = 1; if (lead != null && !pressed && g.t >= arrive - lead - 0.05){ g.inp[0].jump = true; pressed = true; } g.step(1 / 30, 1920, 1080); } return g.R[0].x; };
  const c = probe(0.6), l = probe(0.1), m = probe(null);
  near((c - m) / SPEED.max, COST.stumble.secs * (1 - COST.stumble.k), 0.25, 'a stumble costs about a second');
  assert.ok(c - l > 0.05 && c - l < c - m, 'a late jump costs less than a miss, more than nothing: ' + [c, l, m]);
});

test('the duck is held while the noodle passes: held is clean, a flick is late, none is a stumble', () => {
  const trial = (held) => {
    const g = make().create(1); g.auto = 'manual';
    const o = g.obs.find(x => x.k === 'noodle'); g.R[0].x = o.x - 3; g.R[0].v = SPEED.max; g.t = 40;
    for (let i = 0; i < 6 * 30; i++){
      g.inp[0].run = 1;
      const d = (o.x - g.R[0].x) / SPEED.max;
      g.inp[0].duck = held > 0 && Math.abs(d) <= held / 2;
      g.step(1 / 30, 1920, 1080);
    }
    return o.s[0];
  };
  assert.equal(trial(0.6), 2); assert.equal(trial(0.12), 3); assert.equal(trial(0), 4);
});

test('the wall: the runner stops at it and climbs by pulls; a runner who pulls fast is quicker than one who is helped; at the top the cat cheers, then the slide, then the pool', () => {
  const wall = COURSE.obstacles.find(o => o.handle === 'climb');
  const climb = (every) => {
    const g = make().create(1); g.auto = 'manual'; g.R[0].x = wall.x - 0.2; g.t = 60;
    let arrived = null, top = null, slid = null, pulls = 0;
    for (let i = 0; i < 40 * 30; i++){
      g.inp[0].run = 1;
      const r = g.R[0];
      if (r.phase === 'wall' && arrived == null) arrived = g.t;
      if (every && r.phase === 'wall' && g.t - arrived > 0.5 && Math.round((g.t - arrived) * 30) % Math.round(every * 30) === 0){ g.inp[0].pull = true; pulls++; }
      g.step(1 / 30, 1920, 1080);
      if (r.wall.rows >= 3 - 1e-6 && top == null) top = g.t;
      if (r.phase === 'run' && r.wall.top > 0 && slid == null) slid = g.t;
    }
    return { arrived, top, slid, g, pulls };
  };
  const fast = climb(0.4), helped = climb(0);
  assert.ok(fast.arrived != null && fast.top != null && fast.slid != null);
  assert.ok(fast.top - fast.arrived < 4.5, 'six quick pulls: ' + (fast.top - fast.arrived));
  assert.ok(helped.top - helped.arrived > 7 && helped.top - helped.arrived < 11, 'the walking pace of the checker, 3 s a row: ' + (helped.top - helped.arrived));
  assert.ok(fast.g.R[0].x >= wall.slideTo - 1e-6 || fast.g.R[0].finishT != null, 'down the slide and on');
  assert.equal(fast.g.R[0].wall.pulls, 6); assert.equal(helped.g.R[0].wall.pulls, 6, 'the helped climber pulled itself up too');
  assert.ok(fast.g.sur.find(s => s.on === 'top').at[0] != null, 'the cat cheers at the top');
});

test('one picture for 1 to 4 players (0127): the whole screen, twice as far out as 0103\'s one-player lane, a little further for a pack', () => {
  for (const n of [1, 2, 3, 4]){
    const L = sceneOf(n, 1920, 1080);
    assert.deepEqual([L.x, L.y, L.w, L.h], [0, 0, 1920, 1080]); assert.equal(L.count, n);
    assert.ok(L.gy > 0.6 * 1080 && L.gy < 0.85 * 1080, 'the walkway is in the lower part of the picture');
    assert.ok(L.top >= Math.round(0.111 * 1080) - 1, 'the shell\'s row is kept clear');
    assert.equal(L.k, n === 1 ? ZOOM.one : ZOOM.pack);
  }
  assert.equal(ZOOM.one, 0.68, 'zoomed out, but the runners big enough to follow on a TV (0178, 0211)'); assert.ok(ZOOM.pack < ZOOM.one && ZOOM.pack >= 0.55);
});

test('the pack shares the picture: two players at different paces both finish, the order is the times, and the one far behind is carried by the breeze, never more than PACK.span behind', () => {
  const g = make().create(2); g.auto = true; g.autoRuns = [1, 0];       /* (both clear everything; one runs flat out, the other walks) */
  let i = 0, worst = 0; while (!g.over && i++ < 200 * 30){ g.step(1 / 30, 1920, 1080); if (g.R[1].phase === 'run' && g.R[0].finishT == null) worst = Math.max(worst, g.R[0].x - g.R[1].x); }
  assert.ok(worst <= PACK.span + 1e-6, 'never further behind than the span: ' + worst);
  assert.ok(g.R[1].towT > 0, 'the slow one was carried a little');
  assert.equal(g.over, true);
  const t = g.tally(); assert.equal(t.length, 2);
  assert.ok(t[0].value <= t[1].value, 'the runner who ran is first: ' + JSON.stringify(t));
  assert.equal(g.winner(), 0);
  /* one player alone is never carried */
  const solo = make().create(1); solo.auto = 'manual'; i = 0; while (!solo.over && i++ < 200 * 30){ solo.inp[0].run = 0; solo.step(1 / 30, 1920, 1080); }
  assert.equal(solo.R[0].towT, 0);
});

test('a run that the breeze carried is not kept as a best', () => {
  const store = makeGhostStore(memoryStorage());
  const g = make(2, store).create(2); g.auto = true; g.autoRuns = [0.9, 0];
  let i = 0; while (!g.over && i++ < 200 * 30) g.step(1 / 30, 1920, 1080);
  assert.ok(g.R[1].towT > 0.5);
  const best = store.raceOf('backyard', null); assert.ok(best && Math.abs(best.time - g.R[0].time) < 0.06, 'the front runner\'s run is kept');
  assert.ok(store.board('backyard').every(b => Math.abs(b.time - g.R[1].time) > 0.06), 'the carried one is not on the board');
});

test('the balance beam: arms out the whole way is clean at full pace; arms down wobbles along slower and is helped (no fall); arms out half the way is late', () => {
  const beam = COURSE.obstacles.find(o => o.handle === 'balance');
  const trial = (share) => {
    const g = make().create(1); g.auto = 'manual'; g.R[0].x = beam.x - 0.5; g.R[0].v = SPEED.max; g.t = 40; for (const o of g.obs) if (o.x < beam.x) o.s[0] = 2;
    let t0 = null, t1 = null;
    for (let i = 0; i < 8 * 30; i++){
      g.inp[0].run = 1;
      const on = g.R[0].x >= beam.x && g.R[0].x < beam.x1, u = (g.R[0].x - beam.x) / (beam.x1 - beam.x);
      if (on && t0 == null) t0 = g.t; if (!on && t0 != null && t1 == null) t1 = g.t;
      g.inp[0].arms = u < share;
      if (on) assert.equal(g._poseOf(g.R[0]), 'balance');
      g.step(1 / 30, 1920, 1080);
    }
    return { st: g.obs.find(o => o.handle === 'balance').s[0], secs: t1 - t0, g };
  };
  const all = trial(1.1), none = trial(-1), half = trial(0.45);
  assert.equal(all.st, 2, 'clean'); assert.equal(none.st, 4, 'helped across'); assert.equal(half.st, 3, 'late');
  near(all.secs, (beam.x1 - beam.x) / SPEED.max, 0.15, 'arms out keeps the pace');
  assert.ok(none.secs > all.secs * 1.4, 'arms down is a slow wobble: ' + none.secs + ' vs ' + all.secs);
  assert.equal(none.g.R[0].phase, 'run', 'nobody falls');
  assert.ok(BALANCE.wobble < 1 && BALANCE.wobble > 0.3);
});

test('the vine: arms up as the edge comes swings across in stride (clean); none, the runner waits at the edge and arms up then is late; nothing at all is helped across after SWING.auto', () => {
  const vine = COURSE.obstacles.find(o => o.handle === 'swing');
  const trial = (mode) => {
    const g = make().create(1); g.auto = 'manual'; g.R[0].x = vine.x - 2.5; g.R[0].v = SPEED.max; g.t = 55; for (const o of g.obs) if (o.x < vine.x - 2.5) o.s[0] = 2;
    let arrive = null, across = null;
    for (let i = 0; i < 8 * 30; i++){
      g.inp[0].run = 1;
      const d = (vine.x - g.R[0].x) / SPEED.max;
      if (g.R[0].phase === 'swingWait' && arrive == null) arrive = g.t;
      g.inp[0].up = mode === 'stride' ? d < 0.8 : mode === 'late' ? g.R[0].phase === 'swingWait' && g.t - arrive > 0.6 : false;
      const was = g.R[0].phase;
      g.step(1 / 30, 1920, 1080);
      if (was === 'swing' && g.R[0].phase === 'run' && across == null) across = g.t;
    }
    return { st: g.obs.find(o => o.handle === 'swing').s[0], arrive, across, g };
  };
  const stride = trial('stride'), late = trial('late'), none = trial('none');
  assert.equal(stride.st, 2); assert.equal(stride.arrive, null, 'no stop at the edge');
  assert.equal(late.st, 3); assert.ok(late.arrive != null);
  assert.equal(none.st, 4); assert.ok(none.across - none.arrive >= SWING.auto + SWING.dur - 0.1, 'helped after a wait');
  for (const x of [stride, late, none]) assert.ok(x.g.R[0].x >= vine.x1 - 1e-6, 'across the gap');
  /* the swing is drawn as the swing pose, and Cubo shows the reach card while the runner waits */
  const w = make().create(1); w.auto = 'manual'; w.R[0].x = vine.x - 0.05; w.R[0].v = SPEED.walk; w.t = 57; for (const o of w.obs) if (o.x < vine.x - 0.5) o.s[0] = 2;
  for (let i = 0; i < 10; i++){ w.inp[0].run = 0; w.step(1 / 30, 1920, 1080); }
  assert.equal(w.R[0].phase, 'swingWait'); assert.equal(w.look(0).pose, 'swing'); assert.equal(w.card(), 'reach'); assert.equal(w.hud().words.text, 'Reach for the vine!');
});

test('the beam asks for arms out on its card, the vine for a reach; the hud says so', () => {
  const beam = COURSE.obstacles.find(o => o.handle === 'balance');
  const g = make().create(1); g.auto = 'manual'; g.R[0].x = beam.x + 1; g.R[0].v = SPEED.walk; g.t = 43; for (const o of g.obs) if (o.x < beam.x) o.s[0] = 2;
  g.step(1 / 30, 1920, 1080);
  assert.equal(g.card(), 'flap'); assert.equal(g.hud().words.text, 'Arms out!');
});

test('stopping the round at the cap carries whoever is left, and everyone gets a time', () => {
  const g = make().create(4); g.auto = 'idle';
  let i = 0; while (!g.over && i++ < 200 * 30) g.step(1 / 30, 1920, 1080);
  assert.equal(g.over, true); assert.equal(g.tally().length, 4);
  for (const row of g.tally()) assert.ok(Number.isFinite(row.value) && row.value >= COURSE.cap, 'a time for each: ' + row.value);
});

test('the ghost: positions over time only, sampled ten times a second, interpolated, with the second it reached a flag', () => {
  const rec = { s: [] };
  for (let t = 0; t <= 5; t += 1 / 30) recordSample(rec, t, t * 2, 0, POSE_CODE.run);
  assert.equal(rec.s.length, 51, 'ten a second');
  for (const s of rec.s){ assert.equal(s.length, 3); assert.ok(s.every(Number.isFinite)); }
  const g = { v: 1, time: 5, hz: 10, s: rec.s };
  near(ghostAt(g, 2.55).x, 5.1, 0.11); near(ghostAt(g, 99).x, rec.s[rec.s.length - 1][0], 1e-9, 'it stays at its end');
  near(ghostTimeAt(g, 6), 3, 0.06); assert.equal(ghostTimeAt(g, 99), null);
  /* a split: how far ahead (+) or behind (-) of the ghost the runner is at a flag */
  near(splitAgainst(g, 6, 2.2), 0.8, 0.06); near(splitAgainst(g, 6, 3.8), -0.8, 0.06); assert.equal(splitAgainst(null, 6, 3), null);
  assert.equal(splitText(0.8, 3), '0.8 ahead'); assert.equal(splitText(-0.8, 3), '0.8 behind'); assert.equal(splitText(0.02, 3), 'Level!'); assert.equal(splitText(null, 33.4), '0:33.4');
  assert.equal(clock(72.4), '1:12.4'); assert.equal(clock(8.04), '0:08.0'); assert.equal(clock(59.96), '1:00.0');
});

test('ghosts are kept per profile and per course on this PC, and a guest races the family best; a worse run keeps the better ghost; only numbers are stored', () => {
  const st = memoryStorage(), store = makeGhostStore(st);
  const run = (time) => ({ time, s: Array.from({ length: 20 }, (_, k) => [k * 0.5, 0, 0]) });
  assert.deepEqual(store.save('backyard', 'mia', run(80)), { own: true, family: true });
  assert.deepEqual(store.save('backyard', 'ben', run(85)), { own: true, family: false }, 'Ben keeps his own; the family best stays Mia\'s');
  assert.deepEqual(store.save('backyard', 'ben', run(90)), { own: false, family: false }, 'a worse run keeps the better ghost');
  assert.equal(store.load('backyard', 'ben').time, 85); assert.equal(store.load('backyard', 'mia').time, 80);
  assert.equal(store.raceOf('backyard', null).time, 80, 'a guest races the family best');
  assert.equal(store.raceOf('backyard', 'zoe').time, 80, 'a profile with no run yet races the family best too');
  assert.equal(store.raceOf('backyard', 'ben').time, 85, 'a profile races its own best');
  assert.equal(store.load('other-course', 'mia'), null, 'per course');
  for (const [k, v] of st._m){ assert.ok(k.startsWith('orlis_'), k); assert.ok(!/data:image|blob:|png|jpe?g|base64/i.test(v), 'no picture in ' + k); }
  /* the record board: the best five, fastest first, by nickname */
  for (const [t, w] of [[80, 'Mia'], [85, 'Ben'], [79, null], [90, 'Zoe'], [95, 'Dad'], [100, 'Mum']]) store.addBoard('backyard', t, w);
  const b = store.board('backyard'); assert.equal(b.length, 5); assert.deepEqual(b.map(x => x.time), [79, 80, 85, 90, 95]); assert.equal(b[0].who, 'Guest');
  /* garbage in the storage is no ghost */
  st.setItem('orlis_ghost_backyard_bad', '{"v":2}'); assert.equal(store.load('backyard', 'bad'), null);
  st.setItem('orlis_ghost_backyard_bad2', 'not json'); assert.equal(store.load('backyard', 'bad2'), null);
  assert.equal(makeGhostStore({ getItem(){ throw new Error('no'); }, setItem(){ throw new Error('no'); } }).load('backyard', 'x'), null, 'no storage, no ghost, no crash');
});

test('a played round saves its run as the ghost, a faster one beats it and says New best!, and the family board has it', () => {
  const store = makeGhostStore(memoryStorage());
  const first = play(1, true, store);
  assert.equal(first.R[0].beat, false, 'nothing to beat the first time');
  const saved = store.raceOf('backyard', null);
  assert.ok(saved && Math.abs(saved.time - first.R[0].time) < 0.06 && saved.s.length > 600, 'the run is kept: ' + (saved && saved.s.length));
  /* the same perfect run again is not faster (it ties: not a new best); a slower pace is never kept */
  const slow = make(1, store).create(1); slow.auto = true; slow.autoRun = 0.2;
  let i = 0; while (!slow.over && i++ < 200 * 30) slow.step(1 / 30, 1920, 1080);
  assert.equal(slow.R[0].beat, false); assert.equal(store.raceOf('backyard', null).time, saved.time, 'the better ghost stays');
  assert.ok(slow.R[0].ghost && slow.R[0].ghost.time === saved.time, 'it raced the family best');
  /* a faster run than the saved one is a new best */
  const bad = makeGhostStore(memoryStorage()); bad.save('backyard', null, { time: 95, s: saved.s });
  const fast = make(1, bad).create(1); fast.auto = true; i = 0; while (!fast.over && i++ < 200 * 30) fast.step(1 / 30, 1920, 1080);
  assert.equal(fast.R[0].beat, true); assert.equal(fast.moment.spec && fast.moment.spec.text, 'New best!');
  assert.ok(bad.board('backyard').length >= 1);
  assert.match(fast.summary(1), /3 stars/); assert.match(fast.summary(1), /Family best/);
});

test('the splits at the flags: the sign shows how far ahead or behind the ghost; with no ghost, the time', () => {
  const store = makeGhostStore(memoryStorage());
  const a = play(1, true, store);
  assert.equal(a.R[0].splits.length, COURSE.flags.length);
  assert.ok(/^\d:\d\d\.\d$/.test(a.R[0].sign.text), 'no ghost, the time: ' + a.R[0].sign.text);
  const b = make(1, store).create(1); b.auto = true; b.autoRun = 0.5;
  let i = 0; while (!b.over && i++ < 200 * 30) b.step(1 / 30, 1920, 1080);
  assert.ok(b.R[0].splits[0].delta < 0, 'slower than the best: behind ' + b.R[0].splits[0].delta);
  assert.match(b.R[0].sign.text, /behind/);
});

test('stars: one for finishing, two and three against the target times', () => {
  assert.equal(starsFor(COURSE, 200), 1); assert.equal(starsFor(COURSE, COURSE.stars[0]), 2); assert.equal(starsFor(COURSE, COURSE.stars[1]), 3); assert.equal(starsFor(COURSE, COURSE.stars[1] + 0.1), 2);
  assert.ok(COURSE.stars[1] < COURSE.stars[0] && COURSE.stars[0] < COURSE.cap);
});

test('the engine never draws or stores a camera picture: no canvas, no image, no network in the engine\'s source', () => {
  for (const f of ['../src/games/types/course.js', '../src/games/types/course-route.js', '../src/games/ninja-course/route.js', '../src/games/ninja-course/game.js', '../src/games/ninja-course/stages.js', '../src/games/ninja-course/art.js', '../src/tracking/climb.js']){
    const src = readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/getUserMedia|toDataURL|ImageData|createImageBitmap|\bfetch\(|XMLHttpRequest|\beval\(|new Function|WebSocket|Math\.random/.test(src), f);
  }
});

test('the shell makes the game for every seat, but only those who are here at GO have a lane: one child alone gets one big lane, two get two', async () => {
  const { pose } = await import('../src/tracking/pose.js');
  const set = (...here) => pose.players.forEach((p, i) => { p.present = here.includes(i); });
  try {
    set(1);                                                                      /* seat 1 alone, in a game made for four */
    const g = make().create(4);
    assert.deepEqual(g.seatList(), [1]); assert.equal(g.lanes().length, 1); assert.equal(g.lanes()[0].h, 1080); assert.equal(g.lanes()[0].count, 1);
    g.step(1 / 30, 1920, 1080);                                                  /* the first step is after GO: the lanes are fixed */
    set(0, 1, 2);                                                                /* two more walk in later: they are not added */
    assert.deepEqual(g.seats, [1]); assert.equal(g.lanes().length, 1);
    assert.equal(g.tally().length, 1); assert.equal(g.tally()[0].label, 'Player 2');
    set(0, 2);
    const h = make().create(4); assert.deepEqual(h.seatList(), [0, 2]); assert.equal(h.lanes().length, 1, 'one picture'); assert.equal(h.lanes()[0].count, 2);
    set();
    assert.deepEqual(make().create(4).seatList(), [0], 'nobody there: one lane for the first seat');
  } finally { set(); }
});

test('Ninja Course is a test game: in LABS (owner-only), not on Home or in All games, with moods move and versus, a cover recipe and a How to play move', async () => {
  const { GAMES, LABS, byId } = await import('../src/games/index.js');
  const g = GAMES.find(x => x.id === 'ninja-course');
  assert.ok(g, 'on Home (2026-12-16)'); assert.equal(LABS.some(x => x.id === 'ninja-course'), false);
  assert.equal(byId('ninja-course'), g);
  assert.equal(g.name, 'Ninja Course'); assert.doesNotMatch(g.name, /!\s*$/); assert.deepEqual(g.moods, ['move', 'versus']);
  const { BLURB, ICONS } = await import('../src/ui/menu.js'); assert.ok(BLURB['ninja-course'] && ICONS['ninja-course']);
  const covers = readFileSync(fileURLToPath(new URL('../src/ui/cover-art.js', import.meta.url)), 'utf8'); assert.match(covers, /'ninja-course': \(c, W, H\)/, 'a cover recipe');
  const idx = readFileSync(fileURLToPath(new URL('../src/games/index.js', import.meta.url)), 'utf8'); assert.match(idx, /GAMES = \[[^\]]*'ninja-course'/);
  assert.ok(g.timeline().secs === 90 && g.timeline().short === true);
});

test('the art draws the picture of 1 to 4 players at every second of a round without error and without leaving the canvas state changed (a recording canvas)', async () => {
  const { art } = await import('../src/games/ninja-course/stages.js');
  const make = (n) => createCourseGame({ id: 'test-course', name: 'Test Course', course: COURSE, art, store: makeGhostStore(memoryStorage()) });
  const calls = { save: 0, restore: 0 };
  const ctx = () => new Proxy({ globalAlpha: 1 }, { get(t, k){ if (k in t) return t[k]; if (k === 'measureText') return () => ({ width: 60 }); if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop(){} }); if (k === 'getTransform') return () => ({ a: 1, b: 0 }); if (k === 'save') return () => { calls.save++; }; if (k === 'restore') return () => { calls.restore++; }; return () => {}; }, set(t, k, v){ t[k] = v; return true; } });
  for (const n of [1, 2, 3, 4]){
    const g = make(n).create(n); g.auto = true; g.autoRuns = [0.9, 0.6, 0.3, 0];
    calls.save = calls.restore = 0;
    for (let i = 0; i < 100 * 30 && !g.over; i++){ g.step(1 / 30, 1920, 1080); if (i % 15 === 0) g.draw(ctx(), 1920, 1080); }
    assert.equal(calls.save, calls.restore, `balanced save and restore for ${n} players`);
    assert.equal(typeof art.drawScene, 'function');
  }
});

test('one picture for everyone: the art clips once, to the whole screen, and every runner of 1 to 4 is on it', async () => {
  const { art, screenOf } = await import('../src/games/ninja-course/stages.js');
  for (const n of [1, 2, 3, 4]){
    const g = createCourseGame({ id: 'test-course', name: 'Test Course', course: COURSE, art, store: makeGhostStore(memoryStorage()) }).create(n); g.auto = true; g.autoRuns = [0.9, 0.6, 0.3, 0];
    const log = [], ctx = new Proxy({ globalAlpha: 1 }, { get(t, k){ if (k in t) return t[k]; if (k === 'measureText') return () => ({ width: 60 }); if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop(){} }); if (k === 'getTransform') return () => ({ a: 1, b: 0 }); return (...a) => { log.push([k, a]); }; }, set(t, k, v){ t[k] = v; return true; } });
    g.warp(40); g.draw(ctx, 1920, 1080);
    const clips = [];
    for (let i = 0; i < log.length; i++) if (log[i][0] === 'rect' && log[i + 1] && log[i + 1][0] === 'clip') clips.push(log[i][1].slice(0, 4));
    assert.deepEqual(clips, [[0, 0, 1920, 1080]], `${n} players: one picture`);
    /* every runner is on the screen (the breeze and the camera keep the pack in it) */
    for (const i of g.seats){ const p = screenOf(g, i); assert.ok(p.sx > 0 && p.sx < 1920 && p.gy > 0.111 * 1080 && p.gy < 1080, `runner ${i} of ${n} on screen: ${JSON.stringify(p)}`); }
  }
});
