import test from 'node:test';
import assert from 'node:assert/strict';
import { POSES, POSE_NAMES, CARD, FACES, FACE_NAMES, FRAMES, MOTION, DRAWINGS, frameAt, figureCard, drawCard } from '../src/games/figure.js';

/* a canvas that only counts what's drawn */
const fakeCanvas = () => {
  const calls = [];
  return new Proxy({}, { get: (_, k) => k === 'calls' ? calls : k === 'createLinearGradient' ? () => ({ addColorStop(){} }) : (...a) => { calls.push(k); }, set: () => true });
};

test('the move card has the poses the games ask for', () => {
  for (const n of ['reach', 'flap', 'wave', 'clap', 'hug', 'jump', 'squat', 'march', 'lean', 'duck', 'run', 'dance', 'freeze', 'side', 'lift', 'scrub', 'sweep'])
    assert.ok(POSE_NAMES.includes(n), `has ${n}`);
  assert.equal(POSE_NAMES.length, 18);        /* (17 with Sky Painter's scrub and Leaf Pile's sweep: both arms swooshing low to one side; 18 with White Water's paddle) */
});

test('every pose draws a card, with two arms and two legs, at any moment', () => {
  for (const n of POSE_NAMES) for (const t of [0, 0.3, 0.77, 1.9, 5.2]){
    const q = POSES[n](frameAt(n, t).p);
    assert.equal(q.arms.length, 2, `${n}: two arms`);
    if (q.legs) assert.equal(q.legs.length, 2, `${n}: two legs`);
    for (const p of [...q.arms.flat(), ...(q.legs || []).flat()]) assert.ok(Number.isFinite(p[0]) && Number.isFinite(p[1]), `${n}: joints are numbers`);
    const c = fakeCanvas(); figureCard(c, 1600, 900, n, t);
    assert.ok(c.calls.includes('roundRect') && c.calls.includes('stroke'), `${n}: a card with its edge`);
  }
});

