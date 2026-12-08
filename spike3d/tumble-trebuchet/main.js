/* Tumble Town spike (throwaway): a candy trebuchet seen from behind, Cubo winding it three ways (crank a winch, run in a hamster wheel, arms up to pull the release),
   a 3-second flight with the camera chasing the jawbreaker, and a crash into a big candy town with real rigid-body physics (cannon-es). Real 3D with the 3D kit (three.js).
   Driven frame by frame: window.tt.step(dt) then window.tt.render(). */
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { LOOK } from '../../app/src/kit3d/look.js';
import { litMaterial, makeRenderer, blobTexture, glassMaterial } from '../../app/src/kit3d/gl.js';
import { col, shapes, Parts, pastel } from '../../app/src/kit3d/geo.js';
import { buildCharacter, poseCharacter, faceTo } from '../../app/src/kit3d/character.js';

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

/* ---------- the candy land ---------- */
/* the ground: a mint meadow, a strawberry road from the trebuchet to the town, the town square in vanilla */
mesh((p) => {
  p.add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), tint('zone.rugTeal', 0.05), {});
  p.add(new THREE.PlaneGeometry(10, 120).rotateX(-Math.PI / 2), tint('zone.bookRose', 0), { y: 0.02, z: 55 });
  p.add(new THREE.PlaneGeometry(110, 90).rotateX(-Math.PI / 2), tint('zone.cream', 0), { y: 0.03, z: 160 });
  for (let z = 2; z < 112; z += 6) p.add(new THREE.PlaneGeometry(1.2, 2.6).rotateX(-Math.PI / 2), tint('earth.snow', 0), { y: 0.04, z });
}, { cast: false });
/* a chocolate river across the land between the trebuchet and the town, with a wafer bridge */
mesh((p) => { p.add(new THREE.PlaneGeometry(900, 12).rotateX(-Math.PI / 2), tint('thing.cocoa', 0.1), { y: 0.05, z: 92 }); R(p, 12, 0.8, 16, 'earth.sand', { y: 0.4, z: 92 }); for (let x = -5; x <= 5; x += 2.5) R(p, 0.5, 2, 0.5, 'thing.scarlet', { x, y: 1.4, z: 85 }), R(p, 0.5, 2, 0.5, 'thing.scarlet', { x, y: 1.4, z: 99 }); }, { cast: false });
const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
/* gumdrop hills, ice-cream mountains, lollipop forest, candy-cane groves, cotton-candy clouds */
mesh((p) => {
  const cols = ['thing.teal', 'thing.orange', 'thing.scarlet', 'ui.gold', 'dusk.rose'];
  for (let k = 0; k < 40; k++){ const x = (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 120), z = -20 + rnd() * 260; if (Math.abs(x) < 70 && z > 110) continue; if (Math.abs(x) < 34 && z < 60) continue; S(p, 3 + rnd() * 6, cols[k % 5], { x, y: 0, z, sy: 0.8 }); }
  for (let k = 0; k < 11; k++){ const x = -300 + k * 60 + rnd() * 20, z = 330 + rnd() * 80, r = 30 + rnd() * 22, c = ['dusk.rose', 'zone.bookSage', 'zone.cream', 'thing.cocoa', 'zone.bookRose'][k % 5];
    S(p, r, c, { x, y: -r * 0.25, z, sy: 0.9 }); for (let j = 0; j < 7; j++){ const a = j / 7 * TAU; S(p, r * 0.22, c, { x: x + Math.cos(a) * r * 0.9, y: r * 0.05, z: z + Math.sin(a) * r * 0.9 - r * 0.2 }); } S(p, r * 0.14, 'thing.scarlet', { x, y: r * 0.72, z }); }
}, { cast: false });
const lolly = (p, x, z, h, c) => { CY(p, 0.18, 0.18, h, 'earth.snow', { x, y: h / 2, z }); CY(p, h * 0.28, h * 0.28, 0.5, c, { x, y: h + h * 0.2, z, rx: Math.PI / 2 }); TO(p, h * 0.17, 0.12, 'earth.snow', { x, y: h + h * 0.2, z: z - 0.27 }); TO(p, h * 0.08, 0.1, 'earth.snow', { x, y: h + h * 0.2, z: z - 0.27 }); };
const cane = (p, x, z, h) => { for (let j = 0; j < 8; j++) CY(p, 0.3, 0.3, h / 8, j % 2 ? 'earth.snow' : 'thing.scarlet', { x, y: h / 16 + j * h / 8, z }, 12); TO(p, 0.9, 0.3, 'thing.scarlet', { x: x + 0.9, y: h, z, }, ); };
mesh((p) => {
  for (let k = 0; k < 46; k++){ const s = rnd() < 0.5 ? -1 : 1, x = s * (16 + rnd() * 40), z = -10 + rnd() * 100; if (k % 3) lolly(p, x, z, 3 + rnd() * 3, ['thing.scarlet', 'thing.teal', 'thing.orange', 'dusk.rose'][k % 4]); else cane(p, x, z, 4 + rnd() * 3); }
});
mesh((p) => { for (let k = 0; k < 14; k++){ const x = -200 + rnd() * 400, y = 50 + rnd() * 40, z = 60 + rnd() * 300; for (let j = 0; j < 5; j++) S(p, 6 + rnd() * 6, j % 2 ? 'dusk.rose' : 'zone.bookRose', { x: x + j * 7 - 14, y: y + rnd() * 4, z: z + rnd() * 5 }); } }, { cast: false, receive: false });
/* gummy bears watching from a safe hill, waving (characters: they only cheer) */
const bears = [];
for (let k = 0; k < 7; k++){
  const c = ['thing.scarlet', 'thing.orange', 'thing.teal', 'ui.gold', 'dusk.rose'][k % 5];
  const m = mesh((p) => { CY(p, 0.75, 0.85, 1.6, c, { y: 1.1 }); S(p, 0.65, c, { y: 2.3 }); S(p, 0.22, c, { x: -0.45, y: 2.85 }); S(p, 0.22, c, { x: 0.45, y: 2.85 }); S(p, 0.12, 'shade.ink', { x: -0.22, y: 2.4, z: -0.55 }); S(p, 0.12, 'shade.ink', { x: 0.22, y: 2.4, z: -0.55 }); S(p, 0.3, c, { x: -0.45, y: 0.3 }); S(p, 0.3, c, { x: 0.45, y: 0.3 }); });
  const armL = mesh((p) => CY(p, 0.18, 0.18, 1.0, c, { y: 0.5 })), armR = mesh((p) => CY(p, 0.18, 0.18, 1.0, c, { y: 0.5 }));
  const x = (k % 2 ? 1 : -1) * (52 + (k >> 1) * 5), z = 135 + (k >> 1) * 10;
  m.position.set(x, 0, z); m.rotation.y = Math.atan2(-x, 150 - z) + Math.PI; armL.position.set(x - 0.8, 1.6, z); armR.position.set(x + 0.8, 1.6, z);
  bears.push({ m, armL, armR, k });
}

