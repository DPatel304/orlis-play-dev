/* Model slots (2026-12-13, the owner: "try it on pterry flight" — the Blender trial). The 3D twin of art-slots.js.

   Every model is a SLOT, named by its file in app/src/art/models/: pterry-longneck.glb is the slot 'pterry-longneck'. The files are made by a
   script in Blender (app/tools/blender/, run headless: no one opens Blender), and are shapes only: each part's material is named for its PALETTE
   colour ('meadow.deep', 'meadow.deep/shade' for a tone, 'meadow.deep>meadow.grass' for a soft blend from the foot to the top), and this file
   colours the model from palette.js when it loads it. So the palette stays the one place for colours, and a model never carries a colour code.

   A game asks for a slot with model(slot): ONE merged geometry with position, normal and colour (what the kit's Parts makes), ready for a
   Mesh or an InstancedMesh with the kit's lit material; or null while it loads, with no WebGL or no DOM (the Node tests), or when the models
   are switched off, and then the game keeps its code model. So a missing or broken file can never leave a hole.
   The way back to the code models: ?models=code in the address, or localStorage 'orlis.models' = 'code'. The kit's own files load no
   model (test/kit3d.test.mjs): the game takes the geometry from here and hands it to its scene, as it does with pictures. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { color } from '../games/assets/palette.js';

let FOUND = {};
try { FOUND = import.meta.glob('../art/models/*.glb', { eager: true, query: '?url', import: 'default' }); } catch { FOUND = {}; }   /* (Node: no glob, no models) */
export const MODEL_FILES = Object.fromEntries(Object.entries(FOUND).map(([path, url]) => [path.split('/').pop().replace(/\.glb$/, ''), url]));

const hasDom = typeof window !== 'undefined' && typeof document !== 'undefined';
let on = true;
if (hasDom){
  try {
    const q = new URLSearchParams(window.location.search).get('models');
    on = q === 'code' ? false : q === 'blender' ? true : window.localStorage?.getItem('orlis.models') !== 'code';
  } catch { on = true; }
  window.__setModels = (m) => { on = m !== 'code'; return on ? 'blender' : 'code'; };
}

/* a palette name with an optional tone ('meadow.deep/shade') as a three.js colour (the same conversion as the kit's col()) */
const named = (s) => { const [n, tone] = s.trim().split('/'); return new THREE.Color(color(n, tone)); };
/* BAKED LIGHT (the Spring meadow, tools/blender/spring-meadow.py): a model may carry the light Blender worked out for it, as grey in its colour
   attribute (1 = full sun, 0 = deepest shade). The palette colour is then darkened toward a soft lavender shade where the light is low, and the
   game draws it unlit: the painted look. SHADE: the shade's tint (a palette name) and how dark the deepest shade gets. */
export const SHADE = { tint: 'shade.light', depth: 0.42 };
/* PAINTED MARKINGS (Pterry Flight's dinosaurs, tools/blender/pterry-dinos.py): a material named 'a~b~c' is colour a with soft patches of b and c painted
   on, as the painted creatures have a pale tummy and spots: the colour attribute's green says how much of b, its blue how much of c, at each vertex
   (its red is the light, as above). Patches blend at their edges, so they read as painted, never as stuck-on shapes. */
