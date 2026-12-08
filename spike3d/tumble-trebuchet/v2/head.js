/* Tumble Town spike (throwaway): a candy trebuchet seen from behind, Cubo winding it three ways (crank a winch, run in a hamster wheel, arms up to pull the release),
   a 3-second flight with the camera chasing the jawbreaker, and a crash into a big candy town with real rigid-body physics (cannon-es). Real 3D with the 3D kit (three.js).
   Driven frame by frame: window.tt.step(dt) then window.tt.render(). */
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { LOOK } from '../../../app/src/kit3d/look.js';
import { litMaterial, makeRenderer, blobTexture, glassMaterial } from '../../../app/src/kit3d/gl.js';
import { col, shapes, Parts, pastel } from '../../../app/src/kit3d/geo.js';
import { buildCharacter, poseCharacter, faceTo } from '../../../app/src/kit3d/character.js';

const W = 960, H = 540, TAU = Math.PI * 2;
const canvas = document.getElementById('c'); canvas.width = W; canvas.height = H;
const renderer = makeRenderer(canvas, LOOK, true); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(col('sky.horizon'), 120, 420);
const lit = litMaterial(LOOK);
const tint = (n, k = 0.12) => pastel(col(n), k);

/* ---------- sky, light ---------- */
{
  const g = new THREE.SphereGeometry(800, 24, 12), n = g.attributes.position.count, a = new Float32Array(n * 3), top = col('sky.high'), low = col('zone.bookRose');
  for (let i = 0; i < n; i++){ const y = g.attributes.position.getY(i) / 800, c = low.clone().lerp(top, Math.max(0, Math.min(1, y * 2.2 + 0.1))); a.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
}
const l = LOOK.light;
scene.add(new THREE.HemisphereLight(col(l.hemiSky), col(l.hemiGround), 2.0));
const sun = new THREE.DirectionalLight(col(l.sun), 2.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.06;
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(col('sky.sun'), 0.9); rim.position.set(20, 30, -60); scene.add(rim);

/* ---------- a mesh from parts ---------- */
const mesh = (build, o = {}) => { const p = new Parts(); build(p); const m = new THREE.Mesh(p.build(), lit); m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false; if (o.pos) m.position.set(...o.pos); scene.add(m); return m; };
const R = (p, w, h, d, c, o = {}, r = 0.12) => p.add(shapes.rbox(w, h, d, Math.min(r, Math.min(w, h, d) * 0.3), 2), typeof c === 'string' ? tint(c) : c, o);
const S = (p, r, c, o = {}) => p.add(shapes.sphere(r, 18, 12), typeof c === 'string' ? tint(c) : c, o);
const CY = (p, rt, rb, h, c, o = {}, seg = 18) => p.add(shapes.cyl(rt, rb, h, seg), typeof c === 'string' ? tint(c) : c, o);
const CO = (p, r, h, c, o = {}) => p.add(shapes.cone(r, h, 18), typeof c === 'string' ? tint(c) : c, o);
const TO = (p, Rr, r, c, o = {}) => p.add(shapes.torus(Rr, r, 10, 28), typeof c === 'string' ? tint(c) : c, o);

