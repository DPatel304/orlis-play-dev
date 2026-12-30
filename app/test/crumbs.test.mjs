/* Crumbs and Crumb Clash: tiny Cubos sweep a dining table under eating giants, for as long as they can. The first 90 s meet the pacing rules; sweeping lasts long and standing still does not, for any number of children of any size;
   giants come by with new plates, faceless at the table; whoever walks off leaves no part of the table unswept; in Crumb Clash the side that is covered first has lost. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import { sfx } from '../src/audio/sound.js';
import crumbs, { GONE, HOP } from '../src/games/crumbs/game.js';
import clash from '../src/games/crumbs/versus.js';
import { DISHES, GAP, LEAVE, rate, timeline, visit, WALK } from '../src/games/crumbs/plan.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

for (const k in sfx) if (typeof sfx[k] === 'function') sfx[k] = () => {};      /* (there is no sound here) */
const DT = 1 / 30, W = 1920, H = 1080;
/* child i of n, `size` the length of their torso, both hands `to` (-1..1) of their reach to the side */
function stand(i, n, { to = 0, size = 0.15 } = {}){
  const p = pose.players[i], x = (i + 0.5) / n, at = (dx, up) => ({ x: x + dx * size * H / W, y: 0.5 - up * size, v: 1 }), lm = Array.from({ length: 33 }, () => at(0, 0)), hand = () => ({ ...at(to * 0.7, -0.4), vx: 0, vy: 0, speed: 0 });
  lm[11] = at(-0.34, 0); lm[12] = at(0.34, 0); lm[23] = at(-0.25, -1); lm[24] = at(0.25, -1);
  Object.assign(p, { present: true, centre: { x, y: 0.5 }, scale: size * 2.4, lm, clm: null, hands: { left: hand(), right: hand() } });
}
function players(n, o){ pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n, o); }
/* until: a time, or a test. does(i, g): what child i does now (stand's options) */
const run = (g, n, until, does = () => ({})) => { while (typeof until === 'number' ? g.t < until - 1e-9 : !until(g)){ for (let i = 0; i < n; i++) if (pose.players[i].present) stand(i, n, does(i, g)); g.step(DT, W, H); assert.ok(g.t < 400); } return g; };
const sweep = (i, g) => ({ to: Math.sin(g.t * 5 + i) }), over = (g) => g.over;

test('two test games with no clock and no hand dots, one together and one against each other', () => {
  assert.ok(GAMES.some(g => g.id === 'crumbs') && LABS.some(g => g.id === 'crumb-clash'), 'Crumbs on Home (0284), Crumb Clash a test game');
  for (const g of [crumbs, clash]){ assert.equal(g.endless, true); assert.equal(g.noHands, true); assert.deepEqual(g.moves, ['sweep']); }
  assert.equal(typeof crumbs.create(2).teamTotal, 'function'); assert.equal(clash.create(2).teamTotal, undefined);
});

test('the first 90 s meet every pacing rule', () => {
  const r = checkTimeline(timeline()); assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('whoever sweeps lasts long, whatever their size and however many play, and whoever stands still does not; the crumbs always win in the end', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const still = run(crumbs.create(4), n, over); assert.ok(still.buried > 12 && still.buried < 45, `still: ${still.buried}`);
    for (const size of [0.08, 0.2]){
      players(n, { size }); const g = run(crumbs.create(4), n, over, (i, h) => ({ ...sweep(i, h), size }));
      assert.ok(g.buried > 70 && g.buried < 200, `${n} playing, size ${size}: ${g.buried}`); assert.equal(g.teamTotal(), g.lasted); assert.ok(Math.abs(g.lasted - g.buried) < 0.11);
    }
  }
});

test('others come by in turn with a plate of something new, stay longer and longer, and are gone before they come again; the crumbs only get thicker', () => {
  for (let n = 0; n < 40; n++){ const v = visit(n), next = visit(n + 3); assert.equal(next.who, v.who); assert.ok(v.leaves > v.lands + 5 && v.leaves + LEAVE <= next.at); assert.notEqual(v.dish, visit(n + 1).dish); assert.ok(v.dish > 0 && v.dish < DISHES.length); assert.equal(visit(n + 1).at - v.at, GAP); }
  for (let t = 0; t < 200; t += 10) for (const n of [1, 2, 3]) assert.ok(rate(t + 10, n) > rate(t, n) && rate(t, n + 1) > rate(t, n));
});

