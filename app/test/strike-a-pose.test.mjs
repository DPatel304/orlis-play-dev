/* Strike a Pose (LABS): a wall with a Cubo-shaped hole comes down each child's path; make the shape and fit through. The shapes, the match (kind, but never by
   just standing there), where a body is drawn, the round's plan against the pacing rules (0070), and whole rounds played by scripted bodies. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pose, L, sizeOf, seated, CLOSE, WATCH_AFTER, headOf } from '../src/tracking/pose.js';
import { GAMES, LABS, byId } from '../src/games/index.js';
import strikeAPose, { SIGN_POP } from '../src/games/strike-a-pose/game.js';
import * as ART from '../src/games/strike-a-pose/art.js';
const { approachAt, S_FAR, HORIZON, FLOOR, hallCamera, MAP, HALL_SPEED } = ART;
import * as rig from '../tools/playtest/rig.mjs';
import { POSES, POSE_IDS, STAND, MATCH, anglesOf, bodyAngles, matchShape, kidBody, drawnAngles, planWalls, timeline, seededRandom, ROUND, ZONES, NEW_MOVE_AT, APPROACH, CUE, DANCE } from '../src/games/strike-a-pose/poses.js';
import { bodyFromAngles } from '../src/games/labs/mirror-cubo-math.js';
import { checkTimeline } from '../src/games/pacing.js';
import { BLURB, ICONS } from '../src/ui/menu.js';

const W = 1920, H = 1080;
const body = (ang, o = {}) => bodyFromAngles(ang, { x: o.x ?? 0.5, y: 0.62, torso: o.torso ?? 0.2, lean: ang.lean || 0 });
const fakeCanvas = () => new Proxy({}, {
  get: (_, k) => k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} })
    : k === 'measureText' ? (s) => ({ width: String(s).length * 9 }) : k === 'getTransform' ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : () => {},
  set: () => true
});

test('Toy Works (Strike a Pose) is a Home game (left LABS 2026-12-15, 0176); whole body, so it draws no hand dots; a name with no "!"', () => {
  assert.ok(!LABS.includes(strikeAPose) && GAMES.includes(strikeAPose));
  assert.equal(byId('strike-a-pose'), strikeAPose);
  assert.doesNotMatch(readFileSync(new URL('../src/games/strike-a-pose/game.js', import.meta.url), 'utf8'), /drawMitts|drawBodies/, 'the children are their own characters on the path, never hand orbs');
  assert.deepEqual(strikeAPose.moods, ['move', 'versus']);
  assert.doesNotMatch(strikeAPose.name, /!/);
  assert.equal(strikeAPose.secs, 90, 'every game is a 90 s round');
  assert.equal(strikeAPose.timeline().short, true, 'held to the short-round profile (0079)');
  assert.ok(BLURB['strike-a-pose'] && ICONS['strike-a-pose'], 'a blurb and an icon');
});

test('every shape fits itself, perfectly; standing there fits none; a shape never fits one of another family (except a hole that asks only for the same arms)', () => {
  for (const id of POSE_IDS){
    const m = matchShape(bodyAngles(body(anglesOf(id))), id);
    assert.ok(m.fit && m.perfect, `${id} fits itself (${m.overall})`);
    const s = matchShape(bodyAngles(body(STAND)), id);
    assert.equal(s.fit, false, `standing does not fit ${id} (${s.overall})`);
  }
  for (const a of POSE_IDS) for (const b of POSE_IDS){
    if (POSES[a].move === POSES[b].move) continue;
    const sameArms = ['armL', 'armR'].every(k => POSES[a][k].every((v, q) => Math.abs(v - POSES[b][k][q]) <= 20));
    if (!POSES[b].legL && POSES[b].lean == null && sameArms) continue;      /* (a frog fits the goal-posts hole: smaller goes through bigger) */
    const m = matchShape(bodyAngles(body(anglesOf(a))), b);
    assert.equal(m.fit, false, `${a} does not fit ${b} (${m.overall})`);
  }
});

