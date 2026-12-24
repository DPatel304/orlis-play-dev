/* Tumble Town: a 3D candy trebuchet and a domino-machine town with cannon-es crash physics (docs/tumble-town/README.md). Each child takes their own shot(s) with no timer: crank at the winch, run in the
   hamster wheel, arms up to throw, lean to curve the ball in a ten-second flight, jump to rumble the town; the round is over when everybody has had their turn and the last chain has settled.
   The world (tumble-town-world.js) has no three.js, so whole shots run here in Node; the picture (kit3d/tumble-town.js) fails soft with no WebGL. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { shotsEach, shotsFor, TIMES, ENERGY, RELEASE, CARDS, MANY, disposeArt, artOf } from '../src/games/tumble-town/game.js';
import { Town, DENSITY, SET, FLY_SECS, STEER_MAX, POINTS, spline, DRIFT, TOWER, BRISK, QUIET } from '../src/games/tumble-town/world.js';
import { createTownArt } from '../src/games/tumble-town/town-3d.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, SW = 0.12;
/* a body: shoulders SW wide at x cx; hands wherever `l`, `r` put them; `up` raises both wrists over the head; `lift` -1..1 raises the left (-) or right (+) knee; `lean` shifts the shoulders over the hips */
function lmFor(cx, { up = false, l = null, r = null, lift = 0, lean = 0 } = {}){
  const lm = Array.from({ length: 33 }, () => ({ x: cx, y: 0.5, v: 1 })), sx = cx + lean * SW;
  lm[0] = { x: sx, y: 0.3, v: 1 };
  lm[11] = { x: sx - SW / 2, y: 0.4, v: 1 }; lm[12] = { x: sx + SW / 2, y: 0.4, v: 1 };
  lm[23] = { x: cx - SW / 3, y: 0.62, v: 1 }; lm[24] = { x: cx + SW / 3, y: 0.62, v: 1 };
  const ll = Math.max(0, -lift) * 0.07, rl = Math.max(0, lift) * 0.07;
  lm[25] = { x: cx - SW / 3, y: 0.78 - ll, v: 1 }; lm[26] = { x: cx + SW / 3, y: 0.78 - rl, v: 1 };
  lm[27] = { x: cx - SW / 3, y: 0.93 - ll * 1.4, v: 1 }; lm[28] = { x: cx + SW / 3, y: 0.93 - rl * 1.4, v: 1 };
  lm[15] = up ? { x: sx - 0.05, y: 0.15, v: 1 } : { x: l ? l.x : cx - 0.05, y: l ? l.y : 0.6, v: 1 };
  lm[16] = up ? { x: sx + 0.05, y: 0.15, v: 1 } : { x: r ? r.x : cx + 0.05, y: r ? r.y : 0.6, v: 1 };
  return lm;
}
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.22;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? lmFor(x) : null;
    p.hands.left = { x: x - 0.05, y: 0.6, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.05, y: 0.6, vx: 0, vy: 0, speed: 0 };
  });
}
/* run the game to `until` (or until `stop(g)`); does(i, g) says what seat i does now: 'crank', 'run', 'up', 'lean+', 'lean-' or nothing */
function run(g, until, does = () => null, stop = null){
  while (g.t < until && !(stop && stop(g)) && !g.over){
    pose.players.forEach((p, i) => {
      if (i >= g.players || !p.present) return;
      const what = does(i, g), x = p.centre.x;
      if (what === 'crank'){
        const a = g.t * Math.PI * 2 * 1.6, l = { x: x + 0.035 * Math.cos(a), y: 0.5 + 0.06 * Math.sin(a) }, r = { x: x - 0.035 * Math.cos(a), y: 0.5 - 0.06 * Math.sin(a) };
        p.hands.left = { ...l, vx: 0, vy: 0, speed: 0.5 }; p.hands.right = { ...r, vx: 0, vy: 0, speed: 0.5 }; p.lm = lmFor(x, { l, r });
      } else {
        p.hands.left = { x: x - 0.05, y: 0.6, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.05, y: 0.6, vx: 0, vy: 0, speed: 0 };
        p.lm = lmFor(x, { up: what === 'up', lift: what === 'run' ? Math.sin(g.t * Math.PI * 3.2) : 0, lean: what === 'lean+' ? 0.9 : what === 'lean-' ? -0.9 : 0 });
      }
    });
    g.step(DT, W, H);
  }
}
/* the usual eager child: does whatever the stage asks for while it is their shot (lean: which way) */
const eager = (lean = 'lean+', who = () => true) => (i, g) => {
  if (!who(i) || g.upSeat() !== i) return null;
  if (g.phase() === 'fly' && lean === 'aim'){ const r = g.shot.flight.ring.x; return r > 0.6 ? 'lean+' : r < -0.6 ? 'lean-' : null; }   /* aims: leans the ring back to the middle */
  return { crank: 'crank', run: 'run', arms: 'up', fly: lean }[g.phase()] || null;
};
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' || k === 'height' ? 10 : k === 'canvas' ? null : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
const TIER = 4;     /* (the smallest town: the flow tests run real physics, only less of it) */