test('a face shows on the way in and out, and never at the table', () => {
  const g = crumbs.create(1), y = (i) => g._giant(i, g.t).head.y;
  for (g.t = 0; g.t < 200; g.t += 0.1) for (let i = 0; i < 4; i++) if (g._seat(i).near === 1) assert.ok(y(i) < -0.18);
  const v = visit(1); for (const t of [v.at + WALK * 0.4, v.leaves + LEAVE * 0.6]){ g.t = t; assert.ok(y(v.who) > 0.1); }
});

test('a plate lands with a thump: everybody hops, and soon sweeps again', () => {
  const v = visit(1); players(2); const g = run(crumbs.create(2), 2, v.lands + 0.1, sweep);
  assert.ok(g.kids[0].hop > 0 && g.kids[1].hop > 0); assert.ok(g.things.some(m => m.kind === 'whole' && m.dish === v.dish) && g.things.some(m => m.kind === 'chip' && m.dish === v.dish));
  run(g, 2, g.t + HOP, sweep); assert.equal(g.kids[0].hop, 0);
});

test('whoever walks off leaves their part of the table to the others', () => {
  players(3); const g = run(crumbs.create(4), 3, 10, sweep); assert.ok(g._lane(0).mid < 0.3);
  pose.players[2].present = false; run(g, 3, 10 + GONE + 1, sweep); assert.ok(g._area(0)[1] > g._lane(1).mid); assert.equal(g._row().length, 2);
  assert.ok(g.things.every(m => m.state !== 'rest' || (m.x >= g._area(0)[0] - 1e-9 && m.x <= g._area(0)[1] + 1e-9)));
});

test('Crumb Clash: the side that is covered first has lost, as a team, and a child alone sweeps the whole table', () => {
  players(4); const g = run(clash.create(4), 4, over, (i, h) => i < 2 ? {} : sweep(i, h));
  assert.equal(g.lost, 0); assert.deepEqual(g.winner(), [2, 3]); const v = g.tally().map(r => r.value); assert.ok(v[0] === 0 && v[2] === v[3] && v[2] > 0);
  players(1); assert.equal(run(clash.create(4), 1, 5, sweep).winner(), null);
});

test('Crumb Clash lets the side that is behind off: fewer new crumbs, and fewer from the other side', () => {
  players(4); const g = run(clash.create(4), 4, 2, sweep), landed = (mess) => { g.things = []; g.mess = mess; g._add('crumb', 0, 400); return g.things.filter(m => m.x1 > 0.5).length; };
  assert.ok(Math.abs(landed([0.3, 0.3]) - 200) < 50); assert.ok(landed([0.2, 0.5]) < 80); assert.ok(landed([0.5, 0.2]) > 320);
  const over = (mess) => { g.mess = mess; let n = 0; for (let k = 0; k < 200; k++){ const m = { kind: 'crumb', x: 0.2, z: 0, size: 1 }; g._off(m, 0, 1); if (m.over) n++; } return n; };
  assert.ok(over([0.3, 0.3]) > 190 && over([0.2, 0.5]) < 60 && over([0.5, 0.2]) > 190);
});

test('it draws at every stage with the save stack balanced, before the first step too; the mouse can sweep', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => (o[k] = v, true) });
  for (const G of [crumbs, clash]) for (const n of [1, 4]){
    players(n); const g = G.create(n); g.draw(c, W, H); g.startStep(DT, W, H);
    for (let v = 0; v < 4; v++) for (const t of [visit(v).at + 2, visit(v).lands - 0.2, visit(v).lands + 0.3]){ run(g, n, (h) => h.t >= t || h.over, sweep); g.draw(c, W, H); }
    run(g, n, over); g.draw(c, W, H);
    g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H);
  }
  assert.equal(depth, 0);
  const m = crumbs.create(1); pose.mouse.active = true; while (m.t < 12){ Object.assign(pose.mouse, { x: 0.5 + 0.3 * Math.sin(m.t * 5), y: 0.5 }); m.step(DT, W, H); } pose.mouse.active = false; assert.ok(m.score[0] > 5);
});

test('Crumb Clash says what its numbers count: how clean each side is, or the crumbs a child alone swept', () => {
  for (const n of [1, 2]){ players(n); const g = clash.create(4); run(g, n, (h) => h.t >= 1, sweep); assert.equal(g.unit, n > 1 ? null : 'crumbs'); }
});
