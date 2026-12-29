/* Turbo Cubo's picture: one 3D race seen by a camera behind each child's kart, all drawn in one go (an ArrayCamera), so four views share one trip through the polish. With three children the
   fourth part of the screen follows the race from above. What stands still is one mesh for each stretch of the lap, and a view draws only the stretches it can see (its layer).
   Models and palette colours that already exist; only the road, the arrows, the ramps and the start gate are simple shapes made here. */
import * as THREE from 'three';
import { blobTexture, Board3D, col, crystalCube3D, glassMaterial, litMaterial, LOOK, model, modelsOn, Parts, shapes, strong } from '../../../kit/3d.js';
import { alpha, clamp, color, crew, lerp, PLAYER_COLORS } from '../../../kit/index.js';
import { racer } from './kart.js';
import { ahead, EDGE, HALF, LAP, nearest, placeAt, CUBES, RAMPS } from './track.js';

/* mushroom land (the owner, 2026-12-28, over a meadow and a beach): colours by palette name; far: the big things that stand off the road, near: the small ones beside it, few: here and there, [model, size] each */
const PLACE = { sky: ['touch.skyBlue', 'autumn.straw'], ground: ['outer.mint', 'outer.stalk', 'outer.teal'], hills: ['outer.coral', 'outer.coralRim', 'outer.rust'], road: 'dusk.deep', line: 'ui.gold', kerbs: ['toy.yellow', 'toy.purple'],
  far: [['pterry-mushroom-coral', 0.9], ['pterry-mushroom-teal', 0.95], ['pterry-mushroom-coral', 0.55]], near: [['pterry-mushroom-teal', 0.22], ['pterry-mushroom-coral', 0.2], ['pterry-bush', 0.6], ['summer-rock', 1.8]], few: [['pterry-mushroom-coral', 1.7]] };
const KID = 1.55, BEAR = 1.6, STRETCHES = 24, SEE = [120, 80];          /* sizes; the lap in so many pieces; how far a view looks for them (one or two views, more) */
const BEAR_KARTS = ['toy.orange', 'toy.purple', 'toy.cream'];
const THINGS = { ball: 'base-ball', cone: 'base-cone' };
export const HOVER = 1.8;                                                        /* how long a cube hovers over a driver's head before it bursts (s) */
export const RAINBOW = ['touch.cherry', 'touch.tangerine', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'touch.grape'];
const SIZE = { rocket: 1.5, ball: 2.6, cone: 1.8, cube: 2.7 };

/* each child's part of the screen: all of it, two halves, or quarters (the fourth is the race from above when three play) */
export function panesFor(n, W, H){
  const cols = n > 1 ? 2 : 1, rows = n > 2 ? 2 : 1;
  return Array.from({ length: cols * rows }, (_, i) => ({ x: i % cols * W / cols, y: Math.floor(i / cols) * H / rows, w: W / cols, h: H / rows }));
}

const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/* flat pieces lying on the road, from d0 to d1 along and x0 to x1 across, one mesh */
class Paint {
  constructor(){ this.at = []; this.cols = []; }
  add(d0, d1, x0, x1, c, lift){
    const [a, b, e, f] = [[d0, x0], [d0, x1], [d1, x1], [d1, x0]].map(([d, x]) => { const p = placeAt(d, x); return [p.X, p.Y + lift, p.Z]; });
    this.at.push(...a, ...b, ...e, ...a, ...e, ...f); for (let k = 0; k < 6; k++) this.cols.push(c.r, c.g, c.b);
  }
  mesh(mat){
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.cols, 3)); g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
}

/* the kit's rainbow cube as one mesh, so all of them on the road are one draw */
function cubeMesh(){
  const parts = new Parts(), at = new THREE.Matrix4(), cube = crystalCube3D(); cube.updateMatrixWorld(true);
  cube.traverse(o => { for (let n = 0; o.isMesh && n < (o.isInstancedMesh ? o.count : 1); n++){
    at.identity(); if (o.isInstancedMesh) o.getMatrixAt(n, at);
    const g = o.geometry.clone().applyMatrix4(at.premultiply(o.matrixWorld)); g.deleteAttribute('uv'); if (g.attributes.color) parts.append(g); else parts.add(g, 'earth.snow');
  } });
  return parts.build();
}

