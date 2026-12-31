/* Bowling Bash in 3D: the lane, ten giant pins, the balls, a Cubo for each child, and a bear and a squirrel who watch. The pins, balls and lane are shapes made in code; the animals are the library's.
   picture(c, W, H, shown) draws what the game hands it and says whether it could; without WebGL the game draws the flat picture (art.js).
   What stands still (the hills, the boards, the rails) is drawn once and kept as the picture behind; a frame draws only the pins, balls, Cubos and animals, their shadows, and what the shiny boards give back. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clamp, color, crew, lerp, newCanvas, PLAYER_COLORS } from '../../../kit/index.js';
import { buildCharacter, disposeCharacter, dprOf, Governor, litMaterial, LOOK, lookKey, makeCanvas, makeRenderer, model, poseCharacter, show3D, smoothed, webglAvailable } from '../../../kit/3d.js';
import { END, EYE, HALF, HORIZON, LINE, PIN, tremble } from './lane.js';
import { flat, hills } from './art.js';

const TALL = 1.12, MANY = 24, FAR = 60, GIVES = 0.13;      /* a Cubo's height, the most pins at once, how far the hills hang, how much of a thing the boards give back */
const WATCH = [['base-bear', -6, 11.4, 1.45, 0.4, -0.1], ['base-squirrel', 5.35, 9.6, 1.2, Math.PI - 0.3, -0.42]];      /* [model, x, z, size, turn, y] */
let art = null;

export function picture(c, W, H, shown){
  if (art === false || typeof document === 'undefined') return false;
  if (!art){
    if (!WATCH.every(w => model(w[0]))) return false;      /* (still loading: the flat picture until they are here) */
    art = webglAvailable() && new Alley(); if (!art || !art.renderer) return art = false;
  }
  art.draw(W, H, dprOf(c), shown); show3D(c, art.canvas, W, H); return true;
}

const shiny = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, ...o }), tone = (name) => new THREE.Color(color(name));
const paper2D = (w, h, draw) => { const cv = newCanvas(w, h); draw(cv.getContext('2d'), w, h); return Object.assign(new THREE.CanvasTexture(cv), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }); };