/* ---------- the trebuchet (at the origin, throwing toward +z) ---------- */
const TB = new THREE.Group(); scene.add(TB);
const frame = mesh((p) => {
  R(p, 7, 0.8, 9, 'thing.cocoa', { y: 0.6 });                                         /* chocolate-bar base */
  for (let j = -1; j <= 1; j++) R(p, 6.6, 0.15, 0.25, 'thing.cocoa', { y: 1.05, z: j * 2.9 });
  for (const s of [-1, 1]){ R(p, 0.7, 7.5, 0.7, 'earth.snow', { x: s * 2.6, y: 4.3, z: -1.4, rx: 0.2 }); R(p, 0.7, 7.5, 0.7, 'earth.snow', { x: s * 2.6, y: 4.3, z: 1.4, rx: -0.2 }); for (let j = 0; j < 5; j++) R(p, 0.74, 0.5, 0.74, 'thing.scarlet', { x: s * 2.6, y: 1.5 + j * 1.4, z: -1.4 + j * 0.27 }); }
  CY(p, 0.35, 0.35, 6, 'ui.gold', { y: 7.7, rz: Math.PI / 2 });                       /* the axle */
  for (const s of [-1, 1]) for (const z of [-3.6, 3.6]) CY(p, 0.9, 0.9, 0.5, 'thing.orange', { x: s * 3.7, y: 0.9, z, rz: Math.PI / 2 }), S(p, 0.35, 'earth.snow', { x: s * 3.95, y: 0.9, z });
});
TB.add(frame);
/* the throwing arm: a long candy-cane beam pivoting on the axle; the counterweight (a giant cupcake) on the short end; the sling on the long end */
const armPivot = new THREE.Group(); armPivot.position.set(0, 7.7, 0); TB.add(armPivot);
const arm = mesh((p) => {
  for (let j = 0; j < 12; j++) R(p, 0.55, 0.55, 1.0, j % 2 ? 'earth.snow' : 'thing.scarlet', { z: -2.4 + j * 0.95 - 0.5 }, 0.15);
  CY(p, 1.7, 1.3, 1.8, 'zone.bookRose', { y: -1.6, z: -3.2 }); S(p, 1.5, 'zone.cream', { y: -0.5, z: -3.2, sy: 0.7 }); S(p, 0.5, 'thing.scarlet', { y: 0.3, z: -3.2 });   /* cupcake, upside-down hanging below the short end */
}); armPivot.add(arm); arm.position.set(0, 0, 0);
const sling = mesh((p) => { TO(p, 0.9, 0.1, 'thing.cocoa', { rx: Math.PI / 2 }); }); armPivot.add(sling);
/* the winch (stage 1) at the left back, the hamster wheel (stage 2) at the right, the release rope (stage 3) */
const winch = mesh((p) => { CY(p, 0.6, 0.6, 1.4, 'thing.teal', { rz: Math.PI / 2 }); R(p, 0.2, 1.4, 0.2, 'earth.snow', { x: -0.8, y: 0.7 }); S(p, 0.28, 'thing.scarlet', { x: -0.8, y: 1.4 }); }); winch.position.set(-5.2, 2.0, -4.6); winch.scale.setScalar(1.5); TB.add(winch);
const wheel = mesh((p) => { TO(p, 2.2, 0.22, 'ui.gold', { ry: Math.PI / 2 }); TO(p, 2.2, 0.22, 'ui.gold', { ry: Math.PI / 2, x: 1.4 }); for (let j = 0; j < 14; j++){ const a = j / 14 * TAU; CY(p, 0.09, 0.09, 1.4, 'earth.snow', { x: 0.7, y: Math.cos(a) * 2.2, z: Math.sin(a) * 2.2, rz: Math.PI / 2 }); } }); wheel.position.set(5.0, 3.6, -2.5); wheel.scale.setScalar(1.25); TB.add(wheel);
mesh((p) => { CY(p, 0.2, 0.2, 2.2, 'thing.cocoa', { x: 5.0 + 0.9, y: 3.6, z: -2.5, rz: Math.PI / 2 }); R(p, 0.45, 3.6, 0.45, 'earth.snow', { x: 7.4, y: 1.8, z: -2.5 }); }, {});
const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), new THREE.MeshStandardMaterial({ color: col('earth.snow') })); scene.add(rope);
/* the jawbreaker: a big peppermint ball with a friendly face */
function jawbreaker(r){
  const g = new THREE.Group();
  const p = new Parts(); S(p, r, 'earth.snow', {});
  for (let k = 0; k < 8; k += 2) p.add(new THREE.SphereGeometry(r * 1.005, 18, 12, k / 8 * TAU, TAU / 8), tint('thing.scarlet', 0.02), {});
  p.add(new THREE.SphereGeometry(r * 1.01, 18, 12, 0, TAU, Math.PI * 0.62, 0.12), col('fav.sky'), {});   /* the band in the child's colour */
  S(p, r * 0.16, 'shade.ink', { x: -r * 0.3, y: r * 0.2, z: -r * 0.93 }); S(p, r * 0.16, 'shade.ink', { x: r * 0.3, y: r * 0.2, z: -r * 0.93 });
  TO(p, r * 0.3, r * 0.06, 'shade.ink', { y: -r * 0.12, z: -r * 0.96, rz: Math.PI, sy: 0.8 });
  const m = new THREE.Mesh(p.build(), lit); m.castShadow = true; g.add(m); scene.add(g); return g;
}
const BALL_R = 1.3, ball = jawbreaker(BALL_R);