/* a rocket, nose up the road and a little raised */
function rocketMesh(){
  const parts = new Parts(), red = strong('touch.cherry'), lie = { rx: -Math.PI / 2 };
  parts.add(shapes.cyl(0.26, 0.26, 0.8, 14), col('earth.snow'), lie).add(shapes.cone(0.26, 0.46, 14), red, { ...lie, z: -0.63 }).add(shapes.cyl(0.27, 0.27, 0.12, 14), strong('touch.lagoon'), { ...lie, z: -0.12 })
    .add(shapes.cyl(0.16, 0.24, 0.18, 12), strong('toy.yellow'), { ...lie, z: 0.48 });
  for (let k = 0; k < 3; k++){ const a = k * Math.PI * 2 / 3 + Math.PI / 2; parts.add(shapes.box(0.32, 0.08, 0.34), red, { x: Math.cos(a) * 0.36, y: Math.sin(a) * 0.36, z: 0.3, rz: a }); }
  return parts.build().rotateX(0.2);
}

class RaceView extends Board3D {
  constructor(){
    super('spring');
    this.views = [0, 1, 2, 3].map(i => { const v = new THREE.PerspectiveCamera(60, 1, 0.3, 700); v.viewport = new THREE.Vector4(); v.layers.enable(i + 1); return v; });
    this.camera = new THREE.ArrayCamera([]); this.camera.layers.enableAll();
  }
  /* (round soft shadows only: a sun's shadow map would have to cover the whole track) */
  _tier(){ super._tier(); this.A.sun.castShadow = false; }

