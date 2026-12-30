/* Two-Headed Cubo: two children share one Cubo, each one arm and one leg of it, and race another pair to the car. The plan meets the pacing rules; an arm moves only while its own child's hands
   are together and a leg only when its own child jumps; to walk, the legs take turns; three jobs in each room, each needing both of them (push together, hold the boot or the hose for the other one, swap the fruit), then through the door; what is dropped or missed lies a little way off until they fetch it; a child with
   no partner is both sides; the pair that is away first wins together; with one Cubo there is no race; the mouse can play. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { L, pose } from '../src/tracking/pose.js';
import game, { timeline, ENTRY, FAR, FIRST, JOBS, PAN, POP, REACH, ROUND, SLIP, STAGES, STATIONS, TUMBLE } from '../src/games/two-headed-cubo/game.js';
import { ROOM } from '../src/games/two-headed-cubo/art.js';
import game3d, { STAGES_3D } from '../src/games/two-headed-cubo/3d/game.js';
import { checkTimeline } from '../src/games/pacing.js';
import { byId, GAMES, LABS } from '../src/games/index.js';

const sign = (s) => s ? 1 : -1, DT = 1 / 30, W = 1920, H = 1080, SIZE = 0.15;
/* child i: hand { x, y } both hands held there together (torso lengths from the middle of the shoulders; else they hang), up: how high a jump is (body sizes) */
function stand(i, n, { hand = null, up = 0, size = SIZE } = {}){
  const p = pose.players[i], x = (i + 0.5) / n, at = (dx, dy) => ({ x: x + dx * size * H / W, y: 0.45 + (dy - up * 2.4) * size, v: 1 }), lm = Array.from({ length: 33 }, () => at(0, 0));
  for (const [s, ...ids] of [[-1, L.L_SHOULDER, L.L_HIP, L.L_KNEE, L.L_ANKLE], [1, L.R_SHOULDER, L.R_HIP, L.R_KNEE, L.R_ANKLE]]) ids.forEach((id, k) => { lm[id] = at(s * 0.3, [0, 1, 1.8, 2.6][k]); });
  const put = (s) => hand ? at(hand.x + s * 0.08, hand.y) : at(s * 0.45, 0.95);
  Object.assign(p, { present: true, centre: { x, y: 0.5 - up * 2.4 * size }, scale: size * 2.4, lm, clm: null, hands: { left: put(-1), right: put(1) } });
}
function players(n){ pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n); }
const steps = (g, secs, each = () => {}) => { for (let k = 0; k < secs / DT - 1e-6; k++){ each(k * DT); g.step(DT, W, H); } return g; };
/* child i does what the game needs of them: the hands, and a jump (0.4 s in the air, then 0.4 s down) */
const air = Array(4).fill(-9), helper = (i, n) => (g) => { const { hand, jump } = g.help(i); if (g.t < air[i]) air[i] = -9; if (jump && g.t - air[i] > 0.8) air[i] = g.t; const u = (g.t - air[i]) / 0.4; stand(i, n, { hand, up: u < 1 ? Math.sin(u * Math.PI) * 0.15 : 0 }); };
const play = (g, n, who, until = ROUND) => { while (!g.over && g.t < until){ for (const i of who) helper(i, n)(g); g.step(DT, W, H); } return g; };
/* the children in `who` jump together */
const hop = (g, n, ...who) => { const t = g.t; steps(g, 0.9, () => who.forEach(i => { const u = (g.t - t) / 0.4; stand(i, n, { up: u < 1 ? Math.sin(u * Math.PI) * 0.15 : 0 }); })); };
const start = (n) => { players(n); return steps(game.create(n), 1); };

