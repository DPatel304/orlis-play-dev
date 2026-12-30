/* The Blender models (the trial on Pterry Flight, 2026-12-13): every file in src/art/models/ loads, is coloured by palette NAMES only,
   stands on the ground, keeps to its triangle budget, and Pterry Flight's scene keeps its code shapes when no model is handed in. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sceneToGeometry, model, gltfLoader } from '../src/toolbox/model-slots.js';
import { PALETTE } from '../src/games/assets/palette.js';
import { MODEL_SLOTS } from '../src/games/ptero-flight/sky-3d.js';
import { SUMMER_THINGS } from '../src/kit3d/summer3d.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'art', 'models');
const FILES = readdirSync(DIR).filter(f => f.endsWith('.glb'));
/* the most triangles a model may have: trees are drawn by the thousand, herds by the dozen */
const BUDGET = { 'pterry-tree-round': 700, 'pterry-tree-tall': 600, 'pterry-bush': 400, 'pterry-longneck': 7000, 'pterry-trike': 6500, 'pterry-longneck-far': 1500, 'pterry-trike-far': 1500, 'pterry-cloud': 1200, 'spring-meadow': 70000, 'spring-cloud-a': 1200, 'spring-cloud-b': 1200,
  'summer-beach': 40000, 'summer-sandcastle': 6000, 'summer-crab': 3500, 'summer-seagull': 2000, 'summer-dolphin': 4500, 'summer-umbrella': 2000,
  'summer-rock': 800, 'summer-fence': 1800, 'summer-hedge': 3000, 'summer-stall': 4500, 'summer-palm': 6200, 'summer-shell': 2000, 'summer-starfish': 4000,
  /* Basketball Shootout's (tools/blender/basketball.py): a hoop, a net, a ball or two and two hands for each of up to four children, seen up close */
  'hoops-hoop': 2800, 'hoops-net': 2000, 'hoops-ball': 3800, 'hoops-hand': 5000,
  /* the Spring sandbox's ten things (tools/blender/spring-things.py): each is a hero piece seen up close, one of a kind or two or three in the level (about 60,000 triangles together, drawn unlit) */
  'spring-tree': 5200, 'spring-tree-wide': 5200, 'spring-hedge': 4600, 'spring-blossom-bush': 5200, 'spring-rocks': 2600, 'spring-fence': 1200, 'spring-cottage': 3400, 'spring-butterfly': 900, 'spring-butterfly-wing': 900,
  'spring-bluebird': 2600, 'spring-bluebird-wing': 500, 'spring-strawberry': 5400, 'spring-pond': 5000 };
const parse = (f) => { const b = readFileSync(join(DIR, f)); return new Promise((ok, no) => gltfLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, no)); };
const known = (s) => s.split(/[>~]/).every(n => { const [g, k] = n.split('/')[0].split('.'); return !!(PALETTE[g] && PALETTE[g][k]); });

test('every model is packed (meshopt, lossless: after a Blender script writes one, run node tools/pack-models.mjs)', () => {
  for (const f of FILES){ const b = readFileSync(join(DIR, f)), n = b.readUInt32LE(12); assert.ok((JSON.parse(b.subarray(20, 20 + n).toString('utf8')).extensionsRequired || []).includes('EXT_meshopt_compression'), f + ' is not packed'); }
});

test('every slot Pterry Flight asks for has its Blender file', () => {
  for (const slot of [...MODEL_SLOTS.trees, ...MODEL_SLOTS.herd, ...MODEL_SLOTS.far, MODEL_SLOTS.cloud]) assert.ok(FILES.includes(slot + '.glb'), slot);
});

test('each model: palette names only, no textures, on the ground, inside its budget', async () => {
  for (const f of FILES){
    const gl = await parse(f), slot = f.replace(/\.glb$/, ''), names = [];
    gl.scene.traverse(o => { if (o.isMesh){ names.push(o.material.name); assert.ok(!o.material.map, f + ' has a texture'); } });
    assert.ok(names.length, f + ' has meshes');
    for (const n of names) assert.ok(known(n), `${f}: material "${n}" is not a palette name`);
    const g = sceneToGeometry(gl.scene), tris = g.attributes.position.count / 3;
    /* lit models carry normals; a model with its light baked in (the Spring meadow, the Summer beach and its things) is drawn unlit and needs none; Basketball Shootout's lit ball and hands get theirs as they load (smoothed) */
    const want = /^(spring|summer|base|hoops)-/.test(slot) ? ['color', 'position'] : ['color', 'normal', 'position'];
    assert.deepEqual(Object.keys(g.attributes).sort(), want, slot);
    /* the base play pieces (tools/blender/play-pieces.py, 2026-12-14): small things drawn unlit, a few on screen at once, 4,500 triangles at most each */
    assert.ok(tris <= (BUDGET[slot] || (slot.startsWith('base-') ? 4500 : 1000)), `${slot}: ${tris} triangles`);
    if (slot !== 'hoops-hand') assert.ok(g.boundingBox.min.y > -3 && g.boundingBox.min.y < 1, `${slot} stands on the ground (${g.boundingBox.min.y})`);      /* (hands hold a ball, their arms going down out of the picture) */
    g.dispose();
  }
});

test('the Summer 3D place has its beach and its ten things in Blender, each matching a 2D piece', () => {
  for (const [slot] of SUMMER_THINGS) assert.ok(FILES.includes(slot + '.glb'), slot);
  assert.equal(SUMMER_THINGS.length, 10); for (const [slot, two] of SUMMER_THINGS) assert.ok(two, slot + ' has its 2D piece');
  assert.ok(FILES.includes('summer-beach.glb'));
});

test('with no DOM there are no models, so the game keeps its code shapes', () => {
  assert.equal(model('pterry-longneck'), null);
});
