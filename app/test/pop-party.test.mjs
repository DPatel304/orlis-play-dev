import test from 'node:test';
import assert from 'node:assert/strict';
import popParty, { SIZES, MOTIONS, GIANT_R, GIANT_SLAPS, GIANT_STAY, GIANT_SWELL,
  SLOW, SLOW_SECS, PARADE_N, PARADE_BONUS, ANIMAL_WORTH, SCHEDULE, ZONES, BEAT, BEATS, BIG_HITS, BIG_SWELL, GIANT_MORE, STAY, LEAVE, planEvents, RETIRED_ANIMALS, timeline,
  ROUND, FINALE, OPENING, WARM, HOVER, AWAY, APPROACH, COMFY, NEAR_X, MORE, PER_PLAYER, ALONE, LEAP, SWEEP, SWEEP_GAP } from '../src/games/pop-party/game.js';
import { pose } from '../src/tracking/pose.js';
import { layoutDocks } from '../src/games/hud.js';
import { ANIMALS } from '../src/games/pop-party-animals.js';

function onePlayer(hand = { x:-1, y:-1 }){
  pose.mouse.active = false;
  const p = pose.players[0];
  p.present = true;
  p.hands.left  = { x:hand.x, y:hand.y, vx:0, vy:0, speed:0 };
  p.hands.right = { x:-1, y:-1, vx:0, vy:0, speed:0 };
  pose.players[1].present = false;
}

/* A balloon parked at one spot: no rise, no wander. */
function parked(inst, x, y, r = 0.065){
  const b = inst._make(x);
  Object.assign(b, { by:y, rise:0, r, worth:1, kind:'normal', motion:'drift', dir:0, f:0, ph:0 });
  return b;
}

test('no black balloons: nothing spawned can cost the player', () => {
  const inst = popParty.create(1);
  const kinds = new Set();
  for (let i = 0; i < 3000; i++) kinds.add(inst._make().kind);
  assert.deepEqual([...kinds].sort(), ['normal', 'rainbow']);
  assert.equal(inst.hud().showLives, false);
});

test('balloons come in every size, and the small ones are worth more', () => {
  const inst = popParty.create(1);
  const seen = new Set();
  for (let i = 0; i < 3000; i++){
    const b = inst._make();
    const k = SIZES.findIndex(s => b.r >= s.r[0] && b.r <= s.r[1]);
    assert.ok(k >= 0, `radius ${b.r} is outside every size class`);
    seen.add(k);
    if (b.kind === 'normal') assert.equal(b.worth, SIZES[k].worth);
  }
  assert.equal(seen.size, SIZES.length, 'some size never spawned');
  assert.ok(SIZES[0].worth > SIZES[SIZES.length - 1].worth, 'the smallest should be worth the most');
});

test('balloons move in every pattern, not just straight up', () => {
  const inst = popParty.create(1);
  const seen = new Set();
  for (let i = 0; i < 3000; i++) seen.add(inst._make().motion);
  assert.deepEqual([...seen].sort(), Object.keys(MOTIONS).sort());

  /* And the patterns really differ: sample each one's sideways path. */
  const paths = Object.keys(MOTIONS).map(m => {
    const b = { f:2, ph:0, dir:1 };
    return Array.from({ length:8 }, (_, i) => MOTIONS[m].at(b, i * 0.4)[0].toFixed(3)).join();
  });
  assert.equal(new Set(paths).size, paths.length, 'two motions trace the same path');
});

test('a hand on a balloon pops it and scores', () => {
  onePlayer({ x:0.5, y:0.5 });
  const inst = popParty.create(1);
  inst.spawn = 99;
  inst.balloons.push(parked(inst, 0.5, 0.5));
  inst.step(1 / 60, 1920, 1080);
  assert.equal(inst.balloons.length, 0, 'balloon should have popped');
  assert.equal(inst.hud().score[0], 1);
});

test('a hand well away from a balloon leaves it alone', () => {
  onePlayer({ x:0.2, y:0.5 });
  const inst = popParty.create(1);
  inst.spawn = 99;
  inst.balloons.push(parked(inst, 0.5, 0.5));
  inst.step(1 / 60, 1920, 1080);
  assert.equal(inst.balloons.length, 1);
  assert.equal(inst.hud().score[0], 0);
});

test('a quick streak doubles the points from the fifth pop', () => {
  onePlayer();
  const inst = popParty.create(1);
  for (let i = 0; i < 6; i++) inst._hit(parked(inst, 0.5, 0.5), 0, 1920, 1080);
  assert.equal(inst.hud().score[0], 1 + 1 + 1 + 1 + 2 + 2);
});

test('a streak ends if you pause too long', () => {
  onePlayer();
  const inst = popParty.create(1);
  inst.spawn = 99;
  for (let i = 0; i < 4; i++) inst._hit(parked(inst, 0.5, 0.5), 0, 1920, 1080);
  for (let i = 0; i < 120; i++) inst.step(1 / 60, 1920, 1080);   /* two seconds */
  inst._hit(parked(inst, 0.5, 0.5), 0, 1920, 1080);
  assert.equal(inst.hud().score[0], 5, 'the fifth pop came after the streak ended');
});

