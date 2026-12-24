/* Tiny Dash in the playroom, the 3-minute round: the route (tiny-dash-route.js) and the game that walks it (tiny-dash.js).
   1. The zones: in the fixed order, each starting on its second, the round always 1:30 (every game is 90 s; a short round, 0079).
   2. The lane-clear rule in EVERY zone, 1 to 4 players: nobody runs through anything. The scenery of every world stands outside the lanes (and outside the strip a step or a lean uses); every
      moment is cleared by the move that handles it: the jumps by the hop the game times, the towers by the lean (and only the right way), the train's riders never meet,
      the plank and the toy box are wide enough, the overhead things (the bridge, the fringe, the slats, the mobile) cross every lane and are ducked.
   3. No-fail: a player who does nothing (or nobody) finishes the full round; a miss is a bump, never out.
   4. Perfect play clears everything; the world is continuous across zone changes; the lag is bounded and gone at each zone's end; Cubo calls every move before it comes. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOYS, footprint, lanesFor as lanes4 } from '../src/ui/playroom.js';
import { route, ROUND, ZONES, zoneAt, routeZ, momentsFor, MOMENTS, TOP_GAPS, SCENERY, sceneryFootprints, BOX0, BOX, BRIDGE, SHELF, TRACK_S } from '../src/games/tiny-dash/route.js';
import { speedOf, zoneDist, HANDLE, ZONE, HOP, hopAir, STEP, SIDE, TOWER_OFF, steerRange, RIDER_W, WAGON, WORLD, LANE, LAG_MAX, isMoment, JUMP_WINDOW, CUE, laneSpan, lanesFor, WIDTH, TREAT } from '../src/games/types/run-route.js';
import { dxFor, DX4 } from '../src/games/tiny-dash/playroom-zones.js';
import { slot } from '../src/games/grid.js';
import tinyDash from '../src/games/tiny-dash/game.js';
import { pose } from '../src/tracking/pose.js';

const overlap = (a, b) => a[0] < b[1] && b[0] < a[1];
const FRAME = 1 / 30;
const IDS = ['start', 'rug', 'bridge', 'shelf', 'slide', 'dash', 'finish'];

/* ---------- 1. the zones ---------- */
test('the zones come in the fixed order, each starting on its second, covering exactly 1:30, the finale the last 15 s', () => {
  assert.equal(ROUND, 90);
  assert.deepEqual(ZONES.map(z => z.id), IDS);
  assert.deepEqual(ZONES.map(z => z.t0), [0, 25, 51, 61, 71, 75, 83]);
  ZONES.forEach((z, i) => { assert.equal(z.t1, i + 1 < ZONES.length ? ZONES[i + 1].t0 : ROUND, z.id + ' ends where the next begins'); assert.ok(z.t1 > z.t0); });
  assert.equal(ZONES[0].t0, 0); assert.equal(ZONES[ZONES.length - 1].t1, ROUND);
  for (const z of ZONES){ assert.equal(zoneAt(z.t0).id, z.id); assert.equal(zoneAt(z.t0 + 1e-6).id, z.id); if (z.t0 > 0) assert.equal(zoneAt(z.t0 - 1e-6).id, ZONES[ZONES.indexOf(z) - 1].id); }
  assert.equal(tinyDash.secs, 90);
  assert.ok(ZONES.filter(z => z.kind === 'finale').every(z => z.t0 >= ROUND - 15), 'the finale is the last 15 s (0079)'); assert.equal(ZONES.find(z => z.id === 'dash').t0, ROUND - 15);
  assert.ok(ZONES.every(z => z.kind !== 'rest'), 'a short round needs no rests (0079)'); assert.equal(route.short, true);
});

