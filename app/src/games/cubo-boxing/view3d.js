/* Cubo Boxing in 3D: the ring, a Cubo for each child with his pads, cushion and foam noodle, and each child's see-through gloves. Every shape is made in code; the night behind is the kit's painted one.
   picture(c, W, H, shown) draws what the game hands it and says whether it could; without WebGL the game draws the flat picture (art.js).
   The eyes stand still, so the night and the ring are drawn once for a size and kept; only what moves is drawn each frame. A place is a spot in the picture (px) and how far off it is (z, 1: D metres). */
import * as THREE from 'three';
import { alpha, clamp, color, CUBO_PLAYS, lerp, newCanvas, PLAYER_COLORS, themeOn } from '../../../kit/index.js';
import { blobTexture, buildCharacter, col, dprOf, glassMaterial, Governor, litMaterial, LOOK, LP, makeCanvas, makeRenderer, poseCharacter, shapes, webglAvailable } from '../../../kit/3d.js';
import { BACK, flat, HORIZON, night, PLACE } from './art.js';

const EYE = 1.5, D = 5, PER = (1 - HORIZON) / EYE, FOCAL = PER * D;      /* the eyes' height, how far ahead z = 1 is, a metre there, and the camera's length (shares of H) */
const CUBO = 1.5, PAD = 1.28, GLOVE = 0.92, FAR = (1 - HORIZON) / (BACK - HORIZON), POST = 4.3, NOODLE = 2;      /* how far off Cubo, his pads, our gloves and the back of the ring are; its posts (m from the middle), the noodle's length (of a Cubo 2.4 m tall) */
const STEPS = [1, 0.75, 0.5].map(pr => ({ pr }));                          /* a slow machine draws a smaller picture */
let art = null;

export function picture(c, W, H, shown){
  if (art === false || typeof document === 'undefined') return false;
  if (!art){ art = webglAvailable() && new Ring(); if (!art || !art.renderer) return art = false; }
  art.draw(W, H, dprOf(c), shown); c.drawImage(art.canvas, 0, 0, W, H); return true;
}
/* the cover: a glove lands on a lit pad */
export function cover(c, W, H){
  const size = H * 1.5, x = W / 2, y = H * 0.55, pad = (side, dx, dy, lit) => ({ side, lit, gold: false, x: x + dx * H, y: y + dy * H });
  const shown = { t: 0.4, size, kids: [{ x, col: PLAYER_COLORS[0], knock: 0, pads: [pad(-1, -0.27, -0.13, true), pad(1, 0.28, 0.02, true)],
    hands: [{ x: x - H * 0.3, y: H * 0.72, side: -1, out: 0, rot: -0.3 }, { x: x + H * 0.33, y: H * 0.7, side: 1, out: 0.4, rot: 0.2 }] }] };
  if (!picture(c, W, H, shown)) flat(c, W, H, shown);
}

const made = (f) => { const p = new LP(LOOK); f(p); return p.build(); };
/* a boxing glove from behind in the child's colour, half a hand wide = 1 (the right hand's: the thumb on the left), with a white cuff */
const glove = (skin) => made(p => {
  p.rb(1.9, 1.9, 1.5, skin, { y: 0.2 }, 0.72); p.add(shapes.capsule(0.36, 0.6, 5, 12), skin, { x: -0.92, y: 0.05, z: -0.25, rz: 0.35 });
  p.rb(1.45, 0.75, 1.15, 'earth.snow', { y: -0.95 }, 0.28); p.rb(1.5, 0.16, 1.2, skin, { y: -0.95 }, 0.07);
});
/* a punching pad, facing us, 1 across from the middle: a fat cushion with a ring and a spot to aim at */
const pad = (face, mark) => made(p => { const disc = (r, d, c, z) => p.add(shapes.cyl(r, r, d, 28), c, { rx: Math.PI / 2, z }); p.add(shapes.torus(0.86, 0.17, 8, 28), face, {}); disc(0.9, 0.26, face, 0); disc(0.6, 0.04, mark, 0.14); disc(0.4, 0.04, face, 0.17); disc(0.18, 0.04, mark, 0.2); });