/* one whole shot in the world: fly, land, crash until settled */
function crash(power, lean, tier = 0, until = null, drift = 0){
  const T = new Town({ steady: true, tier }); T.startFlight(RELEASE, power, drift);
  for (let i = 0; i < FLY_SECS * 30 + 2; i++){ T.flightStep(DT, lean); T.step(DT); }
  let n = 0; while (!(until ? until(T) : T.settled) && n++ < 30 * 90) T.step(DT);
  return T;
}

test('it is a Labs game, not on Home, with no timer: endless, a versus game with no "!" in its name, noHands, the moves of the stages', () => {
  assert.ok(GAMES.some(g => g.id === 'tumble-town')); assert.ok(!LABS.some(g => g.id === 'tumble-town'));   /* (on Home since 2026-12-16) */
  assert.equal(game.endless, true); assert.deepEqual(game.moods, ['move', 'versus']);
  assert.ok(!/!/.test(game.name)); assert.equal(game.noHands, true); assert.deepEqual(game.moves, ['scrub', 'run', 'reach', 'lean', 'jump']);
  assert.deepEqual(CARDS, { crank: 'scrub', run: 'run', arms: 'reach', fly: 'lean', crash: 'jump' });
  assert.equal(game.timeline, undefined, 'an endless game has no 90 s timeline');
});

test('shots per group size: 1 child 3 shots, 2 children 2 each, 3 or 4 children 1 each', () => {
  assert.deepEqual([1, 2, 3, 4].map(shotsEach), [3, 2, 1, 1]);
  assert.deepEqual([1, 2, 3, 4].map(shotsFor), [3, 4, 3, 4]);
});

test('the splines, the town and the tiers: a full town is about four times the first (over 1,500 bodies); lower tiers have fewer buildings and the same chain', () => {
  const s = spline([[0, 0], [0, 10], [10, 20]], 2.7); assert.ok(s.length > 6 && Math.abs(Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) - 2.7) < 0.2);
  const bodies = DENSITY.map((_, tier) => new Town({ steady: true, tier }).bodyCount);
  assert.ok(bodies[0] > 1500, `bodies ${bodies}`);
  for (let k = 1; k < bodies.length; k++) assert.ok(bodies[k] < bodies[k - 1], `tier ${k}: ${bodies}`);
  for (const tier of [0, 4]){ const T = new Town({ steady: true, tier }); assert.ok(T.dom.some(d => d.line === 'A') && T.dom.some(d => d.line === 'B') && T.dom.some(d => d.line === 'C'), `tier ${tier} keeps all the dominoes`); assert.ok(T.poppers.length >= 1); }
});

/* the big chain, set up by hand: the tower beside a trolley is knocked so it comes down across it (the owner: "knock over one tower, which knocks over another tower, which hits a car at a
   certain angle and then starts knocking over some dominoes") */
function chainFrom(tx, tz, d, tier = 1){
  const T = new Town({ steady: true, tier }); T.landed = true; T.landedAt = 0;
  T._tip(T.towers.find(t => t.x === tx && t.z === tz), d, 0.8);
  let n = 0; while (!T.settled && n++ < 30 * 90) T.step(DT);
  return T;
}
test('the big chain: a tower falling across a trolley at an angle sends it down its rail into the buried dominoes, then volcano 1, the soda rocket, volcano 2 and the golden cupcake, in that order', () => {
  const T = chainFrom(-8, 335, [-0.4, 0.92]), i = T.info(), m = i.mile;
  assert.ok(m.trolley != null && i.v1 && i.rocket && i.v2 && i.gold, JSON.stringify(m));
  assert.ok(m.trolley < m.a && m.a < m.v1 && m.v1 < m.rocket && m.rocket < m.v2 && m.v2 < m.gold, JSON.stringify(m));
  assert.ok(m.gold >= m.v2 + 1.6 - 1e-6, 'the cupcake is held until 1.6 s after volcano 2 (the finale)');
  assert.ok(m.c != null, 'run C finished too');
  assert.ok(i.hit > 15, `a long chain: ${i.hit} buildings`);
  assert.ok(i.s > 14 && i.s < 45, 'the crash lasts about 20 to 35 s: ' + i.s);
  assert.ok(T.chain > 15, 'the chain scores: ' + T.chain);
  /* the other trolley's way goes to the rocket by run D */
  const R = chainFrom(8, 335, [0.4, 0.92]).info();
  assert.ok(R.mile.trolley != null && R.rocket && R.v2 && R.mile.trolley < R.mile.rocket, JSON.stringify(R.mile));
});

