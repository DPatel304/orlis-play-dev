/* Tiny Dash, the 2-minute round: the route (tiny-dash-route.js) and the game that walks it (tiny-dash.js).
   1. The zones: in the fixed order, each starting on its second, the round always 2:00.
   2. The lane-clear rule in EVERY zone, 1 to 4 players: nobody runs through anything. The aisle's props (the existing test/tiny-dash-lanes.test.mjs does the five-aisle look lap); this one walks
      the game's own layouts and every moment of every zone: the jumps are cleared by the hop the game times, the milk by the step, the ice by the lean (and only the right way), the cars never
      meet, the shelf-top, belt and doors are wide enough.
   3. No-fail: a player who does nothing (or nobody) finishes the full round; a miss is a bump, never out.
   4. Perfect play clears everything; the world is continuous across zone changes; the lag is bounded and gone at each zone's end. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { AISLE, lanesFor, laneSpan, propFootprints, PROPS } from '../src/games/tiny-dash-art.js';
import { ROUND, ZONES, zoneAt, zoneIndexAt, speedOf, zoneDist, routeZ, ROUTE_AISLE, ROUTE_TOY, momentsFor, MOMENTS, HANDLE, ZONE, HOP, hopAir, STEP, ICE_OFF, steerRange, CAR_W, LANE, TOP_GAPS, LAG_MAX, isMoment, JUMP_WINDOW, CUE } from '../src/games/tiny-dash-route.js';
import { TOP as TOPART, BELT } from '../src/games/tiny-dash-zones-art.js';
import tinyDash from '../src/games/tiny-dash.js';
import { pose } from '../src/tracking/pose.js';

const overlap = (a, b) => a[0] < b[1] && b[0] < a[1];
const FRAME = 1 / 30;

/* ---------- 1. the zones ---------- */
test('the zones come in the fixed order, each starting on its second, covering exactly 2:00', () => {
  assert.equal(ROUND, 120);
  assert.deepEqual(ZONES.map(z => z.id), ['start', 'aisle', 'cart', 'freezer', 'ramp', 'shelf', 'drop', 'ride', 'belt', 'doors']);
  assert.deepEqual(ZONES.map(z => z.t0), [0, 6, 24, 28, 44, 49, 67, 71, 89, 107]);
  ZONES.forEach((z, i) => { assert.equal(z.t1, i + 1 < ZONES.length ? ZONES[i + 1].t0 : ROUND, z.id + ' ends where the next begins'); assert.ok(z.t1 > z.t0); });
  assert.equal(ZONES[0].t0, 0); assert.equal(ZONES[ZONES.length - 1].t1, ROUND);
  /* and zoneAt agrees on every boundary, to the frame */
  for (const z of ZONES){ assert.equal(zoneAt(z.t0).id, z.id); assert.equal(zoneAt(z.t0 + 1e-6).id, z.id); if (z.t0 > 0) assert.equal(zoneAt(z.t0 - 1e-6).id, ZONES[ZONES.indexOf(z) - 1].id); }
  assert.equal(tinyDash.secs, 120);
});

test('the game enters each zone on its second (to the frame), however the team runs; the round ends at 2:00 and not before', () => {
  for (const mode of [true, 'idle']) for (const n of [1, 2, 4]){
    const g = tinyDash.create(n); g.auto = mode;
    let t = 0;
    while (!g.over){ g.step(FRAME, 1920, 1080); t += FRAME; assert.ok(t < 121, 'it never ends'); }
    assert.ok(Math.abs(g.t - ROUND) < FRAME + 1e-9, 'the round lasts the full 2:00, got ' + g.t);
    assert.deepEqual(g.entered.map(e => e[0]), ZONES.map(z => z.id));
    g.entered.forEach(([id, at], i) => assert.ok(Math.abs(at - ZONES[i].t0) <= FRAME + 1e-9, `${mode} ${n}p: ${id} began at ${at}, due ${ZONES[i].t0}`));
  }
});

