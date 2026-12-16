/* Pip's Way Home: the story is data (every node reachable, four choices on every way through), every way leads home, the igloos hide Pip in a
   different one each game and a wrong igloo is a surprise then a fresh pick, the team chooses by leaning and jumping, the trail's moves sparkle and never hold
   the story up, the narrator's lines are words on the screen, a whole story takes about four to five minutes, and every phase draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { STORY, SURPRISES, dealIgloos, leader, sideOf, thirdOf, reachable, trekSecs, SETTLE, HOLD, PICKED, SLIDE, STRETCH, BEATS, SURPRISE, FOUND, AUTO_PICK } from '../src/games/pips-way-home/game.js';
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
/* play the choice that is up now, way `way` (lean that way, or jump there), until it is picked */
function choose(g, n, way){
  assert.equal(g.phase, 'choose');
  const node = g.here, picked = () => g.phase !== 'choose';
  let took;
  if (node.move === 'lean'){ players(n, Array(n).fill(way ? 0.7 : -0.7)); took = run(g, SETTLE + HOLD + 1, null, picked); players(n); }
  else { const x = node.kind === 'find' ? [0.2, 0.5, 0.8][way] : way ? 0.8 : 0.2; took = run(g, SETTLE + HOLD + 1, () => { for (let i = 0; i < n; i++) if (g.t - g.jumpAt[i] > 0.5) g._jumped(i, x); }, picked); }
  assert.ok(took < SETTLE + HOLD + 1, 'picked once the ring filled');
  assert.equal(g.way, way);
}
/* play until a choice is up (the scenes and the trails play by themselves) */
const toChoice = (g, max = 120) => run(g, max, null, () => g.phase === 'choose');

test('a Labs game, not on Home yet, with no clock and no hand dots; Treasure Trail is listed no more', () => {
  assert.ok(GAMES.some(g => g.id === 'pips-way-home'));   /* (on Home since 2026-12-16) */
  assert.ok(![...GAMES, ...LABS].some(g => g.id === 'treasure-trail'));
  assert.equal(game.endless, true); assert.equal(game.noHands, true); assert.deepEqual(game.moods, ['team']);
});

test('the story: every node reachable, every way goes on to Pip, and every way through has four choices', () => {
  const all = reachable();
  assert.deepEqual([...all].sort(), Object.keys(STORY.nodes).sort());
  const paths = [];
  const walk = (id, forks) => { const n = STORY.nodes[id]; if (n.kind === 'end'){ paths.push(forks); return; } if (n.kind === 'fork') n.ways.forEach(w => walk(w.to, forks + 1)); else walk(n.next, forks + (n.kind === 'find' ? 1 : 0)); };
  walk(STORY.start, 0);
  assert.equal(paths.length, 8, 'eight different journeys');
  assert.ok(paths.every(f => f === 4), 'four choices on every journey');
  for (const n of Object.values(STORY.nodes)) if (n.kind === 'trek') for (const [kind, line] of n.acts){ assert.ok(['hop', 'duck', 'reach', 'run', 'lean'].includes(kind)); assert.ok(line && line.length <= 40, 'a short line: ' + line); }
});

test('the igloos: Pip in one, a surprise in each of the others, and Pip in a different igloo from game to game', () => {
  const seen = new Set();
  for (let s = 1; s < 40; s++){ let a = s * 2654435761 >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const d = dealIgloos(r); assert.deepEqual([...d].sort(), ['pip', ...SURPRISES].sort()); seen.add(d.indexOf('pip')); }
  assert.equal(seen.size, 3);
});

test('the team\'s choice: the most children win; a tie goes to the average lean, else the way already ahead; an opened igloo takes no votes', () => {
  assert.equal(leader([0, 0, 1]), 0);
  assert.equal(leader([1, 0], { leans: [0.8, -0.3], move: 'lean' }), 1);
  assert.equal(leader([1, 0], { move: 'jump', keep: 0 }), 0);
  assert.equal(leader([-1, -1]), -1);
  assert.equal(leader([2, 2, 0], { n: 3 }), 2);
  assert.equal(leader([1, 1, 0], { n: 3, open: [true, false, true] }), 0);
  assert.equal(sideOf(0.3, 0.5), 0); assert.equal(sideOf(0.53, 0.47), 1); assert.equal(sideOf(0.52, null), -1);
  assert.deepEqual([0.2, 0.5, 0.8].map(thirdOf), [0, 1, 2]);
});

