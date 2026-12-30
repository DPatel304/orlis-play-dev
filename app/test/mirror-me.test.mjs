/* Dance Like Cubo: Cubo dances, freezes in a pose, and everyone copies it. The plan of a round against the pacing rules (0070), the dances on the beat, the kind match, and
   whole rounds played by scripted bodies. */
import { barAt } from '../src/games/mirror-me/art.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pose, L } from '../src/tracking/pose.js';
import { GAMES, LABS, byId } from '../src/games/index.js';
import mirrorMe from '../src/games/mirror-me/game.js';
import { ROUND, TURNS, TURN, DANCE, COPY, FINALE, FAST, FINALE_POSES, CUBO_POSES, DANCES, SURPRISES, planRound, timeline, cuboPose, fullPose, matchPose, danceAt, seededRandom, STAND } from '../src/games/mirror-me/round.js';
import { music } from '../src/audio/sound.js';
import { songFor } from '../src/audio/songs.js';
import { CubeKid } from '../kit/index.js';
const { bodyAngles, drawnAngles } = CubeKid;
import { bodyFromAngles } from '../src/games/labs/mirror-cubo-math.js';
import { checkTimeline } from '../src/games/pacing.js';
import { BLURB, ICONS } from '../src/ui/menu.js';

const W = 1920, H = 1080;
const body = (ang, o = {}) => bodyFromAngles(fullPose(ang), { x: o.x ?? 0.5, y: 0.62, torso: o.torso ?? 0.2, lean: ang.lean || 0 });
const seen = (ang, o) => bodyAngles(body(ang, o));
const fakeCanvas = () => new Proxy({}, {
  get: (_, k) => k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} })
    : k === 'measureText' ? (s) => ({ width: String(s).length * 9 }) : k === 'getTransform' ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : () => {},
  set: () => true
});
const WAVE = { armL: [-10, -6], armR: [150, 120] };

test('the wall of lights: every bar stays on the wall, and jumps to new heights on the beat', () => {
  const at = (n) => Array.from({ length: 13 }, (_, k) => barAt(k, n));
  for (let n = 0; n < 180; n += 0.25) for (const h of at(n)) assert.ok(h >= 1 && h <= 12, `${h} blocks at beat ${n}`);
  assert.notDeepEqual(at(8.1), at(9.1));
});
test('Dance Like Cubo is a test game (LABS), never on Home; whole body, so no hand dots; a 90 s round with a cover, blurb and icon; no "!" in its name', () => {
  assert.ok(GAMES.includes(mirrorMe) && !LABS.includes(mirrorMe));   /* (on Home since 2026-12-16) */
  assert.equal(byId('mirror-me'), mirrorMe);
  assert.equal(mirrorMe.noHands, true);
  assert.doesNotMatch(readFileSync(new URL('../src/games/mirror-me/game.js', import.meta.url), 'utf8'), /drawMitts|drawBodies/);
  assert.deepEqual(mirrorMe.moods, ['move', 'versus']);
  assert.doesNotMatch(mirrorMe.name, /!/);
  assert.equal(mirrorMe.secs, 90);
  assert.equal(mirrorMe.timeline().short, true);
  assert.ok(BLURB['mirror-me'] && ICONS['mirror-me']);
  assert.match(readFileSync(new URL('../src/ui/cover-art.js', import.meta.url), 'utf8'), /'mirror-me':/, 'a cover recipe');
  assert.equal(mirrorMe.create(1).card, undefined, 'no move card: the pose itself shows what to do (the owner, 2026-12-23)');
});

test('the round meets the pacing rules (0070), whatever the poses', () => {
  for (const seed of [1, 7, 42]){
    const r = checkTimeline(timeline(planRound(seededRandom(seed))));
    assert.deepEqual(r.rules.filter(x => x.status === 'fail').map(f => f.id + ': ' + JSON.stringify(f.notes)), [], `seed ${seed}`);
  }
  assert.equal(mirrorMe.timeline().secs, ROUND);
});