test('the route\'s distances: the world is at its zone base at each zone\'s start and covers exactly `dist` by its end (the start sits still, then speeds up)', () => {
  for (const z of ZONES){
    if (z.world === 'aisle'){ assert.ok(Math.abs(routeZ(z.t0) - z.base) < 1e-9, z.id + ' starts at its base'); assert.ok(Math.abs(zoneDist(z, z.t1 - z.t0) - z.dist) < 1e-6, z.id + ' covers its distance'); }
  }
  /* the aisle world is one continuous run through the store: each zone's base is the one before's end */
  const aisle = ZONES.filter(z => z.world === 'aisle');
  aisle.slice(1).forEach((z, i) => assert.ok(Math.abs(aisle[i].base + aisle[i].dist - z.base) < 1e-6, `${z.id} base continues ${aisle[i].id}`));
  const st = ZONES[0];
  assert.equal(zoneDist(st, st.go - 0.01), 0, 'nothing moves before the dash starts');
  let prev = 0; for (let u = 0; u <= st.t1; u += 0.05){ const d = zoneDist(st, u); assert.ok(d >= prev - 1e-12, 'never goes back'); prev = d; }
  const toy = ZONES.filter(z => z.world === 'toy'); assert.ok(Math.abs(toy[0].base + toy[0].dist - toy[1].base) < 1e-6);
  assert.ok(speedOf(ZONES[1]) > 8 && speedOf(ZONES[1]) < 10, 'a good run is about 9 RH a second');
});

test('the layouts carry the route: the cart\'s cross-aisle is where the cart zone is, the layouts are whole floor tiles and long enough', () => {
  for (const lay of [ROUTE_AISLE, ROUTE_TOY]) lay.segs.forEach(g => assert.ok(Math.abs(g.len / AISLE.TILE - Math.round(g.len / AISLE.TILE)) < 1e-9, 'whole tiles'));
  const cart = ZONES.find(z => z.id === 'cart'), gap = ROUTE_AISLE.segs.find(g => g.moment === 'cart');
  assert.ok(Math.abs(gap.s0 - cart.base) < 1e-9 && Math.abs(gap.len - cart.dist) < 1e-9, 'the cart zone is the cart gap');
  const last = ZONES.filter(z => z.world === 'aisle').at(-1); assert.ok(last.base + last.dist + 40 <= ROUTE_AISLE.total, 'the aisle world is long enough');
  const rideEnd = ZONES.find(z => z.id === 'ride'); assert.ok(rideEnd.base + rideEnd.dist + 40 <= ROUTE_TOY.segs[0].len, 'the toy aisle is long enough for the ride and what is in view beyond');
  /* a themed run's props are in their run and of a known kind */
  for (const lay of [ROUTE_AISLE, ROUTE_TOY]) for (const g of lay.segs){ if (g.kind !== 'run') continue; for (const p of g.props){ const f = PROPS[p.k]; assert.ok(f, 'unknown prop ' + p.k); assert.ok(p.at >= 0 && p.at + f.len <= g.len, p.k + ' sticks out of its run'); } }
});

/* ---------- 2. the lane-clear rule, in every zone ---------- */
test('no floor prop in the route\'s aisle or toy aisle stands in any runner lane (1 to 4 players), nor in the strip a step or a lean uses', () => {
  for (const lay of [ROUTE_AISLE, ROUTE_TOY]){
    const fp = propFootprints(lay); assert.ok(fp.length >= 10);
    for (let n = 1; n <= 4; n++) for (const [i, lane] of lanesFor(n).entries()){
      const span = laneSpan(lane);
      for (const p of fp){ assert.ok(!overlap(span, [p.x0, p.x1]), `${n} players, runner ${i}: a ${p.k} covers x ${p.x0}..${p.x1}`);
        /* a runner who steps or leans the whole way (STEP) is still clear of it */
        for (const sd of [-1, 1]) assert.ok(!overlap(laneSpan(lane, sd * STEP), [p.x0, p.x1]), `${n} players, runner ${i}: stepping ${sd} meets a ${p.k}`); }
    }
  }
});

