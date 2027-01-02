/* Bowling Bash in 3D: the lane, ten giant pins, the balls, a Cubo for each child, and a bear and a squirrel who watch. The pins, balls and lane are shapes made in code; the animals are the library's.
   picture(c, W, H, shown) draws what the game hands it and says whether it could; without WebGL the game draws the flat picture (art.js).
   The land goes with the lane: trees, leaf piles and stumps stand along both sides all the way (painted pictures on boards that face us), and only the sky and the farthest hills stay where they are. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { alpha, clamp, color, crew, lerp, newCanvas, pic, PLAYER_COLORS, recoloured, tinted } from '../../../kit/index.js';
import { buildCharacter, disposeCharacter, dprOf, Governor, litMaterial, LOOK, lookKey, makeCanvas, makeRenderer, model, poseCharacter, show3D, smoothed, webglAvailable } from '../../../kit/3d.js';
import { END, HALF, HORIZON, LENS, LINE, PIN, STOP, tremble } from './lane.js';
import { flat, hills } from './art.js';

const TALL = 1.12, MANY = 24, FAR = 160, GIVES = 0.13;      /* a Cubo's height, the most pins at once, how far the hills hang, how much of a thing the boards give back */
const WATCH = [['base-bear', -6.6, 12.4, 1.45, 0.4, -0.1], ['base-squirrel', 8.4, 12.4, 1.2, Math.PI - 0.3, -0.12]];      /* [model, x, z, size, turn, y] */
/* what stands along the lane: [picture, how high (m), how far from the middle, the first one, the next one after, its colour] */
const ALONG = [['autumn-tree', 5.6, 7.4, 12, 17], ['autumn-tree-wide', 4.6, 12.5, 15, 15], ['autumn-tree', 6.4, 20, 20, 19], ['leaf-pile', 0.95, 8.8, 8.5, 16, 'touch.tangerine'], ['leaf-pile', 0.7, 11, 17, 21, 'touch.cherry'], ['stump', 0.8, 6.3, 20, 29]], LAST = 100;
let art = null;

export function picture(c, W, H, shown){
  if (art === false || typeof document === 'undefined') return false;
  if (!art){
    if (!WATCH.every(w => model(w[0])) || !ALONG.every(a => pic(a[0]))) return false;      /* (still loading: the flat picture until they are here) */
    art = webglAvailable() && new Alley(); if (!art || !art.renderer) return art = false;
  }
  art.draw(W, H, dprOf(c), shown); show3D(c, art.canvas, W, H); return true;
}

const shiny = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, ...o }), tone = (name) => new THREE.Color(color(name));
const paper2D = (w, h, draw) => { const cv = newCanvas(w, h); draw(cv.getContext('2d'), w, h); return Object.assign(new THREE.CanvasTexture(cv), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 }); };

