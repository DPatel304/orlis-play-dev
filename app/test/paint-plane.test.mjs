/* Cosmic Cubo and the Scroll type (0121, 0124, 0126): the plane follows its child, small paint drops burst the grey gloom into colour for the child
   whose drop it was, the ground brightens as the gloom is cleared, a grey blob or a grey thing pops the plane and it comes back (fire back), gifts, the Rainbow Burst charges from landed paint only
   and fires on arms up, the Big Balloon always wakes in time and then floats away, each child keeps their own score, a 3:00 round with no clock and
   few words meets the pacing rules, and every stage draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import { L } from '../src/tracking/pose-shared.js';
import game, { SPEC, ROUND, BOSS_AT, LEAVE_AT, KINDS, SHOT_R, MID_AT } from '../src/games/paint-plane/game.js';
import { nightSky } from '../src/games/paint-plane/space.js';
import { POD, FIRE, SEEN, shapeOf, superAsks, leanAmount } from '../src/games/types/scroll.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, A = W / H;
/* a body standing at picture x, arms down or both up over the head */
function bodyAt(x, up = false){
  const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 0 }));
  const set = (i, dx, y) => { lm[i] = { x: x + dx, y, v: 1 }; };
  set(L.NOSE, 0, 0.3); set(L.L_SHOULDER, -0.05, 0.42); set(L.R_SHOULDER, 0.05, 0.42); set(L.L_HIP, -0.035, 0.66); set(L.R_HIP, 0.035, 0.66);
  set(L.L_ELBOW, -0.07, up ? 0.3 : 0.52); set(L.R_ELBOW, 0.07, up ? 0.3 : 0.52); set(L.L_WRIST, -0.07, up ? 0.15 : 0.62); set(L.R_WRIST, 0.07, up ? 0.15 : 0.62);
  set(L.L_KNEE, -0.035, 0.8); set(L.R_KNEE, 0.035, 0.8);
  return lm;
}
function players(xs, ups = []){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = xs[i];
    p.present = x != null; if (x == null) return;
    p.lm = bodyAt(x, !!ups[i]); p.centre = { x, y: 0.5 }; p.scale = 0.3;
    p.hands.left = { x: x - 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 };
  });
}
/* every present body leans: the shoulders move d across the picture, the hips stay */
function leanAll(d){ pose.players.forEach(p => { if (!p.present) return; for (const k of [L.L_SHOULDER, L.R_SHOULDER, L.NOSE, L.L_ELBOW, L.R_ELBOW, L.L_WRIST, L.R_WRIST]) p.lm[k] = { ...p.lm[k], x: p.lm[k].x + d }; }); }
const run = (g, secs) => { for (let t = 0; t < secs; t += DT) g.step(DT, W, H); };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
/* a fresh game with the beats, gifts and surprises turned off, for one thing at a time */
function quiet(n){ const g = game.create(n); g.beats = []; g.fired = new Set([...SPEC.gifts.map((_, i) => 'g' + i), ...SPEC.surprises.map((_, i) => 's' + i), ...SPEC.words.map((_, i) => 'w' + i)]); g.celebrated = 0; return g; }

test('it is a Labs game, not on Home yet, whole-body, with its own name', () => {
  assert.ok(GAMES.some(g => g.id === 'paint-plane'));   /* (on Home since 2026-12-16) */
  assert.ok(!/!/.test(game.name), 'a game name has no "!" (0092)');
  assert.equal(game.noHands, true, 'nothing is touched: no hand orbs (0110)');
  assert.deepEqual(game.moves, ['lean', 'reach']);
});

test('the planes are 0.85 of the type\'s pods (0212) and fly low at the bottom of the screen (owner)', () => {
  const g = game.create(4);
  assert.equal(g.pod.y, 0.85); assert.ok(g.pod.y > POD.y);
  for (let n = 0; n < 4; n++) assert.ok(Math.abs(SPEC.pod.k[n] - POD.k[n] * 0.85) < 1e-9, '0.85: ' + n);
  assert.ok(g.pod.y * H + g.podK() * H * 0.8 * 0.75 < H, 'the tail stays on screen');
});