test('the sky starts nearly empty and fills up as the round goes', () => {
  onePlayer();
  pose.players[0].present = false;      /* (it is the spawner's schedule: with somebody there, balloons wait for them and then leave faster) */
  const inst = popParty.create(1);
  inst.events = [];   /* a parade would hold regular spawns back on purpose */
  const count = () => inst.balloons.filter(b => !b.giant).length;
  let most = 0, seen = 0;
  /* (to just before the opening ends: the moment it does, a second comes) */
  for (let i = 0; i < OPENING * 60 - 2; i++){
    inst.step(1 / 60, 1920, 1080);
    most = Math.max(most, count()); seen += count() > 0;
  }
  assert.ok(most >= Math.ceil(3 * MORE * ALONE) && most <= Math.ceil(3 * MORE * ALONE) + 1, `the opening should show a few balloons, got ${most}`);   /* (MORE: the owner's 1.5x, 2026-12-08; ALONE: the sky a child alone has always had) */
  assert.ok(seen > OPENING * 60 * 0.9, 'and there should always be something to reach for');

  for (let i = 0; i < 25 * 60; i++) inst.step(1 / 60, 1920, 1080);   /* (a 90 s round: the sky fills over about 63 s now, so the middle is earlier) */
  const midway = count();
  for (let i = 0; i < (FINALE - OPENING - 25) * 60; i++) inst.step(1 / 60, 1920, 1080);
  const late = count();
  assert.ok(midway >= Math.round(5 * MORE * ALONE) && midway <= Math.round(11 * MORE * ALONE), `part-way in: ${midway} balloons`);
  assert.ok(late >= 12 * MORE * ALONE, `expected a crowded sky just before the storm, got ${late}`);
});

test('teeny balloons are a fifth of an ordinary one, and still catchable', () => {
  const mid = (s) => (s.r[0] + s.r[1]) / 2;
  const ratio = mid(SIZES[2]) / mid(SIZES[0]);
  assert.ok(ratio > 4.5 && ratio < 5.5, `teeny should be ~5x smaller, is ${ratio.toFixed(2)}x`);

  /* A hand 0.03 away misses an ordinary-sized hitbox for something this
     small, but a teeny balloon has to forgive it. */
  onePlayer({ x:0.5 + 0.03 * 1080 / 1920, y:0.5 });
  const inst = popParty.create(1);
  inst.spawn = 99;
  inst.balloons.push(parked(inst, 0.5, 0.5, 0.012));
  inst.step(1 / 60, 1920, 1080);
  assert.equal(inst.balloons.length, 0, 'teeny balloon should have popped');
});

test('every round brings one giant, at its scheduled time (it was two, each at a random moment, in a 2:00 round)', () => {
  onePlayer();
  const inst = popParty.create(1);
  const seen = [];
  for (let i = 0; i < ROUND * 60; i++){
    inst.step(1 / 60, 1920, 1080);
    for (const b of inst.balloons) if (b.giant && !seen.some(s => s.b === b)) seen.push({ b, t: inst.t });
  }
  const planned = SCHEDULE.filter(e => e.kind === 'giant');
  assert.equal(seen.length, planned.length, 'one giant a round');
  seen.forEach(({ t }, k) => assert.ok(Math.abs(t - planned[k].at) < 0.1, `giant ${k + 1} at ${t.toFixed(1)}s, scheduled for ${planned[k].at}s`));
  /* the same every round: only where it comes up varies */
  const plans = Array.from({ length: 200 }, () => planEvents().filter(e => e.kind === 'giant').map(e => e.at));
  assert.ok(plans.every(p => p.length === 1 && p[0] === planned[0].at));
});

test('slaps count while the giant rises, but it only pops once fully on screen', () => {
  onePlayer({ x:0.5, y:0.8 });
  const inst = popParty.create(1);
  inst.spawn = 99; inst.events = [];
  const g = inst._giant();
  Object.assign(g, { by:0.8, rise:0, f:0, ph:0 });   /* bottom half still below the screen */
  inst.balloons.push(g);
  const hand = pose.players[0].hands.left;
  for (let n = 0; n < GIANT_SLAPS + 4; n++){
    hand.x = -1; inst.step(1 / 60, 1920, 1080);
    hand.x = 0.5; inst.step(1 / 60, 1920, 1080);
  }
  assert.ok(!g.dead, 'should not pop while any of it is still below the screen');
  assert.equal(g.slaps, GIANT_SLAPS + 4, 'every slap should still count');

  g.by = 0.5;                                          /* now all of it is up */
  hand.x = -1; inst.step(1 / 60, 1920, 1080);
  hand.y = 0.5; hand.x = 0.5; inst.step(1 / 60, 1920, 1080);
  assert.ok(g.dead, 'the next slap once it is up should pop it');
});

test('once fully on screen, the giant slows down to hover', () => {
  const inst = popParty.create(1);
  inst.spawn = 99; inst.events = [];
  onePlayer();
  const g = inst._giant();
  Object.assign(g, { rise: 0.1, f: 0, ph: 0 });
  inst.balloons.push(g);
  g.by = 0.9; inst.step(1 / 60, 1920, 1080);
  let y0 = g.by; for (let i = 0; i < 60; i++) inst.step(1 / 60, 1920, 1080);
  const rising = y0 - g.by;
  g.by = 0.5; inst.step(1 / 60, 1920, 1080);
  y0 = g.by; for (let i = 0; i < 60; i++) inst.step(1 / 60, 1920, 1080);
  const hovering = y0 - g.by;
  assert.ok(hovering < rising * 0.6, `rose ${rising.toFixed(3)}/s below, ${hovering.toFixed(3)}/s once up`);
});

