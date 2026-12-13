/* The pixel-ratio check (owner, 2026-12-04, Rocket Race "picture in picture"): the shell's canvas runs under a pixel-ratio scale (setTransform(dpr, ...) in main.js), and the backdrops
   of How to play, the pause card and the results stage draw a game into a half-size canvas under another scale. A game's draw() must leave the transform exactly as it found it
   and balance every save() with a restore(): one stray identity reset (or a missing restore) throws the scale away for the rest of the frame and every frame after it.
   Nothing shows at a pixel ratio of 1, which is why this runs every game, built in and Labs, at 2, 1.5, 1.25 and a half-size backdrop. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, LABS } from '../src/games/index.js';
import { pose, L } from '../src/tracking/pose.js';
import { goldenLeaf } from '../src/games/leaf-pile/leaf-fx.js';
import { putXY, TOY_NAMES, toySprite } from '../src/kit2d/index.js';

/* offscreen scratch canvases (baked art, cut-outs) get a matrix context too, so the games that paint through them run */
const El = document.createElement('canvas').constructor;
if (!El.prototype.getContext) El.prototype.getContext = function(){ return this._g || (this._g = matrixCtx([1, 0, 0, 1, 0, 0])); };

globalThis.Path2D ??= class { addPath(){} roundRect(){} moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} arc(){} ellipse(){} rect(){} closePath(){} };
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
/* a fake 2D context that keeps the real matrix and save/restore stack; everything else is a no-op */
export function matrixCtx(base){
  let m = base.slice(); const stack = []; const store = {}; const grad = { addColorStop(){} };
  const api = {
    get m(){ return m; }, get depth(){ return stack.length; }, min: 0,
    save(){ stack.push({ m: m.slice() }); },
    restore(){ const s = stack.pop(); if (s){ m = s.m; } else { api.min = -1; api.where = api.where || new Error().stack.split('\n').slice(2, 5).join(' | '); } },
    translate(x, y){ m = mul(m, [1, 0, 0, 1, x, y]); },
    rotate(a){ m = mul(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); },
    scale(x, y){ m = mul(m, [x, 0, 0, y, 0, 0]); },
    transform(a, b, c, d, e, f){ m = mul(m, [a, b, c, d, e, f]); },
    setTransform(a, b, c, d, e, f){ if (a && typeof a === 'object'){ m = [a.a, a.b, a.c, a.d, a.e, a.f]; } else m = [a, b, c, d, e, f]; },
    resetTransform(){ m = [1, 0, 0, 1, 0, 0]; },
    getTransform(){ return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }; }
  };
  return new Proxy(api, {
    get(t, k){
      if (k in t) return t[k];
      if (k in store) return store[k];
      if (k === 'canvas') return { width: 1920, height: 1080 };
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createConicGradient') return () => grad;
      if (k === 'createImageData' || k === 'getImageData') return (w, h) => ({ data: new Uint8ClampedArray(Math.max(4, Math.min(1e6, Math.floor((w || 1) * (h || 1)) * 4))), width: w, height: h });
      if (k === 'measureText') return () => ({ width: 10 });
      return () => {};
    },
    set(t, k, v){ store[k] = v; return true; }
  });
}
const body = () => {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, v: 0.9 }));
  Object.assign(lm[L.L_SHOULDER], { x: 0.42, y: 0.35 }); Object.assign(lm[L.R_SHOULDER], { x: 0.58, y: 0.35 });
  Object.assign(lm[L.L_WRIST], { x: 0.4, y: 0.6 }); Object.assign(lm[L.R_WRIST], { x: 0.6, y: 0.6 });
  Object.assign(lm[L.L_HIP], { x: 0.45, y: 0.6 }); Object.assign(lm[L.R_HIP], { x: 0.55, y: 0.6 });
  return lm;
};
function setPlayers(n){
  pose.mouse.active = false;
  for (let i = 0; i < 2; i++){
    const p = pose.players[i]; p.present = i < n; p.lm = i < n ? body().map(k => ({ ...k })) : null;
    p.centre = { x: i ? 0.65 : 0.35, y: 0.5 }; p.scale = 0.3;
    p.hands.left = { x: 0.3, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.7, y: 0.5, vx: 0, vy: 0, speed: 0 };
  }
  pose.personCount = n;
}
const round = (v) => v.map((x) => +x.toFixed(9));
const BASES = { 'dpr 2': [2, 0, 0, 2, 0, 0], 'dpr 1.5': [1.5, 0, 0, 1.5, 0, 0], 'dpr 1.25': [1.25, 0, 0, 1.25, 0, 0], 'half-size backdrop': [0.5, 0, 0, 0.5, 40, 30] };

