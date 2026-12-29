/* Crumbs and Crumb Clash: tiny Cubos sweep a dining table under two giants. The plan meets the pacing rules; sweeping clears the table and standing still buries it, for any number of children of any size;
   a sneeze blows away whoever is not ducking and a look flicks off whoever moves, and both are soon back; whoever walks off leaves no part of the table unswept; in Crumb Clash the cleaner side wins. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import { sfx } from '../src/audio/sound.js';
import crumbs, { AWAY, GONE } from '../src/games/crumbs/game.js';
import clash from '../src/games/crumbs/versus.js';
import { BURP, COMES, EVENTS, LANDS, ROUND, timeline, WALK } from '../src/games/crumbs/plan.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

for (const k in sfx) if (typeof sfx[k] === 'function') sfx[k] = () => {};      /* (there is no sound here) */
const DT = 1 / 30, W = 1920, H = 1080;
/* child i of n, `size` the length of their torso, both hands `to` (-1..1) of their reach to the side, down in a squat or not */
function stand(i, n, { to = 0, down = false, size = 0.15 } = {}){
  const p = pose.players[i], x = (i + 0.5) / n, drop = down ? size * 0.7 : 0, at = (dx, up) => ({ x: x + dx * size * H / W, y: 0.5 - up * size + drop, v: 1 }), lm = Array.from({ length: 33 }, () => at(0, 0));
  lm[11] = at(-0.34, 0); lm[12] = at(0.34, 0); lm[23] = at(-0.25, -1); lm[24] = at(0.25, -1);
  Object.assign(p, { present: true, centre: { x, y: 0.5 + drop }, scale: size * 2.4, lm, clm: null, hands: { left: { ...at(to * 0.7, -0.4), vx: 0, vy: 0, speed: 0 }, right: { ...at(to * 0.7, -0.4), vx: 0, vy: 0, speed: 0 } } });
}
function players(n, o){ pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n, o); }
/* until: a time, or a test. does(i, g): what child i does now (stand's options) */
const run = (g, n, until, does = () => ({})) => { while (typeof until === 'number' ? g.t < until - 1e-9 : !until(g)){ for (let i = 0; i < n; i++) if (pose.players[i].present) stand(i, n, does(i, g)); g.step(DT, W, H); assert.ok(g.t < 100); } return g; };
const sweep = (i, g) => ({ to: Math.sin(g.t * 5 + i) }), good = (i, g) => { const ask = g.asks(); return ask === 'duck' ? { down: true } : ask === 'freeze' ? {} : sweep(i, g); };
const at = (kind) => EVENTS.find(e => e.kind === kind).at;

test('two test games: 90 s, no hand dots, one together and one against each other', () => {
  for (const g of [crumbs, clash]){ assert.ok(LABS.some(l => l.id === g.id) && !GAMES.some(l => l.id === g.id)); assert.equal(g.secs, 90); assert.equal(g.noHands, true); }
  assert.equal(typeof crumbs.create(2).teamTotal, 'function'); assert.equal(clash.create(2).teamTotal, undefined);
});

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline()); assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('sweeping keeps the table clean to the end, whatever their size and however many play', () => {
  for (const n of [1, 2, 3, 4]) for (const size of [0.08, 0.2]){
    players(n, { size }); const g = run(crumbs.create(4), n, (h) => h.over, (i, h) => ({ ...good(i, h), size }));
    assert.equal(g.buried, null, `${n} playing, size ${size}`); assert.ok(g.t >= ROUND - DT); assert.ok(g.teamTotal() > 150 * n);
    for (let i = 0; i < n; i++) assert.ok(g.score[i] > 100);
  }
});

test('standing still gets them buried, and that is no win', () => {
  for (const n of [1, 4]){ players(n); const g = run(crumbs.create(4), n, (h) => h.over); assert.ok(g.buried > 15 && g.buried < 75, `at ${g.buried}`); assert.equal(g.teamTotal(), 0); }
});

test('a sneeze blows away whoever is up, and they are soon back; whoever ducks stays', () => {
  players(2); const g = run(crumbs.create(2), 2, at('sneeze') + LANDS.sneeze + 0.2, (i, h) => i ? good(i, h) : sweep(i, h));
  assert.ok(g.kids[0].away); assert.equal(g.kids[1].away, null);
  run(g, 2, g.t + AWAY, sweep); assert.equal(g.kids[0].away, null);
});