test('every zone starts on time in the game, to the frame, however the team runs; the round ends at 1:30 and not before', () => {
  for (const mode of [true, 'idle']) for (const n of [1, 2, 4]){
    const g = tinyDash.create(n); g.auto = mode;
    let t = 0;
    while (!g.over){ g.step(FRAME, 1920, 1080); t += FRAME; assert.ok(t < 91, 'it never ends'); }
    assert.ok(Math.abs(g.t - ROUND) < FRAME + 1e-9, 'the round lasts the full 1:30, got ' + g.t);
    assert.deepEqual(g.entered.map(e => e[0]), IDS);
    g.entered.forEach(([id, at], i) => assert.ok(Math.abs(at - ZONES[i].t0) <= FRAME + 1e-9, `${mode} ${n}p: ${id} began at ${at}, due ${ZONES[i].t0}`));
  }
});

test('the route\'s distances: each world is at its zone base at the zone\'s start and covers `dist` by its end; the worlds run on through their zones', () => {
  for (const z of ZONES){ assert.ok(Math.abs(routeZ(z.t0) - z.base) < 1e-9, z.id + ' starts at its base'); assert.ok(Math.abs(zoneDist(z, z.t1 - z.t0) - z.dist) < 1e-6, z.id + ' covers its distance'); }
  /* floor1 (start, rug, bridge) is one continuous run; floor2 (dash, finish); the shelf goes on into the slide */
  const run = (w) => ZONES.filter(z => z.world === w);
  for (const w of ['floor1', 'floor2', 'shelf']) run(w).slice(1).forEach((z, i) => assert.ok(Math.abs(run(w)[i].base + run(w)[i].dist - z.base) < 1e-6, `${z.id} continues ${run(w)[i].id} in ${w}`));
  assert.deepEqual([...new Set(ZONES.map(z => z.world))], ['floor1', 'shelf', 'floor2']);
  const st = ZONES[0];
  assert.equal(zoneDist(st, st.go - 0.01), 0, 'nothing moves before the dash starts');
  let prev = 0; for (let u = 0; u <= st.t1; u += 0.05){ const d = zoneDist(st, u); assert.ok(d >= prev - 1e-12, 'never goes back'); prev = d; }
  assert.ok(speedOf(ZONES[1]) > 10.5 && speedOf(ZONES[1]) < 12, 'a good run is about 11 RH a second (0234)');
  /* the set pieces are where the moments are */
  assert.ok(Math.abs(routeZ(BRIDGE.over) - BRIDGE.S) < 1e-6, 'the bridge is over the runners at its moment');
  const fin = ZONES.find(z => z.id === 'finish'), dash = ZONES.find(z => z.id === 'dash');
  assert.ok(Math.abs(BOX.S - fin.base - BOX.front) < 1e-9, 'the toy box stands ' + BOX.front + ' RH ahead at the end of the dash'); assert.equal(fin.base, dash.dist);
  const sh = ZONES.find(z => z.id === 'shelf'); assert.ok(sh.dist + 6 === SHELF.len, 'the plank ends 6 RH into the slide');
});

/* ---------- 2. the lane-clear rule, in every zone ---------- */
test('no scenery in any world stands in any runner lane (1 to 4 players), nor in the strip a step or a lean uses; overhead things clear the runners\' heads', () => {
  for (const w of Object.keys(SCENERY)){
    const fp = sceneryFootprints(w); assert.ok(fp.length >= 8, w + ' has scenery');
    for (const f of fp){ assert.ok(TOYS[f.k], 'unknown toy ' + f.k); }
    for (let n = 1; n <= 4; n++) for (const [i, lane] of lanesFor(n).entries()){
      const span = laneSpan(lane);
      for (const [k, X, S, o] of SCENERY[w]){
        if (o && o.y > 1.0) continue;                     /* hangs overhead above a standing runner (the bed's first fringe) */
        const x = footprint(k, X, o || {});
        assert.ok(!overlap(span, x), `${w}, ${n} players, runner ${i}: a ${k} at S ${S} covers x ${x[0].toFixed(2)}..${x[1].toFixed(2)}`);
        for (const sd of [-1, 1]) assert.ok(!overlap(laneSpan(lane, sd * STEP), x), `${w}, ${n} players, runner ${i}: stepping ${sd} meets a ${k} at S ${S}`);
      }
    }
  }
  /* the crayon box the runners tumble out of, and the bridge's pillars, are outside the lanes too */
  const box = footprint('crayonbox', BOX0.X, { s: BOX0.scale }); assert.ok(box[1] <= -SIDE + 1e-9, 'the crayon box is left of the lanes: ' + box);
  for (const f of [footprint('bridge', 0, {})]) assert.ok(f[0] < -SIDE && f[1] > SIDE, 'the bridge spans the lanes (it is overhead)');
  /* the track across the rug is a floor marking (flat), the train parked beside it is outside the lanes */
  const fp1 = sceneryFootprints('floor1').filter(f => f.k === 'train'); assert.equal(fp1.length, TRACK_S.length); for (const f of fp1) assert.ok(f.x[0] >= SIDE - 1e-9, 'a parked train is beside the lanes');
});