test('on Home (0284), in 3D (0291): 90 s, the whole body, no words or move card in play, both rules in How to play', () => {
  assert.ok(byId(game.id) && ![...GAMES, ...LABS].some(g => g.id === game.id), 'the 2D one is hidden (0291)');
  assert.equal(game.secs, ROUND); assert.equal(ROUND, 90); assert.equal(game.noHands, true);
  const g = game.create(4); assert.equal(g.card, undefined); assert.equal(g.hud().words, undefined); assert.deepEqual(g.howTo().steps.map(s => s.move), ['clap', 'jump']);
  assert.ok(STAGES.length === 3 && STAGES.every(s => s.length === 3));
});

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('pairs are made left to right, and a child with no partner is both sides', () => {
  const pairs = (n) => { const g = start(n); return g.pairs.map((p, k) => g._who(k)); };
  assert.deepEqual(pairs(4), [[0, 1], [2, 3]]); assert.deepEqual(pairs(3), [[0, 1], [2, 2]]); assert.deepEqual(pairs(2), [[0, 1]]); assert.deepEqual(pairs(1), [[0, 0]]);
  const g = start(4); pose.players[1].present = false; assert.deepEqual(g._who(0), [0, 0]);
});

test('an arm moves only while its own child holds both hands together', () => {
  const g = start(2), { hands } = g.pairs[0].b, y = () => hands.map(h => h.y), [l, r] = y();
  steps(g, 1, () => stand(1, 2, { hand: { x: 0.5, y: -0.4 } })); assert.ok(y()[1] < r - 0.2 && Math.abs(y()[0] - l) < 0.05);
  steps(g, 1, () => { stand(1, 2); Object.assign(pose.players[1].hands, { left: { x: 0.6, y: 0.35 }, right: { x: 0.9, y: 0.35 } }); });      /* (both up, but apart) */
  assert.ok(Math.abs(y()[1] - r) < 0.05);
});

test('a small child\'s arm reaches as far as a grown-up\'s', () => {
  const far = [0.09, 0.2].map(size => { players(2); const g = game.create(2); steps(g, 3, () => stand(1, 2, { size, hand: { x: 0.7, y: 0.2 } })); return g.pairs[0].b.hands[1].x - STATIONS[0]; });
  assert.ok(Math.abs(far[0] - far[1]) < 0.01 && Math.abs(far[0] - REACH * 0.7) < 0.03, far.join());
});

test('three jobs, one after another; the shirt needs both of them at the same time; then out through the door, a pause, and the camera follows', () => {
  const g = start(2), p = g.pairs[0];
  play(g, 2, [0], g.t + 3); assert.deepEqual(p.jobs[0].held, [true, false]); assert.equal(p.score, 0);
  steps(g, 1, () => stand(0, 2)); play(g, 2, [1], g.t + 2); assert.deepEqual(p.jobs[0].held, [false, true]); assert.equal(p.score, 0, 'one after the other is not together'); assert.equal(p.b.shirt, false);
  play(g, 2, [0, 1], g.t + 3); assert.equal(p.b.shirt, true); assert.ok(p.job >= 1 && p.stage === 0);
  while (p.stage === 0){ play(g, 2, [0, 1], g.t + DT); assert.ok(g.t < 40); }
  assert.ok(p.b.boots.every(Boolean) && p.b.hats.every(Boolean)); assert.equal(p.score, 3); assert.equal(p.b.to, ROOM + ENTRY);
  assert.ok(g._cam(p) < ROOM, 'the camera waits'); hop(g, 2, 0); hop(g, 2, 1); assert.equal(p.b.to, ROOM + ENTRY, 'and so do they'); steps(g, PAN); assert.ok(g._cam(p) > ROOM);
});

const place = (g, stage, job, x = stage * ROOM + STATIONS[job]) => { const p = g.pairs[0]; Object.assign(p, { stage, job, jobs: g._jobs(stage) }); p.b.to = p.b.x = x; steps(g, 1); return p; };

test('to walk the legs take turns: the same leg again only wobbles, and both at once sit the Cubo down and it drops what it holds', () => {
  const g = start(2), p = place(g, 1, 0, ROOM + 4.5), far = g._left(p); assert.ok(far >= 2);
  hop(g, 2, 1); assert.equal(g._left(p), far - 1); hop(g, 2, 1); assert.equal(g._left(p), far - 1);
  const o = p.b.hands[0].hold = { ...p.jobs[0].things[0], state: 'held' }; p.jobs[0].things[0] = o; pose.players[0].hands = {};
  hop(g, 2, 0, 1); assert.ok(p.sit > g.t - 1); assert.equal(p.b.hands[0].hold, null); assert.ok(o.state === 'drop' || o.state === 'floor');
});

