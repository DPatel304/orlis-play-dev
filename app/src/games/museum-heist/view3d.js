/* Museum Heist on Skates in 3D: the long hall, the two Cubos on skates with the vase between them, what stands in the way, the guard and the getaway van.
   picture(c, W, H, game) draws the game as it is and gives back view(X, Y, Z), where a point of the hall is on the screen; null with no WebGL (art.js then draws a flat one).
   The pair is at z = 0 and the hall comes towards us: a thing `at` metres down the course is at z = game.z - at. The renderer, the polish and the light are the kit's (Board3D).
   The creatures and exhibits are the asset library's models; the vase, the skates and the building are simple shapes in palette colours. */
import { lookOf } from './art.js';
import { awaySign, clamp, color, drawPic, fxState, lerp, newCanvas, pic, PLAYER_COLORS, unseen } from '../../../kit/index.js';
import { blobTexture, Board3D, buildCharacter, disposeCharacter, faceted, litMaterial, LOOK, lookKey, LP, model, poseCharacter, PROPORTIONS, smoothed, strong } from '../../../kit/3d.js';
import * as THREE from 'three';
import { CRACKS, FALL, LEN, LOOK as LOOKS, spots, WARN } from './heist.js';

const HALF = 5.2, TALL = 5.6, SEG = 12, SEGS = 9, APART = 0.62, FEET = 0.1, VAN = 9;      /* the hall's half width and height, a stretch of it and how many are drawn; how far each skater is from the middle, and how high skates lift them, and how far outside the van waits */
const SHOWN = ['pterry-trike', 'base-gem', 'base-bell', 'pterry-longneck', 'base-boat', 'base-drum'], SHOW = 4.45;      /* the exhibits, and how far from the middle they stand */
const PAINTINGS = [['sky.bright', 'boat'], ['touch.sunflower', 'pear'], ['sea.sunlit', 'star'], ['meadow.haze', 'bluebird-up'], ['earth.peach', 'cherries'], ['shade.light', 'gem']];
/* the museum's colours */
const HALL = { wall: 'dino.plate', dado: 'night.sky', carpet: 'toy.red', tiles: ['sky.mid', 'sea.far'], stone: 'sky.bright', roof: 'sea.shade', fog: 'night.sky', out: 'night.sky', grass: 'meadow.shade', sun: 'sky.low', light: 0.85 };
let hall = null, broken = false;

export function picture(c, W, H, game){
  if (broken || typeof document === 'undefined') return null;
  hall ||= new Hall();
  if (!hall.draw(c, W, H, { t: game.idle, game })){ broken = hall.broken; return null; }
  if (!fxState.hidePlayers) game.pair.forEach((seat, k) => { if (unseen(seat)) awaySign(c, ...hall.P(game.x + (k ? APART : -APART), 0, 1.4), H * 0.06, PLAYER_COLORS[seat]); });      /* (0279) */
  return (X, Y, Z) => hall.P(X, Z, Y);
}

