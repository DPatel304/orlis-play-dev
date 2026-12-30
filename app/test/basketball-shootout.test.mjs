/* Basketball Shootout, in first person: everyone shoots hoops at once. The plan meets the pacing rules; the hands on screen go where the child's go; a push up is one shot, however long
   the hands stay up, with one hand or two; the ball's physics (rim, board, net) decides, and on the first level every shot goes in; above it a shot has to be timed, straight and
   as hard as the last; baskets in a row make it harder and pay more, a miss makes it easier; golden balls pay double; a miss costs nothing; a child the camera loses keeps their
   hands and their ball; a ball on its way in as the time runs out counts; the mouse can play. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { timeline, ROUND, GOLD, GLIDES, RELOAD, TOP, STEP, PAYS, goldAt, glideAt, OWN, swayOf } from '../src/games/basketball-shootout/game.js';
import { aim, court, FAR, fly, goesIn, project, RIM, RIM_Y, BOARD } from '../src/games/basketball-shootout/court.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* n children standing in a row, their hands holding a ball at the chest; T a torso length in the picture */
const T = 0.125;
function players(n){
  pose.mouse.active = false; pose.mouse.clicks = 0;
  pose.players.forEach((p, i) => {
    const x = (i + 0.5) / Math.max(1, n), lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })); lm[0].y = 0.3; lm[11].y = lm[12].y = 0.4;
    Object.assign(p, { present: i < n, centre: { x, y: 0.5 }, scale: T * 2.4, lm: i < n ? lm : null, hands: { left: {}, right: {} } });
    if (i < n) hold(i, -0.35);
  });
}
/* child i's hands, up and across from the shoulders (torso lengths); only: just this one (0 left, 1 right) */
function hold(i, up, across = 0, only = null){
  const { lm, centre } = pose.players[i];
  for (const n of [0, 1]) if (only == null || only === n) for (const k of [15, 13]) Object.assign(lm[k + n], { x: centre.x + ((n ? 0.3 : -0.3) + across) * T * 9 / 16, y: 0.4 - up * T, v: 1 });
}
const hands = (i, up, both = true, across = 0) => hold(i, up ? 1.1 : -0.35, across, both ? null : 1);
const run = (g, secs, each = () => {}) => { for (const end = g.t + secs - 1e-9; g.t < end;){ each(g); g.step(DT, W, H); } return g; };
const shoot = (g, i, n = 1, across = 0) => { for (let k = 0; k < n; k++){ hands(i, true, true, across); run(g, 0.3); hands(i, false, true, across); run(g, 0.5); } return g; };
const at = (n, t, level = 0) => { players(n); const g = game.create(n); for (const k of g.kids) Object.assign(k, { level, sway: swayOf(court(n), level) }); return run(g, t); };
/* a child who shoots once a second */
const steady = (i) => (g) => hands(i, g.t % 1 < 0.4);

test('on Home (0276): 90 s, one move, the whole body, no move card or words in play', () => {
  assert.ok(GAMES.some(g => g.id === 'basketball-shootout') && !LABS.some(g => g.id === 'basketball-shootout'));
  assert.equal(game.secs, 90); assert.deepEqual(game.moves, ['lift']); assert.equal(game.noHands, true);
  const g = game.create(2); assert.equal(g.card, undefined); assert.equal(g.hud().words, undefined); assert.equal(g.howTo().move, 'shoot'); assert.equal(game.palms, true, 'the palms are followed');
});

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('hands up is one shot, however long they stay up; one hand is enough, and lowering them brings the next ball', () => {
  const g = at(1, 1); hands(0, true); run(g, 2); assert.equal(g.shots[0], 1); assert.equal(g.score[0], 1);
  hands(0, false); run(g, 0.4); hands(0, true, false); run(g, 0.3); assert.equal(g.shots[0], 2);
});

test('a hand the camera loses for a frame is not a second shot, and nobody shoots faster than the balls come', () => {
  const g = at(1, 1); hands(0, true); run(g, 0.6);
  for (const w of [15, 16]) pose.players[0].lm[w].v = 0; run(g, DT); for (const w of [15, 16]) pose.players[0].lm[w].v = 1; run(g, 0.5); assert.equal(g.shots[0], 1);
  hands(0, false); run(g, 0.5); const from = g.shots[0]; let k = 0;
  run(g, 5, () => hands(0, (k++ >> 2) % 2)); assert.ok(g.shots[0] - from <= 5 / RELOAD + 1);
});

test('every shot goes in while the hoops stand still, and only for the child who shot it', () => {
  const g = shoot(at(2, 1), 0, 8); run(g, 1.8); assert.deepEqual(g.made.slice(0, 2), [8, 0]); assert.ok(g.score[0] >= 8); assert.equal(g.score[1], 0);
});

