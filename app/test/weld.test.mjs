/* Shared corners (toolbox/weld.js): fewer corners, the same triangles in the same order. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Parts, shapes } from '../src/kit3d/geo.js';
import { faceted, weld } from '../src/toolbox/weld.js';

const flat = (g) => { const o = g.index ? g.toNonIndexed() : g; return Object.keys(o.attributes).sort().map(k => [k, Array.from(o.attributes[k].array, (x) => x + 0)]); };
test('a ball keeps each corner once, and every triangle is as it was', () => {
  const loose = new THREE.SphereGeometry(1, 24, 16).toNonIndexed(), before = flat(loose.clone()), n = loose.attributes.position.count, g = weld(loose);
  assert.ok(g.attributes.position.count < n / 4, `${n} to ${g.attributes.position.count}`); assert.deepEqual(flat(g), before);
});
test('Parts: colours are not mixed where two pieces meet, and a built piece can be put in another', () => {
  const g = new Parts().add(shapes.sphere(1), 'toy.red').add(shapes.sphere(1), 'toy.blue').build(), one = new Parts().add(shapes.sphere(1), 'toy.red').build();
  assert.equal(g.attributes.position.count, 2 * one.attributes.position.count);
  assert.deepEqual(flat(new Parts().append(g, { x: 0 }).build()), flat(g));
});
test('faceted: a shape with no light directions gets one for each triangle, on a copy', () => {
  const g = weld(new THREE.SphereGeometry(1, 12, 8).toNonIndexed()); g.deleteAttribute('normal'); const f = faceted(g), n = (f.index ? f.toNonIndexed() : f).attributes.normal;
  assert.ok(!g.attributes.normal); for (let i = 0; i < n.count; i += 3) assert.equal(n.getX(i), n.getX(i + 1)); assert.equal(faceted(f), f);
});
