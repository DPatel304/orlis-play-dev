/* The present in a round (decisions 0106, 0107): the shell floats it in over any game at a calm moment near a child's hand; a reach pops it; if nobody reaches it drifts to a hand and pops anyway;
   never during How to play, Ready Set GO, the pause card, a big moment, the last ten seconds, "Finished!" or the results; never over the action's middle; one for a round. A plain state
   machine on the shell's own clock, so no screen is needed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { GIFT, GiftRun, giftAllowed, placeFor, inMiddle } from '../src/games/gift-present.js';

const W = 1920, H = 1080;
const GIFTX = { n: 1, item: 'party-hat', slot: 'hat', game: 'pop-party' };
const calm = { playing: true, started: true, roundLeft: 80, played: 30, hands: 2 };

test('it may only come at a calm moment of a round that is under way, with a child in view', () => {
  assert.equal(giftAllowed(calm), true);
  assert.equal(giftAllowed({ ...calm, playing: false }), false, 'not outside a round (Home, the results)');
  assert.equal(giftAllowed({ ...calm, started: false }), false, 'never during How to play or Ready, Set, GO!');
  assert.equal(giftAllowed({ ...calm, paused: true }), false, 'not under the pause card');
  assert.equal(giftAllowed({ ...calm, moment: true }), false, 'not while a big moment (Freeze!) is showing');
  assert.equal(giftAllowed({ ...calm, holding: true }), false, 'never over "Finished!"');
  assert.equal(giftAllowed({ ...calm, over: true }), false, 'never once the game says it is over');
  assert.equal(giftAllowed({ ...calm, hands: 0 }), false, 'nobody in view');
  assert.equal(giftAllowed({ ...calm, played: GIFT.earliest - 1 }), false, 'not in the first seconds');
  assert.equal(giftAllowed({ ...calm, roundLeft: GIFT.lastClear - 1 }), false, 'not near the end: the last ten seconds are the clock\'s');
  assert.equal(giftAllowed({ ...calm, roundLeft: 10 }), false); assert.equal(giftAllowed({ ...calm, roundLeft: 3 }), false);
  assert.equal(giftAllowed({ ...calm, roundLeft: Infinity, endless: true }), true, 'a game with no clock (endless) may have it any time after the start');
});

test('it is never over the action\'s middle, and never under the HUD', () => {
  for (let x = 0; x <= 1.0001; x += 0.05) for (let y = 0; y <= 1.0001; y += 0.05){
    const p = placeFor({ x, y });
    assert.ok(!inMiddle(p), `a hand at ${x.toFixed(2)},${y.toFixed(2)} puts it at ${p.x.toFixed(2)},${p.y.toFixed(2)}, in the middle`);
    assert.ok(p.y >= GIFT.hudTop - 1e-9, 'below the corner pills and the clock');
    assert.ok(p.x >= 0.09 && p.x <= 0.91, 'on the screen');
  }
  assert.ok(Math.abs(placeFor({ x: 0.1, y: 0.8 }).x - 0.1) < 0.01, 'near the hand when there is room');
});

test('it floats in at a calm moment, near a hand; a reach pops it; the one who reached it is who popped it', () => {
  const run = new GiftRun({ gift: GIFTX, onPop: (i) => pops.push(i) }), pops = [];
  const hands = [{ x: 0.12, y: 0.8, seat: 0 }, { x: 0.85, y: 0.75, seat: 1 }];
  const step = (dt, o = {}) => run.step(dt, { allowed: true, hands, roundLeft: 80, W, H, ...o });
  step(0.5); assert.equal(run.state, 'wait', 'it waits for a calm moment (GIFT.calm seconds of nothing else)');
  step(GIFT.calm); assert.equal(run.state, 'in', 'it floats in');
  for (let t = 0; t < GIFT.floatIn; t += 0.1) step(0.1);
  assert.ok(!inMiddle(run), 'hanging near a hand, out of the middle');
  assert.ok(Math.hypot((run.x - 0.12) * W, (run.y - 0.8) * H) / H < 0.7, 'near the first child\'s hand');
  assert.equal(pops.length, 0, 'nobody has reached it');
  /* the second child reaches up */
  hands[1] = { x: run.x + 0.005, y: run.y + 0.02, seat: 1 };
  step(0.05);
  assert.equal(run.state, 'burst'); assert.equal(pops.length, 1); assert.equal(pops[0].seat, 1, 'the one who reached it'); assert.equal(pops[0].item, 'party-hat');
  for (let t = 0; t < GIFT.burst + 0.2; t += 0.1) step(0.1);
  assert.equal(run.done, true); assert.equal(pops.length, 1, 'popped once');
});

