/* Tumble Town: a 3D candy trebuchet and a domino-machine town with cannon-es crash physics (docs/tumble-town/README.md). Each child takes their own shot(s) with no timer: crank at the winch, run in the
   hamster wheel, arms up to throw, lean to curve the ball in a ten-second flight, jump to rumble the town; the round is over when everybody has had their turn and the last chain has settled.
   The world (tumble-town-world.js) has no three.js, so whole shots run here in Node; the picture (kit3d/tumble-town.js) fails soft with no WebGL. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { shotsEach, shotsFor, TIMES, ENERGY, RELEASE, CARDS, disposeArt, artOf } from '../src/games/tumble-town.js';
import { Town, DENSITY, SET, FLY_SECS, STEER_MAX, POINTS, spline, GATE, DRIFT, quality } from '../src/games/tumble-town-world.js';
import { createTownArt } from '../src/kit3d/tumble-town.js';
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
  const T = new Town({ tier }); T.startFlight(RELEASE, power, drift);
  for (let i = 0; i < FLY_SECS * 30 + 2; i++){ T.flightStep(DT, lean); T.step(DT); }
  let n = 0; while (!(until ? until(T) : T.settled) && n++ < 30 * 90) T.step(DT);
  return T;
}

test('it is a Labs game, not on Home, with no timer: endless, a versus game with no "!" in its name, noHands, the moves of the stages', () => {
  assert.ok(LABS.some(g => g.id === 'tumble-town')); assert.ok(!GAMES.some(g => g.id === 'tumble-town'));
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
  const bodies = DENSITY.map((_, tier) => new Town({ tier }).bodyCount);
  assert.ok(bodies[0] > 1500, `bodies ${bodies}`);
  for (let k = 1; k < bodies.length; k++) assert.ok(bodies[k] < bodies[k - 1], `tier ${k}: ${bodies}`);
  for (const tier of [0, 4]){ const T = new Town({ tier }); assert.ok(T.dom.some(d => d.line === 'A') && T.dom.some(d => d.line === 'B') && T.dom.some(d => d.line === 'C'), `tier ${tier} keeps all the dominoes`); assert.ok(T.poppers.length >= 1); }
});

test('a full shot reaches volcano 1, the soda rocket, volcano 2 and the golden cupcake, in that order, with the cupcake last', () => {
  const T = crash(0.9, 0), i = T.info();
  assert.ok(i.v1 && i.rocket && i.v2 && i.gold, JSON.stringify(i));
  const m = i.mile; assert.ok(m.a < m.v1 && m.v1 < m.rocket && m.rocket < m.v2 && m.v2 < m.gold, JSON.stringify(m));
  assert.ok(m.gold >= m.v2 + 1.6 - 1e-6, 'the cupcake is held until 1.6 s after volcano 2 (the finale)');
  assert.ok(m.c != null, 'run C finished too');
  assert.ok(i.hit > 40 && i.pops >= 1, `a long chain: ${i.hit} buildings and ${i.pops} popped gumball machines`);
  assert.ok(i.s > 14 && i.s < 40, 'the crash lasts about 20 to 25 s: ' + i.s);
  /* the chain scores: every set piece is worth something */
  assert.ok(T.chain > 50);
});

test('nothing wakes the whole town: most bodies are still asleep one second after the landing', () => {
  const T = new Town({ tier: 0 }); T.startFlight(RELEASE, 1);
  for (let i = 0; i < FLY_SECS * 30 + 2; i++) T.flightStep(DT, 0);
  assert.ok(T.landed); const t0 = T.s; while (T.s < t0 + 1) T.step(DT);
  const info = T.info(); assert.ok(info.awake < info.bodies * 0.1, `awake ${info.awake} of ${info.bodies}`);
  /* and only what moved is copied to the picture */
  assert.ok(T.active.length < info.bodies * 0.5, `active ${T.active.length}`);
});