test('a giant nobody pops floats away GIANT_STAY seconds after it is fully up, and is gone before the next stage', () => {
  const inst = popParty.create(1);
  inst.spawn = 99; inst.events = [];
  onePlayer({ x: -1, y: -1 });
  const g = inst._giant();
  inst.balloons.push(g);
  let upAt = null, goneAt = null, t = 0;
  while (t < 40 && goneAt == null){
    inst.step(1 / 30, 1920, 1080); t += 1 / 30;
    if (upAt == null && inst._giantUp(g)) upAt = t;
    if (!inst.balloons.includes(g)) goneAt = t;
  }
  assert.ok(upAt != null, 'it should come fully up');
  assert.ok(goneAt != null, 'it should leave by itself');
  const stayed = goneAt - upAt;
  assert.ok(stayed >= GIANT_STAY && stayed < GIANT_STAY + 8, `fully up for ${stayed.toFixed(1)} s before it was gone`);
  assert.ok(goneAt < 30, `gone ${goneAt.toFixed(1)} s after it came in (it used to hang about for most of the round)`);
  assert.ok(!g.dead, 'it floats away; nobody popped it');
});

test('the giant covers about a quarter of a 16:9 screen', () => {
  /* 2.46 r² is the area of the balloon path; the screen is 16/9 in units of
     its own height squared. */
  const share = 2.458 * GIANT_R * GIANT_R / (16 / 9);
  assert.ok(share > 0.22 && share < 0.28, `giant covers ${(share * 100).toFixed(0)}% of the screen`);
});

test('popping the giant is worth a lot', () => {
  onePlayer();
  const inst = popParty.create(1);
  const g = inst._giant();
  inst._hit(g, 0, 1920, 1080);
  assert.equal(inst.hud().score[0], 25);
});

test('the giant takes separate slaps to pop, and a resting hand counts once', () => {
  onePlayer({ x:0.5, y:0.5 });
  const inst = popParty.create(1);
  inst.spawn = 99;
  const g = inst._giant();
  Object.assign(g, { by:0.5, rise:0, f:0, ph:0 });
  inst.balloons.push(g);

  for (let i = 0; i < 120; i++) inst.step(1 / 60, 1920, 1080);
  assert.equal(g.slaps, 1, 'a hand left resting on the giant should count once');

  const hand = pose.players[0].hands.left;
  for (let n = 2; n <= GIANT_SLAPS; n++){
    hand.x = -1; inst.step(1 / 60, 1920, 1080);      /* pull away */
    hand.x = 0.5; inst.step(1 / 60, 1920, 1080);     /* slap */
  }
  assert.ok(g.dead, `giant should pop on slap ${GIANT_SLAPS}`);
  assert.equal(inst.hud().score[0], 25);
});

test('with the mouse playing, one touch on the giant is one slap', () => {
  onePlayer({ x:0.5, y:0.5 });
  pose.players[0].hands.right = { x:0.5, y:0.5, vx:0, vy:0, speed:0 };
  pose.mouse.active = true;
  try {
    const inst = popParty.create(1);
    inst.spawn = 99;
    const g = inst._giant();
    Object.assign(g, { by:0.5, rise:0, f:0, ph:0 });
    inst.balloons.push(g);
    inst.step(1 / 60, 1920, 1080);
    assert.equal(g.slaps, 1);
  } finally { pose.mouse.active = false; }
});

/* ---------- events ---------- */

function quiet(){
  onePlayer();
  const inst = popParty.create(1);
  inst.events = []; inst.spawn = 99;
  return inst;
}
const run = (inst, secs) => { for (let i = 0; i < Math.round(secs * 60); i++) inst.step(1 / 60, 1920, 1080); };

test('popping the giant slows the world, but not the round clock', () => {
  const inst = quiet();
  pose.players[0].present = false;      /* (nobody's reach is slowing or speeding the balloon we time) */
  inst._hit(inst._giant(), 0, 1920, 1080);
  run(inst, 0.5);   /* let it ease in */

  const b = parked(inst, 0.5, 0.8); b.rise = 0.2; inst.balloons.push(b);
  const y0 = b.by, t0 = inst.t;
  run(inst, 1);
  const slowRise = y0 - b.by;
  assert.ok(Math.abs(inst.t - t0 - 1) < 1e-6, 'the round clock should keep real time');
  assert.ok(slowRise < 0.2 * SLOW * 1.4, `rose ${slowRise.toFixed(3)} in a slowed second`);

  run(inst, SLOW_SECS);
  const y1 = b.by;
  run(inst, 1);
  assert.ok(y1 - b.by > 0.2 * 0.95, 'speed should be back to normal afterwards');
});

test('the parade is a line of the three colours that marches across, not up', () => {
  const inst = quiet();
  inst._parade();
  const line = inst.balloons.filter(b => b.parade);
  assert.equal(line.length, PARADE_N);
  assert.ok(line.every(b => b.look && b.look.c >= 0 && b.look.c < 4), 'every parade balloon wears one of the four object colours (0111)');
  assert.deepEqual(new Set(line.map(b => b.look.c)).size, 3, 'the parade shows all three colours');

  run(inst, 4);
  const ys = line.map(b => b.y), xs = line.map(b => b.x);
  assert.ok(Math.max(...ys) - Math.min(...ys) < 0.12, 'the line should stay level, give or take its wave');
  assert.ok(xs.some(x => x > 0.2 && x < 0.8), 'the head of the parade should be on screen by now');

  run(inst, 20);
  assert.equal(inst.balloons.filter(b => b.parade).length, 0, 'the parade should have marched off');
  assert.equal(inst.parade.escaped, PARADE_N);
  assert.equal(inst.hud().score[0], 0);
});

