/* Big Sticky's picture: one valley seen by a camera behind each child's ball, all drawn in one go (an ArrayCamera, as Cubo Kart does it). With three children the fourth part of the screen shows the
   valley from above. The land is made once. Everything that lies about or sticks is drawn from pools, one for each view and kind, holding only what that view can see: a small thing is left out as
   soon as it is far away, so four views cost little more than one. */
import * as THREE from 'three';
import { blobTexture, Board3D, col, crystalCube3D, faceted, glassMaterial, litMaterial, LOOK, model, modelsOn, Parts, shapes, strong } from '../../../kit/3d.js';
import { color, crew, drawHelper, lerp, PLAYER_COLORS } from '../../../kit/index.js';
import { BACK, ease, EDGE, KINDS, startOf } from './field.js';

/* a house further off than FAR times its height is drawn from its lighter copy */
const HOUSE = 'spring-cottage', FAR_HOUSE = HOUSE + '-far', FAR = 8;
const CUBS = ['toy.orange', 'toy.cream', 'outer.coral'], MANY = { shadow: 240, bit: 260, cube: 10 };
const UP = new THREE.Vector3(0, 1, 0);

/* each child's part of the screen: all of it, two halves, or quarters */
export function panesFor(n, W, H){
  const cols = n > 1 ? 2 : 1, rows = n > 2 ? 2 : 1;
  return Array.from({ length: cols * rows }, (_, i) => ({ x: i % cols * W / cols, y: Math.floor(i / cols) * H / rows, w: W / cols, h: H / rows }));
}
/* how big a Cubo is behind a ball: it grows too, but far less, so the ball soon towers over it */
const cuboOf = (r) => 1.5 * (r / 0.6) ** 0.5;

/* a geometry with a colour worked out for every corner */
function tinted(g, f){ const at = g.attributes.position, c = new THREE.Color(), a = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++){ f(at, i, c); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }

/* the kit's rainbow cube as one geometry */
function cubeGeo(){
  const parts = new Parts(), at = new THREE.Matrix4(), cube = crystalCube3D(); cube.updateMatrixWorld(true);
  cube.traverse(o => { for (let n = 0; o.isMesh && n < (o.isInstancedMesh ? o.count : 1); n++){
    at.identity(); if (o.isInstancedMesh) o.getMatrixAt(n, at);
    const g = o.geometry.clone().applyMatrix4(at.premultiply(o.matrixWorld)); g.deleteAttribute('uv'); if (g.attributes.color) parts.append(g); else parts.add(g, 'earth.snow');
  } });
  return parts.build();
}

class RollView extends Board3D {
  constructor(){
    super('spring'); this.sunStill = true;
    this.views = [0, 1, 2, 3].map(i => { const v = new THREE.PerspectiveCamera(50, 1, 0.3, 900); v.viewport = new THREE.Vector4(); v.layers.enable(i + 1); v.to = new THREE.Vector3(); return v; });
    this.camera = new THREE.ArrayCamera([]); this.camera.layers.enableAll();
    this.m = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.r = new THREE.Quaternion(); this.tints = {};
  }
  /* (round soft shadows only: a sun's shadow map would have to cover the whole valley) */
  _tier(){ super._tier(); this.A.sun.castShadow = false; }

