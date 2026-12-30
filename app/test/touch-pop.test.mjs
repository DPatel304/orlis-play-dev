/* Things kids touch pop (the owner, 2026-12-14): the kit's touch-pop pieces are in the kit, draw nothing when there is no picture or no
   canvas (the code art then draws as before), and use palette names only. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { drawPop, popBehind } from '../src/kit2d/index.js';

test('touch-pop is in the kit and quietly does nothing with no picture or canvas', () => {
  const calls = [];
  const c = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => calls.push(k)), set: (t, k, v) => { t[k] = v; return true; } });
  assert.equal(drawPop(c, 'no-such-slot', 10, 10, 50), false);
  assert.equal(popBehind(c, 10, 10, 50), false);
  assert.deepEqual(calls, []);
});

test('touch-pop uses palette names, never raw colour codes', () => {
  const src = readFileSync(new URL('../src/toolbox/touch-pop.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsl/i.test(src));
  assert.match(src, /alpha\('sky\.sun'/); assert.match(src, /alpha\('shade\.shadow'/);
});