test('every moment: a real kind, a handle, in its zone, in order, and inside the aisle for 1 to 4 players', () => {
  for (const n of [1, 2, 3, 4]){
    const obs = momentsFor(n); assert.ok(obs.length >= 20 * n / 2);
    for (const o of obs){
      const z = ZONES.find(q => q.id === o.zone); assert.ok(z, 'zone ' + o.zone);
      assert.equal(o.handle, HANDLE[o.k]); assert.ok(o.handle);
      assert.ok(o.at > z.t0 + 0.8 && o.at < z.t1 - 0.3, `${o.id} at ${o.at} is not inside ${o.zone} (${z.t0}..${z.t1}) with room to cue it`);
      assert.ok(o.who.length >= 1 && o.who.every(i => i >= 0 && i < n));
      assert.ok(o.x - o.width / 2 >= -AISLE.SIDE - 1e-9 && o.x + o.width / 2 <= AISLE.SIDE + 1e-9 || o.k === 'turbo' || o.handle === 'duck' || o.k === 'gap', `${o.id} reaches ${o.x - o.width / 2}..${o.x + o.width / 2}`);
    }
    /* every runner has things to do in every playing zone (so no one stands about for a whole zone) */
    for (const id of ['aisle', 'cart', 'freezer', 'shelf', 'ride', 'belt']) for (let i = 0; i < n; i++) assert.ok(obs.some(o => o.zone === id && o.who.includes(i)), `runner ${i} of ${n} has nothing in ${id}`);
  }
});

test('jumps: the hop the game times (apex when the thing arrives) is high enough over the whole of every orange, cereal, pea, gap and grocery, for 1 to 4 players; a late jump is refused', () => {
  const kinds = new Set();
  for (let n = 1; n <= 4; n++) for (const o of momentsFor(n)){
    if (o.handle !== 'jump') continue; kinds.add(o.k);
    const zn = ZONES.find(q => q.id === o.zone), v = o.zone === 'shelf' ? 9 : o.zone === 'belt' ? 9 : speedOf(zn), zone = ZONE[o.k]; assert.ok(zone, o.k);
    /* the hop starts HOP.lead before arrival (a full hop) and its apex is at arrival */
    for (let rel = zone.lo; rel <= zone.hi + 1e-9; rel += 0.05){
      const t = -rel / v + HOP.lead;                     /* seconds into the hop when the thing is rel ahead (rel > 0: before arrival) */
      const u = (HOP.lead - rel / v) / HOP.dur;
      assert.ok(hopAir(u) >= zone.h - 1e-9, `${o.k} (${n} players): the hop is only ${hopAir(u).toFixed(2)} up at rel ${rel.toFixed(2)} (needs ${zone.h})`);
      void t;
    }
    /* a short hop (a late jump, started JUMP_WINDOW[1] before arrival: duration twice that, apex at arrival) is also enough */
    const d = Math.max(0.34, 2 * JUMP_WINDOW[1]);
    for (let rel = zone.lo; rel <= zone.hi + 1e-9; rel += 0.05){ const u = (d / 2 - rel / v) / d; assert.ok(hopAir(u) >= zone.h - 1e-9, `${o.k}: the late hop is only ${hopAir(u).toFixed(2)} up at rel ${rel.toFixed(2)}`); }
    /* and a jump that came after the window is not enough: a hop that starts at the arrival cannot clear it */
    const late = hopAir((0 - (zone.lo / v)) / HOP.dur); assert.ok(late < zone.h || zone.h < 0.5, o.k + ': starting at arrival should not clear it');
  }
  for (const k of ['orange', 'cereal', 'peas', 'gap', 'belt']) assert.ok(kinds.has(k), 'the route has a ' + k);
});