/* ---------- Cubo ---------- */
const cubo = buildCharacter(LOOK, { colour: 'sky', top: 'none', face: 'smile' });
cubo.root.scale.setScalar(3.0); scene.add(cubo.root);

/* ---------- the town and its physics ---------- */
const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -20, 0) });
world.allowSleep = true; world.broadphase = new CANNON.SAPBroadphase(world); world.solver.iterations = 8;
world.defaultContactMaterial.friction = 0.5; world.defaultContactMaterial.restitution = 0.15;
world.addBody(new CANNON.Body({ mass: 0, shape: new CANNON.Plane(), quaternion: new CANNON.Quaternion().setFromEuler(-Math.PI / 2, 0, 0) }));
const bodies = [];
const piece = (geoBuild, shape, mass, x, y, z, ry = 0) => {
  const m = mesh(geoBuild); const b = new CANNON.Body({ mass, shape, position: new CANNON.Vec3(x, y, z) });
  b.quaternion.setFromEuler(0, ry, 0); b.sleepSpeedLimit = 0.4; b.sleepTimeLimit = 0.6; b.allowSleep = true;
  world.addBody(b); b.sleep(); bodies.push({ m, b }); return b;
};
const boxPiece = (w, h, d, c, x, y, z, deco) => piece((p) => { R(p, w, h, d, c, {}, Math.min(0.25, Math.min(w, h, d) * 0.15)); if (deco) deco(p, w, h, d); }, new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)), w * h * d * 0.6, x, y, z);
/* building kinds, each a stack of blocks that come apart */
const icing = (p, w, h, d) => { R(p, w * 1.04, h * 0.12, d * 1.04, 'earth.snow', { y: h * 0.47 }, 0.08); for (let k = 0; k < 4; k++) S(p, Math.min(w, d) * 0.08, 'earth.snow', { x: (k / 3 - 0.5) * w * 0.8, y: h * 0.38, z: -d * 0.52 }); };
const windows = (c) => (p, w, h, d) => { for (const sx of [-0.25, 0.25]) R(p, w * 0.22, h * 0.36, 0.08, c, { x: sx * w, y: 0.02, z: -d / 2 - 0.02 }, 0.05); };
const KINDS = [
  (x, z) => { let y = 0; for (let j = 0; j < 3; j++){ const w = 5 - j * 0.9, h = 2.4; boxPiece(w, h, w, j % 2 ? 'zone.bookRose' : 'zone.cream', x, y + h / 2, z, icing); y += h; } piece((p) => S(p, 0.7, 'thing.scarlet', {}), new CANNON.Sphere(0.7), 2, x, y + 0.7, z); },               /* layer cake */
  (x, z) => { for (let j = 0; j < 4; j++) boxPiece(4.2, 2.6, 4.2, 'earth.clay', x, 1.3 + j * 2.6, z, j === 3 ? icing : windows(j % 2 ? 'thing.teal' : 'thing.scarlet')); },                                  /* gingerbread tower */
  (x, z) => { for (let j = 0; j < 6; j++) boxPiece(1.6, 2.2, 1.6, j % 2 ? 'earth.snow' : 'thing.scarlet', x, 1.1 + j * 2.2, z); },                                                                     /* candy-cane pillar */
  (x, z) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) boxPiece(2.3, 1.6, 4.6, 'thing.cocoa', x + (i - 0.5) * 2.35, 0.8 + j * 1.6, z, (p, w, h, d) => R(p, w * 0.8, h * 0.15, d * 0.85, col('thing.cocoa', 'light'), { y: h * 0.5 }, 0.05)); },      /* chocolate block */
  (x, z) => { for (let j = 0; j < 5; j++) boxPiece(3.4, 1.4, 3.4, ['thing.teal', 'earth.snow'][j % 2], x, 0.7 + j * 1.4, z, j === 4 ? icing : null); },                                                    /* mint tower */
  (x, z) => { for (let j = 0; j < 4; j++) boxPiece(3.6, 1.8, 3.6, 'earth.peach', x, 0.9 + j * 1.8, z, windows('thing.orange')); piece((p) => CO(p, 2.4, 2.4, 'thing.scarlet', {}), new CANNON.Sphere(1.2), 3, x, 7.2 + 1.1, z); }  /* peach shop with a gumdrop roof */
];
/* the town: streets in a grid around the square; the jawbreaker lands at the front; a golden cupcake in the middle */
const town = [];
for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++){
  const x = (c - 4) * 9 + (r % 2) * 1.5, z = 128 + r * 9;
  if (Math.abs(x) < 4 && r === 0) continue;
  KINDS[(r * 7 + c * 3) % KINDS.length](x, z); town.push([x, z]);
}
/* gumball piles and lollipops in the streets */
for (let k = 0; k < 40; k++){ const x = -38 + rnd() * 76, z = 122 + rnd() * 52; const c = ['thing.scarlet', 'thing.teal', 'ui.gold', 'thing.orange'][k % 4]; piece((p) => S(p, 0.8, c, {}), new CANNON.Sphere(0.8), 1.5, x, 0.8, z); }
for (let k = 0; k < 14; k++){ const x = (k % 2 ? -1 : 1) * (4.5 + (k >> 1) * 0.0), z = 124 + (k >> 1) * 7; piece((p) => { CY(p, 0.2, 0.2, 5, 'earth.snow', {}); CY(p, 1.4, 1.4, 0.4, ['dusk.rose', 'thing.teal', 'ui.gold'][k % 3], { y: 2.8, rx: Math.PI / 2 }); }, new CANNON.Box(new CANNON.Vec3(0.3, 3, 0.3)), 1, x, 3, z); }
/* the golden cupcake: when the jawbreaker or anything hits it, it bursts (confetti) and gives everything near a shove */
const gold = piece((p) => { CY(p, 1.8, 1.4, 2.2, 'ui.gold', {}); S(p, 1.8, 'zone.cream', { y: 1.3, sy: 0.7 }); S(p, 0.5, 'thing.scarlet', { y: 2.4 }); }, new CANNON.Box(new CANNON.Vec3(1.8, 1.8, 1.8)), 6, 0, 1.1, 146);
/* the jawbreaker's body (added at the end of the flight) */
const ballBody = new CANNON.Body({ mass: 120, shape: new CANNON.Sphere(BALL_R * 1.4), linearDamping: 0.05, angularDamping: 0.1 });