/* a pin, its middle at 0: white, with two red stripes round its neck */
const OUTLINE = [[0, 0], [0.62, 0], [0.72, 0.03], [0.9, 0.13], [1, 0.27], [0.99, 0.36], [0.86, 0.48], [0.6, 0.61], [0.44, 0.7], [0.42, 0.745], [0.5, 0.82], [0.56, 0.885], [0.52, 0.945], [0.36, 0.985], [0, 1]];
const STRIPES = [[0.625, 0.675], [0.72, 0.77]];
function pinShape(){
  const fine = new THREE.SplineCurve(OUTLINE.map(([r, y]) => new THREE.Vector2(Math.max(0, r) * PIN.r, y))).getPoints(480), edges = STRIPES.flat();
  const line = fine.filter((p, k) => k % 20 === 0 || edges.some(e => (p.y - e) * ((fine[k + 1]?.y ?? 9) - e) <= 0 || (p.y - e) * ((fine[k - 1]?.y ?? -9) - e) <= 0)).map(p => new THREE.Vector2(Math.max(0, p.x), p.y * PIN.h - PIN.mid));      /* (a point on each side of a stripe's edge, so it is sharp) */
  const g = new THREE.LatheGeometry(line, 16), y = g.attributes.position, tint = new Float32Array(y.count * 3), white = tone('earth.snow'), red = tone('toy.red');
  for (let i = 0; i < y.count; i++){ const u = (y.getY(i) + PIN.mid) / PIN.h; (STRIPES.some(([from, to]) => u > from && u < to) ? red : white).toArray(tint, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(tint, 3)); return g;
}
/* a ball's skin: swirls lighter and darker than the child's colour, and three finger holes */
const skin = (col) => paper2D(512, 256, (g, w, h) => {
  const mix = (to, k) => '#' + new THREE.Color(col).lerp(tone(to), k).getHexString(); g.fillStyle = col; g.fillRect(0, 0, w, h); g.filter = 'blur(2.5px)';
  for (let i = 0; i < 9; i++){ g.strokeStyle = i % 2 ? mix('earth.snow', 0.45) : mix('shade.ink', 0.14); g.lineWidth = 8 + i * 13 % 26 / 2; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, 14 + i * 28 + Math.sin(x / w * Math.PI * 4 + i) * 15); g.stroke(); }
  g.filter = 'none'; g.fillStyle = color('shade.ink'); for (const [x, y] of [[0.22, 0.46], [0.28, 0.46], [0.25, 0.57]]){ g.beginPath(); g.ellipse(x * w, y * h, 9, 9, 0, 0, 7); g.fill(); }
});
const boards = () => paper2D(1024, 2048, (g, w, h) => {
  const n = 14, wide = w / n, tones = [alpha('touch.tangerine', 0.22), alpha('touch.tangerine', 0.42), alpha('zone.bedSpill', 0.18), alpha('touch.tangerine', 0.1)];
  for (let i = 0; i < n; i++) for (let k = -1; k < 5; k++){
    const y = (k + i * 0.37 % 1) * h / 4; for (const tint of [color('beach.beak'), tones[(i * 7 + k * 5 + 20) % 4]]){ g.fillStyle = tint; g.fillRect(i * wide, y, wide, h / 4); } g.strokeStyle = alpha('toy.teddyDeep', 0.16); g.lineWidth = 2;
    for (let q = 0; q < 3; q++){ const x = (i + 0.2 + q * 0.28) * wide; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 8, y + h / 13, x - 8, y + h / 6, x + 3, y + h / 4); g.stroke(); }
    g.fillStyle = alpha('fur.brown', 0.45); g.fillRect(i * wide, y, wide, 3); g.fillRect(i * wide - 1.5, 0, 3, h);
  }
});
/* the ground: soft patches of light and dark, and fallen leaves */
const land = () => paper2D(1024, 1024, (g, w) => {
  g.fillStyle = color('zone.rugBoard'); g.fillRect(0, 0, w, w); const at = (n, k) => (n * k) % 1 * w;
  for (let n = 1; n <= 26; n++) for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]){ g.fillStyle = n % 2 ? alpha('zone.bedSpill', 0.3) : alpha('autumn.amber', 0.2); g.beginPath(); g.ellipse(at(n, 0.618) + dx, at(n, 0.755) + dy, 90 + n * 37 % 120, 40 + n * 23 % 50, 0, 0, 7); g.fill(); }
  for (let n = 1; n <= 46; n++){ const im = tinted('leaf', color(n % 3 ? 'autumn.rust' : 'ui.gold')); if (!im) break; g.save(); g.globalAlpha = 0.75; g.translate(40 + at(n, 0.618) * 0.92, 40 + at(n, 0.41) * 0.92); g.rotate(n); g.drawImage(im, -8, -8, 16, 16); g.restore(); }
});
/* the flash behind the pins: a soft glow and a fan of rays */
const flash = () => paper2D(512, 512, (g, w) => {
  const m = w / 2, glow = (r, list) => { const k = g.createRadialGradient(m, m, 0, m, m, r); list.forEach(([at, c]) => k.addColorStop(at, c)); return k; };
  g.fillStyle = glow(m * 0.8, [[0, color('sky.sun')], [0.4, alpha('zone.bedSpill', 0.5)], [1, alpha('zone.bedSpill', 0)]]); g.fillRect(0, 0, w, w); g.fillStyle = glow(m, [[0.1, alpha('earth.snow', 0.85)], [1, alpha('earth.snow', 0)]]);
  for (let k = 0; k < 14; k++){ const a = k / 14 * Math.PI * 2 + 0.12, d = k % 2 ? 0.05 : 0.085, r = m * (k % 2 ? 0.76 : 1); g.beginPath(); g.moveTo(m, m); g.lineTo(m + Math.cos(a - d) * r, m + Math.sin(a - d) * r); g.lineTo(m + Math.cos(a + d) * r, m + Math.sin(a + d) * r); g.fill(); }
});

