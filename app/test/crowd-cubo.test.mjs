/* Cubo in the Crowd: three hide among twenty Cubos, one looks for them. The plan meets the pacing rules; everybody is the spotter equally often and there are always three hiders; a child's
   Cubo only ever does what the crowd can do; standing by a cupcake eats it; the spotter catches by holding still on a hider, or with a controller; a wrong guess costs a moment and no points;
   nobody is ever out; a hider the camera loses dances on. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import { padNow } from '../src/ui/gamepad.js';
import game, { timeline, turnsOf, ROUND, EYES, SHOW, CROWD, HIDERS, EAT, HOLD, CAUGHT, POINTS, GOLD_AT, WALK, MOVES, KEEP } from '../src/games/crowd-cubo/game.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, T = 0.15, A = W / H;
const ARM = { down: [0.1, 1], out: [1, 0], up: [0.2, -1] };
/* child i standing in their place, leaning (-1, 0, 1), with each arm 'down', 'out' or 'up' */
function stand(i, { lean = 0, arms = ['down', 'down'], hand = null } = {}){
  const p = pose.players[i], x = (i + 0.5) / 4, at = (dx, dy) => ({ x: x + dx * T / A, y: 0.45 + dy * T, v: 1 }), lm = Array.from({ length: 33 }, () => at(0, 0)), s = lean * 0.6;
  lm[23] = at(-0.25, 1); lm[24] = at(0.25, 1);
  [[11, 13, 15, -1, arms[0]], [12, 14, 16, 1, arms[1]]].forEach(([sh, el, wr, way, name]) => { const [ax, ay] = ARM[name]; lm[sh] = at(s + way * 0.34, 0); lm[el] = at(s + way * (0.34 + ax * 0.5), ay * 0.5); lm[wr] = at(s + way * (0.34 + ax), ay); });
  const h = (q) => ({ x: q.x, y: q.y, vx: 0, vy: 0, speed: 0 });
  Object.assign(p, { present: true, centre: { x, y: 0.5 }, scale: T * 2.4, lm, clm: null, hands: { left: h(lm[15]), right: hand ? h(at(...hand)) : h(lm[16]) } });
}
const players = (n) => { pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i); };
const make = (n, seed = 3) => { players(n); return new (game.create(n).constructor)(n, { seed }); };
const run = (g, until, each = () => {}) => { while (g.t < until - 1e-9){ each(g); g.step(DT, W, H); } return g; };
const hiderOf = (g, seat) => g.hiders.find(h => h.seat === seat);
/* the spotter's hand held out toward a Cubo of the crowd */
const pointAt = (g, who) => { const q = g._at(who); stand(g.spotter, { hand: [(q.x / W - 0.5) / 0.4, ((q.y - q.s * 0.45) / H - 0.55) / 0.5] }); };

