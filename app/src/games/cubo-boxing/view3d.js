/* Cubo Boxing in 3D: a bouncy ring in the snow, one giant Cubo with two giant pads, and each child's gloves. Every shape is made in code; the hills behind are the kit's painted winter.
   picture(c, W, H, shown) draws what the game hands it and says whether it could; without WebGL the game draws the flat picture (art.js). Places are in metres: x right, y up, z away from us.
   What bends (a pad, the ropes) has a second shape it is drawn part of the way to. */
import * as THREE from 'three';
import { alpha, clamp, color, crew, CUBO_PLAYS, lerp, newCanvas, pic, PLAYER_COLORS, themeOn } from '../../../kit/index.js';
import { blobTexture, buildCharacter, disposeCharacter, dprOf, Governor, LOOK, makeCanvas, makeRenderer, Parts, poseCharacter, shapes, show3D, webglAvailable } from '../../../kit/3d.js';
import { BACK, EYE, flat, hills, HORIZON, LENS } from './art.js';

const SIDE = 8.3, LONG = BACK + 3, FAR = 90, ROPES = [[2.55, 'toy.red'], [1.75, 'earth.snow'], [0.95, 'toy.red']], CROWD = 14, ARM = 0.25;      /* the ring's half width and its length, how far the hills hang; the ropes' heights; how long a small Cubo's arm is */
let art = null; export const ring = () => art;

export function picture(c, W, H, shown){
  if (art === false || typeof document === 'undefined') return false;
  if (!art){ art = webglAvailable() && new Ring(); if (!art || !art.renderer) return art = false; }
  art.draw(W, H, dprOf(c), shown); show3D(c, art.canvas, W, H); return true;
}
/* the cover: a glove lands in the middle of a pad */
export function cover(c, W, H){
  const near = W < H * 1.4 ? 0.7 : 1, shown = { t: 0.4, eye: 0, push: 0, joy: 0, cubo: { x: 0.3, z: 10.6, y: 0.1, tall: 4.6, turn: 0.06, rock: 0.16, tilt: -0.1, wow: true, give: 0 }, smack: null,
    pads: [{ side: -1, x: -2.1 * near, y: 2.7, z: 8.9, r: 1.3, squash: 0.8, lit: true }, { side: 1, x: 2.5 * near, y: 2.2, z: 8.9, r: 1.2, squash: 0, lit: true }],
    gloves: [{ i: 0, side: -1, col: PLAYER_COLORS[0], x: -1.9 * near, y: 2.6, z: 8, r: 0.75, out: 1 }, { i: 0, side: 1, col: PLAYER_COLORS[0], x: 0.95 * near, y: 1.3, z: 4.4, r: 0.42, out: 0 }] };
  shown.smack = { x: shown.pads[0].x, y: 2.7, z: 8.45, u: 0.3, size: 1.3 }; shown.flash = { x: shown.pads[0].x, y: 2.7, z: 8.9, a: 0.9, turn: 0.1 }; if (!picture(c, W, H, shown)) flat(c, W, H, shown);
}

const tone = (n) => new THREE.Color(color(n)), parts = (f) => { const p = new Parts(); f(p); return p.build(); };
const paper = (w, h, draw) => { const cv = newCanvas(w, h); draw(cv.getContext('2d'), w, h); return Object.assign(new THREE.CanvasTexture(cv), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }); };
/* the second shape: every point moved by f(x, y, z) -> [x, y, z] */
const bends = (g, f) => { const p = g.attributes.position, to = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) to.set(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3); g.morphAttributes.position = [new THREE.BufferAttribute(to, 3)]; return g; };