class Alley {
  constructor(){
    this.canvas = makeCanvas(2, 2); this.renderer = makeRenderer(this.canvas, LOOK); if (!this.renderer) return;
    this.gov = new Governor({ tiers: [{ pr: 1 }, { pr: 0.75 }, { pr: 0.5 }] }); this.last = 0; this.key = '';
    const S = this.scene = new THREE.Scene(), near = this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, 220);
    const env = new THREE.PMREMGenerator(this.renderer), room = new RoomEnvironment(); this.env = env.fromScene(room, 0.04).texture; room.dispose(); env.dispose();
    const sun = this.sun = new THREE.DirectionalLight(tone('earth.snow').lerp(tone('sky.sunGlow'), 0.3), 2.5); sun.position.set(-7, 13, 3); sun.target.position.set(0, 0, -9.5); sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -6, near: 4, far: 32 }); sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    this.lights = [new THREE.HemisphereLight(color('earth.snow'), color('earth.peach'), 0.95), sun, sun.target]; S.add(...this.lights); S.environment = this.env; S.environmentIntensity = 0.38;
    const mesh = (g, m, o = {}) => { const k = Object.assign(new THREE.Mesh(g, m), { frustumCulled: false, castShadow: true }, o); S.add(k); return k; }, plane = (w, h) => new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2);
    this.hills = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, depthWrite: false, fog: false }), { castShadow: false, renderOrder: -9 });
    const shade = this.shade = mesh(plane(30, 14), new THREE.ShadowMaterial({ color: tone('room.woodDeep'), opacity: 0.3, depthWrite: false }), { castShadow: false, receiveShadow: true, renderOrder: -5 }); shade.position.set(0, 0.005, -10);
    this.flash = mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: flash(), transparent: true, depthWrite: false }), { castShadow: false, renderOrder: -4 }); this.flash.position.set(0, 1.4, -END - 0.5);
    this.ring = mesh(new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }), { castShadow: false, renderOrder: -5 });      /* whose turn it is */
    const shape = pinShape(), gold = tone('touch.sunflower'), plain = tone('earth.snow').multiplyScalar(0.86), many = (m, o) => { const k = Object.assign(new THREE.InstancedMesh(shape, m, MANY), { frustumCulled: false }, o); S.add(k); return k; };
    const ghost = (m) => Object.assign(m, { transparent: true, opacity: GIVES, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
    this.pins = many(shiny({ vertexColors: true }), { castShadow: true, receiveShadow: true }); this.back = many(ghost(new THREE.MeshBasicMaterial({ color: tone('earth.snow') })), { renderOrder: -6 }); this.back.scale.y = -1;
    const round = new THREE.SphereGeometry(1, 32, 20); this.balls = PLAYER_COLORS.map(col => { const map = skin(col), m = shiny({ map, roughness: 0.25 }), g = ghost(new THREE.MeshBasicMaterial({ map })); return Array.from({ length: 3 }, () => [mesh(round, m), mesh(round, g, { castShadow: false, renderOrder: -6 })]); });
    const lit = litMaterial(LOOK); this.watch = WATCH.map(([slot, x, z, s, turn, y]) => { const m = mesh(smoothed(model(slot)), lit, { castShadow: false }); m.position.set(x, y, -z); m.scale.setScalar(s); m.rotation.y = turn; return m; });
    this.tones = [plain, gold]; this.pins.setColorAt(0, plain); this.kids = PLAYER_COLORS.map(() => null); this.o = new THREE.Object3D(); this.place(); S.fog = new THREE.Fog(tone('autumn.straw'), 40, 125); this.q = new THREE.Quaternion(); this.axis = new THREE.Vector3(); this.upright = new THREE.Vector3(0, 1, 0);
  }
  /* the place: the land, the lane from end to end with its rails and arrows, and what stands along it */
  place(){
    const long = END - 1, mid = -(1 + long / 2), add = (g, m, y, order, n = 1) => { const k = Object.assign(n > 1 ? new THREE.InstancedMesh(g, m, n) : new THREE.Mesh(g, m), { frustumCulled: false, renderOrder: order }); k.position.y = y; this.scene.add(k); return k; }, flat = (w, h) => new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2);
    const under = { depthWrite: false }, many = (m, list) => { list.forEach(([x, y, z, sx = 1, sy = sx], i) => { this.o.position.set(x, y, -z); this.o.scale.set(sx, sy, 1); this.o.rotation.set(0, 0, 0); this.o.updateMatrix(); m.setMatrixAt(i, this.o.matrix); }); return m; };
    const tile = (map, x, y) => { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(x, y); return map; };
    add(flat(160, 160), new THREE.MeshBasicMaterial({ map: tile(land(), 8, 8), toneMapped: false, ...under }), 0, -9).position.z = -78;
    add(flat(HALF * 2, long), new THREE.MeshLambertMaterial({ map: tile(boards(), 1, long / 16.4), ...under }), 0, -8).position.z = mid;
    const arrows = [8, 17, 26, 35].flatMap(z => [-2, -1, 0, 1, 2].map(a => [a * 1.1, 0, z - Math.abs(a) * 0.3])), teal = shiny({ color: tone('touch.lagoon') }), white = shiny({ color: tone('earth.snow') });
    many(add(new THREE.CircleGeometry(0.17, 3).rotateZ(Math.PI / 2).scale(0.8, 1.5, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: tone('earth.clay'), ...under }), 0, -7, arrows.length), arrows);
    /* the rails: short pieces of tube, a white band round each, and a round end */
    const sides = [-1, 1].map(k => k * (HALF + 0.25)), bits = sides.flatMap(x => Array.from({ length: Math.ceil(long / 1.9) }, (_, k) => [x, 0.16, END - 0.95 - k * 1.9])), tube = (r, l) => new THREE.CylinderGeometry(r, r, l, 20, 1, l > 1).rotateX(Math.PI / 2);
    many(add(tube(0.27, 1.9), teal, 0, 0, bits.length), bits); many(add(tube(0.285, 0.5), white, 0, 0, bits.length), bits); many(add(new THREE.SphereGeometry(0.27, 20, 12), teal, 0, 0, 2), sides.map(x => [x, 0.16, END]));
    const spots = WATCH.flatMap(([, x, z]) => [0, STOP].map(on => [x, 0, z + on, 0.9, 1]));
    for (const [name, h, out, first, gap, tint] of ALONG){
      const im = tint ? recoloured(name, color(tint)) : pic(name), w = h * im.width / im.height, list = [];
      for (let z = LAST, n = 0; z > first; z -= gap / 2, n++){ const s = n % 2 ? 1 : -1, x = s * (out + n * 0.618 % 1 * 1.6), k = 0.85 + n * 0.37 % 1 * 0.3; list.push([x, -0.05, z, s * k, k]); spots.push([x, 0, z, w * 0.42 * k, 1]); }
      const map = Object.assign(new THREE.CanvasTexture(im), { colorSpace: THREE.SRGBColorSpace }), m = many(add(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(tint ? 1.7 : 1), transparent: true, alphaTest: 0.3, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true }), 0, -5, list.length), list); m.name = name;
    }
    const dark = many(add(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2).scale(1, 1, 0.35), new THREE.MeshBasicMaterial({ color: tone('room.woodDeep'), transparent: true, opacity: 0.2, toneMapped: false, ...under }), 0.01, -6, spots.length), spots); dark.name = 'shade';
  }
  /* the sky, drawn once for this size of picture */
  sky(W, H, w, h){
    const cv = newCanvas(w, h), g = cv.getContext('2d'), m = this.hills.material, tall = FAR / LENS; g.scale(w / W, h / H); hills(g, W, H);
    m.map?.dispose(); m.map = Object.assign(new THREE.CanvasTexture(cv), { colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter }); m.needsUpdate = true; this.hills.scale.set(tall * W / H, tall, 1);
  }
  draw(W, H, dpr, shown){
    const now = performance.now(), dt = clamp((now - this.last) / 1000, 0, 0.1), R = this.renderer; this.gov.frame(now - this.last); this.last = now;
    const s = Math.min(dpr, 1920 / W) * this.gov.cfg.pr, w = Math.round(W * s), h = Math.round(H * s), key = [w, h, W, H].join(), cam = this.camera;
    if (key !== this.key){ this.key = key; R.setSize(w, h, false); cam.aspect = W / H; cam.zoom = 1; cam.setViewOffset(W, H, 0, (0.5 - HORIZON) * H, W, H); this.sky(W, H, w, h); }
    /* a small push toward the pins at a big moment */
    const z = 1 + shown.push * 0.03; cam.setViewOffset(W, H, W * (1 - 1 / z) / 2, (0.5 - HORIZON) * H + H * (1 - 1 / z) * 0.45, W / z, H / z);
    const { x, y, z: gone } = shown.cam, far = gone > STOP / 2 ? STOP : 0, big = 1 + gone / STOP * 0.05; cam.position.set(x, y, -gone); this.hills.position.set(x, y - (0.5 - HORIZON) * FAR / LENS * big, -gone - FAR); this.hills.scale.z = big;
    this.sun.position.z = 3 - gone; this.sun.target.position.z = -9.5 - gone; this.shade.position.z = -10 - gone;
    let n = 0; for (const p of shown.pins) if (n < MANY) this.pin(n++, p, shown); this.pins.count = this.back.count = n; this.pins.instanceColor.needsUpdate = this.pins.instanceMatrix.needsUpdate = this.back.instanceMatrix.needsUpdate = true;
    for (const [i, set] of this.balls.entries()){
      const mine = shown.balls.filter(b => b.i === i); set.forEach(([m, g], k) => { const b = mine[k]; m.visible = g.visible = !!b; if (!b) return; m.position.set(b.x, b.y, -b.z); m.scale.setScalar(b.r); m.rotation.set(-b.spin, 0.5, 0); g.position.set(b.x, -b.y, -b.z); g.scale.set(b.r, -b.r, b.r); g.rotation.copy(m.rotation); g.visible = b.y > 0 && b.z < END; });
    }
    this.kids.forEach((k, i) => { const on = shown.kids.find(q => q.i === i); if (k) k.root.visible = !!on; if (on) this.kid(i, on, dt); });
    const turn = shown.turn; this.ring.visible = !!turn; if (turn){ const k = 0.62 + Math.sin(shown.t * 5) * 0.05; this.ring.position.set(turn.x, 0.02, -LINE); this.ring.scale.set(k, 1, k); this.ring.material.color.set(PLAYER_COLORS[turn.i]); }
    const f = shown.flash; this.flash.visible = f.a > 0.01; this.flash.material.opacity = f.a; this.flash.scale.setScalar(f.size); this.flash.position.x = f.x; this.flash.rotation.z = f.turn;
    this.watch.forEach((m, k) => { const hop = Math.abs(Math.sin(shown.t * 9 + k)) * 0.45 * shown.joy, breath = 1 + Math.sin(shown.t * 2.2 + k * 2) * 0.012, [,,, size,, y] = WATCH[k]; m.position.y = y + hop; m.position.z = -WATCH[k][2] - far; m.scale.set(size, size * breath * (1 + hop * 0.12), size); });
    R.render(this.scene, cam);
  }
  pin(n, p, { balls, t }){
    const o = this.o, k = p.gone ? 1 - p.gone : 1, sq = Math.sin(p.squash * Math.PI) * 0.16, lean = p.up ? tremble(p, balls, t) : 0;
    o.position.set(p.x, p.y + PIN.mid * (1 - sq), -p.z); o.quaternion.setFromAxisAngle(this.axis.set(-p.az, 0, -p.ax), p.tilt + lean).multiply(this.q.setFromAxisAngle(this.upright, p.turn)); o.scale.set(k * (1 + sq * 0.6), k * (1 - sq), k * (1 + sq * 0.6)); o.updateMatrix(); this.pins.setMatrixAt(n, o.matrix); this.pins.setColorAt(n, this.tones[+p.gold]);
    o.scale.multiplyScalar(clamp(1 - p.y * 1.6, 0, 1)); o.updateMatrix(); this.back.setMatrixAt(n, o.matrix);      /* (the boards give back only what is near them) */
  }
  /* a child's Cubo: seen from behind as they bowl, the arm with the ball where theirs is; a strike turns it round to us, jumping, arms up */
  kid(i, { x, z, waits, arms, joy, t, lean }, dt){
    const look = crew.lookOf(i), key = lookKey(look); let k = this.kids[i];
    if (!k || k.key !== key){ if (k){ this.scene.remove(k.root); disposeCharacter(k); } k = this.kids[i] = buildCharacter(LOOK, look); this.scene.add(k.root); k.turn = 0; }
    k.turn = lerp(k.turn, joy > 0 || waits ? Math.PI - 0.35 * Math.sign(x) : 0, 1 - Math.exp(-dt * 14));
    poseCharacter(k, LOOK, { X: x, Z: z, t, pose: joy > 0 ? 'cheer' : 'stand', air: joy > 0 ? Math.abs(Math.sin(t * 7)) * 0.42 : 0, scale: TALL, turn: k.turn }, dt); k.root.rotation.z = joy > 0 || waits ? 0 : -lean;
    ['armL', 'armR'].forEach((n, a) => { const s = a ? 1 : -1, r = k.m[n].rotation; joy > 0 ? r.set(0, 0, s * (2.05 + Math.sin(t * 14) * 0.2)) : r.set(arms[waits ? 1 - a : a], 0, s * (0.12 + Math.max(0, 0.5 - Math.abs(arms[a])) * 0.15)); });
  }
}

/* the cover, false until the models and the pictures are there */
export function cover(c, W, H, shown){ const good = picture(c, W, H, shown); if (!good) flat(c, W, H, shown); return good; }