class Ring {
  constructor(){
    this.canvas = makeCanvas(2, 2); this.renderer = makeRenderer(this.canvas, LOOK); this.cam = new THREE.PerspectiveCamera(2 * Math.atan(0.5 / FOCAL) * 180 / Math.PI, 16 / 9, 0.5, 60); this.cam.position.y = EYE;
    this.gov = new Governor({ tiers: STEPS }); this.at = 0; this.key = '';
    const S = this.scene = new THREE.Scene(), l = LOOK.light, sun = new THREE.DirectionalLight(col('sky.sun'), l.sunI); sun.position.set(-4, 6, 12); S.add(new THREE.HemisphereLight(col('earth.snow'), col('sky.high'), 2.1), sun);
    const lit = this.lit = litMaterial(LOOK), clear = litMaterial(LOOK), near = new THREE.MeshBasicMaterial({ colorWrite: false }); clear.transparent = true; clear.opacity = 0.74;
    const glow = this.glowing = litMaterial(LOOK); glow.emissive.set(color('touch.cherry')); glow.emissiveIntensity = 0.35;
    this.still = this.ring(); this.faces = { rest: pad('shade.light', 'earth.snow'), lit: pad('touch.cherry', 'earth.snow'), gold: pad('ui.gold', 'earth.snow') };
    const arm = shapes.capsule(0.5, 1, 4, 10), sleeve = made(p => p.add(arm, 'fav.' + CUBO_PLAYS.colour, { sy: 0.5 })), foam = made(p => { for (let k = 0; k < 8; k++) p.add(shapes.cyl(0.085, 0.085, NOODLE / 8, 12), k % 2 ? 'earth.snow' : 'touch.mint', { rx: Math.PI / 2, z: (k + 0.5) * NOODLE / 8 }); p.sp(0.085, 'earth.snow', { z: NOODLE }); });
    const band = made(p => { p.rb(0.56, 0.085, 0.54, 'touch.cherry', { y: 0.13 }, 0.03); }), shade = glassMaterial(col('shade.shadow'), 0.34, { map: blobTexture(true), offset: true }), round = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
    /* a child's part of the ring. The gloves are see-through: first only how near they are, then their colour, so a thumb never shows through a fist */
    this.lanes = PLAYER_COLORS.map(() => {
      const all = new THREE.Group(), add = (geo, mat = lit) => { const m = new THREE.Mesh(geo, mat); all.add(m); return m; }, cubo = buildCharacter(LOOK, CUBO_PLAYS); S.add(all); all.add(cubo.root);
      cubo.m.armL.visible = cubo.m.armR.visible = false; cubo.m.head.add(new THREE.Mesh(band, lit));
      const hands = [0, 1].map(() => { const g = new THREE.Group(); all.add(g); for (const [k, m] of [near, clear].entries()){ const h = new THREE.Mesh(undefined, m); h.renderOrder = 20 + k; g.add(h); } return g; });
      return { all, cubo, hands, arms: [add(sleeve), add(sleeve)], pads: [add(this.faces.rest), add(this.faces.rest)], places: [null, null], big: add(this.faces.lit), noodle: add(foam), under: add(round, shade), col: null };
    });
  }
  /* what stands still: the mat, the posts with their cushions, three ropes round the back */
  ring(){
    const S = new THREE.Scene(), z = -D * FAR, wood = made(p => {
      p.rb(POST * 2 + 1.6, 0.3, 30, 'sky.clear', { y: -0.15, z: z + 14.4 }, 0.05); p.rb(POST * 2 + 1.7, 0.34, 0.2, 'touch.cherry', { y: -0.18, z: z - 0.6 }, 0.05);
      for (const s of [-1, 1]){ p.cy(0.11, 0.11, 2.35, 'shade.light', { x: s * POST, y: 1.17, z }); p.sp(0.17, 'ui.gold', { x: s * POST, y: 2.4, z }); p.rb(0.42, 1.5, 0.42, s < 0 ? 'touch.cherry' : 'touch.skyBlue', { x: s * (POST - 0.12), y: 1.25, z: z + 0.12 }, 0.14); }
      ['touch.cherry', 'earth.snow', 'touch.skyBlue'].forEach((c, k) => { const y = 1.8 - k * 0.5; p.cy(0.045, 0.045, POST * 2, c, { y, z, rz: Math.PI / 2 }); for (const s of [-1, 1]) p.cy(0.045, 0.045, 12, c, { x: s * POST, y, z: z + 6, rx: Math.PI / 2 }); });
    });
    S.add(new THREE.Mesh(wood, this.lit)); for (const l of this.scene.children) if (l.isLight) S.add(l.clone()); return S;
  }
  /* px in the picture, z times D away -> the ring; and how long px there are */
  to(o, x, y, z){ return o.position.set((x - this.W / 2) / this.m * z, EYE + (HORIZON * this.H - y) / this.m * z, -D * z); }
  size(W, H, dpr){
    const w = Math.round(Math.min(W * dpr, 1920) * this.gov.cfg.pr), key = [W, H, w, themeOn(PLACE)].join(); if (key === this.key) return;
    const h = Math.round(w * H / W), bg = newCanvas(w, h), g = bg.getContext('2d'), k = w / W, tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
    this.key = key; this.W = W; this.H = H; this.m = PER * H; this.renderer.setSize(w, h, false); this.cam.aspect = W / H; this.cam.setViewOffset(W, H, 0, (0.5 - HORIZON) * H, W, H);
    g.scale(k, k); night(g, W, H); this.still.background = tex(bg); this.renderer.render(this.still, this.cam); this.still.background.dispose();
    g.drawImage(this.canvas, 0, 0, W, H); lamps(g, W, H); this.scene.background?.dispose(); this.scene.background = tex(bg);
  }
  draw(W, H, dpr, { t, size, kids }){
    const now = performance.now(), dt = clamp((now - this.at) / 1000, 0, 0.1); if (this.gov.frame(now - this.at)) this.key = ''; this.at = now;
    this.size(W, H, dpr); this.lanes.forEach((l, i) => { l.all.visible = !!kids[i]; if (kids[i]) this.lane(l, kids[i], t + i * 0.7, dt, size); }); this.renderer.render(this.scene, this.cam);
  }
  lane(l, { x, col: tint, hands, pads, big, swing, knock, joy, wow }, t, dt, size){
    const { cubo, noodle } = l, tall = size * 0.44 / this.m * CUBO, X = (x - this.W / 2) / this.m * CUBO + Math.sin(t * 2.2) * tall * 0.04, bob = Math.abs(Math.sin(t * 4.4)) * tall * 0.025, face = Math.atan2(X, D * CUBO), R = size / this.m;
    const wind = swing ? clamp(1 + swing.u, 0, 1) : 0, by = swing ? clamp(swing.u, 0, 1) : 0, s = swing?.side || 1;
    poseCharacter(cubo, LOOK, { X, Z: D * CUBO + knock * 0.18, t, pose: joy ? 'cheer' : 'stand', scale: tall, air: bob, turn: Math.PI - face + (swing ? s * (0.5 * Math.min(1, wind * 3) - 1.1 * by) : 0), rot: 0.22 * knock }, dt);
    cubo.m.faceWow.visible = !!wow; cubo.m.face.visible = !wow; l.under.position.set(X, 0.02, -D * CUBO); l.under.scale.set(tall * 0.42, 1, tall * 0.3);
    /* the noodle: up over his shoulder, then round in front of him at our own height, past our eyes */
    noodle.visible = !!swing; if (swing){ noodle.scale.setScalar(tall * 0.42); const up = Math.min(1, wind * 3) * (1 - Math.min(1, by * 6)); noodle.position.set(X + s * tall * 0.42 * (1 - by * 1.6), lerp(EYE - 0.12, tall * 0.75, up), -D * CUBO + tall * 0.35); noodle.rotation.set(-1.15 * up, s * (1.35 - 2.7 * by), 0, 'YXZ'); }
    /* the pads go where he holds them, his arms after them */
    pads.forEach((p, n) => {
      const m = l.pads[n], arm = l.arms[n], holds = swing && p.side === s, z = PAD + 0.1 * knock, ease = 1 - Math.exp(-dt * 18);
      if (big) this.to(m, big.x + p.side * size * 0.1, big.y, CUBO - 0.08); else this.to(m, p.x, joy ? this.H * 0.4 - Math.abs(Math.sin(t * 7)) * size * 0.05 : p.y, z);
      if (holds) m.position.copy(noodle.position); const was = l.places[n] ||= m.position.clone(); was.lerp(m.position, holds ? 1 : ease); m.position.copy(was);
      m.visible = !holds && !big; m.geometry = this.faces[p.gold ? 'gold' : p.lit ? 'lit' : 'rest']; m.material = p.lit ? this.glowing : this.lit; m.scale.setScalar(R * z * (p.lit ? 0.078 : 0.062)); m.rotation.y = -face;
      const from = SH.set(X + p.side * tall * 0.27, tall * 0.5 + bob, -D * CUBO - knock * 0.18), reach = TO.copy(m.position).sub(from), long = reach.length();
      arm.position.copy(from).addScaledVector(reach, 0.5); arm.quaternion.setFromUnitVectors(UPRIGHT, reach.normalize()); arm.scale.set(tall * 0.13, long, tall * 0.13);
    });
    l.big.visible = !!big; if (big){ this.to(l.big, big.x, big.y, PAD + 0.1 * knock); const r = R * PAD * (0.13 + 0.08 * big.full) * (1 + 0.12 * Math.sin(knock * 9) * knock); l.big.scale.set(r, r, r * (1.4 - 0.5 * knock)); l.big.rotation.y = -face; }
    if (l.col !== tint){ l.col = tint; const geo = glove(new THREE.Color(tint)); l.hands[0].children[0].geometry.dispose(); for (const g of l.hands) for (const h of g.children) h.geometry = geo; }
    l.hands.forEach((g, n) => { const h = hands[n]; g.visible = !!h; if (!h) return; const z = lerp(GLOVE, PAD - 0.12, h.out), r = R * z * 0.062; this.to(g, h.x, h.y, z); g.scale.set(h.side * r, r, r); g.rotation.set(-0.3 - 0.5 * h.out, 0, -h.rot); });
  }
}
const SH = new THREE.Vector3(), TO = new THREE.Vector3(), UPRIGHT = new THREE.Vector3(0, 1, 0);

