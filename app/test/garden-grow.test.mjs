/* Garden Grow: waving makes rain over your own part of the garden and flowers open; standing still costs nothing; the reach raises the sun,
   the sway plants sprouts, the big bud opens for the team, everything opens at the end, the round meets the pacing rules and every stage draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { timeline, waveOf, reachOf, gardenSpots, tallness, ROUND, FINALE, WINDOW, BIG, GOAL } from '../src/games/garden-grow/game.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* a child at x: arms waving side to side over their head (wave 1), reaching straight up (reach), or standing with hands down; lean: shoulders tilted */
function body(x, { wave = 0, reach = false, lean = 0, t = 0 } = {}){
  const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })), sw = 0.1;
  lm[0] = { x, y: 0.25, v: 1 };
  lm[11] = { x: x - sw / 2 + lean * sw, y: 0.35, v: 1 }; lm[12] = { x: x + sw / 2 + lean * sw, y: 0.35, v: 1 };
  lm[23] = { x: x - sw * 0.4, y: 0.6, v: 1 }; lm[24] = { x: x + sw * 0.4, y: 0.6, v: 1 };
  const sweep = Math.sin(t * 6) * 0.12 * wave, wy = reach ? 0.12 : wave ? 0.28 : 0.6;
  lm[15] = { x: x - 0.08 + sweep, y: wy, v: 1 }; lm[16] = { x: x + 0.08 + sweep, y: wy, v: 1 };
  return lm;
}
/* n children in a row, each doing what `does[i]` says */
function players(n, does = [], t = 0){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.2;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? body(x, { ...(does[i] || {}), t }) : null;
    p.hands.left = { x: x - 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 };
  });
}
/* run g for secs, the children doing what does(t) says */
const run = (g, n, secs, does) => { for (let k = 0; k < secs / DT; k++){ players(n, does(g.t), g.t); g.step(DT, W, H); } };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
const opened = (g) => g.spots.filter(s => s.on && s.water >= 1);

test('it is a Labs game, not on Home yet, a team game on Spring with its three moves', () => {
  assert.ok(GAMES.some(g => g.id === 'garden-grow'));   /* (on Home since 2026-12-16) */
  assert.deepEqual(game.moods, ['team']);
  assert.deepEqual(game.moves, ['wave', 'reach', 'lean']);
  assert.equal(game.theme, 'spring');
  assert.ok(!/!/.test(game.name), 'a game name has no "!" (0092)');
});

test('the round passes the pacing rules (short round)', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok, r.rules.filter(x => x.status === 'fail').map(x => x.name + ': ' + x.notes.join('; ')).join(' | '));
});

test('the wave is read from the wrists: still is no rain, a big wave over the head is full rain, low arms count less', () => {
  const p = { present: true, lm: body(0.5, { wave: 1, t: 0 }) };
  assert.equal(waveOf(p, body(0.5, { wave: 1, t: 0 }), DT), 0, 'not moving');
  const fast = waveOf({ present: true, lm: body(0.5, { wave: 1, t: 0.05 }) }, body(0.5, { wave: 1, t: 0 }), 0.05);
  assert.ok(fast > 0.5, 'waving: rain ' + fast);
  const low = body(0.5, { wave: 1, t: 0.05 }), lowPrev = body(0.5, { wave: 1, t: 0 });
  for (const lm of [low, lowPrev]){ lm[15].y = 0.6; lm[16].y = 0.6; }
  assert.ok(waveOf({ present: true, lm: low }, lowPrev, 0.05) < fast, 'hands low: less');
  assert.equal(reachOf({ present: true, lm: body(0.5, { reach: true }) }), 1);
  assert.equal(reachOf({ present: true, lm: body(0.5) }), 0);
});

test('one child waving opens a flower every few seconds; standing still opens none and loses none', () => {
  const g = game.create(1);
  run(g, 1, 24, () => [{ wave: 1 }]);
  assert.ok(g.score[0] >= 5 && g.score[0] <= 9, 'about one every 3-4 s: ' + g.score[0]);
  const had = g.score[0], open = opened(g).length;
  run(g, 1, 3, () => [{}]);
  assert.equal(g.score[0], had, 'still: no rain, nothing more');
  assert.equal(opened(g).length, open, 'and nothing closes or goes away');
});

test('each child rains on their own part of the garden only', () => {
  const g = game.create(2);
  run(g, 2, 20, () => [{ wave: 1 }, {}]);
  assert.ok(g.score[0] >= 4 && g.score[1] === 0);
  assert.ok(opened(g).every(s => s.x < 0.5), 'every open flower is in the left child\'s half');
});