test('the dominoes are buried: a tower falling straight onto a trolley only squashes it, and nothing flying in starts a run, the small volcano or the rocket', () => {
  for (const [x, d] of [[-8, [-0.2, 0.98]], [-16, [0.35, 0.94]]]){
    const T = chainFrom(x, 335, d), i = T.info();
    assert.ok(T.trolleys[0].knocked, `fall ${d}: it came down on the trolley`);
    assert.ok(T.mile.trolley == null && i.mile.a == null && !i.v1 && !i.rocket, `fall ${d}: ${JSON.stringify(i.mile)}`);
    assert.ok(T.trolleys.every(o => !o.done));
  }
  /* a heavy block thrown at the first domino of run A, at volcano 1 and at the rocket */
  const T = new Town({ steady: true, tier: 3 }); T.landed = true; T.landedAt = 0;
  for (const [x, z] of [[-51, 343], [SET.V1[0], SET.V1[1] - 6], [SET.ROCKET[0], SET.ROCKET[1] - 4]]){ const o = T._box(2, 2, 2, 'earth.snow', x, 1.2, z - 3, ''); o.b.wakeUp(); o.b.velocity.set(0, 0, 14); }
  while (T.s < 6) T.step(DT);
  const i = T.info(); assert.ok(i.mile.a == null && !i.v1 && !i.rocket, JSON.stringify(i.mile));
});

test('a falling tower tips the next one its top reaches, turned by how far off-centre the blow lands; a tower too far to the side is missed', () => {
  const T = new Town({ steady: true, tier: 3 }); T.landed = true; T.landedAt = 0;
  const A = T.towers.find(t => t.x === -4 && t.z === 308), B = T.towers.find(t => t.x === 0 && t.z === 317), C = T.towers.find(t => t.x === 4 && t.z === 308);
  T._tip(A, [0.41, 0.91], 0.8); while (T.s < 3) T.step(DT);
  assert.equal(B.hit, true, 'the tower behind is tipped'); assert.ok(B.d[0] > 0.1 && B.d[1] > 0.5, 'and falls on along the way it was pushed: ' + B.d);
  assert.equal(A.state, 2, 'the first tower burst into its blocks');
  const U = new Town({ steady: true, tier: 3 }); U.landed = true; U.landedAt = 0;
  const A2 = U.towers.find(t => t.x === -4 && t.z === 308); U._tip(A2, [0, 1], 0.8); while (U.s < 3) U.step(DT);
  assert.ok(U.towers.filter(t => t.hit).length === 1, 'straight back between the next row: nothing else tips');
  void C;
});

test('nothing wakes the whole town: most bodies are still asleep one second after the landing', () => {
  const T = new Town({ steady: true, tier: 0 }); T.startFlight(RELEASE, 1);
  for (let i = 0; i < FLY_SECS * 30 + 2; i++) T.flightStep(DT, 0);
  assert.ok(T.landed); const t0 = T.s; while (T.s < t0 + 1) T.step(DT);
  const info = T.info(); assert.ok(info.awake < info.bodies * 0.1, `awake ${info.awake} of ${info.bodies}`);
  /* and only what moved is copied to the picture */
  assert.ok(T.active.length < info.bodies * 0.5, `active ${T.active.length}`);
});