test('the match is kind: a child off by 15 degrees everywhere still fits, a small child and a grown-up the same, anywhere in the picture', () => {
  for (const id of POSE_IDS){
    const a = anglesOf(id), off = (v) => [v[0] + 15, v[1] - 15];
    const near = { armL: off(a.armL), armR: off(a.armR), legL: off(a.legL), legR: off(a.legR), lean: a.lean + 5 };
    assert.ok(matchShape(bodyAngles(body(near)), id).fit, `${id}, 15 degrees off`);
    assert.ok(matchShape(bodyAngles(body(a, { torso: 0.1, x: 0.2 })), id).fit, `${id}, a small child at the left`);
    assert.ok(matchShape(bodyAngles(body(a, { torso: 0.3, x: 0.75 })), id).fit, `${id}, a grown-up at the right`);
  }
  /* one arm flung somewhere else does not pass on the other arm's strength */
  const t = anglesOf('t'), wrong = body({ ...t, armR: [10, 6] });
  assert.equal(matchShape(bodyAngles(wrong), 't').fit, false);
});

test('legs out of the picture: judged on the arms; arms out of the picture: not judged at all', () => {
  const lm = body(anglesOf('frog'));
  for (const i of [L.L_KNEE, L.R_KNEE, L.L_ANKLE, L.R_ANKLE]) lm[i].v = 0.1;
  const b = bodyAngles(lm), m = matchShape(b, 'frog');
  assert.equal(b.legL, null); assert.ok(m.fit); assert.equal(m.parts.legL, undefined);
  const lm2 = body(anglesOf('t')); lm2[L.L_WRIST].v = 0.1;
  const m2 = matchShape(bodyAngles(lm2), 't');
  assert.equal(m2.overall, null); assert.equal(m2.fit, false);
  /* (what is drawn for a limb that is not seen: a standing one) */
  assert.deepEqual(drawnAngles(bodyAngles(lm2)).armL, STAND.armL);
});

test('a body in a lane: the hips over the lane, the lower foot on the floor line, the same place for the hole and the child', () => {
  for (const id of POSE_IDS){
    const j = kidBody(anglesOf(id), 100, 640, 900);
    assert.ok(Math.abs((j.hipL.x + j.hipR.x) / 2 - 640) < 1e-6);
    assert.ok(Math.abs(Math.max(j.ankleL.y, j.ankleR.y) - 900) < 1e-6);
    assert.ok(j.head.y < j.shoulderL.y && j.head.size > 0);
  }
  const a = kidBody(anglesOf('star'), 80, 300, 700), b = kidBody(drawnAngles(bodyAngles(body(anglesOf('star')))), 80, 300, 700);
  for (const k of ['wristL', 'wristR', 'ankleL', 'ankleR', 'elbowL', 'kneeR']) assert.ok(Math.hypot(a[k].x - b[k].x, a[k].y - b[k].y) < 1, `${k} lines up`);
  assert.ok(Math.hypot(a.head.x - b.head.x, a.head.y - b.head.y) < 1);
});

test('the round meets the pacing rules (0070): no rule fails', () => {
  const r = checkTimeline(timeline());
  assert.deepEqual(r.rules.filter(x => x.status === 'fail').map(f => f.id + ': ' + JSON.stringify(f.notes)), []);
  assert.ok(r.ok);
  assert.equal(strikeAPose.timeline().secs, ROUND);
});

test('the plan: walls only in zones, set piece and finale; a new family first on its own wall; golden, peek and wobble walls', () => {
  for (const seed of [1, 2, 3, 99]){
    const walls = planWalls(seededRandom(seed));
    for (const w of walls){
      const z = ZONES.find(q => w.t >= q.t0 && w.t < q.t1);
      assert.ok(z, `a wall at ${w.t} is in the round`);
      assert.ok(POSES[w.id]);
    }
    for (const [mv, at] of Object.entries(NEW_MOVE_AT)){
      const first = walls.find(w => w.move === mv);
      assert.equal(first.t, at, `${mv} first at ${at}`); assert.ok(first.fresh);
    }
    assert.ok(walls.filter(w => w.t < 17).every(w => w.move === 'reach'), 'the first 15 s are reach shapes only (with the cue for the next)');
    for (let k = 1; k < walls.length; k++) assert.notEqual(walls[k].id, walls[k - 1].id, 'never the same shape twice in a row');
    assert.ok(walls.some(w => w.peek) && walls.some(w => w.wobble) && walls.filter(w => w.gold).length >= 3);
    assert.ok(walls.filter(w => w.t >= 65 && w.t < 75).every(w => w.gold), 'golden walls in the set piece');
  }
});