test('popping the whole parade earns the bonus', () => {
  const inst = quiet();
  inst._parade();
  for (const b of inst.balloons.filter(b => b.parade)) inst._hit(b, 0, 1920, 1080);
  /* 12 pops at 2, the 5th to 9th doubled and the 10th onwards tripled by
     the streak, plus the bonus. */
  const expected = 2 * (4 + 5 * 2 + 3 * 3) + PARADE_BONUS;
  assert.equal(inst.hud().score[0], expected);
});

for (const kind of Object.keys(ANIMALS)){
  test(`the balloon ${kind} walks across, unannounced, and leaves if nobody catches it`, () => {
    const inst = quiet();
    inst._animal(kind);
    const x0 = inst.animal.x;
    run(inst, 3);
    assert.ok(inst.animal && Math.abs(inst.animal.x - x0) > 0.15, 'it should be on its way');
    run(inst, 25);
    assert.equal(inst.animal, null, 'it should have walked off');
    assert.equal(inst.hud().score[0], 0);
  });

  test(`touching the balloon ${kind} pops it, part by part`, () => {
    const inst = quiet();
    inst._animal(kind);
    inst.animal.x = 0.5; inst.animal.dir = 1;
    run(inst, 1 / 60);
    Object.assign(pose.players[0].hands.left, { x: inst.animal.x, y: inst.animal.y });
    run(inst, 1 / 60);
    assert.equal(inst.hud().score[0], ANIMAL_WORTH);
    run(inst, 1 / 60);
    assert.ok(inst.animal && inst.animal.popped >= 1 && inst.animal.popped <= 2,
      `the parts should pop in sequence, not all at once (popped ${inst.animal?.popped})`);
    run(inst, 2);
    assert.equal(inst.animal, null);
    assert.equal(inst.hud().score[0], ANIMAL_WORTH, 'it should only score once');
  });
}

test('a hand nowhere near a balloon animal leaves it alone', () => {
  const inst = quiet();
  inst._animal('giraffe');
  inst.animal.x = 0.5;
  Object.assign(pose.players[0].hands.left, { x: 0.1, y: 0.2 });
  run(inst, 0.5);
  assert.equal(inst.hud().score[0], 0);
});

test('the only words on screen are scores: nothing is announced in text', () => {
  onePlayer({ x: 0.5, y: 0.5 });
  const inst = popParty.create(1);
  inst.events = [{ kind:'parade', at:20, done:false }, { kind:'giant', at:35, done:false },
                 { kind:'dog', at:45, done:false }, { kind:'giraffe', at:55, done:false },
                 { kind:'elephant', at:68, done:false }];
  const texts = new Set();
  const realPop = inst.j.pop.bind(inst.j);
  inst.j.pop = (x, y, text, col) => { texts.add(text); realPop(x, y, text, col); };
  /* A hand sweeping the middle of the screen, so it pops plenty: streaks,
     the parade, the animals, the giant and its slow motion, then the storm. */
  const hand = pose.players[0].hands.left;
  for (let i = 0; i < ROUND * 60; i++){
    hand.x = 0.5 + Math.sin(i / 20) * 0.4; hand.y = 0.5 + Math.cos(i / 31) * 0.3;
    inst.step(1 / 60, 1920, 1080);
  }
  assert.ok(texts.size > 3, 'the round should have scored plenty');
  for (const t of texts) assert.match(t, /^\+\d+$/, `"${t}" is not one plain number: no maths in a pop-up`);
  assert.equal('banner' in inst, false, 'there is no banner to show');
});

test('a second animal waits for the first to leave', () => {
  const inst = quiet();
  inst.events = [{ kind:'dog', at:1, done:false }, { kind:'elephant', at:2, done:false }];
  run(inst, 2.5);
  assert.equal(inst.animal.kind, 'dog', 'the elephant should not replace the dog mid-walk');
  run(inst, 30);
  assert.ok(inst.events.every(e => e.done), 'the elephant should have had its turn once the dog left');
});

test('surprises are scheduled, not rolled: the same times every round, none in the warm-up (the first song section), never more than 15 s apart, and only the animals vary', () => {
  const kinds = {};
  for (let i = 0; i < 300; i++){
    const plan = planEvents();
    assert.deepEqual(plan.map(e => e.at), SCHEDULE.filter(e => e.kind !== 'storm').map(e => e.at), 'every surprise at its time, every round');
    for (const e of plan) kinds[e.kind] = (kinds[e.kind] || 0) + 1;
    const animals = plan.filter(e => ANIMALS[e.kind]).map(e => e.kind);
    assert.equal(new Set(animals).size, animals.length, 'two different animals in a round');
  }
  for (const k of Object.keys(ANIMALS)){
    if (RETIRED_ANIMALS.has(k)) assert.ok(!kinds[k], `${k} is retired and never comes (the owner, 2026-12-11)`);
    else assert.ok(kinds[k] > 50, `${k} turns up in some rounds (${kinds[k]})`);
  }
  const ts = [0, ...SCHEDULE.map(e => e.at), ROUND];
  assert.ok(SCHEDULE[0].at >= WARM, 'the warm-up (the song\'s first section, 14 s) is just balloons');
  for (let k = 1; k < ts.length; k++) assert.ok(ts[k] - ts[k - 1] <= 15, `${ts[k - 1]} to ${ts[k]} is over 15 s without a surprise`);
  assert.ok(SCHEDULE.some(e => e.kind === 'storm' && e.at === FINALE), 'the storm is the finale, in the last 15 s');
  assert.ok(FINALE >= ROUND - 15 && FINALE < ROUND, 'the storm is in the last 15 s (the song\'s last section: 12 s)');
  /* the sky's own pattern has no animal in the storm's first moments to crowd the parade, and animals keep a whole walk apart */
  const walk = SCHEDULE.filter(e => e.kind === 'animal').map(e => e.at);
  for (let k = 1; k < walk.length; k++) assert.ok(walk[k] - walk[k - 1] >= 30, 'an animal has left before the next one comes');
});

