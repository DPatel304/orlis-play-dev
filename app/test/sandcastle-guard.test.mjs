/* Sandcastle Guard (0219): a turret of ten levels for each child who steps in, squat and lift builds it, and the main castle is always at the level of the lowest one;
   rolling the arms shoots faster, hands up and a wiggle shakes a crab off (a friend's too), a crab that sits long enough takes levels, and the waves go on, ever
   harder, until a crab sits out its time on a castle that is flat. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { AHEAD, CHEER, WAVE, WAVES, KING, CRABS, COST, FULL, FIRE, AWAY, DIG, TIDE, HELP, PLACES, SandcastleGuard, reachOf, toughOf } from '../src/games/sandcastle-guard/game.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, SEATS = [0, 1, 2, 3];
/* a body standing still at the middle; `low`: squatting, `up`: hands over the head */
function stand(i, { low = false, up = false } = {}){
  const p = pose.players[i], y = 0.5 + (low ? 0.1 : 0), lm = Array.from({ length: 33 }, () => ({ x: 0.5, y, v: 1 }));
  lm[11].y = lm[12].y = y - 0.12; lm[23].y = lm[24].y = y + 0.12; lm[25].y = lm[26].y = y + 0.25; lm[27].y = lm[28].y = 0.9;
  Object.assign(p, { present: true, centre: { x: 0.5, y }, scale: 0.3, lm }); for (const s of ['left', 'right']) p.hands[s] = { x: 0.5, y: up ? 0.1 : y + 0.1, vx: 0, vy: 0, speed: 0 };
}
function start(...here){ pose.mouse.active = false; for (const i of SEATS){ pose.players[i].present = false; if (here.includes(i)) stand(i); } const g = game.create(4); g.step(DT, W, H); g.nextCrab = Infinity; return g; }
const run = (g, secs) => { for (let t = 0; t < secs && !g.over; t += DT) g.step(DT, W, H); };
const dig = (g, i = 0) => { stand(i, { low: true }); run(g, 0.3); stand(i, { up: true }); run(g, 0.3); stand(i); run(g, 0.1); };
const seat = (g, kind, to) => { const c = g.spawn(kind, to); Object.assign(c, { x: to.x, y: g.edgeOf(to), mood: 'sit', age: 0 }); return c; };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };

test('it is a Home game (left LABS 2026-12-23, 0222) in the Summer theme with no clock, a breather after every wave', () => {
  assert.ok(!LABS.some(g => g.id === 'sandcastle-guard') && GAMES.some(g => g.id === 'sandcastle-guard'));
  assert.equal(game.theme, 'summer'); assert.equal(game.endless, true); assert.ok(WAVE.rush < WAVE.secs - 10);
  const h = start(0).hud(); assert.equal(h.hideClock, true); assert.equal(h.top.badges[0].value, 1, 'the wave instead');
});

test('the waves go on: the Crab King first in every fifth, and tougher crabs from the sixth on', () => {
  const g = start(0), first = (w) => { g.t = w * WAVE.secs; g.crabs = []; g._waves(); g.t = g.nextCrab; g._waves(); return g.crabs[0]; };
  assert.deepEqual([3, 4, 5, 9, 14].map(w => first(w).kind === 'k'), [false, true, false, true, true]); assert.equal(KING, 5);
  assert.equal(toughOf(WAVES.length - 1), 1); assert.ok(first(9).hp > first(4).hp * 3); assert.ok(first(9).shake > first(4).shake * 3);
});

test('a turret for each child who steps in, whatever their seat; one who joins late starts at the castle\'s level', () => {
  const g = start(1);
  assert.deepEqual(g.turrets.map(tw => [tw.seat, tw.level]), [[1, 1]]); assert.equal(g.gate.x, PLACES[0][1]);
  g.turrets[0].level = 4; run(g, 0.1); stand(3); run(g, 3);
  assert.deepEqual(g.turrets.map(tw => [tw.seat, tw.level]), [[1, 4], [3, 4]]); assert.ok(Math.abs(g.turrets[1].x - PLACES[1][1]) < 0.01);
});

test('squat, then lift: a scoop; enough scoops are a level, of ten, and a taller turret shoots farther', () => {
  const g = start(0), tw = g.turrets[0]; run(g, 0.5); assert.equal(FULL, 10); assert.ok(COST.every((c, i) => !i || c >= COST[i - 1])); assert.ok(reachOf(2) > reachOf(1));
  tw.level = 5; for (let k = 0; k < COST[5] - 1; k++) dig(g);
  assert.equal(tw.sand, COST[5] - 1); assert.equal(tw.level, 5);
  dig(g); assert.equal(tw.level, 6); assert.equal(tw.sand, 0); assert.ok(tw.grew < 1);
  tw.level = FULL; dig(g); assert.equal(tw.level, FULL); assert.equal(tw.sand, 0);
});