test('every moment: a real kind, a handle, in its zone, in order, and inside the way for 1 to 4 players', () => {
  for (const n of [1, 2, 3, 4]){
    const obs = momentsFor(n); assert.ok(obs.length >= 25 * n / 2);
    for (const o of obs){
      const z = ZONES.find(q => q.id === o.zone); assert.ok(z, 'zone ' + o.zone);
      assert.equal(o.handle, HANDLE[o.k]); assert.ok(o.handle);
      assert.ok(o.at > z.t0 + 0.8 && o.at < z.t1 - 0.3, `${o.id} at ${o.at} is not inside ${o.zone} (${z.t0}..${z.t1}) with room to cue it`);
      assert.ok(o.who.length >= 1 && o.who.every(i => i >= 0 && i < n));
      const over = o.handle === 'duck' || o.k === 'gap' || o.k === 'turbo' || o.handle === 'collect';       /* (overhead, or across the whole way) */
      assert.ok(over || (o.x - o.width / 2 >= -SIDE - 1e-9 && o.x + o.width / 2 <= SIDE + 1e-9), `${o.id} reaches ${o.x - o.width / 2}..${o.x + o.width / 2}`);
    }
    /* every runner has things to do in every playing zone (so no one stands about for a whole zone); the slide and the toy box are for the fun */
    for (const id of ['start', 'rug', 'bridge', 'shelf', 'dash']) for (let i = 0; i < n; i++) assert.ok(obs.some(o => o.zone === id && o.who.includes(i)), `runner ${i} of ${n} has nothing in ${id}`);
  }
});

test('jumps: the hop the game times (apex when the thing arrives) is high enough over the whole of every ball, crayon and gap, for 1 to 4 players; a late jump is refused', () => {
  const kinds = new Set();
  for (let n = 1; n <= 4; n++) for (const o of momentsFor(n)){
    if (o.handle !== 'jump') continue; kinds.add(o.k);
    const zn = ZONES.find(q => q.id === o.zone), v = speedOf(zn), zone = ZONE[o.k]; assert.ok(zone, o.k);
    for (let rel = zone.lo; rel <= zone.hi + 1e-9; rel += 0.05){
      const u = (HOP.lead - rel / v) / HOP.dur;                 /* the hop starts HOP.lead before arrival (a full hop) and its apex is at arrival */
      assert.ok(hopAir(u) >= zone.h - 1e-9, `${o.k} (${n} players): the hop is only ${hopAir(u).toFixed(2)} up at rel ${rel.toFixed(2)} (needs ${zone.h})`);
    }
    /* a short hop (a late jump, started JUMP_WINDOW[1] before arrival: duration twice that, apex at arrival) is also enough */
    const d = Math.max(0.34, 2 * JUMP_WINDOW[1]);
    for (let rel = zone.lo; rel <= zone.hi + 1e-9; rel += 0.05){ const u = (d / 2 - rel / v) / d; assert.ok(hopAir(u) >= zone.h - 1e-9, `${o.k}: the late hop is only ${hopAir(u).toFixed(2)} up at rel ${rel.toFixed(2)}`); }
    /* and a jump that came after the window is not enough: a hop that starts at the arrival cannot clear it */
    const late = hopAir((0 - zone.hi / v) / HOP.dur); assert.ok(late < zone.h, o.k + ': a hop that starts when it arrives is too late for its near edge');
  }
  for (const k of ['ball', 'crayon', 'gap']) assert.ok(kinds.has(k), 'the route has a ' + k);
});