/* ---------- particles: sugar puffs, sprinkles, confetti ---------- */
const sprinkGeo = new THREE.CapsuleGeometry(0.08, 0.35, 2, 6), sprinkMats = ['thing.scarlet', 'thing.teal', 'ui.gold', 'earth.snow', 'thing.orange', 'dusk.rose'].map(n => new THREE.MeshStandardMaterial({ color: col(n), roughness: 0.6 }));
const parts = [];
const puffMat = new THREE.MeshStandardMaterial({ color: col('earth.snow'), transparent: true, opacity: 0.85, roughness: 1 });
function burst(x, y, z, n, s = 1){ for (let k = 0; k < n; k++){ const m = new THREE.Mesh(sprinkGeo, sprinkMats[k % 6]); m.position.set(x, y, z); scene.add(m); const a = rnd() * TAU, u = rnd(); parts.push({ m, v: new THREE.Vector3(Math.cos(a) * (4 + u * 8) * s, (6 + rnd() * 10) * s, Math.sin(a) * (4 + u * 8) * s), w: rnd() * 10, life: 2.5 + rnd() }); } }
function puff(x, y, z, r){ const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), puffMat.clone()); m.position.set(x, y, z); m.scale.setScalar(r * 0.3); scene.add(m); parts.push({ m, puff: r, life: 1.4, age: 0 }); }