/* ---------------------------------------------------------------- whole rounds */
function playRound(players, who){
  pose.mouse.active = false;
  for (let i = 0; i < 4; i++){ const p = pose.players[i]; p.present = i < players; p.lm = null; p.centre = { x: (i + 0.5) / 4, y: 0.5 }; }
  const g = strikeAPose.create(players), c = fakeCanvas();
  g.draw(c, W, H);                                        /* (draw works before the first step) */
  const dt = 1 / 30;
  for (let f = 0; f < ROUND / dt + 30; f++){
    for (let i = 0; i < players; i++){
      const id = g.nextShape, ang = who(i, id, g.t, g.nextAt);
      pose.players[i].lm = body(ang, { x: (i + 0.5) / 4 }); pose.players[i].clm = null;   /* (lm set by hand, not by the tracker: no drawn body left from before) */
    }
    g.step(dt, W, H);
    if (f % 15 === 0) g.draw(c, W, H);
  }
  g.draw(c, W, H);
  return g;
}
test('a child who makes every shape fits every wall (a golden wall is two); a child who just stands gets nothing; the round ends at 1:30', () => {
  const walls = planWalls(seededRandom(5)).length;
  const g = playRound(2, (i, id) => i === 0 && id ? anglesOf(id) : STAND);
  assert.equal(g.over, true);
  const gold = g.walls.filter(w => w.gold).length;
  assert.equal(g.score[0], g.walls.length + gold, `fits every one of the ${g.walls.length} walls (${gold} golden)`);
  assert.ok(g.walls.length >= walls - 2 && g.walls.length <= walls + 2);
  assert.equal(g.score[1], 0, 'standing still fits nothing');
  assert.equal(g.winner(), null, 'one team: no winner');
  assert.equal(g.teamTotal(), g.score[0]);
  assert.deepEqual(g.tally().map(r => r.value), [g.score[0], 0]);
});
test('getting into the shape just before the wall arrives still fits (a moment early counts)', () => {
  const g = playRound(1, (i, id, t, at) => (id && at - t < 0.4 ? anglesOf(id) : STAND));
  assert.equal(g.score[0], g.walls.length + g.walls.filter(w => w.gold).length);
});
test('four children: four lanes, each judged on its own; draw() survives the results stage', () => {
  const g = playRound(4, (i, id) => (id && i % 2 === 0 ? anglesOf(id) : STAND));
  assert.ok(g.score[0] > 15 && g.score[2] > 15 && g.score[1] === 0 && g.score[3] === 0);
  assert.equal(new Set(g.laneOf.slice(0, 4)).size, 4, 'four lanes');
  assert.equal(g.winner(), null, 'one team: no winner');
  assert.equal(g.teamTotal(), g.score.reduce((a, b) => a + b, 0));
  g.holdStep(1 / 30, W, H); g.draw(fakeCanvas(), W, H);
});

/* ---------------------------------------------------------------- seeing the shape coming (owner, 2026-12-09) */
test('the shape is shown early: the guide round the child from the moment the wall sets off, the whole approach ahead', () => {
  pose.mouse.active = false;
  for (let i = 0; i < 4; i++){ const p = pose.players[i]; p.present = i < 1; p.lm = i < 1 ? body(STAND) : null; p.centre = { x: 0.5, y: 0.5 }; }
  const g = strikeAPose.create(1), c = fakeCanvas(), dt = 1 / 30, lead = new Map();
  for (let f = 0; f < ROUND / dt; f++){
    g.step(dt, W, H); if (f % 10 === 0) g.draw(c, W, H);
    const pv = g.preview;
    if (pv && !lead.has(pv.at)) lead.set(pv.at, { ahead: pv.at - g.t, id: pv.id, wall: g.walls.find(w => w.t === pv.at) });
  }
  assert.equal(lead.size, g.walls.length, 'every wall\'s shape is previewed');
  for (const [at, { ahead, id, wall }] of lead){
    assert.equal(id, wall.id, 'the preview is the coming wall\'s shape');
    /* (the finale's walls come every 3 s, so a wall's shape goes up as the one before it arrives) */
    assert.ok(ahead >= Math.min(APPROACH, 3) - 2 * dt && ahead > CUE + 0.8, `the shape for ${at} s is up ${ahead.toFixed(2)} s ahead (the old cue was ${CUE} s)`);
  }
  /* the sign has popped up fully a moment after it appears */
  const g2 = strikeAPose.create(1), first = g2.walls[0];
  while (g2.t < first.t - APPROACH + SIGN_POP + 0.05) g2.step(dt, W, H);
  assert.equal(g2.preview.pop, 1); assert.equal(g2.preview.id, first.id);
});