  /* ---------- the land, made once ---------- */
  land(world){
    const { scene } = this.A, P = PLACE, [top, horizon] = P.sky.map(n => col(n)), rand = rng(5);
    scene.background = horizon.clone(); scene.fog = new THREE.Fog(horizon.clone(), 50, 300);
    this.flat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.lit = litMaterial(LOOK);
    const paint = (g, f) => { const at = g.attributes.position, c = new THREE.Color(), a = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++){ f(at, i, c); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const dome = paint(new THREE.SphereGeometry(600, 24, 16), (at, i, c) => c.copy(horizon).lerp(top, clamp(at.getY(i) / 600 * 2.6, 0, 1)));
    world.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }))).children.at(-1).renderOrder = -9;
    /* the ground: as high as the road beside it, rolling further off (in squares small enough never to come up through the road), in wide soft swells of light and shade */
    const [mid, light, deep] = P.ground.map(n => col(n));
    const ground = paint(new THREE.PlaneGeometry(440, 440, 88, 88).rotateX(-Math.PI / 2), (at, i, c) => {
      const x = at.getX(i), z = at.getZ(i), { far, Y } = nearest(x, z), off = clamp((far - EDGE - 3) / 25, 0, 1), swell = Math.sin(x / 21) * Math.cos(z / 17), f = Math.sin(z / 13 + 1.4 * Math.sin(x / 19)) * 0.6 + Math.sin(x / 16 - z / 23) * 0.4;
      at.setY(i, lerp(Y - 0.35, Math.max(0, swell * 3 + 1), off)); c.copy(mid).lerp(f > 0 ? light : deep, Math.abs(f) * 0.45);
    });
    ground.computeVertexNormals(); world.add(new THREE.Mesh(ground, this.flat));
    const hills = new Parts();
    for (let k = 0; k < 30; k++){ const a = k / 30 * Math.PI * 2, r = 190 + rand() * 40; hills.add(shapes.sphere(1, 14, 7), P.hills[k % 3], { x: Math.cos(a) * r, z: Math.sin(a) * r, y: -4, sx: 30 + rand() * 25, sz: 30, sy: 14 + rand() * 22 }); }
    world.add(new THREE.Mesh(hills.build(), this.flat)); this._road(world);
  }
  _road(world){
    const P = PLACE, road = strong(P.road), line = strong(P.line), kerbs = P.kerbs.map(strong), on = new Paint();
    for (let d = 0; d < LAP; d += 2){
      const to = Math.min(LAP, d + 2), n = d / 2;
      on.add(d, to, -HALF, HALF, road, 0);
      for (const s of [-1, 1]) on.add(d, to, s < 0 ? -HALF - 0.7 : HALF - 0.1, s < 0 ? -HALF + 0.1 : HALF + 0.7, kerbs[n % 2], 0.06);
      if (n % 4 < 2) on.add(d, to, -0.12, 0.12, line, 0.04);
    }
    /* the start: a chequered line under a chequered gate */
    const dark = col('shade.ink'), pale = col('earth.snow');
    for (let r = 0; r < 3; r++) for (let q = 0; q < HALF * 2; q++) on.add(r * 0.8, r * 0.8 + 0.8, -HALF + q, -HALF + q + 1, (r + q) % 2 ? dark : pale, 0.05);
    world.add(on.mesh(this.flat));
    const gate = new Parts();
    for (const s of [-1, 1]) gate.add(shapes.cyl(0.3, 0.35, 6.4, 12), strong(P.kerbs[0]), { x: s * (EDGE + 0.4), y: 3.2 });
    for (let r = 0; r < 2; r++) for (let q = 0; q < 16; q++) gate.add(shapes.box(1, 0.8, 0.3), (r + q) % 2 ? dark : pale, { x: q - 7.5, y: 5.6 + r * 0.8 });
    const g = new THREE.Mesh(gate.build(), this.flat); this._stand(g, 1.2); world.add(g);
  }
  _stand(mesh, d, x = 0, up = 0, turn = 0){ const p = placeAt(d, x); mesh.position.set(p.X, p.Y + up, p.Z); mesh.rotation.y = p.turn + turn; return p; }

  /* ---------- what waits for the models ---------- */
  stand(){
    const P = PLACE, slots = [...new Set([...P.far, ...P.near, ...P.few].map(s => s[0]).concat(Object.values(THINGS), 'base-bear', 'spring-cloud-a'))], geo = Object.fromEntries(slots.map(s => [s, model(s)]));
    if (modelsOn() && slots.some(s => !geo[s])) return false;
    for (const g of Object.values(geo)) if (g && !g.attributes.normal) g.computeVertexNormals();       /* (a model with baked light comes without) */
    const { world } = this;
    this._scenery(geo);
    const clouds = geo['spring-cloud-a'] && new Parts();
    if (clouds){ for (let k = 0; k < 9; k++){ const a = k * 0.7 + 0.3; clouds.append(geo['spring-cloud-a'], { x: Math.cos(a) * 260, z: Math.sin(a) * 260, y: 62 + k * 5 % 23 * 1.6, ry: -a + Math.PI / 2, sx: 7, sy: 6, sz: 4 }); } world.add(new THREE.Mesh(clouds.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, color: new THREE.Color(1.7, 1.85, 1.65) }))); }
    /* the things on the road, one draw for each kind */
    const pool = (g, mat, n) => { const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.frustumCulled = false; world.add(m); return m; };
    this.pools = Object.fromEntries(Object.entries(THINGS).map(([kind, slot]) => [kind, pool(geo[slot] || shapes.sphere(0.4), this.lit, 40)]));
    this.pools.cube = pool(cubeMesh(), this.flat, 40);
    this.pools.rocket = pool(rocketMesh(), this.flat, 20);
    /* what flies, the flames of a turbo and the skid marks: each piece its own colour */
    this.tints = {}; const plain = new THREE.MeshBasicMaterial();
    this.pools.puff = pool(shapes.sphere(0.36, 10, 7), new THREE.MeshLambertMaterial(), 300);
    const flame = new Parts(); for (const [r, l, c] of [[0.3, 0.7, 'touch.cherry'], [0.23, 1.25, 'touch.tangerine'], [0.15, 1.9, 'touch.sunflower']]) flame.add(shapes.sphere(1, 14, 10), strong(c), { sx: r, sy: r, sz: l / 2, z: l / 2 - 0.15 });
    this.pools.flame = pool(flame.build(), new THREE.MeshBasicMaterial({ vertexColors: true }), 20);
    this.pools.skid = pool(new THREE.PlaneGeometry(0.3, 1.8).rotateX(-Math.PI / 2), glassMaterial(col('shade.ink'), 0.45, { offset: true }), 600);
    this.pools.bit = pool(shapes.box(0.3, 0.3, 0.3), plain, 160);
    const chevron = new THREE.Shape([[-1.3, -0.5], [0, 0.6], [1.3, -0.5], [1.3, 0.2], [0, 1.3], [-1.3, 0.2]].map(p => new THREE.Vector2(...p)));
    this.pools.arrow = pool(new THREE.ShapeGeometry(chevron).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: strong('toy.yellow') }), 40);
    this.pools.shadow = pool(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), glassMaterial(col('shade.shadow'), 0.4, { map: blobTexture(true), offset: true }), 60);
    /* a ramp: a wedge right across the road, striped */
    const wedge = new Parts();
    for (let q = 0; q < HALF * 2; q++) wedge.add(shapes.box(1, 0.16, 3.4), strong(q % 2 ? 'toy.orange' : 'earth.snow'), { x: q - HALF + 0.5, y: 0.45, rx: 0.3 });
    this.pools.ramp = pool(wedge.build(), this.lit, 4);
    /* the karts, each in its driver's colour, and the cubs */
    this.kart = (paint) => new THREE.Mesh(racer(paint), this.lit);
    this.bear = () => new THREE.Mesh(geo['base-bear'], this.lit); this.drivers = new Map();
    return true;
  }
  /* trees and the rest beside the road, in uneven groups, never on it, each with room of its own */
  _scenery(geo){
    const P = PLACE, rand = rng(11), parts = Array.from({ length: STRETCHES }, () => new Parts()), taken = [];
    const put = (list, n, x0, x1, room) => {
      for (let k = 0, tries = 0; k < n && tries < n * 8; tries++){
        const d = rand() * LAP, p = placeAt(d, (rand() < 0.5 ? -1 : 1) * lerp(x0, x1, rand() ** 1.6)), [slot, size] = list[Math.floor(rand() * list.length)], g = geo[slot], s = size * (0.8 + rand() * 0.45); if (!g) break;
        g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox, r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 * s, near = nearest(p.X, p.Z);
        if (near.far < EDGE + r + 0.8 || taken.some(q => Math.hypot(q.X - p.X, q.Z - p.Z) < (q.r + r) * room)) continue;
        const off = clamp((near.far - EDGE - 3) / 25, 0, 1), y = lerp(near.Y - 0.35, Math.max(0, Math.sin(p.X / 21) * Math.cos(p.Z / 17) * 3 + 1), off);
        taken.push({ X: p.X, Z: p.Z, r }); k++;
        parts[Math.floor(d / LAP * STRETCHES)].append(g, { x: p.X, y: y - 0.05, z: p.Z, ry: p.turn + (rand() - 0.5) * 1.2, sx: s, sy: s, sz: s });
      }
    };
    put(P.few, 12, 14, 26, 1.2); put(P.far, 150, 13, 62, 0.85); put(P.near, 55, 9, 18, 1.1);
    this.stretches = parts.filter(p => p.list.length).map(p => { const m = new THREE.Mesh(p.build(), this.flat); m.frustumCulled = false; this.world.add(m); return m; });
  }

  /* ---------- every frame ---------- */
  groundY(){ return 0; }
  _put(kind, p, up = 0, size = 1, turn = 0, tint = null, tall = 1){
    const m = this.pools[kind]; if (m.count >= m.instanceMatrix.count) return;
    if (tint) m.setColorAt(m.count, tint);
    m.setMatrixAt(m.count++, this._m.compose(this._v.set(p.X, p.Y + up, p.Z), this._q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, p.turn + turn), this._s.set(size, size * tall, size)));
  }
  frame({ race }, t){
    this._m ||= new THREE.Matrix4(); this._v ||= new THREE.Vector3(); this._q ||= new THREE.Quaternion(); this._s ||= new THREE.Vector3(); this.race = race;
    for (const m of Object.values(this.pools)) m.count = 0;
    const bob = Math.sin(t * 3) * 0.12;
    for (const [at, x] of race.arrows()) for (const k of [0, 1, 2]) this._put('arrow', placeAt(at * LAP + k * 1.5 - 1.5, x), 0.09 + (Math.floor(t * 6) % 3 === k ? 0.05 : 0), Math.floor(t * 6) % 3 === k ? 1.15 : 0.95);
    const near = (d) => race.karts.some(k => { const gap = (d - k.d % LAP + LAP) % LAP; return gap < SEE[0] || gap > LAP - 8; });          /* (nobody sees the ones further on) */
    if (race.open('cubes')) CUBES.forEach(([at, x], n) => { const age = race.t - race.taken[n]; if (age > 2 && near(at * LAP)){ const p = placeAt(at * LAP, x); this._put('cube', p, 1.45 + bob, SIZE.cube * clamp((age - 2) * 4, 0, 1), t); this._put('shadow', p, 0.1, 0.8); } });
    if (race.open('ramps')) for (const at of RAMPS) this._put('ramp', placeAt(at * LAP - 1.2));
    for (const o of race.loose){ const p = placeAt(o.d, o.x); this._put(o.kind, p, o.kind === 'ball' ? Math.abs(Math.sin(o.age * 5)) * 0.5 : 0.08, SIZE[o.kind], o.age * 3 * (o.kind === 'ball')); this._put('shadow', p, 0.1, 0.9); }
    for (const b of race.bits) this._put(b.kind, placeAt(b.d, b.x), b.up, b.size * Math.min(1, (b.life - b.age) * 4, 0.4 + b.age * 5), b.age * 9 + b.life * 40, this._tint(b.c));
    for (const s of race.skids) this._put('skid', placeAt(s.d, s.x), 0.07, 1, s.turn);
    for (const m of this.drivers.values()) m.visible = false;
    for (const k of race.all) this._driver(k, t);
    for (const m of Object.values(this.pools)){ m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  _tint(name){ return this.tints[name] ||= strong(name); }
  /* which way a kart points: along the road, and into its steering, its back swung out in a slide; side to side in a wobble, twice round from a ball (fast, then slower) */
  _turn(k){ return -Math.atan2(k.vx, Math.max(6, k.v)) * (0.8 + k.tail) + (k.spin ? k.spin ** 2 * 8.7 : k.wobble ? Math.sin(k.wobble * 14) * 0.6 : 0); }
  _driver(k, t){
    const { race } = this;
    let m = this.drivers.get(k);
    if (!m){ m = new THREE.Group(); m.add(this.kart(k.bear ? strong(BEAR_KARTS[k.i % 4 % 3]) : new THREE.Color(PLAYER_COLORS[k.i])));
      if (k.bear){ const b = this.bear(); b.rotation.y = Math.PI; b.scale.setScalar(BEAR); b.position.set(0, 0.45, -0.1); m.add(b); } m.rotation.order = 'YXZ'; this.world.add(m); this.drivers.set(k, m); }
    m.visible = true; const p = placeAt(k.d, k.x), slope = (placeAt(k.d + 1).Y - placeAt(k.d - 1).Y) / 2, turn = this._turn(k);
    m.position.set(p.X, p.Y + k.up + 0.02 + Math.abs(Math.sin(t * 17 + k.i)) * 0.03, p.Z); m.rotation.set(Math.atan(slope) + clamp(k.vy * 0.04, -0.2, 0.3) * +(k.up > 0), p.turn + turn, k.vx * -0.012);
    this._put('shadow', p, 0.1, 1.5 / (1 + k.up * 0.3));
    /* a turbo burns: big flames from the rockets, small ones from the exhausts */
    const [x, y, size] = k.rocket ? [0.85, 0.93, 1] : [0.22, 0.6, 0.75];
    if (k.turbo) for (const q of [-x, x]) this._put('flame', placeAt(k.d - (k.rocket ? 0.9 : 1.45), k.x + q - turn * -0.9), k.up + y, size * (1 + 0.2 * Math.sin(t * 60 + q * 9)) * Math.min(1, k.turbo * 4), turn);
    if (k.rocket) for (const q of [-x, x]) this._put('rocket', placeAt(k.d - 0.3, k.x + q), k.up + 1.05, 1.15, turn);
    /* its cube hops off the road in an arc, bounces on its head and hovers there, spinning faster and faster and shaking, until it bursts; what was in it pops out big and settles */
    if (!k.item) return;
    const age = k.held + HOVER, room = clamp(Math.min(...race._seats().map(i => race.karts[i]).map(o => Math.hypot(ahead(k.d, o.d - 5.6), k.x - o.x))) / 2 - 0.8, 0, 1);          /* (it shrinks where it would fill a child's camera) */
    if (k.held < 0){
      const hop = clamp(age / 0.4, 0, 1), after = Math.max(0, age - 0.4), fade = Math.exp(-after * 5), jump = Math.abs(Math.sin(after * 11)) * fade;
      const up = k.up + lerp(1.45, 2.4 + 0.6 * (1 - fade), hop) + Math.sin(hop * Math.PI) * 1.3 + jump * 0.8, squash = hop < 1 ? 1.1 : 1 - 0.35 * fade * Math.abs(Math.cos(after * 11));
      this._put('cube', placeAt(k.d + k.from[0] * (1 - hop), lerp(k.from[1], k.x, hop) + Math.sin(t * 50) * 0.1 * clamp(age - 1, 0, 1)), up, room * SIZE.cube * (lerp(1, 0.62, hop) + 0.25 * clamp(1 + k.held * 4, 0, 1)), age ** 2 * 5, null, squash);
    }
    else this._put(k.item, p, k.up + 3 + Math.sin(t * 4) * 0.08, room * SIZE[k.item] * (0.5 + 0.5 * Math.exp(-k.held * 5) * Math.min(1, k.held * 12)), t * 1.5);
  }
  /* the cameras: straight behind each kart; the one from above circles the child in front */
  _aim(W, H){
    const { race, A } = this; if (!race || !A) return;
    const seats = race._seats(), panes = race.panes(W, H), k0 = A.pw / W, frustum = this._f ||= new THREE.Frustum(), pv = this._pv ||= new THREE.Matrix4();
    this.camera.cameras = this.views.slice(0, panes.length);
    panes.forEach((p, n) => {
      const v = this.views[n], k = !race.poster && race.karts[seats[n]], aspect = p.w / p.h;
      v.viewport.set(p.x * k0, (H - p.y - p.h) * k0, p.w * k0, p.h * k0);
      if (k){
        const kick = this.kick ||= {}; kick[n] = lerp(kick[n] || 0, k.turbo ? 1 : 0, 0.08);
        /* straight behind the kart, which stays in the middle, turning with the road a moment before it does and a little with the steering */
        const at = placeAt(k.d, k.x), turn = placeAt(k.d + 3).turn - Math.atan2(k.vx, Math.max(6, k.v)) * 0.35, sin = Math.sin(turn), cos = Math.cos(turn), slope = (placeAt(k.d + 3).Y - placeAt(k.d - 3).Y) / 6;
        v.position.set(at.X + sin * 5.6, at.Y + 3.1 + k.up * 0.6 - Math.min(0, slope) * 5.6, at.Z + cos * 5.6); v.lookAt(at.X - sin * 7, at.Y + 0.9 + k.up * 0.5 + slope * 7, at.Z - cos * 7); if (!race.reduced) v.rotateZ(k.vx * -0.007);
        v.fov = (aspect < 1 ? 74 : 56) + kick[n] * 20;
      } else if (race.poster){                                                     /* the cover: from in front of them, low */
        const from = placeAt(race.poster + 8.6, -2.6), to = placeAt(race.poster - 1, 0.2);
        v.position.set(from.X, from.Y + 2, from.Z); v.lookAt(to.X, to.Y + 1.8, to.Z); v.fov = aspect > 1.2 ? 34 : 42;
      } else {
        const first = seats.map(i => race.karts[i]).sort((a, b) => b.d - a.d)[0], p0 = placeAt(first.d - 6), a = race.idle * 0.12;
        v.position.set(p0.X + Math.cos(a) * 26, p0.Y + 26, p0.Z + Math.sin(a) * 26); v.lookAt(p0.X, p0.Y, p0.Z); v.fov = 50;
      }
      v.aspect = aspect; v.updateProjectionMatrix(); v.updateMatrixWorld(true);
      frustum.setFromProjectionMatrix(pv.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse));
      for (const m of this.stretches || []){ const s = m.geometry.boundingSphere; m.layers[frustum.intersectsSphere(s) && s.center.distanceTo(v.position) - s.radius < SEE[+(panes.length > 2)] ? 'enable' : 'disable'](n + 1); m.layers.disable(0); }
      /* (whoever is right behind this child would fill their picture: not drawn in it) */
      for (const [q, m] of this.drivers){ const gap = k ? q.d - k.d : 0, body = this.kids.get(q.i)?.R.root; for (const o of [m, body]) o?.traverse(b => { b.layers.disable(0); b.layers[k && gap < -1.6 && gap > -8 ? 'disable' : 'enable'](n + 1); }); }
    });
  }
}

