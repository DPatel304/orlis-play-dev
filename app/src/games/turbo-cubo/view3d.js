/* Cubo Kart's picture: one 3D race seen by a camera behind each child's kart, all drawn in one go (an ArrayCamera), so four views share one trip through the polish. With three children the
   fourth part of the screen follows the race from above. What stands still is one mesh for each stretch of the lap, and a view draws only the stretches it can see (its layer).
   The land is level.js, the kart kart.js; here are the cameras and everything that moves. */
import * as THREE from 'three';
import { blobTexture, Board3D, col, crystalCube3D, faceted, glassMaterial, inked, litMaterial, LOOK, model, modelsOn, paint, Parts, puffs, shapes, softShape, starGeo, strong, sunOnce } from '../../../kit/3d.js';
import { alpha, clamp, color, crew, drawHelper, lerp, MAX_PLAYERS, PLAYER_COLORS } from '../../../kit/index.js';
import { racer } from './kart.js';
import { buildLand, EGGS, MODELS, paintRoad, RIBS, sceneryOf } from './level.js';
import { ahead, CRATER, EDGE, FLY, HALF, LAP, LAPS, overGap, placeAt, CUBES, GUIDES, RAMPS, VOLCANO } from './track.js';

const KID = 1.55, BEAR = 1.6, STRETCHES = 24, SEE = [120, 80];          /* sizes; the lap in so many pieces; how far a view looks for them (one or two views, more) */
const BEAR_KARTS = ['toy.orange', 'toy.purple', 'toy.cream', 'thing.teal', 'outer.coral', 'shade.ink', 'earth.bark'];
const GUIDE = 100;                                                               /* the first seat of the Cubos at the bends, past everybody who races */
const THINGS = { ball: 'base-ball', cone: 'base-cone' };
export const HOVER = 1.8;                                                        /* how long a cube hovers over a driver's head before it bursts (s) */
const TOP = 25;                                                                   /* the speed that fills the dial: a boost's (m/s) */
const SIZE = { rocket: 1.5, ball: 2.6, cone: 1.8, cube: 2.7 };