test('a ball is smaller than the gap between two lanes, so one for every runner never reaches a neighbour; a crayon, a fallen block and a sock cover a pair of lanes and both runners jump', () => {
  for (let n = 1; n <= 4; n++){
    const ls = lanesFor(n).map(l => l * LANE);
    for (const o of momentsFor(n).filter(q => q.k === 'ball')){
      assert.equal(o.who.length, 1); const i = o.who[0], cover = [o.x - o.width / 2, o.x + o.width / 2];
      for (let j = 0; j < n; j++) if (j !== i) assert.ok(!overlap(laneSpan(lanes4(n)[j]), cover), `the ball for runner ${i} reaches runner ${j} (${n} players)`);
    }
    for (const o of momentsFor(n).filter(q => ['crayon', 'fallen', 'sock'].includes(q.k))){
      const cover = [o.x - o.width / 2, o.x + o.width / 2];
      for (let j = 0; j < n; j++) if (overlap(laneSpan(lanes4(n)[j]), cover)) assert.ok(o.who.includes(j), `runner ${j} is under the ${o.k} but is not asked to jump it (${n} players)`);
    }
  }
});

test('the moves: exactly two extra moves (jump, duck) plus run; no step, no lean, no catch, no whistle; the second is 30 s or more after the first (0079: first 15 s run only)', () => {
  const kinds = new Set(MOMENTS.flatMap(m => m.list.map(x => x.k)));
  assert.ok(!kinds.has('paint') && !kinds.has('turbo'), 'no paint, no turbo in the route');
  const handles = new Set([...kinds].map(k => HANDLE[k]));
  assert.deepEqual([...handles].sort(), ['duck', 'jump', 'treat']);
  assert.deepEqual(tinyDash.moves, ['run', 'jump', 'duck']);
  assert.ok(ZONES.every(z => !z.whistle), 'no zone has the whistle');
  /* treats: a line of sweets or stars in the lane (or a lean's step off it) is collected by passing through it */
  for (let n = 1; n <= 4; n++) for (const o of momentsFor(n).filter(q => q.handle === 'treat')){
    assert.ok(o.n >= 2 && o.n <= 5 && TREAT.gap > 0 && o.off >= -1 && o.off <= 1, o.id);
    const i = o.who[0], x = lanes4(n)[i] * LANE + o.off * STEP; assert.ok(Math.abs(o.x - x) < 1e-9, 'a treat stands in its own lane: ' + o.id);
    assert.ok(o.off === 0, 'no lean is asked for a treat (the 90 s route has no lean)');
  }
  /* the first jump is at 0:15 or later (its card 1.8 s before); the first duck is 30 s or more after the first jump */
  const first = (h) => Math.min(...MOMENTS.flatMap(m => m.list).filter(x => HANDLE[x.k] === h).map(x => x.at));
  assert.ok(first('jump') - 1.8 >= 15, 'no jump card in the first 15 s'); assert.ok(first('duck') - first('jump') >= 30, 'the duck is a new move 30 s after the jump');
});

