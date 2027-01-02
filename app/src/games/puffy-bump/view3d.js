/* Puffy Bump seen from above (the owner, 2027-01-02: like a tower defense game, with open water on both sides): the slab of ice, the floes and the penguins are made here from the 3D kit's shapes, the penguins after the painted one (kit2d/penguin.js);
   the Cubos are the kit's own. Lengths in screen heights, as in bump.js: x across, y up from the ice, z towards us. Everything happens on the line z = 0.
   picture(c, W, H, shown) draws what the game hands it and says whether it could; without WebGL the game draws the side view (cover.js). */
import * as THREE from 'three';
import { alpha, clamp, color, crew, genericLook, lerp, newCanvas, PLAYER_COLORS } from '../../../kit/index.js';
import { blobTexture, buildCharacter, disposeCharacter, dprOf, Governor, litMaterial, LOOK, lookKey, makeCanvas, makeRenderer, Parts, poseCharacter, shapes, show3D, webglAvailable } from '../../../kit/3d.js';
import { HALF, PLAY, SEA, TOP } from './bump.js';
import { ballPic, flatCover } from './cover.js';

export const LOW = TOP - SEA, FRONT = 0.52;      /* how far down the sea is; how far in front of the ice the children's floes float */
const DEEP = 0.27, MOST = 16, SPOTS = 32, FLIP = new THREE.Vector3(0.22, 0.14, 0.02);      /* DEEP: from the middle of the ice to its front; the most penguins and dark spots at once; where a flipper grows */
let art = null;

export function picture(c, W, H, shown){
  if (art === false || typeof document === 'undefined') return false;
  if (!art){ art = webglAvailable() && new Sea(); if (!art || !art.renderer) return art = false; }
  art.draw(W, H, dprOf(c), shown); show3D(c, art.canvas, W, H); return true;
}
/* where a place is on the screen and how long 1 is there ([x, y, k] in pixels); null: no 3D picture yet */
export function spotOf(W, H, x, y, z = 0){
  if (!art) return null; const v = art.v.set(x, y, z), k = H / 2 / Math.tan(art.camera.fov * Math.PI / 360) / v.distanceTo(art.camera.position); v.project(art.camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, k];
}

/* the picture on Home: node tools/cover-pictures.mjs puffy-bump */
export function cover(c, W, H){
  const tip = 0.2, at = (s, h) => ({ x: Math.cos(tip) * s + Math.sin(tip) * h, y: Math.cos(tip) * h - Math.sin(tip) * s }), bird = (s, h, tall, rot, yaw, flap) => ({ ...at(s, h), tall, rot: tip + rot, yaw, lie: 0, flap, sq: 0 });
  if (!picture(c, W, H, { t: 1, dt: 0, half: HALF, tip, floes: [], spots: [[0.02, 0.15], [-0.3, 0.07], [-0.47, 0.07]], cam: { x: 0.12, y: -0.02, z: 0, far: 1.6, down: 0.7 },
    birds: [bird(-0.3, 0.085, 0.17, 0.1, 0.5), bird(-0.47, 0.085, 0.17, -0.2, 0.6, true), bird(0.36, 0.14, 0.18, 0.5, -0.4, true), bird(0.57, 0.27, 0.18, 1.2, -0.2, true)],
    kids: [{ i: 0, look: genericLook(0), ...at(0.03, 0.17), tall: 0.26, r: 0.17, rot: tip + 0.1, arms: [1, 0.7], wow: true }] })) flatCover(c, W, H);
}