test('the milk: every runner steps toward their nearer wall at once (STEP, scripted), clearing their puddle, landing on no neighbour, in no prop, inside SIDE', () => {
  for (let n = 1; n <= 4; n++){
    const lanes = lanesFor(n), milk = momentsFor(n).filter(o => o.k === 'milk');
    assert.ok(milk.length >= 2);
    for (const at of [...new Set(milk.map(o => o.at - 0))]){ void at; }
    const byTime = new Map(); for (const o of milk){ const k = Math.round(o.at - o.who[0] * 0); (byTime.get(Math.floor(o.at)) || byTime.set(Math.floor(o.at), []).get(Math.floor(o.at))).push(o); }
    for (const group of byTime.values()){
      assert.equal(group.length, n, 'one puddle for every runner');
      const spans = [];
      for (const o of group){
        assert.equal(o.who.length, 1); assert.equal(o.width, 1.1, 'one runner\'s lane');
        const i = o.who[0], span = laneSpan(lanes[i], o.dir * STEP), puddle = [o.x - o.width / 2, o.x + o.width / 2];
        assert.ok(!overlap(span, puddle), `the step still stands in the milk (${n} players, runner ${i})`);
        assert.ok(Math.max(...span.map(Math.abs)) <= AISLE.SIDE + 1e-9, 'the step goes beyond SIDE');
        for (const p of propFootprints(ROUTE_AISLE)) assert.ok(!overlap(span, [p.x0, p.x1]), 'the step lands in a ' + p.k);
        spans.push(span);
      }
      spans.sort((a, b) => a[0] - b[0]); for (let k = 1; k < spans.length; k++) assert.ok(spans[k][0] >= spans[k - 1][1] - 1e-9, `two runners overlap after the step (${n} players)`);
    }
  }
});

test('the ice: all lean the same way at once; the cube sits off its lane so a lean of the right way clears it (and not the wrong way), neighbours stay apart, nothing leaves SIDE', () => {
  for (let n = 1; n <= 4; n++){
    const lanes = lanesFor(n).map(l => l * LANE), ice = momentsFor(n).filter(o => o.k === 'ice');
    assert.ok(ice.length >= 3 * n, 'the freezer has ice for everyone');
    const byAt = new Map(); for (const o of ice){ const k = o.id.split('#')[0]; (byAt.get(k) || byAt.set(k, []).get(k)).push(o); }
    for (const group of byAt.values()){
      const dir = group[0].dir; assert.ok(group.every(o => o.dir === dir), 'a wave goes one way'); assert.equal(group.length, n);
      for (const o of group){
        const i = o.who[0], cube = [o.x - 0.55, o.x + 0.55];
        assert.equal(o.x, lanes[i] - dir * ICE_OFF);
        const right = laneSpan(lanes[i] / LANE, dir * STEP), wrong = laneSpan(lanes[i] / LANE, -dir * STEP), none = laneSpan(lanes[i] / LANE, 0);
        assert.ok(!overlap(right, cube), `leaning the right way does not clear the ice (${n} players)`);
        assert.ok(overlap(none, cube), 'standing still must meet the ice');
        assert.ok(overlap(wrong, cube), 'leaning the wrong way must meet the ice too: the direction matters');
        /* a modest lean is enough: LEAN_GAIN 1.4 times a lean of 0.5 reaches 0.7 of STEP */
        assert.ok(!overlap(laneSpan(lanes[i] / LANE, dir * STEP * 0.7), cube), 'a half lean should clear it');
        assert.ok(Math.max(...right.map(Math.abs)) <= AISLE.SIDE + 1e-9, 'beyond SIDE');
        for (const p of propFootprints(ROUTE_AISLE)) assert.ok(!overlap(right, [p.x0, p.x1]), 'leaning meets a ' + p.k);
      }
      /* all shifted the same way: the spacing is kept */
      const spans = group.map(o => laneSpan(lanes[o.who[0]] / LANE, dir * STEP)).sort((a, b) => a[0] - b[0]);
      for (let k = 1; k < spans.length; k++) assert.ok(spans[k][0] >= spans[k - 1][1] - 1e-9, 'runners overlap leaning together');
    }
    /* and everyone steering freely on the ice (up to STEP either way) never reaches a prop */
    for (const [i, l] of lanes.entries()) for (const sd of [-1, 1]) for (const p of propFootprints(ROUTE_AISLE)) assert.ok(!overlap(laneSpan(l / LANE, sd * STEP), [p.x0, p.x1]), `runner ${i} sliding meets a ${p.k}`);
  }
});