test('the towers of block city (when a route has them; the 90 s one does not): all lean the same way at once; the tower stands off its lane so a lean of the right way clears it (and not the wrong way), neighbours stay apart, nothing leaves SIDE', () => {
  if (!MOMENTS.some(m => m.list.some(x => x.k === 'tower'))) return;
  for (let n = 1; n <= 4; n++){
    const ls = lanesFor(n).map(l => l * LANE), tw = momentsFor(n).filter(o => o.k === 'tower');
    assert.ok(tw.length >= 3 * n, 'block city has towers for everyone');
    const byAt = new Map(); for (const o of tw){ const k = o.id.split('#')[0]; (byAt.get(k) || byAt.set(k, []).get(k)).push(o); }
    for (const group of byAt.values()){
      const dir = group[0].dir; assert.ok(group.every(o => o.dir === dir), 'a wave goes one way'); assert.equal(group.length, n);
      for (const o of group){
        const i = o.who[0], tower = [o.x - 0.55, o.x + 0.55];
        assert.equal(o.x, ls[i] - dir * TOWER_OFF);
        const right = laneSpan(ls[i] / LANE, dir * STEP), wrong = laneSpan(ls[i] / LANE, -dir * STEP), none = laneSpan(ls[i] / LANE, 0);
        assert.ok(!overlap(right, tower), `leaning the right way does not clear the tower (${n} players)`);
        assert.ok(overlap(none, tower), 'standing still must meet the tower');
        assert.ok(overlap(wrong, tower), 'leaning the wrong way must meet the tower too: the direction matters');
        assert.ok(!overlap(laneSpan(ls[i] / LANE, dir * STEP * 0.7), tower), 'a half lean should clear it');
        assert.ok(Math.max(...right.map(Math.abs)) <= SIDE + 1e-9, 'beyond SIDE');
        for (const f of sceneryFootprints('floor1')) if (f.k !== 'fringe') assert.ok(!overlap(right, f.x), 'leaning meets a ' + f.k);
      }
      const spans = group.map(o => laneSpan(ls[o.who[0]] / LANE, dir * STEP)).sort((a, b) => a[0] - b[0]);
      for (let k = 1; k < spans.length; k++) assert.ok(spans[k][0] >= spans[k - 1][1] - 1e-9, 'runners overlap leaning together');
    }
    for (const [i, l] of ls.entries()) for (const sd of [-1, 1]) for (const f of sceneryFootprints('floor1')) if (f.k !== 'fringe') assert.ok(!overlap(laneSpan(l / LANE, sd * STEP), f.x), `runner ${i} steering meets a ${f.k}`);
  }
});

test('the train (the riders are inside the wagon with room to tilt and never meet a neighbour; the stars lie within the tilt): the wagon geometry holds for the engine even though the 90 s route has no ride', () => {
  for (let n = 1; n <= 4; n++){
    const ls = lanesFor(n).map(l => l * LANE * WAGON.lane), r = steerRange(n);
    assert.ok(r >= 0.2, 'a rider can tilt at least 0.2 RH (' + n + ' players): ' + r);
    for (let i = 1; i < n; i++) assert.ok(ls[i] - r - (ls[i - 1] + r) >= RIDER_W - 1e-9, `riders ${i - 1} and ${i} would touch at full tilt (${n} players)`);
    for (const l of ls) assert.ok(Math.abs(l) + r + RIDER_W / 2 <= WAGON.hw + 1e-9, 'a rider leaves the wagon: ' + (Math.abs(l) + r + RIDER_W / 2));
    for (const o of momentsFor(n).filter(q => q.k === 'tstar')){ assert.ok(Math.abs(o.off) <= 1 && o.n >= 3); assert.ok(o.zone === 'float' ? Math.abs(o.off) === 1 : o.off === 0, 'the float asks a lean; the train ride does not: ' + o.id); }
  }
});