test('only a tower at the top level keeps sparkling', () => {
  const g = start(0); run(g, 0.1); let n = 0; g.fx.sparkle = () => n++;
  g.turrets[0].level = FULL - 1; g.nextCrab = 1e9; run(g, 2); assert.equal(n, 0);
  g.turrets[0].level = FULL; run(g, 2); assert.ok(n >= 8);
});

test('the main castle is at the level of the lowest turret, up and down, with a show when it rises; a child who has left does not hold it back', () => {
  const g = start(0, 1), [a, b] = g.turrets; a.level = 3; b.level = 2; run(g, 0.1); assert.equal(g.gate.level, 2); g.gate.top = 2; g.gate.grew = 9;
  a.sand = COST[3] - 1; dig(g, 0); assert.equal(a.level, 4); assert.equal(g.gate.level, 2); assert.ok(g.gate.grew > 5, 'only the turret');
  b.sand = COST[2] - 1; dig(g, 1); assert.equal(g.gate.level, 3); assert.ok(g.gate.grew < 1); assert.equal(g.gate.top, 3);
  b.level = 1; run(g, 0.1); assert.equal(g.gate.level, 1);
  pose.players[1].present = false; run(g, AWAY + 0.2); assert.equal(g.gate.level, 4); assert.equal(g.spawn('s').to, a);
  stand(1); run(g, 0.1); assert.equal(b.level, 4, 'back, and level with the castle');
});

test('a scoop nobody lifts pours itself; standing still builds nothing', () => {
  const g = start(0); run(g, 3); assert.equal(g.turrets[0].sand, 0);
  stand(0, { low: true }); run(g, 0.4); stand(0); run(g, 1); assert.equal(g.turrets[0].sand, 0); run(g, 1); assert.equal(g.turrets[0].sand, 1);
});

test('a turret shoots by itself, and up to twice as fast while its child rolls their arms', () => {
  const shots = (roll) => {
    const g = start(0); g._bodies = () => { g.kids[0].roll = roll; };
    const c = g.spawn('k', g.turrets[0]); c.hp = 1000; c.y = 0.65; c.x = g.turrets[0].x; const y = c.y;
    for (let t = 0; t < FIRE * 6; t += DT){ c.y = y; g.step(DT, W, H); }
    return { hits: 1000 - c.hp, glow: g.turrets[0].glow };
  };
  const plain = shots(0), rolled = shots(1);
  assert.ok(plain.hits >= 4); assert.ok(rolled.hits > plain.hits * 1.6); assert.equal(plain.glow, 0); assert.ok(rolled.glow > 0.9, 'and it glows');
});

test('both hands up and going from side to side is a wiggle; hands held still, one hand, low hands or a lift are not', () => {
  const wiggled = (sway, y = 0.1, one = false) => {
    const g = start(0); let n = 0;
    for (let t = 0; t < 3; t += DT){ stand(0, { up: true }); const x = 0.5 + sway * Math.sin(t * 7); for (const s of ['left', 'right']) Object.assign(pose.players[0].hands[s], { x, y: one && s === 'left' ? 0.7 : y }); g.step(DT, W, H); n += g.kids[0].wiggle ? DT : 0; }
    return n;
  };
  assert.ok(wiggled(0.03) > 2); assert.equal(wiggled(0.002), 0); assert.equal(wiggled(0.03, 0.7), 0); assert.equal(wiggled(0.03, 0.1, true), 0);
  const g = start(0); dig(g); assert.equal(g.kids[0].wiggle, false);
});

test('a crab that sits long enough takes levels, more the bigger it is, and its turret cannot shoot meanwhile', () => {
  const g = start(0), tw = g.turrets[0];
  for (const kind of ['s', 'm', 'b']){
    tw.level = 7; const c = seat(g, kind, tw), far = g.spawn('s', tw); far.y = 0.6; far.x = tw.x; far.lane = 0;
    run(g, 2); assert.equal(g.shots.length, 0); assert.equal(tw.level, 7);
    run(g, CRABS[kind].sit - 2 + 0.2); assert.equal(tw.level, 7 - CRABS[kind].takes); assert.equal(c.mood, 'off'); g.crabs = []; g.shots = [];
  }
  assert.ok(CRABS.s.takes < CRABS.m.takes && CRABS.m.takes < CRABS.b.takes);
});