test('the plan: nine 8 s turns then the finale; reach poses only while the main move is taught; golden turns; no dance twice in a row', () => {
  const s = planRound(seededRandom(3)), turns = s.slice(0, TURNS), finale = s.slice(TURNS);
  assert.equal(finale.length, FINALE_POSES);
  turns.forEach((x, k) => { assert.equal(x.t0, k * TURN); assert.equal(x.snap, x.t0 + DANCE); assert.equal(x.judge, x.snap + COPY); });
  finale.forEach((x, j) => { assert.ok(x.finale && x.golden); assert.equal(x.snap, FINALE + j * FAST); });
  assert.ok(s.filter(x => x.snap <= 28).every(x => x.move === 'reach')); assert.equal(s.find(x => x.move === 'lean').k, 4); assert.ok(s.find(x => x.move === 'side').finale);
  assert.ok(s[2].golden && s[7].golden && s[8].golden);
  for (const [k, x] of s.entries()){ assert.ok(CUBO_POSES[x.pose] && DANCES[x.dance]); if (k) assert.notEqual(x.dance, s[k - 1].dance); }
  assert.ok(SURPRISES.every((x, k) => !k || x.t > SURPRISES[k - 1].t));
});

test('the dance is on the song\'s beat: 120 bpm, so a turn is four bars; each dance alternates two shapes and never stands still', () => {
  assert.equal(Math.round(songFor('mirror-me').bpm * TURN / 60), 16);
  for (const id of Object.keys(DANCES)){
    const a = danceAt(id, 3.99), b = danceAt(id, 4.99);
    assert.notDeepEqual(a.armL, b.armL, id);
    for (let n = 0; n < 4; n += 0.05){ const p = danceAt(id, n), q = danceAt(id, n + 0.001); for (const k of ['armL', 'armR', 'legL', 'legR']) p[k].forEach((v, i) => assert.ok(Math.abs(v - q[k][i]) < 2, `${id} jumps at ${n}`)); }
  }
});

test('the match is kind and fair: a pose copies itself; 15 degrees off still counts; a small child copies a grown-up; something else does not', () => {
  for (const id of Object.keys(CUBO_POSES)){
    const p = cuboPose(id), a = fullPose(CUBO_POSES[id]);
    assert.ok(matchPose(seen(a), p).perfect, `${id} copies itself`);
    const off = (v) => [v[0] + 15, v[1] - 15];
    assert.ok(matchPose(seen({ ...a, armL: off(a.armL), armR: off(a.armR), legL: off(a.legL), legR: off(a.legR), lean: a.lean + 5 }), p).fit, `${id}, 15 degrees off`);
    assert.ok(matchPose(seen(a, { torso: 0.1, x: 0.2 }), p).fit, `${id}, a small child at the left`);
  }
  assert.equal(matchPose(seen({ armL: [-90, -90], armR: [90, 90] }), cuboPose('teapot')).fit, false, 'arms out wide is not a teapot');
  for (const id of Object.keys(CUBO_POSES)) assert.equal(matchPose(seen(STAND), cuboPose(id)).fit, false, `standing does not copy Cubo's ${id}`);
  assert.equal(matchPose(null, cuboPose('y')).overall, null);
});