test('no move card and nothing hanging over the middle (owner, 2026-12-09: the game explains itself; the coming tester and the guide show the shape)', () => {
  pose.mouse.active = false;
  for (let i = 0; i < 4; i++){ const p = pose.players[i]; p.present = i < 2; p.lm = i < 2 ? body(STAND) : null; p.centre = { x: 0.25 + i * 0.5, y: 0.5 }; }
  const g = strikeAPose.create(2), dt = 1 / 30;
  assert.equal(g.howTo().move, null, 'none in How to play');
  for (let f = 0; f < ROUND / dt; f++){ g.step(dt, W, H); if (f % 15 === 0) assert.equal(g.card(), null, `no move card at ${g.t.toFixed(1)} s`); }
  assert.equal(ART.shapeSign, undefined, 'the shape screens over the belts are gone');
  assert.equal(ART.gear, undefined, 'and the big gear in the middle');
});

/* ---------------------------------------------------------------- the hall as one long map (owner, 2026-12-10: "the movement should line up with the conveyor belt") */
test('the hall is one long map seen by one camera: the belts and the hall pass at one steady speed, nothing loops, and the testers stand in the same perspective', () => {
  const hz = H * HORIZON, fl = H * FLOOR, K = hallCamera(H);
  /* a tester's size and foot are the camera's own for its distance, all the way in */
  for (let k = 0; k <= 50; k++){ const a = approachAt(k / 50, hz, fl); assert.ok(Math.abs(K.y(1 / a.s) - a.foot) < 1e-6, `at ${k * 2}% of its way its foot is where the camera puts it`); }
  assert.ok(Math.abs(K.y(1) - fl) < 1e-6, 'the toys stand at distance 1');
  /* the map: fixed places in order, long enough for a whole round with the haze ahead, nothing at the same place twice */
  const ds = MAP.filter(m => m.kind === 'pillar').map(m => m.d);
  for (let i = 1; i < ds.length; i++) assert.ok(ds[i] > ds[i - 1], 'the pillars stand one after another along the line');
  assert.ok(ds[ds.length - 1] >= HALL_SPEED * ROUND + 12, 'the map runs past the end of the round');
  /* the camera rides at one steady speed through the round (not only while a tester is coming) */
  pose.mouse.active = false;
  for (let i = 0; i < 4; i++){ const p = pose.players[i]; p.present = i < 1; p.lm = i < 1 ? body(STAND) : null; p.centre = { x: 0.5, y: 0.5 }; }
  const g = strikeAPose.create(1), dt = 1 / 30;
  let last = g.run;
  for (let f = 0; f < 60 / dt; f++){ g.step(dt, W, H); assert.ok(Math.abs(g.run - last - HALL_SPEED * dt) < 1e-9, 'a steady speed'); last = g.run; }
});

test('a wall slides the whole path, seen coming all the way: from a speck at the horizon to full size at the child, gathering speed, never a jump at the end', () => {
  const hz = H * HORIZON, fl = H * FLOOR;
  const a0 = approachAt(0, hz, fl), a1 = approachAt(1, hz, fl);
  assert.ok(Math.abs(a0.s - S_FAR) < 1e-9 && Math.abs(a0.foot - hz) < 1e-6, 'sets off as a speck at the horizon');
  assert.ok(Math.abs(a1.s - 1) < 1e-9 && Math.abs(a1.foot - fl) < 1e-6, 'arrives at full size at the child\'s feet');
  let last = approachAt(0, hz, fl), most = 0;
  for (let k = 1; k <= 100; k++){
    const a = approachAt(k / 100, hz, fl);
    assert.ok(a.s > last.s && a.foot > last.foot, 'always coming closer');
    most = Math.max(most, (a.foot - last.foot) / (fl - hz));
    last = a;
  }
  const way = (u) => (approachAt(u, hz, fl).foot - hz) / (fl - hz);
  assert.ok(way(0.5) >= 0.25, `half way through its time it is ${(way(0.5) * 100).toFixed(0)}% down the path (seen coming, not waiting at the far end)`);
  assert.ok(1 - way(0.9) <= 0.3, `its last tenth of a second-share covers ${((1 - way(0.9)) * 100).toFixed(0)}% of the path (no pop at the end)`);
  assert.ok(way(0.9) - way(0.8) > way(0.2) - way(0.1), 'it gathers speed');
  assert.ok(most < 0.025, 'never more than 2.5% of the path in a hundredth of its time');
});