test('the timeline is made from the schedule the game runs: zones, beats, cues, and surprises', () => {
  const tl = popParty.timeline();
  assert.deepEqual(tl, timeline());
  assert.equal(tl.secs, ROUND); assert.equal(tl.short, true);
  assert.deepEqual(tl.zones.map(z => z.id), ZONES.map(z => z.id));
  assert.deepEqual(tl.moments.filter(m => m.kind === 'surprise').map(m => m.t), SCHEDULE.map(e => e.at));
  assert.deepEqual(tl.moments.filter(m => m.kind === 'action').map(m => m.t), BEATS);
  assert.deepEqual(tl.cues.map(c => c.t), BEATS.map(t => t - BEAT.lead));
  assert.deepEqual(tl.moves, { main: 'reach', extra: [] });
  /* what the game does is what it says: the beat balloons come up on the cues, and the events are the surprises */
  const inst = popParty.create(1);
  assert.deepEqual(inst.beats, tl.cues.map(c => c.t));
  assert.equal(inst.events.length, SCHEDULE.length - 1, 'every scheduled surprise but the storm (which is the step itself) is an event');
});

test('a beat brings a fresh ordinary balloon up on its cue', () => {
  onePlayer();
  const inst = popParty.create(1);
  inst.events = [];
  pose.players[0].present = false;
  inst.beats = [1];
  inst.spawn = 99;
  const before = () => inst.balloons.length;
  run(inst, 0.5); const n0 = before();
  run(inst, 0.7);
  assert.equal(before(), n0 + 1, 'one balloon came up when the beat was due');
  const b = inst.balloons[inst.balloons.length - 1];
  assert.ok(b.r >= SIZES[2].r[0] * 0.9 && b.kind === 'normal', 'an ordinary one, never a teeny one');
});

test('the scheduled rainbow balloon is a rainbow, easy to catch, worth five', () => {
  const inst = popParty.create(1);
  inst.events = [{ kind: 'rainbow', at: 1, done: false }];
  inst.spawn = 99; inst.beats = [];
  run(inst, 1.2);
  const r = inst.balloons.find(b => b.kind === 'rainbow' && b.worth === 5 && b.r >= 0.06);
  assert.ok(r, 'a rainbow balloon is up');
});

test('a planned surprise actually happens on time', () => {
  const inst = quiet();
  inst.events = [{ kind:'parade', at:1, done:false }, { kind:'dog', at:2, done:false }];
  run(inst, 0.9);
  assert.equal(inst.balloons.filter(b => b.parade).length, 0);
  run(inst, 0.2);
  assert.equal(inst.balloons.filter(b => b.parade).length, PARADE_N);
  assert.equal(inst.animal, null);
  run(inst, 1);
  assert.ok(inst.animal && inst.animal.kind === 'dog', 'the dog should have arrived');
});

test('the opening never sends a bunch, even when the dice say so', () => {
  onePlayer();
  const real = Math.random;
  /* Low enough that every chance roll - including the bunch - comes up yes. */
  Math.random = () => 0.05;
  try {
    const inst = popParty.create(1);
    inst.events = [];
    let most = 0;
    for (let i = 0; i < OPENING * 60 - 2; i++){
      inst.step(1 / 60, 1920, 1080);
      most = Math.max(most, inst.balloons.filter(b => !b.giant).length);
    }
    assert.equal(most, Math.ceil(3 * MORE * ALONE), 'just the few at the start, no bunch');
  } finally { Math.random = real; }
});

/* ---------- no bouquet (0088) ---------- */

function twoPlayers(){
  pose.mouse.active = false;
  for (let i = 0; i < 2; i++){
    const p = pose.players[i];
    p.present = true; p.lm = null;
    p.hands.left  = { x: i ? 0.65 : 0.25, y: 0.6, vx: 0, vy: 0, speed: 0 };
    p.hands.right = { x: i ? 0.75 : 0.35, y: 0.5, vx: 0, vy: 0, speed: 0 };
  }
}

test('Pop Party has no bouquet outro: a bunch\'s size would give the winner away (0088); Finished! and its burst are its moment', () => {
  twoPlayers();
  const inst = popParty.create(2);
  assert.equal(typeof inst.outro, 'undefined', 'the shell goes straight from the hold to the results stage');
  assert.equal(typeof inst.finish, 'function'); assert.equal(typeof inst.holdStep, 'function');
    /* the balloons popped are not kept for a bunch */
  for (let i = 0; i < 5; i++) inst._hit(parked(inst, 0.5, 0.5), 0, 1920, 1080);
  assert.equal(inst.popped, undefined);
  assert.equal(inst.out, undefined);
});

test('Pop Party shows no per-player numbers with company, and keeps a lone child\'s (0088)', () => {
  twoPlayers();
  const inst = popParty.create(2);
  for (let i = 0; i < 5; i++) inst._hit(parked(inst, 0.5, 0.5), 0, 1920, 1080);
  const spec = inst.hud();
  assert.ok(spec.score[0] > 0, 'the game still counts');
  const both = layoutDocks(1920, 1080, spec, { players: [0, 1] }).filter(p => p.kind === 'score');
  assert.equal(both.length, 2, 'the face pills stay');
  assert.ok(both.every(p => p.style === 'faces'), 'faces only');
  const alone = layoutDocks(1920, 1080, spec, { players: [0] }).filter(p => p.kind === 'score');
  assert.equal(alone[0].style, 'face');
});

