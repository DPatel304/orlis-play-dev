/* The rainbow crystal cube: a treasure from Cubo's homeland (the owner, 2026-12-26: "something I can use in other games too ... something from cubos homeland that
   is very valuable"). A solid cube balanced on a corner, each face one bright rainbow colour, with a thick white trim on its edges so it stands out on the grass
   (the owner, 2026-12-26: "opaque with more solid colors and less blurring"; no glass, no glow). First used as the prize in Cubo's Board Game; its 2D twin is
   ui/crystal.js. crystalCube3D() gives a new THREE.Group (edge 0.5 at scale 1) that shares its geometry and materials. */
import * as THREE from 'three';
import { strong } from './look.js';

const RAINBOW = ['touch.cherry', 'touch.mint', 'touch.sunflower', 'touch.grape', 'touch.lagoon', 'touch.tangerine'];   /* (BoxGeometry's face order: no two neighbours alike) */
const E = 0.5, T = 0.07;   /* edge, trim */
let PARTS = null;
function parts(){
  if (PARTS) return PARTS;
  const faces = RAINBOW.map(n => { const col = new THREE.Color(strong(n)); return new THREE.MeshStandardMaterial({ color: col, emissive: col.clone().multiplyScalar(0.25), roughness: 0.55, flatShading: true }); });
  return PARTS = { box: new THREE.BoxGeometry(E, E, E), faces, bar: new THREE.BoxGeometry(E + T, T, T), trim: new THREE.MeshStandardMaterial({ color: strong('earth.snow'), roughness: 0.4 }) };
}
export function crystalCube3D(){
  const P = parts(), gr = new THREE.Group(), tilt = new THREE.Group(); tilt.rotation.set(Math.atan(Math.SQRT1_2), 0, Math.PI / 4);   /* (on a corner) */
  const m = new THREE.Mesh(P.box, P.faces); m.castShadow = true; tilt.add(m);
  /* the twelve edges: four bars along each axis */
  for (let a = 0; a < 3; a++) for (const u of [-1, 1]) for (const v of [-1, 1]){
    const b = new THREE.Mesh(P.bar, P.trim), p = [0, 0, 0]; p[(a + 1) % 3] = u * E / 2; p[(a + 2) % 3] = v * E / 2; b.position.fromArray(p);
    if (a === 1) b.rotation.z = Math.PI / 2; if (a === 2) b.rotation.y = Math.PI / 2; tilt.add(b);
  }
  gr.add(tilt); return gr;
}