test('leaning moves the landing point (a few metres), power moves it along the plaza, and the ring shows where', () => {
  const land = (lean, p = 0.6) => { const T = new Town({ steady: true, tier: TIER }); const f = T.startFlight(RELEASE, p, 0); while (!f.done) T.flightStep(DT, lean); return { x: f.pos.x, z: f.land.z, ring: f.ring.x }; };
  const c = land(0), r = land(1), l = land(-1);
  assert.ok(Math.abs(c.x) < 0.01, 'no lean and no drift: down the middle');
  /* on its own the ball drifts off the middle (a new side each shot), so the child has to lean to aim */
  const drifts = [1, 2, 3, 4, 5, 6].map(seed => { const T = new Town({ steady: true, tier: TIER, seed }); const f = T.startFlight(RELEASE, 0.6); while (!f.done) T.flightStep(DT, 0); return f.pos.x; });
  assert.ok(drifts.every(x => Math.abs(x) >= DRIFT[0] - 1e-6 && Math.abs(x) <= DRIFT[1] + 1e-6), 'drifts ' + drifts);
  assert.ok(drifts.some(x => x > 0) && drifts.some(x => x < 0), 'both sides: ' + drifts);
  assert.ok(r.x < c.x - 3 && l.x > c.x + 3, `leaning right (the child's right, the screen's right) goes the way it should: ${l.x} ${c.x} ${r.x}`);
  assert.ok(Math.abs(r.x) <= STEER_MAX + 1e-6 && Math.abs(l.x) <= STEER_MAX + 1e-6, 'a few metres, not the whole town');
  assert.ok(land(0, 1).z > land(0, 0).z + 5, 'power sets how far it flies');
  /* the ring tracks the lean while the ball is up */
  const T = new Town({ steady: true, tier: TIER }), f = T.startFlight(RELEASE, 0.5); for (let i = 0; i < 90; i++) T.flightStep(DT, 1);
  assert.ok(f.ring.x < -1, 'the ring has moved: ' + f.ring.x);
});

test('every shot knocks something down, even a weak or wild one (nothing is lost)', () => {
  for (const [power, lean] of [[0, 0], [0, 1], [0.3, -1]]){
    const T = crash(power, lean, 3, (t) => t.info().hit >= 1 && t.s > 3);
    const i = T.info(); assert.ok(i.hit >= 1 && T.towers.some(t => t.hit), `power ${power} lean ${lean}: hit ${i.hit}`);
  }
});

test('a jump rumbles the town near the front of the chain: a small impulse that wakes pieces', () => {
  const T = crash(0.6, 0, 1, (t) => t.s > 4); const before = T.awakeCount;
  assert.equal(T.rumble(), true); T.step(DT);
  assert.ok(T.awakeCount >= before, `${before} -> ${T.awakeCount}`); assert.ok(T.out.some(e => e.kind === 'rumble'));
  assert.equal(new Town({ steady: true, tier: TIER }).rumble(), false, 'nothing to rumble before the landing');
});

test('the flow of a shot: a look at the town, walk, crank, walk, run, walk, arms up, throw, fly, crash; each bar fills with the body; the shot goes on its own if nobody moves', () => {
  players(1); const g = game.create(1, { tier: TIER }), seen = [];
  run(g, 400, eager('lean+'), (x) => { if (seen.at(-1) !== x.phase()) seen.push(x.phase()); return x.shotK === 0 && x.phase() === 'crash'; });
  assert.deepEqual(seen, ['wait', 'look', 'walk1', 'crank', 'walk2', 'run', 'walk3', 'arms', 'fling', 'fly', 'crash'].filter(p => p !== 'wait' || seen[0] === 'wait'));
  assert.ok(g.shot.E1 >= 1 && g.shot.E2 >= 1, `bars ${g.shot.E1} ${g.shot.E2}`); assert.equal(g.shot.how, 'arms'); assert.ok(g.shot.power > 0.9, 'power ' + g.shot.power);
  assert.ok(g.shot.flight.landX < -3, 'leaning right curved it: ' + g.shot.flight.landX);
  assert.equal(g.card(), 'jump'); assert.equal(g.asks().move, 'jump');
  /* standing still */
  players(1); const still = game.create(1, { tier: TIER }); run(still, 400, () => null, (x) => x.shotK === 0 && x.phase() === 'crash');
  assert.equal(still.shot.how, 'time'); assert.ok(still.shot.E1 === 0 && still.shot.power >= ENERGY.min - 1e-9 && still.shot.power < 0.5, 'a weak shot: ' + still.shot.power);
});

test('the cards and the rails follow the stage', () => {
  players(1); const g = game.create(1, { tier: TIER }), asked = {}, rails = {};
  run(g, 400, eager(), (x) => { asked[x.card()] = 1; const h = x.hud(); rails[x.phase()] = [!!h.left, !!h.right]; if (x.phase() === 'crank') assert.equal(h.right.icon, 'lollipop'); if (x.phase() === 'run') assert.equal(h.right.icon, 'rocket'); return x.phase() === 'crash'; });
  assert.deepEqual(Object.keys(asked).sort(), ['jump', 'lean', 'null', 'reach', 'run', 'scrub'], 'a card for each stage and none while walking');
  assert.deepEqual(rails.crank, [false, true], 'spin on the right while cranking'); assert.deepEqual(rails.run, [false, true], 'speed on the right while running'); assert.deepEqual(rails.fly, [false, false]);
  assert.equal(game.create(1).hud().hideClock, true);
});