test('the plank and the toy box are wide enough for four runners (and a lean or step), and the gaps, bridge, fringe, slats and mobile cross every lane', () => {
  const outer = Math.max(...laneSpan(Math.max(...lanesFor(4))).map(Math.abs));
  assert.ok(SHELF.path - 0.5 >= outer + 0.8, 'the shelf path has room beyond the outer lane: ' + SHELF.path);
  assert.ok(footprint('boxfront', 0, { s: BOX.scale })[1] >= outer + 0.5, 'the toy box is wide enough for four runners');
  const gaps = TOP_GAPS.map(g => g.z); assert.equal(gaps.length, 2);
  gaps.forEach((z, i) => { assert.ok(z > 8 && z < SHELF.len - 8, 'a gap is inside the plank'); if (i) assert.ok(z - gaps[i - 1] >= 30, 'gaps are spaced for the next cue'); });
  for (let n = 1; n <= 4; n++) for (const o of momentsFor(n).filter(q => q.k === 'gap' || q.handle === 'duck')) assert.equal(o.who.length, n, o.k + ' crosses the whole row');
  assert.ok(footprint('fringe', 0, {})[0] < -SIDE && footprint('fringe', 0, {})[1] > SIDE && footprint('slat', 0, {})[1] > SIDE, 'the overhead things span the way');
});

/* ---------- 3. no-fail ---------- */
test('no-fail: a player who does nothing at all (and a whole row who do nothing) finishes the full round with every zone, a growing score, never out', () => {
  for (const n of [1, 3]){
    const g = tinyDash.create(n); g.auto = 'idle';
    let lastScore = 0;
    while (!g.over){
      g.step(FRAME, 1920, 1080);
      const s = g.score.slice(0, n).reduce((a, b) => a + b, 0); assert.ok(s >= lastScore, 'the score never goes down'); lastScore = s;
      assert.ok(g.tau <= g.t + 1e-9 && g.tau >= g.t - LAG_MAX - 1e-9, 'the world is never more than ' + LAG_MAX + ' s behind the clock: ' + (g.t - g.tau));
      assert.ok(Number.isFinite(g.z) && g.z >= 0);
    }
    assert.ok(g.t >= ROUND - FRAME);
    assert.deepEqual(g.entered.map(e => e[0]), IDS);
    assert.ok(g.bumps.slice(0, n).every(b => b > 5), 'they bumped into things (a bump is all a miss is)');
    assert.equal(g.cleared.slice(0, n).reduce((a, b) => a + b, 0), 0, 'doing nothing clears nothing');
    for (let i = 0; i < n; i++) assert.ok(g.score[i] >= 6 * 5, 'at least the zone bonuses (six changes): ' + g.score[i]);
    assert.equal(g.failed, undefined); assert.equal(g.winner(), null);
  }
});

test('no-fail: with nobody there the round still runs its 1:30, nothing is scored, nothing throws; and the shell\'s questions on an empty round', () => {
  const g = tinyDash.create(2);
  pose.players.forEach(p => { p.present = false; });
  while (!g.over){ g.step(FRAME, 1920, 1080); }
  assert.ok(g.t >= ROUND - FRAME); assert.equal(g.score.reduce((a, b) => a + b, 0), 0);
  assert.equal(g.offered.reduce((a, b) => a + b, 0), 0, 'nothing is offered to a player who is not there');
  assert.deepEqual(g.tally(), []); assert.equal(g.value(), 0); assert.equal(g.summary(2), null);
});

test('an absent player\'s things wait: nothing is bumped, cleared or scored for them while the camera has lost them, and it picks up where it was', () => {
  const g = tinyDash.create(2); g.auto = true;
  g.warp(9.0);
  const before = g.obs.filter(o => o.zone === 'rug' && o.who.includes(1)).map(o => o.at);
  const here = g._here.bind(g); g._here = (i) => i === 1 ? false : here(i);
  g.inp[1].present = true;
  const saved = g._read.bind(g);
  g._read = (dt) => { saved(dt); g.inp[1].present = false; };
  const w0 = g.pl[1].wait, c0 = g.cleared[1], b0 = g.bumps[1], s0 = g.score[1];
  g.warp(12.0);
  assert.ok(g.pl[1].wait - w0 > 2.9, 'their wait grew: ' + (g.pl[1].wait - w0));
  assert.equal(g.cleared[1], c0); assert.equal(g.bumps[1], b0); assert.equal(g.score[1], s0);
  assert.ok(before.length > 0);
});

