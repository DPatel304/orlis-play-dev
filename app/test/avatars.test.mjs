import test from 'node:test';
import assert from 'node:assert/strict';
import { Avatars } from '../src/toolbox/avatars.js';
import { pose, L } from '../src/tracking/pose.js';

function player(i, hand = {}){
  const p = pose.players[i];
  p.present = true;
  p.lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 0.9 }));
  Object.assign(p.lm[L.L_SHOULDER], { x: 0.45, y: 0.35 }); Object.assign(p.lm[L.R_SHOULDER], { x: 0.55, y: 0.35 });
  Object.assign(p.lm[L.L_HIP], { x: 0.46, y: 0.6 });       Object.assign(p.lm[L.R_HIP], { x: 0.54, y: 0.6 });
  p.hands.left  = { x: 0.3, y: 0.5, vx: 0, vy: 0, speed: 0, ...hand };
  p.hands.right = { x: 0.7, y: 0.5, vx: 0, vy: 0, speed: 0 };
}
function fakeCtx(){
  const calls = [];
  return { calls, ctx: new Proxy({}, {
    get(t, k){
      if (k in t) return t[k];
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop(){} });
      return (...a) => { calls.push(k); };
    },
    set(t, k, v){ t[k] = v; return true; }
  }) };
}

test.beforeEach(() => { pose.mouse.active = false; pose.players[1].present = false; });

test('a hand moving fast leaves a trail of sparkles; a still one does not', () => {
  player(0);
  const still = new Avatars();
  for (let i = 0; i < 60; i++) still.step(1 / 60, 1);
  assert.equal(still.sparks.length, 0);

  player(0, { speed: 2, vx: 2 });
  const swift = new Avatars();
  for (let i = 0; i < 30; i++) swift.step(1 / 60, 1);
  assert.ok(swift.sparks.length > 5, `only ${swift.sparks.length} sparkles`);
});

test('a streak bursts sparkles from that player and makes their hands glow', () => {
  player(0);
  const av = new Avatars();
  av.burst(0, 1);
  assert.ok(av.sparks.length >= 30, 'both hands should burst');
  assert.ok(av.sparks.every(s => s.who === 0));
  for (let i = 0; i < 120; i++) av.step(1 / 60, 1, [2, 0]);
  assert.ok(av.glow[0] > 0.9 && av.glow[1] < 0.05);
});

test('the mouse shows as one hand, not two', () => {
  player(0);
  pose.mouse.active = true;
  assert.equal(new Avatars()._hands(1).length, 1);
  pose.mouse.active = false;
  assert.equal(new Avatars()._hands(1).length, 2);
});

test('players can see themselves: a body is drawn for everyone present', () => {
  player(0);
  const { calls, ctx } = fakeCtx();
  new Avatars().drawBodies(ctx, 1920, 1080, 1);
  assert.ok(calls.filter(k => k === 'stroke').length >= 4, 'torso and limbs');
  assert.ok(calls.includes('arc'), 'a head');

  pose.players[0].present = false;
  const empty = fakeCtx();
  new Avatars().drawBodies(empty.ctx, 1920, 1080, 1);
  assert.equal(empty.calls.length, 0, 'nobody there, nothing drawn');
});

/* The playtest (2026-12-11): the older hand games showed the children only as glow dots; now each child is their Cubo along the bottom. */
test('drawCubos: each child in view stands along the bottom under where they are, in order, never on top of each other', async () => {
  const { fxState } = await import('../src/games/common.js');
  player(0); player(1);
  for (const lm of [pose.players[1].lm]) { lm[L.L_HIP].x = 0.5; lm[L.R_HIP].x = 0.52; }   /* two children almost on the same spot */
  const av = new Avatars(), { ctx, calls } = fakeCtx();
  av.drawCubos(ctx, 1920, 1080, 2);
  assert.ok(calls.length > 20, 'their characters are drawn');
  const [a, b] = av.row.x;
  assert.ok(a != null && b != null, 'both children have a place in the row');
  assert.ok(Math.abs(a - b) >= 0.21 * 1080 * 0.95 - 1e-6, `they stand apart (${a}, ${b})`);
  assert.ok(Math.min(a, b) >= 0.21 * 1080 * 0.5 && Math.max(a, b) <= 1920 - 0.21 * 1080 * 0.5, 'and inside the picture');
  /* behind the results stage nothing is drawn (the children are on the stands, 0088) */
  fxState.hidePlayers = true;
  const hidden = fakeCtx(); av.drawCubos(hidden.ctx, 1920, 1080, 2);
  fxState.hidePlayers = false;
  assert.equal(hidden.calls.length, 0);
  /* nobody in view: nothing drawn */
  pose.players[0].present = false; pose.players[1].present = false;
  const empty = fakeCtx(); new Avatars().drawCubos(empty.ctx, 1920, 1080, 2);
  assert.equal(empty.calls.length, 0);
});

test('the older hand games draw the children as their Cubos, under their hand dots', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  for (const g of ['sleepy-bear']){
    const src = readFileSync(new URL(existsSync(new URL(`../src/games/${g}.js`, import.meta.url)) ? `../src/games/${g}.js` : `../src/games/${g}/game.js`, import.meta.url), 'utf8');
    const cubos = src.indexOf('this.avatars.drawCubos('), mitts = src.indexOf('this.avatars.drawMitts(');
    assert.ok(cubos > 0, `${g} draws the children's Cubos`);
    assert.ok(cubos < mitts, `${g}: the hand dots go on top of the Cubos`);
  }
  /* except Leaf Pile (the owner, 2026-12-12), Keep It Up (the owner, 2026-12-14) and Pop Party, Stack It High, Sky Painter and Save the Harvest (the owner, 2026-12-21), which show no Cubo: only the hands */
  for (const g of ['leaf-pile', 'keep-it-up', 'pop-party', 'stack-it-high', 'sky-painter', 'save-the-harvest']){
    const src = readFileSync(new URL(`../src/games/${g}/game.js`, import.meta.url), 'utf8');
    assert.equal(src.indexOf('this.avatars.drawCubos('), -1, `${g} draws no Cubos`);
    assert.ok(src.indexOf('this.avatars.drawMitts(') > 0, `${g} still draws the hands`);
  }
});

test('Cubo from the side draws standing, running, ducking and dressed up', async () => {
  const { sideBody } = await import('../src/toolbox/avatar-art.js');
  const { ctx, calls } = fakeCtx();
  for (const [ph, opts] of [[null], [1.2], [4, { rot: 0.2, squash: 0.3 }]]) for (const wear of [null, { hat: 'party-hat' }]){
    calls.length = 0; sideBody(ctx, 100, 200, 120, { colour: 'blue', wear }, ph, opts);
    assert.ok(calls.includes('fill'), 'something is drawn');
    assert.equal(calls.filter(k => k === 'save').length, calls.filter(k => k === 'restore').length, 'the canvas is handed back as it was');
  }
});