/* big white lettering with an ink outline (0102), popping in */
function bigWord(c, text, x, y, size, age, col = 'earth.snow'){
  const pop = 1 + 0.6 * Math.exp(-age * 12); c.save(); c.translate(x, y); c.scale(pop, pop); c.globalAlpha = clamp(age * 10, 0, 1); c.font = `900 ${Math.round(size)}px Outfit, ui-rounded, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = size * 0.17; c.strokeStyle = color('shade.ink'); c.strokeText(text, 0, 0); c.fillStyle = color(col); c.fillText(text, 0, 0); c.restore();
}
/* how fast a kart goes: a dial that fills from green to red, with a needle; its face turns red while it brakes */
function speedDial(c, k, x, y, r){
  const a0 = Math.PI * 0.8, sweep = Math.PI * 1.4, share = clamp(k.v / TOP, 0, 1), arc = (from, to, w, col) => { c.beginPath(); c.arc(x, y, r, a0 + sweep * from, a0 + sweep * to); c.lineWidth = r * w; c.strokeStyle = col; c.stroke(); };
  c.save(); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r * 1.02, 0, Math.PI * 2); c.fillStyle = k.brake ? color('touch.cherry') : alpha('shade.ink', 0.55); c.fill();
  arc(0, 1, 0.46, color('shade.ink')); arc(0, 1, 0.28, alpha('earth.snow', 0.35));
  ['touch.mint', 'touch.sunflower', 'touch.tangerine', 'touch.cherry'].forEach((n, i) => { if (share > i / 4) arc(i / 4, Math.min(share, (i + 1) / 4), 0.28, color(n)); });
  const a = a0 + sweep * share; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72); c.lineWidth = r * 0.16; c.strokeStyle = color('earth.snow'); c.stroke();
  c.beginPath(); c.arc(x, y, r * 0.16, 0, Math.PI * 2); c.fillStyle = color('earth.snow'); c.fill(); c.restore();
}
/* Cubo Kart Polished: a comic word beside the kart when a big boost starts, leaning into it, with speed lines (the owner, 2026-12-30, picked it from Wild Spark Rush's ideas) */
const BOOM = 0.9;
function comicWord(c, p, { word }, age){
  const s = p.h * 0.15 * (1 + 0.7 * Math.exp(-age * 14)); c.save(); c.font = `900 ${s}px Outfit, ui-rounded, system-ui, sans-serif`; const half = c.measureText(word).width / 2;
  c.translate(p.x + Math.min(p.w * 0.76, p.w - half - s * 0.3), p.y + p.h * 0.5); c.rotate(-0.14); c.transform(1, 0, -0.22, 1, 0, 0); c.globalAlpha = clamp((BOOM - age) * 6, 0, 1); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = color('shade.ink'); c.fillStyle = color('earth.snow');
  const x = s * 0.1 - half; c.lineWidth = s * 0.08;
  for (const [y, l] of [[-0.3, 0.7], [0, 1.1], [0.3, 0.6]]){ c.beginPath(); c.moveTo(x, (y - 0.1) * s); c.lineTo(x - l * s, y * s); c.lineTo(x, (y + 0.1) * s); c.closePath(); c.stroke(); c.fill(); }
  const g = c.createLinearGradient(0, -s / 2, 0, s / 2); g.addColorStop(0.5, color('touch.sunflower')); g.addColorStop(0.5, color('touch.tangerine')); c.lineWidth = s * 0.3; c.strokeText(word, 0, 0); c.fillStyle = g; c.fillText(word, 0, 0); c.restore();
}
/* and the track from the air before the race, a view for each of its big things: [metres round, right of the middle, up] the camera is at, what it looks at, and how far it drifts on */
const FLIGHT = [[[RIBS * LAP - 24, -7, 9], [RIBS * LAP + 22, 2, 3], 9], [[CRATER - 52, 15, 19], [CRATER, 0, 8], 10], [[EGGS * LAP - 30, -9, 10], [EGGS * LAP + 8, 9, 1], 10]];
/* what a child's part of the screen says about the race: the countdown and how far the engine is revved; the lap, as flags and as a word when it starts; the place when home */
function raceSigns(c, p, race, k){
  const x = p.x + p.w / 2, u = p.h, size = u * 0.2;
  const move = race.helpFor(k), tall = Math.min(p.w * 0.5, u * 0.3); if (k.help?.move !== move) k.help = { move, from: race.idle };
  if (move) drawHelper(c, move, p.x + tall * 0.72, p.y + u * 0.89, tall, race.idle - k.help.from, { ...crew.lookOf(k.i), side: -Math.sign(k.x) });      /* (a lean: back to the road) */
  if (race.count > 0){
    const n = Math.ceil(race.count); if (n <= 3) bigWord(c, String(n), x, p.y + u * 0.45, size * 1.5, n - race.count);
    const w = p.w * 0.34, h = u * 0.05, y = p.y + u * 0.9; c.lineWidth = h * 0.35; c.strokeStyle = color('shade.ink');
    c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = alpha('shade.ink', 0.45); c.fill(); c.stroke();
    if (k.rev > 0.03){ const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); ['touch.sunflower', 'touch.tangerine', 'touch.cherry'].forEach((n, i) => g.addColorStop(i / 2, color(n))); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, Math.max(h, w * k.rev), h, h / 2); c.fillStyle = g; c.fill(); }
    return;
  }
  if (race.t < 0.9) return bigWord(c, 'GO!', x, p.y + u * 0.45, size * 1.5, race.t, 'touch.sunflower');
  if (k.home) return bigWord(c, ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][k.place - 1], x, p.y + u * 0.86, size * 1.1, race.t - k.home, k.place === 1 ? 'touch.sunflower' : 'earth.snow');
  if (race.painted && k.turbo && race.t - k.boom?.t < BOOM) comicWord(c, p, k.boom, race.t - k.boom.t);
  const lap = race.lapOf(k), since = (k.d - (lap - 1) * LAP) / 17; speedDial(c, k, p.x + p.w - u * 0.13, p.y + u * 0.87, u * 0.085);
  if (race.teaching) return;
  if (lap > 1 && since < 1.6) bigWord(c, lap === LAPS ? 'Last lap!' : `Lap ${lap}`, x, p.y + u * 0.35, size * 0.8, since);
  for (let n = 0; n < LAPS; n++){                                               /* a flag for each lap: chequered once it is driven */
    const s = u * 0.045, fx = p.x + u * 0.04 + n * s * 1.5, fy = p.y + u * 0.94; c.fillStyle = color('earth.snow'); c.strokeStyle = color('shade.ink'); c.lineWidth = s * 0.12; c.globalAlpha = n < lap ? 1 : 0.4; c.fillRect(fx, fy - s / 2, s * 1.2, s * 0.8); c.strokeRect(fx, fy - s / 2, s * 1.2, s * 0.8);
    if (n < lap - 1){ c.fillStyle = color('shade.ink'); for (let q = 0; q < 12; q++) if ((q + (q >> 2)) % 2) c.fillRect(fx + q % 4 * s * 0.3, fy - s / 2 + (q >> 2) * s * 0.267, s * 0.3, s * 0.267); } c.globalAlpha = 1;
  }
}

/* each child's part of the screen: all of it, two halves, or quarters (the fourth is the race from above when three play) */
export function panesFor(n, W, H){
  const cols = n > 1 ? 2 : 1, rows = n > 2 ? 2 : 1;
  return Array.from({ length: cols * rows }, (_, i) => ({ x: i % cols * W / cols, y: Math.floor(i / cols) * H / rows, w: W / cols, h: H / rows }));
}

/* flat pieces lying on the road, from d0 to d1 along and x0 to x1 across, one mesh */
class Paint {
  constructor(){ this.at = []; this.cols = []; this.uv = []; }
  add(d0, d1, x0, x1, c, lift){
    const [a, b, e, f] = [[d0, x0], [d0, x1], [d1, x1], [d1, x0]].map(([d, x]) => { const p = placeAt(d, x); return [p.X, p.Y + lift, p.Z]; });
    this.at.push(...a, ...b, ...e, ...a, ...e, ...f); for (let k = 0; k < 6; k++) this.cols.push(c.r, c.g, c.b);
    const q = [[x0, d0], [x1, d0], [x1, d1], [x0, d1]].map(p => p.map(v => v / 6)); this.uv.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
  }
  mesh(mat){
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.cols, 3)); g.setAttribute('uv2d', new THREE.Float32BufferAttribute(this.uv, 2)); g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
}

/* a thing on the road shrinks away as it comes between a camera and that child's kart (each of the views has its own camera, so the card does it), else one ball or cube filled the picture */
function shy(mat, to){
  const m = mat.clone(), was = mat.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    transformed *= smoothstep(${(to - 0.8).toFixed(1)}, ${to.toFixed(1)}, -(modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).z);`); };
  m.customProgramCacheKey = () => 'shy' + to + mat.customProgramCacheKey(); return m;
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
  constructor(painted = false){
    super('spring'); this.painted = painted; this.sunStill = true;
    this.views = [0, 1, 2, 3].map(i => { const v = new THREE.PerspectiveCamera(60, 1, 0.3, 700); v.viewport = new THREE.Vector4(); v.layers.enable(i + 1); return v; });
    this.camera = new THREE.ArrayCamera([]); this.camera.layers.enableAll();
  }
  /* (round soft shadows only: a sun's shadow map would have to cover the whole track) */
  _tier(){ super._tier(); this.A.sun.castShadow = false; this._sun = this.painted && this.A.gov.cfg.shadow > 0; }

  /* ---------- the land, made once ---------- */
  land(world){
    this.flat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.lit = litMaterial(LOOK);
    if (this.painted){ paint(this.flat, { size: 3, strength: 0.9, light: new THREE.Color(1.12, 1.08, 0.92), ...this.painted.tint }); paint(this.lit, { strength: 0, rim: 0.3 }); this.track = paint(new THREE.MeshLambertMaterial({ vertexColors: true }), { tile: 'clay', by: 'uv', size: 1, rim: 0, top: 0, ...this.painted.tint }); }
    this.air = buildLand(world, this.A.scene, this.A, this.flat, this.painted); this._road(world);
  }
  _road(world){
    const on = new Paint(); paintRoad((...a) => on.add(...a), this.painted);
    /* the start: a chequered line under a chequered gate */
    const dark = col('shade.ink'), pale = col('earth.snow');
    for (let r = 0; r < 3; r++) for (let q = 0; q < HALF * 2; q++) on.add(r * 0.8, r * 0.8 + 0.8, -HALF + q, -HALF + q + 1, (r + q) % 2 ? dark : pale, 0.05);
    world.add(Object.assign(on.mesh(this.track || this.flat), { receiveShadow: this.painted }));
    const gate = new Parts();
    for (const s of [-1, 1]) gate.add(shapes.cyl(0.3, 0.35, 6.4, 12), strong('toy.yellow'), { x: s * (EDGE + 0.4), y: 3.2 });
    for (let r = 0; r < 2; r++) for (let q = 0; q < EDGE * 2 + 2; q++) gate.add(shapes.box(1, 0.8, 0.3), (r + q) % 2 ? dark : pale, { x: q - EDGE - 0.5, y: 5.6 + r * 0.8 });
    const g = new THREE.Mesh(gate.build(), this.flat); this._stand(g, 1.2); world.add(g);
  }
  _stand(mesh, d, x = 0, up = 0, turn = 0){ const p = placeAt(d, x); mesh.position.set(p.X, p.Y + up, p.Z); mesh.rotation.y = p.turn + turn; return p; }

  /* ---------- what waits for the models ---------- */
  stand(){
    const slots = [...new Set(MODELS.concat(Object.values(THINGS), 'base-bear', 'spring-cloud-a'))], geo = Object.fromEntries(slots.map(s => [s, model(s)]));
    if (modelsOn() && slots.some(s => !geo[s])) return false;
    for (const s of slots) if (geo[s]) geo[s] = faceted(geo[s]);       /* (a model with baked light comes without) */
    const { world } = this;
    this.stretches = sceneryOf(geo, STRETCHES, this.painted).map(p => { const m = new THREE.Mesh(p.build(), this.flat); m.castShadow = m.receiveShadow = this.painted; m.frustumCulled = false; world.add(m); return m; });
    const clouds = geo['spring-cloud-a'] && new Parts();
    if (clouds){ for (let k = 0; k < 9; k++){ const a = k * 0.7 + 0.3; clouds.append(geo['spring-cloud-a'], { x: Math.cos(a) * 260, z: Math.sin(a) * 260, y: 62 + k * 5 % 23 * 1.6, ry: -a + Math.PI / 2, sx: 7, sy: 6, sz: 4 }); } world.add(new THREE.Mesh(clouds.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, color: new THREE.Color(1.7, 1.85, 1.65) }))); }
    /* the things on the road, one draw for each kind */
    const pool = (g, mat, n) => { const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.frustumCulled = false; world.add(m); return m; };
    this.pools = Object.fromEntries(Object.entries(THINGS).map(([kind, slot]) => [kind, pool(geo[slot] || shapes.sphere(0.4), this.lit, 40)]));
    this.pools.cube = pool(cubeMesh(), this.flat, 40);
    this.pools.rocket = pool(rocketMesh(), this.flat, 20);
    /* what flies, the flames of a turbo and the skid marks: each piece its own colour */
    this.tints = {}; const plain = new THREE.MeshBasicMaterial();
    const soft = this.painted && puffs(); this.pools.puff = soft ? pool(soft.geo, soft.mat, 300) : pool(shapes.sphere(0.36, 10, 7), new THREE.MeshLambertMaterial(), 300);
    const flame = new Parts(); for (const [r, l, c] of [[0.3, 0.7, 'touch.cherry'], [0.23, 1.25, 'touch.tangerine'], [0.15, 1.9, 'touch.sunflower']]) flame.add(shapes.sphere(1, 14, 10), strong(c), { sx: r, sy: r, sz: l / 2, z: l / 2 - 0.15 });
    this.pools.flame = pool(flame.build(), new THREE.MeshBasicMaterial({ vertexColors: true }), 20);
    this.pools.skid = this.painted ? pool(new THREE.PlaneGeometry(0.42, 2.6).rotateX(-Math.PI / 2), glassMaterial(col('shade.ink'), 0.3, { offset: true, map: softShape(32, 128, 5, (g) => g.fillRect(9, 14, 14, 100)) }), 600) : pool(new THREE.PlaneGeometry(0.3, 1.8).rotateX(-Math.PI / 2), glassMaterial(col('shade.ink'), 0.45, { offset: true }), 600);
    this.pools.lamp = pool(shapes.sphere(1, 12, 8), new THREE.MeshBasicMaterial({ color: strong('touch.cherry') }), 20);
    this.pools.star = pool(starGeo(0.32, 0.15, 0.1, 0.04, 1), new THREE.MeshBasicMaterial({ color: strong('ui.gold') }), 24);
    this.pools.bit = pool(shapes.box(0.3, 0.3, 0.3), plain, 160);
    const chevron = new THREE.Shape([[-1.3, -0.5], [0, 0.6], [1.3, -0.5], [1.3, 0.2], [0, 1.3], [-1.3, 0.2]].map(p => new THREE.Vector2(...p)));
    this.pools.arrow = pool(new THREE.ShapeGeometry(chevron).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: strong('toy.yellow') }), 40);
    this.pools.shadow = pool(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), glassMaterial(col('shade.shadow'), 0.4, { map: blobTexture(true), offset: true }), 60);
    if (this.painted) this.pools.kartShadow = pool(new THREE.PlaneGeometry(3.4, 5).rotateX(-Math.PI / 2), glassMaterial(col('shade.shadow'), 0.62, { offset: true, map: softShape(136, 200, 7, (g) => { g.fillRect(44, 42, 48, 112); g.fillRect(30, 146, 76, 22); for (const [x, y, w, h] of [[24, 56, 20, 28], [92, 56, 20, 28], [20, 118, 26, 38], [90, 118, 26, 38]]) g.fillRect(x, y, w, h); }) }), 20);
    /* a ramp: a wedge right across the road, striped */
    const wedge = new Parts();
    for (let q = 0; q < HALF * 2; q++) wedge.add(shapes.box(1, 0.16, 3.4), strong(q % 2 ? 'toy.orange' : 'earth.snow'), { x: q - HALF + 0.5, y: 0.45, rx: 0.3 });
    this.pools.ramp = pool(wedge.build(), this.lit, 5);
    /* the karts, each in its driver's colour, and the cubs */
    const line = (m) => this.painted ? inked(m) : m; for (const k of ['cube', 'ball', 'cone', 'rocket', 'star']) line(this.pools[k]);
    for (const [k, to] of Object.entries({ cube: 4.6, ball: 4.6, cone: 4.2, rocket: 5, star: 4.2, flame: 4.2, bit: 4.2 })) this.pools[k].traverse(m => { m.material = shy(m.material, to); });
    this.kart = (paint) => line(new THREE.Mesh(racer(paint), this.lit));
    this.bear = () => line(new THREE.Mesh(geo['base-bear'], this.lit)); this.drivers = new Map(); this.meet = 2;
    return true;
  }
  /* ---------- every frame ---------- */
  groundY(){ return 0; }
  _put(kind, p, up = 0, size = 1, turn = 0, tint = null, tall = 1){
    const m = this.pools[kind]; if (m.count >= m.instanceMatrix.count) return;
    if (tint) m.setColorAt(m.count, tint);
    m.setMatrixAt(m.count++, this._m.compose(this._v.set(p.X, p.Y + up, p.Z), this._q.setFromEuler(this._e.set(p.tilt, p.turn, 0, 'YXZ')).multiply(this._r.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, turn)), this._s.set(size, size * tall, size)));
  }
  frame({ race }, t){
    this._m ||= new THREE.Matrix4(); this._v ||= new THREE.Vector3(); this._q ||= new THREE.Quaternion(); this._s ||= new THREE.Vector3(); this._e ||= new THREE.Euler(); this._r ||= new THREE.Quaternion(); this.race = race;
    for (const m of Object.values(this.pools)) m.count = 0;
    if (this._sun && this.stretches){ this._sun = false; for (const m of this.stretches) m.layers.enableAll(); sunOnce(this.A.renderer, this.A.sun, new THREE.Vector3(-70, 84, -84), 118); }
    const bob = Math.sin(t * 3) * 0.12; this.air.rotation.y = t * 0.012; this.air.position.y = Math.sin(t * 0.5) * 1.5;
    for (const [at, x] of race.arrows()) for (const k of [0, 1, 2]) this._put('arrow', placeAt(at * LAP + k * 1.5 - 1.5, x), 0.09 + (Math.floor(t * 6) % 3 === k ? 0.05 : 0), Math.floor(t * 6) % 3 === k ? 1.15 : 0.95);
    const near = (d) => race.karts.some(k => { const gap = (d - k.d % LAP + LAP) % LAP; return gap < SEE[0] || gap > LAP - 8; });          /* (nobody sees the ones further on) */
    if (race.open('cubes')) CUBES.forEach(([at, x], n) => { const age = race.t - race.taken[n]; if (age > 2 && near(at * LAP)){ const p = placeAt(at * LAP, x); this._put('cube', p, 1.45 + bob, SIZE.cube * clamp((age - 2) * 4, 0, 1), t); this._put('shadow', p, 0.1, 0.8); } });
    this._put('ramp', placeAt(CRATER - VOLCANO.rim - 1.6));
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
  _turn(k){ return -Math.atan2(k.vx, Math.max(6, k.v)) * (0.8 + k.tail) + (k.spin ? Math.max(0, k.spin - 0.7) ** 2 * 10.4 : k.wobble ? Math.sin(k.wobble * 14) * 0.6 : 0); }
  _driver(k, t){
    const { race } = this;
    let m = this.drivers.get(k);
    if (!m){ m = new THREE.Group(); m.add(this.kart(k.bear ? strong(BEAR_KARTS[k.i - MAX_PLAYERS]) : new THREE.Color(PLAYER_COLORS[k.i])));
      if (k.bear){ const b = this.bear(); b.rotation.y = Math.PI; b.scale.setScalar(BEAR); b.position.set(0, 0.45, -0.1); m.add(b); } m.rotation.order = 'YXZ'; this.world.add(m); this.drivers.set(k, m); }
    m.visible = true; const p = placeAt(k.d, k.x), slope = Math.tan(p.tilt), turn = this._turn(k);
    m.position.set(p.X, p.Y + k.up + 0.02 + Math.abs(Math.sin(t * (17 + k.rev * 40) + k.i)) * (0.03 + (race.count > 0) * k.rev * 0.07), p.Z); m.rotation.set(k.surge * 0.1 + (k.up ? clamp(Math.atan(slope + k.vy / Math.max(8, k.v)), -0.4, 0.5) : p.tilt), p.turn + turn, k.vx * -0.012 - (k.rock ? k.tip * Math.sin((0.45 - k.rock) * 14) * k.rock * 0.45 : 0));
    if (!overGap(k.d)) this.painted ? this._put('kartShadow', placeAt(k.d - 0.15, k.x + 0.25), 0.1, 1 / (1 + k.up * 0.2), turn) : this._put('shadow', p, 0.1, 1.5 / (1 + k.up * 0.3));
    /* dizzy after a ball: stars going round its head */
    if (k.spin) for (let q = 0; q < 4; q++){ const a = t * 5 + q * Math.PI / 2; this._put('star', placeAt(k.d + Math.sin(a) * 0.9, k.x + Math.cos(a) * 0.9), k.up + 2.75 + Math.sin(a * 2) * 0.1, Math.min(1, k.spin * 4, (1.8 - k.spin) * 4), t * 4); }
    /* its brake lights */
    if (k.brake) for (const q of [-0.42, 0.42]) this._put('lamp', placeAt(k.d - 1.3, k.x + q + turn * 1.3), k.up + 0.56, 0.15, turn);
    /* a turbo burns: big flames from the rockets, small ones from the exhausts */
    const [x, y, size] = k.rocket ? [0.85, 0.93, 1] : [0.22, 0.6, 0.75];
    const burn = k.turbo ? 1 : race.count > 0 && k.rev > 0.6 ? (k.rev - 0.4) * 1.2 : 0;                         /* (a well revved engine spits fire on the line too) */
    if (burn) for (const q of [-x, x]) this._put('flame', placeAt(k.d - (k.rocket ? 0.9 : 1.45), k.x + q - turn * -0.9), k.up + y, size * (1 + 0.2 * Math.sin(t * 60 + q * 9)) * Math.min(1, k.turbo ? k.turbo * 4 : burn), turn);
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
      const v = this.views[n], k = !race.poster && !race.flying && race.karts[seats[n]], aspect = p.w / p.h;
      v.viewport.set(p.x * k0, (H - p.y - p.h) * k0, p.w * k0, p.h * k0);
      if (k){
        const kick = this.kick ||= {}; kick[n] = lerp(kick[n] || 0, k.turbo ? 1 : 0, 0.08);
        /* (speeding up leaves the camera a little behind and widens the view, braking brings it close) */
        const back = 5.6 + (race.reduced ? 0 : k.surge * 1.3), still = race.reduced ? 0 : 1 - Math.min(1, k.v / 17);
        /* straight behind the kart, which stays in the middle, turning with the road a moment before it does and a little with the steering */
        /* (before the start it comes round from in front of the driver, over the others' heads, and once home it goes back there; not with reduced motion) */
        const ease = (u) => { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); }, round = race.reduced ? 0 : race.count > 0 ? ease((race.count - 3.4) / 1.8) : k.home ? ease((race.t - k.home) / 1.4) : 0, ahead7 = 7 - round * 6;
        const at = placeAt(k.d, k.x), turn = placeAt(k.d + 3).turn - Math.atan2(k.vx, Math.max(6, k.v)) * 0.35 + round * 2.7, sin = Math.sin(turn), cos = Math.cos(turn), slope = (placeAt(k.d + 3).Y - placeAt(k.d - 3).Y) / 6;
        v.position.set(at.X + sin * back, at.Y + 3.1 + Math.sin(round * Math.PI) * 2.6 + k.up * 0.6 - slope * (slope > 0 ? 4 : 5.6), at.Z + cos * back); v.lookAt(at.X - sin * ahead7, at.Y + 0.9 + k.up * 0.5 + slope * ahead7 * (1 - round), at.Z - cos * ahead7); if (!race.reduced) v.rotateZ(k.vx * -0.007);
        v.fov = (aspect < 1 ? 74 : 56) - still * 9 + kick[n] * 20;
      } else if (race.poster){                                                     /* the cover: from in front of them, low */
        const from = placeAt(race.poster + 8.6, -2.6), to = placeAt(race.poster - 1, 0.2);
        v.position.set(from.X, from.Y + 2, from.Z); v.lookAt(to.X, to.Y + 1.8, to.Z); v.fov = aspect > 1.2 ? 34 : 42;
      } else if (race.flying){
        const u = (1 - race.flying / FLY) * FLIGHT.length, [from, to, on] = FLIGHT[Math.min(FLIGHT.length - 1, Math.floor(u))], a = placeAt(from[0] + (race.reduced ? 0.5 : u % 1) * on, from[1]), b = placeAt(to[0], to[1]);
        v.position.set(a.X, a.Y + from[2], a.Z); v.lookAt(b.X, b.Y + to[2], b.Z); v.fov = 58;
      } else {
        const first = seats.map(i => race.karts[i]).sort((a, b) => b.d - a.d)[0], p0 = placeAt(first.d - 6), a = race.idle * 0.12;
        v.position.set(p0.X + Math.cos(a) * 26, p0.Y + 26, p0.Z + Math.sin(a) * 26); v.lookAt(p0.X, p0.Y, p0.Z); v.fov = 50;
      }
      v.aspect = aspect; v.updateProjectionMatrix(); v.updateMatrixWorld(true);
      frustum.setFromProjectionMatrix(pv.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse));
      if (!A.renderer.shadowMap.needsUpdate) for (const m of this.stretches || []){ const s = m.geometry.boundingSphere; m.layers[frustum.intersectsSphere(s) && s.center.distanceTo(v.position) - s.radius < (race.flying ? 260 : SEE[+(panes.length > 2)]) ? 'enable' : 'disable'](n + 1); m.layers.disable(0); }
      for (const [seat, { R: { root } }] of this.kids) if (seat >= GUIDE){          /* (the Cubos at the bends sway into their lean, and are drawn only when near) */
        const [d, , , side] = GUIDES[seat - GUIDE], way = placeAt(d - 22).turn; root.setRotationFromAxisAngle(this._v.set(Math.sin(way), 0, Math.cos(way)), -side * (0.36 + (race.reduced ? 0 : 0.14 * Math.sin(race.idle * 4))));
        const see = root.position.distanceTo(v.position) < 60; root.traverse(o => { o.layers.disable(0); o.layers[see ? 'enable' : 'disable'](n + 1); });
      }
      /* (whoever is between this child and the camera would fill their picture: not drawn in it) */
      for (const [q, m] of this.drivers){ const close = k && q !== k && -(this._v ||= new THREE.Vector3()).copy(m.position).applyMatrix4(v.matrixWorldInverse).z < 4.9, body = this.kids.get(q.i)?.R.root; for (const o of [m, body]) o?.traverse(b => { b.layers.disable(0); b.layers[close || b.isInk && m.position.distanceTo(v.position) > 26 ? 'disable' : 'enable'](n + 1); }); }
    });
    /* (the first picture is of every kart and stretch, seen or not: one met later would stop the race while the graphics chip takes it in) */
    if (this.meet){ this.meet--; for (const o of [...this.stretches, ...this.drivers.values()]) o.traverse(b => { b.frustumCulled = !this.meet && o.isGroup; if (this.meet) b.layers.enableAll(); }); }
  }
}