/* a pin, its middle at 0: white, with two red stripes round its neck */
const OUTLINE = [[0, 0], [0.62, 0], [0.72, 0.03], [0.9, 0.13], [1, 0.27], [0.99, 0.36], [0.86, 0.48], [0.6, 0.61], [0.44, 0.7], [0.42, 0.745], [0.5, 0.82], [0.56, 0.885], [0.52, 0.945], [0.36, 0.985], [0, 1]];
function pinShape(){
  const line = new THREE.SplineCurve(OUTLINE.map(([r, y]) => new THREE.Vector2(r * PIN.r, y * PIN.h - PIN.mid))).getPoints(72); for (const p of line) p.x = Math.max(0, p.x);
  const g = new THREE.LatheGeometry(line, 24), y = g.attributes.position, tint = new Float32Array(y.count * 3), white = tone('earth.snow'), red = tone('toy.red');
  for (let i = 0; i < y.count; i++){ const u = (y.getY(i) + PIN.mid) / PIN.h; (u > 0.625 && u < 0.675 || u > 0.72 && u < 0.77 ? red : white).toArray(tint, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(tint, 3)); return g;
}
/* a ball's skin: swirls lighter and darker than the child's colour, and three finger holes */
const skin = (col) => paper2D(512, 256, (g, w, h) => {
  const mix = (to, k) => '#' + new THREE.Color(col).lerp(tone(to), k).getHexString(); g.fillStyle = col; g.fillRect(0, 0, w, h); g.filter = 'blur(2.5px)';
  for (let i = 0; i < 9; i++){ g.strokeStyle = i % 2 ? mix('earth.snow', 0.45) : mix('shade.ink', 0.14); g.lineWidth = 8 + i * 13 % 26 / 2; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, 14 + i * 28 + Math.sin(x / w * Math.PI * 4 + i) * 15); g.stroke(); }
  g.filter = 'none'; g.fillStyle = color('shade.ink'); for (const [x, y] of [[0.22, 0.46], [0.28, 0.46], [0.25, 0.57]]){ g.beginPath(); g.ellipse(x * w, y * h, 9, 9, 0, 0, 7); g.fill(); }
});
const boards = () => paper2D(1024, 2048, (g, w, h) => {
  const n = 14, wide = w / n, tones = ['#f0ba77', '#ebb06b', '#f2c27f', '#e7a963'];
  for (let i = 0; i < n; i++) for (let k = -1; k < 5; k++){
    const y = (k + i * 0.37 % 1) * h / 4; g.fillStyle = tones[(i * 7 + k * 5 + 20) % 4]; g.fillRect(i * wide, y, wide + 1, h / 4 + 1); g.strokeStyle = 'rgba(176,104,44,.16)'; g.lineWidth = 2;
    for (let q = 0; q < 3; q++){ const x = (i + 0.2 + q * 0.28) * wide; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 8, y + h / 13, x - 8, y + h / 6, x + 3, y + h / 4); g.stroke(); }
    g.fillStyle = 'rgba(150,84,30,.4)'; g.fillRect(i * wide, y, wide, 3); g.fillRect(i * wide - 1.5, 0, 3, h);
  }
});
/* the flash behind the pins: a soft glow and a fan of rays */
const flash = () => paper2D(512, 512, (g, w) => {
  const m = w / 2, glow = (r, list) => { const k = g.createRadialGradient(m, m, 0, m, m, r); list.forEach(([at, c]) => k.addColorStop(at, c)); return k; };
  g.fillStyle = glow(m * 0.8, [[0, 'rgba(255,244,205,1)'], [0.4, 'rgba(255,222,130,.5)'], [1, 'rgba(255,210,110,0)']]); g.fillRect(0, 0, w, w); g.fillStyle = glow(m, [[0.1, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]);
  for (let k = 0; k < 14; k++){ const a = k / 14 * Math.PI * 2 + 0.12, d = k % 2 ? 0.05 : 0.085, r = m * (k % 2 ? 0.76 : 1); g.beginPath(); g.moveTo(m, m); g.lineTo(m + Math.cos(a - d) * r, m + Math.sin(a - d) * r); g.lineTo(m + Math.cos(a + d) * r, m + Math.sin(a + d) * r); g.fill(); }
});

class Alley {
  constructor(){
    this.canvas = makeCanvas(2, 2); this.renderer = makeRenderer(this.canvas, LOOK); if (!this.renderer) return;
    this.gov = new Governor({ tiers: [{ pr: 1 }, { pr: 0.75 }, { pr: 0.5 }] }); this.last = 0; this.key = '';
    const S = this.scene = new THREE.Scene(), near = this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, 80); near.position.set(0, EYE, 0);
    const env = new THREE.PMREMGenerator(this.renderer), room = new RoomEnvironment(); this.env = env.fromScene(room, 0.04).texture; room.dispose(); env.dispose();
    const sun = this.sun = new THREE.DirectionalLight(tone('earth.snow').lerp(tone('sky.sunGlow'), 0.3), 2.5); sun.position.set(-7, 13, 3); sun.target.position.set(0, 0, -9.5); sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -6, near: 4, far: 32 }); sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    this.lights = [new THREE.HemisphereLight(color('earth.snow'), color('earth.peach'), 0.95), sun, sun.target]; S.add(...this.lights); S.environment = this.env; S.environmentIntensity = 0.38;
    const mesh = (g, m, o = {}) => { const k = Object.assign(new THREE.Mesh(g, m), { frustumCulled: false, castShadow: true }, o); S.add(k); return k; }, plane = (w, h) => new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2);
    this.hills = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, depthWrite: false }), { castShadow: false, renderOrder: -9 });
    const shade = mesh(plane(30, 14), new THREE.ShadowMaterial({ color: tone('room.woodDeep'), opacity: 0.3, depthWrite: false }), { castShadow: false, receiveShadow: true, renderOrder: -5 }); shade.position.set(0, 0.005, -10);
    this.flash = mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: flash(), transparent: true, depthWrite: false }), { castShadow: false, renderOrder: -4 }); this.flash.position.set(0, 1.4, -END - 0.5);
    const shape = pinShape(), many = (m, o) => { const k = Object.assign(new THREE.InstancedMesh(shape, m, MANY), { frustumCulled: false }, o); S.add(k); return k; };
    const ghost = (m) => Object.assign(m, { transparent: true, opacity: GIVES, depthWrite: false, side: THREE.DoubleSide });
    this.pins = many(shiny({ vertexColors: true, color: tone('earth.snow').multiplyScalar(0.86) }), { castShadow: true, receiveShadow: true }); this.back = many(ghost(new THREE.MeshBasicMaterial({ color: tone('earth.snow') })), { renderOrder: -6 }); this.back.scale.y = -1;
    const round = new THREE.SphereGeometry(1, 36, 24); this.balls = PLAYER_COLORS.map(col => { const map = skin(col), m = shiny({ map, roughness: 0.25 }), g = ghost(new THREE.MeshBasicMaterial({ map })); return Array.from({ length: 3 }, () => [mesh(round, m), mesh(round, g, { castShadow: false, renderOrder: -6 })]); });
    const lit = litMaterial(LOOK); this.watch = WATCH.map(([slot, x, z, s, turn, y]) => { const m = mesh(smoothed(model(slot)), lit); m.position.set(x, y, -z); m.scale.setScalar(s); m.rotation.y = turn; return m; });
    this.kids = PLAYER_COLORS.map(() => null); this.o = new THREE.Object3D(); this.q = new THREE.Quaternion(); this.axis = new THREE.Vector3(); this.upright = new THREE.Vector3(0, 1, 0);
  }
  /* the hills, and on them the boards and the rails: drawn once for this size of picture */
  keep(W, H, w, h){
    const still = newCanvas(w, h), g = still.getContext('2d'), S = new THREE.Scene(), cam = this.camera, paper = () => Object.assign(new THREE.CanvasTexture(still), { colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter });
    g.save(); g.scale(w / W, h / H); hills(g, W, H); g.restore(); S.background = paper(); S.environment = this.env; S.environmentIntensity = 0.38; S.add(...this.lights.map(l => l.clone())); S.children[1].castShadow = false;
    const long = END - 2, add = (geo, m, x, y, z) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, -z); S.add(k); };
    add(new THREE.PlaneGeometry(HALF * 2, long).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: boards(), roughness: 0.5 }), 0, 0, 2 + long / 2);
    for (let a = -2; a <= 2; a++) add(new THREE.CircleGeometry(0.17, 3).rotateZ(Math.PI / 2).scale(0.8, 1.5, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: tone('earth.clay') }), a * 1.1, 0.012, 7.9 - Math.abs(a) * 0.3);
    const teal = shiny({ color: tone('touch.lagoon') }), white = shiny({ color: tone('earth.snow') }), tube = new THREE.CapsuleGeometry(0.27, long, 8, 24).rotateX(Math.PI / 2), band = new THREE.CylinderGeometry(0.285, 0.285, 0.5, 24).rotateX(Math.PI / 2);
    for (const s of [-1, 1]){ add(tube, teal, s * (HALF + 0.25), 0.16, 2 + long / 2); for (let k = 0; k < 7; k++) add(band, white, s * (HALF + 0.25), 0.16, 2.5 + k * 1.9); }
    this.renderer.render(S, cam); g.drawImage(this.canvas, 0, 0); S.traverse(o => { if (o.isMesh){ o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); S.background.dispose();
    const m = this.hills.material; m.map?.dispose(); m.map = paper(); m.needsUpdate = true;
    const tall = 2 * FAR * Math.tan(cam.fov * Math.PI / 360); this.hills.scale.set(tall * W / H, tall, 1); this.hills.position.set(0, EYE - (0.5 - HORIZON) * tall, -FAR);
  }
  draw(W, H, dpr, shown){
    const now = performance.now(), dt = clamp((now - this.last) / 1000, 0, 0.1), R = this.renderer; this.gov.frame(now - this.last); this.last = now;
    const s = Math.min(dpr, 1920 / W) * this.gov.cfg.pr, w = Math.round(W * s), h = Math.round(H * s), key = [w, h, W, H].join(), cam = this.camera;
    if (key !== this.key){ this.key = key; R.setSize(w, h, false); cam.aspect = W / H; cam.zoom = 1; cam.setViewOffset(W, H, 0, (0.5 - HORIZON) * H, W, H); this.keep(W, H, w, h); }
    /* a small push toward the pins at a big moment */
    const z = 1 + shown.push * 0.03; cam.setViewOffset(W, H, W * (1 - 1 / z) / 2, (0.5 - HORIZON) * H + H * (1 - 1 / z) * 0.45, W / z, H / z);
    let n = 0; for (const p of shown.pins) if (n < MANY) this.pin(n++, p, shown); this.pins.count = this.back.count = n; this.pins.instanceMatrix.needsUpdate = this.back.instanceMatrix.needsUpdate = true;
    for (const [i, set] of this.balls.entries()){
      const mine = shown.balls.filter(b => b.i === i); set.forEach(([m, g], k) => { const b = mine[k]; m.visible = g.visible = !!b; if (!b) return; m.position.set(b.x, b.y, -b.z); m.scale.setScalar(b.r); m.rotation.set(-b.spin, 0.5, 0); g.position.set(b.x, -b.y, -b.z); g.scale.set(b.r, -b.r, b.r); g.rotation.copy(m.rotation); g.visible = b.y > 0 && b.z < END; });
    }
    this.kids.forEach((k, i) => { const on = shown.kids.find(q => q.i === i); if (k) k.root.visible = !!on; if (on) this.kid(i, on, dt); });
    const f = shown.flash; this.flash.visible = f.a > 0.01; this.flash.material.opacity = f.a; this.flash.scale.setScalar(f.size); this.flash.position.x = f.x; this.flash.rotation.z = f.turn;
    this.watch.forEach((m, k) => { const hop = Math.abs(Math.sin(shown.t * 9 + k)) * 0.45 * shown.joy, breath = 1 + Math.sin(shown.t * 2.2 + k * 2) * 0.012, [,,, size,, y] = WATCH[k]; m.position.y = y + hop; m.scale.set(size, size * breath * (1 + hop * 0.12), size); });
    R.render(this.scene, cam);
  }
  pin(n, p, { balls, t }){
    const o = this.o, k = p.gone ? 1 - p.gone : 1, sq = Math.sin(p.squash * Math.PI) * 0.16, lean = p.up ? tremble(p, balls, t) : 0;
    o.position.set(p.x, p.y + PIN.mid * (1 - sq), -p.z); o.quaternion.setFromAxisAngle(this.axis.set(-p.az, 0, -p.ax), p.tilt + lean).multiply(this.q.setFromAxisAngle(this.upright, p.turn)); o.scale.set(k * (1 + sq * 0.6), k * (1 - sq), k * (1 + sq * 0.6)); o.updateMatrix(); this.pins.setMatrixAt(n, o.matrix);
    o.scale.multiplyScalar(clamp(1 - p.y * 1.6, 0, 1)); o.updateMatrix(); this.back.setMatrixAt(n, o.matrix);      /* (the boards give back only what is near them) */
  }
  /* a child's Cubo: seen from behind as they bowl, the arm with the ball where theirs is; a strike turns it round to us, jumping, arms up */
  kid(i, { x, arms, joy, t, lean }, dt){
    const look = crew.lookOf(i), key = lookKey(look); let k = this.kids[i];
    if (!k || k.key !== key){ if (k){ this.scene.remove(k.root); disposeCharacter(k); } k = this.kids[i] = buildCharacter(LOOK, look); this.scene.add(k.root); k.turn = 0; }
    k.turn = lerp(k.turn, joy > 0 ? Math.PI - 0.3 * Math.sign(-x || 1) * -1 : 0, 1 - Math.exp(-dt * 14));
    poseCharacter(k, LOOK, { X: x, Z: LINE, t, pose: joy > 0 ? 'cheer' : 'stand', air: joy > 0 ? Math.abs(Math.sin(t * 7)) * 0.42 : 0, scale: TALL, turn: k.turn }, dt); k.root.rotation.z = joy > 0 ? 0 : -lean;
    ['armL', 'armR'].forEach((n, a) => { const s = a ? 1 : -1, r = k.m[n].rotation; joy > 0 ? r.set(0, 0, s * (2.05 + Math.sin(t * 14) * 0.2)) : r.set(arms[a], 0, s * (0.12 + Math.max(0, 0.5 - Math.abs(arms[a])) * 0.15)); });
  }
}

/* the cover: a strike, the pins on their way up */
export function cover(c, W, H, shown){ if (!picture(c, W, H, shown)) flat(c, W, H, shown); }
