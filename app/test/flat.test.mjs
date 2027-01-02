/* A still place as one flat picture (kit3d/flat.js): made once, with only the place in it, and again when asked. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { flatPicture } from '../src/kit3d/flat.js';

test('the place is drawn once, without what moves, and then stands behind it', () => {
  const scene = new THREE.Scene(), [hill, catcher, ball, away] = [0, 1, 2, 3].map(() => new THREE.Mesh()), sun = new THREE.DirectionalLight(); scene.add(hill, catcher, sun);
  const flat = flatPicture(scene, catcher), drawn = [], renderer = { setRenderTarget(){}, render: () => drawn.push(scene.children.filter(o => o.visible)) }; scene.add(ball, away); away.visible = false;
  flat.draw(renderer, null, 8, 4); flat.draw(renderer, null, 8, 4);
  assert.deepEqual(drawn, [[hill, catcher, sun]], 'one picture, of the place alone');
  assert.deepEqual([hill, catcher, ball, away].map(o => o.visible), [false, true, true, false]);
  assert.equal(scene.background.image.width, 8);
  flat.again(); assert.equal(scene.background, null);
  flat.draw(renderer, null, 16, 8); assert.equal(drawn.length, 2); assert.deepEqual(drawn[1], [hill, catcher, sun]); assert.equal(scene.background.image.width, 16);
});