test('lean to steer (owner): leaning glides the plane that way, standing upright it stays, and stepping sideways alone does not steer', () => {
  assert.deepEqual(game.moves, ['lean', 'reach']);
  assert.equal(game.timeline().moves.main, 'lean');
  players([0.5]);
  const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */
  run(g, 1);
  assert.equal(g.needs(0), 'lean'); assert.equal(g.howTo().move, 'lean'); assert.match(g.howTo().text, /Lean/);
  const x0 = g.pods[0].x;
  players([0.6]); run(g, 1);
  assert.ok(Math.abs(g.pods[0].x - x0) < 0.02, 'a step is not a lean: ' + g.pods[0].x);
  /* a real child's lean on the TV: about 12 degrees of torso tilt, the shoulders 0.03 of the picture's width over the hips (0.3 body widths) */
  leanAll(0.03); run(g, 1);
  assert.ok(g.pods[0].x > x0 + 0.2, 'an ordinary lean to the picture\'s right glides right: ' + g.pods[0].x);
  const x1 = g.pods[0].x; players([0.6]); run(g, 1);
  assert.ok(Math.abs(g.pods[0].x - x1) < 0.06, 'upright: it stays');
  leanAll(-0.03); run(g, 3);
  assert.ok(g.pods[0].x < 0.15, 'and back the other way, to the edge: ' + g.pods[0].x);
});

test('two planes never sit on top of each other, not even both steered into the same edge (the audit, 2026-12-22)', () => {
  const g = game.create(2);
  players([0.5, 0.5]); run(g, 0.2);
  g.pods[0].want = g.pods[1].want = 0.92;
  run(g, 2);
  assert.ok(Math.abs(g.pods[0].x - g.pods[1].x) >= POD.apart - 0.01, `${g.pods[0].x} ${g.pods[1].x}`);
  /* a wobble does not make them swap places back and forth */
  g.pods[0].want = g.pods[1].want = 0.5; run(g, 1);
  const left = g.pods[0].x < g.pods[1].x;
  for (let k = 0; k < 60; k++){ g.pods[0].want = 0.5 + (k % 2 ? 0.01 : -0.01); g.pods[1].want = 0.5; g.step(DT, W, H); assert.equal(g.pods[0].x < g.pods[1].x, left); }
  /* but one steered well past the other gets by */
  g.pods[left ? 0 : 1].want = 0.8; run(g, 1);
  assert.equal(g.pods[0].x < g.pods[1].x, !left);
});

test('lean on the TV (owner: "not working at all"): a gentle lean already moves the plane, a wobble standing still does not, and hips out of view still steer', () => {
  assert.ok(leanAmount(0.25) > 0.4, 'a 10-degree lean is about half speed');
  assert.equal(leanAmount(0.08), 0, 'standing wobble is nothing');
  players([0.5]);
  const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */ run(g, 1);
  /* gentle: 0.02 of the picture (0.2 body widths, about 8 degrees) */
  let x0 = g.pods[0].x; leanAll(0.02); run(g, 1);
  assert.ok(g.pods[0].x > x0 + 0.08, 'a gentle lean moves it: ' + g.pods[0].x);
  /* a jittery but upright child for 3 s stays put */
  players([0.5]); run(g, 0.5); x0 = g.pods[0].x;
  for (let t = 0; t < 3; t += DT){ players([0.5]); leanAll(Math.sin(t * 40) * 0.004); g.step(DT, W, H); }
  assert.ok(Math.abs(g.pods[0].x - x0) < 0.03, 'standing upright with tracking jitter: ' + g.pods[0].x);
  /* the hips drop out of view (a child close to the TV): leaning still steers */
  const hide = () => pose.players.forEach(p => { if (p.present) for (const k of [L.L_HIP, L.R_HIP]) p.lm[k] = { ...p.lm[k], v: 0.1 }; });
  players([0.5]); hide(); run(g, 0.5); x0 = g.pods[0].x;
  players([0.5]); leanAll(-0.03); hide(); run(g, 1);
  assert.ok(g.pods[0].x < x0 - 0.15, 'hips unseen, leaning left still glides left: ' + g.pods[0].x);
});

