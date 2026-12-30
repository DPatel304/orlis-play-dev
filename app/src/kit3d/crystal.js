/* The rainbow crystal cube: a treasure from Cubo's homeland (the owner, 2026-12-26: "something I can use in other games too ... something from cubos homeland that
   is very valuable"). A solid cube balanced on a corner, each face a 3 x 3 grid of bright tiles running through the rainbow, in a thick white grid (the owner,
   2026-12-26: "opaque with more solid colors and less blurring", then "each side should be rainbow colored ... Rubik's cube esque"). First used as the prize in
   Cubo's Board Game; its 2D twin is toolbox/crystal.js. crystalCube3D() gives a new THREE.Group (edge 0.5 at scale 1) that shares its geometry and materials. */
import * as THREE from 'three';
import { strong } from './look.js';

const RAINBOW = ['touch.cherry', 'touch.tangerine', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'touch.grape'];
const E = 0.5, T = 0.03, L = [-E / 2, -E / 6, E / 6, E / 2];   /* edge, grid line, where the lines run */
let PARTS = null;
function parts(){
  if (PARTS) return PARTS;
  /* the tiles: each triangle of a 3 x 3 x 3 box takes its tile's colour, in diagonal rainbow bands, each face starting one colour on */
  const R = RAINBOW.map(n => new THREE.Color(strong(n))), g = new THREE.BoxGeometry(E, E, E, 3, 3, 3).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3);
  const tile = (u) => Math.min(2, Math.floor((u + E / 2) / (E / 3)));
  for (let v = 0; v < p.count; v += 3){
    const m = [0, 1, 2].map(a => (p.getComponent(v, a) + p.getComponent(v + 1, a) + p.getComponent(v + 2, a)) / 3), n = m.findIndex(x => Math.abs(Math.abs(x) - E / 2) < 1e-4);
    const [i, j] = [0, 1, 2].filter(a => a !== n).map(a => tile(m[a])), col = R[(i + j + n * 2 + (m[n] > 0 ? 1 : 0)) % 6];
    for (let k = 0; k < 3; k++) col.toArray(c, (v + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  return PARTS = { g, solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, flatShading: true }),
    bar: new THREE.BoxGeometry(E + T, T, T), trim: new THREE.MeshStandardMaterial({ color: strong('earth.snow'), roughness: 0.4 }) };
}
/* the white grid: bars along each axis, wherever two grid lines meet on the surface (edges included) */
const BARS = [];
for (let b = 0; b < 3; b++) for (const u of L) for (const w of L) if (Math.abs(u) === E / 2 || Math.abs(w) === E / 2) BARS.push([b, u, w]);
export function crystalCube3D(){
  const P = parts(), gr = new THREE.Group(), tilt = new THREE.Group(); tilt.rotation.set(Math.atan(Math.SQRT1_2), 0, Math.PI / 4);   /* (on a corner) */
  const m = new THREE.Mesh(P.g, P.solid), grid = new THREE.InstancedMesh(P.bar, P.trim, BARS.length), o = new THREE.Object3D(); m.castShadow = true;
  BARS.forEach(([b, u, w], k) => {
    const q = [0, 0, 0]; q[(b + 1) % 3] = u; q[(b + 2) % 3] = w; o.position.fromArray(q); o.rotation.set(0, b === 2 ? -Math.PI / 2 : 0, b === 1 ? Math.PI / 2 : 0); o.updateMatrix(); grid.setMatrixAt(k, o.matrix);
  });
  tilt.add(m, grid); gr.add(tilt); return gr;
}