test('a wiggle shakes the crab off and saves the block; with none on their own turret it helps a friend, a bit slower', () => {
  const g = start(0, 1), [a, b] = g.turrets, only = (seat) => { g._bodies = (dt) => g._shake(g.turretOf(seat), seat, dt, W, H); };
  only(0); const c = seat(g, 's', a), d = seat(g, 's', b); run(g, CRABS.s.shake + 0.1);
  assert.equal(c.mood, 'dig'); assert.equal(d.mood, 'sit'); assert.equal(a.level, 1); assert.equal(g.score[0], 1); assert.ok(g.freed);
  run(g, CRABS.s.shake / HELP - 0.3); assert.equal(d.mood, 'sit'); run(g, 0.5); assert.equal(d.mood, 'dig'); assert.equal(b.level, 1);
});

test('the further the turrets are ahead of a first try, the more, bigger and tougher the crabs; a castle that is knocked down is left more in peace', () => {
  const g = start(0, 1), all = (level) => { for (const tw of g.turrets) tw.level = level; return g.ahead; };
  assert.equal(all(1), 0); assert.equal(all(AHEAD.par), 0); assert.ok(all(AHEAD.par + AHEAD.full) > 0.99); assert.equal(all(FULL), 1);
  const crab = (level) => { all(level); return g.spawn('b', g.turrets[0]); }; assert.ok(crab(FULL).hp > crab(1).hp * 1.4);
  const many = (level) => { g.t = 0; g.crabs = []; g.sent = 0; g.nextCrab = 0; let grown = 0; for (; g.t < WAVE.rush; g.t += 1 / 30){ all(level); g._waves(W, H); grown += g.crabs.filter(c => c.kind !== 's').length; g.crabs = []; } return [g.sent, grown]; };
  const [few, plain] = many(1), [lots, bigger] = many(FULL); assert.ok(lots > few * 1.8, `${lots} against ${few}`); assert.equal(plain, 0); assert.ok(bigger > 0);
});

test('crabs waiting at a tower stand beside each other, never in one heap', () => {
  const g = start(0), tw = g.turrets[0]; tw.level = 5; seat(g, 'b', tw); g._shoot = g._waves = () => {};
  const l = [0, 1, 2, 3].map(k => Object.assign(g.spawn('m', tw), { x: tw.x, y: 0.55 + k * 0.01 })); run(g, 6);
  for (const a of l) for (const b of l) if (a !== b) assert.ok(Math.hypot((a.x - b.x) * 16 / 9, a.y - b.y) > 0.08, 'room between them');
});

test('no more than six are ever on their way to one tower, and the rest wait in the sea', () => {
  const g = start(0, 1); g._crab = () => {}; for (let k = 0; k < 20; k++){ const to = g._next(); if (to) g.spawn('s', to); }
  for (const tw of g.turrets) assert.equal(g.crabs.filter(c => c.to === tw).length, 6); assert.equal(g._next(), undefined);
  const { sent } = g; g.nextCrab = 0; g.t = 10; g._waves(W, H); assert.equal(g.sent, sent);
});

test('a starfish rolls in twice as fast as a crab and digs in; a seagull walks, and flies away when it has had enough, is wiggled off or takes its levels', () => {
  assert.deepEqual(WAVES.map(w => [w.crabs.includes('r'), w.crabs.includes('g')]), [[false, false], [true, false], [true, true], [true, true], [true, true]]);
  const g = start(0), tw = g.turrets[0], beach = (kind) => { tw.level = 7; g.crabs = []; g.shots = []; return g.spawn(kind, tw); };
  assert.ok(CRABS.r.secs * 1.8 < CRABS.s.secs);
  let c = beach('r'); g._bury(c, 0, W, H); assert.equal(c.mood, 'dig');
  c = beach('g'); run(g, 2); assert.equal(c.mood, 'walk'); assert.ok(c.y > 0.14); g._bury(c, 0, W, H); assert.equal(c.mood, 'fly'); assert.equal(g.score[0], 2); run(g, 4); assert.ok(!g.crabs.includes(c));
  c = seat(g, 'g', tw); g.shots = []; tw.level = 7; run(g, CRABS.g.sit + 0.1); assert.equal(c.mood, 'fly'); assert.equal(tw.level, 7 - CRABS.g.takes);
});