for (const g of [...GAMES, ...LABS]){
  test(`${g.id}: draw() leaves the transform as it found it (dpr 2, 1.5, 1.25, a half-size backdrop) and balances save/restore`, () => {
    for (const players of [1, 2]){
      setPlayers(players);
      let inst; try { inst = g.create(players); } catch (e) { return; /* a Labs game that needs a browser to be made: the browser check (tools/round-capture.mjs --dpr 2) covers it */ }
      if (typeof inst.draw !== 'function') return;
      const cs = Object.entries(BASES).map(([name, b]) => [name, b, matrixCtx(b)]);
      const secs = Math.min(g.secs || 60, 60);
      for (let i = 0; i < secs * 60; i++){
        inst.step(1 / 60, 1920, 1080);
        if (i % 9 === 0) for (const [name, b, c] of cs){
          inst.draw(c, 1920, 1080);
          assert.deepEqual(round(c.m), round(b), `${g.id} (${name}, ${players}p, frame ${i}): the transform after draw() is not the one before it`);
          assert.equal(c.depth, 0, `${g.id} (${name}): save() without restore()`);
          assert.equal(c.min, 0, `${g.id} (${name}): restore() without save(), at ${c.where}`);
        }
      }
    }
  });
}

test('the checker itself sees a stray identity reset and an unbalanced save', () => {
  const c = matrixCtx([2, 0, 0, 2, 0, 0]); c.setTransform(1, 0, 0, 1, 0, 0); assert.notDeepEqual(c.m, [2, 0, 0, 2, 0, 0]);
  const d = matrixCtx([2, 0, 0, 2, 0, 0]); d.save(); assert.equal(d.depth, 1);
});

/* Leaf Pile's golden leaf ended with a second restore() (one more than its save()): inside any caller's save() it popped the CALLER's state, so a shake or a backdrop's scale went with it. */
test('goldenLeaf balances its save and restore, under a pixel-ratio scale', () => {
  const c = matrixCtx([2, 0, 0, 2, 0, 0]); c.save(); c.translate(30, 40);
  goldenLeaf(c, 100, 100, 1, -0.3, 0.7);
  assert.equal(c.depth, 1, 'the caller\'s save() is still there'); assert.equal(c.min, 0, 'no restore() without a save()');
  c.restore(); assert.deepEqual(round(c.m), [2, 0, 0, 2, 0, 0]);
});

/* putXY culled a toy by comparing its x (in the units of the transform) with the canvas's width (in pixels): in a half-size backdrop (a 0.5 scale) every toy on the right half was dropped. */
test('putXY culls by the canvas width in the transform\'s units, not in pixels (a half-size backdrop, dpr 2)', () => {
  const name = TOY_NAMES().find((n) => toySprite(n));
  assert.ok(name, 'a toy that can be made in the test DOM');
  for (const [k, W] of [[0.5, 1920], [2, 1920], [1, 1920], [1.5, 1280]]){
    const c = matrixCtx([k, 0, 0, k, 0, 0]); const drawn = []; c.canvas = undefined;
    const real = new Proxy(c, { get(t, p){ if (p === 'canvas') return { width: W * k, height: W * k * 0.5625 }; if (p === 'drawImage') return (...a) => drawn.push(a.slice(1, 3)); return t[p]; } });
    putXY(real, name, W * 0.9, 600, 60);
    assert.equal(drawn.length, 1, `a toy at 90 % of the width is drawn at scale ${k}`);
    putXY(real, name, W * 1.8, 600, 60);
    assert.equal(drawn.length, 1, `a toy well off the right edge is still culled at scale ${k}`);
  }
});