test('on the first level every shot goes in, however the hoop glides', () => {
  for (const { from, secs } of GLIDES) for (let k = 0; k < 8; k++){ const g = at(1, from + secs * k / 8); shoot(g, 0); run(g, 1.5); assert.equal(g.made[0], 1); }
});

test('higher up a gliding hoop has to be timed: straight at it goes in, far to the side comes down beside it and costs nothing', () => {
  const [{ from, secs }] = GLIDES, lands = 1.05;
  const middle = shoot(at(1, from + secs - lands, TOP), 0); run(middle, 1.5); assert.equal(middle.score[0], PAYS[TOP]);
  const side = shoot(at(1, from + secs * 1.25 - lands, TOP), 0); run(side, 1.5); assert.equal(side.shots[0], 1); assert.equal(side.score[0], 0); assert.equal(side.kids[0].level, TOP - 1, 'and the next is easier');
  run(side, 3); assert.equal(side.balls.length, 0, 'and the ball is gone');
});

test('at the top a ball goes where the hands send it: to the side they are on, and short after a soft push', () => {
  const lob = (over, across = 0) => { const g = at(1, 1, TOP); Object.assign(g.kids[0], over); hands(0, true, true, across); while (!g.balls.length) g.step(DT, W, H); return g.balls[0]; };
  const straight = lob({}), short = lob({ usual: 100 }), right = lob({}, 0.5);
  assert.ok(Math.abs(straight.vx) < 0.05); assert.ok(right.vx > 0.2, 'to the right'); assert.ok(short.vz < straight.vz - 0.2, 'short');
  assert.equal(OWN[0], 0); assert.ok(OWN.every((o, k) => !k || o > OWN[k - 1]));
});

test('the ball is a real one: dead centre drops through, the board banks it in, the rim throws a short one out, and it never passes through either', () => {
  const p = { x: 0, y: 1.8, z: 1.3, t: 0 }, throwTo = (x, z) => ({ ...p, ...aim(p, x, z) }), still = () => 0;
  assert.ok(goesIn(throwTo(0, FAR), still)); assert.ok(!goesIn(throwTo(0.5, FAR), still)); assert.ok(!goesIn(throwTo(0, FAR - 0.6), still));
  const heard = []; fly(throwTo(0, FAR - 0.27), 3, still, (what) => heard.push(what)); assert.ok(heard.includes('rim') && heard.includes('miss') && heard.includes('ground'));
  const bank = []; fly({ ...throwTo(0, FAR + 0.75) }, 3, still, (what) => bank.push(what)); assert.ok(bank.includes('board'));
  const b = { ...throwTo(0, FAR + 0.75) }; for (let t = 0; t < 2; t += 0.01){ fly(b, t, still); if (Math.abs(b.x) < 0.3 && b.y > RIM_Y + 0.1 && b.y < RIM_Y + 0.4) assert.ok(b.z < FAR + BOARD.z + 0.02, 'in front of the board'); }
});

test('the hands and the ball stay on screen for a child the camera has lost', () => {
  const drawn = (g) => { const seats = g._seats(); return seats.map(i => g.ballAt(i)); };
  const g = at(2, 1); pose.players[1].present = false; pose.players[1].lm = null; run(g, 1);
  assert.equal(drawn(g).length, 2); assert.ok(drawn(g).every(b => [b.x, b.y, b.z].every(Number.isFinite))); assert.ok(g.kids[1].held === 1);
});

test('the hands go where the child\'s go: to the side, up, and tilted', () => {
  const g = at(1, 1), rest = g.ballAt(0); hold(0, 0.2, 0.5); run(g, 0.5); const b = g.ballAt(0); assert.ok(b.x > rest.x + 0.1 && b.y > rest.y + 0.05);
  hold(0, 0.4, 0, 1); run(g, 0.5); assert.ok(g.ballAt(0).tilt > 0.1);
});

test('baskets in a row make a hoop glide wider, leave more of the aim to them and pay more, for that child only', () => {
  const g = shoot(at(2, 1), 0, STEP); run(g, 1.1); assert.deepEqual(g.kids.slice(0, 2).map(k => k.level), [1, 0]);
  for (let l = 1; l <= TOP; l++){ assert.ok(PAYS[l] >= PAYS[l - 1]); for (const n of [1, 2, 3, 4]) assert.ok(swayOf(court(n), l) > swayOf(court(n), l - 1)); }
});

test('the hoops never jump, stay on the screen and never touch, however different their levels', () => {
  for (let t = 0; t <= ROUND; t += DT){ assert.ok(Math.abs(glideAt(t)) <= 1); assert.ok(Math.abs(glideAt(t + DT) - glideAt(t)) < 0.1); }
  for (let t = 0; t < GLIDES[0].from; t += 0.1) assert.equal(glideAt(t), 0);
  for (const n of [1, 2, 3, 4]){
    const C = court(n), edge = (slot, x) => project(W, H, C.yaw(slot), x, RIM_Y, FAR).x;
    assert.ok(edge(0, -C.sway - RIM) > 0 && edge(n - 1, C.sway + RIM) < W);
    for (let k = 1; k < n; k++) assert.ok((C.yaw(k) - C.yaw(k - 1)) * FAR > BOARD.w + swayOf(C, TOP) - swayOf(C, 0), 'apart');
  }
});

