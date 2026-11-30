/* Tiny Dash, the lane-clear rule: runners never run through things.
   1. No static floor prop (the giant dropped things at the edges) stands in any runner lane, for 1, 2, 3 and 4 players (lanesFor(n)): the whole LAYOUT is walked.
   2. The obstacles (orange, spilled cereal, milk) are deliberate: each is in a lane that a move handles. Walking every approach step, every runner whose lane it covers
      clears it (a jump high enough over its whole length, or a step far enough to the side), and the step does not land on a neighbour.
   3. The cart is the only thing that crosses lanes, and it is drawn over the runners (not a floor prop: nothing to check but that no prop is in a gap). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { AISLE, LAYOUT, PROPS, OBSTACLE_ZONE, THEME_NAMES, lanesFor, laneSpan, propFootprints, obstaclesFor, jumpAir, stepOff } from '../src/games/tiny-dash-art.js';

const overlap = (a, b) => a[0] < b[1] && b[0] < a[1];

test('every kind of prop stands outside the outermost lane of 4 runners, with a margin, and inside the aisle', () => {
  const outer = Math.max(...laneSpan(Math.max(...lanesFor(4))).map(Math.abs));            /* 2.45 */
  for (const [k, f] of Object.entries(PROPS)){
    assert.ok(f.in >= AISLE.SIDE, `${k}: inner edge ${f.in} is nearer the middle than SIDE ${AISLE.SIDE}`);
    assert.ok(f.in >= outer + 0.5, `${k}: less than a 0.5 RH margin from the outer lane (${outer})`);
    assert.ok(f.out <= AISLE.WALL, `${k}: out through the shelf`);
    assert.ok(f.in < f.out && f.len > 0, `${k}: has no size`);
  }
});

test('walking the whole LAYOUT: no static prop intersects any lane, for 1, 2, 3 and 4 players', () => {
  const fp = propFootprints(LAYOUT);
  assert.ok(fp.length >= 20, 'the layout has props');
  for (let n = 1; n <= 4; n++) for (const [i, lane] of lanesFor(n).entries()){
    const span = laneSpan(lane);
    for (const p of fp) assert.ok(!overlap(span, [p.x0, p.x1]), `${n} players, runner ${i}: a ${p.k} (run ${p.run}, ${p.z0}..${p.z1}) covers x ${p.x0}..${p.x1}, the lane ${span}`);
  }
});

test('every prop of a run is a real kind and lies inside its run (not in a cross-aisle gap)', () => {
  for (const g of LAYOUT.segs){
    if (g.kind === 'gap'){ assert.equal(g.props, undefined, 'a gap has no floor props'); continue; }
    for (const p of g.props){ const f = PROPS[p.k]; assert.ok(f, `unknown prop ${p.k}`); assert.ok(p.at >= 0 && p.at + f.len <= g.len, `${p.k} at ${p.at} sticks out of its run`); assert.ok(p.side === -1 || p.side === 1); }
  }
});

test('the five themes are all in the layout, one aisle each, each a different look', () => {
  const runs = LAYOUT.segs.filter(g => g.kind === 'run').map(g => g.theme);
  assert.deepEqual(runs, ['cereal', 'fruit', 'frozen', 'toys', 'bakery']);
  assert.deepEqual([...THEME_NAMES].sort(), [...runs].sort());
  /* a theme changes only across a gap, and every run is a whole number of floor tiles (a theme change falls on a tile joint) */
  LAYOUT.segs.forEach((g, i) => { assert.ok(Math.abs(g.len / AISLE.TILE - Math.round(g.len / AISLE.TILE)) < 1e-9, 'whole tiles'); if (g.kind === 'run') assert.equal(LAYOUT.segs[(i + 1) % LAYOUT.segs.length].kind, 'gap'); });
});

test('obstacles: every runner in their lane clears them (a jump high enough, a step wide enough), for 1 to 4 players', () => {
  let seen = { orange: 0, cereal: 0, milk: 0 };
  for (let n = 1; n <= 4; n++){
    const lanes = lanesFor(n);
    for (const ob of obstaclesFor(n)){
      if (ob.handle === 'reach') continue;
      seen[ob.kind]++;
      assert.ok(ob.hits.length >= 1, `${ob.kind} (${n}): hits nobody`);
      assert.ok(ob.hits.includes(ob.who), `${ob.kind} (${n}): not in its runner's lane`);
      const zone = OBSTACLE_ZONE[ob.kind], oSpan = [ob.x - ob.width / 2, ob.x + ob.width / 2];
      for (let rel = zone.lo; rel <= zone.hi + 1e-9; rel += 0.05){
        if (ob.handle === 'jump') for (const who of ob.hits) assert.ok(jumpAir(rel) >= zone.h, `${ob.kind} (${n} players): runner ${who} is only ${jumpAir(rel).toFixed(2)} up at rel ${rel.toFixed(2)}, the thing is ${zone.h}`);
        if (ob.handle === 'step'){
          assert.equal(ob.hits.length, 1, `the milk (${n} players) must be one runner's lane: they step aside, no one else can`);
          const span = laneSpan(lanes[ob.who], ob.dir * stepOff(rel));
          assert.ok(!overlap(span, oSpan), `the milk (${n} players): the runner is still in it at rel ${rel.toFixed(2)}`);
          for (const [j, l] of lanes.entries()) if (j !== ob.who) assert.ok(!overlap(span, laneSpan(l)), `the step lands on runner ${j} (${n} players)`);
          assert.ok(Math.max(Math.abs(span[0]), Math.abs(span[1])) <= AISLE.SIDE + 1e-9, `the step (${n} players) goes beyond SIDE, where the props start`);
          for (const p of propFootprints(LAYOUT)) assert.ok(!overlap(span, [p.x0, p.x1]), `the step (${n} players) lands in a ${p.k}`);
        }
      }
    }
  }
  assert.ok(seen.orange && seen.cereal && seen.milk, 'the layout has an orange, spilled cereal and milk');
});

test('obstacles stay inside the lane band (never beyond SIDE), so a prop and an obstacle can never meet', () => {
  for (let n = 1; n <= 4; n++) for (const ob of obstaclesFor(n)){
    assert.ok(ob.x - ob.width / 2 >= -AISLE.SIDE && ob.x + ob.width / 2 <= AISLE.SIDE, `${ob.kind} (${n} players) reaches x ${ob.x - ob.width / 2}..${ob.x + ob.width / 2}`);
    for (const p of propFootprints(LAYOUT)) assert.ok(!overlap([ob.x - ob.width / 2, ob.x + ob.width / 2], [p.x0, p.x1]), `${ob.kind} (${n}) meets a ${p.k}`);
  }
});
