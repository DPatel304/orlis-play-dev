/* Racket Rally in 3D: Cubo with his racket, the net, the balls, and each child's own racket, in front of the court that art.js paints once. Every shape is made in code; only the beach ball is a model.
   picture(c, W, H, shown) draws what the game hands it and says whether it could; without WebGL the game draws the flat picture (art.js). One picture, made once and kept. */
import * as THREE from 'three';
import { color, CUBO_PLAYS, newCanvas, PLAYER_COLORS, themeOn } from '../../../kit/index.js';
import { blobTexture, buildCharacter, col, dprOf, litMaterial, LOOK, LP, makeCanvas, makeRenderer, model, poseCharacter, shapes, show3D, webglAvailable } from '../../../kit/3d.js';
import { flat, PLACE, scene } from './art.js';
import { EYE, HIM, HORIZON, LENS, ME, NET, NET_H, SIDE } from './court.js';

const TALL = 3;                                                     /* Cubo's height (m) */
let art = null;

export function picture(c, W, H, shown){
  if (art === false || typeof document === 'undefined') return false;
  if (!art){ art = webglAvailable() && new Court(); if (!art || !art.renderer) return art = false; }
  art.draw(W, H, dprOf(c), shown); show3D(c, art.canvas, W, H); return true;
}

/* the cover: Cubo has just hit the ball, and a racket is up for it */
export function cover(c, W, H){
  const shown = { t: 0.4, dt: 0, balls: [{ x: -1.15, y: 1.45, z: 4.2, r: 0.3, kind: 'ball', a: 1, turn: 0.6 }], cubo: { x: -0.8, z: 8.6, run: 0, ready: 0, swing: 0, oops: null, joy: false },
    kids: [{ col: PLAYER_COLORS[0], size: 1.5, pop: 0, lean: 0.5, hand: { x: 0.95, y: 0.75, z: ME }, x: 1.4, y: 1.6 }] };
  if (!picture(c, W, H, shown)) flat(c, W, H, shown);
}

const made = (f) => { const p = new LP(LOOK); f(p); return p.build(); };
/* a racket in one colour, held at (0, 0) and pointing up, the middle of its head 0.62 up; a fist round the handle in the same colour when a child holds it */
const racket = (skin, fist) => made(p => {
  p.add(new THREE.TorusGeometry(0.29, 0.035, 8, 28), skin, { y: 0.62, sy: 1.18 });
  for (let k = -3; k <= 3; k++){ const d = k * 0.075, h = Math.sqrt(1 - (d / 0.29) ** 2) * 0.29; p.add(shapes.cyl(0.006, 0.006, h * 2.36, 4), 'earth.snow', { x: d, y: 0.62 }); p.add(shapes.cyl(0.006, 0.006, h * 2, 4), 'earth.snow', { y: 0.62 + d * 1.18, rz: Math.PI / 2 }); }
  for (const s of [-1, 1]) p.add(shapes.cyl(0.022, 0.022, 0.2, 6), skin, { x: s * 0.06, y: 0.23, rz: -s * 0.6 });
  p.cy(0.032, 0.036, 0.4, 'earth.snow', { y: 0 }); if (fist) p.rb(0.2, 0.18, 0.2, skin, { y: -0.03 }, 0.08);
});
/* a tennis ball: a white seam round a ball (one wavy line on it) */
function tennisBall(){
  const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position, out = new Float32Array(p.count * 3), a = col('meadow.sunlit').clone().lerp(col('touch.sunflower'), 0.25), b = col('earth.snow');
  for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i); (Math.abs(y - 0.55 * Math.sin(2 * Math.atan2(z, x))) < 0.09 ? b : a).toArray(out, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3)); return g;
}

