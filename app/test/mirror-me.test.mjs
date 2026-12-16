/* Mirror Me (LABS): players take turns striking a pose, and everyone else copies it in their own mirror. The plan of a round against the pacing rules (0070),
   a pose made from a leader's body (and refused when it is just standing), the kind match, the leaders' rotation, and whole rounds played by scripted bodies. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pose, L } from '../src/tracking/pose.js';
import { GAMES, LABS, byId } from '../src/games/index.js';
import mirrorMe from '../src/games/mirror-me/game.js';
import { ROUND, TURNS, TURN, POSE, COPY, FINALE, FINALE_POSES, CUBO_POSES, IDEAS, IDEA_IDS, SURPRISES, planRound, timeline, poseFrom, cuboPose, fullPose, matchPose, nextLeader, seededRandom, STAND } from '../src/games/mirror-me/round.js';
import { CubeKid } from '../kit/index.js';
const { bodyAngles } = CubeKid;
import { bodyFromAngles } from '../src/games/labs/mirror-cubo-math.js';
import { checkTimeline } from '../src/games/pacing.js';
import { BLURB, ICONS } from '../src/ui/menu.js';
import { IDEA_ICONS } from '../src/games/mirror-me/art.js';

const W = 1920, H = 1080;
const body = (ang, o = {}) => bodyFromAngles(fullPose(ang), { x: o.x ?? 0.5, y: 0.62, torso: o.torso ?? 0.2, lean: ang.lean || 0 });
const seen = (ang, o) => bodyAngles(body(ang, o));
const fakeCanvas = () => new Proxy({}, {
  get: (_, k) => k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} })
    : k === 'measureText' ? (s) => ({ width: String(s).length * 9 }) : k === 'getTransform' ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : () => {},
  set: () => true
});
const TEAPOT = { armL: [-35, 55], armR: [125, 150], lean: 14 };
const WAVE = { armL: [-10, -6], armR: [150, 120] };

test('Mirror Me is a test game (LABS), never on Home; whole body, so no hand dots; a 90 s round with a cover, blurb and icon; no "!" in its name', () => {
  assert.ok(GAMES.includes(mirrorMe) && !LABS.includes(mirrorMe));   /* (on Home since 2026-12-16) */
  assert.equal(byId('mirror-me'), mirrorMe);
  assert.equal(mirrorMe.noHands, true);
  assert.doesNotMatch(readFileSync(new URL('../src/games/mirror-me/game.js', import.meta.url), 'utf8'), /drawMitts|drawBodies/);
  assert.deepEqual(mirrorMe.moods, ['move', 'versus']);
  assert.doesNotMatch(mirrorMe.name, /!/);
  assert.equal(mirrorMe.secs, 90);
  assert.equal(mirrorMe.timeline().short, true);
  assert.ok(BLURB['mirror-me'] && ICONS['mirror-me']);
  assert.match(readFileSync(new URL('../src/ui/covers.js', import.meta.url), 'utf8'), /'mirror-me':/, 'a cover recipe');
  for (const id of IDEA_IDS) assert.ok(IDEA_ICONS.includes(id), `a picture for the ${id} idea`);
});

test('the round meets the pacing rules (0070) for one child and for a group, whatever the poses', () => {
  for (const solo of [true, false]) for (const seed of [1, 7, 42]){
    const r = checkTimeline(timeline(planRound(solo, seededRandom(seed))));
    assert.deepEqual(r.rules.filter(x => x.status === 'fail').map(f => f.id + ': ' + JSON.stringify(f.notes)), [], `solo ${solo}, seed ${seed}`);
  }
  assert.equal(mirrorMe.timeline().secs, ROUND);
});

test('the plan: nine 8 s turns then the finale; Cubo leads first and in the finale; reach poses only while the main move is taught; golden and wobbly turns', () => {
  for (const solo of [true, false]){
    const s = planRound(solo, seededRandom(3));
    assert.equal(s.length, TURNS + FINALE_POSES);
    s.slice(0, TURNS).forEach((x, k) => { assert.equal(x.t0, k * TURN); assert.equal(x.snap, x.t0 + POSE); assert.equal(x.judge, x.t0 + POSE + COPY); });
    assert.equal(s[0].leader, 'cubo'); assert.equal(s[1].leader, 'kid');
    assert.ok(s.slice(TURNS).every((x, j) => x.finale && x.leader === 'cubo' && x.t0 === FINALE + j * 3 && x.golden));
    assert.ok(s.filter(x => x.judge <= 16).every(x => x.move === 'reach'), 'only the main move in the first 15 s');
    assert.equal(s.find(x => x.move === 'lean').k, 4, 'Cubo brings in the lean when he butts in');
    assert.ok(s.find(x => x.move === 'side').finale, 'the leg-out shapes come in the finale');
    assert.ok(s[2].golden && s[7].golden && s[8].golden && s[5].wobbly);
    assert.ok(s.filter(x => x.leader === 'kid').every(x => IDEAS[x.idea]), 'every leader gets a picture idea');
    for (const x of s) if (x.pose) assert.ok(CUBO_POSES[x.pose], x.pose);
  }
  assert.ok(planRound(true).filter(x => x.leader === 'kid').every(x => x.cuboCopies), 'one child alone: Cubo copies them when they lead');
  assert.equal(planRound(false).filter(x => x.cuboCopies).length, 1, 'a group: Cubo copies once (and topples over)');
  assert.ok(SURPRISES.every((x, k) => !k || x.t > SURPRISES[k - 1].t));
});