/* the whole picture; hide: the children's own Cubos and karts are left out (behind the results) */
export function drawRace(c, W, H, race, hide = false){
  const view = race.view ||= new RaceView(race.painted), t = race.idle;
  const kids = hide ? [] : race.karts.filter(k => race._seats().includes(k.i)).map(k => {
    const p = placeAt(k.d, k.x), turn = p.turn + view._turn(k), up = k.cheer > 0 || race.fin || k.home > 0 || race.poster && k.turbo > 0;
    return { seat: k.i, look: crew.lookOf(k.i), X: p.X - Math.sin(turn) * 0.12, Z: p.Z - Math.cos(turn) * 0.12, air: p.Y + k.up + 0.42, scale: KID, turn, pose: up ? 'cheer' : race.count > 0 && k.revving ? 'run' : 'lean', lean: up ? 0 : k.steer * 2, reach: up || race.count > 0 ? 0 : k.reach };
  });
  if (race.painted && !race.poster) GUIDES.forEach(([d, x, up, side], n) => { const p = placeAt(d, x); kids.push({ seat: GUIDE + n, look: { colour: 'orange' }, X: p.X, Z: p.Z, air: p.Y + up - 0.2, scale: 5.4, turn: placeAt(d - 22).turn + Math.PI + 0.15, pose: 'lean', lean: side, reach: 1 }); });
  view.draw(c, W, H, { t, kids, race });
  /* the lines between the parts of the screen, and wind in a turbo */
  const seats = race._seats(), panes = race.panes(W, H);
  if (race.flying){ const age = FLY - race.flying; bigWord(c, 'Dinosaur Jungle', W / 2, H * 0.8, H * 0.12, age, 'touch.sunflower'); if (age > 0.4) bigWord(c, race.painted.name, W / 2, H * 0.91, H * 0.06, age - 0.4); return; }
  c.save(); c.lineCap = 'round';
  panes.forEach((p, n) => {
    const k = race.karts[seats[n]]; if (!k || race.poster) return;
    raceSigns(c, p, race, k); if (k.turbo < 0.1) return;
    c.save(); c.beginPath(); c.rect(p.x, p.y, p.w, p.h); c.clip(); c.lineWidth = p.h * 0.011;
    for (let i = 0; i < 24; i++){ c.strokeStyle = alpha('earth.snow', 0.6 * clamp(k.turbo * 3, 0, 1)); const a = i * 2.4 + 0.3, r = 0.42 + ((t * 2.2 + i * 0.37) % 1) * 0.4, [x, y] = [p.x + p.w / 2, p.y + p.h * 0.5]; c.beginPath(); c.moveTo(x + Math.cos(a) * r * p.w * 0.8, y + Math.sin(a) * r * p.h); c.lineTo(x + Math.cos(a) * (r + 0.09) * p.w * 0.8, y + Math.sin(a) * (r + 0.09) * p.h); c.stroke(); }
    c.restore();
  });
  c.fillStyle = color('shade.paper'); const bar = H * 0.012;
  if (panes.length > 1) c.fillRect(W / 2 - bar / 2, 0, bar, H);
  if (panes.length > 2) c.fillRect(0, H / 2 - bar / 2, W, bar);
  c.restore();
}