test('the toy cars: each steers within its own part of the lane and never meets a neighbour; the stars lie within that range; the cars are inside the toy aisle\'s lane band', () => {
  for (let n = 1; n <= 4; n++){
    const lanes = lanesFor(n).map(l => l * LANE), r = steerRange(n);
    assert.ok(r >= 0.25, 'a car can steer at least 0.25 RH (' + n + ' players): ' + r);
    for (let i = 1; i < n; i++) assert.ok(lanes[i] - r - (lanes[i - 1] + r) >= CAR_W - 1e-9, `cars ${i - 1} and ${i} would touch at full steer (${n} players)`);
    for (const l of lanes){ assert.ok(Math.abs(l) + r + CAR_W / 2 <= AISLE.SIDE + 1e-9, 'a car leaves the lane band'); for (const p of propFootprints(ROUTE_TOY)) assert.ok(!overlap([l - r - CAR_W / 2, l + r + CAR_W / 2], [p.x0, p.x1]), 'a car meets a ' + p.k); }
    for (const o of momentsFor(n).filter(q => q.k === 'star')){ assert.ok(Math.abs(o.off) === 1 && o.n >= 3); }
  }
});

test('the shelf-top, the belt and the doors are wide enough for four runners (and a lean or step), and the gaps and signs cross every lane', () => {
  const outer = Math.max(...laneSpan(Math.max(...lanesFor(4))).map(Math.abs));
  assert.ok(TOPART.hw - 0.5 >= outer + 0.8, 'the shelf-top path has room beyond the outer lane: ' + TOPART.hw);
  assert.ok(BELT.hw >= outer + 1.2, 'the belt is wider than four lanes and a step');
  const gaps = TOP_GAPS.map(g => g.z); assert.equal(gaps.length, 4);
  gaps.forEach((z, i) => { assert.ok(z > 8 && z < 162 - 5, 'a gap is inside the path'); if (i) assert.ok(z - gaps[i - 1] >= 30, 'gaps are spaced for the next cue'); });
  for (let n = 1; n <= 4; n++) for (const o of momentsFor(n).filter(q => q.k === 'gap' || q.k === 'sign' || q.k === 'cart')) assert.equal(o.who.length, n, o.k + ' crosses the whole row');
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
    assert.deepEqual(g.entered.map(e => e[0]), ZONES.map(z => z.id));
    assert.ok(g.bumps.slice(0, n).every(b => b > 5), 'they bumped into things (a bump is all a miss is)');
    assert.equal(g.cleared.slice(0, n).reduce((a, b) => a + b, 0), 0, 'doing nothing clears nothing');
    /* the zone bonus alone: 5 for each of the 9 zone changes after the start */
    for (let i = 0; i < n; i++) assert.ok(g.score[i] >= 9 * 5, 'at least the zone bonuses: ' + g.score[i]);
    assert.equal(g.failed, undefined); assert.equal(g.winner(), null);
  }
});

test('no-fail: with nobody there the round still runs its 2:00, nothing is scored, nothing throws; and a player who comes in half way plays on from there', () => {
  const g = tinyDash.create(2);
  pose.players.forEach(p => { p.present = false; });
  while (!g.over){ g.step(FRAME, 1920, 1080); }
  assert.ok(g.t >= ROUND - FRAME); assert.equal(g.score.reduce((a, b) => a + b, 0), 0);
  assert.equal(g.offered.reduce((a, b) => a + b, 0), 0, 'nothing is offered to a player who is not there');
  /* the shell's questions on an empty round */
  assert.deepEqual(g.tally(), []); assert.equal(g.value(), 0); assert.equal(g.summary(2), null);
});