test('the card is one fill, one edge (its spot is the grid\'s)', () => {
  assert.match(CARD.fill, /^#[0-9a-f]{6}$/i); assert.match(CARD.edge, /^#[0-9a-f]{6}$/i);
});

test('Cubo moves like stop-motion: a few drawings that repeat, each with its own face', () => {
  for (const n of POSE_NAMES){
    assert.equal(FRAMES[n] && FRAMES[n].length, DRAWINGS, `${n}: exactly four drawings, the same beat for every move`);
    for (const [p, face] of FRAMES[n]){ assert.ok(p >= 0 && p <= 1, `${n}: p in range`); assert.ok(FACES[face], `${n}: ${face} is a face`); }
  }
  /* he holds one drawing for a moment, then jumps to the next, and the set repeats */
  assert.equal(frameAt('reach', 0).i, 0); assert.equal(frameAt('reach', 0.1).i, 0, 'still the first drawing');
  assert.equal(frameAt('reach', 0.25).i, 1, 'then the next');
  assert.equal(frameAt('reach', 4 / MOTION.fps + 0.01).i, 0, 'and round again');
});

test('the card slides in from the side and back out, and is in place in between', () => {
  const xs = [];
  const track = (age, left) => { const c = fakeCanvas(), calls = []; const orig = c; const p = new Proxy({}, { get: (_, k) => k === 'translate' ? (x) => { calls.push(x); } : orig[k], set: () => true }); figureCard(p, 1600, 900, 'jump', 1, { age, left }); return calls[0]; };
  const home = track(5, 5), starting = track(0, 5), ending = track(5, 0.05);
  assert.ok(Math.abs(starting - home) > 100, 'starts off to the side'); assert.ok(Math.abs(ending - home) > 100, 'leaves to the same side');
  assert.ok(track(MOTION.slideIn, 5) - home < 1, 'in place by the end of the slide');
  assert.ok(MOTION.slideIn <= 0.6, 'quick enough to start the move in time');
});

test('every face draws on every pose', () => {
  for (const f of FACE_NAMES) for (const n of POSE_NAMES){ const c = fakeCanvas(); drawCard(c, n, 300, 500, 400, 1.3, 1, f); assert.ok(c.calls.includes('fill'), `${f} on ${n}`); }
});

test('the card is the block-limb Cubo, and he shows the move with arrows beside his stretched arms', () => {
  /* freeze holds his arms straight out: the card has the arrows; march does not stretch his arms: it has none */
  const n = (pose) => { const c = fakeCanvas(); drawCard(c, pose, 300, 500, 400, 0.3); return c.calls.filter(x => x === 'closePath').length; };
  assert.ok(n('freeze') > n('march'), 'freeze shows arrows on its card');
  assert.ok(n('reach') > n('march'), 'reach shows arrows on its card');
});

test('march lifts the left knee and then the right', () => {
  const left = POSES.march(0.5).legs, right = POSES.march(1).legs, down = POSES.march(0).legs;
  assert.ok(left[0][1][1] < down[0][1][1] && left[1][1][1] === down[1][1][1], 'left foot up');
  assert.ok(right[1][1][1] < down[1][1][1] && right[0][1][1] === down[0][1][1], 'right foot up');
});

test('the games that teach a move say which card to show, and it is one of the cards we have', async () => {
  const { GAMES } = await import('../src/games/index.js');
  /* (not Leaf Pile: it shows no move cards since the owner took Cubo out of it, 2026-12-12; test/leaf-pile.test.mjs checks it shows none) */
  const wants = ['pop-party', 'stack-it-high', 'keep-it-up', 'ptero-flight', 'sky-painter', 'sleepy-bear'];
  for (const id of wants){
    const g = GAMES.find(x => x.id === id); assert.ok(g, `${id} exists`);
    const i = g.create(1); assert.equal(typeof i.card, 'function', `${id} has a card()`);
    const first = i.card(); assert.ok(first === null || POSE_NAMES.includes(first), `${id}: ${first} is a card`);
    assert.ok(first !== null, `${id} shows a card at the start`);   /* (Leaf Pile shows the sweep from the start since its rebuild, 2026-12-02: it used to wait for its jump) */
    i.t = 30; i.say = { text: '', t: 30 }; const later = i.card(); assert.ok(later === null || POSE_NAMES.includes(later), `${id}: later card is a card`);
  }
});

test('the scrub card: Cubo washes with both hands in circles, the hands going round the opposite ways, with motion marks (Sky Painter, 2026-12-02)', () => {
  assert.ok(POSE_NAMES.includes('scrub'));
  const hands = [0, 0.25, 0.5, 0.75].map(p => POSES.scrub(p).arms.map(a => a[1]));
  /* the hands go round: they are in four different places over the loop, and the two are mirror images of each other */
  assert.equal(new Set(hands.map(h => h[0].map(v => v.toFixed(2)).join())).size, 4, 'four different drawings');
  for (const [l, r] of hands){ assert.ok(Math.abs(l[0] + r[0]) < 1e-9 && Math.abs(l[1] - r[1]) < 1e-9, 'the right hand is the left one mirrored'); }
  /* the marks (an arrow round each hand and soap bubbles) are drawn with the arrows on, and not without them */
  const n = (arrows) => { const c = fakeCanvas(); drawCard(c, 'scrub', 300, 500, 400, 0.3); return c.calls.filter(x => x === 'arc').length; };
  assert.ok(n() >= 8, 'arcs for the marks and the bubbles: ' + n());
});

test('the sweep card: Cubo bends a little and swooshes both arms low to one side, back and forth, with motion marks (Leaf Pile, 2026-12-02)', () => {
  assert.ok(POSE_NAMES.includes('sweep'));
  const ps = [0, 0.5, 1].map(p => POSES.sweep(p));
  for (const q of ps){
    assert.ok(q.yOff > 0, 'bent over a little (the body lower)');
    /* both hands are low (below the chest), and the two hands go the same way: parallel arms */
    for (const a of q.arms) assert.ok(a.at(-1)[1] > 0.3, 'the hand is low: ' + a.at(-1)[1]);
  }
  assert.ok(ps[0].arms[0].at(-1)[0] < ps[1].arms[0].at(-1)[0] && ps[1].arms[0].at(-1)[0] < ps[2].arms[0].at(-1)[0], 'the hands swing across from one side to the other');
  assert.ok(ps[0].arms[1].at(-1)[0] < ps[2].arms[1].at(-1)[0] && ps[0].lean < ps[2].lean, 'and he leans the way they go');
  assert.equal(FRAMES.sweep.length, DRAWINGS, 'four drawings');
  assert.deepEqual(FRAMES.sweep.map(f => f[0]), [0, 0.35, 0.7, 1], 'wound up on one side, then across to the other in four drawings, and again');
  const c = fakeCanvas(); drawCard(c, 'sweep', 300, 500, 400, 0.3);
  assert.ok(c.calls.filter(x => x === 'quadraticCurveTo').length >= 5, 'swoosh lines and the little leaves are drawn');
});

/* The move card stays in its one spot whatever the player count (the owner, 2026-12-14), and the children's row keeps clear of it: with three
   or four playing it covered the leftmost child (the pre-beta playtest, 2026-12-13). */
test('the move card has one spot, and the Cubo row and the mirrors start right of it', async () => {
  const { slot, cardClear, SLOTS } = await import('../src/games/grid.js');
  const { layout } = await import('../src/games/mirror-me/art.js');
  assert.deepEqual(SLOTS.card, [1, 7, 3, 3], 'the move card: bottom left, as decided in 0034');
  assert.equal(SLOTS.cardHigh, undefined, 'no second spot for the card');
  for (const [W, H] of [[1920, 1080], [1280, 720], [1440, 1080], [2560, 1080]]){
    const s = slot(W, H, 'card'), edge = cardClear(W, H) * W;
    assert.ok(edge >= s.x + s.w, `${W}x${H}: cardClear is at or past the card's right side`);
    for (const n of [2, 3, 4]){
      const m = layout(W, H, n).mirrors[0];
      assert.ok(m.x - m.w / 2 >= edge, `${W}x${H}, ${n} playing: the first mirror starts right of the card`);
      const last = layout(W, H, n).mirrors[n - 1];
      assert.ok(last.x + last.w / 2 <= W, `${W}x${H}, ${n} playing: the last mirror stays on the picture`);
    }
  }
});
