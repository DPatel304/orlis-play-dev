/* Bowling Bash in 3D: a lane for each child side by side, the pins, the balls and each child's see-through hand. Every shape but the hand is made in code.
   picture(c, W, H, shown) draws what the game hands it and says whether it could; without WebGL the game draws the flat picture (art.js).
   One camera draws it all. Each lane is slanted sideways so that its own child looks straight down it, as if they had a camera of their own (`slant`). What stands still (the painted place and the
   lanes) is drawn once and kept as the picture behind; only the pins, balls, hands and rails are drawn each frame, the pins of a lane in one go. */
import * as THREE from 'three';
import { color, drawTheme, lerp, newCanvas, PLAYER_COLORS } from '../../../kit/index.js';
import { blobTexture, dprOf, Governor, litMaterial, LOOK, makeCanvas, makeRenderer, model, Parts, shapes, smoothed, webglAvailable } from '../../../kit/3d.js';
import { BALL, GUTTER, HALF, HORIZON, LONG, PIN, rack, startOf, VIEWS } from './lane.js';
import { flat, PLACE } from './art.js';

const PINS = 10, DOTS = 6, FAR = LONG + 1.75, SIDE = HALF + GUTTER, CLEAR = 0.2;      /* (CLEAR: how much of a thing the shiny lane gives back) */
let art = null;

export function picture(c, W, H, shown){
  if (art === false || typeof document === 'undefined') return false;
  if (!art){
    if (!model('hoops-hand')) return false;      /* (still loading: the flat picture until it is here) */
    art = webglAvailable() && new Alley();
    if (!art || !art.renderer) return art = false;
  }
  art.draw(W, H, dprOf(c), shown); c.drawImage(art.canvas, 0, 0, W, H); return true;
}

/* the cover: the ball has just left the hand, seen a little nearer. (Without its hand model it waits: false) */
export function cover(c, W, H){
  const shown = { t: 0, gold: false, kids: [{ i: 0, col: PLAYER_COLORS[0], rails: false, off: 0, pins: rack(), drop: 0, swept: null, aim: null, ball: { x: 0.05, y: BALL, z: 1.7, r: BALL, spun: 0.3 }, hand: { x: 0.28, y: 0.42, z: -0.1, r: BALL, side: 1, full: 0, up: 0.6 } }] }, k = 1.5;
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.translate(W * (1 - k) / 2, H * (0.42 - k * 0.42)); const done = picture(c, W * k, H * k, shown); if (!done) flat(c, W * k, H * k, shown); c.restore();
  return done || !webglAvailable();
}