/* ---------------------------------------------------------------- the playtest rig's bodies, through the real tracker (the owner's review videos use them) */
const lib = { sizeOf, seated, CLOSE, WATCH_AFTER, headOf };
function rigRound(lineup, brain){
  rig.resetPose(pose); pose.cap = 4; pose.mouse.active = false;
  const world = rig.makeWorld(lineup, 1, { jitter: 0.0018 }), feeder = new rig.Feeder(pose, lib, { assist: true, cap: 4 }), dt = 1 / 30;
  for (let i = 0; i < 40; i++){ world.step(dt, null, null); feeder.step(world, dt); }
  const g = strikeAPose.create(4), ctx = { inst: g, world, game: strikeAPose };
  for (let f = 0; f < ROUND / dt + 10; f++){ world.step(dt, brain, ctx); feeder.step(world, dt); g.step(dt, W, H); }
  return g;
}
test('four rig bodies who make the shapes score, each their own count, and the results get those counts; idle bodies fit nothing, a four-way tie at 0', () => {
  const g = rigRound('4m', rig.BRAINS['strike-a-pose']);
  const sc = g.score.slice(0, 4), most = g.walls.length + g.walls.filter(w => w.gold).length;
  assert.ok(sc.every(v => v >= 8 && v <= most), 'every one fits plenty of walls: ' + sc + ' of ' + most);
  assert.deepEqual(g.tally().map(r => r.value), sc, 'each child\'s own count is still kept');
  const top = Math.max(...sc);
  assert.equal(g.winner(), null, 'one team (the playtest, 2026-12-16): nobody wins'); assert.equal(g.teamTotal(), sc.reduce((a, b) => a + b, 0), 'the family\'s testers passed');
  assert.equal(g.value(), top);
  /* (2026-12-09: the review video's "0" was this: the rig had no Strike a Pose brain, so its bodies stood still and every wall boinged them) */
  const idle = rigRound('4m', null);
  assert.deepEqual(idle.score.slice(0, 4), [0, 0, 0, 0]);
  assert.deepEqual(idle.tally().map(r => r.value), [0, 0, 0, 0]);
  assert.equal(idle.winner(), null); assert.equal(idle.teamTotal(), 0);
});

/* ---------------------------------------------------------------- the toy factory (owner's pick, Look A, 2026-12-09) */
test('the toy factory: every pass adds a part (a golden test two), five parts finish the toy, and a fresh bare toy follows; a miss takes nothing away', async () => {
  const { PARTS } = await import('../src/games/strike-a-pose/art.js');
  const { DONE_HOLD } = await import('../src/games/strike-a-pose/game.js');
  assert.equal(PARTS.length, 5);
  pose.mouse.active = false;
  for (let i = 0; i < 4; i++){ const p = pose.players[i]; p.present = i < 2; p.lm = null; p.centre = { x: (i + 0.5) / 4, y: 0.5 }; }
  const g = strikeAPose.create(2), c = fakeCanvas(), dt = 1 / 30;
  let sawDone = false, sawReset = false;
  for (let f = 0; f < ROUND / dt + 30; f++){
    const id = g.nextShape;
    pose.players[0].lm = body(id ? anglesOf(id) : STAND, { x: 0.3 });
    pose.players[1].lm = body(STAND, { x: 0.7 });
    pose.players[0].clm = pose.players[1].clm = null;   /* (lm set by hand, not by the tracker: no drawn body left from before) */
    const before = g.parts.slice(0, 2);
    g.step(dt, W, H);
    if (f % 20 === 0) g.draw(c, W, H);
    const now = g.parts.slice(0, 2);
    assert.ok(now[0] >= 0 && now[0] <= PARTS.length);
    if (now[0] === PARTS.length) sawDone = true;
    if (before[0] === PARTS.length && now[0] === 0){ sawReset = true; assert.ok(g.t - g.doneAt[0] >= DONE_HOLD - dt, 'the finished toy shows for its moment first'); }
    assert.equal(now[1], 0, 'a child who misses every test keeps a bare toy, nothing taken, nothing added');
  }
  assert.ok(sawDone && sawReset, 'a toy is finished and a fresh one follows');
  const stars = g.score[0], toys = g.toys[0];
  assert.ok(toys >= 3, `a child who passes every test finishes several toys (${toys}, ${stars} stars)`);
  assert.ok(toys * PARTS.length <= stars, 'every part was earned by a pass');
  assert.equal(g.toys[1], 0);
});