test('hands that come apart drop the thing; they hop there in turns, pick it up and carry on', () => {
  const g = start(2), p = place(g, 0, 1), hat = p.jobs[1].things[0];
  while (hat.state !== 'held'){ helper(0, 2)(g); stand(1, 2); g.step(DT, W, H); assert.ok(g.t < 9); }
  steps(g, SLIP / 2, () => stand(0, 2)); assert.equal(hat.state, 'held', 'a moment is forgiven');
  steps(g, SLIP + TUMBLE + 0.1, () => stand(0, 2)); assert.equal(hat.state, 'floor'); assert.ok(Math.abs(hat.x - p.b.x) > FAR / 2); assert.ok(g._left(p) >= 1);
  play(g, 2, [0, 1], g.t + 8); assert.equal(p.b.hats[1].id, hat.id, 'on the other one\'s head'); assert.ok(p.score >= 1);
});

test('a boot goes on when one holds it at the other one\'s foot and the other one jumps', () => {
  const g = start(2), p = place(g, 0, 2);
  hop(g, 2, 0); hop(g, 2, 1); assert.deepEqual(p.b.boots, [false, false], 'no boot there yet');
  play(g, 2, [0], g.t + 3); assert.ok(p.b.hands[0].hold); assert.ok(g._ready(p, 1) && !g._ready(p, 0));
  const { hand } = g.help(0), t = g.t; steps(g, 0.4, () => { stand(0, 2, { hand }); stand(1, 2, { up: Math.sin(Math.min(1, (g.t - t) / 0.4) * Math.PI) * 0.15 }); });
  assert.deepEqual(p.b.boots, [false, true]); assert.equal(p.b.hands[0].hold, null);
});

test('the fruit is swapped, hand to hand, before it goes in the bowls', () => {
  const g = start(2), p = place(g, 1, 0), job = p.jobs[0], [straw, orange] = job.things;
  play(g, 2, [0], g.t + 4); assert.equal(straw.state, 'held'); assert.ok(!job.swapped);
  while (!job.swapped){ play(g, 2, [0, 1], g.t + DT); assert.ok(g.t < 20); }
  assert.ok(p.b.hands[1].hold === straw && p.b.hands[0].hold === orange); play(g, 2, [0, 1], g.t + 4); assert.ok(p.score >= 1);
});

test('the pump works only while the other one holds the hose, two jumps each', () => {
  const g = start(2), p = place(g, 2, 2), job = p.jobs[2];
  hop(g, 2, 0); assert.deepEqual(job.jumps, [0, 0]);
  play(g, 2, [1], g.t + 2); assert.ok(job.held[1]); while (!job.half[0]){ play(g, 2, [0, 1], g.t + DT); assert.ok(job.jumps[1] === 0 && g.t < 20); }
  play(g, 2, [0, 1], g.t + 12); assert.deepEqual(job.jumps, [2, 2]); assert.ok(p.home != null);
});

test('a jump throws the toast up on the other side; a slice nobody catches falls on the floor and can still be fetched', () => {
  const g = start(2), p = place(g, 1, 1), [l, r] = p.jobs[1].things;
  hop(g, 2, 0); assert.equal(r.state, 'fly'); assert.equal(l.state, 'wait'); steps(g, POP + TUMBLE); assert.equal(r.state, 'floor'); assert.equal(p.score, 0);
  play(g, 2, [0, 1], g.t + 12); assert.ok(p.score >= 1);
});

test('one, two, three and four who all help get to the car in time, and the round ends once everybody is away', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const g = play(game.create(n), n, [...Array(n).keys()]);
    assert.ok(g.pairs.every(p => p.home != null), `${n}: ${g.pairs.map(p => p.score)} of ${JOBS}`); assert.ok(g.over && g.t < ROUND);
  }
});

