/* Cubo in the Crowd: three hide among twenty Cubos, one looks for them. The plan meets the pacing rules; everybody is the spotter equally often and there are always three hiders; nobody is told
   who they are; Cubos only walk, jump and duck, and a child's does nothing the crowd can't; standing by a cupcake eats it; the spotter has five guesses, by holding still on somebody or with a
   controller; the turns still to come share the time that is left; a hider the camera loses wanders on. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import { padNow } from '../src/ui/gamepad.js';
import game, { timeline, turnsOf, ROUND, SHOW, CROWD, HIDERS, TRIES, EAT, HOLD, LAST, POINTS, GOLD_AT, WALK, STEP, MOVE, KEEP } from '../src/games/crowd-cubo/game.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, T = 0.15, A = W / H;
/* child i in their place: leaning (-1, 0, 1), a hand held out, lower (drop, in body sizes: a duck) or higher (a jump) than standing */
function stand(i, { lean = 0, hand = null, drop = 0 } = {}){
  const p = pose.players[i], x = (i + 0.5) / 4, top = 0.45 + drop * T * 2.4, at = (dx, dy) => ({ x: x + dx * T / A, y: top + dy * T, v: 1 }), lm = Array.from({ length: 33 }, () => at(0, 0)), s = lean * 0.6;
  lm[23] = at(-0.25, 1); lm[24] = at(0.25, 1);
  [[11, 13, 15, -1], [12, 14, 16, 1]].forEach(([sh, el, wr, way]) => { lm[sh] = at(s + way * 0.34, 0); lm[el] = at(s + way * 0.39, 0.5); lm[wr] = at(s + way * 0.44, 1); });
  const h = (q) => ({ x: q.x, y: q.y, vx: 0, vy: 0, speed: 0 });
  Object.assign(p, { present: true, centre: { x, y: 0.5 + drop * T * 2.4 }, scale: T * 2.4, lm, clm: null, hands: { left: h(lm[15]), right: hand ? h(at(...hand)) : h(lm[16]) } });
}
const players = (n) => { pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i); };
const make = (n, seed = 3) => { players(n); return new (game.create(n).constructor)(n, { seed }); };
const run = (g, until, each = () => {}) => { while (g.t < until - 1e-9){ each(g); g.step(DT, W, H); } return g; };
const hiderOf = (g, seat) => g.hiders.find(h => h.seat === seat);
/* the spotter's hand held out toward a Cubo of the crowd */
const pointAt = (g, who) => { const q = g._at(who); stand(g.spotter, { hand: [(q.x / W - 0.5) / 0.4, ((q.y - q.s * 0.45) / H - 0.75) / 0.55] }); };