test('reaching up raises the sun; a sway in the lean window plants a sprout', () => {
  const g = game.create(1);
  run(g, 1, WINDOW.reach[0] + 0.1, () => [{}]);
  assert.equal(g.sun, 0);
  run(g, 1, 5, () => [{ reach: true }]);
  assert.ok(g.sun > 0.6, 'the sun is up: ' + g.sun);
  run(g, 1, WINDOW.lean[0] - g.t + 0.1, () => [{}]);
  const before = g.spots.filter(s => s.on).length;
  run(g, 1, 6, (t) => [{ lean: Math.sin(t * 3) > 0 ? 0.9 : -0.9 }]);
  assert.ok(g.spots.filter(s => s.on).length > before, 'new sprouts from the breeze');
});

test('the big bud opens for the team; at the end everything opens; one team, nobody wins', () => {
  const g = game.create(1);
  run(g, 1, ROUND + 0.5, () => [{ wave: 1 }]);
  assert.ok(g.big && g.big.open, 'the big bud opened');
  assert.ok(g.spots.filter(s => s.on).every(s => s.water >= 1), 'everything open at the end');
  assert.equal(g.winner(), null);
  assert.equal(g.teamTotal(), g.bloomed + 1, 'the stand counts flowers, the big one as one (the playtest, 2026-12-16)');
  assert.ok(g.total >= g.score[0] + BIG.points);
  assert.equal(g.tally().length, 1);
  assert.ok(g.hud().goal > 0.9, 'a child who waves all round fills the bar: ' + g.hud().goal);
  assert.match(g.summary(1), /^You grew \d+ flowers, the big one too$/);
  assert.ok(g.summary(1).includes(` ${g.teamTotal()} `), 'the line says the stand\'s number');
});

test('a child who barely waves still ends with a garden (the big bud and the end open by themselves)', () => {
  const g = game.create(1);
  run(g, 1, ROUND + 0.5, () => [{}]);
  assert.ok(g.big.open && g.total > 0);
});

test('the garden has room for four children waving all round, and the goal grows with the team', () => {
  assert.ok(gardenSpots().length >= 48);
  for (let n = 1; n < 4; n++) assert.ok(GOAL[n] > GOAL[n - 1]);
});

test('what a stuck child is shown: wave at the start, reach and lean in their windows', () => {
  const g = game.create(1);
  players(1); g.step(DT, W, H);
  assert.equal(g.needs(), 'wave');
  run(g, 1, WINDOW.reach[0] + 0.5, () => [{}]);
  assert.equal(g.needs(), 'reach');
  run(g, 1, WINDOW.lean[0] - g.t + 0.5, () => [{}]);
  assert.equal(g.needs(), 'lean');
  run(g, 1, 12, () => [{}]);
  assert.equal(g.needs(), 'wave');
});

test('every stage draws, for one to four children, and the round ends', () => {
  for (const n of [1, 2, 4]){
    const g = game.create(n);
    const c = canvas();
    for (let t = 0; t < ROUND + 1; t += 0.25){ players(n, [{ wave: 1 }, { reach: true }, {}, { wave: 1 }], t); g.step(0.25, W, H); if (Math.round(t * 4) % 8 === 0) g.draw(c, W, H); }
    assert.ok(g.over && g.t > FINALE);
    g.holdStep(0.1);
    assert.ok(g.hud().score);
  }
});

test('an open flower never closes, even when a child\'s part of the garden is full (it blooms again where it stands)', () => {
  const g = game.create(4), last = new Map();
  for (let k = 0; k < (ROUND + 0.5) / DT; k++){
    players(4, [{ wave: 1 }, { wave: 1 }, { wave: 1 }, { wave: 1 }], g.t); g.step(DT, W, H);
    for (const s of g.spots){ if (s.on) assert.ok(s.water >= (last.get(s.n) ?? 0) - 1e-9, 'spot ' + s.n + ' lost water'); last.set(s.n, s.water); }
  }
  assert.ok(g.score.slice(0, 4).every(v => v > 10), 'everyone keeps growing flowers: ' + g.score.slice(0, 4));
});

test('a full garden keeps growing upward: after 0:45 the flowers stand taller and taller (the playtest, 2026-12-16)', () => {
  const g = game.create(4), all = () => [{ wave: 1 }, { wave: 1 }, { wave: 1 }, { wave: 1 }];
  const tallest = () => Math.max(1, ...g.spots.filter(s => s.on).map(tallness));
  run(g, 4, 45, all);
  const at45 = tallest();
  run(g, 4, FINALE - 46, all);
  assert.ok(tallest() > at45 + 0.2 && tallest() >= 1.4, 'taller by the finale: ' + at45.toFixed(2) + ' then ' + tallest().toFixed(2));
});