/* a glove pointing up the z line, 1 from its middle to its knuckles, in white and grey to be coloured (the right hand's: its thumb on the left); the cuff is its own shape, always white */
const glove = () => parts(p => { p.add(shapes.sphere(1, 22, 16), 'earth.snow', { y: 0.09, z: 0.18, sy: 0.98, sz: 1.08 }); p.add(shapes.sphere(0.82, 18, 12), 'earth.snow', { z: -0.36 }); p.add(shapes.capsule(0.3, 0.6, 5, 12), 'earth.snow', { x: 0.9, y: 0.34, z: 0.05, rx: Math.PI / 2 - 0.2, ry: 0.25 }); });
const cuff = () => parts(p => p.add(shapes.torus(0.48, 0.19, 10, 24), 'earth.snow', { z: -1.08 }));
/* a pad facing us, 1 from its middle to its edge: a fat cushion with a target; bent, its middle is punched in */
const RED = ['toy.yellow', 'toy.red', 'earth.snow', 'toy.red'], GOLD = ['toy.red', 'earth.snow', 'toy.yellow', 'toy.yellow'];
function pad(names){
  const line = [[0, 0.34], [0.12, 0.34], [0.219, 0.338], [0.221, 0.338], [0.3, 0.334], [0.409, 0.329], [0.411, 0.329], [0.52, 0.318], [0.629, 0.3], [0.631, 0.3], [0.72, 0.275], [0.86, 0.19], [0.95, 0.09], [1, -0.05], [0.95, -0.2], [0.8, -0.3], [0, -0.34]];
  const g = new THREE.LatheGeometry(line.reverse().map(([r, z]) => new THREE.Vector2(r, z)), 40).rotateX(Math.PI / 2), p = g.attributes.position, tint = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++){ const d = Math.hypot(p.getX(i), p.getY(i)); tone(names[p.getZ(i) < 0.12 ? 3 : d < 0.22 ? 0 : d < 0.41 ? 1 : d < 0.63 ? 2 : 3]).toArray(tint, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(tint, 3)); return bends(g, (x, y, z) => { const d = x * x + y * y; return [x * 1.12, y * 1.12, z > 0 ? z - 0.5 * Math.exp(-d * 5) : z]; });
}
/* the comic star of a punch that lands */
const star = (names) => parts(p => names.forEach(([r, n], k) => { const s = new THREE.Shape(); for (let q = 0; q < 22; q++){ const a = q * Math.PI / 11, d = r * (q % 2 ? 0.61 : q % 4 ? 0.85 : 1); s[q ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } p.add(new THREE.ShapeGeometry(s), n, { z: k * 0.02 }); }));
/* one of the crowd: a snow person in a woolly hat, small and pale so the eye stays on Cubo */
const snowPerson = (hat) => parts(p => {
  const far = (n) => tone(n).lerp(tone('sky.horizon'), 0.45); p.add(shapes.sphere(0.72, 12, 8), 'earth.snow', { y: 0.5 }); p.add(shapes.sphere(0.54, 12, 8), 'earth.snow', { y: 1.35 }); p.add(shapes.sphere(0.56, 12, 6), far(hat), { y: 1.62, sy: 0.75 });
  for (const s of [-1, 1]){ p.add(shapes.sphere(0.08, 6, 4), far('shade.ink'), { x: s * 0.19, y: 1.42, z: 0.5 }); p.add(shapes.capsule(0.05, 0.6, 2, 5), far('fur.brown'), { x: s * 0.78, y: 1.25, rz: -s * 0.7 }); } p.add(shapes.cone(0.09, 0.4, 6), far('toy.orange'), { y: 1.3, z: 0.66, rx: Math.PI / 2 });
});

class Ring {
  constructor(){
    this.canvas = makeCanvas(2, 2); this.renderer = makeRenderer(this.canvas, LOOK); if (!this.renderer) return;
    this.gov = new Governor({ tiers: [{ pr: 1 }, { pr: 0.75 }, { pr: 0.5 }] }); this.last = 0; this.key = ''; this.o = new THREE.Object3D(); this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
    const S = this.scene = new THREE.Scene(), cam = this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, 120), shiny = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, ...o }), dull = new THREE.MeshLambertMaterial({ vertexColors: true }); cam.position.y = EYE;
    const sun = new THREE.DirectionalLight(tone('earth.snow').lerp(tone('sky.sunGlow'), 0.4), 2.1); sun.position.set(-6, 9, 11); S.add(sun, new THREE.HemisphereLight(color('earth.snow'), color('sky.horizon'), 2.7));      /* (no reflections and no cast shadows: they were half of every frame's work) */
    const lit = this.lit = shiny(), mesh = (g, m, o = {}) => { const k = Object.assign(new THREE.Mesh(g, m), { frustumCulled: false }, o); S.add(k); return k; }, plain = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    const sky = new THREE.PlaneGeometry(1.8, 3), uv = sky.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * 1.8 - 0.4, uv.getY(i) * 3 - 1);      /* (more than fits the screen, for when the camera looks up) */
    this.hills = mesh(sky, plain({ depthWrite: false }), { renderOrder: 2 }); this.rays = mesh(new THREE.PlaneGeometry(80, 80), plain({ map: paper(512, 512, rays), transparent: true, depthWrite: false }), { renderOrder: -8 }); this.edge = mesh(this.still(), dull);
    this.floor = mesh(new THREE.PlaneGeometry(SIDE * 2, LONG).rotateX(-Math.PI / 2), plain({ map: paper(1024, 1536, mat), color: new THREE.Color(1.25, 1.25, 1.25) }), { renderOrder: 1 }); this.floor.position.z = LONG / 2 - BACK;
    this.ropes = mesh(backRopes(), dull); const blob = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shade = plain({ map: blobTexture(true), color: color('shade.shadow'), opacity: 0.42, transparent: true, depthWrite: false }); this.shades = [0, 1, 2, 3].map(() => mesh(blob, shade, { renderOrder: 2 }));      /* (soft shadows on the mat: Cubo's, his pads', the giant glove's) */
    this.crowd = ['toy.red', 'touch.lagoon'].map(hat => { const m = new THREE.InstancedMesh(snowPerson(hat), dull, CROWD / 2); m.frustumCulled = false; S.add(m); return m; });
    /* the giant Cubo: his arms are ours, so they reach wherever the pads are */
    const k = this.cubo = buildCharacter(LOOK, CUBO_PLAYS); S.add(k.root); k.m.armL.visible = k.m.armR.visible = false; k.m.head.add(new THREE.Mesh(parts(p => { p.add(shapes.rbox(0.56, 0.095, 0.535, 0.045, 3), 'toy.red', { y: 0.135 }); for (const a of [1.7, 1.1]) p.add(shapes.capsule(0.03, 0.17, 4, 8), 'toy.red', { x: 0.33, y: 0.19 - a * 0.05, z: 0.18, rz: a }); }), lit));
    this.faces3 = { smile: k.m.face, wow: k.m.faceWow }; for (const [n, eyes, mouth] of [['fierce', 'star', 'grin'], ['tired', 'sleepy', 'o']]){ const f = buildCharacter(LOOK, { ...CUBO_PLAYS, face: { eyes, mouth } }).m.face; f.material = k.lit; k.m.head.add(f); this.faces3[n] = f; }
    this.faces3.fierce.add(new THREE.Mesh(parts(p => { for (const s of [-1, 1]) p.add(shapes.rbox(0.15, 0.034, 0.03, 0.014, 1), 'shade.ink', { x: s * 0.115, y: 0.082, z: -0.262, rz: s * 0.38 }); }), lit));
    const arm = parts(p => p.add(shapes.capsule(0.5, 1, 4, 12), 'fav.orange', { sy: 0.5 })), faces = this.faces = [pad(RED), pad(GOLD)]; this.arms = [0, 1].map(() => mesh(arm, k.lit));
    this.pads = [0, 1].map(() => mesh(faces[0], shiny())); const white = [[1.42, 'earth.snow'], [1.16, 'toy.yellow'], [0.9, 'toy.cream']];
    this.smack = mesh(star(white), plain({ vertexColors: true, transparent: true, depthWrite: false }), { renderOrder: 3 });
    const fist = glove(), wrist = cuff(), swoosh = new THREE.CylinderGeometry(1, 0.25, 1, 20, 1, true).translate(0, -0.5, 0), q = swoosh.attributes.position, fade = new Float32Array(q.count * 4).fill(1); for (let i = 0; i < q.count; i++) fade[i * 4 + 3] = q.getY(i) > -0.5 ? 0.5 : 0; swoosh.setAttribute('color', new THREE.BufferAttribute(fade, 4));
    this.mitt = new THREE.Group(); S.add(this.mitt); for (const [a, m] of [[fist, shiny({ color: color('toy.red') })], [wrist, lit]]){ const n = new THREE.Mesh(a, m); n.frustumCulled = false; this.mitt.add(n); }
    this.kids = PLAYER_COLORS.map(col => { const skin = shiny({ color: col }), wind = plain({ color: tone('earth.snow').lerp(new THREE.Color(col), 0.45), vertexColors: true, transparent: true, depthWrite: false }); return [0, 1].map(() => { const g = new THREE.Group(); S.add(g); for (const [a, m] of [[fist, skin], [wrist, lit]]){ const n = new THREE.Mesh(a, m); n.frustumCulled = false; g.add(n); } return { g, skin, wind: mesh(swoosh, wind, { renderOrder: 4 }) }; }); });
  }
  /* what never moves: the ring's edge, the side ropes, the fat posts with snow on them */
  still(){
    return parts(p => {
      const along = (r, x, y, n) => p.add(shapes.cyl(r, r, BACK + 2, 14).rotateX(Math.PI / 2), n, { x, y, z: 1 - BACK / 2 }); p.add(shapes.cyl(0.34, 0.34, SIDE * 2, 14).rotateZ(Math.PI / 2), 'earth.snow', { y: -0.05, z: -BACK });
      for (const s of [-1, 1]){
        along(0.34, s * SIDE, -0.05, 'earth.snow'); for (const [y, n] of ROPES) along(0.17, s * SIDE, y, n);
        const line = Array.from({ length: 41 }, (_, k) => new THREE.Vector2(0.44 + 0.22 * Math.abs(Math.sin(k / 40 * 5 * Math.PI)), k / 40 * 3.1));
        for (let k = 0; k < 5; k++) p.add(new THREE.LatheGeometry(line.slice(k * 8, k * 8 + 9), 20), k % 2 ? 'earth.snow' : 'toy.red', { x: s * SIDE, z: -BACK });
        p.add(shapes.sphere(0.5, 16, 12), 'toy.yellow', { x: s * SIDE, y: 3.45, z: -BACK }); p.add(shapes.sphere(0.42, 14, 10), 'earth.snow', { x: s * SIDE, y: 3.8, z: -BACK, sy: 0.45 }); p.add(shapes.sphere(0.72, 16, 8), 'earth.snow', { x: s * SIDE, y: 3.05, z: -BACK, sy: 0.2 });
      }
    });
  }
  size(W, H, w, h){
    const cv = newCanvas(w, h), g = cv.getContext('2d'), m = this.hills.material, tall = FAR / LENS, cam = this.camera; g.scale(w / W, h / H); hills(g, W, H); this.renderer.setSize(w, h, false); cam.aspect = W / H;
    m.map?.dispose(); m.map = Object.assign(new THREE.CanvasTexture(cv), { colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter, wrapS: THREE.MirroredRepeatWrapping }); m.needsUpdate = true; this.hills.scale.set(tall * W / H * 1.06, tall * 1.06, 1);
  }
  /* the children's own Cubos, there only for the entrance */
  enter(on, t, dt){
    this.crew2 ||= []; if (!on.length && this.crew2.length){ for (const k of this.crew2) if (k){ this.scene.remove(k.root); disposeCharacter(k); } this.crew2 = []; }
    for (const { i, x, y, z, tall, hands, landed } of on){
      let k = this.crew2[i]; if (!k){ k = this.crew2[i] = buildCharacter(LOOK, crew.lookOf(i)); this.scene.add(k.root); }
      k.root.visible = tall > 0.02 && y < 8; poseCharacter(k, LOOK, { X: x, Z: z, t: t + i, pose: 'stand', air: y, scale: tall, turn: Math.PI }, dt); if (landed > 0) k.root.scale.y *= 1 - Math.exp(-landed * 8) * Math.cos(landed * 18) * 0.25;
      /* his own arms, reaching to his gloves (he faces us, so his left is on our right) */
      for (const [arm, h] of [[k.m.armR, hands[0]], [k.m.armL, hands[1]]]){ const to = this.v.set(-h.x, h.y, -h.z).sub(arm.position); arm.scale.set(1, to.length() / ARM, 1); arm.quaternion.setFromUnitVectors(this.up, to.normalize().negate()); }
    }
  }
  /* the opposite corner is the blue one: the same ring with its red in blue */
  blue(on){
    this.tints ||= [this.edge, this.ropes].map(({ geometry: g }) => { const red = g.attributes.color, blue = red.clone(), r = tone('toy.red'), b = tone('toy.blue'); for (let k = 0; k < red.count; k++) if (Math.abs(red.getX(k) - r.r) + Math.abs(red.getY(k) - r.g) < 0.02) blue.setXYZ(k, b.r, b.g, b.b); return { g, red, blue }; });
    for (const { g, red, blue } of this.tints) g.setAttribute('color', on ? blue : red);
  }
  draw(W, H, dpr, { t, eye, push, joy, cubo, pads, gloves, smack, flash, mitt, low = 0, cam: from = null, crew: on = [], corner = false }){
    const now = performance.now(), dt = clamp((now - this.last) / 1000, 0, 0.1), cam = this.camera; this.gov.frame(now - this.last); this.last = now;
    const s = Math.min(dpr, 1920 / W) * this.gov.cfg.pr, w = Math.round(W * s), h = Math.round(H * s), key = [w, h, W, H, themeOn('winter'), !!pic('sun'), !!pic('pine-snow')].join(); if (key !== this.key){ this.key = key; this.size(W, H, w, h); }
    /* a small push in on a good punch; the hills go most of the way with us, so the ring slides in front of them */
    const z = 1 + push * 0.035; cam.position.set(eye, EYE - low, 0); cam.setViewOffset(W, H, W * (1 - 1 / z) / 2, (0.5 - HORIZON) * H + H * (1 - 1 / z) * 0.35, W / z, H / z); this.hills.position.set(eye * 0.75, EYE - low * 0.9 - (0.5 - HORIZON) * FAR / LENS, -FAR); cam.rotation.set(0, 0, 0); this.hills.rotation.y = this.hills.material.map.offset.x = 0;
    if (from){ const { yaw } = from; cam.position.set(from.x, from.y, -from.z); cam.rotation.set(from.pitch, yaw, 0, 'YXZ'); this.hills.position.set(from.x - Math.sin(yaw) * FAR, from.y - (0.5 - HORIZON) * FAR / LENS, -from.z - Math.cos(yaw) * FAR); this.hills.rotation.y = yaw; this.hills.material.map.offset.x = -yaw * 0.7 + corner * 0.9; }
    this.enter(on, t, dt); this.blue(corner); this.cubo.root.visible = !corner; for (const g of [...this.pads, ...this.arms]) g.visible = !corner;
    for (let k = 0; k < CROWD; k++){
      const s = k % 2 ? 1 : -1, n = k >> 1, o = this.o, x = 11 + n * 5.5 + k * 37 % 5 * 0.5, hop = Math.abs(Math.sin(t * (3 + joy * 5) + k * 1.7)) * (0.12 + joy * 0.7);      /* (their feet on the bank of snow in the hills' picture) */
      o.position.set(eye * 0.75 + s * x, EYE - 3 + x * 0.05 + hop, -79); o.rotation.y = -s * 0.15; o.scale.setScalar(1.3 + k * 7 % 3 * 0.12); o.updateMatrix(); this.crowd[k % 2].setMatrixAt(n, o.matrix);
    }
    for (const c of this.crowd) c.instanceMatrix.needsUpdate = true;
    const { m } = this.cubo; poseCharacter(this.cubo, LOOK, { X: cubo.x, Z: cubo.z, t, pose: 'stand', scale: cubo.tall, air: cubo.y, turn: Math.PI + cubo.turn, rot: -cubo.rock }, dt); this.cubo.root.rotation.z = cubo.tilt; this.cubo.root.scale.y *= 1 + (cubo.puff || 0);
    for (const n in this.faces3) this.faces3[n].visible = n === (cubo.wow ? 'wow' : cubo.face || 'smile'); for (const [n, s] of [[m.legL, 1], [m.legR, -1]]) n.rotation.x = clamp(-s * cubo.tilt * 5 - cubo.rock * 1.6, -1, 0.5) + (cubo.steps || 0) * s; this.cubo.root.updateMatrixWorld(true); this.ropes.morphTargetInfluences[0] = cubo.give;
    pads.forEach((p, n) => {
      const g = this.pads[n], arm = this.arms[n], held = mitt?.side === p.side && mitt, from = m.body.localToWorld(this.v.set(-p.side * 0.2, 0.1, 0)), long = (held ? this.w.set(held.x, held.y, -held.z) : this.w.set(p.x, p.y, -p.z - 0.3)).sub(from); g.visible = !held && !corner; g.position.set(p.x, p.y, -p.z); g.lookAt(eye * 0.6 + p.x * 0.35, 2.6, 0); g.scale.setScalar(p.r); g.morphTargetInfluences[0] = p.squash;
      g.geometry = this.faces[+!!p.gold]; g.material.color.setScalar(p.lit ? 1 : 0.8); arm.scale.set(cubo.tall * 0.12, long.length(), cubo.tall * 0.12); arm.position.copy(from).addScaledVector(long, 0.5); arm.quaternion.setFromUnitVectors(this.up, long.normalize());
    });
    (corner ? on.map(k => ({ ...k, r: 0.8, high: k.y })) : [{ ...cubo, r: 1.9 }, ...pads.map(p => p.side === mitt?.side ? null : { ...p, r: p.r * 1.25 }), mitt && { ...mitt, r: mitt.r * 1.4 }]).concat(null, null, null).slice(0, 4).forEach((o, n) => { const g = this.shades[n]; g.visible = !!o; if (o){ g.position.set(o.x + 0.3, 0.02 + n * 0.004, -o.z - 0.2); const k = o.r * clamp(1.2 - (o.high ?? cubo.y) / 7, 0, 1); g.scale.set(k * 2.3, 1, k * 1.5); } });
    this.rays.visible = !!flash; if (flash){ const f = 80 / flash.z; this.rays.position.set(eye + (flash.x - eye) * f, EYE + (flash.y - EYE) * f, -80); if (from) this.rays.position.set(flash.x, flash.y, -flash.z).sub(cam.position).setLength(80).add(cam.position); this.rays.quaternion.copy(cam.quaternion); this.rays.rotateZ(flash.turn); this.rays.material.opacity = flash.a; this.rays.material.color.set(color(flash.tint || 'earth.snow')); this.rays.scale.setScalar(1.1 + (1 - flash.a) * 0.3); }
    this.mitt.visible = !!mitt; if (mitt){ const g = this.mitt; g.position.set(mitt.x, mitt.y, -mitt.z); g.up.set(0, 1, 0); g.lookAt(mitt.x + mitt.ax, mitt.y + mitt.ay, -mitt.z + mitt.az); g.scale.set(mitt.side * mitt.r, mitt.r, mitt.r); }
    this.smack.visible = !!smack; if (smack){ const { u, size } = smack, k = size * (u < 0.25 ? 0.6 + u * 2 : 1.1 + (u - 0.25) * 0.25); this.smack.position.set(smack.x, smack.y, -smack.z); this.smack.scale.set(k, k, 1); this.smack.rotation.z = smack.turn || 0; this.smack.material.opacity = 1 - clamp((u - 0.45) / 0.55, 0, 1); }
    this.kids.forEach((pair, i) => pair.forEach((k, n) => {
      const g = gloves.find(q => q.i === i && q.side === (n ? 1 : -1)), fast = g?.from && g.out > 0.25; k.g.visible = !!g; k.wind.visible = !!fast; if (!g) return;
      k.g.position.set(g.x, g.y, -g.z); k.g.up.set(0, 0, 1); k.g.lookAt(g.x - g.side * 0.35 * (1 - g.out) + (g.x - (g.from?.x ?? g.x)) * g.out, g.y + 2, -g.z - lerp(0.9, 2.6, g.out)); k.g.scale.set(g.side * g.r, g.r, g.r * (1 - 0.25 * (g.flat || 0)));
      if (g.aim){ k.g.up.set(0, 0.5, -1); k.g.lookAt(g.x + g.aim[0], g.y + g.aim[1], g.aim[2] - g.z); k.g.scale.x *= -1; }      /* (a Cubo facing us: his knuckles point along his arm, his cuff at his wrist, his thumbs still inside) */
      if (fast){ const to = this.v.copy(k.g.position), d = this.w.set(g.from.x, g.from.y, -g.from.z).sub(to), L = d.length(); d.normalize(); k.wind.position.copy(to).addScaledVector(d, g.r * 1.5); k.wind.quaternion.setFromUnitVectors(this.up, d.negate()); k.wind.scale.set(g.r * 0.62, Math.max(0.01, L - g.r * 1.5), g.r * 0.62); k.wind.material.opacity = g.out; }
    }));
    this.renderer.render(this.scene, cam);
  }
}
/* the ropes with enough rings along them to bend: straight, and pushed back by Cubo in the middle */
function backRopes(){
  const g = parts(p => ROPES.forEach(([y, n]) => p.add(new THREE.CylinderGeometry(0.17, 0.17, SIDE * 2, 10, 24).rotateZ(Math.PI / 2), n, { y, z: -BACK }))); return bends(g, (x, y, z) => [x, y, z - 2.1 * Math.cos(clamp(x / SIDE, -1, 1) * Math.PI / 2) ** 2]);
}
/* the rays that shoot out behind a pad when a punch lands */
function rays(g, w){
  const m = w / 2, k = g.createRadialGradient(m, m, 0, m, m, m); k.addColorStop(0, alpha('earth.snow', 0.95)); k.addColorStop(1, alpha('earth.snow', 0)); g.fillStyle = k;
  for (let n = 0; n < 16; n++){ const a = n * Math.PI / 8, d = n % 2 ? 0.045 : 0.085; g.beginPath(); g.moveTo(m, m); g.lineTo(m + Math.cos(a - d) * m, m + Math.sin(a - d) * m); g.lineTo(m + Math.cos(a + d) * m, m + Math.sin(a + d) * m); g.fill(); }
}
/* the mat: two pale blues in squares, and a big snowflake */
function mat(g, w, h){
  const q = w / 8; for (let i = 0; i < 96; i++){ g.fillStyle = color((i + (i >> 3)) % 2 ? 'sky.clear' : 'sky.mid'); g.fillRect(i % 8 * q, (i >> 3) * q, q, q); }
  g.translate(w / 2, h * 0.5); g.lineCap = 'round'; g.strokeStyle = color('earth.snow'); g.globalAlpha = 0.6; g.lineWidth = 22; g.beginPath(); g.arc(0, 0, w * 0.3, 0, 7); g.stroke();
  for (let k = 0; k < 6; k++){ g.save(); g.rotate(k * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -w * 0.23); for (const [y, l] of [[0.1, 0.055], [0.165, 0.05]]) for (const d of [-1, 1]){ g.moveTo(0, -w * y); g.lineTo(d * w * l, -w * (y + l)); } g.stroke(); g.restore(); }
}