test('lean on the TV, again (owner: "lean to steer doesn\'t seem to work at all"): a lean steers even when the camera never sees the hips, or drags its hip guess along with the shoulders; level shoulders and a step do not', () => {
  /* a real lean of about 12 degrees: the shoulder line tilts (tan 12 = 0.21 of its run) and the shoulders move toward the lean */
  const lean12 = (dir, hipsToo) => pose.players.forEach(p => {
    if (!p.present) return;
    const run = 0.1 * 9 / 16, dy = 0.21 * run * 16 / 9 / 2;     /* the shoulders are 0.1 of the width apart */
    const lo = dir > 0 ? L.R_SHOULDER : L.L_SHOULDER, hi = dir > 0 ? L.L_SHOULDER : L.R_SHOULDER;
    p.lm[lo] = { ...p.lm[lo], y: p.lm[lo].y + dy }; p.lm[hi] = { ...p.lm[hi], y: p.lm[hi].y - dy };
    for (const k of [L.L_SHOULDER, L.R_SHOULDER, L.NOSE, ...(hipsToo ? [L.L_HIP, L.R_HIP] : [])]) p.lm[k] = { ...p.lm[k], x: p.lm[k].x + dir * 0.03 };
  });
  const noHips = () => pose.players.forEach(p => { if (p.present) for (const k of [L.L_HIP, L.R_HIP]) p.lm[k] = { ...p.lm[k], v: 0.05 }; });
  /* the hips never seen, from the very start */
  players([0.5]); noHips();
  let g = quiet(1); for (let t = 0; t < 1; t += DT){ players([0.5]); noHips(); g.step(DT, W, H); }
  let x0 = g.pods[0].x;
  for (let t = 0; t < 1; t += DT){ players([0.5]); noHips(); lean12(1, false); g.step(DT, W, H); }
  assert.ok(g.pods[0].x > x0 + 0.15, 'no hips ever seen, a lean to the right still glides right: ' + g.pods[0].x);
  /* the hip guess follows the shoulders (no shoulders-over-hips at all): the tilt of the shoulders still steers, both ways */
  players([0.5]); g = quiet(1); run(g, 1); x0 = g.pods[0].x;
  for (let t = 0; t < 1; t += DT){ players([0.5]); lean12(-1, true); g.step(DT, W, H); }
  assert.ok(g.pods[0].x < x0 - 0.15, 'hips dragged along, a lean to the left still glides left: ' + g.pods[0].x);
  /* level shoulders, standing still or stepping: nothing */
  players([0.5]); run(g, 0.5); x0 = g.pods[0].x; players([0.62]); run(g, 1.5);
  assert.ok(Math.abs(g.pods[0].x - x0) < 0.03, 'a step with level shoulders is not a lean: ' + g.pods[0].x);
});

test('small paint drops (owner: more challenging) pop a jellyfish for the child whose dot it was: a splat, and it is gone (owner: enemies die and disappear)', () => {
  assert.ok(SHOT_R < FIRE.r * 0.7, 'smaller than the type\'s stars');
  players([0.3, 0.7]);
  const g = quiet(2);
  run(g, 0.5);
  g._thing('mini', g.pods[1].x, g.t + 0.6, 0, KINDS.mini, null, 'still');
  const b = g.things[g.things.length - 1];
  for (let t = 0; t < 1.6 && !b.done; t += DT) g.step(DT, W, H);
  assert.ok(g.pops.some(p => p.seat === 1), 'a splat of the painter\'s colour');
  run(g, 0.3);
  assert.equal(g.score[1], KINDS.mini.pts); assert.equal(g.score[0], 0);
  assert.equal(b.done, true); assert.equal(b.by, 1); assert.ok(!g.things.includes(b), 'gone');
});

test('a painted thing is not hit again: paint flies on over it', () => {
  players([0.5]);
  const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */
  run(g, 0.5);
  g._thing('alien', g.pods[0].x, g.t + 0.6, 0, KINDS.alien, null, 'still');
  run(g, 3);
  assert.equal(g.score[0], KINDS.alien.pts, 'counted once');
});

test('a chunky alien takes three dots, then pops and is gone', () => {
  players([0.5]);
  const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */
  run(g, 0.5);
  g._thing('chunky', g.pods[0].x, g.t + 0.6, 0, KINDS.chunky, null, 'still');
  const cl = g.things[g.things.length - 1];
  run(g, 3);
  assert.equal(cl.done, true); assert.equal(cl.lastSeat, 0); assert.ok(!g.things.includes(cl), 'gone');
  assert.equal(g.score[0], KINDS.chunky.pts);
});