test('leaning moves the landing point (a few metres), power moves it along the plaza, and the ring shows where', () => {
  const land = (lean, p = 0.6) => { const T = new Town({ tier: TIER }); const f = T.startFlight(RELEASE, p, 0); while (!f.done) T.flightStep(DT, lean); return { x: f.pos.x, z: f.land.z, ring: f.ring.x }; };
  const c = land(0), r = land(1), l = land(-1);
  assert.ok(Math.abs(c.x) < 0.01, 'no lean and no drift: down the middle');
  /* on its own the ball drifts off the middle (a new side each shot), so the child has to lean to aim */
  const drifts = [1, 2, 3, 4, 5, 6].map(seed => { const T = new Town({ tier: TIER, seed }); const f = T.startFlight(RELEASE, 0.6); while (!f.done) T.flightStep(DT, 0); return f.pos.x; });
  assert.ok(drifts.every(x => Math.abs(x) >= DRIFT[0] - 1e-6 && Math.abs(x) <= DRIFT[1] + 1e-6), 'drifts ' + drifts);
  assert.ok(drifts.some(x => x > 0) && drifts.some(x => x < 0), 'both sides: ' + drifts);
  assert.ok(r.x < c.x - 3 && l.x > c.x + 3, `leaning right (the child's right, the screen's right) goes the way it should: ${l.x} ${c.x} ${r.x}`);
  assert.ok(Math.abs(r.x) <= STEER_MAX + 1e-6 && Math.abs(l.x) <= STEER_MAX + 1e-6, 'a few metres, not the whole town');
  assert.ok(land(0, 1).z > land(0, 0).z + 5, 'power sets how far it flies');
  /* the ring tracks the lean while the ball is up */
  const T = new Town({ tier: TIER }), f = T.startFlight(RELEASE, 0.5); for (let i = 0; i < 90; i++) T.flightStep(DT, 1);
  assert.ok(f.ring.x < -1, 'the ring has moved: ' + f.ring.x);
});

test('a weak shot still starts a chain: nothing is lost', () => {
  for (const [power, lean] of [[0, 0], [0, 1], [0.3, -1]]){
    const T = crash(power, lean, 3, (t) => t.mile.a != null && t.info().hit >= 1 && t.s > 6);
    const i = T.info(); assert.ok(i.mile.a != null && i.hit >= 1, `power ${power} lean ${lean}: ${JSON.stringify(i.mile)} hit ${i.hit}`);
  }
});

test('aim and power decide how far the chain goes (the owner: not too easy): a weak or wild shot stops at the small volcano, a good one reaches the big volcano, only a great one gets the golden cupcake', () => {
  assert.ok(quality(1, 0) === 1 && quality(0, 0) === 0.5 && quality(1, 8) === 0.5 && quality(0.6, 1) > quality(0.6, 4), 'half power, half aim');
  const weak = crash(0.2, 0, 1, null, 5).info();
  assert.ok(weak.v1 && !weak.rocket && !weak.v2 && !weak.gold, 'weak: ' + JSON.stringify(weak.mile));
  const good = crash(0.6, 0, 1, null, 4).info();
  assert.ok(good.rocket && good.v2 && !good.gold, 'good: ' + JSON.stringify(good.mile));
  const great = crash(1, 0, 1, null, 0).info();
  assert.ok(great.gold, 'great: ' + JSON.stringify(great.mile));
  assert.ok(weak.hit < great.hit && weak.hit < good.hit, `the better the shot, the more falls: ${weak.hit} ${good.hit} ${great.hit}`);
});

test('a jump rumbles the town near the front of the chain: a small impulse that wakes pieces', () => {
  const T = crash(0.6, 0, 1, (t) => t.s > 4); const before = T.awakeCount;
  assert.equal(T.rumble(), true); T.step(DT);
  assert.ok(T.awakeCount >= before, `${before} -> ${T.awakeCount}`); assert.ok(T.out.some(e => e.kind === 'rumble'));
  assert.equal(new Town({ tier: TIER }).rumble(), false, 'nothing to rumble before the landing');
});

test('the flow of a shot: walk, crank, walk, run, walk, arms up, throw, fly, crash; each bar fills with the body; the shot goes on its own if nobody moves', () => {
  players(1); const g = game.create(1, { tier: TIER }), seen = [];
  run(g, 400, eager('lean+'), (x) => { if (seen.at(-1) !== x.phase()) seen.push(x.phase()); return x.shotK === 0 && x.phase() === 'crash'; });
  assert.deepEqual(seen, ['wait', 'walk1', 'crank', 'walk2', 'run', 'walk3', 'arms', 'fling', 'fly', 'crash'].filter(p => p !== 'wait' || seen[0] === 'wait'));
  assert.ok(g.shot.E1 >= 1 && g.shot.E2 >= 1, `bars ${g.shot.E1} ${g.shot.E2}`); assert.equal(g.shot.how, 'arms'); assert.ok(g.shot.power > 0.9, 'power ' + g.shot.power);
  assert.ok(g.shot.flight.landX < -3, 'leaning right curved it: ' + g.shot.flight.landX);
  assert.equal(g.card(), 'jump'); assert.equal(g.asks().move, 'jump');
  /* standing still */
  players(1); const still = game.create(1, { tier: TIER }); run(still, 400, () => null, (x) => x.shotK === 0 && x.phase() === 'crash');
  assert.equal(still.shot.how, 'time'); assert.ok(still.shot.E1 === 0 && still.shot.power >= ENERGY.min - 1e-9 && still.shot.power < 0.5, 'a weak shot: ' + still.shot.power);
});

