/* Strike a Pose (LABS): a wall with a Cubo-shaped hole comes down each child's path; make the shape and fit through. The shapes, the match (kind, but never by
   just standing there), where a body is drawn, the round's plan against the pacing rules (0070), and whole rounds played by scripted bodies. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pose, L } from '../src/tracking/pose.js';
import { GAMES, LABS, byId } from '../src/games/index.js';
import strikeAPose from '../src/games/labs/strike-a-pose.js';
import { POSES, POSE_IDS, STAND, MATCH, anglesOf, bodyAngles, matchShape, kidBody, drawnAngles, planWalls, timeline, seededRandom, ROUND, ZONES, NEW_MOVE_AT, APPROACH } from '../src/games/labs/strike-a-pose-poses.js';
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

test('Strike a Pose is a test game (LABS), owner only, never on Home; whole body, so it draws no hand dots; a name with no "!"', () => {
  assert.ok(LABS.includes(strikeAPose) && !GAMES.includes(strikeAPose));
  assert.equal(byId('strike-a-pose'), strikeAPose);
  assert.doesNotMatch(readFileSync(new URL('../src/games/labs/strike-a-pose.js', import.meta.url), 'utf8'), /drawMitts|drawBodies/, 'the children are their own characters on the path, never hand orbs');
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
      pose.players[i].lm = body(ang, { x: (i + 0.5) / 4 });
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
  assert.equal(g.winner(), 0);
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
  assert.equal(g.winner(), -1, 'a tie between the two who fitted');
  g.holdStep(1 / 30, W, H); g.draw(fakeCanvas(), W, H);
});