test('fire back (owner): a grey blob pops the plane into confetti; it is back 2 s later with its score, charge and triple paint kept, blinking safe for a moment', () => {
  players([0.5]);
  const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */
  run(g, 0.5);
  g.score[0] = 7; g.pods[0].triple = 5; g.pods[0].charge = 0.5;
  g.drops.push({ x: g.pods[0].x, y: g.pod.y - 0.1, r: 0.022, vy: 0.3, vx: 0, aimed: true });
  run(g, 0.5);
  assert.ok(g.pods[0].out > 0, 'popped'); assert.equal(g.pods[0].knocks, 1);
  g.shots = []; run(g, 0.4); assert.equal(g.shots.length, 0, 'no paint while popped');
  g.drops.push({ x: g.pods[0].x, y: g.pod.y - 0.02, r: 0.022, vy: 0.3, vx: 0, aimed: true }); run(g, 0.2);
  assert.equal(g.pods[0].knocks, 1, 'nothing hits a popped plane');
  run(g, 1.2);
  assert.equal(g.pods[0].out, 0, 'back after 2 s'); assert.ok(g.pods[0].safe > 0, 'blinking safe');
  g.drops.push({ x: g.pods[0].x, y: g.pod.y - 0.02, r: 0.022, vy: 0.3, vx: 0, aimed: true }); run(g, 0.2);
  assert.equal(g.pods[0].knocks, 1, 'safe while it blinks');
  assert.equal(g.score[0], 7); assert.ok(g.pods[0].triple > 0, 'the triple paint is kept'); assert.ok(g.pods[0].charge >= 0.5, 'the charge is kept');
  g.shots = []; run(g, 0.4); assert.ok(g.shots.length > 0, 'painting again');
});

test('enemies move about (owner): minis swoop, aliens zig-zag, chunky ones strafe, gold stars loop, some dive', () => {
  assert.equal(KINDS.mini.move, 'swoop'); assert.equal(KINDS.alien.move, 'zig'); assert.equal(KINDS.chunky.move, 'strafe'); assert.equal(KINDS.gold.move, 'loop');
  players([0.5]);
  const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */ run(g, 0.5);
  for (const m of ['swoop', 'zig', 'loop', 'strafe']){
    g.things = []; g._thing('mini', 0.5, g.t + 2, 0, KINDS.mini, null, m); const th = g.things[0];
    let lo = 1, hi = 0; for (let t = 0; t < 2.5; t += DT){ g.step(DT, W, H); if (!th.done){ lo = Math.min(lo, th.x); hi = Math.max(hi, th.x); } }
    assert.ok(hi - lo > (m === 'loop' ? 0.05 : 0.08), m + ' moves across: ' + (hi - lo).toFixed(3));
  }
});

test('things that come close slide apart, so no alien is drawn over another (0212)', () => {
  players([0.5]);
  const g = quiet(2); run(g, 0.5); g.things = [];
  for (const x of [0.2, 0.22, 0.21]) g._thing('alien', x, g.t + 1.5, 0, KINDS.alien, null, 'still');
  run(g, 1.2);
  const th = g.things; assert.equal(th.length, 3);
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) assert.ok(Math.hypot((th[i].x - th[j].x) * 16 / 9, th[i].y - th[j].y) > th[i].r + th[j].r, 'clear of each other: ' + th.map(o => o.x));
});

test('touching a grey thing pops the plane too; a painted, happy one does not', () => {
  players([0.5]);
  const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */
  run(g, 0.5);
  g.things.push({ id: 900, kind: 'mini', x: g.pods[0].x, x0: g.pods[0].x, y: g.pod.y - 0.01, vy: 0, r: KINDS.mini.r, hp: 1, pts: 1, t: 0, flash: 0, done: true, happy: true, drip: 99, snakeX: null, nudge: 0, ph: 0 });
  run(g, 0.3); assert.equal(g.pods[0].knocks, 0, 'a happy one floats by');
  const bump = () => { g.things = []; g.things.push({ id: 901, kind: 'mini', x: g.pods[0].x, x0: g.pods[0].x, y: g.pod.y - 0.01, vy: 0, r: KINDS.mini.r, hp: 1, pts: 1, t: 0, flash: 0, done: false, happy: false, drip: 99, snakeX: null, nudge: 0, ph: 0 }); };
  bump();
  g.shots = []; run(g, 0.05); assert.equal(g.pods[0].knocks, 0, 'while they learn to steer (the first 30 s) it only boings (0274)'); assert.ok(g.pods[0].bump > 0); assert.ok(g.things[0].flee, 'and the alien swims back up');
  bump(); g.t = SPEC.fireBack.from; g.shots = []; run(g, 0.05); assert.equal(g.pods[0].knocks, 1, 'after that, flying into an alien pops it');
});