test('a giant who looks flicks off whoever moves; salt shakers stay, and get a clean table for it', () => {
  players(2); const g = run(crumbs.create(2), 2, (h) => h.act?.kind === 'notice' && h.act.t > LANDS.notice + 0.6, (i, h) => i ? good(i, h) : sweep(i, h));
  assert.ok(g.t < at('notice') + 7); assert.ok(g.kids[0].away); assert.equal(g.kids[1].away, null);
  players(1); const s = run(crumbs.create(1), 1, (h) => h.act?.kind === 'notice', good); run(s, 1, (h) => !h.act, good); assert.equal(s.caught, 0); assert.ok(s.mess[0] < 0.2);
});

test('one giant to begin with, and each who comes brings more crumbs; a face shows on the way in, and never at the table unless it bends down', () => {
  players(1); const g = crumbs.create(1), at = (i) => g._giant(i, g.t).head, fell = [];
  assert.deepEqual(COMES.map((_, i) => g._near(i)), [1, 0, 0, 0]);
  for (const [n, from] of [[1, 3], [2, 30], [3, 60]]){ run(g, 1, from, good); g.heat = 1; const was = g.next; let n0 = 0; const add = g._add; g._add = function(kind, ...a){ if (kind === 'crumb') n0 += a[1]; return add.call(this, kind, ...a); }; for (let k = 0; k < 150; k++){ g.heat = 1; stand(0, 1, good(0, g)); g.step(DT, W, H); if (g.asks() === 'sweep') for (let i = 0; i < n; i++) if (!g.act || g.act.who !== i) assert.ok(at(i).y < -0.15); } g._add = add; fell.push(n0); assert.equal(COMES.filter((_, i) => g._near(i) === 1).length, n); assert.ok(g.next >= was); }
  assert.ok(fell[0] < fell[1] && fell[1] < fell[2], fell + '');
  run(g, 1, COMES[3] + WALK * 0.4, good); assert.ok(at(3).y > 0.1);
  run(g, 1, (h) => h.over, good); assert.ok(COMES.every((_, i) => g._near(i) === 0));
});

test('whoever walks off leaves their part of the table to the others', () => {
  players(3); const g = run(crumbs.create(4), 3, 10, good); assert.ok(g._lane(0).mid < 0.3);
  pose.players[2].present = false; run(g, 3, 10 + GONE + 1, good); assert.ok(g._area(0)[1] > g._lane(1).mid); assert.equal(g._row().length, 2);
  assert.ok(g.things.every(m => m.state !== 'rest' || (m.x >= g._area(0)[0] - 1e-9 && m.x <= g._area(0)[1] + 1e-9)));
});

test('Crumb Clash: the side that sweeps wins, as a team, and a child alone sweeps the whole table', () => {
  players(4); const g = run(clash.create(4), 4, (h) => h.over, (i, h) => i < 2 ? {} : good(i, h));
  assert.equal(g.buried, null); assert.deepEqual(g.winner(), [2, 3]); const v = g.tally().map(r => r.value); assert.ok(v[2] === v[3] && v[2] > v[0]);
  players(1); assert.equal(run(clash.create(4), 1, 5, good).winner(), null);
});

test('it draws at every stage with the save stack balanced, before the first step too; the mouse can sweep', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => (o[k] = v, true) });
  for (const G of [crumbs, clash]) for (const n of [1, 4]){
    players(n); const g = G.create(n); g.draw(c, W, H); g.startStep(DT, W, H);
    for (const e of EVENTS) for (const d of [0.7, 1.8, 3]){ run(g, n, Math.min(e.at + d, BURP + 1.5), good); g.draw(c, W, H); }
    g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H);
  }
  players(1); const b = run(crumbs.create(1), 1, (h) => h.buried != null); b.draw(c, W, H); assert.equal(depth, 0);
  const m = crumbs.create(1); pose.mouse.active = true; while (m.t < 12){ Object.assign(pose.mouse, { x: 0.5 + 0.3 * Math.sin(m.t * 5), y: 0.5 }); m.step(DT, W, H); } pose.mouse.active = false; assert.ok(m.score[0] > 5);
});