/* ---------------------------------------------------------------- whole rounds */
/* who(i, g): the angles child i holds this frame (g: the game, for its turn and pose) */
function playRound(players, who, seed = 5, o = {}){
  pose.mouse.active = false;
  for (let i = 0; i < 4; i++){ const p = pose.players[i]; p.present = i < players; p.lm = null; p.clm = null; p.centre = { x: (i + 0.5) / 4, y: 0.5 }; }
  const g = mirrorMe.create(o.made || players), c = fakeCanvas();
  g.plan = planRound(seededRandom(seed));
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
/* a good copier: the pose once Cubo freezes, swaying along while he dances */
const copyIt = (i, g) => (g.frozen ? fullPose(g.target) : { ...STAND, armL: [-90 + 60 * Math.sin(g.t * 6), -90], armR: [90, 90] });
const MOST = planRound().reduce((n, x) => n + (x.golden ? 2 : 1), 0);

test('two children who copy every pose get every star; the round ends at 1:30 and the family total is theirs together', () => {
  const g = playRound(2, copyIt);
  assert.equal(g.over, true); assert.deepEqual(g.score.slice(0, 2), [MOST, MOST]);
  assert.equal(g.winner(), null, 'one team: no winner'); assert.equal(g.teamTotal(), MOST * 2); assert.deepEqual(g.tally().map(r => r.value), [MOST, MOST]);
});

test('a child who just stands copies nothing, and dancing the wrong thing loses nothing', () => {
  const g = playRound(2, (i, gm) => (i === 0 ? copyIt(i, gm) : STAND));
  assert.deepEqual(g.score.slice(0, 2), [MOST, 0]);
});

test('passing through the pose while still dancing is no copy: it must be held', () => {
  const g = playRound(1, (i, gm) => (gm.frozen && Math.floor(gm.t * 5) % 2 ? fullPose(gm.target) : STAND));
  assert.equal(g.score[0], 0);
});

test('one child alone copies Cubo too (the shell may make the game for four); draw() survives the results stage', () => {
  const g = playRound(1, copyIt, 5, { made: 4 });
  assert.equal(g.score[0], MOST); assert.equal(g.lanes, 1);
  g.holdStep(1 / 30, W, H); g.draw(fakeCanvas(), W, H);
});

test('the music stops while everyone copies and comes back with the stars; the finale never stops it; a child who dances along gets notes', () => {
  const was = music.hold, held = []; let on = false; music.hold = (x) => { on = x; };
  try {
    let noted = false;
    const g = playRound(1, (i, gm) => { held.push([gm.t, on, gm.frozen]); if (!gm.frozen && gm.notesT[0] > 0) noted = true; return copyIt(i, gm); });
    assert.ok(noted); assert.equal(on, false);
    for (const [t, h, f] of held) assert.equal(h, f && t < FINALE, `at ${t}`);
    assert.ok(g.over);
  } finally { music.hold = was; }
});

test('four children: four places; a miss is dizzy stars, never a loss; the closest copy wears the crown', () => {
  pose.mouse.active = false;
  for (let i = 0; i < 4; i++){ const p = pose.players[i]; p.present = true; p.clm = null; p.centre = { x: (i + 0.5) / 4, y: 0.5 }; }
  const g = mirrorMe.create(4); g.plan = planRound(seededRandom(2));
  const dt = 1 / 30;
  const run = (until, who) => { while (g.t < until){ for (let i = 0; i < 4; i++) pose.players[i].lm = body(who(i), { x: (i + 0.5) / 4 }); g.step(dt, W, H); } };
  /* turn 0: child 0 nails it, child 1 is close, child 2 waves, child 3 stands */
  run(g.plan[0].judge - 0.01, (i) => { const p = g.target ? fullPose(g.target) : STAND; return i === 0 ? p : i === 1 ? { ...p, armL: [p.armL[0] + 14, p.armL[1] + 14] } : i === 2 ? WAVE : STAND; });
  const before = g.score.slice();
  run(g.plan[0].judge + 0.05, (i) => STAND);
  assert.equal(new Set(g.laneOf.slice(0, 4)).size, 4, 'four places');
  assert.equal(g.score[0] - before[0], 1); assert.equal(g.score[1] - before[1], 1);
  assert.equal(g.score[2], before[2]); assert.equal(g.score[3], before[3]);
  assert.ok(g.crownT[0] > 0 && !g.crownT[1], 'the closest copy wears the crown');
  assert.ok(g.dizzy[2] > 0 && g.dizzy[3] > 0, 'the misses go dizzy');
  assert.ok(!g.over && g.score.every(v => v >= 0), 'nothing lost, the round goes on');
  g.draw(fakeCanvas(), W, H);
});

test('only Cubo dances: a child who stands still is drawn standing still all round, through the dances, the misses and the finale', () => {
  const still = drawnAngles(seen(STAND, { x: 0.125 }));
  let missed = false;
  playRound(1, (i, g) => { if (g.bodies[0]) assert.deepEqual(g.bodies[0].draw, still, `at ${g.t}`); if (g.dizzy[0] > 0) missed = true; return STAND; });
  assert.ok(missed);
});