/* over the ring: two floodlights and a string of lamps between the posts */
function lamps(c, W, H){
  const X = POST * PER / FAR * H, y = H * (HORIZON - (2.45 - EYE) * PER / FAR);
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const s of [-1, 1]){ const x = W / 2 + s * W * 0.42, g = c.createLinearGradient(x, 0, W / 2 - s * W * 0.1, H); g.addColorStop(0, alpha('sky.sunGlow', 0.3)); g.addColorStop(0.75, alpha('sky.sunGlow', 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x - s * W * 0.02, -H * 0.02); c.lineTo(x + s * W * 0.03, -H * 0.02); c.lineTo(W / 2 + s * W * 0.32, H); c.lineTo(W / 2 - s * W * 0.42, H); c.fill(); }
  c.restore(); c.strokeStyle = color('night.shade'); c.lineWidth = H * 0.003; const at = (u) => [W / 2 + (u * 2 - 1) * X, y + Math.sin(u * Math.PI) * H * 0.045];
  c.beginPath(); for (let k = 0; k <= 24; k++) c.lineTo(...at(k / 24)); c.stroke();
  for (let k = 1; k < 14; k++){ const [x, b] = at(k / 14), g = c.createRadialGradient(x, b, 0, x, b, H * 0.035); g.addColorStop(0, alpha('sky.sunGlow', 0.8)); g.addColorStop(1, alpha('sky.sunGlow', 0)); c.fillStyle = g; c.fillRect(x - H * 0.04, b - H * 0.04, H * 0.08, H * 0.08); c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x, b, H * 0.008, 0, 7); c.fill(); }
}