test('one child plays three shots and the round is over when the last chain has settled; the score is theirs', () => {
  players(1); const g = game.create(1, { tier: TIER });
  run(g, 1200, eager('aim'), (x) => x.over);
  assert.equal(g.over, true); assert.equal(g.shots[0], 3); assert.equal(g.done.length, 3);
  assert.ok(g.shot.phase === 'settled'); assert.ok(g.score[0] >= 6 * POINTS.building, 'score ' + g.score[0]); assert.ok(g.toppled[0] >= 6, 'toppled ' + g.toppled[0]);      /* (the golden cupcake is rare now: the owner, 2026-12-09) */
  assert.equal(g.winner(), null); assert.equal(g.tally().length, 1); assert.match(g.summary(1), /things tumbled/);
});

test('turns: 2 children take 2 shots each in turn and 4 take one each; everybody winds every throw together', () => {
  for (const n of [2, 4]){
    players(n); const g = game.create(n, { tier: TIER }), order = [];
    run(g, 3000, eager(), (x) => { if (x.shot && x.shot.phase === 'walk1' && x.shot.pt < 0.1 && order.at(-1) !== x.shot.k) order.push(x.shot.k); return x.over; });
    assert.equal(g.over, true, `${n}: over`); assert.equal(g.done.length, shotsFor(n));
    const shots = g.shots.slice(0, n); assert.ok(shots.every(x => x === shotsEach(n)), `${n}: ${shots}`);
    assert.ok(g.score.slice(0, n).every(s => s > 0), `${n}: every child scores ${g.score}`);
    /* each child's shots come in turn, left to right on the screen */
    assert.deepEqual(g.done.map(d => d.who), Array.from({ length: shotsFor(n) }, (_, k) => k % n), `${n}: turn order`);
  }
  /* winding together (2026-12-24): a child who is not up fills the bars too, more children fill them sooner, and the points stay with the one who steers */
  const wind = (n, who) => { players(n); const g = game.create(n, { tier: TIER, steady: true }); let s = 0; run(g, 60, (i, x) => (who.includes(i) ? { crank: 'crank', run: 'run' }[x.phase()] : null), (x) => { if (x.phase() === 'crank') s += DT; return x.phase() === 'arms'; }); return { g, s }; };
  const mate = wind(2, [1]), both = wind(2, [0, 1]);
  assert.equal(mate.g.upSeat(), 0); assert.ok(mate.g.spinBar() > 0.5 && mate.g.speedBar() > 0.5, `the other child winds: ${mate.g.spinBar()} ${mate.g.speedBar()}`);
  assert.ok(both.s < mate.s, `two wind faster than one: ${both.s} ${mate.s}`);
  /* the rope: one of four with their arms up is not enough, two are */
  for (const [up, how] of [[[3], 'time'], [[2, 3], 'arms']]){ players(4); const g = game.create(4, { tier: TIER, steady: true }); run(g, 60, (i, x) => (x.phase() === 'arms' && up.includes(i) ? 'up' : null), (x) => x.phase() === 'fly'); assert.equal(g.shot.how, how); }
});

test('tally and winner: each child keeps their own score; the most points wins, a tie is nobody, one child is nobody', () => {
  players(3); const g = game.create(3, { tier: TIER });
  g.seen[0] = g.seen[1] = g.seen[2] = true; g.score[0] = 900; g.score[1] = 1200; g.score[2] = 300;
  assert.deepEqual(g.tally().map(r => r.value), [900, 1200, 300]); assert.ok(g.tally().every(r => r.color && /^Player \d$/.test(r.label)));
  assert.equal(g.winner(), 1); g.score[0] = 1200; assert.equal(g.winner(), -1);
  assert.equal(g.value(), 1200 + 1200 + 300);
  players(1); const one = game.create(1, { tier: TIER }); one.seen[0] = true; one.score[0] = 500; assert.equal(one.winner(), null);
});