test('the giant carries no number', () => {
  const inst = popParty.create(1);
  const g = inst._giant(); g.x = 0.5; g.y = 0.5; g.slaps = 3;
  const texts = [];
  const c = new Proxy({}, {
    get(t, k){
      if (k in t) return t[k];
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop(){} });
      if (k === 'fillText' || k === 'strokeText') return (txt) => texts.push(txt);
      return () => {};
    },
    set(t, k, v){ t[k] = v; return true; }
  });
  inst._balloon(c, g, 1920, 1080);
  assert.deepEqual(texts, []);
});

test('90-second rounds, each player\'s score as a number on screen, and no pausing by raising both hands', () => {
  assert.equal(ROUND, 90);
  const inst = popParty.create(2);
  /* (it was faces only, no numbers; the owner asked for a numbered score, 2026-12-01) */
  assert.ok(!inst.hud().hideScore, 'the scores show');
  assert.equal(inst.hud().scoreStyle, 'face', 'face and number');
  assert.equal(inst.hud().score, inst.score);
  assert.equal(inst.pausable(), false);
  for (const e of SCHEDULE) assert.ok(e.at >= WARM && e.at <= FINALE + 10, `${e.kind} at ${e.at} fits inside the round`);
});

test('the breeze is light and uneven: small, never a steady sweep', () => {
  const inst = popParty.create(1);
  let lo = 1, hi = -1, flips = 0, prev = 0;
  for (let t = 0; t < ROUND; t += 0.1){
    const w = inst._breeze(t); lo = Math.min(lo, w); hi = Math.max(hi, w);
    const d = Math.sign(w - prev); if (d && prev && d !== Math.sign(prev - (inst._breeze(t - 0.2)))) flips++; prev = w;
  }
  assert.ok(Math.max(Math.abs(lo), Math.abs(hi)) <= 0.0075, 'weak');
  assert.ok(flips < 60, 'slow waves, not a quick back and forth');
  const a = popParty.create(1), b = popParty.create(1);
  assert.notEqual(a._breeze(20), b._breeze(20), 'different every round');
});

/* ---------- one sky, within everyone's reach ---------- */
/* player i is a body of this size standing here, hands out of the way (a child: shoulders at 0.62, about 0.5 reach; a grown-up: 0.33, 0.12) */
const BODY = { child: { y: 0.70, scale: 0.357 }, adult: { y: 0.451, scale: 0.595 } };
function standing(...who){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const w = who[i];
    p.present = !!w; p.lm = null;
    if (w){ p.centre = { x: w.x, y: BODY[w.kind].y }; p.scale = BODY[w.kind].scale; }
    p.hands.left = { x: -1, y: -1, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: -1, y: -1, vx: 0, vy: 0, speed: 0 };
  });
}
/* a game with nothing in it but what we put there */
function bare(n){ const inst = popParty.create(n); inst.events = []; inst.spawn = 99; return inst; }
/* a balloon at (x, y), rising at its own pace 0.2, level otherwise */
function floating(inst, x, y){ const b = parked(inst, x, y); b.rise = 0.2; inst.balloons.push(b); return b; }
/* how fast it would rise there, as a share of its own pace (set its place first: the rise is worked out from where it is) */
function pace(inst, b){ inst.step(1 / 60, 1920, 1080); return inst._rise(b); }

test('a balloon slows to a hover in its nearest player\'s reach, speeds to it from below, and is off once above them all', () => {
  standing({ kind: 'child', x: 0.5 });
  const inst = bare(1);
  run(inst, 0.5);                       /* (their reach is known) */
  const r = inst.reach[0];
  assert.ok(r.top > 0.4 && r.top < 0.6, `a child reaches up to about the middle: ${r.top}`);
  assert.equal(pace(inst, floating(inst, 0.5, r.at(COMFY / 2))), HOVER, 'hovering in reach');
  assert.equal(pace(inst, floating(inst, 0.5, 0.97)), APPROACH, 'coming up to them at speed');
  assert.equal(pace(inst, floating(inst, 0.5, r.top - 0.2)), AWAY, 'gone over their heads');
  /* and the balloons really do rise at that pace */
  const b = floating(inst, 0.5, r.at(0.3)), y0 = b.by;
  run(inst, 1);
  assert.ok(y0 - b.by < 0.2 * HOVER * 1.5, `it hovers: rose ${(y0 - b.by).toFixed(3)} in a second`);
  /* nobody there: the sky is as it was */
  standing();
  assert.equal(pace(inst, floating(inst, 0.5, 0.5)), 1, 'no players, no change');
});

test('it waits for the player it is nearest: a tall one\'s balloons are not held at a short one\'s height', () => {
  standing({ kind: 'adult', x: 0.2 }, { kind: 'child', x: 0.8 });
  const inst = bare(2);
  run(inst, 0.5);
  const [a, c] = inst.reach;
  assert.ok(a.top < c.top - 0.25);
  assert.ok(pace(inst, floating(inst, 0.2, c.at(0.4))) > HOVER * 2, 'at the child\'s height by the grown-up it is on its way up to them');
  assert.equal(pace(inst, floating(inst, 0.8, c.at(0.4))), HOVER, 'by the child it hovers');
  assert.equal(pace(inst, floating(inst, 0.2, a.at(0.2))), HOVER, 'and high up by the grown-up it hovers');
});