test('a pose from the leader\'s body: arms always, legs and lean only when used; just standing (or one arm unseen) cannot be copied', () => {
  const p = poseFrom(seen(TEAPOT));
  assert.ok(p && p.lean > 8 && !p.legL && !p.legR, 'a teapot: arms and the lean, not the standing legs');
  const k = poseFrom(seen({ armL: [-90, -90], armR: [90, 90], legR: [48, 48] }));
  assert.ok(k.legR && !k.legL, 'a kick: that leg only');
  assert.equal(poseFrom(seen(STAND)), null, 'standing there is not a pose');
  assert.equal(poseFrom(seen({ armL: [-14, -10], armR: [16, 9] })), null, 'nor nearly standing');
  const lm = body(TEAPOT); lm[L.R_WRIST].v = 0.1;
  assert.equal(poseFrom(bodyAngles(lm)), null, 'an arm the camera cannot see');
  assert.ok(poseFrom(seen(WAVE)), 'one arm up is a pose');
  for (const id of Object.keys(CUBO_POSES)) assert.equal(matchPose(seen(STAND), cuboPose(id)).fit, false, `standing does not copy Cubo's ${id}`);
  for (const id of IDEA_IDS) assert.ok(CUBO_POSES[IDEAS[id].pose], `the ${id} idea has a pose`);
});

test('the match is kind and fair: a pose copies itself; 15 degrees off still counts; a small child copies a grown-up; something else does not', () => {
  for (const id of Object.keys(CUBO_POSES)){
    const p = cuboPose(id), a = fullPose(CUBO_POSES[id]);
    assert.ok(matchPose(seen(a), p).perfect, `${id} copies itself`);
    const off = (v) => [v[0] + 15, v[1] - 15];
    assert.ok(matchPose(seen({ ...a, armL: off(a.armL), armR: off(a.armR), legL: off(a.legL), legR: off(a.legR), lean: a.lean + 5 }), p).fit, `${id}, 15 degrees off`);
    assert.ok(matchPose(seen(a, { torso: 0.1, x: 0.2 }), p).fit, `${id}, a small child at the left`);
  }
  /* a leader's own pose, copied by somebody else */
  const lead = poseFrom(seen(TEAPOT, { torso: 0.3, x: 0.8 }));
  assert.ok(matchPose(seen(TEAPOT, { torso: 0.1, x: 0.2 }), lead).fit, 'a small child copies the grown-up\'s teapot');
  assert.equal(matchPose(seen({ armL: [-90, -90], armR: [90, 90] }), lead).fit, false, 'arms out wide is not a teapot');
  assert.equal(matchPose(seen(TEAPOT), poseFrom(seen(WAVE))).fit, false, 'nor is a teapot a wave');
  assert.equal(matchPose(seen({ armL: [-35, 55], armR: [10, 6], lean: 14 }), lead).fit, false, 'one arm right is not enough');
  assert.equal(matchPose(null, lead).overall, null);
});

test('the leaders take turns in seat order among the children in view, and skip one who has stepped out', () => {
  assert.equal(nextLeader([0, 1, 2, 3], -1), 0);
  assert.equal(nextLeader([0, 1, 2, 3], 1), 2);
  assert.equal(nextLeader([0, 1, 2, 3], 3), 0);
  assert.equal(nextLeader([0, 2, 3], 0), 2, 'seat 1 is out of view');
  assert.equal(nextLeader([], 0), null);
});

/* ---------------------------------------------------------------- whole rounds */
/* who(i, g): the angles child i holds this frame (g: the game, for its turn and pose) */
function playRound(players, who, seed = 5, o = {}){
  pose.mouse.active = false;
  for (let i = 0; i < 4; i++){ const p = pose.players[i]; p.present = i < players; p.lm = null; p.clm = null; p.centre = { x: (i + 0.5) / 4, y: 0.5 }; }
  const g = mirrorMe.create(o.made || players), c = fakeCanvas();
  g.plans = [planRound(false, seededRandom(seed)), planRound(true, seededRandom(seed))];
  g.draw(c, W, H);
  const dt = 1 / 30;
  for (let f = 0; f < ROUND / dt + 30; f++){
    for (let i = 0; i < players; i++) pose.players[i].lm = body(who(i, g), { x: (i + 0.5) / 4 });
    g.step(dt, W, H);
    if (f % 15 === 0) g.draw(c, W, H);
  }
  g.draw(c, W, H);
  return g;
}
/* a good copier: the pose on the podium once it is there (a teapot while leading) */
const copyIt = (i, g) => { const t = g.turn; if (t && t.seat === i && !t.snapped) return TEAPOT; return g.target && t && t.snapped && !t.judged && t.seat !== i ? fullPose(g.target) : STAND; };