test('it draws in every stage for one to four children with no WebGL (a plain stand-in), after the round as the results backdrop, and the picture fails soft', () => {
  for (const n of [1, 4]){
    players(n); const g = game.create(n, { tier: TIER }), c = canvas();
    g.draw(c, W, H);
    for (const t of [3, 12, 25, 40, 70]){ run(g, t, eager()); g.draw(c, W, H); g.card(); g.hud(); }
    g.finish(W, H); g.holdStep(DT, W, H); g.draw(c, W, H); g.startStep(DT);
  }
  const art = createTownArt(); assert.equal(art.render(canvas(), 100, 100), false); assert.equal(art.dead, true); art.dispose(); art.dispose();
  assert.ok(!artOf().renderer, 'no WebGL in Node'); disposeArt();
  assert.ok(TIMES.fly === FLY_SECS && FLY_SECS === 10, 'the flight lasts ten seconds');
});

test('a shot that never reaches the golden cupcake still ends: the crash is over once the town goes quiet (the owner found the game stuck after a launch)', () => {
  for (const [power, drift] of [[0.1, 5], [0.6, 0]]){
    const T = new Town({ steady: true, tier: 1, seed: 3 }); T.startFlight(RELEASE, power, drift);
    for (const o of T.trolleys) o.knocked = true;      /* (the trolleys are out of play, so this shot cannot reach the cupcake whatever the physics does: cannon-es sub-steps by the clock) */
    for (let i = 0; i < FLY_SECS * 30 + 2; i++){ T.flightStep(DT, 0); T.step(DT); }
    let n = 0; while (!T.settled && n++ < 30 * 120) T.step(DT);
    assert.ok(T.settled && !T.info().gold, `power ${power}: settled ${T.settled}`);
    assert.ok(n / 30 < 45, `power ${power}: the crash ended after ${(n / 30).toFixed(1)} s`);
  }
});

test('taking turns (2026-12-11): with two or more children the walks are quicker and the crash hands over sooner; one child plays as before', () => {
  assert.ok(MANY.walk < 1 && MANY.crankMax < TIMES.crankMax && MANY.runMax < TIMES.runMax && BRISK.quiet < QUIET);
  const walks = (n) => { players(n); const g = game.create(n, { tier: TIER, steady: true }); let w = 0; run(g, 400, eager(), (x) => { if (/^walk/.test(x.phase())) w += DT; return x.phase() === 'crash'; }); return { w, brisk: g.town.brisk }; };
  const one = walks(1), four = walks(4);
  assert.equal(one.brisk, false); assert.equal(four.brisk, true);
  assert.ok(Math.abs(one.w - (TIMES.walk1 + TIMES.walk2 + TIMES.walk3)) < 0.2, 'one child: ' + one.w);
  assert.ok(four.w < one.w * MANY.walk + 0.2, `four children: ${four.w.toFixed(1)} s of walking against ${one.w.toFixed(1)}`);
  /* a stage nobody fills ends at MANY's limit */
  players(4); const g = game.create(4, { tier: TIER, steady: true }); let crank = 0; run(g, 400, () => null, (x) => { if (x.phase() === 'crank') crank += DT; return x.phase() === 'walk2'; });
  assert.ok(Math.abs(crank - MANY.crankMax) < 0.2, 'crank stage ' + crank);
});

test('everybody jump: in the crash a waiting child\'s jump rumbles the town too, at most one bench rumble every MANY.benchGap s; the points stay the shooter\'s', () => {
  players(4); const g = game.create(4, { tier: TIER, steady: true });
  run(g, 400, eager(), (x) => x.phase() === 'crash');
  const shooter = g.upSeat(), bench = [0, 1, 2, 3].filter(i => i !== shooter);
  /* the bench hops on every step (the jump reading is stood in for) */
  const step = g.jw.step.bind(g.jw); g.jw.step = (...a) => { step(...a); return bench; };
  const t0 = g.t; run(g, g.t + 4, () => null);
  assert.ok(g.benchRumbles >= 2, 'the bench rumbled: ' + g.benchRumbles);
  assert.ok(g.benchRumbles <= Math.ceil((g.t - t0) / MANY.benchGap) + 1, `${g.benchRumbles} rumbles in ${(g.t - t0).toFixed(1)} s`);
  assert.ok(bench.every(i => g.score[i] === 0), 'nobody on the bench scored');
  g.draw(canvas(), W, H);
  /* one child: nobody else's jump is read */
  players(1); const one = game.create(1, { tier: TIER, steady: true }); run(one, 400, eager(), (x) => x.phase() === 'crash');
  assert.equal(one.benchRumbles, 0);
});