test('an absent player\'s things wait: nothing is bumped, cleared or scored for them while the camera has lost them, and it picks up where it was', () => {
  const g = tinyDash.create(2); g.auto = true;
  g.warp(9.0);
  const before = g.obs.filter(o => o.zone === 'aisle' && o.who.includes(1)).map(o => o.at);
  /* lose player 1 for 3 s: their lane's things hold still (the wait grows by the 3 s) */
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
      assert.ok(offered[i] >= 25, `runner ${i}: only ${offered[i]} moments offered`);
      assert.equal(bumps[i], 0, `runner ${i} bumped ${bumps[i]} times with perfect play (${n} players): ` + JSON.stringify(g.mile.filter(m => m.i === i && !m.ok).slice(0, 4)));
      assert.equal(cleared[i], offered[i], `runner ${i} cleared ${cleared[i]} of ${offered[i]}`);
    }
    assert.ok(g.momentsShare() === 1);
    const o = momentsFor(n);
    for (let i = 0; i < n; i++){ const mine = o.filter(q => q.who.includes(i)); assert.equal(offered[i], mine.filter(isMoment).length, 'offered = the route\'s moments for runner ' + i); }
  }
});

test('the world is continuous across the zone changes: how far it has gone never jumps by more than half a runner at a boundary, whether the team runs or stands', () => {
  for (const mode of [true, 'idle']){
    const g = tinyDash.create(2); g.auto = mode;
    let prevZ = g.z, prevZone = g.zone.id;
    while (!g.over){
      g.step(FRAME, 1920, 1080);
      if (g.zone.id === prevZone && ['start', 'aisle', 'cart', 'freezer', 'ramp'].includes(g.zone.id)) assert.ok(Math.abs(g.z - prevZ) < 0.7, `${mode}: the world jumped ${g.z - prevZ} inside ${g.zone.id} at ${g.t}`);
      if (g.zone.id !== prevZone){
        /* at the change the aisle world continues exactly: the zones are laid end to end */
        const a = ZONES.find(z => z.id === prevZone), b = g.zone;
        if (a.world === 'aisle' && b.world === 'aisle') assert.ok(Math.abs(g.z - prevZ) < 0.7, `${mode}: ${prevZone} -> ${b.id} jumped ${g.z - prevZ}`);
      }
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

test('cues: Cubo calls each move before it arrives (about 1.5 s ahead) with the move card for it', () => {
  const g = tinyDash.create(2); g.auto = 'idle';
  const seen = new Map(); let checked = 0;
  while (!g.over){
    g.step(FRAME, 1920, 1080);
    const card = g.card(); if (card) seen.set(card, (seen.get(card) || 0) + 1);
    /* whenever something is between 0.4 and 1.2 s from arriving (and nothing nearer is waiting), the card is the move for it */
    const a = [...g._ahead(0), ...g._ahead(1)].filter(q => q.state === 0 && q.dtA > -0.4).sort((x, y) => x.dtA - y.dtA)[0];
    if (a && a.dtA > 0.4 && a.dtA < 1.2){ assert.equal(card, CUE[a.handle][0], `${a.k} is ${a.dtA.toFixed(2)} s away at ${g.t.toFixed(2)}: the card says ${card}`); checked++; }
  }
  assert.ok(checked > 200, 'many frames checked: ' + checked);
  for (const c of ['stomp', 'jump', 'duck', 'lean', 'reach', 'side']) assert.ok(seen.has(c), 'the card ' + c + ' is shown at some time');
  /* in the hint words: the same moment, at most four words */
  const h = tinyDash.create(1); h.auto = 'idle'; h.warp(9.2);
  const w = h.hud().words; assert.ok(w && w.text && w.text.split(' ').length <= 4, 'the words are at most four: ' + JSON.stringify(w));
});

test('the game\'s sizes: HUD asks for the team goal and the words only; the cover tile is a LAB, not on Home (a test game)', async () => {
  const g = tinyDash.create(2), spec = g.hud();
  assert.ok(spec.goal >= 0 && spec.goal <= 1); assert.ok(Array.isArray(spec.score));
  const { GAMES, LABS, byId } = await import('../src/games/index.js');
  assert.ok(!GAMES.some(q => q.id === 'tiny-dash'), 'not in the Home catalogue yet');
  assert.ok(LABS.some(q => q.id === 'tiny-dash'), 'in the owner\'s test games'); assert.equal(byId('tiny-dash').name, 'Tiny Dash');
});