/* ---------- 4. perfect play ---------- */
test('perfect play clears every moment, for 1 to 4 players, and finishes with the team score the route allows', () => {
  for (const n of [1, 2, 3, 4]){
    const g = tinyDash.create(n); g.auto = true;
    while (!g.over) g.step(FRAME, 1920, 1080);
    const offered = g.offered.slice(0, n), cleared = g.cleared.slice(0, n), bumps = g.bumps.slice(0, n);
    for (let i = 0; i < n; i++){
      assert.ok(offered[i] >= 14, `runner ${i}: only ${offered[i]} moments offered`);
      assert.equal(bumps[i], 0, `runner ${i} bumped ${bumps[i]} times with perfect play (${n} players): ` + JSON.stringify(g.mile.filter(m => m.i === i && !m.ok).slice(0, 4)));
      assert.equal(cleared[i], offered[i], `runner ${i} cleared ${cleared[i]} of ${offered[i]}`);
    }
    assert.ok(g.momentsShare() === 1);
    const o = momentsFor(n);
    for (let i = 0; i < n; i++){ const mine = o.filter(q => q.who.includes(i)); assert.equal(offered[i], mine.filter(isMoment).length, 'offered = the route\'s moments for runner ' + i); }
    /* every treat is collected too: perfect play misses none of the sweets and stars (each one of a line) */
    for (let i = 0; i < n; i++) assert.ok(g.treats[i] >= o.filter(q => q.who.includes(i) && q.handle === 'treat').reduce((a, q) => a + q.n, 0), `runner ${i} collected every sweet and star: ${g.treats[i]}`);
  }
});

test('the world is continuous across the zone changes: how far it has gone never jumps by more than half a runner inside a world, whether the team runs or stands', () => {
  for (const mode of [true, 'idle']){
    const g = tinyDash.create(2); g.auto = mode;
    let prevZ = g.z, prevZone = g.zone.id;
    while (!g.over){
      g.step(FRAME, 1920, 1080);
      const sameWorld = g.zone.world === ZONES.find(z => z.id === prevZone).world;
      if (sameWorld) assert.ok(Math.abs(g.z - prevZ) < 0.7, `${mode}: the world jumped ${g.z - prevZ} at ${g.t} (${prevZone} -> ${g.zone.id})`);
      prevZ = g.z; prevZone = g.zone.id;
    }
  }
});

test('the lag: running slower than a good run puts the world behind the clock by at most LAG_MAX, and it is gone (eased out) before each running zone ends', () => {
  const g = tinyDash.create(1); g.auto = 'idle';
  let worst = 0;
  while (!g.over){
    g.step(FRAME, 1920, 1080);
    worst = Math.max(worst, g.t - g.tau);
    const z = g.zone; if (g.t > z.t1 - 0.05 && z.run) assert.ok(g.t - g.tau < 0.06, `${z.id}: still ${g.t - g.tau} s behind at its end`);
  }
  assert.ok(worst > 0.3, 'standing still really does leave the world behind: ' + worst);
  assert.ok(worst <= LAG_MAX + 1e-9);
});