/* ---------- the timeline ---------- */
const T = { crank: [0, 3.2], run: [3.2, 6.6], arms: [6.6, 7.6], fling: [7.6, 8.1], fly: [8.1, 11.1], end: 18 };
const START = new THREE.Vector3(), LAND = new THREE.Vector3(0, BALL_R * 1.4, 125), PEAK = 46;
let t = 0, armA = 0, winchA = 0, wheelA = 0, landed = false, goldGone = false, hits = new Set();
const cam = new THREE.PerspectiveCamera(52, W / H, 0.1, 1200);
const camPos = new THREE.Vector3(-4, 8, -21), camAt = new THREE.Vector3(0, 6, 12);
const smooth = (a, b, k) => a.lerp(b, k);
const ease = (u) => u * u * (3 - 2 * u);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function slingPos(out){ /* the end of the long arm (local z +7.6 from the pivot), hanging */ const v = new THREE.Vector3(0, 0, 7.6).applyAxisAngle(new THREE.Vector3(1, 0, 0), armA); out.copy(v).add(armPivot.position); return out; }

function step(dt){
  t += dt;
  /* the arm: resting down at the back (long end low at the rear, -z) while winding; it swings up and over in the fling */
  const wind = clamp((t - T.crank[0]) / (T.arms[1] - T.crank[0]), 0, 1);
  if (t < T.fling[0]) armA = Math.PI * 0.84 + wind * 0.14;                                /* long end back and down; winding pulls it lower */
  else if (t < T.fling[1]){ const u = (t - T.fling[0]) / (T.fling[1] - T.fling[0]); armA = Math.PI * 0.98 + u * u * Math.PI * 0.67; }
  else armA = Math.PI * 1.65 + Math.PI * 0.08 * (1 - Math.exp(-(t - T.fling[1]) * 4)) + Math.sin((t - T.fling[1]) * 6) * 0.04 * Math.exp(-(t - T.fling[1]));
  armPivot.rotation.x = armA;
  if (t >= T.crank[0] && t < T.crank[1]) winchA += dt * 9;
  if (t >= T.run[0] && t < T.run[1]) wheelA += dt * 7;
  winch.rotation.x = winchA; wheel.rotation.x = -wheelA;
  /* Cubo: at the winch, then in the wheel, then pulling the rope with both arms up; then cheering */
  let pose = 'stand', pos = [-6.6, 0, -5.6], turn = 0;
  if (t < T.crank[1]){ pose = 'stand'; pos = [-7.4, 0, -4.6]; turn = Math.PI / 2; }
  else if (t < T.run[1]){ pose = 'stomp'; pos = [5.9, 3.6 - 2.75 + 0.15, -2.5]; turn = Math.PI; }
  else { pose = 'cheer'; pos = [-3.4, 0, -5.4]; turn = Math.PI; }
  poseCharacter(cubo, LOOK, { X: pos[0], Z: -pos[2], air: pos[1], t: t * (pose === 'stomp' ? 1.4 : 1), pose, turn, scale: 3.0 }, dt);
  cubo.m.armL.rotation.x = 0; cubo.m.armR.rotation.x = 0;
  if (t < T.crank[1]){ const a = winchA; cubo.m.armL.rotation.set(-1.4 + Math.sin(a) * 0.5, 0, Math.cos(a) * 0.3); cubo.m.armR.rotation.set(-1.4 - Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.3); }
  if (pose === 'cheer' && t < T.fling[1] && t >= T.arms[0]){ const u = clamp((t - T.arms[0]) / 0.5, 0, 1); cubo.m.armL.rotation.z = -2.45 * u; cubo.m.armR.rotation.z = 2.45 * u; cubo.m.armL.scale.y = cubo.m.armR.scale.y = 1 + 0.5 * u; }
  /* the rope from Cubo's raised hands up to the trigger on the arm */
  { const a = new THREE.Vector3(-3.4, 2.7, -5.4), b = new THREE.Vector3(-1.2, 2.4, -3.4); if (t < T.arms[0]) a.set(-3.0, 1.4, -5.2); const mid = a.clone().add(b).multiplyScalar(0.5); rope.position.copy(mid); rope.scale.y = a.distanceTo(b); rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); rope.visible = t < T.fling[0] + 0.1; }
  /* the jawbreaker: in the sling until the fling ends, then a 3-second arc, then physics */
  const sp = slingPos(new THREE.Vector3());
  sling.position.set(0, 0, 7.6); sling.rotation.x = -armA;
  if (t < T.fling[1]){ ball.position.copy(sp).add(new THREE.Vector3(0, -1.1, 0)); START.copy(ball.position); ball.rotation.x = 0; }
  else if (t < T.fly[1]){
    const u = (t - T.fly[0]) / (T.fly[1] - T.fly[0]), uu = clamp(u, 0, 1);
    ball.position.set(START.x + (LAND.x - START.x) * uu, START.y + (LAND.y - START.y) * uu + 4 * PEAK * uu * (1 - uu), START.z + (LAND.z - START.z) * uu);
    ball.rotation.x += dt * 6;
  } else {
    if (!landed){
      landed = true;
      const vz = (LAND.z - START.z) / (T.fly[1] - T.fly[0]), vy = -(4 * PEAK) / (T.fly[1] - T.fly[0]) + (LAND.y - START.y) / (T.fly[1] - T.fly[0]);
      ballBody.position.set(LAND.x, LAND.y, LAND.z); ballBody.velocity.set(0, vy * 0.55, vz * 0.75); ballBody.angularVelocity.set(8, 0, 0); world.addBody(ballBody);
      for (const { b } of bodies) b.wakeUp();
      burst(LAND.x, 1, LAND.z, 60, 1); puff(LAND.x, 1.5, LAND.z, 7);
    }
    ball.position.copy(ballBody.position); ball.quaternion.copy(ballBody.quaternion);
  }
  /* physics */
  if (landed){
    world.step(1 / 120, dt, 4);
    for (const o of bodies){
      o.m.position.copy(o.b.position); o.m.quaternion.copy(o.b.quaternion);
      const v = o.b.velocity.length();
      if (v > 6 && !hits.has(o) && hits.size < 160){ hits.add(o); if (hits.size % 3 === 0){ burst(o.b.position.x, o.b.position.y, o.b.position.z, 6, 0.6); puff(o.b.position.x, 1, o.b.position.z, 3); } }
    }
    if (!goldGone && gold.velocity.length() > 2.5){
      goldGone = true; const g = gold.position;
      burst(g.x, g.y + 2, g.z, 120, 1.6); puff(g.x, 2, g.z, 9);
      for (const { b } of bodies){ const d = b.position.vsub(g), r = d.length(); if (r < 18 && r > 0.1 && b !== gold){ d.normalize(); b.wakeUp(); b.applyImpulse(new CANNON.Vec3(d.x * 30 * b.mass / Math.max(1, r * 0.3), 20 * b.mass / Math.max(1, r * 0.4), d.z * 30 * b.mass / Math.max(1, r * 0.3))); } }
      bodies.find(o => o.b === gold).m.visible = false;
    }
  } else for (const o of bodies){ o.m.position.copy(o.b.position); o.m.quaternion.copy(o.b.quaternion); }
  /* particles */
  for (const q of parts){ q.life -= dt; if (q.puff){ q.age += dt; const u = q.age / 1.4; q.m.scale.setScalar(q.puff * (0.3 + u * 0.9)); q.m.material.opacity = 0.85 * (1 - u); q.m.position.y += dt * 1.5; } else { q.v.y -= 20 * dt; q.m.position.addScaledVector(q.v, dt); if (q.m.position.y < 0.1){ q.m.position.y = 0.1; q.v.multiplyScalar(0.3); q.v.y = Math.abs(q.v.y); } q.m.rotation.x += q.w * dt; q.m.rotation.z += q.w * 0.7 * dt; } if (q.life <= 0){ scene.remove(q.m); } }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
  /* bears wave, then cheer harder after the crash */
  for (const B of bears){ const s = landed ? 9 : 4, a = 0.6 + Math.sin(t * s + B.k) * 0.5; B.armL.rotation.z = a + 0.6; B.armR.rotation.z = -a - 0.6; if (landed) B.m.position.y = Math.abs(Math.sin(t * 8 + B.k)) * 0.6; }
  /* the camera: behind the trebuchet while winding (a little toward whoever Cubo is), up with the ball in flight, then over the crash */
  let wantPos, wantAt, k = 1 - Math.pow(0.02, dt);
  if (t < T.crank[1]){ wantPos = new THREE.Vector3(-4, 8, -21); wantAt = new THREE.Vector3(-2, 4.2, 4); }
  else if (t < T.run[1]){ wantPos = new THREE.Vector3(4, 8, -21); wantAt = new THREE.Vector3(2, 4.2, 4); }
  else if (t < T.fling[1]){ wantPos = new THREE.Vector3(0, 9, -23); wantAt = new THREE.Vector3(0, 7, 8); }
  else if (t < T.fly[1]){ const b = ball.position; wantPos = new THREE.Vector3(b.x + 2, b.y + 5, b.z - 16); wantAt = new THREE.Vector3(b.x, b.y - 1, b.z + 14); k = 1 - Math.pow(0.0005, dt); }
  else { const u = clamp((t - T.fly[1]) / 6, 0, 1), a = -0.15 + u * 0.55; wantPos = new THREE.Vector3(Math.sin(a) * 52, 30 - u * 4, 146 - Math.cos(a) * 52); wantAt = new THREE.Vector3(0, 3, 148); k = 1 - Math.pow(0.08, dt); }
  smooth(camPos, wantPos, k); smooth(camAt, wantAt, k);
  if (landed && t - T.fly[1] < 0.5){ const s = (0.5 - (t - T.fly[1])) * 1.2; camPos.x += (rnd() - 0.5) * s; camPos.y += (rnd() - 0.5) * s; }
  cam.position.copy(camPos); cam.lookAt(camAt);
  sun.position.set(camAt.x - 40, 80, camAt.z - 30); sun.target.position.copy(camAt);
}
function render(){ renderer.render(scene, cam); }
window.tt = { cubo, dbg: () => [cubo.m.armL.rotation.z, cubo.m.armR.rotation.z, cubo.root.position.toArray(), cubo.root.scale.x], step, render, get t(){ return t; }, T, bodies: () => bodies.length };
step(0); render();
