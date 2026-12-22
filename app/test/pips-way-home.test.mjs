/* Pip's Way Home, the puppet show: the acts are data (one moment to join in in each but the last), it plays by itself with nobody moving, the children's moves
   sparkle, a jump by an igloo opens it, a wrong one is a surprise, it lasts about three minutes, no words are shown, and every act draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { dealIgloos, thirdOf, SURPRISES, SURPRISE, CURTAIN } from '../src/games/pips-way-home/game.js';
import { ACTS, JOIN, stateAt } from '../src/games/pips-way-home/show.js';
import { sfx } from '../src/audio/sound.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
function body(x, lean){
  const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })), sw = 0.1;
  lm[11] = { x: x - sw / 2 + lean * sw, y: 0.35, v: 1 }; lm[12] = { x: x + sw / 2 + lean * sw, y: 0.35, v: 1 };
  lm[23] = { x: x - sw * 0.4, y: 0.6, v: 1 }; lm[24] = { x: x + sw * 0.4, y: 0.6, v: 1 };
  return lm;
}
function players(n, leans = []){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.2;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? body(x, leans[i] || 0) : null;
    p.hands.left = { x: x - 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 };
  });
}
const run = (g, secs, each, until) => { for (let t = 0; t < secs && !g.over; t += DT){ if (each) each(); g.step(DT, W, H); if (until && until()) return t; } return secs; };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
/* play until act `id` asks its children to join in */
const toJoin = (g, id) => run(g, 200, null, () => g.node === id && g.asked);

test('on Home, with no clock and no hand dots; Treasure Trail is listed no more', () => {
  assert.ok(GAMES.some(g => g.id === 'pips-way-home'));
  assert.ok(![...GAMES, ...LABS].some(g => g.id === 'treasure-trail'));
  assert.equal(game.endless, true); assert.equal(game.noHands, true); assert.deepEqual(game.moods, ['team']);
});

test('the show is mostly watched: six acts, five moments to join in, the curtains clear of each, and every sound is a real one', () => {
  assert.equal(ACTS.length, 6);
  assert.deepEqual(ACTS.filter(a => a.join).map(a => a.join.move), ['reach', 'jump', 'duck', 'lean', 'jump']);
  for (const a of ACTS){
    if (a.join){ assert.ok(a.join.at >= CURTAIN + 3, a.id + ' is watched first'); assert.ok(a.join.at + JOIN <= a.secs - CURTAIN, a.id + ' ends before the curtains close'); }
    for (const [at, name] of a.sounds) assert.equal(typeof sfx[name], 'function', a.id + ' ' + at + ' ' + name);
    for (const p of a.cast) assert.deepEqual(p.keys.map(k => k[0]), p.keys.map(k => k[0]).sort((x, y) => x - y), a.id + ' keys in order');
  }
});

test('a puppet glides between the keys that name a number, waits at an empty key, and holds its pose', () => {
  const p = { who: 'pip', s: 100, keys: [[0, { x: 0, pose: 'flap' }], [2, {}], [4, { x: 1 }], [5, { pose: 'stand' }]] };
  assert.equal(stateAt(p, 1).x, 0); assert.equal(stateAt(p, 3).x, 0.5); assert.equal(stateAt(p, 3).going, 0.5); assert.equal(stateAt(p, 9).x, 1);
  assert.equal(stateAt(p, 4.5).pose, 'flap'); assert.equal(stateAt(p, 5).pose, 'stand');
});

test('the igloos: Pip in one, a surprise in each of the others, and Pip in a different igloo from show to show; the friend changes too', () => {
  const at = new Set(), friends = new Set();
  for (let seed = 1; seed < 40; seed++){ const g = game.create(1, { seed }); assert.deepEqual([...g.inside].sort(), ['pip', ...SURPRISES].sort()); at.add(g.pipAt); friends.add(g.friend); }
  assert.equal(at.size, 3); assert.deepEqual([...friends].sort(), ['hare', 'walrus']);
  assert.equal(dealIgloos(() => 0).length, 3); assert.deepEqual([0.2, 0.5, 0.8].map(thirdOf), [0, 1, 2]);
});