test('every balloon spends most of its rise where someone can reach it: a child alone, a grown-up alone, and a family', () => {
  for (const who of [[{ kind: 'child', x: 0.5 }], [{ kind: 'adult', x: 0.5 }], [{ kind: 'adult', x: 0.2 }, { kind: 'child', x: 0.4 }, { kind: 'child', x: 0.6 }, { kind: 'adult', x: 0.8 }]]){
    standing(...who);
    const inst = bare(who.length);
    inst.spawn = 0;
    run(inst, 0.3);
    let life = 0, high = 0, seen = new Set();
    for (let k = 0; k < 60 * 90; k++){
      inst.step(1 / 60, 1920, 1080);
      inst.spawn = Math.min(inst.spawn, 0.2);
      const tallest = Math.min(...inst.reach.slice(0, who.length).map(r => r.top));
      for (const b of inst.balloons){
        if (b.giant || b.parade || b.y > 1) continue;
        life++;
        if (b.y < tallest - 0.02) high++;
        seen.add(b);
      }
    }
    assert.ok(seen.size > 40, `plenty of balloons: ${seen.size}`);
    assert.ok(high / life < 0.2, `${who.length} players: ${(100 * high / life).toFixed(1)}% of balloon time above everyone's reach`);
  }
});

test('new balloons come up by the players, and by whoever has popped the fewest', () => {
  standing({ kind: 'adult', x: 0.2 }, { kind: 'child', x: 0.8 });
  const inst = bare(2);
  run(inst, 0.5);
  inst.score[0] = 0; inst.score[1] = 200;
  let near0 = 0, near1 = 0, n = 2000;
  for (let k = 0; k < n; k++){ const x = inst._lane(); if (Math.abs(x - 0.2) < NEAR_X) near0++; if (Math.abs(x - 0.8) < NEAR_X) near1++; }
  assert.ok(near0 + near1 > n * 0.8, 'mostly by somebody');
  assert.ok(near0 > near1 * 2, `more by the one who is behind: ${near0} vs ${near1}`);
  /* the parade marches at a height both can reach */
  inst._parade();
  const y = inst.balloons.find(b => b.parade).by;
  assert.ok(inst.reach.every(r => r.has(y)), `parade at ${y.toFixed(2)}`);
});

test('more players, more balloons: the people the camera sees count, a half more for each after the first; one alone keeps the sky they had', () => {
  /* (the room is made for four, as the shell does; what counts is how many of them the camera sees) */
  const at = (n, t) => { pose.players.forEach((p, i) => { p.present = i < n; }); const inst = popParty.create(4); inst.t = t; return inst.target(); };
  for (const t of [1, 40, FINALE + 1]){
    const one = at(1, t);
    for (let n = 2; n <= 4; n++) assert.ok(Math.abs(at(n, t) - one * (ALONE + PER_PLAYER * (n - 1)) / ALONE) < 1e-9, `${n} players at ${t} s`);
  }
  assert.ok(Math.abs(at(1, FINALE + 1) - 24 * MORE * ALONE) < 1e-9, 'a child alone keeps the sky they had');
  assert.equal(at(0, FINALE + 1), at(1, FINALE + 1), 'nobody seen counts as one');
});

/* The playtest of 2026-12-16 (the owner's yes): the giant shows each slap, bursts by itself once it is up if it was slapped enough on the way,
   and an ordinary pop no longer floats a number (only the special balloons do). */
test('the giant swells with every slap, up to GIANT_SLAPS', () => {
  const inst = popParty.create(1);
  const g = inst._giant();
  assert.equal(inst._swell(g), 1);
  g.slaps = 3; assert.ok(Math.abs(inst._swell(g) - (1 + 3 * GIANT_SWELL)) < 1e-9);
  g.slaps = GIANT_SLAPS + 5; assert.ok(Math.abs(inst._swell(g) - (1 + GIANT_SLAPS * GIANT_SWELL)) < 1e-9, 'no bigger past the last slap');
  assert.equal(inst._swell(inst._make()), 1, 'nothing swells before it is hit');
});

test('a giant slapped enough on its way up bursts the moment it is all on screen, for whoever slapped it last', () => {
  onePlayer();
  const inst = popParty.create(2);
  inst.spawn = 99; inst.events = []; inst.beats = [];
  const g = inst._giant();
  Object.assign(g, { by: 0.8, rise: 0, f: 0, ph: 0, slaps: GIANT_SLAPS, by_: 1 });
  inst.balloons.push(g);
  inst.step(1 / 60, 1920, 1080);
  assert.ok(!g.dead, 'not while any of it is below the screen');
  g.by = 0.5;
  inst.step(1 / 60, 1920, 1080); inst.step(1 / 60, 1920, 1080);   /* (it is seen at its new height on the step after) */
  assert.ok(g.dead, 'bursts once up, with no further slap');
  assert.ok(inst.score[1] >= g.worth, 'the points go to the last slapper');
});

test('an ordinary pop floats no number; a rainbow, a teeny one and the giant do', () => {
  onePlayer();
  const inst = popParty.create(1);
  const pops = () => inst.j.pops.length;
  inst._hit(parked(inst, 0.5, 0.5), 0, 1920, 1080);
  inst._hit(parked(inst, 0.5, 0.5), 0, 1920, 1080);
  assert.equal(pops(), 0, 'no +1 / +3 for ordinary balloons');
  const rb = parked(inst, 0.5, 0.5); rb.kind = 'rainbow'; rb.worth = 5;
  inst._hit(rb, 0, 1920, 1080);
  assert.equal(pops(), 1, 'the rainbow balloon shows its points');
  const teeny = parked(inst, 0.5, 0.5, 0.012); teeny.worth = SIZES[0].worth;
  inst._hit(teeny, 0, 1920, 1080);
  assert.equal(pops(), 2, 'the teeny one shows its points');
  inst._hit(inst._giant(), 0, 1920, 1080);
  assert.equal(pops(), 3, 'the giant shows its points');
});