/* the whole picture; hide: the children's own Cubos and karts are left out (behind the results) */
export function drawRace(c, W, H, race, hide = false){
  const view = race.view ||= new RaceView(), t = race.idle;
  const kids = hide ? [] : race.karts.filter(k => race._seats().includes(k.i)).map(k => {
    const p = placeAt(k.d, k.x), turn = p.turn + view._turn(k), up = k.up > 0.4 || k.turbo > 0.3 || race.fin;
    return { seat: k.i, look: crew.lookOf(k.i), X: p.X - Math.sin(turn) * 0.12, Z: p.Z - Math.cos(turn) * 0.12, air: p.Y + k.up + 0.42, scale: KID, turn, pose: up ? 'cheer' : 'lean', lean: up ? 0 : k.steer * 2 };
  });
  view.draw(c, W, H, { t, kids, race });
  /* the lines between the parts of the screen, and wind in a turbo */
  const seats = race._seats(), panes = race.panes(W, H);
  c.save(); c.lineCap = 'round';
  panes.forEach((p, n) => {
    const k = race.karts[seats[n]]; if (!k || k.turbo < 0.1 || race.poster) return;
    c.save(); c.beginPath(); c.rect(p.x, p.y, p.w, p.h); c.clip(); c.lineWidth = p.h * 0.011;
    for (let i = 0; i < 24; i++){ c.strokeStyle = alpha('earth.snow', 0.6 * clamp(k.turbo * 3, 0, 1)); const a = i * 2.4 + 0.3, r = 0.42 + ((t * 2.2 + i * 0.37) % 1) * 0.4, [x, y] = [p.x + p.w / 2, p.y + p.h * 0.5]; c.beginPath(); c.moveTo(x + Math.cos(a) * r * p.w * 0.8, y + Math.sin(a) * r * p.h); c.lineTo(x + Math.cos(a) * (r + 0.09) * p.w * 0.8, y + Math.sin(a) * (r + 0.09) * p.h); c.stroke(); }
    c.restore();
  });
  c.fillStyle = color('shade.paper'); const bar = H * 0.012;
  if (panes.length > 1) c.fillRect(W / 2 - bar / 2, 0, bar, H);
  if (panes.length > 2) c.fillRect(0, H / 2 - bar / 2, W, bar);
  c.restore();
}