test('nobody moves: the show still plays to the end, Pip is found, and it takes about three minutes', () => {
  for (const n of [0, 2]){
    players(n); const g = game.create(2, { seed: 7 }), words = [];
    run(g, 300, () => { if (g.hud().words) words.push(g.hud().words); });
    assert.equal(g.over, true); assert.equal(g.found, true); assert.equal(g.met, 0); assert.equal(g.choices, 3, 'the wrong igloos first');
    assert.ok(g.t > 150 && g.t < 200, 'took ' + g.t.toFixed(0) + ' s'); assert.equal(words.length, 0, 'nothing written');
    assert.match(g.summary(2), /brought Pip home/);
  }
});

test('the move card is up only while the children are asked, and a child doing the move sparkles', () => {
  players(2); const g = game.create(2, { seed: 3 }); let up = 0, secs = 0;
  run(g, 300, () => { secs += DT; if (g.card()) up += DT; });
  assert.ok(up / secs < 0.4, 'mostly watched: ' + (up / secs).toFixed(2));
  const each = { ice: g => g._did(0), sea: g => g._jumped(0), snow: g => g._did(0), night: () => players(1, [0.7]) };
  for (const [id, act] of Object.entries(each)){
    players(1); const h = game.create(1, { seed: 3 }); toJoin(h, id); assert.equal(h.met, 0);
    run(h, JOIN - 0.5, () => act(h)); assert.ok(h.met >= 3, id + ' ' + h.met); players(1);
  }
});

test('a jump by an igloo opens it: a wrong one is a surprise first, then another can be opened, and Pip comes out', () => {
  players(1); const g = game.create(1, { seed: 7 }); toJoin(g, 'igloos');
  const wrong = [0, 1, 2].find(i => i !== g.pipAt), xs = [0.2, 0.5, 0.8];
  assert.deepEqual(g.asks().open, [true, true, true]);
  g._jumped(0, xs[wrong]); assert.notEqual(g.openAt[wrong], null); assert.equal(g.found, false); assert.equal(g.asks(), null, 'the surprise plays');
  g._jumped(0, xs[g.pipAt]); assert.equal(g.found, false, 'no igloo opens during a surprise');
  run(g, SURPRISE + 0.1); g._jumped(0, xs[g.pipAt]); assert.equal(g.found, true); assert.equal(g.asks(), null);
  run(g, 60); assert.equal(g.over, true); assert.equal(g.teamTotal(), 1);
});

test('a jump by an igloo that is open already opens the nearest one still shut', () => {
  players(1); const g = game.create(1, { seed: 7 }); toJoin(g, 'igloos');
  for (let i = 0; i < 3 && !g.found; i++){ g._jumped(0, 0.5); run(g, SURPRISE + 0.1); }
  assert.equal(g.found, true);
});

test('the Cubos in the front row never stand on top of each other', () => {
  players(4); pose.players.forEach(p => { if (p.centre) p.centre.x = 0.5; });
  const g = game.create(4, { seed: 1 }); run(g, 4);
  const xs = [...g.kidX].sort((a, b) => a - b); for (let i = 1; i < 4; i++) assert.ok(xs[i] - xs[i - 1] > 0.13, xs.join(' ')); assert.ok(xs[0] >= 0.19 && xs[3] <= 0.81);
});

test('every act draws, to the last curtain and behind the results', () => {
  players(3); const g = game.create(3, { seed: 2 }), c = canvas(); let n = 0;
  run(g, 300, () => { if (n++ % 9 === 0) g.draw(c, W, H); });
  assert.ok(g.over && n > 4000); g.resultsView(true); g.draw(c, W, H);
});