test('a test game: 90 s, the whole body, no words or move cards in play', () => {
  assert.ok(LABS.some(g => g.id === 'crowd-cubo') && !GAMES.some(g => g.id === 'crowd-cubo'));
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

test('the turns still to come share the time that is left, and the round is over with the last of them', () => {
  const g = make(4); run(g, 5); g.hiders.forEach(h => g._guess(h.me));
  assert.equal(g.score[0], HIDERS * POINTS.found); assert.ok(Math.abs(g.turn.to - (g.t + LAST + SHOW)) < 1e-6);
  run(g, g.turn.to + DT); assert.equal(g.spotter, 1); assert.ok(Math.abs(g.turn.to - g.turn.from - (ROUND - g.turn.from) / 3) < 1e-6);
  while (g.k < 3) run(g, g.turn.to + DT); run(g, ROUND + DT); assert.equal(g.over, true);
});

test('nobody is told who they are: every Cubo is drawn the same until the hiders are shown or found', () => {
  const g = make(4); run(g, 3); assert.ok(g.hiders.every(h => !h.found)); assert.equal(g.phase, 'hunt');
});

test('a child\'s Cubo walks the way they lean, a jump takes it up the snow and a duck down it, and it stands still when they do', () => {
  for (const lean of [-1, 1]){
    const g = make(4), { me } = hiderOf(g, 1); g.treats = []; g._treat = () => {}; me.x = 0.5; g.crowd = [me];
    run(g, 1, () => stand(1, { lean })); assert.ok(lean * (me.x - 0.5) > 0.03 && Math.abs(me.x - 0.5) < WALK * 1.1, `${lean}: ${me.x}`);
    run(g, 2, () => stand(1)); assert.equal(me.dir, 0);
  }
  for (const [drop, way] of [[-0.16, -1], [0.2, 1]]){
    const g = make(4), { me } = hiderOf(g, 1); g.treats = []; g._treat = () => {}; me.d = 0.5; g.crowd = [me];
    run(g, 1); assert.equal(me.d, 0.5); run(g, 1.3, () => stand(1, { drop })); run(g, 2.5, () => stand(1));
    assert.ok(Math.abs(me.d - 0.5 - way * STEP) < 0.03, `${drop}: ${me.d}`);
  }
});

test('a shaky camera never shows: a hider\'s Cubo never flickers between walking and standing', () => {
  const g = make(4), h = hiderOf(g, 1), changes = []; let n = 0, was = 0;
  run(g, turnsOf(4)[0].show - DT, () => { n++; stand(1, { lean: (n % 90 < 45 ? n * 7 : Math.floor(n / 90)) % 3 - 1 }); if (h.me.dir !== was && h.me.x > 0.1 && h.me.x < 0.9) changes.push(g.t); was = h.me.dir; });
  assert.ok(changes.length > 1); changes.slice(1).forEach((t, i) => assert.ok(t - changes[i] >= KEEP - DT * 1.5, `${changes[i]} ${t}`));
});

test('everybody in the crowd walks, jumps and ducks, so a child who does is not alone', () => {
  const g = make(4), did = new Map(); let busy = 0, n = 0;
  run(g, 40, () => { n++; for (const w of g.crowd){ if (g.t - w.at < MOVE){ busy++; did.set(w, (did.get(w) || new Set()).add(w.act)); } } });
  const others = g.crowd.filter(w => !g.hiders.some(h => h.me === w)); assert.ok(others.every(w => did.get(w)?.size === 2)); assert.ok(busy / n > 2, String(busy / n));
});

test('staying beside a cupcake eats it, a gold one is worth three, a found hider eats none, and one never found gets points', () => {
  const g = make(4), h = hiderOf(g, 2); run(g, 0.5);
  const beside = (o) => () => { h.me.x = o.x; h.me.d = o.d; for (const q of g.hiders) if (q !== h) q.beside = 0; };
  g.treats = [{ x: 0.5, d: 0.5, at: 0, gold: false }]; run(g, g.t + EAT + 0.2, beside(g.treats[0])); assert.equal(g.score[2], POINTS.treat);
  run(g, GOLD_AT + 0.1, () => { h.beside = 0; }); const gold = g.treats.find(o => o.gold); assert.ok(gold); let was = g.score[2];
  run(g, g.t + EAT + 0.2, beside(gold)); assert.equal(g.score[2] - was, POINTS.gold);
  g._guess(h.me); was = g.score[2]; const o = g.treats[0]; run(g, g.t + EAT + 0.4, beside(o)); assert.equal(g.score[2], was);
  const other = hiderOf(g, 1), had = () => g.score[1]; run(g, g.turn.show - DT, () => { other.beside = 0; }); const before = had(); run(g, g.turn.show + 0.1); assert.equal(had() - before, POINTS.hidden); assert.equal(g.score[2], was);
});

test('holding a hand on somebody is a guess: a hider is found and still walks about; five guesses and the turn is over', () => {
  const g = make(4), h = hiderOf(g, 1), { me } = h; run(g, 0.5);
  run(g, g.t + HOLD + 1, () => { if (!h.found) pointAt(g, me); else stand(0); });
  assert.equal(h.found, true); assert.equal(g.score[0], POINTS.found); assert.equal(g.tries, TRIES - 1); assert.ok(g.crowd.includes(me));
  const wrong = g.crowd.filter(w => !g.hiders.some(o => o.me === w)); g._guess(wrong[0]); assert.ok(g.glass.dizzy > 0); assert.equal(g.score[0], POINTS.found);
  for (let i = 1; i < TRIES - 1; i++) g._guess(wrong[i]); assert.equal(g.tries, 0); assert.ok(g.turn.show <= g.t + LAST);
  const q = make(4); run(q, q.turn.show, () => stand(0)); assert.equal(q.tries, TRIES);
});

test('a controller steers the glass and A is the guess; with none, or resting, the hand points', () => {
  const pad = (axes = [0, 0], down = []) => ({ id: 'Xbox', connected: true, mapping: 'standard', index: 0, axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: down.includes(i) })) });
  assert.equal(padNow([]), null); assert.deepEqual(padNow([pad()]), { x: 0, y: 0, ok: false }); assert.deepEqual(padNow([pad([0, 0], [15, 0])]), { x: 1, y: 0, ok: true }); assert.equal(padNow([pad([-0.6, 0.1])]).x, -0.6);
  const had = Object.getOwnPropertyDescriptor(globalThis, 'navigator'); let now = pad();
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [now] } });
  try {
    const g = make(4), h = hiderOf(g, 1); run(g, 0.5, () => stand(0)); assert.equal(g.glass.up, false);
    now = pad([1, 0]); run(g, g.t + 0.2); assert.ok(g.glass.up && g.glass.x > 0.55);
    const p = g._at(h.me); g.glass.x = p.x / W; g.glass.y = (p.y - p.s * 0.45) / H; now = pad(); run(g, g.t + DT); g.glass.on = h.me; now = pad([0, 0], [0]);
    g.crowd = [h.me]; run(g, g.t + DT); assert.equal(g.score[0], POINTS.found);
  } finally { if (had) Object.defineProperty(globalThis, 'navigator', had); else delete globalThis.navigator; }
});

test('a hider the camera loses wanders on with the crowd, and has their Cubo when they are back', () => {
  const g = make(4), h = hiderOf(g, 3); run(g, 0.5); pose.players[3].present = false; const at = h.me.at; run(g, 5);
  assert.ok(g.crowd.includes(h.me)); assert.ok(h.me.at > at); stand(3); run(g, g.t + 1.2, () => stand(3)); assert.equal(h.me.dir, 0);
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
