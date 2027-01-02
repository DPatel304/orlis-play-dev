/* Racket Rally in 3D: the lawn, the net, Cubo with his racket, the balls and each child's own racket, in front of the painted sea (art.js). Every shape is made in code; only the birds and the beach ball are models.
   picture(c, W, H, shown) draws what the game hands it and says whether it could; without WebGL the game draws the flat picture. One picture, made once and kept.
   No reflections and no cast shadows: soft round ones on the grass do. The strings bend: they have a second shape that is drawn part of the way to. */
import * as THREE from 'three';
import { alpha, clamp, color, CUBO_PLAYS, drawPic, lerp, newCanvas, pic, PLAYER_COLORS, themeOn } from '../../../kit/index.js';
import { blobTexture, buildCharacter, dprOf, Governor, litMaterial, LOOK, makeCanvas, makeRenderer, model, Parts, poseCharacter, shapes, show3D, smoothed, webglAvailable } from '../../../kit/3d.js';
import { flat, lawn, PLACE, sea } from './art.js';
import { EDGE, EYE, HIM, HORIZON, LENS, NET, NET_H, SIDE } from './court.js';

const FAR = 90, TALL = 2.7, LAWN = 27, POST = SIDE + 0.9, A = 0.8;      /* how far the sea hangs; Cubo's height; half the lawn's width; where the net's posts are; a racket head's half width (its half height is 1) */
const BUSHES = [[-12.4, 2.9], [-15.2, 3.9], [-9.8, 1.8], [12.6, 2.9], [15.4, 4], [10.2, 1.8]], BIRDS = [[-6.1, 0.3], [-5.2, 0.1], [5.5, -0.2], [7.6, -0.3], [8.4, -0.2]];
let art = null;

export function picture(c, W, H, shown){
  if (art === false || typeof document === 'undefined') return false;
  if (!art){ art = webglAvailable() && new Court(); if (!art || !art.renderer) return art = false; }
  art.draw(W, H, dprOf(c), shown); show3D(c, art.canvas, W, H); return true;
}
/* the cover: a ball leaves the racket, and Cubo leaps for it */
export function cover(c, W, H){
  const near = W < H * 1.4 ? 0.62 : 1, at = { x: -0.35 * near, y: 3.75, z: 6.6 }, shown = { t: 0.4, dt: 0, eye: 0, push: 0, balls: [{ ...at, r: 0.36, kind: 'ball', col: color('meadow.sunlit'), a: 1, turn: 0.9 }], cubo: { x: 3.1, run: 0, ready: 0, swing: 0, dive: null, hop: 0.5, joy: false },
    smack: { ...at, z: 6.9, u: 0.3, size: 0.64, turn: 0.1 }, flash: { ...at, a: 0.8, turn: 0.1 }, kids: [{ col: PLAYER_COLORS[0], size: 0.74, pop: 0.6, lean: 0.35, x: -1.35 * near, y: 3.05, z: 5.2 }] };
  if (!picture(c, W, H, shown)) flat(c, W, H, shown);
}

const tone = (n) => new THREE.Color(color(n)), parts = (f) => { const p = new Parts(); f(p); return p.build(); };
const paper = (w, h, draw) => { const cv = newCanvas(w, h); draw(cv.getContext('2d'), w, h); return Object.assign(new THREE.CanvasTexture(cv), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }); };
const line = (pts, r, closed = false, n = 48) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), n, r, 9, closed);
const round = (k, by = 1) => [Math.sin(k) * A * by, Math.cos(k) * by, 0], all = (n, f) => Array.from({ length: n }, (_, k) => f(k / n * Math.PI * 2));