test('the aliens fire back from 0:30, aimed at a child: one spark each on screen at first, never more than three each for children doing well (0274), and two more from the Giant Alien', () => {
  players([0.25, 0.75]);
  const g = game.create(2);
  let before = 0, most = 0, aimedOk = true;
  for (let t = 0; t < 110; t += DT){
    g.step(DT, W, H);
    const aimed = g.drops.filter(d => d.aimed);
    if (g.t < 30) before += aimed.length;
    most = Math.max(most, aimed.length);
    for (const d of aimed) if (d.fresh == null){ d.fresh = 1; const dx = g.pods[d.to].x - d.x0; if (Math.abs(dx) > 0.02 && Math.sign(d.vx) !== Math.sign(dx)) aimedOk = false; }
  }
  assert.equal(before, 0, 'nothing fires in the first 30 s (they teach the lean)');
  assert.ok(most > 0, 'it does fire'); assert.ok(most <= 8, 'at most 3 per plane and 2: ' + most);
  assert.ok(aimedOk, 'each blob heads toward the nearest plane');
});

test('one power-up, three steps: each one a child catches makes their pencil fire faster, then faster still, then three dots at a time; kept after a knock-out', () => {
  assert.ok(SPEC.gifts.length >= 3 && SPEC.gifts.every(gf => gf.kind === 'power'), 'Cosmic Cubo has the one power-up only');
  players([0.5]);
  const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */
  run(g, 0.5);
  const rate = () => { const fired = new Set(); g.shots = []; for (let i = 0; i < 90; i++){ run(g, 1 / 30); g.shots.forEach(s => fired.add(s)); } return fired.size / 3; };
  const per = [rate()];
  for (let step = 1; step <= 3; step++){
    g.gifts.push({ x: g.pods[0].x, y: g.pod.y - 0.15, kind: 'power', t: 0 });
    run(g, 1.2);
    assert.equal(g.pods[0].power, step);
    per.push(rate());
  }
  assert.ok(per[1] > per[0] * 1.4, 'the first makes it faster: ' + per);
  assert.ok(per[2] > per[1] * 1.3, 'the second, faster still: ' + per);
  assert.ok(per[3] > per[2] * 2.5, 'the third, three at a time: ' + per);
  g.gifts.push({ x: g.pods[0].x, y: g.pod.y - 0.15, kind: 'power', t: 0 });
  run(g, 1.2);
  assert.equal(g.pods[0].power, 3, 'three is the top step');
  g._knockOut(0, 1920, 1080, 'test');
  run(g, 5);
  assert.equal(g.pods[0].power, 3, 'a knock-out keeps it');
});

test('the Rainbow Burst charges only from the child\'s own landed paint (not from time), and arms up fires it and paints everything on screen', () => {
  players([0.5]);
  const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */
  run(g, 20);
  assert.equal(g.pods[0].charge, 0, 'flying about with nothing to hit charges nothing');
  for (let k = 0; k < g._hitsNeeded(); k++) g._charge(0);
  assert.equal(g.superReady(0), true);
  assert.equal(g.needs(0), 'armsup');
  for (let k = 0; k < 5; k++) g._thing('mini', 0.1 + k * 0.2, g.t + 1, 0, KINDS.mini);
  players([0.5], [true]);
  run(g, 1.2);
  assert.equal(g.pods[0].charge, 0, 'used up');
  assert.equal(g.pods[0].supers, 1);
  assert.equal(g.things.filter(t => !t.done).length, 0, 'everything on screen painted');
  assert.ok(!(g.moment.spec && g.moment.spec.text), 'no words: the burst shows itself');
  assert.ok(g.score[0] >= 5);
});