test('a golden ball pays double', () => { const g = at(1, GOLD[0][0] + 0.2); shoot(g, 0); run(g, 1.5); assert.equal(g.score[0], 2); });

test('a ball on its way in as the time runs out counts, once; nothing thrown after that does', () => {
  const g = at(2, ROUND - 0.4); g.kids[0].level = 0; hands(0, true); run(g, 0.5); assert.equal(g.over, true); assert.equal(g.score[0], 0);
  g.finish(W, H); assert.equal(g.score[0], 2); hands(0, false);
  for (let t = 0; t < 2.5; t += DT){ hands(1, t > 1); g.holdStep(DT, W, H); }
  assert.deepEqual(g.score.slice(0, 2), [2, 0]);
});

test('the most points wins; a tie is nobody; a child who never shoots loses nothing; a child alone just has a score', () => {
  players(2); const g = run(game.create(2), ROUND, steady(0)); assert.equal(g.winner(), 0); assert.equal(g.score[1], 0);
  assert.deepEqual(g.tally().map(r => r.color), [PLAYER_COLORS[0], PLAYER_COLORS[1]]); g.score[1] = g.score[0]; assert.equal(g.winner(), -1);
  assert.equal(at(1, 1).winner(), null);
});

test('children coming and going keep their places and their points', () => {
  const g = shoot(at(3, 1), 1, 2); run(g, 1.5); const x = g.yaw(1);
  pose.players[1].present = false; run(g, 2); pose.players[1].present = true; pose.players[1].centre.x = 0.95; run(g, 1); assert.equal(g.yaw(1), x); assert.equal(g.score[1], 2);
});

test('the mouse can play it: a click is a shot', () => {
  players(1); pose.mouse.active = true; const g = run(game.create(1), 1);
  for (let k = 0; k < 3; k++){ pose.mouse.clicks++; run(g, 0.7); } run(g, 1); assert.equal(g.score[0], 3); pose.mouse.active = false;
});

test('it draws at every stage with the save stack balanced', () => {
  const st = { depth: 0, min: 0 }, c = new Proxy(() => c, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'save' ? () => { st.depth++; } : k === 'restore' ? () => { st.min = Math.min(st.min, --st.depth); } : () => c, set: () => true, apply: () => c });
  players(4); const g = game.create(4); g.draw(c, W, H); g.startStep(DT, W, H);
  for (const t of [2, 14, 27, 35, 47, 76, 88]){ run(g, t - g.t, steady(1)); g.draw(c, W, H); }
  g.resultsView(true); g.draw(c, W, H); assert.deepEqual(st, { depth: 0, min: 0 });
});

test('what is drawn never twitches: a hand the camera is unsure of from picture to picture, or a palm found and lost, moves the drawn ball only a little at a time', () => {
  const g = at(1, 1), p = pose.players[0]; hold(0, 0.1); p.lm[13].y += 0.05; p.lm[14].y += 0.05; run(g, 1); let was = g.ballAt(0), most = 0;
  for (let k = 0; k < 90; k++){
    p.lm[15].v = p.lm[14].v = k % 2; p.hands.right = k % 6 < 3 ? { palmConf: 0.9, x: p.lm[16].x, y: p.lm[16].y - 0.03, cx: p.lm[16].x, cy: p.lm[16].y } : {}; p.scale = T * 2.4 * (k % 2 ? 1.05 : 0.95);
    g.step(DT, W, H); const b = g.ballAt(0); most = Math.max(most, Math.hypot(b.x - was.x, b.y - was.y)); was = b;
  }
  assert.ok(most < 0.004, `${most.toFixed(4)} m in one step`); assert.equal(g.shots[0], 0);
});

test('a child the camera has lost keeps their hands as they were for 3 seconds, then they come to rest, grey', () => {
  const g = at(1, 1), p = pose.players[0]; hold(0, 0.3, 0.4); run(g, 0.5); const was = g.ballAt(0);
  pose.admit = new Set([0]); Object.assign(p, { present: false, lm: null, goneAt: pose.clock(), lostFor: 0 }); run(g, 1); assert.ok(Math.abs(g.ballAt(0).x - was.x) < 0.01);
  p.lostFor = 4; run(g, 2); assert.ok(Math.abs(g.ballAt(0).x) < 0.01); assert.equal(g.shots[0], 0); pose.admit = null; p.goneAt = null;
});