const tone = (name) => new THREE.Color(name[0] === '#' ? name : color(name)), plain = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o }), glass = (o) => plain({ transparent: true, depthWrite: false, ...o });
const parts = (fill) => { const p = new Parts(); fill(p); return p.build(); };
/* a block of ice, 1 from its middle to each side: rings of an uneven outline from the snow on top down into the water, each [how wide, how high, colour] */
function block(seed, deep, rings){
  const N = 22, at = [], col = [], edge = Array.from({ length: N }, (_, k) => { const a = k / N * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), r = 1 - 0.07 * Math.abs(Math.sin(k * 2.4 + seed)) * Math.abs(s); return [Math.sign(c) * Math.abs(c) ** 0.55 * r, Math.sign(s) * Math.abs(s) ** 0.6 * r * deep]; });
  const put = (k, [w, y, tint]) => { const [x, z] = edge[k % N]; at.push(x * w, y, z * w); tone(tint).toArray(col, col.length); };
  for (let q = 1; q < rings.length; q++) for (let k = 0; k < N; k++) for (const [n, r] of [[k, q - 1], [k + 1, q - 1], [k, q], [k + 1, q - 1], [k + 1, q], [k, q]]) put(n, rings[r]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); g.computeVertexNormals(); return g;
}
const ICE = (h) => [[0, 0, 'earth.snow'], [0.8, 0, 'earth.snow'], [0.95, -0.02 * h, 'beach.skyLow'], [1, -0.1 * h, 'sky.bright'], [1.01, -h * 0.5, 'sea.sunlit'], [0.97, -h, 'sky.clear'], [0.8, -h * 1.5, 'sea.far']];
/* the penguin, 1 tall, its middle at 0, facing us */
const penguin = () => parts(p => {
  const ball = shapes.sphere(1, 20, 14), put = (tint, x, y, z, sx, sy, sz, o) => p.add(ball, tint, { x, y, z, sx, sy, sz, ...o });
  put('fur.charcoal', 0, 0, 0, 0.25, 0.5, 0.23); put('shade.card', 0, -0.09, 0.055, 0.185, 0.37, 0.2);
  for (const d of [-1, 1]){ put('thing.orange', d * 0.11, -0.47, 0.09, 0.1, 0.04, 0.15); put('ui.gold', d * 0.14, 0.275, 0.135, 0.05, 0.065, 0.04); put('earth.snow', d * 0.075, 0.345, 0.15, 0.05, 0.055, 0.03); put('shade.ink', d * 0.07, 0.345, 0.168, 0.03, 0.036, 0.022); }
  p.add(shapes.cone(0.05, 0.15, 12), 'thing.orange', { y: 0.245, z: 0.24, rx: Math.PI / 2 });
});
/* the sea: one blue with pale curls, over and over */
function waves(){
  const cv = newCanvas(512, 512), g = cv.getContext('2d'); g.fillStyle = color('shade.ink'); g.fillRect(0, 0, 512, 512); g.fillStyle = color('earth.snow'); g.globalAlpha = 0.93; g.fillRect(0, 0, 512, 512); g.globalAlpha = 1; g.lineCap = 'round';
  for (let k = 0; k < 15; k++){ const x = 512 * (k * 0.618 % 1), y = 40 + 430 * (k * 0.377 % 1), l = 44 + 22 * (k % 3); g.strokeStyle = alpha('earth.snow', k % 3 ? 0.5 : 1); g.lineWidth = 7; for (const d of [0, -512]){ g.beginPath(); g.moveTo(x + d, y); g.quadraticCurveTo(x + d + l / 2, y - 18, x + d + l, y); g.stroke(); } }
  return Object.assign(new THREE.CanvasTexture(cv), { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
}
/* what floats about far from the ice: [x, z, how wide, how high] */
const DRIFT = [[-0.98, 0.25, 0.06, 0.05], [1.0, 0.3, 0.07, 0.05], [0.78, -0.72, 0.05, 0.05], [-0.6, -0.68, 0.05, 0.05]];

/* the water at sunset: blue and violet where play is, rose and then gold far off, brightest under the sun */
const SUN = 0.55, GLOW = [[0.5, 'sea.far'], [-0.1, 'dusk.high'], [-0.55, 'dusk.rose'], [-0.95, 'earth.peach'], [-1.3, 'sky.sunGlow']];
function dusk(g){
  const at = g.attributes.position, col = [], v = new THREE.Color(), gold = tone('sky.sunGlow');
  for (let i = 0; i < at.count; i++){
    const x = at.getX(i), z = at.getZ(i) - 0.22 * Math.max(0, 1 - Math.abs(x - SUN) / 0.8), k = GLOW.findIndex(([q]) => z >= q), a = GLOW[Math.max(0, (k < 0 ? GLOW.length : k) - 1)], b = GLOW[k < 0 ? GLOW.length - 1 : k], u = a === b ? 0 : (a[0] - z) / (a[0] - b[0]);
    v.copy(tone(a[1])).lerp(tone(b[1]), u); if (z < -0.5) v.lerp(gold, 0.45 * Math.max(0, 1 - Math.abs(x - SUN) / 0.45)); v.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); return g;
}
/* snowy islands round the edges, each with a few pines: [x, z, how wide], then its pines [x, z, tall] from its middle */
const ISLES = [[-1.12, -0.42, 0.25, [-0.1, -0.03, 0.22], [0.02, -0.07, 0.28], [0.12, 0.02, 0.19], [-0.03, 0.07, 0.14]], [1.1, -0.44, 0.24, [-0.1, -0.02, 0.21], [0.0, -0.07, 0.29], [0.1, 0.01, 0.23]], [-0.28, -0.8, 0.13, [0.01, 0.01, 0.19]], [0.45, -0.82, 0.16, [-0.04, 0.02, 0.21], [0.06, 0.03, 0.15]]];
const isles = () => parts(p => {
  const ball = shapes.sphere(1, 16, 7), cone = shapes.cone(1, 1, 11);
  for (const [x, z, w, ...pines] of ISLES){
    p.add(ball, 'dusk.high', { x, y: LOW, z, sx: w * 1.02, sy: 0.05, sz: w * 0.72 }); p.add(ball, 'earth.snow', { x, y: LOW + 0.02, z, sx: w * 0.95, sy: 0.085, sz: w * 0.66 });
    for (const [dx, dz, t] of pines) for (const [y, r, h] of [[0.3, 0.26, 0.42], [0.55, 0.2, 0.36], [0.78, 0.14, 0.32]]){
      const o = { x: x + dx, z: z + dz }, base = LOW + 0.07; p.add(cone, 'meadow.deep', { ...o, y: base + y * t, sx: r * t, sy: h * t, sz: r * t }); p.add(cone, 'earth.snow', { ...o, y: base + (y + h * 0.13) * t, sx: r * t * 0.84, sy: h * t * 0.8, sz: r * t * 0.84 }); }
  }
});

class Sea {
  constructor(){
    this.canvas = makeCanvas(2, 2); this.renderer = makeRenderer(this.canvas, LOOK); if (!this.renderer) return;
    this.renderer.shadowMap.enabled = false; this.renderer.setClearColor(color('sea.far'), 1); this.gov = new Governor({ tiers: [{ pr: 1 }, { pr: 0.75 }, { pr: 0.5 }] }); this.last = 0; this.key = '';
    this.v = new THREE.Vector3(); this.o = new THREE.Object3D(); this.o.rotation.order = 'ZYX'; this.m = new THREE.Matrix4(); this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    const S = this.scene = new THREE.Scene(), sun = new THREE.DirectionalLight(tone('earth.snow').lerp(tone('earth.peach'), 0.45), 1.9); sun.position.set(-4, 9, 5); S.add(sun, new THREE.HemisphereLight(color('earth.snow'), color('dusk.high'), 2.1));
    const mesh = (g, m, o) => { const k = Object.assign(new THREE.Mesh(g, m), { frustumCulled: false }, o); S.add(k); return k; }, many = (g, m, n, o) => { const k = Object.assign(new THREE.InstancedMesh(g, m, n), { frustumCulled: false, count: 0 }, o); S.add(k); return k; };
    const lit = litMaterial(LOOK), flat = (g) => g.rotateX(-Math.PI / 2); mesh(isles(), lit);
    this.sea = mesh(dusk(flat(new THREE.PlaneGeometry(9, 9, 36, 36))), plain({ map: waves(), vertexColors: true }), { renderOrder: -9 }); this.sea.position.y = LOW; this.sea.material.map.repeat.set(12, 12);
    /* paler water close round every piece of ice, then a white edge */
    const ring = (w, tint, a) => many(block(1, 0.72, [[0, 0, tint], [w, 0, tint]]), glass({ vertexColors: true, opacity: a }), MOST + DRIFT.length, { renderOrder: -8 }); this.foam = [ring(1.14, 'sea.sunlit', 0.55), ring(1.05, 'earth.snow', 0.85)];
    this.ice = mesh(block(0, DEEP, ICE(-LOW)), lit); this.floes = many(block(2, 0.72, ICE(0.3)), lit, MOST + DRIFT.length);
    /* scratches on the snow, and the dark spots under everybody */
    this.marks = mesh(parts(p => { for (const [x, z, l, r] of [[-0.52, 0.06, 0.16, 0.3], [-0.45, 0.1, 0.07, 0.3], [0.25, -0.15, 0.2, -0.25], [0.54, 0.05, 0.12, 0.4], [-0.15, 0.17, 0.1, -0.2], [-0.3, -0.17, 0.09, 0.2]]) p.add(shapes.capsule(0.008, l, 3, 8), 'sky.bright', { x, z, y: -0.003, rz: Math.PI / 2, ry: r, sz: 1 }); }), lit);
    this.spots = many(flat(new THREE.PlaneGeometry(1, 1)), glass({ map: blobTexture(true), color: tone('shade.shadow'), opacity: 0.4 }), SPOTS, { renderOrder: 1 });
    this.birds = many(penguin(), lit, MOST); this.flips = many(parts(p => p.add(shapes.sphere(1, 12, 8), 'fur.charcoal', { y: -0.17, sx: 0.06, sy: 0.2, sz: 0.1 })), lit, MOST * 2);
    this.pane = new THREE.PlaneGeometry(2.2, 2.2); this.torus = new THREE.TorusGeometry(0.42, 0.13, 10, 28).rotateX(Math.PI / 2); this.red = new THREE.MeshStandardMaterial({ color: tone('thing.scarlet'), roughness: 0.5 }); this.kids = PLAYER_COLORS.map(() => null);
  }
  set(m, n, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0){ const o = this.o; o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.updateMatrix(); m.setMatrixAt(n, o.matrix); return o.matrix; }

  /* half, tip: the ice; floes [{ x, z, r, y, rot }]; birds [{ x, y, tall, yaw, lie, rot, flap, sq, z }]; kids [{ i, x, y, tall, r (its bubble; 0: none), ... }]; spots [[x along the ice, r]]; cam: a little of PLAY changed */
  draw(W, H, dpr, { t, dt, half, tip, floes, birds, kids, spots, cam: look }){
    const now = performance.now(), R = this.renderer, cam = this.camera, at = { ...PLAY, ...look }; this.gov.frame(now - this.last); this.last = now;
    const s = Math.min(dpr, 1920 / W) * this.gov.cfg.pr, w = Math.round(W * s), h = Math.round(H * s), key = w + '|' + h; if (key !== this.key){ this.key = key; R.setSize(w, h, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
    cam.position.set(at.x, at.y + Math.sin(at.down) * at.far, at.z + Math.cos(at.down) * at.far); cam.lookAt(at.x, at.y, at.z); cam.updateMatrixWorld();
    this.sea.material.map.offset.set(Math.sin(t * 0.25) * 0.12, t * 0.02);
    for (const m of [this.ice, this.marks]){ m.scale.x = m === this.ice ? half : half / HALF; m.rotation.z = -tip; }
    let n = 0; const float = (x, z, wide, high, y = 0, rot = 0) => { const bob = Math.sin(t * 1.7 + x * 9) * 0.004; this.set(this.floes, n, x, LOW + high + bob + y, z, wide, high / 0.3 + 0.1, wide, 0, Math.sin(x * 5) * 0.3, rot); this.foam.forEach((m, k) => this.set(m, n, x, LOW + 0.002 + k * 0.001, z, wide * (1 + 0.04 * Math.sin(t * 1.3 + x * 7 + k)) * (y < -0.02 ? 0 : 1), 1, wide, 0, Math.sin(x * 5) * 0.3)); n++; };
    for (const d of DRIFT) float(...d); for (const f of floes) float(f.x, f.z, f.r, 0.045, f.y, f.rot);
    this.foam.forEach((m, k) => { this.set(m, n, 0, LOW + 0.002 + k * 0.001, 0, half * (1.03 + 0.012 * Math.sin(t * 1.3 + k)), 1, DEEP * 1.5); m.count = n + 1; m.instanceMatrix.needsUpdate = true; }); this.floes.count = n; this.floes.instanceMatrix.needsUpdate = true;
    /* the dark spots lie on the ice and tip with it */
    n = 0; for (const [x, r, z = 0] of spots) if (n < SPOTS) this.set(this.spots, n++, Math.cos(tip) * x, -Math.sin(tip) * x + 0.004, z, r * 2.6, 1, r * 1.9, 0, 0, -tip); this.spots.count = n; this.spots.instanceMatrix.needsUpdate = true;
    n = 0; for (const b of birds.slice(0, MOST)){
      const body = this.set(this.birds, n, b.x, b.y, b.z || 0, b.tall * (1 + b.sq), b.tall * (1 - b.sq), b.tall * (1 + b.sq), b.lie * Math.PI / 2, b.yaw, -b.rot).clone();
      for (const d of [-1, 1]){ const o = this.o; o.position.copy(FLIP); o.position.x *= d; o.scale.setScalar(1); o.rotation.set(0, 0, d * (b.flap ? 2 + 0.5 * Math.sin(t * 22 + n) : 0.35)); o.updateMatrix(); this.flips.setMatrixAt(n * 2 + (d > 0), this.m.multiplyMatrices(body, o.matrix)); } n++;
    }
    this.birds.count = n; this.flips.count = n * 2; this.birds.instanceMatrix.needsUpdate = this.flips.instanceMatrix.needsUpdate = true;
    this.kids.forEach((k, i) => { const on = kids.find(q => q.i === i); if (k) k.root.visible = k.ball.visible = k.ring.visible = !!on; if (on) this.kid(i, on, t, dt); });
    R.render(this.scene, cam);
  }
  /* child i's Cubo, its middle at (x, y, z): rot (radians), arms how high the left and the right one are held, wow its face, r its bubble, sq squashed, swims in its ring */
  kid(i, { x, y, z = 0, tall, rot = 0, lean = 0, arms, wow, r = 0, sq = 0, swims, look = crew.lookOf(i) }, t, dt){
    const key = lookKey(look); let k = this.kids[i];
    if (!k || k.key !== key){
      if (k){ this.scene.remove(k.root, k.ball, k.ring); disposeCharacter(k); k.ball.material.map.dispose(); k.ball.material.dispose(); }
      k = this.kids[i] = buildCharacter(LOOK, look); k.ball = new THREE.Mesh(this.pane, glass({ map: Object.assign(new THREE.CanvasTexture(ballPic(PLAYER_COLORS[i], 'all')), { colorSpace: THREE.SRGBColorSpace }) })); k.ball.renderOrder = 5; k.ring = new THREE.Mesh(this.torus, this.red); this.scene.add(k.root, k.ball, k.ring);
    }
    const low = tall * 0.5; poseCharacter(k, LOOK, { X: x, Z: -z, t: t + i, pose: 'stand', scale: tall, turn: Math.PI + lean * 0.5 }, dt); k.root.position.set(x - Math.sin(rot) * low, y - Math.cos(rot) * low, z); k.root.rotation.z = -rot;
    const { m } = k; [m.armR, m.armL].forEach((a, n) => { a.rotation.z = (n ? -1 : 1) * lerp(0.1, 2.7, arms[n]); }); m.head.rotation.x = 0.3; m.faceWow.visible = !!wow; m.face.visible = !wow;      /* (he looks up at us a little; he faces us, so his right arm is the one on the left) */
    k.ball.visible = r > 0; k.ring.visible = !!swims; sq = clamp(sq, -0.3, 0.25);
    if (r){ k.ball.position.copy(this.v.copy(this.camera.position).sub(k.ball.position.set(x, y, z)).normalize()).multiplyScalar(r * 0.95).add(this.v.set(x, y, z)); k.ball.quaternion.copy(this.camera.quaternion); k.ball.rotateZ(-rot); k.ball.scale.set(r * (1 + sq), r * (1 - sq), 1); }
    if (swims){ k.ring.position.set(x, y, z); k.ring.scale.setScalar(tall); k.ring.rotation.set(0.1 * Math.sin(t * 2), 0, 0.1 * Math.cos(t * 2.3)); }
  }
}
