/* "Add an accessory once, see it everywhere" (docs/accessories.md): every item Cubo can wear (toolbox/accessories.js) has a small 3D model (kit3d/accessories3d.js),
   so the 3D Cubo wears it in every 3D game, and Ninja Course's three-quarter Cubo draws it with the kit's own 2D drawings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACCESSORIES } from '../src/toolbox/accessories.js';
import { MODELS3D, LOOK, buildCharacter, poseCharacter, faceTo, disposeCharacter, lookKey } from '../src/kit3d/index.js';
import { drawSide } from '../src/games/ninja-course/figure-side.js';
import { CUBO } from '../src/toolbox/look.js';

const PART = { hat: 'head', face: 'head', neck: 'body', back: 'body' };
const count = (m) => m.geometry.attributes.position.count;
const tris = (R) => Object.values(R.m).reduce((s, m) => s + count(m) / 3, 0);

test('every accessory has a 3D model, on the part its spot is on, and no model is left over', () => {
  for (const a of ACCESSORIES){
    assert.ok(MODELS3D[a.id], `${a.id} has no 3D model: add one to src/kit3d/accessories3d.js (docs/accessories.md)`);
    assert.equal(MODELS3D[a.id].on, PART[a.slot], `${a.id} (${a.slot}) goes on the ${PART[a.slot]}`);
  }
  for (const id of Object.keys(MODELS3D)) assert.ok(ACCESSORIES.some(a => a.id === id), `${id} is a 3D model with no 2D item`);
});

test('the 3D Cubo wears each item: it builds from the front and behind, in every pose, adds to the right part and stays light', () => {
  const bare = buildCharacter(LOOK, CUBO), base = tris(bare), head0 = count(bare.m.head), body0 = count(bare.m.body); disposeCharacter(bare);
  for (const a of ACCESSORIES){
    const look = { ...CUBO, wear: { [a.slot]: a.id } }, R = buildCharacter(LOOK, look);
    const part = PART[a.slot], other = part === 'head' ? 'body' : 'head';
    assert.ok(count(R.m[part]) > (part === 'head' ? head0 : body0), `${a.id} adds to the ${part}`);
    assert.equal(count(R.m[other]), other === 'head' ? head0 : body0, `${a.id} leaves the ${other} alone`);
    assert.ok(tris(R) - base < 4500, `${a.id} is light: ${tris(R) - base} triangles`);
    assert.ok(tris(R) < 9000, `${a.id}: the whole character stays light: ${tris(R)}`);
    for (const view of ['front', 'back']) for (const pose of ['stand', 'run', 'jump', 'duck', 'lean', 'cheer']){
      faceTo(R, view); assert.doesNotThrow(() => poseCharacter(R, LOOK, { X: 0, Z: 0, t: 0.4, pose, air: 0, scale: 1 }, 1 / 60), `${a.id} ${view} ${pose}`);
    }
    disposeCharacter(R);
  }
});

test('a whole outfit (one of each spot) builds, and a worn hat takes the place of the old built-in top', () => {
  const outfit = { hat: 'wizard-hat', face: 'round-glasses', neck: 'scarf', back: 'cape' };
  const R = buildCharacter(LOOK, { ...CUBO, wear: outfit }); assert.ok(tris(R) < 12000, 'an outfit stays light: ' + tris(R)); disposeCharacter(R);
  const capOnly = buildCharacter(LOOK, { ...CUBO, top: 'cap' }), both = buildCharacter(LOOK, { ...CUBO, top: 'cap', wear: { hat: 'top-hat' } }), hatOnly = buildCharacter(LOOK, { ...CUBO, wear: { hat: 'top-hat' } });
  assert.equal(count(both.m.head), count(hatOnly.m.head), 'one hat at a time: the worn one');
  assert.notEqual(count(capOnly.m.head), count(hatOnly.m.head));
  [capOnly, both, hatOnly].forEach(disposeCharacter);
});

test('a game rebuilds its Cubo when what the child wears changes (lookKey)', () => {
  const a = lookKey({ ...CUBO }), b = lookKey({ ...CUBO, wear: { hat: 'beanie' } }), c = lookKey({ ...CUBO, wear: { hat: 'beanie' } }), d = lookKey({ ...CUBO, wear: { hat: 'beanie', neck: 'scarf' } });
  assert.notEqual(a, b); assert.equal(b, c); assert.notEqual(b, d);
  assert.equal(lookKey({ ...CUBO, wear: { hat: 'not-a-hat' } }), a, 'an unknown item is not worn');
  const R = buildCharacter(LOOK, { ...CUBO, wear: { neck: 'medal' } }); assert.equal(R.key, lookKey({ ...CUBO, wear: { neck: 'medal' } }), 'the built character keeps its key'); disposeCharacter(R);
});

test('Ninja Course\'s Cubo draws what the child wears, with the kit\'s own drawings', () => {
  /* one recording context for the page and its scratch canvases (the figure keeps its scratch canvases between drawings) */
  let n = 0;
  const ctx = new Proxy({ globalAlpha: 1 }, { get(t, k){ if (k in t) return t[k]; if (k === 'getTransform') return () => ({ a: 1, b: 0 }); if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop(){} }); return () => { n++; }; }, set(t, k, v){ t[k] = v; return true; } });
  const real = globalThis.OffscreenCanvas;
  globalThis.OffscreenCanvas = class { constructor(w, h){ this.width = w; this.height = h; } getContext(){ return ctx; } };
  const calls = (look) => { n = 0; drawSide(ctx, 100, 200, 80, look, 'run', 0.2); return n; };
  test.after(() => { globalThis.OffscreenCanvas = real; });
  const bare = calls(CUBO);
  for (const a of ACCESSORIES) assert.ok(calls({ ...CUBO, wear: { [a.slot]: a.id } }) > bare, `${a.id} is drawn on Ninja Course's Cubo`);
});
