/* Cubo Kart: a kart race with a part of the screen for each child. The plan meets the pacing rules; hands out go and hands down brake to a stop; a lean steers; whoever steers beats whoever does not,
   and nobody is ever stuck; what a rainbow cube gave is used with both arms up and does what it says; whoever is behind drives faster; running on the spot in the countdown gives a boost at GO; three laps, and the first over the line wins. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { COUNT, KARTS, LONGEST, ROUND, SPEED, timeline, handsOut } from '../src/games/turbo-cubo/game.js';
import { ahead, CRATER, EDGE, FLY, GUIDES, HALF, LAP, LAPS, overGap, placeAt, nearest, CUBES, ROAD, roadAt, VOLCANO } from '../src/games/turbo-cubo/track.js';
import polished from '../src/games/turbo-cubo/painted/game.js';
import { TIMES } from '../src/games/turbo-cubo/level.js';
import { HOVER, panesFor } from '../src/games/turbo-cubo/view3d.js';
import { songFor } from '../src/audio/songs.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* child i, both hands out in front (or to the sides, up or down), leaning `lean` (right is +) */
function stand(i, n, { lean = 0, hands = 'out' } = {}){
  const p = pose.players[i], x = (i + 0.5) / n, lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })), at = (k, dx, y) => { lm[k] = { x: x + dx, y, v: 1 }; }, dx = lean * 0.1;
  at(0, dx, 0.3); at(23, -0.04, 0.62); at(24, 0.04, 0.62);
  const [out, y] = { out: [0.03, 0.47], sides: [0.14, 0.4], up: [0.06, 0.12], down: [0.06, 0.7] }[hands];
  for (const [s, sh, el, wr] of [[-1, 11, 13, 15], [1, 12, 14, 16]]){ at(sh, dx + s * 0.05, 0.4); at(el, dx + s * 0.06, (0.4 + y) / 2); at(wr, dx + s * out, y); }
  const hand = (k) => ({ ...lm[k], vx: 0, vy: 0, speed: 0 });
  Object.assign(p, { present: true, centre: { x, y: 0.5 }, scale: 0.3, lm, clm: null, hands: { left: hand(15), right: hand(16) } });
}
function make(n){ pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n); const g = game.create(n); g.count = 0; return g; }
const run = (g, until, each = () => {}) => { while (g.t < until - 1e-9){ each(g); g.step(DT, W, H); } return g; };
const driver = (i, n) => (g) => stand(i, n, { lean: g.wantFor(i, 0.2) });

