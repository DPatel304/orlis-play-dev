import test from 'node:test';
import assert from 'node:assert/strict';
import { under, show3D, tidyUnder } from '../src/toolbox/under-stage.js';

const W = 1280, H = 720, K = 1.5;
const make = (id, m = {}) => { const did = [], c = { did, globalAlpha: 1, canvas: { id, width: W * K, height: H * K, before: () => did.push('under') },
  getTransform: () => ({ a: K, b: 0, c: 0, d: K, e: 0, f: 0, ...m }), drawImage: () => did.push('copy'), clearRect: () => did.push('clear') }; return c; };
const pic = () => ({ gone: 0, remove(){ this.gone++; } });

test('a 3D picture goes under the stage once, and only the stage is cleared after that', () => {
  const c = make('stage'), a = pic(), b = pic();
  show3D(c, a, W, H); tidyUnder(); show3D(c, a, W, H); tidyUnder();
  assert.deepEqual(c.did, ['under', 'clear', 'clear']); assert.equal(a.gone, 0);
  show3D(c, b, W, H); assert.equal(a.gone, 1, 'another game\'s canvas takes its place');
  tidyUnder(); tidyUnder(); assert.equal(b.gone, 1, 'a frame without it takes it off the page'); assert.equal(under.el, null);
});

test('anywhere else it is copied', () => {
  const faded = make('stage'); faded.globalAlpha = 0.5;
  for (const c of [make(''), faded, make('stage', { e: 40 }), make('stage', { a: K / 2, d: K / 2 })]){ show3D(c, pic(), W, H); assert.deepEqual(c.did, ['copy']); }
  under.copy = true; const c = make('stage'); show3D(c, pic(), W, H); under.copy = false; assert.deepEqual(c.did, ['copy']);
});