test('on Home (0283): 90 s, the whole body, no words or move cards in play', () => {
  assert.ok(GAMES.some(g => g.id === 'crowd-cubo') && !LABS.some(g => g.id === 'crowd-cubo'));
  assert.equal(game.secs, 90); assert.equal(game.noHands, true); assert.equal(game.says, undefined);
  const r = checkTimeline(timeline()); assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('everybody is the spotter equally often, and there are always three hiders', () => {
  for (const n of [1, 2, 3, 4]){
    const g = make(n), turns = turnsOf(n), spotters = [];
    assert.equal(turns.at(-1).to, ROUND);
    for (const turn of turns){
      run(g, turn.from + 0.1); spotters.push(g.spotter);
      assert.equal(g.crowd.length, CROWD); assert.equal(new Set(g.hiders.map(h => h.me)).size, HIDERS);
      assert.deepEqual(g.hiders.map(h => h.seat).filter(s => s != null).sort(), [0, 1, 2, 3].filter(i => i < n && i !== g.spotter));
    }
    const each = Array.from({ length: n }, (_, i) => spotters.filter(s => s === i).length); assert.ok(each.every(k => k === each[0]), `${n}: ${each}`);
    run(g, ROUND + DT); assert.equal(g.over, true);
  }
});

test('nothing moves and nothing scores while the spotter\'s eyes are shut', () => {
  const g = make(4), was = g.crowd.map(w => w.x); run(g, EYES - 0.1, () => stand(1, { lean: 1 }));
  assert.deepEqual(g.crowd.map(w => w.x), was); assert.deepEqual(g.score, [0, 0, 0, 0]);
});

test('a hider\'s Cubo walks the way they lean, at the crowd\'s pace, and its arms are down, out or up like theirs', () => {
  for (const lean of [-1, 1]){
    const g = make(4), { me } = hiderOf(g, 1); g.treats = []; g._treat = () => {}; me.x = 0.5; for (const w of g.crowd) if (w !== me) w.x = lean > 0 ? 0.1 : 0.9;
    run(g, EYES + 1, () => stand(1, { lean, arms: ['out', 'up'] }));
    assert.ok(lean * (me.x - 0.5) > 0.03 && Math.abs(me.x - 0.5) < WALK * 1.1, `${lean}: ${me.x}`); assert.deepEqual(me.arms, [1, 2]);
    run(g, EYES + 2, () => stand(1)); assert.equal(me.dir, 0); assert.deepEqual(me.arms, [0, 0]);
  }
});

test('a shaky camera never shows: a hider\'s Cubo only does the crowd\'s moves, and never twitches between them', () => {
  const g = make(4), h = hiderOf(g, 1), changes = { arms: [], dir: [] }, was = {}, names = ['down', 'out', 'up']; let n = 0;
  run(g, turnsOf(4)[0].show - DT, () => {
    /* every frame the arms and the lean are read as something else, now and then the same for a while */
    n++; const k = n % 90 < 45 ? n * 7 : Math.floor(n / 90); stand(1, { lean: k % 3 - 1, arms: [names[k % 3], names[(k >> 1) % 3]] });
    assert.ok(MOVES.some(m => String(m) === String(h.me.arms)), String(h.me.arms));
    for (const key of ['arms', 'dir']){ if (key in was && String(was[key]) !== String(h.me[key])) changes[key].push(g.t); was[key] = h.me[key]; }
  });
  assert.ok(changes.arms.length > 1);
  for (const at of [changes.arms, changes.dir]) at.slice(1).forEach((t, i) => assert.ok(t - at[i] >= KEEP - DT * 1.5, `${at[i]} ${t}`));
});

test('staying beside a cupcake eats it, a gold one is worth three, and the crowd never eats any', () => {
  const g = make(4), h = hiderOf(g, 2); run(g, EYES + 0.1);
  const beside = (o) => () => { h.me.x = o.x; h.me.d = o.d; for (const q of g.hiders) if (q !== h) q.beside = 0; };
  g.treats = [{ x: 0.5, d: 0.5, at: 0, gold: false }]; run(g, g.t + EAT + 0.2, beside(g.treats[0])); assert.equal(g.score[2], POINTS.treat);
  run(g, EYES + GOLD_AT + 0.1, () => { h.beside = 0; }); const gold = g.treats.find(o => o.gold); assert.ok(gold); const was = g.score[2];
  run(g, g.t + EAT + 0.2, beside(gold)); assert.equal(g.score[2] - was, POINTS.gold);
  g.hiders = []; const left = g.treats.length; run(g, turnsOf(4)[0].show - 6.1); assert.ok(g.treats.length >= left);
});

test('holding a hand on a hider catches them; they are somebody else in the crowd a moment later, still playing', () => {
  const g = make(4), h = hiderOf(g, 1); run(g, EYES + 0.1); const { me } = h;
  run(g, g.t + HOLD + 1, () => { if (!h.caught && h.me === me) pointAt(g, me); else stand(0); });
  assert.equal(g.score[0], POINTS.caught);
  run(g, g.t + CAUGHT, () => stand(0)); assert.notEqual(h.me, me); assert.equal(h.caught, 0); assert.equal(g.hiders.length, HIDERS);
});

test('a wrong guess scores nothing and dizzies the glass for a moment; a hand hanging down guesses nobody', () => {
  const g = make(4); run(g, EYES + 0.1); const who = g.crowd.find(w => !g.hiders.some(h => h.me === w)); g.crowd.forEach((w) => { if (w !== who && Math.abs(w.x - who.x) < 0.1) w.x = who.x > 0.5 ? 0.1 : 0.9; });
  run(g, g.t + HOLD + 0.8, () => { if (!g.glass.dizzy) pointAt(g, who); });
  assert.ok(g.glass.dizzy > 0); assert.equal(g.score[0], 0);
  const q = make(4); run(q, turnsOf(4)[0].show, () => stand(0)); assert.equal(q.score[0], 0); assert.equal(q.glass.dizzy, 0);
});

test('a controller steers the glass and A is the guess; with none, or resting, the hand points', () => {
  const pad = (axes = [0, 0], down = []) => ({ id: 'Xbox', connected: true, mapping: 'standard', index: 0, axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: down.includes(i) })) });
  assert.equal(padNow([]), null); assert.deepEqual(padNow([pad()]), { x: 0, y: 0, ok: false }); assert.deepEqual(padNow([pad([0, 0], [15, 0])]), { x: 1, y: 0, ok: true }); assert.equal(padNow([pad([-0.6, 0.1])]).x, -0.6);
  const had = Object.getOwnPropertyDescriptor(globalThis, 'navigator'); let now = pad();
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [now] } });
  try {
    const g = make(4), h = hiderOf(g, 1); run(g, EYES + 0.1, () => stand(0)); assert.equal(g.glass.up, false);
    now = pad([1, 0]); run(g, g.t + 0.2); assert.ok(g.glass.up && g.glass.x > 0.55);
    const p = g._at(h.me); g.glass.x = p.x / W; g.glass.y = (p.y - p.s * 0.45) / H; now = pad(); run(g, g.t + DT); g.glass.on = h.me; now = pad([0, 0], [0]);
    g.crowd = [h.me]; run(g, g.t + DT); assert.equal(g.score[0], POINTS.caught);
  } finally { if (had) Object.defineProperty(globalThis, 'navigator', had); else delete globalThis.navigator; }
});

test('a hider the camera loses goes on dancing with the crowd, and has their Cubo when they are back', () => {
  const g = make(4), h = hiderOf(g, 3); run(g, EYES + 0.5); pose.players[3].present = false; run(g, EYES + 4);
  assert.ok(g.crowd.includes(h.me)); assert.notDeepEqual(h.me.arms, [0, 0]);
  stand(3); run(g, g.t + 1.2); assert.deepEqual(h.me.arms, [0, 0]);
});

test('the most points wins, the same score is a tie, and one child alone has no winner', () => {
  const g = make(3); run(g, 1); g.score = [3, 5, 5, 0]; assert.equal(g.winner(), -1); g.score[1] = 6; assert.equal(g.winner(), 1); assert.equal(g.tally().length, 3);
  const one = make(1); run(one, 1); assert.equal(one.winner(), null);
});

test('it draws in every part of a turn with the save stack balanced, before the first step too', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  for (const n of [1, 4]){ const g = make(n); g.draw(c, W, H); for (const t of [2, 8, 12, turnsOf(n)[0].to - SHOW / 2, 50]){ run(g, t); g.draw(c, W, H); } g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H); }
  assert.equal(depth, 0);
});