test('the Crab King on the castle takes everyone wiggling, before any other crab', () => {
  const g = start(0, 1); g._bodies = (dt) => g._shake(g.turrets[0], 0, dt, W, H);
  const c = seat(g, 's', g.turrets[0]), k = seat(g, 'k', g.gate); run(g, 1);
  assert.equal(c.shaken, 0); assert.ok(Math.abs(k.shaken - 0.5) < 0.05, 'one of two children: half as fast');
  g._bodies = (dt) => { for (const i of [0, 1]) g._shake(g.turrets[i], i, dt, W, H); }; run(g, CRABS.k.shake); assert.equal(k.mood, 'dig'); assert.match(g.hud().moment.text, /Crab King/);
});

test('the Crab King takes levels from every turret, and stays', () => {
  const g = start(0, 1); g.turrets[0].level = 6; g.turrets[1].level = 9; const k = seat(g, 'k', g.gate); run(g, CRABS.k.sit + 0.2);
  assert.deepEqual(g.turrets.map(tw => tw.level), [6 - CRABS.k.takes, 9 - CRABS.k.takes]); assert.equal(g.gate.level, 6 - CRABS.k.takes); assert.equal(k.mood, 'sit'); assert.equal(g.phase, 'play');
});

test('crabs leave a flat turret for the castle, and the round ends when one has sat there long enough', () => {
  const g = start(0), tw = g.turrets[0]; tw.level = 0;
  const c = g.spawn('s', tw); run(g, DT * 2); assert.equal(c.to, g.gate); assert.equal(g.gate.level, 0);
  seat(g, 's', g.gate); run(g, CRABS.s.sit + 0.2);
  assert.equal(g.phase, 'lost'); assert.equal(g.over, false); assert.equal(g.headline(1, null, false), 'You reached wave 1!'); assert.equal(g.headline(1, null, true), 'New record! Wave 1'); assert.equal(g.winner(), null); const stood = g.value();
  run(g, CHEER + 0.2); assert.ok(g.over); assert.equal(g.value(), stood, 'the record is how long the castle stood');
});

test('a castle nobody guards falls, but it takes minutes', () => {
  for (const here of [[0], SEATS]){ const g = start(...here); g.nextCrab = WAVE.first; run(g, 600); assert.equal(g.phase, 'lost'); assert.ok(g.t > 90, `it fell at ${g.t.toFixed(0)} s`); if (process.env.SHOW) console.log('unguarded, falls at', g.t); }
});

test('what each child needs (0293): digging while their turret is low, the wiggle when a crab sits on it, rolling from the second wave', () => {
  const g = start(0), tw = g.turrets[0]; assert.equal(g.needs(0), 'squat'); assert.equal(g.needs(1), null); tw.level = 5; assert.equal(g.needs(0), null);
  Object.assign(g.spawn('s', tw), { y: 0.5 }); assert.equal(g.needs(0), null); g.wave = 1; assert.equal(g.needs(0), 'roll'); seat(g, 's', tw); assert.equal(g.needs(0), 'wiggle');
});

test('every stage draws with no pictures, for one child and four', () => {
  for (const here of [[0], SEATS]){ const g = new SandcastleGuard(4), c = canvas(); g.draw(c, W, H); for (const i of here) stand(i); g.holdStep(DT, W, H); while (!g.over){ run(g, 5); g.draw(c, W, H); } }
});

test('a crab with enough sand digs itself in where it stands, one wiggled off tumbles down first, and both are gone soon', () => {
  const g = start(0), a = g.spawn('s'), b = seat(g, 's', g.turrets[0]); g.nextCrab = 1e9; a.y = 0.4; run(g, DT); const at = a.y;
  g._bury(a, 0, W, H); g._bury(b, 0, W, H); run(g, DIG.fall + 0.1);
  assert.equal(a.y, at); assert.ok(b.y > 0.7 && Math.abs(b.x - g.turrets[0].x) > 0.05); assert.equal(g.home, 2);
  run(g, DIG.gone); assert.equal(g.crabs.length, 0);
});

test('a wave got through is cheered once, the sea comes up and goes back before the next crabs, and hurts nobody', () => {
  const g = start(0); let cheers = 0; const done = g._waveDone.bind(g); g._waveDone = (...a) => { cheers++; done(...a); }; g.t = WAVE.end - 1; g.nextCrab = 1e9;
  const c = g.spawn('b'); c.y = 0.3; run(g, 0.5); assert.equal(g.tideAt, 0); run(g, TIDE.secs / 2 + 0.5);
  assert.equal(cheers, 1); assert.ok(g.tideAt > TIDE.far * 0.9); assert.equal(c.mood, 'walk'); assert.ok(c.clean > c.y);
  run(g, TIDE.secs / 2 + 0.2); assert.equal(g.tideAt, 0); assert.equal(cheers, 1); assert.equal(g.wave, 1);
});
