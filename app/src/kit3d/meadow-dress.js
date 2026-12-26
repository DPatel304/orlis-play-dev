/* A richer meadow round a board game's path (the owner, 2026-12-26: "Can we get closer to this look", a lush party board): a wide sandy path with uneven edges,
   soft grass clumps, flower beds and round bushes right up to it, and wooden arrow signs. Any board: it follows the path's lines (a list of [X, Z] polylines),
   so a later winding board reuses it as it is. Everything is instanced (one draw each), and only the bushes and signs cast shadows, so it stays smooth on a TV.
   dressMeadow(world, lines, { rnd, area: [x0, z0, x1, z1], keepOut: [[X, Z, r]], signs: [[X, Z, turn]] }) */
import * as THREE from 'three';
import { strong } from './look.js';

const C = (n) => new THREE.Color(strong(n));
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
const _o = new THREE.Object3D();
/* one instanced mesh from a list: put(o, item) places each; item.col tints it */
function many(world, geo, mat, list, put, shadow = false){
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length;
  list.forEach((q, i) => { _o.rotation.set(0, 0, 0); _o.scale.setScalar(1); put(_o, q); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); if (q.col) m.setColorAt(i, q.col); });
  m.receiveShadow = true; m.castShadow = shadow; world.add(m); return m;
}
/* a wooden signpost with a white arrow, pointing left at turn 0 */
export function arrowSign(){
  const g = new THREE.Group(), wood = lam(C('earth.bark')), white = lam(C('earth.snow'));
  for (const x of [-0.45, 0.45]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.1, 8), wood); p.position.set(x, 0.55, 0); g.add(p); }
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.5, 0.08), wood); b.position.y = 0.85;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 3).rotateZ(Math.PI / 2), white); head.position.set(-0.3, 0.85, 0.06);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.02), white); tail.position.set(0.05, 0.85, 0.06);
  g.add(b, head, tail); g.traverse(m => { m.castShadow = true; }); return g;
}
export function dressMeadow(world, lines, { rnd = Math.random, area = [-15, -10, 15, 10], keepOut = [], signs = [] } = {}){
  const pts = lines.flat(), near = (X, Z) => { let d = 99; for (const [a, b] of pts) d = Math.min(d, Math.hypot(a - X, b - Z)); return d; };
  const free = (X, Z) => keepOut.every(([x, z, r]) => Math.hypot(x - X, z - Z) > r);
  const spots = (n, lo, hi) => { const out = []; for (let k = 0; out.length < n && k < n * 40; k++){ const X = area[0] + rnd() * (area[2] - area[0]), Z = area[1] + rnd() * (area[3] - area[1]), d = near(X, Z); if (d > lo && d < hi && free(X, Z)) out.push({ X, Z }); } return out; };
  /* the sandy path: overlapping discs along the lines, a darker edge under them, so its sides wander */
  const blobs = pts.flatMap(([X, Z]) => [0, 1].map(() => ({ X: X + (rnd() - 0.5) * 0.35, Z: Z + (rnd() - 0.5) * 0.35, r: 0.62 + rnd() * 0.3 })));
  const disc = new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2);
  many(world, disc, lam(C('earth.sand').multiplyScalar(0.85)), blobs, (o, q) => { o.position.set(q.X, 0.046, q.Z); o.scale.setScalar(q.r + 0.12); });
  many(world, disc, lam(C('earth.path')), blobs, (o, q) => { o.position.set(q.X, 0.05, q.Z); o.scale.setScalar(q.r); });
  /* calm, open grass (the owner, 2026-12-26: "The 3d ground looks too messy"): a few low clumps, a few flower beds and a few big bushes, not a carpet of dots */
  const greens = ['meadow.fresh', 'meadow.sunny', 'meadow.lawn'].map(C);
  many(world, new THREE.SphereGeometry(0.16, 10, 6), lam(0xffffff), spots(90, 1.4, 99).map(q => ({ ...q, col: greens[Math.floor(rnd() * 3)].clone().multiplyScalar(0.9 + rnd() * 0.2) })),
    (o, q) => { o.position.set(q.X, 0.04, q.Z); o.scale.set(0.8 + rnd() * 0.6, 0.8 + rnd() * 0.5, 0.8 + rnd() * 0.6); });
  /* flower beds beside the path: a few tight bunches of one colour each */
  const petals = ['touch.bubblegum', 'earth.snow', 'touch.sunflower', 'touch.cherry'].map(C);
  const beds = spots(16, 1.3, 3.2).flatMap(q => { const col = petals[Math.floor(rnd() * 4)]; return Array.from({ length: 7 }, () => ({ X: q.X + (rnd() - 0.5) * 0.7, Z: q.Z + (rnd() - 0.5) * 0.5, col })); });
  many(world, new THREE.SphereGeometry(0.11, 8, 6), lam(0xffffff), beds, (o, q) => { o.position.set(q.X, 0.2, q.Z); o.scale.set(1, 0.6, 1); });
  /* round bushes, a few balls each */
  const bush = []; for (const q of spots(24, 2.2, 99)) for (let k = 0; k < 4; k++) bush.push({ X: q.X + (rnd() - 0.5) * 1.1, Z: q.Z + (rnd() - 0.5) * 0.7, r: 0.6 + rnd() * 0.5, col: C('meadow.fresh').multiplyScalar(0.72 + rnd() * 0.25) });
  many(world, new THREE.SphereGeometry(0.5, 12, 8), lam(0xffffff), bush, (o, q) => { o.position.set(q.X, q.r * 0.55, q.Z); o.scale.setScalar(q.r); }, true);
  for (const [X, Z, turn] of signs){ const s = arrowSign(); s.position.set(X, 0, Z); s.rotation.y = turn; world.add(s); }
}