/* a racket pointing up, the middle of its head at 0: its frame in white to be coloured, and its trim, always white */
const frame = (held) => parts(p => {
  if (held){ p.add(shapes.sphere(0.34, 16, 12), 'earth.snow', { y: -2.72 }); p.add(shapes.capsule(0.23, 4, 3, 14), 'earth.snow', { x: 0, y: -5.2 }); }      /* (a child's hand and arm, in their colour) */
  p.add(line(all(24, k => round(k)), 0.115, true), 'earth.snow'); for (const s of [-1, 1]) p.add(line([round(Math.PI + s * 0.62), [-s * 0.3, -1.18, 0], [-s * 0.1, -1.5, 0], [-s * 0.05, -1.75, 0]], 0.1, false, 12), 'earth.snow');
  p.add(shapes.capsule(0.15, 0.3, 3, 10), 'earth.snow', { y: -1.78 }); for (let k = 0; k < 5; k++) p.add(shapes.torus(0.16, 0.022, 5, 14), 'earth.snow', { y: -2.1 - k * 0.19, rx: Math.PI / 2 + 0.35 }); p.add(shapes.sphere(0.2, 12, 8), 'earth.snow', { y: -3.06, sy: 0.6 });
});
const trim = () => parts(p => { p.add(line(all(24, k => round(k, 0.9)), 0.05, true), 'earth.snow'); p.add(shapes.cyl(0.155, 0.155, 1.05, 12), 'earth.snow', { y: -2.5 }); });
/* the strings: one card with a picture of them, and the same card pushed out in the middle */
function strings(){
  const g = new THREE.PlaneGeometry(A * 1.84, 1.84, 10, 10), p = g.attributes.position, to = new Float32Array(p.array); for (let i = 0; i < p.count; i++) to[i * 3 + 2] = -0.4 * Math.exp(-(p.getX(i) ** 2 + p.getY(i) ** 2) * 4); g.morphAttributes.position = [new THREE.BufferAttribute(to, 3)]; return g;
}
const weave = (g, w, h) => { g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 3, h / 2 - 3, 0, 0, 7); g.clip(); g.fillStyle = alpha('earth.snow', 0.1); g.fillRect(0, 0, w, h); g.strokeStyle = color('earth.snow'); g.lineWidth = 7; for (let k = 1; k < 12; k++){ g.beginPath(); g.moveTo(k * w / 12, 0); g.lineTo(k * w / 12, h); g.moveTo(0, k * h / 12); g.lineTo(w, k * h / 12); g.stroke(); } };
/* a fuzzy ball in white to be coloured, and its white seam */
const fuzz = (g, w, h) => { g.fillStyle = color('earth.snow'); g.fillRect(0, 0, w, h); g.strokeStyle = alpha('shade.ink', 0.1); g.lineWidth = 1.4; for (let k = 0; k < 2600; k++){ const x = k * 0.618 % 1 * w, y = k * 0.7549 % 1 * h, a = k * 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); g.stroke(); } };
const seam = () => parts(p => p.add(line(all(60, t => { const v = [0.72 * Math.cos(t) + 0.28 * Math.cos(3 * t), 0.72 * Math.sin(t) - 0.28 * Math.sin(3 * t), 0.898 * Math.sin(2 * t)], n = 0.985 / Math.hypot(...v); return v.map(x => x * n); }), 0.06, true, 110), 'earth.snow'));
/* the comic star of a ball well hit, and the rays behind it */
const star = () => parts(p => [[1.5, 'earth.snow'], [1.28, 'toy.yellow'], [1.02, 'toy.cream']].forEach(([r, n], k) => { const s = new THREE.Shape(); for (let q = 0; q < 24; q++){ const a = q * Math.PI / 12, d = r * (q % 2 ? 0.65 : q % 4 ? 0.85 : 1); s[q ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } p.add(new THREE.ShapeGeometry(s), n, { z: k * 0.02 }); }));
function rays(g, w){
  const m = w / 2, k = g.createRadialGradient(m, m, 0, m, m, m); k.addColorStop(0, alpha('earth.snow', 0.95)); k.addColorStop(1, alpha('earth.snow', 0)); g.fillStyle = k;
  for (let n = 0; n < 16; n++){ const a = n * Math.PI / 8, d = n % 2 ? 0.045 : 0.085; g.beginPath(); g.moveTo(m, m); g.lineTo(m + Math.cos(a - d) * m, m + Math.sin(a - d) * m); g.lineTo(m + Math.cos(a + d) * m, m + Math.sin(a + d) * m); g.fill(); }
}

class Court {
  constructor(){
    this.canvas = makeCanvas(2, 2); this.renderer = makeRenderer(this.canvas, LOOK); if (!this.renderer) return;
    this.gov = new Governor({ tiers: [{ pr: 1 }, { pr: 0.75 }, { pr: 0.5 }] }); this.last = 0; this.key = ''; this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
    const S = this.scene = new THREE.Scene(), cam = this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, 120), sun = new THREE.DirectionalLight(tone('earth.snow').lerp(tone('sky.sunGlow'), 0.4), 2.1); cam.position.y = EYE; sun.position.set(6, 10, 10); S.add(sun, new THREE.HemisphereLight(color('earth.snow'), color('sky.horizon'), 2.5));
    const shiny = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, ...o }), plain = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o }), glass = (o) => plain({ transparent: true, depthWrite: false, ...o }), dull = new THREE.MeshLambertMaterial({ vertexColors: true }), mesh = (g, m, o = {}) => { const k = Object.assign(new THREE.Mesh(g, m), { frustumCulled: false }, o); S.add(k); return k; };
    const lit = this.lit = shiny(); this.shiny = shiny; this.glass = glass; this.mesh = mesh;
    /* what never moves: the sea far behind, the lawn, the fence on the cliff with bushes, the net */
    this.sea = mesh(new THREE.PlaneGeometry(1, 1), plain({ depthWrite: false }), { renderOrder: -9 }); this.rays = mesh(new THREE.PlaneGeometry(80, 80), glass({ map: paper(512, 512, rays) }), { renderOrder: -8 });
    const near = 3, grass = mesh(new THREE.PlaneGeometry(LAWN * 2, EDGE - near).rotateX(-Math.PI / 2), plain({ map: paper(2048, 1024, (g, w, h) => lawn(g, (a, b, y, z) => g.fillRect((a + LAWN) / LAWN / 2 * w, (EDGE - z) / (EDGE - near) * h, (b - a) / LAWN / 2 * w, (z - y) / (EDGE - near) * h), LAWN, near)) })); grass.position.z = -(EDGE + near) / 2;
    mesh(parts(p => { for (let k = -7; k <= 7; k++) p.add(shapes.rbox(0.3, 1.5, 0.3, 0.1, 2), 'earth.snow', { x: k * 2.5, y: 0.75, z: 0.6 - EDGE }); for (const y of [0.55, 1.15]) p.add(shapes.rbox(37, 0.2, 0.14, 0.06, 1), 'earth.snow', { y, z: 0.6 - EDGE }); }), dull);
    this.bush = glass({ alphaTest: 0.05 }); this.hedge = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), this.bush, BUSHES.length); this.hedge.frustumCulled = false; S.add(this.hedge); const o = new THREE.Object3D(); BUSHES.forEach(([x, s], k) => { o.position.set(x, s * 0.44, -22 - s * 0.3); o.scale.set(s * 1.1 * (k % 2 ? 1 : -1), s, 1); o.updateMatrix(); this.hedge.setMatrixAt(k, o.matrix); }); this.bush.side = THREE.DoubleSide;
    this.birds = BIRDS.map(([x, t]) => { const b = mesh(undefined, litMaterial(LOOK), { visible: false }); b.position.set(x, 1.3, 0.7 - EDGE); b.scale.setScalar(1.8); b.rotation.y = t; return b; });
    const top = (x) => NET_H + 0.18 * (x / POST) ** 2, web = new THREE.PlaneGeometry(POST * 2, 1, 40, 1), q = web.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) > 0 ? top(q.getX(i)) : 0.06);
    const knots = paper(64, 64, (g) => { g.strokeStyle = color('earth.snow'); g.lineWidth = 9; g.strokeRect(0, 0, 64, 64); }); knots.wrapS = knots.wrapT = THREE.RepeatWrapping; knots.repeat.set(64, 6); mesh(web, glass({ map: knots, opacity: 0.6 }), { renderOrder: 3 }).position.z = -NET;
    mesh(parts(p => { p.add(line(Array.from({ length: 13 }, (_, k) => [(k / 6 - 1) * POST, top((k / 6 - 1) * POST), 0]), 0.13), 'earth.snow', { z: -NET }); p.add(shapes.rbox(0.2, NET_H, 0.08, 0.03, 1), 'earth.snow', { y: NET_H / 2, z: 0.1 - NET }); for (const s of [-1, 1]){ p.add(shapes.cyl(0.2, 0.2, 1.4, 16), 'touch.lagoon', { x: s * POST, y: 0.7, z: -NET }); p.add(shapes.sphere(0.29, 16, 12), 'toy.yellow', { x: s * POST, y: 1.5, z: -NET }); } }), lit);
    this.dot = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.shade = glass({ map: blobTexture(true), color: color('shade.shadow'), opacity: 0.45 }); this.blob = () => mesh(this.dot, this.shade, { renderOrder: 1 });
    /* Cubo, dressed for it; his arms are ours, so his racket goes where the ball is */
    const k = this.cubo = buildCharacter(LOOK, CUBO_PLAYS), arm = parts(p => p.add(shapes.capsule(0.5, 1, 4, 12), 'fav.orange', { sy: 0.5 })); S.add(k.root); k.m.armL.visible = k.m.armR.visible = false; this.under = this.blob();
    k.m.head.add(new THREE.Mesh(parts(p => { p.add(shapes.rbox(0.56, 0.1, 0.535, 0.045, 3), 'earth.snow', { y: 0.135 }); p.add(shapes.rbox(0.568, 0.035, 0.543, 0.016, 2), 'touch.lagoon', { y: 0.135 }); }), lit));
    const hand = parts(p => p.add(shapes.sphere(1, 16, 12), 'fav.orange')), band = parts(p => p.add(shapes.cyl(1, 1, 0.9, 16), 'earth.snow')); this.arms = [0, 1].map(() => ({ arm: mesh(arm, k.lit), hand: mesh(hand, k.lit), band: mesh(band, lit) }));
    /* the rackets, the balls, the star */
    this.shapes = { frame: frame(), held: frame(true), trim: trim(), strings: strings(), ball: new THREE.SphereGeometry(1, 28, 20), seam: seam(), tail: this.tail() }; this.weave = glass({ map: paper(410, 512, weave) }); this.fuzz = paper(512, 256, fuzz); this.toy = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.bat = this.racket(color('touch.lagoon')); this.kids = PLAYER_COLORS.map(c => this.racket(c, true)); for (const m of this.kids) for (const n of m.children) n.renderOrder = 10; this.balls = [];
    this.smack = mesh(star(), glass({ vertexColors: true }), { renderOrder: 4 });
  }
  racket(col, held){
    const g = new THREE.Group(), s = this.shapes; for (const [a, m] of [[held ? s.held : s.frame, this.shiny({ color: col })], [s.trim, this.lit], [s.strings, this.weave]]){ const n = new THREE.Mesh(a, m); n.frustumCulled = false; g.add(n); } this.scene.add(g); return g;
  }
  /* the streak behind a quick ball: wide and strong at the ball, gone at the other end */
  tail(){
    const g = new THREE.CylinderGeometry(1, 0.25, 1, 18, 1, true).translate(0, -0.5, 0), p = g.attributes.position, c = new Float32Array(p.count * 4).fill(1); for (let i = 0; i < p.count; i++) c[i * 4 + 3] = p.getY(i) > -0.5 ? 0.5 : 0; g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g;
  }
  ball(n){
    if (!this.balls[n]){ const s = this.shapes, g = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ roughness: 0.75, map: this.fuzz }); this.scene.add(g); const body = new THREE.Mesh(s.ball, skin), edge = new THREE.Mesh(s.seam, this.lit); g.add(body, edge); this.balls[n] = { g, body, edge, skin, under: this.blob(), tail: this.mesh(s.tail, this.glass({ vertexColors: true })) }; }
    return this.balls[n];
  }
  size(W, H, w, h){
    const cv = newCanvas(w, h), g = cv.getContext('2d'), m = this.sea.material, tall = FAR / LENS; g.scale(w / W, h / H); sea(g, W, H); this.renderer.setSize(w, h, false); this.camera.aspect = W / H;
    m.map?.dispose(); m.map = Object.assign(new THREE.CanvasTexture(cv), { colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter }); m.needsUpdate = true; this.sea.scale.set(tall * W / H * 1.04, tall * 1.04, 1);
    this.bush.map?.dispose(); this.bush.map = paper(256, 256, (c) => drawPic(c, 'blossom-bush', 128, 128, 230)); this.bush.needsUpdate = true;
  }
  /* Cubo: running, drawing back, swinging, diving for one he cannot reach (dive: { u 0..1, side }), jumping for joy */
  him({ x, run, ready, swing, dive, hand = 1, hop = 0, joy, wow }, t, dt){
    const k = this.cubo, d = dive ? dive.side : 0, u = dive ? dive.u : 0, fly = dive ? clamp(u / 0.24, 0, 1) : 0, flat = dive ? Math.min(1, fly * 1.3) * (1 - clamp((u - 0.62) / 0.3, 0, 1)) : 0, X = x + d * 1.9 * (1 - (1 - fly) ** 2), step = Math.sin(t * 17);
    const air = hop + (run ? Math.abs(step) * 0.14 : joy ? Math.abs(Math.sin(t * 7)) * 0.5 : Math.abs(Math.sin(t * 4.2)) * 0.07) * (1 - flat) + Math.sin(fly * Math.PI) * 0.75 + flat * 0.62;
    poseCharacter(k, LOOK, { X, Z: HIM, t, pose: 'stand', scale: TALL, air, turn: Math.PI - run * 0.45 + (ready * 0.35 - swing * 0.5), rot: run ? -0.1 : 0 }, dt); k.root.rotation.z = -d * flat * 1.35 - run * 0.1 + (hop ? 0.14 : 0);
    k.m.faceWow.visible = !!(dive || hop || wow); k.m.face.visible = !k.m.faceWow.visible; for (const [n, s] of [[k.m.legL, 1], [k.m.legR, -1]]){ n.rotation.x = (run ? step * 0.9 : 0) * s + flat * s * 0.5 - (hop ? 0.5 * s : 0); n.rotation.z = flat * s * 0.3; }
    k.root.updateMatrixWorld(true); this.under.position.set(X, 0.03, -HIM); this.under.scale.set(TALL * (1 + flat * 0.5), 1, TALL * 0.45);
    /* where his two hands are, from his feet, in his own height: the racket hand out to our right; stretched ahead of him in a dive */
    const wave = Math.sin(t * 4.2) * 0.02, hit = Math.sin(swing * Math.PI), a = joy ? [0.42, 1.1, 0] : [lerp(0.44, 0.5, ready) - hit * 0.16, 0.5 + wave + ready * 0.06 + hit * 0.1, 0.12 - ready * 0.24 + hit * 0.42], b = joy ? [-0.42, 1.1, 0] : [-0.46, 0.5 - wave + ready * 0.16, 0.12];
    const lean = joy ? 0.1 : -0.62 - ready * 0.3 + (1 - swing) * swing * 7, far = [d * 0.14 + 0.1, 1.16, 0.1];
    this.arms.forEach((m, n) => {
      const s = n ? -1 : 1, h = (n ? b : a).map((q, i) => lerp(i ? q + (!n && i === 2 ? (1 - Math.abs(hand)) * 0.25 : 0) : n ? q * (hand < 0 ? 0.9 : 1) : q * hand, n ? [-d * 0.1 - 0.15, 1.1, 0.1][i] : far[i], flat)), from = k.m.body.localToWorld(this.v.set(-s * 0.2, 0.1, 0)), to = this.w.set(h[0] * TALL, h[1] * TALL, 0).applyAxisAngle(this.fore ||= new THREE.Vector3(0, 0, 1), k.root.rotation.z).add(k.root.position); to.z += h[2] * TALL;
      if (!n){ const R = this.bat; R.position.copy(to); R.rotation.set(-0.12, -0.25 + swing * 0.5, lean * hand); if (flat > 0) R.rotation.z = lerp(R.rotation.z, k.root.rotation.z, flat); R.scale.setScalar(0.56); R.translateY(0.56 * 2.3); }
      m.hand.position.copy(to); m.hand.scale.setScalar(0.24); const L = to.sub(from).length(); to.normalize(); m.arm.position.copy(from).addScaledVector(to, L / 2); m.arm.quaternion.setFromUnitVectors(this.up, to); m.arm.scale.set(0.34, L, 0.34); m.band.position.copy(from).addScaledVector(to, L - 0.34); m.band.quaternion.copy(m.arm.quaternion); m.band.scale.setScalar(0.215);
    });
  }
  draw(W, H, dpr, { t, dt, eye, push, cubo, balls, kids, smack, flash }){
    const now = performance.now(), cam = this.camera; this.gov.frame(now - this.last); this.last = now;
    const s = Math.min(dpr, 1920 / W) * this.gov.cfg.pr, w = Math.round(W * s), h = Math.round(H * s), key = [w, h, W, H, themeOn(PLACE), !!pic('sun'), !!pic('blossom-bush')].join(); if (key !== this.key){ this.key = key; this.size(W, H, w, h); }
    const z = 1 + push * 0.035; cam.position.x = eye; cam.setViewOffset(W, H, W * (1 - 1 / z) / 2, (0.5 - HORIZON) * H + H * (1 - 1 / z) * 0.4, W / z, H / z); this.sea.position.set(eye * 0.8, EYE - (0.5 - HORIZON) * FAR / LENS, -FAR);
    const bird = this.bird ||= model('spring-bluebird') && smoothed(model('spring-bluebird')); if (bird) this.birds.forEach((b, k) => { b.visible = true; b.geometry = bird; b.position.y = 1.3 + Math.max(0, Math.sin(t * 2.3 + k * 1.9) - 0.9) * 2 + (cubo.joy || flash ? Math.abs(Math.sin(t * 11 + k)) * 0.25 : 0); });
    this.him(cubo, t, dt);
    balls.forEach((b, n) => {
      const m = this.ball(n), toy = b.kind === 'beach' && model('base-ball'), r = b.r * Math.max(0.01, b.a); if (toy && !toy.boundingSphere) toy.computeBoundingSphere();
      m.g.visible = m.under.visible = true; m.edge.visible = !toy; m.body.geometry = toy || this.shapes.ball; m.body.material = toy ? this.toy : m.skin; m.body.scale.setScalar(toy ? 1 / toy.boundingSphere.radius : 1); m.skin.color.set(b.kind === 'gold' ? color('toy.yellow') : b.col); if (b.zest) m.skin.color.offsetHSL(0, 0, -0.17); m.skin.emissive.set(b.kind === 'gold' ? color('ui.gold') : 0); m.skin.emissiveIntensity = 0.4;
      m.g.position.set(b.x, b.y, -b.z); m.g.rotation.set(b.turn, b.turn * 0.3 + 0.4, 0.3); m.g.scale.setScalar(r); m.under.position.set(b.x, 0.04, -b.z); m.under.scale.set(r * 3.2, 1, r * 1.9);
      m.tail.visible = !!b.from; if (b.from){ const d = this.v.set(b.x - b.from.x, b.y - b.from.y, b.from.z - b.z), L = d.length(); m.tail.visible = L > 0.05; d.normalize(); m.tail.position.copy(m.g.position); m.tail.quaternion.setFromUnitVectors(this.up, d); m.tail.scale.set(r * 0.9, L, r * 0.9); m.tail.material.color.set(b.hot ? color('earth.snow') : b.col); m.tail.material.opacity = b.hot ? 1 : 0.6; }
    });
    for (const b of this.balls.slice(balls.length)) b.g.visible = b.under.visible = b.tail.visible = false;
    this.rays.visible = !!flash; if (flash){ const f = 80 / flash.z; this.rays.position.set(eye + (flash.x - eye) * f, EYE + (flash.y - EYE) * f, -80); this.rays.rotation.z = flash.turn; this.rays.material.opacity = flash.a; }
    this.smack.visible = !!smack; if (smack){ const { u, size } = smack, k = size * (u < 0.25 ? 0.6 + u * 2 : 1.1 + (u - 0.25) * 0.25); this.smack.position.set(smack.x, smack.y, -smack.z); this.smack.scale.set(k, k, 1); this.smack.rotation.z = smack.turn; this.smack.material.opacity = 1 - clamp((u - 0.3) / 0.6, 0, 1); }
    this.kids.forEach((g, i) => { const k = kids[i]; g.visible = !!k; if (!k) return; g.position.set(k.x, k.y, -k.z); g.rotation.set(-0.22, 0.25 * k.pop, -k.lean); g.scale.setScalar(k.size); g.children[2].morphTargetInfluences[0] = k.pop; if (g.col !== k.col) g.children[0].material.color.set(g.col = k.col); });
    this.renderer.render(this.scene, cam);
  }
}