test('charged from 0:15 only (the warm-up teaches the step)', () => {
  players([0.5]);
  const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */
  run(g, 1);
  for (let k = 0; k < 100; k++) g._charge(0);
  assert.equal(g.pods[0].charge, 0);
});

/* a round at the Robot King, with nobody firing and nothing else in the sky */
function atKing(n){
  const g = quiet(n); g.t = BOSS_AT - 0.1; for (const [k, e] of SPEC.surprises.entries()) if (e.at >= BOSS_AT) g.fired.delete('s' + k);
  g.celebrated = null; g._fire = () => {}; run(g, 4); return g;
}
test('the Robot King has to be beaten (0274): only dots that land fill his bar; full, he is beaten and floats away', () => {
  players([0.5]);
  const g = atKing(1);
  assert.equal(g.boss.state, 'on'); assert.equal(g.cheer, 0, 'time alone does nothing');
  for (let k = 0; k < SPEC.boss.hits[0]; k++) g._bossHit(0);
  run(g, 0.1); assert.equal(g.boss.state, 'happy'); assert.match(g.headline(), /You beat/); assert.ok(g.summary(1));
  run(g, 10); assert.ok(g.boss.y < -0.3, 'nothing overlaps him: ' + g.boss.y);
});
test('not beaten in time, the Robot King gets away: no party, and the results say so (0274)', () => {
  players([0.5]);
  const g = atKing(1); g.pods[0].safe = 1e3;
  run(g, LEAVE_AT - g.t + 4);
  assert.equal(g.boss.state, 'away'); assert.ok(g.boss.y < -0.3); assert.equal(g.celebrated, null);
  assert.match(g.headline(), /got away/); assert.equal(g.summary(1), null);
});
test('the Robot King throws fans of three sparks, and more family means more dots to beat him (0274)', () => {
  players([0.5]);
  const g = atKing(1); g.drops = []; g.boss.fan = 0; g.step(DT, W, H);
  assert.equal(g.drops.filter(d => d.aimed).length, 3);
  assert.ok(SPEC.boss.hits.every((h, i, a) => !i || h > a[i - 1]));
});
test('tougher for a child who is doing well, easier again once popped (0274): each child has their own heat', () => {
  players([0.2, 0.8]);
  const g = quiet(2); g.pods[0].safe = g.pods[1].safe = 1e3; run(g, 5); assert.equal(g.pods[0].heat, 0, 'nothing in the first 30 s');
  g.t = SPEC.fireBack.from; run(g, SPEC.heat.secs); assert.ok(g.pods[0].heat > 0.99);
  g._knockOut(0, W, H, 'test'); assert.ok(Math.abs(g.pods[0].heat - (1 - SPEC.heat.drop)) < 0.01); assert.ok(g.pods[1].heat > 0.99, 'the other child stays hot');
  g.pods[0].heat = 0; g.turn = 0; g.things = [];
  const wave = () => { g.things = []; g._wave({ shape: 'v', kind: 'mini', n: 5 }, [0, 1], g.t + 2, A); return g.things; };
  const cool = wave(), hot = wave();
  assert.equal(cool.length, 5); assert.equal(hot.length, 5 + SPEC.heat.more); assert.ok(hot[0].vy > cool[0].vy * 1.4);
});
test('the calm stretches bring everyone a heart, and a child who is out comes back in (0274)', () => {
  assert.equal(SPEC.surprises.filter(e => e.kind === 'refill').length, 2);
  players([0.3, 0.7]);
  const g = quiet(2); run(g, 0.5);
  for (let k = 0; k < 3; k++) g._knockOut(0, W, H, 'test');
  assert.ok(g.pods[0].done);
  g._refill([0, 1], W, H); run(g, 1);
  assert.ok(!g.pods[0].done && g.pods[0].out === 0); assert.deepEqual([g.pods[0].lives, g.pods[1].lives], [1, 3], 'never more than three');
});
test('an alien is hit only once it can be seen: a dot does not pop it over the top edge (0274)', () => {
  players([0.5]);
  const g = quiet(1); run(g, 0.5); g._fire = () => {}; g.shots = [];
  g._thing('mini', 0.5, g.t, 0, { ...KINDS.mini, vy: 0 }, null, 'still'); const th = g.things[0];
  const shoot = (y) => { th.y = y; g.shots.push({ seat: 0, x: th.x, y, vx: 0, rot: 0 }); g.step(DT, W, H); return th.done; };
  assert.ok(!shoot(SEEN - 0.02)); g.shots = []; assert.ok(shoot(SEEN + 0.02));
});