test('one child alone gets to the car, in a round made for four as the shell makes it: hands together in the middle, or each hand moving the arm on its own side (the playtest, 2026-12-29)', () => {
  for (const G of [game, game3d]) for (const seat of [0, 2]) for (const apart of [0, 0.45]){
    players(0); const g = G.create(4); let hop = -9;
    const child = () => {
      const { hand, jump } = g.help(seat); if (jump && g.t - hop > 0.8) hop = g.t; const u = (g.t - hop) / 0.4;
      stand(seat, 4, { hand: hand && { x: 0, y: hand.y }, up: u < 1 ? Math.sin(u * Math.PI) * 0.15 : 0 });
      if (hand && apart) for (const [n, h] of ['left', 'right'].entries()) pose.players[seat].hands[h].x += sign(n) * apart * SIZE * H / W;
    };
    child(); for (let k = 0; k < 30; k++) g.startStep(DT, W, H); pose.admit = new Set([seat]);
    try { while (!g.over){ child(); g.step(DT, W, H); } } finally { pose.admit = null; }
    assert.equal(g.pairs.length, 1, 'no second Cubo with nobody in it'); assert.ok(g.pairs[0].home != null, `${G.id} seat ${seat} apart ${apart}: ${g.pairs[0].score} of ${JOBS}`); assert.equal(g.teamTotal(), JOBS); assert.equal(g.winner(), null);
  }
});

test('the pair that is away first gets the extra points and wins together', () => {
  players(4); const g = play(game.create(4), 4, [2, 3]);
  assert.equal(g.pairs[1].score, JOBS + FIRST); assert.deepEqual(g.winner(), [2, 3]);
  assert.deepEqual(g.tally().map(r => r.value), [g.pairs[0].score, g.pairs[0].score, JOBS + FIRST, JOBS + FIRST]);
  assert.equal(g.teamTotal, undefined); g.pairs[0].score = g.pairs[1].score; assert.equal(g.winner(), -1);
});

test('one Cubo is no race: everybody did it together', () => {
  players(2); const g = play(game.create(2), 2, [0, 1]); assert.equal(g.winner(), null); assert.equal(g.teamTotal(), JOBS);
});

test('the mouse is the joined hands, and a click a jump', () => {
  players(1); const m = pose.mouse, g = game.create(1), p = g.pairs[0], point = (x, y) => { Object.assign(m, { active: true, x: g._px(p, STATIONS[p.job] + x) / W, y: g._py(p, y) / H }); steps(g, 1.2); };
  point(0.15, 0.3); assert.equal(p.b.shirt, true); place(g, 0, 2);
  point(0.3, 0.68); assert.ok(p.b.hands[1].hold); point(0.1, 0.84); m.clicks = (m.clicks || 0) + 1; steps(g, 0.1); assert.deepEqual(p.b.boots, [false, true]); m.active = false;
});

test('in 3D (on Home, 0291): the same jobs and the same rules, two pairs side by side, and everybody gets home', () => {
  assert.ok(GAMES.some(g => g.id === game3d.id) && !LABS.some(g => g.id === game3d.id)); assert.equal(game3d.noHands, true); assert.ok(game3d.timeline === game.timeline);
  assert.deepEqual(STAGES_3D.map(s => s.map(j => j.icon)), STAGES.map(s => s.map(j => j.icon)));
  for (const n of [1, 2, 3, 4]){ players(n); const g = play(game3d.create(n), n, [...Array(n).keys()]); assert.ok(g.pairs.every(p => p.home != null), `${n}: ${g.pairs.map(p => p.score)} of ${JOBS}`); }
});

test('it draws at every stage with the save stack balanced, before the first step too', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  for (const G of [game, game3d]) for (const n of [1, 4]){ players(n); const g = G.create(n), who = [...Array(n).keys()]; g.draw(c, W, H); for (let t = 2; !g.over; t += 2){ play(g, n, who, t); g.draw(c, W, H); } g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H); }
  for (const G of [game, game3d]) G.cover(c, 600, 600);
  assert.equal(depth, 0);
});