const lp = (f) => { const p = new LP(LOOK); f(p); return p.build(); };
/* the vase, turned from a profile: white, with a blue band and a gold lip. 0.62 tall, its middle at 0 */
const PROFILE = [[0.12, -0.31], [0.13, -0.27], [0.22, -0.12], [0.25, 0.02], [0.21, 0.13], [0.1, 0.21], [0.09, 0.25], [0.15, 0.31]];
const vaseGeo = () => lp(p => PROFILE.slice(1).forEach(([r, y], i) => {
  const [r0, y0] = PROFILE[i]; p.add(new THREE.LatheGeometry([new THREE.Vector2(r0, y0), new THREE.Vector2(r, y)], 24), strong(i === 2 ? 'dino.plate' : i === 6 ? 'ui.gold' : i === 4 ? 'dino.iris' : 'earth.snow'));
}));
/* crack n: a dark zigzag down the side we see */
const crackGeo = (n) => {
  const a0 = [0.1, 0.9, -0.7, 0.5, -0.25, -1.1][n], pts = [0, 1, 2, 3, 4].map(k => { const y = 0.12 - k * 0.07 - (n % 2) * 0.02, r = lerp(0.21, 0.25, clamp((0.13 - y) / 0.11, 0, 1)) - Math.max(0, -y) * 0.22 + 0.012, a = a0 + (k % 2 ? 0.16 : -0.1); return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 12, 0.011, 4);
};

/* a library model, with normals worked out for the ones saved without */
const made = {}, shape = (slot) => made[slot] ||= faceted(model(slot).clone());

class Hall extends Board3D {
  land(world){
    const { scene, sun, hemi } = this.A, lit = this.lit = litMaterial(LOOK), mesh = (g, m = lit) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
    this.mesh = mesh; this.put = (o) => { world.add(o); return o; };
    scene.fog = new THREE.Fog(strong(HALL.fog), 40, 95); scene.background = strong(HALL.out); sun.position.set(-9, 22, 12); sun.intensity *= HALL.light; sun.color.copy(strong(HALL.sun)); hemi.groundColor.copy(strong(HALL.sun)); hemi.intensity *= HALL.light * 1.1;
    /* (the hall fills most of the picture: matt paint with the kit's same soft light, and a touch of sky on it; the shiny kind takes half as long again to draw) */
    const matt = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: strong('earth.snow'), emissiveIntensity: 0.03 }); matt.onBeforeCompile = lit.onBeforeCompile; matt.customProgramCacheKey = lit.customProgramCacheKey;
    /* one stretch of the hall, repeated: a red carpet on a checkered floor, warm walls with a dark dado, columns, a beam over the top and a skylight */
    const stretch = lp(p => {
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) for (const k of [0, 1]) p.add(new THREE.BoxGeometry(1, 0.1, 2), strong(HALL.tiles[(i + k + (s > 0)) % 2]), { x: s * (3.7 + k), y: -0.05, z: -1 - i * 2 });
      p.add(new THREE.BoxGeometry(6.4, 0.1, SEG), strong(HALL.carpet), { y: -0.05, z: -SEG / 2 });
      for (const s of [-1, 1]){
        p.add(new THREE.BoxGeometry(0.16, 0.12, SEG), strong('ui.gold'), { x: s * 3.12, y: -0.05, z: -SEG / 2 });
        p.add(new THREE.BoxGeometry(0.4, TALL, SEG), strong(HALL.wall), { x: s * (HALF + 0.2), y: TALL / 2, z: -SEG / 2 });
        p.add(new THREE.BoxGeometry(0.5, 1.1, SEG), strong(HALL.dado), { x: s * (HALF + 0.17), y: 0.55, z: -SEG / 2 });
        p.add(new THREE.BoxGeometry(0.6, 0.12, SEG), strong('ui.gold'), { x: s * (HALF + 0.15), y: 1.14, z: -SEG / 2 });
        p.cy(0.38, 0.42, TALL, HALL.stone, { x: s * (HALF - 0.1), y: TALL / 2 }); p.rb(1.1, 0.35, 1.1, 'ui.gold', { x: s * (HALF - 0.1), y: 0.17 }); p.rb(1.1, 0.35, 1.1, 'ui.gold', { x: s * (HALF - 0.1), y: TALL - 0.2 });
        p.add(new THREE.BoxGeometry(HALF - 1.6, 0.2, SEG), strong(HALL.roof), { x: s * (HALF + 1.6) / 2, y: TALL + 0.1, z: -SEG / 2 });
      }
      p.rb(HALF * 2, 0.5, 0.7, HALL.stone, { y: TALL - 0.1 });
    });
    this.stretches = this.put(new THREE.InstancedMesh(stretch, matt, SEGS)); this.stretches.receiveShadow = true; this.stretches.frustumCulled = false;
    /* gold frames with the library's painted pieces in them, two to a stretch, and an exhibit on a plinth under each */
    const frame = lp(p => { for (const s of [-1, 1]){ p.rb(0.16, 0.16, 2.6, 'ui.gold', { y: s * 0.95 }); p.rb(0.16, 2.06, 0.16, 'ui.gold', { z: s * 1.25 }); } });
    this.oils = PAINTINGS.map(([back, piece]) => {
      const map = new THREE.CanvasTexture(newCanvas(256, 192)); map.colorSpace = THREE.SRGBColorSpace; return Object.assign(new THREE.MeshLambertMaterial({ map }), { back, piece });
    });
    const oil = new THREE.PlaneGeometry(2.4, 1.85), stand = this.plinth = lp(p => { p.rb(1, 0.8, 1, 'earth.snow', { y: 0.4 }); p.rb(1.16, 0.14, 1.16, 'ui.gold', { y: 0.8 }); });
    /* the frames and plinths, as the hall: one stretch of them, repeated with it */
    const trim = lp(p => { for (const s of [-1, 1]){ p.append(frame, { x: s * (HALF - 0.06), y: 3, z: -SEG / 2 }); p.append(stand, { x: s * SHOW, z: 4 - SEG / 2 }); } }); frame.dispose();
    this.trim = this.put(new THREE.InstancedMesh(trim, lit, SEGS)); this.trim.instanceMatrix = this.stretches.instanceMatrix; this.trim.castShadow = this.trim.receiveShadow = true; this.trim.frustumCulled = false;
    this.walls = Array.from({ length: SEGS * 2 }, (_, n) => {
      const s = n % 2 ? 1 : -1, g = this.put(new THREE.Group()), o = new THREE.Mesh(oil), e = new THREE.Group();
      o.position.set(s * (HALF - 0.03), 3, 0); o.rotation.y = -s * Math.PI / 2; e.position.set(s * SHOW, 0.87, 4); e.rotation.y = -s * 0.5; g.add(o, e);
      return Object.assign(g, { oil: o, exhibit: e });
    });
    /* outside: grass and the sky behind the last arch */
    this.lawn = this.put(new THREE.Mesh(new THREE.PlaneGeometry(200, 90).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: strong(HALL.grass) }))); this.lawn.position.y = -0.12;
    this.gate = this.put(mesh(lp(p => { for (const s of [-1, 1]) p.rb(2.2, TALL + 1, 1, HALL.stone, { x: s * (HALF - 0.4), y: TALL / 2 }); p.rb(HALF * 2 + 1.6, 1.6, 1, HALL.stone, { y: TALL }); p.rb(HALF * 2 + 2, 0.4, 1.3, 'ui.gold', { y: TALL + 0.9 }); })));
    this.van = this.put(this._van());
    this.things = this.put(new THREE.Group()); this.made = null; this.exhibits = 0;
    /* the vase, its cracks and its shadow */
    this.vase = this.put(new THREE.Group()); this.vase.add(mesh(smoothed(vaseGeo()))); this.vase.children[0].material = lit;
    const dark = new THREE.MeshBasicMaterial({ color: strong('shade.ink') });
    this.cracks = Array.from({ length: CRACKS }, (_, n) => { const m = new THREE.Mesh(crackGeo(n), dark); this.vase.add(m); return m; });
    const blob = new THREE.MeshBasicMaterial({ map: blobTexture(true), color: strong('shade.shadow'), transparent: true, opacity: 0.4, depthWrite: false });
    this.under = this.put(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blob)); this.under.position.y = 0.02;
    /* skates, a statue's stone, and the little block a statue rolls on */
    this.skateGeo = lp(p => { p.rb(0.24, 0.05, 0.34, 'toy.red', { y: 0.075 }, 0.02); for (const [x, z] of [[-0.07, -0.1], [0.07, -0.1], [-0.07, 0.1], [0.07, 0.1]]) p.cy(0.045, 0.045, 0.05, 'toy.yellow', { x, y: 0.035, z, rz: Math.PI / 2 }); });
    this.stone = new THREE.MeshStandardMaterial({ color: strong('toy.steel'), roughness: 0.75 });
    this.block = lp(p => { p.rb(0.8, 0.22, 0.8, 'earth.snow', { y: 0.12 }); p.rb(0.9, 0.06, 0.9, 'ui.gold', { y: 0.23 }); });
    this.two = [null, null]; this.slabs = [0, 1].map(() => this.put(mesh(this.block)));
    /* the guard: a bear in a cap, with a torch */
    this.guard = this.put(new THREE.Group()); this.cap = mesh(lp(p => { p.cy(0.36, 0.33, 0.2, 'dino.plate', { y: 0.1 }); p.rb(0.6, 0.05, 0.34, 'shade.ink', { y: 0.02, z: 0.32 }); p.sp(0.07, 'ui.gold', { y: 0.12, z: 0.35 }); }));
    this.beamMat = new THREE.MeshBasicMaterial({ color: strong('sky.sunGlow'), transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
    this.torch = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1, 24, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), this.beamMat);      /* (its point at the hand, its mouth a metre along +z: scaled to reach) */
    this.put(this.torch);
  }
  /* the getaway van's back, its doors open */
  _van(){
    return this.mesh(lp(p => {
      p.rb(3.2, 0.25, 4, 'shade.ink', { y: 0.55, z: -2 }); p.rb(3.2, 0.25, 4, 'toy.orange', { y: 3.1, z: -2 }); p.rb(3.2, 2.6, 0.2, 'shade.ink', { y: 1.8, z: -3.9 });
      for (const s of [-1, 1]){ p.rb(0.2, 2.7, 4, 'toy.orange', { x: s * 1.5, y: 1.8, z: -2 }); p.rb(1.5, 2.5, 0.14, 'toy.orange', { x: s * 2.2, y: 1.8, z: 0.45, ry: s * -0.7 }); p.cy(0.5, 0.5, 0.4, 'shade.ink', { x: s * 1.45, y: 0.45, z: -1, rz: Math.PI / 2 }); p.rb(0.3, 0.3, 0.1, 'toy.red', { x: s * 1.45, y: 0.85, z: 0.03 }); }
    }));
  }

  _aim(W, H){
    const cam = this.camera, x = this.g ? this.g.x : 0; cam.aspect = W / H; cam.fov = 46; cam.updateProjectionMatrix();
    cam.position.set(x * 0.55, 2.7, 4.9); cam.lookAt(x * 0.7, 1.05, -4); cam.updateMatrixWorld(true);
  }

  /* ---------- what stands in the way ---------- */
  _thing(o){
    const g = new THREE.Group(), add = (geo, x = 0, y = 0, z = 0, k = 1) => { const m = this.mesh(geo); m.position.set(x, y, z); m.scale.setScalar(k); g.add(m); return m; };
    if (o.kind === 'gate') for (const x of spots(o)){ add(this.plinth, x); add(this.vase.children[0].geometry, x, 1.35, 0, 1.6); }
    if (o.kind === 'beam'){
      add(this.posts ||= lp(p => { for (const s of [-1, 1]){ p.rb(0.34, 1.5, 0.34, 'toy.steel', { x: s * 3.6, y: 0.75 }); p.sp(0.2, 'toy.red', { x: s * 3.6, y: 1.55 }); } }));
      this.ray ||= new THREE.MeshBasicMaterial({ color: strong('toy.red') }); this.halo ||= new THREE.MeshBasicMaterial({ color: strong('toy.red'), transparent: true, opacity: 0.25, depthWrite: false });
      for (const y of [0.92, 1.25]) for (const [r, m] of [[0.035, this.ray], [0.1, this.halo]]){ const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 7.2, 8).rotateZ(Math.PI / 2), m); b.position.y = y; g.add(b); }
    }
    if (o.kind === 'puddle') for (const x of spots(o)){ add(shape('base-puddle'), x, 0.02, 0, 1.1); add(shape('base-cone'), x + 0.7, 0, -0.6, 0.8); }
    if (o.kind === 'bear') add(this._sized('base-bear', 2.3), 0, 0.62).rotation.set(0, 0, Math.PI / 2 - 0.12);
    if (o.kind === 'egg') g.egg = add(this._sized('base-egg', 1.7), 0, 0.85);
    return g;
  }
  /* each painting is hung when its picture has come */
  _paint({ map, back, piece }){
    const g = map.image.getContext('2d'); g.fillStyle = color(back); g.fillRect(0, 0, 256, 192); g.fillStyle = color(back, 'shade'); g.fillRect(0, 140, 256, 52); drawPic(g, piece, 128, 96, 140); map.needsUpdate = true;
  }
  /* a model with its middle at 0 and `size` tall */
  _sized(slot, size){
    this.sizes ||= {}; return this.sizes[slot] ||= (() => { const g = shape(slot).clone(); g.computeBoundingBox(); const b = g.boundingBox, k = size / (b.max.y - b.min.y), m = b.getCenter(new THREE.Vector3()); return g.translate(-m.x, -m.y, -m.z).scale(k, k, k); })();
  }
  stand(){
    if (![...SHOWN, 'base-bear', 'base-egg', 'base-puddle', 'base-cone'].map(model).every(Boolean)) return false;
    this.walls.forEach((w, n) => { const e = this.mesh(this._sized(SHOWN[n % SHOWN.length], 1.1)); e.position.y = 0.55; w.exhibit.add(e); });
    const bear = this.mesh(this._sized('base-bear', 2.4)); bear.position.y = 1.2; this.cap.position.set(0, 2.24, 0.02); this.cap.scale.setScalar(1.25); this.guard.add(bear, this.cap);
    return true;
  }

  /* ---------- a frame ---------- */
  frame({ game: g }, t, dt){
    this.g = g; const M = this.M ||= new THREE.Matrix4(), z = g.z;
    const first = Math.floor(z / SEG) - 1, at = (n) => z - n * SEG, there = (n) => n * SEG < LEN;
    for (let i = 0; i < SEGS; i++){ const n = first + i; this.stretches.setMatrixAt(i, M.makeTranslation(0, there(n) ? 0 : -50, at(n))); }
    this.stretches.instanceMatrix.needsUpdate = true;
    this.walls.forEach((w, k) => { const n = first + (k >> 1); w.visible = there(n); w.position.z = at(n) - SEG / 2; w.oil.material = this.oils[((n * 2 + k % 2) % 6 + 6) % 6]; });
    this.gate.position.z = z - LEN; this.gate.visible = z < LEN + 3; this.lawn.position.z = z - LEN - 45.3;
    this.van.position.z = Math.min(z - LEN - VAN, 2.2); this.van.visible = z > LEN - 90;
    if (this.made !== g.items){ this.things.clear(); this.made = g.items; this.list = g.items.map(o => { const m = this._thing(o); this.things.add(m); return m; }); }
    this.list.forEach((m, n) => {
      const o = g.items[n], d = o.at - z; m.visible = d < 75 && d > -6; m.position.z = -d;
      if (m.egg){ const x = spots(o, d)[0]; m.egg.position.x = x; m.egg.rotation.z = -x / 0.85; }
      if (o.kind === 'bear') m.scale.setScalar(1 + 0.03 * Math.sin(t * 2));
      if (o.kind === 'beam') m.children.slice(1).forEach(b => { b.visible = d > 0 || !o.hit; });
    });
    for (const o of this.oils) if (!o.hung && pic(o.piece)){ o.hung = true; this._paint(o); }
    this._pair(g, t, dt); this._guard(g, t);
  }
  _pair(g, t, dt){
    const ride = clamp(g.z - LEN - VAN + 1, 0, 1) * 0.62, roll = g.phase === 'next' ? 0 : 1;
    for (const k of [0, 1]){
      const s = g.skater3(k), side = k ? 1 : -1, look = lookOf(s.seat), key = lookKey(look);
      let b = this.two[k];
      if (!b || b.key !== key){ if (b) disposeCharacter(b); b = this.two[k] = buildCharacter(LOOK, look); this.put(b.root); b.skates = ['legL', 'legR'].map(n => { const m = this.mesh(this.skateGeo); m.position.y = -PROPORTIONS.leg.len - 0.1; b.m[n].add(m); return m; }); }
      const X = g.x + side * APART, air = FEET + (s.hop < 1 ? Math.sin(Math.PI * s.hop) * 0.55 : 0) + ride, pose = s.duck ? 'crouch' : s.cheer ? 'cheer' : 'stand';
      poseCharacter(b, LOOK, { X, Z: 0, t: s.duck ? 0.6 : t + k, pose, air, turn: g.poster ? Math.PI : side * (s.flail ? 0.25 : 0.75) }, dt); b.root.visible = !fxState.hidePlayers;      /* (behind the results they are on the stands; the cover shows their faces) */
      const { armL, armR, legL, legR } = b.m, stride = s.statue || s.flail || s.duck ? 0 : Math.sin(t * 5 + k * 0.4) * 0.45 * roll;
      legL.rotation.x += stride; legR.rotation.x -= stride; b.root.rotation.z = -clamp(g.vx * 0.05, -0.28, 0.28);
      if (s.flail){ armL.rotation.set(0, 0, -2.2 + Math.sin(t * 17 + k) * 0.8); armR.rotation.set(0, 0, 2.2 + Math.cos(t * 15 + k) * 0.8); legL.rotation.x = Math.sin(t * 19) * 0.4; legR.rotation.x = -Math.sin(t * 19) * 0.4; b.root.rotation.z += Math.sin(t * 9 + k * 2) * 0.12; }
      else if (!s.cheer || k) for (const a of [armL, armR]) a.rotation.set(1.45, 0, 0);      /* (both hands on the vase) */
      else for (const a of [armL, armR]) a.rotation.x = 0;
      b.root.traverse(o => { if (o.isMesh){ o.material = s.statue && o !== b.skates[0] && o !== b.skates[1] ? this.stone : this.lit; } });
      this.slabs[k].visible = s.statue; this.slabs[k].position.set(X, 0, 0); if (s.statue) b.root.position.y += 0.2;
    }
    /* the vase: between their hands, tipping as they lean apart; in the air, from over one to over the other and back, and down on something soft when they are too slow */
    const v = this.vase, d = g.drop; let y = 0.62 + ride + (g.statues ? 0.2 : 0);
    if (g.skater3(0).duck && g.skater3(1).duck) y -= 0.22;
    if (d){
      const u = d.t / 0.7, n = Math.floor(u), f = u - n, s = n % 2 ? 1 : -1, last = clamp((d.fall - FALL) / 0.45 + 1, 0, 1);
      v.position.set(g.x + lerp(-s, s, f) * 0.45, lerp(1.45 + Math.sin(Math.PI * f) * 0.75, 0.35, last * last), 0.1); v.rotation.set(Math.sin(d.t * 5) * (g.poster ? 0.1 : 0.5), 0, Math.sin(d.t * 7) * 0.7);
    } else { v.position.lerp(new THREE.Vector3(g.x, y, -0.3), 1 - Math.exp(-dt * 16)); v.position.x = lerp(v.position.x, g.x, 0.6); v.rotation.set(0, 0, (g.skater3(0).lean - g.skater3(1).lean) * -0.25 * (g.tug > 0 ? 1.6 : 0.6)); }
    this.cracks.forEach((m, n) => { m.visible = n < g.cracks; });
    this.under.position.set(v.position.x, 0.02, v.position.z); this.under.scale.setScalar(2.4);
  }
  _guard(g, t){
    const q = g.guard, G = this.guard; G.visible = this.torch.visible = !!q && q.z - g.z > -3; if (!G.visible) return;
    /* out of the side, round to face them, and off again */
    const come = clamp(q.t / 0.5, 0, 1), go = clamp((q.t - WARN - LOOKS) / 0.8, 0, 1), turn = clamp((q.t - 0.5) / (WARN - 0.6), 0, 1), Z = g.z - q.z;
    G.position.set(q.side * lerp(6.5, 3.5, come * (1 - go)), Math.abs(Math.sin(q.t * 9)) * 0.12 * (come < 1 || go > 0 ? 1 : 0), Z);
    const to = Math.atan2(g.x - G.position.x, -Z); G.rotation.y = lerp(to + Math.PI * 0.9, to, turn);
    this.torch.visible = turn > 0.6 && !go && !g.poster; this.torch.position.set(G.position.x, 1.1, Z); this.torch.lookAt(g.x + Math.sin(t * 3) * 0.5, 0.6, 0);
    const far = Math.hypot(g.x - G.position.x, Z); this.torch.scale.set(1, 1, Math.max(1, far)); this.beamMat.opacity = q.caught ? 0.6 : 0.38;
  }
}