/* ---------------------------------------------------------------- one belt for everyone (owner, 2026-12-10, Look C4) */
test('one belt for everyone: the toys stand side by side on one wide belt, and the holes spread from the belt\'s middle out to each child as the tester comes', () => {
  const W = 1920, H = 1080;
  for (const lanes of [2, 3, 4]){
    const hw = ART.beltHalf(W, H, lanes);
    for (let k = 0; k < lanes; k++){
      const x = ART.laneX(W, lanes, k);
      assert.ok(Math.abs(x - W / 2) < hw, `child ${k + 1} of ${lanes} stands on the one belt`);
      assert.equal(ART.testerX(W, lanes, k, 1), x, 'at the child the hole is right at the child');
      assert.ok(Math.abs(ART.testerX(W, lanes, k, 0.2) - W / 2) <= Math.abs(x - W / 2) * 0.2 + 1e-9, 'far away it is nearer the belt\'s middle');
    }
  }
});
test('a small child who gets into the shape a whole second early still fits (the playtest, 2026-12-16: the window was 0.7 s)', () => {
  const g = playRound(1, (i, id, t, at) => (id && at - t < 1.0 && at - t > 0.8 ? anglesOf(id) : STAND));
  assert.ok(g.score[0] >= g.walls.length, `fits the walls: ${g.score[0]} of ${g.walls.length}`);
});

test('a finished toy stays in sight: a fresh toy is a pale tint of the child\'s colour, never steel grey, and finished toys stand on a shelf (the playtest, 2026-12-16)', async () => {
  const { color } = await import('../src/games/assets/palette.js');
  const fills = [];
  const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : (k === 'measureText' ? () => ({ width: 10 }) : /Gradient|Pattern/.test(k) ? () => ({ addColorStop(){} }) : () => {}),
    set: (t, k, v) => { if (k === 'fillStyle') fills.push(v); t[k] = v; return true; } });
  const col = '#3a8ee6', T = 100;
  ART.drawToy(ctx, kidBody(anglesOf('star'), T, 500, 900), col, 0);
  assert.ok(fills.includes(ART.primer(col)) && ART.primer(col) !== col, 'the bare toy is a light tint of their colour');
  assert.ok(!fills.includes(color('toy.steel')), 'no steel-grey body');
  fills.length = 0; ART.toyShelf(ctx, 800, 950, T, col, 3, -1);
  assert.ok(fills.filter(f => f === col).length >= 3, 'three finished toys in their colour on the shelf');
  fills.length = 0; ART.toyShelf(ctx, 800, 950, T, col, 0, -1);
  assert.equal(fills.length, 0, 'no toys yet: no shelf');
});

test('the round ends with a dance: no test in the last 8 s, and the finished toys ride down the belt and dance until the results (the owner, 2026-12-24, 0246)', () => {
  assert.ok(planWalls(seededRandom(3)).every(w => w.t <= ROUND - DANCE - 1), 'the last test is over before the dance');
  const g = strikeAPose.create(1);
  while (g.t < ROUND - DANCE - 0.1) g.step(1 / 60, W, H);
  assert.equal(g.dance, 0);
  while (!g.over) g.step(1 / 60, W, H);
  assert.ok(Math.abs(g.dance - DANCE) < 0.1); assert.equal(g._next(), null, 'no shape to make');
  const was = g.dance; g.holdStep(1); assert.equal(g.dance, was + 1, 'they dance on under "Finished!"');
});