  /* ---------- the land, made once ---------- */
  land(world){
    const flat = this.flat = new THREE.MeshLambertMaterial({ vertexColors: true }), { scene } = this.A, low = strong('sky.horizon'); this.lit = litMaterial(LOOK);
    scene.background = low.clone(); scene.fog = new THREE.Fog(low.clone(), 70, 420);
    const top = strong('touch.skyBlue'), mid = strong('sky.clear'), add = (g, m, order = 0) => { const o = new THREE.Mesh(g, m); o.renderOrder = order; world.add(o); return o; };
    add(tinted(new THREE.SphereGeometry(700, 32, 40), (at, i, c) => { const h = ease(at.getY(i) / 700 * 2.6); c.copy(low).lerp(mid, Math.min(1, h * 2)).lerp(top, Math.max(0, h * 2 - 1)); }), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }), -9);
    /* open grass in wide soft swells, and hills all round; sandy lanes from every start to the village square */
    const grass = col('touch.mint'), light = col('outer.stalk'), deep = col('thing.teal');
    add(tinted(new THREE.PlaneGeometry(620, 620, 90, 90).rotateX(-Math.PI / 2), (at, i, c) => {
      const x = at.getX(i), z = at.getZ(i), far = Math.hypot(x, z), a = Math.atan2(x, z), f = Math.sin(z / 17 + 1.4 * Math.sin(x / 23)) * 0.6 + Math.sin(x / 19 - z / 29) * 0.4, rise = Math.max(0, far - EDGE - 6);
      at.setY(i, Math.min(rise * rise * 0.012, 5 + rise * 0.24) * (1 + 0.35 * Math.sin(a * 9)) - 0.02);
      c.copy(grass).lerp(f > 0 ? light : deep, Math.abs(f) * 0.45);
    }), flat).geometry.computeVertexNormals();
    const lanes = new Parts(), sand = col('earth.sand').clone().lerp(light, 0.25), STEP = 3; lanes.add(new THREE.CircleGeometry(14, 40).rotateX(-Math.PI / 2), sand, { y: 0.015 });
    for (let n = 0; n < 4; n++){
      const { turn } = startOf(n, 4), tri = [], at = (f, side) => { const x = 5 * Math.sin(f / 16) + side * 2.4; return [Math.sin(turn) * f + Math.cos(turn) * x, 0.01, Math.cos(turn) * f - Math.sin(turn) * x]; };
      for (let f = 12; f < EDGE; f += STEP) for (const [d, side] of [[0, -1], [STEP, 1], [0, 1], [0, -1], [STEP, -1], [STEP, 1]]) tri.push(...at(f + d, side));
      const strip = new THREE.BufferGeometry(); strip.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); strip.computeVertexNormals(); lanes.add(strip, sand);
    }
    add(lanes.build(), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    const hills = new Parts(); for (let k = 0; k < 26; k++){ const a = k * 0.2417 + Math.sin(k * 5) * 0.09, d = 330 + k % 3 * 40; hills.add(shapes.sphere(1, 18, 9), strong(['thing.teal', 'touch.mint', 'outer.teal'][k % 3]).clone().lerp(low, 0.3 + k % 3 * 0.12), { x: Math.cos(a) * d, z: Math.sin(a) * d, y: -8, sx: 48 + k * 17 % 30, sz: 40, sy: 34 + k * 29 % 34 }); }
    add(hills.build(), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }));
  }

  /* ---------- what waits for the models ---------- */
  stand(){
    const kept = [...KINDS, FAR_HOUSE], slots = [...kept, 'spring-cloud-a'], geo = Object.fromEntries(slots.map(s => [s, model(s)])); if (modelsOn() && slots.some(s => !geo[s])) return false;
    for (const s of kept){
      geo[s] = faceted(geo[s] || new Parts().add(shapes.sphere(0.5), 'toy.orange', { y: 0.5 }).build());
      if (s === 'base-apple'){ const red = strong('touch.cherry'), c = (geo[s] = geo[s].clone()).attributes.color; for (let i = 0; i < c.count; i++) if (Math.abs(c.getX(i) - c.getY(i)) < 0.12 && c.getZ(i) > 0.3) c.setXYZ(i, c.getX(i) * red.r, c.getY(i) * red.g, c.getZ(i) * red.b); }          /* (the kit's apple is pale, for a game to colour) */
    }
    if (geo['spring-cloud-a']){ const sky = new Parts(); for (let k = 0; k < 9; k++){ const a = k * 0.7 + 0.3; sky.append(geo['spring-cloud-a'], { x: Math.cos(a) * 300, z: Math.sin(a) * 300, y: 95 + k * 5 % 23 * 2, ry: -a + Math.PI / 2, sx: 9, sy: 7, sz: 5 }); } this.air = new THREE.Mesh(sky.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, color: new THREE.Color(1.7, 1.85, 1.65) })); this.world.add(this.air); }
    const dark = glassMaterial(col('shade.shadow'), 0.4, { map: blobTexture(true), offset: true }), kinds = { ...Object.fromEntries(kept.map(s => [s, [geo[s], this.lit]])), cube: [cubeGeo(), this.flat], shadow: [new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), dark], bit: [shapes.box(1, 1, 1), new THREE.MeshBasicMaterial()] };
    this.pools = this.views.map((_, n) => Object.fromEntries(Object.entries(kinds).map(([kind, [g, mat]]) => { const m = new THREE.InstancedMesh(g, mat, MANY[kind] || 120); m.count = 0; m.frustumCulled = false; m.layers.set(n + 1); this.world.add(m); return [kind, m]; })));
    /* a ball: its child's colour, with soft paler swirls so it is seen to roll */
    this.balls = new Map(); this.ball = (paint) => new THREE.Mesh(tinted(new THREE.SphereGeometry(1, 48, 32), (at, i, c) => c.copy(paint).lerp(this._tint('earth.snow'), 0.3 * ease(0.5 + 0.7 * Math.sin(Math.atan2(at.getZ(i), at.getX(i)) * 3 + at.getY(i) * 4)))), this.lit);
    this.cub = () => new THREE.Mesh(geo['base-bear'], this.lit);
    return true;
  }
  _tint(name){ return this.tints[name] ||= strong(name); }

  /* ---------- every frame ---------- */
  _put(n, kind, x, y, z, size, turn = this.q.identity(), tint = null){
    const m = this.pools[n][kind]; if (m.count >= m.instanceMatrix.count) return;
    if (tint) m.setColorAt(m.count, tint);
    m.setMatrixAt(m.count++, this.m.compose(this.v.set(x, y, z), turn, this.s.set(size, size, size)));
  }
  frame({ g, hide }, t){
    this.g = g; const all = g.rolling, seats = g.seats, panes = g.panes(this.W, this.H); if (this.air) this.air.rotation.y = t * 0.006;
    for (const pool of this.pools) for (const m of Object.values(pool)) m.count = 0;
    for (const o of this.balls.values()) o.visible = false;
    for (const b of all) this._ball(b, t, hide);
    panes.forEach((p, n) => {
      this._camera(n, g.poster ? all[0] : g.balls[seats[n]], p);
      const eye = this.views[n], at = eye.position, look = eye.to, dx = look.x - at.x, dz = look.z - at.z, len = Math.hypot(dx, dz) || 1, [ux, uz] = [dx / len, dz / len], wide = Math.tan(eye.fov * Math.PI / 360) * eye.aspect, me = eye.ball;
      /* what this view sees: not behind it, not far to the side, not too small to matter; and nothing tall between the camera and its own ball */
      const sees = (x, z, h) => { const X = x - at.x, Z = z - at.z, on = X * ux + Z * uz, off = Math.abs(X * uz - Z * ux); return on > -h && on < 10 + h * 27 && off < on * wide * 1.15 + h * 2 + 3 && !(me && h > me.r && on < eye.back * 0.9 && off < me.r + h * 0.55); };
      for (const o of g.things) if (g._there(o) && sees(o.x, o.z, o.h)) this._thing(n, o, t, g);
      for (const o of g.cubes) if (g._there(o) && sees(o.x, o.z, 6)){ const up = ease((g.t - Math.max(o.born, o.gone + BACK)) * 2); this._put(n, 'cube', o.x, 1.9 + Math.sin(t * 3 + o.x) * 0.2, o.z, 3.4 * up, this.q.setFromAxisAngle(UP, t * 1.5)); this._put(n, 'shadow', o.x, 0.05, o.z, 1.2); }
      for (const b of all) if (sees(b.x, b.z, b.r * 3)){
        const off = Math.hypot(b.x - at.x, b.z - at.z); this._put(n, 'shadow', b.x, 0.04, b.z, b.r * 1.25);
        b.stuck.forEach(s => { if (s.h < Math.max(b.r * 0.13, off * 0.03)) return; const k = ease((t - s.at) * 6) * s.h / s.kind.high, d = this.v.copy(s.dir).applyQuaternion(b.spin).multiplyScalar(b.r - Math.min(s.h * 0.2, b.r * 0.2)); this._put(n, s.kind.slot, b.x + d.x, b.r + d.y, b.z + d.z, k * (1 + 0.35 * Math.max(0, 1 - (t - s.at) * 4)), this.q.copy(b.spin).multiply(s.turn)); });
      }
      for (const b of g.bits) if (sees(b.x, b.z, 4)) this._put(n, 'bit', b.x, b.y, b.z, b.size * Math.min(1, (b.life - b.age) * 4), this.q.setFromAxisAngle(this.s.set(0.6, 0.64, 0.48), b.age * 9 + b.life * 40 + b.x), this._tint(b.c));
      for (const m of Object.values(this.pools[n])){ m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    });
  }
  /* a thing lying or walking about: it grows in, falls in a shower, wobbles when bumped, and hops as it walks */
  _thing(n, o, t, g){
    const age = g.t - o.born - (o.fall || 0); if (o.once && age < 0) return;
    const eye = this.views[n], off = Math.hypot(o.x - eye.position.x, o.z - eye.position.z), near = !eye.ball ? 1 : Math.min(1, (10 + o.h * 27 - off) / (1 + o.h * 2)), grown = near * (o.once ? 1 : ease((g.t - Math.max(o.born, o.gone + BACK)) * 2.5)), drop = o.once ? Math.max(0, 1 - age * 1.8) ** 1.5 * (8 + o.h * 5) + Math.abs(Math.sin(age * 9)) * Math.exp(-age * 5) * o.h : 0, hop = o.step ? Math.abs(Math.sin(o.step * 7 + o.phase)) * o.h * 0.07 : 0;
    const wob = o.wob ? Math.sin((g.t - o.wob) * 16) * Math.exp(-(g.t - o.wob) * 4) * 0.16 : 0, tilt = this.r.setFromAxisAngle(this.s.set(Math.cos(o.phase), 0, Math.sin(o.phase)), wob), faces = o.kind.slot === 'base-bear' ? 0 : -Math.PI / 2, slot = o.kind.slot === HOUSE && off > o.h * FAR ? FAR_HOUSE : o.kind.slot;          /* (a bear is made looking at +Z, a dinosaur at +X) */
    this._put(n, slot, o.x, drop + hop - (o.kind.slot.startsWith('pterry-tree') ? o.h * 0.075 : 0), o.z, grown * o.h / o.kind.high, tilt.multiply(this.q.setFromAxisAngle(UP, o.turn + (o.step ? faces : 0)))); this._put(n, 'shadow', o.x, 0.03, o.z, grown * Math.min(o.w * 1.3, o.h) / (1 + drop * 0.1));
  }
  _ball(b, t, hide){
    let o = this.balls.get(b.i);
    if (!o){ o = new THREE.Group(); o.ball = this.ball(b.bear ? strong(CUBS[b.i % 3]) : new THREE.Color(PLAYER_COLORS[b.i])); o.add(o.ball); if (b.bear){ o.cub = this.cub(); o.add(o.cub); } this.world.add(o); this.balls.set(b.i, o); }
    const fat = b.r * (1 + 0.09 * Math.sin(b.pop * 14) * b.pop); o.visible = true; o.position.set(b.x, 0, b.z); o.ball.position.y = b.r; o.ball.quaternion.copy(b.spin); o.ball.scale.setScalar(fat);
    if (o.cub){ const s = cuboOf(b.r), d = b.r + s * 0.4; o.cub.position.set(Math.sin(b.turn) * d, Math.abs(Math.sin(t * 9 + b.i)) * s * 0.08, Math.cos(b.turn) * d); o.cub.rotation.set(-0.15, b.turn + Math.PI, 0); o.cub.scale.setScalar(s * 0.95); o.cub.visible = !hide; }
  }
  /* behind the ball and above it, further off as it grows; without a child, the valley from above */
  _camera(n, b, p){
    const eye = this.views[n], { g } = this, k0 = this.A.pw / this.W; eye.viewport.set(p.x * k0, (this.H - p.y - p.h) * k0, p.w * k0, p.h * k0); eye.aspect = p.w / p.h; eye.ball = b;
    if (!b){ const a = g.idle * 0.05; eye.position.set(Math.sin(a) * 95, 110, Math.cos(a) * 95); eye.to.set(0, 0, 0); eye.fov = 62; eye.back = 0; }
    else {
      const s = cuboOf(b.r), round = g.poster ? 0.75 : 0, a = b.view + round, back = (g.poster ? 0.8 : 1) * (2.6 + b.r * 2.9 + s * 1.3), ahead = g.poster ? 0 : 2 + b.r * 1.6; eye.back = back;
      eye.position.set(b.x + Math.sin(a) * back, 2 + b.r * 1.8 + s * 0.55, b.z + Math.cos(a) * back); eye.to.set(b.x - Math.sin(a) * ahead, b.r * (g.poster ? 0.95 : 0.6), b.z - Math.cos(a) * ahead); eye.fov = eye.aspect < 1 ? 68 : 52;
    }
    eye.lookAt(eye.to); eye.updateProjectionMatrix(); eye.updateMatrixWorld(true);
  }
  _aim(W, H){
    const { g } = this; if (!g || !this.A) return;
    this.camera.cameras = this.views.slice(0, g.panes(W, H).length);
    /* the Cubos push: both arms out in front, on the ball; at the end they cheer */
    const up = g.fin ? 2.75 + 0.25 * Math.sin(g.idle * 10) : 1.35;
    for (const [, k] of this.kids) for (const arm of ['armL', 'armR']) k.R.m[arm].rotation.set(up, 0, 0);
  }
}