test('two children who copy every pose and lead with a teapot: each copy is a star (golden two), each lead a star; the round ends at 1:30', () => {
  const g = playRound(2, copyIt);
  assert.equal(g.over, true);
  const s = g.steps, gold = (x) => x.golden ? 2 : 1;
  for (const i of [0, 1]){
    let want = 0;
    for (const x of s){ if (x.seat === i) want += 1; else want += gold(x); }
    assert.equal(g.score[i], want, `child ${i}: ${g.score[i]} of ${want}`);
  }
  assert.equal(g.gallery.length, s.filter(x => x.leader === 'kid').length, 'every lead was their own pose, kept for the gallery');
  assert.deepEqual(s.filter(x => x.leader === 'kid').map(x => x.seat), [0, 1, 0, 1, 0, 1, 0], 'they take turns');
});

test('a child who just stands copies nothing; when they lead, Cubo helps with the picture idea, and the other child copies that', () => {
  const g = playRound(2, (i, gm) => (i === 0 ? copyIt(i, gm) : STAND));
  const helped = g.steps.filter(x => x.seat === 1);
  assert.ok(helped.length && helped.every(x => x.helped), 'their leads used the idea\'s pose');
  assert.equal(g.score[1], helped.length, 'standing still copies nothing; their only stars are for leads the other child copied (nothing is taken away)');
  assert.ok(g.score[0] > 10);
  assert.equal(g.winner(), null, 'one team: no winner');
  assert.equal(g.teamTotal(), g.score[0] + g.score[1]);
  assert.deepEqual(g.tally().map(r => r.value), [g.score[0], g.score[1]]);
});

test('one child alone: copies Cubo, and Cubo copies them when they lead (a star each time); draw() survives the results stage', () => {
  const g = playRound(1, copyIt);
  assert.ok(g.steps.filter(x => x.leader === 'kid').every(x => x.cuboCopies), 'one child\'s plan');
  /* the shell may make the game for four: what counts is who is in view */
  const g4 = playRound(1, copyIt, 5, { made: 4 });
  assert.deepEqual(g4.steps.map(x => x.leader), g.steps.map(x => x.leader));
  const s = g.steps;
  const want = s.reduce((n, x) => n + (x.seat === 0 ? 1 : x.golden ? 2 : 1), 0);
  assert.equal(g.score[0], want);
  assert.equal(g.winner(), null, 'a child alone has no winner, only their count');
  g.holdStep(1 / 30, W, H); g.draw(fakeCanvas(), W, H);
});

test('four children: four mirrors; a miss is a funhouse squash with dizzy stars, never a loss; the closest copy wears the crown', () => {
  pose.mouse.active = false;
  for (let i = 0; i < 4; i++){ const p = pose.players[i]; p.present = true; p.clm = null; p.centre = { x: (i + 0.5) / 4, y: 0.5 }; }
  const g = mirrorMe.create(4); g.plans = [planRound(false, seededRandom(2)), planRound(true, seededRandom(2))];
  const dt = 1 / 30;
  const run = (until, who) => { while (g.t < until){ for (let i = 0; i < 4; i++) pose.players[i].lm = body(who(i), { x: (i + 0.5) / 4 }); g.step(dt, W, H); } };
  /* turn 0 (Cubo leads): child 0 nails it, child 1 is close, child 2 waves, child 3 stands */
  run(g.plans[0][0].judge - 0.01, (i) => { const p = g.target ? fullPose(g.target) : STAND; return i === 0 ? p : i === 1 ? { ...p, armL: [p.armL[0] + 14, p.armL[1] + 14] } : i === 2 ? WAVE : STAND; });
  const before = g.score.slice();
  run(g.plans[0][0].judge + 0.05, (i) => STAND);
  assert.equal(new Set(g.laneOf.slice(0, 4)).size, 4, 'four mirrors');
  assert.equal(g.score[0] - before[0], 1); assert.equal(g.score[1] - before[1], 1);
  assert.equal(g.score[2], before[2]); assert.equal(g.score[3], before[3]);
  assert.ok(g.crownT[0] > 0 && !g.crownT[1], 'the closest copy wears the crown');
  assert.ok(g.squash[2] > 0 && g.dizzy[2] > 0 && g.squash[3] > 0, 'the misses squash and go dizzy');
  assert.ok(!g.over && g.score.every(v => v >= 0), 'nothing lost, the round goes on');
  g.draw(fakeCanvas(), W, H);
});