test('the cards and the rails follow the stage', () => {
  players(1); const g = game.create(1, { tier: TIER }), asked = {}, rails = {};
  run(g, 400, eager(), (x) => { asked[x.card()] = 1; const h = x.hud(); rails[x.phase()] = [!!h.left, !!h.right]; return x.phase() === 'crash'; });
  assert.deepEqual(Object.keys(asked).sort(), ['jump', 'lean', 'null', 'reach', 'run', 'scrub'], 'a card for each stage and none while walking');
  assert.deepEqual(rails.crank, [true, false]); assert.deepEqual(rails.run, [true, true]); assert.equal(rails.fly[0], false);
  assert.equal(game.create(1).hud().hideClock, true);
});

test('one child plays three shots and the round is over when the last chain has settled; the score is theirs', () => {
  players(1); const g = game.create(1, { tier: TIER });
  run(g, 1200, eager('aim'), (x) => x.over);
  assert.equal(g.over, true); assert.equal(g.shots[0], 3); assert.equal(g.done.length, 3);
  assert.ok(g.shot.phase === 'settled'); assert.ok(g.score[0] > POINTS.gold, 'score ' + g.score[0]); assert.ok(g.golds[0] >= 3 && g.toppled[0] > 3);
  assert.equal(g.winner(), null); assert.equal(g.tally().length, 1); assert.match(g.summary(1), /things tumbled/);
});

test('turns: 2 children take 2 shots each in turn and 4 take one each; only the child who is up is read; the bench is not', () => {
  for (const n of [2, 4]){
    players(n); const g = game.create(n, { tier: TIER }), order = [];
    run(g, 3000, eager(), (x) => { if (x.shot && x.shot.phase === 'walk1' && x.shot.pt < 0.1 && order.at(-1) !== x.shot.k) order.push(x.shot.k); return x.over; });
    assert.equal(g.over, true, `${n}: over`); assert.equal(g.done.length, shotsFor(n));
    const shots = g.shots.slice(0, n); assert.ok(shots.every(x => x === shotsEach(n)), `${n}: ${shots}`);
    assert.ok(g.score.slice(0, n).every(s => s > 0), `${n}: every child scores ${g.score}`);
    /* each child's shots come in turn, left to right on the screen */
    assert.deepEqual(g.done.map(d => d.who), Array.from({ length: shotsFor(n) }, (_, k) => k % n), `${n}: turn order`);
  }
  /* seat 1 cranks all the time; while seat 0 is up (and does nothing) the bars do not fill */
  players(2); const g = game.create(2, { tier: TIER }); let worst = 0;
  while (g.t < 20){ run(g, g.t + 0.1, (i, gg) => (i === 1 ? (gg.phase() === 'run' ? 'run' : 'crank') : null)); if (g.upSeat() === 0 && (g.phase() === 'crank' || g.phase() === 'run')) worst = Math.max(worst, g.spinBar(), g.speedBar()); }
  assert.equal(worst, 0);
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
    g.finish(W, H); g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H); g.resultsView(false); g.startStep(DT);
  }
  const art = createTownArt(); assert.equal(art.render(canvas(), 100, 100), false); assert.equal(art.dead, true); art.dispose(); art.dispose();
  assert.ok(!artOf().renderer, 'no WebGL in Node'); disposeArt();
  assert.ok(TIMES.fly === FLY_SECS && FLY_SECS === 10, 'the flight lasts ten seconds');
});

test('a shot that never reaches the golden cupcake still ends: the crash is over once the town goes quiet (the owner found the game stuck after a launch)', () => {
  for (const [power, drift] of [[0.1, 5], [0.5, -4]]){
    const T = new Town({ tier: 1, seed: 3 }); T.startFlight(RELEASE, power, drift);
    for (let i = 0; i < FLY_SECS * 30 + 2; i++){ T.flightStep(DT, 0); T.step(DT); }
    let n = 0; while (!T.settled && n++ < 30 * 120) T.step(DT);
    assert.ok(T.settled && !T.info().gold, `power ${power}: settled ${T.settled}`);
    assert.ok(n / 30 < 45, `power ${power}: the crash ended after ${(n / 30).toFixed(1)} s`);
  }
});