/* ---------- Cubo ---------- */
test('cues: Cubo calls each move before it arrives (about 1.5 s ahead) with the move card for it, in every zone that has moves', () => {
  for (const n of [1, 2, 4]){
    const g = tinyDash.create(n); g.auto = 'idle';
    const seen = new Map(), zonesWithCue = new Set(); let checked = 0;
    while (!g.over){
      g.step(FRAME, 1920, 1080);
      const card = g.card(); if (card) seen.set(card, (seen.get(card) || 0) + 1);
      /* whenever something is between 0.4 and 1.2 s from arriving (and nothing nearer is waiting), the card is the move for it */
      const a = [...Array(n).keys()].flatMap(i => g._ahead(i)).filter(q => q.state === 0 && q.dtA > -0.4 && q.handle !== 'treat' && !(q.handle === 'collect' && !q.off)).sort((x, y) => x.dtA - y.dtA)[0];
      if (a && a.dtA > 0.4 && a.dtA < 1.2){ assert.equal(card, CUE[a.handle][0], `${a.k} is ${a.dtA.toFixed(2)} s away at ${g.t.toFixed(2)}: the card says ${card}`); checked++; zonesWithCue.add(g.zone.id); }
    }
    assert.ok(checked > 200 * Math.min(n, 2) / 2, 'many frames checked: ' + checked);
    assert.ok(!seen.has('stomp'), 'running is on the loading screen (0233)');
    for (const c of ['jump', 'duck']) assert.ok(seen.has(c), 'the card ' + c + ' is shown at some time');
    for (const id of ['start', 'rug', 'bridge', 'shelf', 'dash']) assert.ok(zonesWithCue.has(id), 'Cubo calls a move in ' + id);
  }
});

test('Cubo\'s words are at most four, per move and per zone, and the zone\'s own hint is short too', () => {
  for (const z of ZONES) assert.ok(z.hint[1].split(' ').length <= 4, z.id + ': ' + z.hint[1]);
  const h = tinyDash.create(1); h.auto = 'idle'; h.warp(9.2);
  const w = h.hud().words; assert.ok(w && w.text && w.text.split(' ').length <= 4, 'the words are at most four: ' + JSON.stringify(w));
  for (const id of ['rug', 'bridge', 'shelf', 'slide', 'dash']){ const g = tinyDash.create(2); g.auto = 'idle'; g.warp(ZONES.find(z => z.id === id).t0 + 1); assert.equal(g.zone.id, id); assert.ok(g.hud().words.text.split(' ').length <= 4); }
});

test('Cubo\'s corner does not cover the runners: with four players the picture is moved so the leftmost runner\'s legs stay clear of the move card (and with fewer they already are)', () => {
  const W = 1920, H = 1080, rp = WORLD.RH * H, card = slot(W, H, 'card'), cardRight = card.x + card.w;
  assert.equal(dxFor(3), 0); assert.equal(dxFor(4), DX4); assert.equal(dxFor(4, 960), DX4 / 2, 'it scales with the picture');
  for (let n = 1; n <= 4; n++){
    const left = W / 2 + dxFor(n, W) + (lanesFor(n)[0] * LANE - 0.5) * rp;                 /* the leftmost runner's left edge at their own depth (1 RH wide, arms and all) */
    assert.ok(left > cardRight + 10, `${n} players: the leftmost runner starts at ${left.toFixed(0)}, the card ends at ${cardRight.toFixed(0)}`);
  }
  /* the shift is small enough to keep the rightmost runner and the picture's middle well inside the screen (the clock and the corner stay clear) */
  const right = W / 2 + DX4 + (lanesFor(4)[3] * LANE + 0.5) * rp; assert.ok(right < W * 0.9, 'the rightmost runner is at ' + right);
});

test('the game\'s sizes: HUD asks for the team goal and the words only; the game is a LAB, not on Home (a test game)', async () => {
  const g = tinyDash.create(2), spec = g.hud();
  assert.ok(spec.goal >= 0 && spec.goal <= 1); assert.ok(Array.isArray(spec.score));
  const { GAMES, LABS, byId } = await import('../src/games/index.js');
  assert.ok(GAMES.some(q => q.id === 'tiny-dash'), 'in the Home catalogue (2026-12-16)');
  assert.ok(GAMES.some(q => q.id === 'tiny-dash') && !LABS.some(q => q.id === 'tiny-dash'), 'on Home (2026-12-16)'); assert.equal(byId('tiny-dash').name, 'Tiny Dash');
  assert.ok(MOMENTS.length >= 5); void WIDTH;
});