test('one team (the playtest, 2026-12-16): each child’s paint adds to the family’s number; nobody wins', () => {
  players([0.3, 0.7]);
  const g = quiet(2);
  g.score[0] = 12; g.score[1] = 9;
  assert.equal(g.winner(), null);
  assert.equal(g.teamTotal(), 21);
  assert.ok(g.tally().every(r => r.quiet));
  assert.equal(g.hud().score, g.score);
});

test('the round: the pacing rules pass (a full 3:00 round with two rests); the Rainbow Burst is asked for about every 30 s', () => {
  const r = checkTimeline(game.timeline());
  assert.ok(r.ok && r.warns === 0, JSON.stringify(r.rules.filter(x => x.status !== 'pass'), null, 1));
  const ups = superAsks(SPEC); assert.ok(ups.length >= 4 && ups.length <= 6);
  assert.ok(ups[0] >= 15);
});

test('a 3:00 round with no clock on screen and few words (owner); it ends with the shell\'s Finished! (finishLine)', () => {
  assert.equal(ROUND, 180); assert.equal(game.finishLine, true);
  players([0.5]);
  const g = game.create(1);
  run(g, 1);
  const h = g.hud();
  assert.equal(h.hideClock, true);
  assert.equal(h.words.text, '', 'no hint words in play');
  assert.deepEqual(SPEC.words, []);
  assert.equal(SPEC.superWord, null); assert.equal(SPEC.superHint, null);
});

test('level 1 enemies: minis, aliens, chunky ones and gold stars, with two calm stretches where only gold stars drift by', () => {
  const g = game.create(1);
  for (const t of g.beats) assert.ok(!(t >= 60 && t < 80) && !(t >= 120 && t < 140), 'no wave in a rest: ' + t);
  const kinds = new Set(g.beats.map((t, k) => SPEC.waveAt(k, t).kind));
  for (const k of ['mini', 'alien', 'chunky']) assert.ok(kinds.has(k), k);
  assert.deepEqual(Object.keys(KINDS).sort(), ['alien', 'big', 'chunky', 'gold', 'mini']);
});

test('the halfway boss (owner: "a .5 boss"): the Giant Alien stops mid-sky and sways, every dot scores, and if it is not popped in 20 s it flies off', () => {
  players([0.5]);
  const g = game.create(1);
  run(g, MID_AT + 6);
  const big = g.things.find(t => t.kind === 'big');
  assert.ok(big, 'the Giant Alien came'); assert.ok(Math.abs(big.y - KINDS.big.hold.y) < 1e-9, 'it waits mid-sky');
  const s0 = g.score[0]; g._hit(big, 0, W, H); assert.equal(g.score[0], s0 + 1, 'every dot scores');
  run(g, KINDS.big.hold.secs + 2);
  assert.ok(big.done, 'popped or flown off'); assert.ok(!big.happy, 'never a painted thing floating about');
});

test('the sky never changes colour: the same picture before and after everything is painted', () => {
  const calls = []; const rec = new Proxy({}, { get: (t, k) => k === 'canvas' ? null : (k === 'fillStyle' || k === 'strokeStyle') ? undefined : (...a) => { calls.push(k); return { addColorStop(){} }; }, set: (t, k, v) => { if (k === 'fillStyle' || k === 'strokeStyle') calls.push(String(v)); return true; } });
  const draw = () => { calls.length = 0; nightSky(rec, W, H, 3.3); return calls.join(','); };
  const a = draw(); const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */ g.popped[0] = 500; const b = draw();
  assert.equal(a, b);
});

test('the wave shapes put their things inside the sky', () => {
  for (const s of ['line', 'v', 'zig', 'snake', 'ring', 'pair']){
    for (const [dx] of shapeOf(s, 6, 0.5, A)) assert.ok(0.5 + dx > 0 && 0.5 + dx < 1, s);
  }
});