class Court {
  constructor(){
    this.canvas = makeCanvas(2, 2); this.renderer = makeRenderer(this.canvas, LOOK); if (!this.renderer) return; this.key = '';
    const S = this.scene = new THREE.Scene(), L = LOOK.light, sun = new THREE.DirectionalLight(col(L.sun), L.sunI); this.camera = new THREE.PerspectiveCamera(2 * Math.atan(0.5 / LENS) * 180 / Math.PI, 1, 0.2, 40); this.camera.position.set(0, EYE, 0);
    sun.position.set(-8, 12, 14); S.add(new THREE.HemisphereLight(col('earth.snow'), col(L.hemiGround), L.hemi * 1.5), sun);
    this.lit = litMaterial(LOOK); this.gold = litMaterial(LOOK); this.gold.color.set(color('sky.sunGlow')); this.gold.emissive.set(color('ui.gold')); this.gold.emissiveIntensity = 0.45; this.toy = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.shade = new THREE.MeshBasicMaterial({ map: blobTexture(true), color: color('shade.shadow'), transparent: true, opacity: 0.34, depthWrite: false }); this.dot = new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2);
    this.glow = new THREE.SpriteMaterial({ map: blobTexture(true), color: color('sky.sunGlow'), transparent: true, opacity: 0.6, depthWrite: false });
    /* the net: its picture on one card */
    const X = SIDE + 0.6, w = 1024, h = Math.round(w * NET_H / X / 2), im = newCanvas(w, h), g = im.getContext('2d'); g.strokeStyle = color('earth.snow'); g.globalAlpha = 0.55; g.lineWidth = 1.6; g.beginPath();
    for (let x = 0; x <= w; x += 15){ g.moveTo(x, 0); g.lineTo(x, h); } for (let y = 0; y < h; y += 15){ g.moveTo(0, y); g.lineTo(w, y); } g.stroke(); g.globalAlpha = 1; g.fillStyle = color('earth.snow'); g.fillRect(0, 0, w, h * 0.12); g.fillRect(w / 2 - 4, 0, 8, h);
    const tex = new THREE.CanvasTexture(im); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const net = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, NET_H), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); net.position.set(0, NET_H / 2, -NET); net.renderOrder = 5; S.add(net);
    S.add(Object.assign(new THREE.Mesh(made(p => { for (const s of [-1, 1]) p.cy(0.07, 0.07, NET_H + 0.12, 'shade.ink', { x: s * X, y: NET_H / 2 + 0.05, z: -NET }); }), this.lit)));
    /* Cubo, dressed for it: a white shirt, a headband, and his racket in the hand on our left */
    const R = this.cubo = buildCharacter(LOOK, CUBO_PLAYS); S.add(R.root); this.under = this.blob();
    const wear = (part, name, [fw, fh, fd], y) => { const b = part.geometry.boundingBox || (part.geometry.computeBoundingBox(), part.geometry.boundingBox), s = b.getSize(new THREE.Vector3()), m = b.getCenter(new THREE.Vector3()); part.add(new THREE.Mesh(made(p => p.rb(s.x * fw, s.y * fh, s.z * fd, name, { x: m.x, y: m.y + s.y * y, z: m.z }, 0.05)), this.lit)); };
    wear(R.m.head, 'earth.snow', [1.06, 0.16, 1.06], 0.27); wear(R.m.body, 'earth.snow', [1.1, 0.98, 1.12], 0.02); wear(R.m.body, 'thing.teal', [1.13, 0.16, 1.15], 0.05);
    this.bat = new THREE.Mesh(racket('thing.teal'), this.lit); this.bat.scale.setScalar(1.25); S.add(this.bat);
    this.geo = tennisBall(); this.balls = []; this.kids = PLAYER_COLORS.map(() => { const m = new THREE.Mesh(undefined, this.lit); m.renderOrder = 10; S.add(m); return m; });
  }
  blob(){ const b = new THREE.Mesh(this.dot, this.shade); b.position.y = 0.02; b.renderOrder = 1; this.scene.add(b); return b; }
  ball(n){
    if (!this.balls[n]){ const m = new THREE.Mesh(this.geo, this.lit); m.glow = new THREE.Sprite(this.glow); m.glow.scale.setScalar(3.4); m.add(m.glow); m.under = this.blob(); this.scene.add(m); this.balls[n] = m; }
    return this.balls[n];
  }
  draw(W, H, dpr, { t, dt, cubo, balls, kids }){
    const cam = this.camera, key = [W, H, dpr, themeOn(PLACE.theme)].join();
    if (key !== this.key){
      this.key = key; this.renderer.setSize(Math.round(W * dpr), Math.round(H * dpr), false); cam.aspect = W / H; cam.setViewOffset(W, H, 0, (0.5 - HORIZON) * H, W, H);
      const still = newCanvas(Math.round(W * dpr), Math.round(H * dpr)), g = still.getContext('2d'); g.scale(dpr, dpr); scene(g, W, H, false);      /* (what stands still, drawn once for this size) */
      this.scene.background?.dispose(); (this.scene.background = new THREE.CanvasTexture(still)).colorSpace = THREE.SRGBColorSpace;
    }
    const { z = HIM, x, ready, swing, oops, run, joy } = cubo, R = this.cubo, hit = Math.sin(swing * Math.PI);
    poseCharacter(R, LOOK, { X: x + 0.9, Z: z, t: oops ?? t, pose: joy ? 'cheer' : oops != null ? 'jump' : run ? 'run' : 'stand', scale: TALL, air: oops != null ? Math.sin(Math.min(1, oops / 0.8) * Math.PI) * 0.5 : 0, turn: Math.PI - run * 0.5 + (ready - swing) * 0.4 }, dt);
    /* his arm out to the side with the racket in it: back as the ball comes, then through it */
    const lean = joy || oops != null ? 0.4 : 0.5 + ready * 0.7 - hit * 1.6, up = joy || oops != null ? 1.9 + R.root.position.y : 1.25 + hit * 0.3; if (up < 1.8) R.m.armR.rotation.set(0.5, 0, 0.8 + ready * 0.3 - hit * 0.5);
    this.bat.position.set(x + 0.9 - 1.05 + hit * 0.35, up, 0.45 - z); this.bat.rotation.set(-0.15, 0, lean);
    this.under.position.set(x + 0.9, 0.02, -z); this.under.scale.set(1.1, 1, 0.8);
    balls.forEach((b, n) => {
      const m = this.ball(n), toy = b.kind === 'beach' && model('base-ball'), r = b.r * Math.max(0.01, b.a); if (toy && !toy.boundingSphere) toy.computeBoundingSphere();
      m.visible = m.under.visible = true; m.geometry = toy || this.geo; m.material = toy ? this.toy : b.kind === 'gold' ? this.gold : this.lit; m.glow.visible = b.kind === 'gold' || !!b.hot;
      m.position.set(b.x, b.y + b.r, -b.z); m.rotation.set(b.turn, b.turn * 0.3, 0); m.scale.setScalar(toy ? r / toy.boundingSphere.radius : r); m.under.position.set(b.x, 0.02, -b.z); m.under.scale.setScalar(r * 1.1);
    });
    for (const b of this.balls.slice(balls.length)) b.visible = b.under.visible = false;
    this.kids.forEach((m, i) => {
      const k = kids[i]; m.visible = !!k; if (!k) return;
      if (m.col !== k.col){ m.col = k.col; m.geometry = racket(new THREE.Color(k.col), true); }
      m.position.set(k.hand.x, k.hand.y, -k.hand.z); m.rotation.set(-0.25 - k.pop * 0.5, 0, -k.lean); m.scale.setScalar(k.size);
    });
    this.renderer.render(this.scene, cam);
  }
}