/* a round with these balloons only, and player one's left hand moved to each place in turn, a frame apart */
function swipe(places, balloons){
  onePlayer(places[0]);
  const inst = popParty.create(1);
  inst.spawn = 99; inst.events = []; inst.beats = [];
  inst.balloons.push(...balloons.map(([x, y]) => parked(inst, x, y, 0.04)));
  for (const at of places){ Object.assign(pose.players[0].hands.left, at); inst.step(1 / 30, 1920, 1080); }
  return inst;
}

test('a quick hand slices what is on its way, even between two frames; a slow one pops it whole, for the same points', () => {
  const fast = swipe([{ x:0.42, y:0.5 }, { x:0.58, y:0.5 }], [[0.5, 0.5]]);
  assert.equal(fast.balloons.length, 0, 'the hand went past it between two frames');
  assert.equal(fast.fx.filter(f => f.k === 'half').length, 2, 'cut in two');
  const slow = swipe([{ x:0.44, y:0.5 }, { x:0.45, y:0.5 }, { x:0.46, y:0.5 }, { x:0.47, y:0.5 }, { x:0.48, y:0.5 }], [[0.5, 0.5]]);
  assert.equal(slow.balloons.length, 0);
  assert.equal(slow.fx.filter(f => f.k === 'half').length, 0, 'popped, not cut');
  assert.equal(fast.score[0], slow.score[0]);
});

test('a hand the camera finds again far away has not swiped across the sky', () => {
  const x = 0.2 + (LEAP + 0.1) * 9 / 16 * 2;
  assert.equal(swipe([{ x:0.2, y:0.5 }, { x, y:0.5 }], [[(0.2 + x) / 2, 0.5]]).balloons.length, 1);
});

test('three balloons in one swipe earn a point more each, once; two earn nothing more', () => {
  const run = (n) => {
    const still = Array.from({ length: Math.ceil(SWEEP_GAP * 30) + 3 }, () => ({ x:0.62, y:0.5 }));
    return swipe([{ x:0.3, y:0.5 }, { x:0.46, y:0.5 }, { x:0.62, y:0.5 }, ...still], [0.36, 0.45, 0.54].slice(0, n).map(x => [x, 0.5])).score[0];
  };
  assert.equal(run(SWEEP), SWEEP * 2);
  assert.equal(run(2), 2);
});

/* Harder (the owner, 2026-12-29, 0271): "hard to pop multiple at a time, make the big balloons harder to pop and then can float away without being popped" */
test('a big balloon takes BIG_HITS separate hits, swelling and knocked away by each; an ordinary one pops at once', () => {
  onePlayer({ x: -1, y: -1 });
  const inst = popParty.create(1), hand = pose.players[0].hands.left;
  inst.spawn = 99; inst.events = []; inst.beats = [];
  const b = parked(inst, 0.5, 0.5, SIZES[3].r[0]); b.worth = SIZES[3].worth;
  inst.balloons.push(b);
  inst.step(1 / 60, 1920, 1080);
  for (let n = 1; n <= BIG_HITS; n++){
    assert.equal(b.slaps, n - 1); assert.ok(!b.dead);
    Object.assign(hand, { x: b.x - 0.02, y: b.y }); inst.step(1 / 60, 1920, 1080);
    if (n === BIG_HITS) break;
    assert.ok(Math.abs(inst._swell(b) - (1 + n * BIG_SWELL)) < 1e-9);
    const x = b.x; inst.step(1 / 60, 1920, 1080);
    assert.equal(b.slaps, n, 'a hand left on it counts once');
    assert.ok(b.x > x, 'knocked away from the hand');
    hand.x = -1; inst.step(1 / 60, 1920, 1080);
  }
  assert.ok(b.dead);
  assert.equal(inst.score[0], SIZES[3].worth);
});

test('a balloon nobody pops waits a few seconds in reach, then floats up and away', () => {
  standing({ kind: 'child', x: 0.5 });
  const inst = bare(1);
  run(inst, 0.5);
  const b = floating(inst, 0.5, inst.reach[0].at(COMFY / 2)); b.rise = 0.02;
  run(inst, STAY - 1);
  assert.equal(inst._rise(b), HOVER);
  run(inst, 1.5);
  assert.equal(inst._rise(b), LEAVE);
  run(inst, 40);
  assert.ok(!b.dead && !inst.balloons.includes(b), 'gone, and nobody popped it');
});

test('a pop blows the balloons next to it away', () => {
  onePlayer({ x: 0.4, y: 0.5 });
  const inst = popParty.create(1);
  inst.spawn = 99; inst.events = []; inst.beats = [];
  const far = parked(inst, 0.48, 0.5, 0.04);
  inst.balloons.push(parked(inst, 0.4, 0.5, 0.04), far);
  run(inst, 0.5);
  assert.ok(!far.dead && far.x > 0.52, `blown to ${far.x.toFixed(2)}`);
});

test('the giant is tougher for each player after the first', () => {
  const need = (n) => { pose.players.forEach((p, i) => { p.present = i < n; }); return popParty.create(4)._giant().need; };
  assert.equal(need(1), GIANT_SLAPS); assert.equal(need(4), GIANT_SLAPS + 3 * GIANT_MORE);
});