test('if nobody reaches it within a few seconds it drifts to a hand and pops anyway', () => {
  const pops = [], run = new GiftRun({ gift: GIFTX, onPop: (i) => pops.push(i) });
  const hands = [{ x: 0.2, y: 0.85, seat: 2 }];
  let t = 0, drifted = null;
  while (!run.done && t < 30){
    run.step(0.05, { allowed: true, hands, roundLeft: 80, W, H }); t += 0.05;
    if (run.state === 'drift' && drifted == null) drifted = t;
  }
  assert.ok(drifted != null && drifted >= GIFT.calm + GIFT.floatIn + GIFT.hang - 0.2, `it hung for its few seconds first (drifted at ${drifted})`);
  assert.equal(pops.length, 1, 'it popped by itself'); assert.equal(pops[0].seat, 2, 'at the one hand in view');
  assert.ok(t < GIFT.calm + GIFT.floatIn + GIFT.hang + GIFT.drift + GIFT.burst + 1, 'and soon after');
});

test('it waits where it is while nobody is in view, and a pause freezes everything', () => {
  const pops = [], run = new GiftRun({ gift: GIFTX, onPop: (i) => pops.push(i) });
  const hands = [{ x: 0.2, y: 0.85, seat: 0 }];
  run.step(GIFT.calm + 0.1, { allowed: true, hands, roundLeft: 80, W, H });
  assert.equal(run.state, 'in');
  const age = run.age;
  for (let i = 0; i < 100; i++) run.step(0.1, { allowed: true, hands: [], roundLeft: 80, W, H });
  assert.equal(run.state, 'in'); assert.equal(run.age, age, 'its few seconds do not run while nobody is in view');
  for (let i = 0; i < 100; i++) run.step(0.1, { allowed: true, hands, roundLeft: 80, W, H, paused: true });
  assert.equal(run.age, age, 'and not under the pause card'); assert.equal(pops.length, 0);
});

test('never in the last ten seconds, and "Finished!" takes it away: it is not opened and may come in another round', () => {
  const pops = [], run = new GiftRun({ gift: GIFTX, onPop: (i) => pops.push(i) });
  const hands = [{ x: 0.2, y: 0.85, seat: 0 }];
  run.step(GIFT.calm + 0.1, { allowed: true, hands, roundLeft: 25, W, H });
  assert.equal(run.state, 'in');
  run.step(0.1, { allowed: true, hands, roundLeft: 10, W, H });
  assert.equal(run.done, true); assert.equal(run.cancelled, true); assert.equal(pops.length, 0, 'taken away, not popped');
  assert.equal(run.active, false, 'nothing is drawn in the last ten seconds');
  const two = new GiftRun({ gift: GIFTX }); two.step(GIFT.calm + 0.1, { allowed: true, hands, roundLeft: 40, W, H });
  two.cancel(); assert.equal(two.done, true); assert.equal(two.active, false, 'Finished! cancels it');
  /* never a second one: a finished run does nothing more */
  for (let i = 0; i < 50; i++) two.step(0.1, { allowed: true, hands, roundLeft: 40, W, H });
  assert.equal(two.state, 'done');
});

test('a run that is only waiting draws nothing; drawing the present and its burst uses the palette and never throws', () => {
  const calls = [], ctx = new Proxy({}, { get(t, k){ if (k in t) return t[k]; if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop(){} }); if (k === 'getTransform') return () => ({ a: 1 }); return (...a) => { calls.push(k); }; }, set(t, k, v){ t[k] = v; return true; } });
  const run = new GiftRun({ gift: GIFTX });
  run.draw(ctx, W, H); assert.equal(calls.length, 0, 'waiting: nothing drawn');
  run.step(GIFT.calm + 0.1, { allowed: true, hands: [{ x: 0.2, y: 0.8, seat: 0 }], roundLeft: 80, W, H });
  run.draw(ctx, W, H); assert.ok(calls.length > 20, 'the present is drawn');
  run._pop({ x: 0.2, y: 0.8, seat: 0 }); calls.length = 0; run.draw(ctx, W, H); assert.ok(calls.length > 10, 'and the burst');
});