const PROFILE = [[0, 0], [0.5, 0], [0.62, 0.08], [0.92, 0.26], [1, 0.36], [0.92, 0.48], [0.62, 0.62], [0.42, 0.72], [0.4, 0.78], [0.5, 0.87], [0.48, 0.94], [0.3, 0.99], [0, 1]];
function pinShape(){
  const g = new THREE.LatheGeometry(PROFILE.map(([r, y]) => new THREE.Vector2(r * PIN.r, y * PIN.h)), 14), y = g.attributes.position, a = new Float32Array(y.count * 3), [white, red] = ['earth.snow', 'toy.red'].map(n => new THREE.Color(color(n)));
  for (let i = 0; i < y.count; i++){ const u = y.getY(i) / PIN.h; (u > 0.6 && u < 0.8 ? red : white).toArray(a, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
/* a ball 1 m round its middle, white and grey swirls to be coloured, with three finger holes that show it rolling */
function ballShape(){
  const p = new Parts(); p.add(shapes.sphere(1, 28, 20), 'earth.snow');
  for (const [x, z] of [[-0.2, 0], [0.2, 0], [0, 0.36]]) p.add(shapes.sphere(0.13, 10, 6), 'shade.ink', { x, y: Math.sqrt(1 - x * x - z * z) - 0.06, z });
  const g = p.build(), { position: v, color: k } = g.attributes;
  for (let i = 0; i < v.count; i++) if (k.getX(i) > 0.5 && Math.sin(Math.atan2(v.getZ(i), v.getX(i)) * 3 + v.getY(i) * 4) > 0.35) k.setXYZ(i, 0.62, 0.62, 0.62);
  return g;
}

class Alley {
  constructor(){
    this.canvas = makeCanvas(2, 2); this.renderer = makeRenderer(this.canvas, LOOK); if (!this.renderer) return;
    this.renderer.shadowMap.enabled = false; this.gov = new Governor({ tiers: [{ pr: 1 }, { pr: 0.75 }, { pr: 0.5 }] }); this.last = 0; this.key = '';
    const S = this.scene = new THREE.Scene(), l = LOOK.light, sun = new THREE.DirectionalLight(color('earth.snow'), l.sunI); sun.position.set(-4, 9, 6);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.3, 60); this.lights = [new THREE.HemisphereLight(color('earth.snow'), color('shade.light'), l.hemi), sun]; S.add(...this.lights);
    const lit = litMaterial(LOOK), pin = pinShape(), ball = ballShape(), hand = smoothed(model('hoops-hand')), flatOn = (g) => g.rotateX(-Math.PI / 2), ghost = (m) => Object.assign(m, { transparent: true, opacity: CLEAR, depthWrite: false, side: THREE.DoubleSide });
    const dark = new THREE.MeshBasicMaterial({ map: blobTexture(true), color: color('shade.ink'), transparent: true, opacity: 0.35, depthWrite: false }), blob = flatOn(new THREE.PlaneGeometry(2, 2)), dot = flatOn(new THREE.CircleGeometry(0.055, 16));
    const rail = new THREE.CapsuleGeometry(0.05, FAR - 1, 4, 10).rotateX(Math.PI / 2).translate(0, 0.13, -FAR / 2);
    this.lit = lit; this.glow = new THREE.SpriteMaterial({ map: blobTexture(true), color: color('sky.sunGlow'), transparent: true, opacity: 0.45, depthWrite: false });
    this.lanes = PLAYER_COLORS.map(() => {
      const g = new THREE.Group(), many = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; g.add(m); return m; }, one = (geo, mat, to = g) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; to.add(m); return m; };
      g.matrixAutoUpdate = false; S.add(g);
      const tint = litMaterial(LOOK), skin = Object.assign(litMaterial(LOOK), { transparent: true, opacity: 0.8, side: THREE.DoubleSide });
      const pins = many(pin, lit, PINS * 2), back = many(pin, this.ghostLit ||= ghost(litMaterial(LOOK)), PINS * 2), spots = many(blob, dark, PINS * 2 + 1), dots = many(dot, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }), DOTS);
      back.instanceMatrix = pins.instanceMatrix; back.scale.y = -1; back.renderOrder = -1; spots.renderOrder = 0;
      const b = one(ball, tint), under = one(ball, ghost(litMaterial(LOOK))), palm = new THREE.Group(); under.renderOrder = -1; g.add(palm);
      /* a see-through hand: first only how near it is, then its colour, so a finger never shows through a finger */
      [new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), skin].forEach((m, k) => { one(hand, m, palm).renderOrder = 20 + k; });
      const rails = [-1, 1].map(s => { const m = one(rail, new THREE.MeshBasicMaterial()); m.position.x = s * HALF; return m; });
      return { g, tint, skin, pins, back, spots, dots, b, under, palm, rails, up: 1 };
    });
    this.o = new THREE.Object3D(); this.q = new THREE.Quaternion(); this.axis = new THREE.Vector3(); this.white = new THREE.Color(1, 1, 1); this.golden = new THREE.Color(color('ui.gold')).multiplyScalar(1.25);
  }
  /* each lane slanted so its child looks straight down it; z on a lane is ahead of where the ball is let go */
  slant(W, H, n){
    const V = VIEWS[n - 1], from = startOf(V), cam = this.camera;
    cam.fov = 2 * Math.atan(0.5 / V.lens) * 180 / Math.PI; cam.aspect = W / H; cam.position.set(0, V.eye, 0); cam.setViewOffset(W, H, 0, (0.5 - HORIZON) * H, W, H);
    return Array.from({ length: n }, (_, k) => { const s = ((k + 0.5) / n - 0.5) * W / (V.lens * H); return new THREE.Matrix4().set(1, 0, -s, s * from, 0, 1, 0, 0, 0, 0, 1, -from, 0, 0, 0, 1); });
  }
  /* the painted place, and on it the lanes: boards, arrows, gutters, the rails between them in each child's colour, and the dark end the pins stand in. Drawn once, kept */
  keepStill(W, H, w, h, kids, slants){
    const still = newCanvas(w, h), g = still.getContext('2d'), S = new THREE.Scene(), mats = [], paper = () => Object.assign(new THREE.CanvasTexture(still), { colorSpace: THREE.SRGBColorSpace });
    drawTheme(g, w, h, PLACE.theme, { t: 0 }); S.background = paper();
    kids.forEach(({ col }, k) => {
      const p = new Parts(), mine = new THREE.Color(col), put = (wide, long, name, x, z, y = 0) => p.add(new THREE.PlaneGeometry(wide, long).rotateX(-Math.PI / 2), name, { x, y, z: -z }), from = -3, long = FAR - from;
      put(SIDE * 2 + 0.16, long, mine, 0, (FAR + from) / 2, -0.02); for (const s of [-1, 1]) put(GUTTER, long, PLACE.gutter, s * (HALF + GUTTER / 2), (FAR + from) / 2, -0.01);
      const n = 12, wide = HALF * 2 / n; for (let b = 0; b < n; b++) put(wide, long, new THREE.Color(color(PLACE.boards[b % 2])).lerp(new THREE.Color(color(PLACE.boards[1 - b % 2])), (b * 7 % 5) / 8), -HALF + wide * (b + 0.5), (FAR + from) / 2);
      for (let a = -2; a <= 2; a++) p.add(new THREE.CircleGeometry(0.055, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), PLACE.mark, { x: a * 0.26, y: 0.01, z: -(2.6 - Math.abs(a) * 0.22) });
      put(HALF * 2, 0.04, PLACE.mark, 0, 0.35, 0.01);
      p.add(new THREE.PlaneGeometry(SIDE * 2 + 0.16, 1.05), PLACE.end, { y: 0.52, z: -FAR }); p.add(shapes.rbox(SIDE * 2 + 0.3, 0.17, 0.12, 0.06), mine, { y: 1.1, z: -FAR }); for (const s of [-1, 1]) p.add(shapes.rbox(0.12, 1.1, 0.12, 0.05), mine, { x: s * (SIDE + 0.08), y: 0.55, z: -FAR });
      const m = new THREE.Mesh(p.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); m.matrixAutoUpdate = false; m.matrix.copy(slants[k]); m.frustumCulled = false; S.add(m); mats.push(m);
    });
    this.renderer.render(S, this.camera); g.drawImage(this.canvas, 0, 0);
    this.scene.background?.dispose(); S.background.dispose(); for (const m of mats){ m.geometry.dispose(); m.material.dispose(); }
    this.scene.background = paper();
  }
  /* pin p of a rack as instance n: standing, toppling or lying, `y` over the floor, `size` left of it */
  pin(L, n, p, off, y, size, gold){
    const o = this.o; o.position.set(p.x + off, y + Math.sin(p.tilt) * PIN.r * 0.9, -p.z); o.quaternion.setFromAxisAngle(this.axis.set(-p.az, 0, -p.ax), p.tilt); o.scale.setScalar(Math.max(0.001, size)); o.updateMatrix(); L.pins.setMatrixAt(n, o.matrix);
    L.pins.setColorAt(n, gold ? this.golden : this.white);
    const a = Math.sin(p.tilt) * PIN.h * 0.45; this.lay(L.spots, n, p.x + off + p.ax * a, p.z + p.az * a, size * PIN.r * 1.7 * (y > 0.05 ? 0.7 : 1));
  }
  lay(m, n, x, z, size){ const o = this.o; o.position.set(x, 0.012, -z); o.rotation.set(0, 0, 0); o.scale.set(size, 1, size); o.updateMatrix(); m.setMatrixAt(n, o.matrix); }
  draw(W, H, dpr, { t, gold, kids }){
    const now = performance.now(); this.gov.frame(now - this.last); this.last = now;
    const s = Math.min(dpr, 1920 / W) * this.gov.cfg.pr, w = Math.round(W * s), h = Math.round(H * s), key = [w, h, W, H, ...kids.map(k => k.i + k.col)].join();
    if (key !== this.key){ this.key = key; this.renderer.setSize(w, h, false); const slants = this.slant(W, H, kids.length); this.lanes.forEach(L => { L.g.visible = false; }); kids.forEach((k, n) => { const L = this.lanes[n]; L.g.visible = true; L.g.matrix.copy(slants[n]); L.tint.color.set(k.col); L.under.material.color.set(k.col); L.skin.color.set(k.col); L.dots.material.color.set(k.col); L.rails.forEach(r => r.material.color.set(k.col)); }); this.keepStill(W, H, w, h, kids, slants); }
    kids.forEach((k, n) => this.lane(this.lanes[n], k, gold, t));
    this.renderer.render(this.scene, this.camera);
  }
  lane(L, { rails, off, pins, drop, swept, ball, hand, aim }, gold, t){
    let n = 0; for (const p of pins) this.pin(L, n++, p, off, drop * drop * 1.6, 1, gold);
    if (swept) for (const p of swept.pins) this.pin(L, n++, p, swept.off, 0, 1 - swept.u, gold);
    const b = ball || hand && hand.full > 0 && hand; L.b.visible = L.under.visible = !!b;
    if (b){
      const size = b.r * (ball ? 1 : hand.full); L.b.position.set(b.x, b.y, -b.z); L.b.scale.setScalar(size); L.b.rotation.set(ball ? 0.7 - ball.spun : 0.7 - hand.up, 0, 0);
      L.under.position.set(b.x, -b.y, -b.z); L.under.scale.set(size, -size, size); L.under.rotation.set(-L.b.rotation.x, 0, 0); L.under.visible = b.y > 0 && b.z < FAR - 0.3; this.lay(L.spots, n, b.x, b.z, b.y > 0 ? size * 1.15 : 0.001);
    }
    L.pins.count = L.back.count = n; L.spots.count = n + !!b; L.pins.instanceMatrix.needsUpdate = L.spots.instanceMatrix.needsUpdate = L.pins.instanceColor.needsUpdate = true;
    L.palm.visible = !!hand;
    if (hand){ const { x, y, z, side, up } = hand, r = Math.min(hand.r, 0.27); L.palm.position.set(x, y - (hand.r - r) * 0.8, (hand.r - r) * 0.6 - z); L.palm.scale.set(side * r, r, r); L.palm.rotation.set(0.5 - up * 0.5, side * -1.15, side * 0.2); }
    L.dots.visible = !!aim; if (aim){ for (let d = 0; d < DOTS; d++){ const u = ((d + t * 1.5 % 1) / DOTS) * 0.8 + 0.08; this.lay(L.dots, d, lerp(aim.from, aim.to, u), u * LONG, 1 - u * 0.3); } L.dots.instanceMatrix.needsUpdate = true; }
    L.up = lerp(L.up, +rails, 0.12); L.rails.forEach(r => { r.visible = L.up > 0.02; r.position.y = (L.up - 1) * 0.25; r.scale.y = Math.max(0.01, L.up); });
  }
}