test('on Home (0284): 90 s, the whole body, and the plan meets every pacing rule', () => {
  assert.ok(GAMES.some(g => g.id === 'turbo-cubo') && !LABS.some(g => g.id === 'turbo-cubo'));
  assert.equal(game.secs, ROUND); assert.equal(ROUND, 90); assert.equal(game.noHands, true);
  const r = checkTimeline(timeline()); assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('the road is a closed loop that never comes near itself, and everything on it is on it', () => {
  const [a, b] = [placeAt(0), placeAt(LAP - 0.01)]; assert.ok(Math.hypot(a.X - b.X, a.Z - b.Z) < 1.5);
  for (let d = 0; d < LAP; d += 5){ const p = placeAt(d); for (let e = d + 40; e < d + LAP - 40; e += 5){ const q = placeAt(e); assert.ok(Math.hypot(p.X - q.X, p.Z - q.Z) > HALF * 2 + 4, `${d} and ${e}`); } }
  assert.ok(nearest(placeAt(100, 3).X, placeAt(100, 3).Z).far < 4); assert.ok(CUBES.every(([at, x]) => at >= 0 && at < 1 && Math.abs(x) < HALF)); assert.ok(ROAD.length > 300);
  assert.equal(ahead(LAP - 1, 1) > 0, true);
});

test('hands out go, in front, to the sides or up; hands down brake to a stop in about a second; a moment with them down, or hands the camera loses, change nothing', () => {
  const g = make(1), k = g.karts[0], go = (hands, secs) => run(g, g.t + secs, () => stand(0, 1, { hands }));
  for (const [hands, out] of [['out', true], ['sides', true], ['up', true], ['down', false]]){ stand(0, 1, { hands }); assert.equal(handsOut(pose.players[0]), out, hands); }
  go('out', 4); assert.ok(k.v > SPEED * 0.6); const v = k.v;
  go('down', 0.3); assert.ok(k.v > v * 0.9 && !k.brake); go('up', 1); assert.ok(k.v > v * 0.9 && !k.brake, 'arms up is not arms down');
  run(g, g.t + 2, () => { stand(0, 1, { hands: 'down' }); for (const w of [15, 16]) pose.players[0].lm[w].v = 0.1; }); assert.ok(k.v > v * 0.9 && !k.brake, 'lost by the camera');
  k.turbo = 3; go('down', 1.8); assert.ok(k.v === 0 && k.brake && !k.turbo, `${k.v}`); const d = k.d; go('down', 2); assert.equal(k.d, d);
  go('sides', 0.4); assert.ok(k.surge > 0.5); go('sides', 3); assert.ok(k.v > SPEED * 0.6);
});

test('a lean steers the way it goes', () => {
  for (const lean of [-0.8, 0.8]){ stand(0, 1, { lean }); const g = make(1); run(g, 1, () => stand(0, 1, { lean })); assert.ok(g.karts[0].steer * lean > 0.3, `${lean}: ${g.karts[0].steer}`); }
});

test('whoever steers beats whoever does not, who still gets round', () => {
  const g = run(make(2), ROUND, driver(0, 2));
  assert.ok(g.score[0] > g.score[1], g.score.join(' ')); assert.equal(g.winner(), 0); assert.ok(g.karts[1].d > SPEED * ROUND * 0.6, `${g.karts[1].d} m`);
});

test('both arms up uses what the cube gave, once', () => {
  for (const [kind, did] of [['rocket', g => g.karts[0].turbo > 0], ['ball', g => g.loose.some(o => o.kind === 'ball')]]){
    const g = run(make(1), 5, driver(0, 1)); g.karts[0].item = kind; g.karts[0].held = 0; assert.equal(g.helpFor(g.karts[0]), 'armsup');
    run(g, 7, () => stand(0, 1)); g.karts[0].item = kind; assert.ok(!did(g) || kind === 'rocket');
    let done = false; run(g, 9, () => { stand(0, 1, { hands: 'up' }); done ||= did(g) && !g.karts[0].item; }); assert.ok(done, kind);
  }
});

test('each child has a part of the screen, as big as the others, that together fill it', () => {
  for (const [n, parts] of [[1, 1], [2, 2], [3, 4], [4, 4]]){ const p = panesFor(n, W, H); assert.equal(p.length, parts); assert.equal(p.reduce((a, q) => a + q.w * q.h, 0), W * H); assert.equal(new Set(p.map(q => q.w + 'x' + q.h)).size, 1); }
});

test('only the children who are here race, with cubs in the places left; whoever comes later starts beside the last one', () => {
  make(1); const g = game.create(4); g.count = 0; run(g, 20);
  assert.equal(g.all.filter(k => !k.bear).length, 1); assert.equal(g.all.length, 8); assert.equal(g.panes(W, H).length, 1);
  stand(1, 2); g.step(DT, W, H); assert.equal(g.all.filter(k => !k.bear).length, 2); assert.ok(Math.abs(g.karts[1].d - g.karts[0].d) < 2);
});

test('a small Cubo helps only a child who is stuck, or holds something for the first time, and goes when they do the move (0298)', () => {
  const g = make(1), k = g.karts[0], hold = (hands, secs) => run(g, g.t + secs, () => stand(0, 1, { hands })); assert.equal(g.card, undefined);
  hold('out', 3); assert.equal(g.helpFor(k), null); k.item = 'ball'; k.held = 0; assert.equal(g.helpFor(k), 'armsup'); hold('up', 1.5); assert.ok(k.used && !k.item); assert.equal(g.helpFor(k), null);
  k.item = 'ball'; k.held = 0; assert.equal(g.helpFor(k), null, 'they know it now'); k.held = 4; assert.equal(g.helpFor(k), 'armsup', 'unless they forget'); k.item = null;
  hold('down', 2); assert.equal(g.helpFor(k), null); hold('down', 2); assert.equal(g.helpFor(k), 'armsout'); hold('out', 0.5); assert.equal(g.helpFor(k), null);
  Object.assign(k, { x: -8, still: 9 }); assert.equal(g.helpFor(k), 'steer'); k.still = 0; assert.equal(g.helpFor(k), null);
});

test('the loading screen teaches the moves one at a time (0298): run to rev, arms out to go, a lean round the bend, over a cube, arms up to use it', async () => {
  const { preview } = await import('../src/ui/loading/preview.js'), { howOf, linesOf } = await import('../src/games/round-start.js');
  const g = game.create(4), k = g.karts[0], p = preview(game, g), seen = []; assert.ok(howOf(g).quiet, 'said, not written');
  linesOf(howOf(g)).forEach((l, n) => { let rev = 0, bend = 0, went = 0, stood = false, had = false, used = false; for (let i = 0; i < l.secs * 30; i++){ p.step(DT, W, H, l.move, n); stood ||= g.count <= 0 && k.v < 0.5; rev = Math.max(rev, k.rev); bend = Math.max(bend, Math.abs(k.steer)); went = k.v; had ||= !!k.item; used ||= k.rocket; } seen.push({ rev, bend, went, stood, had, used }); assert.equal(g._seats().length, 1, 'one Cubo'); });
  const [rev, go, lean, cube, use] = seen; assert.ok(rev.rev > 0.3 && go.stood && go.went > SPEED * 0.6 && lean.bend > 0.3 && cube.had && !cube.used && use.used, JSON.stringify(seen)); assert.equal(g.over, false);
});

test('a cube hovers, then bursts into rainbow pieces that go away and shows what it gave, and a ball spins the kart it hits', () => {
  const g = run(make(1), 20, driver(0, 1)), k = g.karts[0], [at, x] = CUBES[3];
  g.loose = []; g.taken = g.taken.map(() => 0); Object.assign(k, { d: at * LAP - 0.5, x, up: 0, vy: 0, item: null }); g.step(DT, W, H);
  /* (hidden at first: arms up does nothing until the cube over the head has burst) */
  assert.ok(k.item && k.held < 0); assert.notEqual(g.helpFor(k), 'armsup'); run(g, g.t + HOVER * 0.8, () => stand(0, 1, { hands: 'up' })); assert.ok(k.item);
  let most = 0; run(g, g.t + HOVER * 0.4, () => { stand(0, 1); most = Math.max(most, g.bits.filter(b => b.kind === 'bit').length); }); assert.ok(k.held > 0 && most > 20);
  run(g, g.t + 1.6, driver(0, 1)); assert.ok(g.bits.every(b => b.age < b.life));
  Object.assign(k, { safe: 0, up: 0, vy: 0, turbo: 0 }); g._drop('ball', k.d + 1, k.x, 0, 5); g.step(DT, W, H); assert.ok(k.spin > 1 && k.wobble > 1);
  run(g, g.t + 1.4, driver(0, 1)); assert.ok(k.v < 1, `it stands still: ${k.v}`); run(g, g.t + 2.5, driver(0, 1)); assert.ok(k.v > SPEED * 0.6);
});

test('a hard turn slides: smoke and skid marks, and a long one gives a short boost when it ends; driving straight does none of it', () => {
  const g = make(1), k = g.karts[0], steer = (want, secs) => { for (let n = 0; n < secs * 30; n++){ k.auto = false; k.steer = want; g.t = 1; g._drive(k, DT); g._scene(DT); } };
  k.rest = 0; steer(0, 3); assert.equal(g.skids.length, 0); assert.equal(k.drift, 0);
  k.x = -5; steer(1, 1.1); assert.ok(k.drift > 0.9 && g.skids.length > 10 && g.bits.length, `${k.drift}`); assert.equal(k.turbo, 0);
  steer(0, 0.3); assert.ok(k.turbo > 0 && !k.rocket); steer(0, 4); assert.equal(g.skids.length, 0);
});

test('two karts that touch slide apart without a jump, side by side or from behind', () => {
  for (const [dx, dd, steer, faster] of [[2.6, 0, 1, 0], [0.4, 5, 0, 8]]){
    const g = run(make(2), 5, () => { stand(0, 2); stand(1, 2); }), [a, b] = g.karts; g.bears.forEach(q => { q.d += 200; });
    Object.assign(a, { x: -dx / 2, d: 100, v: SPEED + faster, vx: 0 }); Object.assign(b, { x: dx / 2, d: 100 + dd, v: SPEED, vx: 0 }); let most = 0, least = 9, touched = false;
    for (let n = 0; n < 60; n++){ const was = [a.x, b.x, a.d]; a.steer = steer; b.steer = -steer; for (const k of [a, b]){ k.auto = false; k.rest = 0; g._drive(k, DT); } g._bumps(DT); touched ||= a.touch > 0; most = Math.max(most, Math.abs(a.x - was[0]), Math.abs(b.x - was[1]), was[2] - a.d); least = Math.min(least, Math.hypot(b.x - a.x, ahead(a.d, b.d) * 0.7)); }
    assert.ok(touched && most < 0.4 && least > 1, `${most.toFixed(2)} m in one step, ${least.toFixed(2)} m apart`);
  }
});

test('nobody is held up for long behind a kart that stands still, and the loading screen teaches every move', async () => {
  const g = run(make(2), 6, () => { stand(0, 2); stand(1, 2); }), [a, b] = g.karts; g.bears.forEach(q => { q.d += 200; }); Object.assign(a, { d: 100, x: 0 }); Object.assign(b, { d: 80, x: 0 });
  run(g, g.t + 6, () => { stand(0, 2, { hands: 'down' }); stand(1, 2, { lean: g.wantFor(1, 0.2) }); }); assert.ok(a.v === 0 && b.d > a.d + 20, `${b.d - a.d}`);
  const { howOf } = await import('../src/games/round-start.js'); assert.deepEqual(howOf(g).steps.map(s => s.move), ['run', 'armsout', 'steer', 'armsout', 'armsup']);
});

test('the volcano: the road climbs it and has a gap over the crater, and every kart gets across, even one that brakes before it or was just hit', () => {
  assert.ok(roadAt(CRATER - VOLCANO.rim).Y > 9 && roadAt(CRATER - 60).Y < 6 && ROAD.every(r => Math.abs(r.s) < 0.6 && Math.abs(r.k) * EDGE < 0.8));
  for (const change of [{}, { v: 3 }, { v: 1, wobble: 1.5, spin: 1.5 }, { v: SPEED * 1.45, turbo: 2 }]) for (const x of [-EDGE, 0, EDGE]){
    const g = make(1), k = g.karts[0]; g.step(DT, W, H); g.bears.forEach(b => { b.d = CRATER + 200; }); Object.assign(k, { d: CRATER - VOLCANO.rim - 1.2, x, rest: 9, ...change }); let high = 0;
    for (let n = 0; n < 240 && k.d < CRATER + VOLCANO.rim + 1; n++){ stand(0, 1, { hands: n < 60 ? 'down' : 'out' }); g.step(DT, W, H); high = Math.max(high, k.up); if (overGap(k.d)) assert.ok(k.up > 0 || k.vy > 0, `in the lava at ${ahead(CRATER, k.d)}`); }
    assert.ok(k.d > CRATER + VOLCANO.rim && high > 1.5, `${k.d - CRATER} ${high}`);
  }
});

test('eight on the grid, two in a row, the cubs in front and the children behind them', () => {
  for (const n of [1, 2, 4]){ make(n); const g = game.create(n); g.step(DT, W, H); assert.equal(g.all.length, KARTS); assert.equal(KARTS, 8); assert.equal(g.bears.length, 8 - n);
    const rows = new Map(); for (const k of g.all) rows.set(k.d, (rows.get(k.d) || 0) + 1); assert.ok(rows.size === 4 && [...rows.values()].every(v => v === 2)); assert.ok(Math.max(...g._seats().map(i => g.karts[i].d)) <= Math.min(...g.bears.map(k => k.d))); }
});

test('the countdown: everybody waits behind the line, and running on the spot (not standing) revs the engine for a boost at GO', () => {
  make(2); const g = game.create(2); let at = 0; assert.ok(game.ownStart && g.helpFor(g.karts[0]) === null);
  while (g.count > 0){ at += DT; assert.ok(at < COUNT + 0.1 && g.t === 0); stand(0, 2); stand(1, 2); const lm = pose.players[0].lm, up = Math.sin(at * 9) * 0.05; lm[25] = { x: lm[23].x, y: 0.76 - Math.max(0, up) * 1.6, v: 1 }; lm[26] = { x: lm[24].x, y: 0.76 - Math.max(0, -up) * 1.6, v: 1 }; g.step(DT, W, H); assert.ok(g.all.every(k => k.d < 0)); }
  const [runs, stands] = g.karts; assert.ok(runs.rev > 0.5 && stands.rev < 0.1, `${runs.rev} ${stands.rev}`); assert.ok(runs.turbo > 1 && !stands.turbo);
});

test('its song: the quiet start is as long as the countdown, whole bars of it, and it lasts as long as the longest race', () => {
  const song = songFor('turbo-cubo', 'spring'); assert.ok(song.src.includes('turbo-cubo') && !song.loop && Math.abs(song.bpm - 160) < 0.5); assert.equal(COUNT % 1.5, 0); assert.ok(song.secs >= COUNT + LONGEST);
});

test('three laps: the first over the line wins, whatever happens after, and the race ends when every child is home or a while later', () => {
  assert.equal(LAPS, 3); assert.equal(game.finishLine, true);
  const g = make(2), end = LAPS * LAP, go = (secs) => run(g, g.t + secs, () => { stand(0, 2); stand(1, 2); }); g.step(DT, W, H);
  const [a, b] = g.karts; assert.equal(g.lapOf(a), 1); a.d = LAP + 5; assert.equal(g.lapOf(a), 2);
  a.d = end - 1; b.d = end - 60; go(0.5); assert.ok(a.home && !b.home && !g.over); b.d = end + 90; go(0.1); assert.equal(g.winner(), 0); assert.ok(g.score[0] > g.score[1] && !g.over); go(3); assert.ok(g.over);
  const h = make(2); h.step(DT, W, H); h.karts[0].d = end; while (!h.over && h.t < 40){ stand(0, 2); stand(1, 2, { hands: 'down' }); h.step(DT, W, H); } assert.ok(h.over && h.t < 20 && !h.karts[1].home); assert.equal(h.winner(), 0);
});

test('Cubo Kart Polished: the track from the air first, for whole bars of the song, then the same countdown; the next race is after dark; the plain game has none of it', () => {
  assert.equal(FLY % 1.5, 0); assert.equal(polished.lead, FLY); assert.equal(game.lead, undefined);
  make(2); const g = polished.create(2), plain = game.create(2); assert.ok(!plain.flying && !plain.painted && plain.count === COUNT); assert.equal(g.panes(W, H).length, 1);
  let at = 0; while (g.flying){ at += DT; g.step(DT, W, H); assert.equal(g.karts[0].rev, 0); assert.ok(!g.flying || !g.helpFor(g.karts[0])); } assert.ok(Math.abs(at - FLY) < 0.1 && Math.abs(g.count - COUNT) < 0.1); assert.equal(g.panes(W, H).length, 2);
  assert.equal(g.painted, TIMES.sunset); g.finish(W, H); assert.equal(polished.create(1).painted, TIMES.night); polished.create(1).finish(W, H); assert.equal(polished.create(1).painted, TIMES.sunset);
});

test('a Cubo at each sharp bend stands beside the road, on the outside, and leans the way the road goes', () => {
  for (const [d, x, , side] of GUIDES){ assert.ok(Math.abs(x) > EDGE); assert.equal(Math.sign(x), -side); const p = placeAt(d, x); assert.ok(nearest(p.X, p.Z).far > EDGE); assert.equal(Math.sign(roadAt(d + 6).k), side, `${d}`); }
  ROAD.forEach(({ k }, d) => { if (Math.abs(k) > 0.05) assert.ok(GUIDES.some(([at, , , side]) => side === Math.sign(k) && Math.abs(ahead(at, d)) < 22), `${d}`); });
});

test('a big boost has its word, a small one from a slide has none', () => {
  const g = make(1), k = g.karts[0]; g.t = 5; g._turbo(k, 0.8); assert.ok(!k.boom); k.item = 'rocket'; g._use(k); assert.deepEqual(k.boom, { t: 5, word: 'WHOOSH!' });
});
