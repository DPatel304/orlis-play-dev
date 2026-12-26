/* The rainbow crystal cube: a treasure from Cubo's homeland (the owner, 2026-12-26: "something I can use in other games too ... something from cubos homeland that
   is very valuable"). A glassy cube balanced on a corner, rainbow across its faces, a white light inside and a soft glow round it. First used as the prize in
   Cubo's Board Game; its 2D twin is kit2d/crystal.js. crystalCube3D() gives a new THREE.Group (edge 0.5 at scale 1) that shares one geometry and material. */
import * as THREE from 'three';
import { strong } from './look.js';
import { alpha } from '../games/assets/palette.js';

const RAINBOW = ['touch.cherry', 'touch.tangerine', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'touch.grape'];
let PARTS = null;
function parts(){
  if (PARTS) return PARTS;
  const R = RAINBOW.map(n => new THREE.Color(strong(n))), hue = (u) => { u = ((u % 1) + 1) % 1 * 6; const i = Math.floor(u); return R[i].clone().lerp(R[(i + 1) % 6], u - i); };
  const g = new THREE.BoxGeometry(0.5, 0.5, 0.5, 2, 2, 2).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let v = 0; v < p.count; v++) c.set(hue((p.getX(v) + p.getY(v) * 1.3 + p.getZ(v) * 0.6) * 1.6 + 0.5).toArray(), v * 3);   /* (the rainbow runs across it, corner to corner) */
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const glass = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.05, clearcoat: 1, iridescence: 0.15, flatShading: true, transparent: true, opacity: 0.95 }); glass.emissive.set(strong('earth.snow')).multiplyScalar(0.17);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const k = cv.getContext('2d'), gr = k.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, alpha('sky.sun', 0.9)); gr.addColorStop(0.4, alpha('sky.sun', 0.35)); gr.addColorStop(1, alpha('sky.sun', 0)); k.fillStyle = gr; k.fillRect(0, 0, 64, 64);
  return PARTS = { g, glass, core: new THREE.BoxGeometry(0.26, 0.26, 0.26), light: new THREE.MeshBasicMaterial({ color: strong('earth.snow') }),
    halo: new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }) };
}
export function crystalCube3D(){
  const P = parts(), gr = new THREE.Group(), tilt = new THREE.Group(); tilt.rotation.set(Math.atan(Math.SQRT1_2), 0, Math.PI / 4);   /* (on a corner) */
  const m = new THREE.Mesh(P.g, P.glass); m.castShadow = true; tilt.add(m, new THREE.Mesh(P.core, P.light)); gr.add(tilt);
  const h = new THREE.Sprite(P.halo); h.scale.setScalar(1.3); gr.add(h); return gr;
}