/* colour one part from its material's name: one colour, or a blend from the first (lowest point) to the second (highest); with its markings ('~') and its baked light if it has them */
export function paintPart(g, name){
  const [base, ...marks] = String(name || 'shade.card').split('~'), mk = marks.map(named);
  const [a, b] = base.split('>').map(named), pos = g.attributes.position, n = pos.count, c = new Float32Array(n * 3);
  const lit = g.attributes.color, sh = named(SHADE.tint), dark = new THREE.Color(), d = SHADE.depth;
  let lo = Infinity, hi = -Infinity; if (b) for (let i = 0; i < n; i++){ const y = pos.getY(i); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  const t = new THREE.Color();
  for (let i = 0; i < n; i++){
    const k = b && hi > lo ? (pos.getY(i) - lo) / (hi - lo) : 0, s = k * k * (3 - 2 * k);
    t.copy(a); if (b) t.lerp(b, s);
    if (lit && mk[0]) t.lerp(mk[0], lit.getY(i));
    if (lit && mk[1]) t.lerp(mk[1], lit.getZ(i));
    if (lit){ const l = lit.getX(i); dark.copy(t).multiply(sh).multiplyScalar(1 - d); t.lerp(dark, 1 - l); }
    c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/* a loaded glTF scene as ONE geometry: every mesh in place, painted from its material's name, merged */
export function sceneToGeometry(root){
  root.updateMatrixWorld(true); const list = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    list.push(paintPart(g, o.material && o.material.name));
  });
  if (!list.length) return null;
  const g = mergeGeometries(list, false); list.forEach(p => p.dispose());
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

/* A file is loaded the first time a game asks for its slot, together with the rest of its family (the slots with the same first word: 'spring-*',
   'pterry-*', 'summer-*'), so a game's set arrives together (2026-12-13: loading every model at the start slowed every 3D game once the Summer
   beach and its things came in); a game only ever loads its own family. */
const geos = {}, failed = {}, asked = {};
let L = null;
/* the loader for the model files: they are packed with meshopt (tools/pack-models.mjs, lossless, about a third smaller), so it carries the decoder */
export const gltfLoader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
function load(slot){
  if (asked[slot] || !hasDom || !on || !MODEL_FILES[slot]) return; asked[slot] = true;
  L ||= gltfLoader();
  L.load(MODEL_FILES[slot], (gl) => { try { geos[slot] = sceneToGeometry(gl.scene); } catch { failed[slot] = true; } }, undefined, () => { failed[slot] = true; });
}
/* start loading these slots now (a game that knows what it will ask for); with no list, every model (the old way, for tools) */
export function loadModels(slots = Object.keys(MODEL_FILES)){ for (const s of slots) load(s); }
/* (for the tools: true once every slot asked for has loaded or failed, so a capture with a hand-moved clock can wait for the models) */
if (hasDom) window.__modelsReady = () => !on || Object.keys(asked).every(k => geos[k] || failed[k]);

/* the slot's geometry, or null (use the code model) while it loads, or with models off. Shared: a scene that keeps it should clone it, so its dispose() frees its own copy */
const family = (slot) => slot.split('-')[0] + '-';
export const model = (slot) => { if (!on) return null; if (!geos[slot] && !asked[slot]) loadModels(Object.keys(MODEL_FILES).filter(k => k.startsWith(family(slot)))); return geos[slot] || null; };
export const modelsOn = () => on;

/* ---------- A downloaded game's models (2026-12-17: the 3D games come through the games feed too) ----------
   A game in the sealed worker loads no file and runs no WebAssembly (its frame's policy allows neither), so the app hands it the models it
   will ask for as plain geometry: the families its code names ('pterry-', 'spring-'...), loaded here as built-in games load them, then each
   slot's position, normal and colour arrays. The game's model(slot) answers from those, the same geometry the built-in game gets. */
const MODEL_WAIT = 8000;
export const modelFamilies = (code) => [...new Set(Object.keys(MODEL_FILES).map(family))].filter(f => String(code || '').includes(`'${f}`) || String(code || '').includes(`"${f}`) || String(code || '').includes('`' + f));
/* the models a game's code names, as arrays (null: none, models off, or no page); waits for them to load, at most MODEL_WAIT ms */
export async function modelArrays(code){
  if (!hasDom || !on) return null;
  const fams = modelFamilies(code); if (!fams.length) return null;
  const slots = Object.keys(MODEL_FILES).filter(k => fams.includes(family(k)));
  loadModels(slots);
  const t0 = Date.now();
  while (!slots.every(s => geos[s] || failed[s]) && Date.now() - t0 < MODEL_WAIT) await new Promise(r => setTimeout(r, 30));
  const out = {};
  for (const s of slots){
    const g = geos[s]; if (!g) continue;
    const a = (k) => g.attributes[k] ? new Float32Array(g.attributes[k].array) : null;
    out[s] = { position: a('position'), normal: a('normal'), color: a('color') };
  }
  return Object.keys(out).length ? out : null;
}
/* worker side: the arrays the app gave, as geometries */
export function giveModels(map){
  for (const [slot, m] of Object.entries(map || {})){
    if (typeof slot !== 'string' || !m || !(m.position instanceof Float32Array)) continue;
    try {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.position, 3));
      if (m.normal instanceof Float32Array) g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3)); else g.computeVertexNormals();
      if (m.color instanceof Float32Array) g.setAttribute('color', new THREE.BufferAttribute(m.color, 3));
      g.computeBoundingSphere(); g.computeBoundingBox();
      geos[slot] = g; asked[slot] = true;
    } catch {}
  }
}
/* (the runtime's door, in the sealed worker only: kit/runtime/main.js hands the 'models' message here) */
if (!hasDom && typeof self !== 'undefined' && typeof self.postMessage === 'function' && typeof importScripts === 'function'){
  try { Object.defineProperty(self, '__orlisGiveModels', { value: giveModels, writable: false, configurable: false }); } catch {}
}