test('a whole story: four choices, a wrong igloo is a silly surprise then a fresh pick, Pip found, home, and the game ends', () => {
  players(2);
  const g = game.create(2, { seed: 7 });
  toChoice(g); assert.equal(g.node, 'cross'); choose(g, 2, 0);
  toChoice(g); assert.equal(g.node, 'hilltop'); assert.equal(g.friend, 'hare'); choose(g, 2, 1);
  toChoice(g); assert.equal(g.node, 'lights'); choose(g, 2, 0);
  toChoice(g); assert.equal(g.node, 'igloos');
  const wrong = [0, 1, 2].find(i => i !== g.pipAt);
  choose(g, 2, wrong);
  run(g, PICKED + 0.1); assert.equal(g.phase, 'surprise'); assert.ok(g.opened[wrong]);
  run(g, SURPRISE + 0.1); assert.equal(g.phase, 'choose', 'pick again'); assert.equal(g.openWays[wrong], false);
  choose(g, 2, g.pipAt);
  run(g, PICKED + 0.1); assert.equal(g.phase, 'found'); assert.equal(g.found, true);
  run(g, 120); assert.equal(g.over, true); assert.equal(g.teamTotal(), 1);
  assert.match(g.summary(2), /brought Pip home/);
});

test('the narrator\'s lines are words on the screen, short, one after another; nothing is spoken', () => {
  players(1);
  const g = game.create(1, { seed: 3 }), lines = new Set();
  run(g, 40, () => { const w = g.hud().words; if (w) lines.add(w.text); });
  assert.ok(lines.has('Pip loves sliding on the ice')); assert.ok(lines.has('Crack! Pip is floating away!')); assert.ok(lines.has('Waddle after Pip!'));
  for (const l of lines) assert.ok(l.length <= 40, l);
});

test('nobody choosing: after a while the story picks a way, so nothing gets stuck', () => {
  players(1);
  const g = game.create(1, { seed: 5 });
  toChoice(g);
  players(0);
  const took = run(g, AUTO_PICK + 8, null, () => g.phase !== 'choose');
  assert.ok(took >= AUTO_PICK - 0.1 && took < AUTO_PICK + 6);
});

test('on the trail: a jump at a beat sparkles, a duck at an arch sparkles, nobody moving costs nothing (the trail takes the same time)', () => {
  players(1);
  const g = game.create(1, { seed: 9 });
  run(g, 30, null, () => g.phase === 'trek' && g.act && g.act.kind === 'hop');
  assert.equal(g.node, 'waddle');
  const before = g.met;
  run(g, STRETCH, () => { if (g.act && g.act.kind === 'hop' && BEATS.some(at => Math.abs(g.act.k - at) < 0.1) && g.t - g.jumpAt[0] > 0.5) g._jumped(0); });
  assert.ok(g.met - before >= 4, 'most hops met');
  const h = game.create(1, { seed: 9 }); toChoice(h);
  const quiet = game.create(1, { seed: 9 }); players(0); const t = toChoice(quiet);
  assert.equal(quiet.node, 'cross'); assert.ok(Math.abs(quiet.t - h.t) < 0.2, 'the same length either way');
});

test('a whole story takes about four to five minutes (the children a second late at each choice)', () => {
  players(2);
  const g = game.create(2, { seed: 11 });
  for (const way of [1, 0, 1]){ toChoice(g); run(g, 1); choose(g, 2, way); }
  toChoice(g); run(g, 1); choose(g, 2, (g.pipAt + 1) % 3); run(g, PICKED + SURPRISE + 0.2);
  run(g, 1); choose(g, 2, g.pipAt);
  run(g, 200);
  assert.equal(g.over, true);
  assert.ok(g.t > 210 && g.t < 320, 'took ' + g.t.toFixed(0) + ' s');
});

test('every phase draws (scenes, choices, trails and their slides, the surprises, found, home)', () => {
  players(3);
  const g = game.create(3, { seed: 2 }), c = canvas();
  let frames = 0, guard = 0;
  const each = () => { if (guard++ % 7 === 0){ g.draw(c, W, H); frames++; } };
  toChoice(g); run(g, 0.5, each); choose(g, 3, 1);
  run(g, 120, each, () => g.phase === 'choose'); choose(g, 3, 0);
  run(g, 120, each, () => g.phase === 'choose'); choose(g, 3, 1);
  run(g, 120, each, () => g.phase === 'choose');
  choose(g, 3, (g.pipAt + 2) % 3); run(g, PICKED + SURPRISE, each);
  choose(g, 3, g.pipAt); run(g, 200, each);
  assert.ok(g.over); assert.ok(frames > 300);
  g.resultsView(true); g.draw(c, W, H);
});

test('the story scenes come in close on the characters, and the friend on the trail is drawn bigger (the playtest, 2026-12-16)', async () => {
  const { SCENE_ZOOM, LEADER } = await import('../src/games/pips-way-home/game.js');
  for (const key of ['colony', 'hare', 'walrus', 'party']){
    const [k, fx, fy] = SCENE_ZOOM[key];
    assert.ok(k >= 1.3 && k <= 1.5, key + ' comes in: ' + k);
    assert.ok(fx > 0.3 && fx < 0.7 && fy > 0.6 && fy < 0.8, key + ' is focused on the characters, by the ground');
  }
  for (const key of ['crossroads', 'hilltop', 'floes', 'lights', 'igloos']) assert.equal(SCENE_ZOOM[key], undefined, key + ' keeps its whole view (its ways line up with the cards)');
  assert.ok(LEADER >= 1.3, 'the friend leading the trail is bigger');
});