/* the whole picture; hide: the Cubos are left out (behind the results) */
export function drawRoll(c, W, H, g, hide = false){
  const view = g.view ||= new RollView(), seats = g.seats, kids = hide ? [] : seats.map(i => {
    const b = g.balls[i], scale = cuboOf(b.r), d = b.r + scale * 0.42, going = !g.fin && (b.run > 0.15 || g.poster);
    return { seat: i, look: crew.lookOf(i), X: b.x + Math.sin(b.turn) * d, Z: b.z + Math.cos(b.turn) * d, scale, turn: b.turn, pose: going ? 'run' : 'stand', lean: 0 };
  });
  view.draw(c, W, H, { t: g.idle, kids, g, hide });
  if (g.poster) return;
  const panes = g.panes(W, H); c.save(); c.fillStyle = color('shade.paper'); const bar = H * 0.012;
  panes.forEach((p, n) => {
    const b = g.balls[seats[n]], move = b && !hide && g.helpFor(b), tall = Math.min(p.w * 0.5, p.h * 0.3); if (!move) return;
    if (b.help?.move !== move) b.help = { move, from: g.idle };
    drawHelper(c, move, p.x + tall * 0.72, p.y + p.h * 0.89, tall, g.idle - b.help.from, { ...crew.lookOf(b.i), side: -Math.sign(g.wantFor(b.i)) || 1 });
  });
  c.fillStyle = color('shade.paper'); if (panes.length > 1) c.fillRect(W / 2 - bar / 2, 0, bar, H); if (panes.length > 2) c.fillRect(0, H / 2 - bar / 2, W, bar);
  c.restore();
}