test('a whole round with four children, two of them stepping about, plays to the end and draws in every stage', () => {
  const g = game.create(4);
  const c = canvas();
  players([0.2, 0.4, 0.6, 0.8]);
  g.draw(c, W, H); for (const pd of g.pods) pd.lives = 99;      /* (they stand about, so three lives would not last) */
  for (let t = 0; t < ROUND + 0.5; t += DT){
    players([0.2 + Math.sin(t) * 0.1, 0.4, 0.6 + Math.sin(t * 0.7) * 0.1, 0.8], [false, false, t % 30 < 1, false]);
    g.step(DT, W, H);
    assert.ok(g.things.every(o => Number.isFinite(o.x)), `everything is somewhere on the screen at ${t.toFixed(1)} s (the finale's golden rain had no place, so it was not seen)`);
    if (Math.abs(t % 5) < DT) g.draw(c, W, H);
  }
  assert.ok(g.over);
  assert.ok(['happy', 'away'].includes(g.boss.state));
  assert.ok(g.score.slice(0, 4).every(s => s > 0), 'everyone scored: ' + g.score);
  g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H);
  assert.ok(g.headline());
});

test('points show as a small burst of colour, never a +1 or +3 number (owner: "The plus 1 and plus 3 are annoying")', () => {
  players([0.5]);
  const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */
  run(g, 0.5);
  const W = 1920, H = 1080;
  g._thing('gold', 0.5, g.t, 0, KINDS.gold, null, 'still'); const th = g.things[g.things.length - 1];
  const bits = g.j.bits.length, s0 = g.score[0];
  for (let k = 0; k < 5 && !th.done; k++) g._hit(th, 0, W, H);
  assert.ok(g.score[0] > s0, 'it still scores');
  assert.equal(g.j.pops.length, 0, 'no number pops up');
  assert.ok(g.j.bits.length > bits, 'a burst instead');
});

test('three lives (owner: "three lives and then the game is over"): each pop takes one; after the third that pencil is out for good; when every child is out the round is over', async () => {
  const { LIVES } = await import('../src/games/paint-plane/game.js');
  assert.equal(LIVES, 3);
  players([0.3, 0.7]);
  const g = quiet(2);
  run(g, 0.5);
  assert.deepEqual([g.pods[0].lives, g.pods[1].lives], [3, 3]);
  for (let k = 0; k < 2; k++){ g._knockOut(0, W, H, 'test'); run(g, 6); }
  assert.equal(g.pods[0].lives, 1); assert.ok(g.pods[0].out <= 0, 'back after a pop while lives are left');
  g._knockOut(0, W, H, 'test'); run(g, 6);
  assert.equal(g.pods[0].lives, 0); assert.ok(g.pods[0].out > 0 && g.pods[0].done, 'out for good');
  g.shots = []; run(g, 2);
  assert.ok(!g.shots.some(s => s.seat === 0), 'an out pencil fires nothing');
  assert.ok(!g.over, 'the other child plays on');
  for (let k = 0; k < 3; k++){ g._knockOut(1, W, H, 'test'); run(g, 6); }
  assert.equal(g.over, true, 'everyone out: the round is over');
});

test('gentler with lives: a falling crumb only boings, only an aimed one pops; the first 30 s just drift and nothing fires back', () => {
  assert.equal(SPEC.knockOut.drops, false);
  assert.ok(SPEC.fireBack.from >= 30);
  for (let k = 0; k < 6; k++) assert.equal(SPEC.waveAt(k, 10).move, 'drift');
});

test('a child playing alone gets five lives (the playtest, 2026-12-11: with three a lone child was out at about 84 s of 180); out for good is a plain number, not Infinity', async () => {
  const { SOLO_LIVES, LIVES } = await import('../src/games/paint-plane/game.js');
  assert.equal(SOLO_LIVES, 5);
  players([0.5]);
  const g = quiet(2);   /* (the shell makes a game for every place; one child is here) */
  run(g, 0.5);
  for (let k = 0; k < SOLO_LIVES; k++){ g._knockOut(0, W, H, 'test'); run(g, 6); }
  assert.equal(g.pods[0].lives, 0); assert.ok(g.pods[0].done && Number.isFinite(g.pods[0].out) && g.pods[0].out > 0);
  assert.equal(g.over, true);
  players([0.3, 0.7]);
  const g2 = quiet(2); run(g2, 0.5);
  assert.deepEqual([g2.pods[0].lives, g2.pods[1].lives], [LIVES, LIVES], 'two or more keep three each');
});
