/* A STILL MOCK-UP of Pop Party in the "soft 3D" look (style D of the look-off): the meadow, balloons, hand orbs, a burst and a balloon animal in play, and the end screen where the four characters cheer.
   For a look decision only: it is not a game and nothing shipped imports it. It reuses style D as built for the look-off (looks.js LOOKS.d, gl.js materials and renderer, toys.js LP, runner3d.js's cube
   character), and everything is procedural (no model files, no textures fetched, no network). Colours are palette names only.
     const pp = createPopParty();  pp.setView('play' | 'play-low' | 'end');  pp.render();  pp.canvas
   Straight-on, fixed camera; things are placed by where they sit on the SCREEN (fractions of the picture, as the 2D game places its reach targets) and unprojected to a depth. */
import * as THREE from 'three';
import { LOOKS } from './looks.js';
import { LP } from './toys.js';
import { shapes, col, starGeo, pastel } from './geo.js';
import { litMaterial, makeRenderer, makeCanvas } from './gl.js';
import { buildRunner, poseRunner } from './runner3d.js';
import { ANIMALS } from '../../games/pop-party-animals.js';
import { DEFAULT_PLAYER_FAVS } from '../../tracking/pose-shared.js';
import { GENERIC } from '../../ui/crew.js';
import { alpha } from '../../games/assets/palette.js';

export const W = 1920, H = 1080;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* the one look: D, with a gentler fog for the wide meadow and a bigger, softer shadow map */
const LOOK = { ...LOOKS.d, light: { ...LOOKS.d.light, hemi: 2.5, hemiGround: 'sky.sun' }, fog: { near: 70, far: 300, color: 'sky.horizon' }, shadow: { ...LOOKS.d.shadow, size: 2048, radius: 5, strength: 0.8 } };

/* ---------- the camera (fixed, straight on) ---------- */
const CAMS = {
  play: { pos: [0, 5.2, 27], at: [0, 4.7, 0], fov: 34 },
  'play-low': { pos: [0, 2.3, 27], at: [0, 5.4, 0], fov: 34 },
  end: { pos: [0, 5.2, 27], at: [0, 4.7, 0], fov: 34 }
};

/* the meadow's height: a calm roll near, then three soft bands of hills (near, middle, far) behind */
function hgt(x, z){
  const calm = 0.28 * Math.sin(x * 0.1 + 0.8) * smooth(8, -2, z) + 0.16 * Math.sin(x * 0.17 + z * 0.09) * smooth(12, 0, z);
  const band = (zc, w, A, f, ph) => A * Math.exp(-(((z - zc) / w) ** 2)) * (0.62 + 0.38 * Math.sin(x * f + ph));
  return calm + band(-24, 10, 3.6, 0.07, 0.6) + band(-52, 15, 8.5, 0.045, 2.2) + band(-92, 22, 17, 0.03, 4.0);
}

/* a glossy material from the look's soft one: the same light and rim glow, a plain colour, and a shine */
function gloss(c, rough = 0.2, emissive = 0){
  const m = litMaterial(LOOK); m.vertexColors = false; m.color.copy(pastel(c, 0.07)); m.roughness = rough;
  if (emissive){ m.emissive = c.clone(); m.emissiveIntensity = emissive; }
  m.customProgramCacheKey = () => 'popparty-gloss';
  return m;
}
/* a soft glow texture (a round fade): the halo round an orb, the sun's glow */
function glowTexture(){
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, alpha('shade.card', 1)); r.addColorStop(0.3, alpha('shade.card', 0.55)); r.addColorStop(0.65, alpha('shade.card', 0.16)); r.addColorStop(1, alpha('shade.card', 0));
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* a Parts list that keeps palette colours as they are (no pastel tint): confetti, stars and the +1 want to be bright */
class Bright extends LP { tint(c){ return typeof c === 'string' ? col(c) : c; } }

export function createPopParty(){
  const canvas = makeCanvas(W, H), renderer = makeRenderer(canvas, LOOK, true);
  if (!renderer) throw new Error('no WebGL');
  renderer.setSize(W, H, false);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 500);
  scene.fog = new THREE.Fog(col(LOOK.fog.color), LOOK.fog.near, LOOK.fog.far); scene.background = col(LOOK.sky.clear);
  const lit = litMaterial(LOOK), glow = glowTexture(), R = rng(7);
  camera.position.set(...CAMS.play.pos); camera.lookAt(...CAMS.play.at); camera.updateMatrixWorld(true);
  const groups = { play: new THREE.Group(), end: new THREE.Group() }, shared = new THREE.Group();
  scene.add(shared, groups.play, groups.end);

  /* a point on the screen (fractions from the left and the top) at depth z, in the world (placed with the play camera) */
  const place = (sx, sy, z) => {
    const cam = new THREE.PerspectiveCamera(34, W / H, 0.1, 500); cam.position.set(...CAMS.play.pos); cam.lookAt(...CAMS.play.at); cam.updateMatrixWorld(true);
    const o = cam.position.clone(), d = new THREE.Vector3(sx * 2 - 1, 1 - sy * 2, 0.5).unproject(cam).sub(o).normalize();
    return o.add(d.multiplyScalar((z - o.z) / d.z));
  };
  const mesh = (parts, { cast = false, receive = false, mat = lit } = {}) => { const m = new THREE.Mesh(parts.build(), mat); m.castShadow = cast; m.receiveShadow = receive; return m; };

  /* ---------- light ---------- */
  const l = LOOK.light;
  scene.add(new THREE.HemisphereLight(col(l.hemiSky), col(l.hemiGround), l.hemi));
  const sun = new THREE.DirectionalLight(col(l.sun), l.sunI); sun.position.set(-14, 24, 6); sun.target.position.set(0, 0, -8); scene.add(sun, sun.target);
  sun.castShadow = true; const sh = sun.shadow;
  Object.assign(sh.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 1, far: 90 }); sh.camera.updateProjectionMatrix();
  sh.bias = LOOK.shadow.bias; sh.normalBias = LOOK.shadow.normalBias; sh.radius = LOOK.shadow.radius; sh.mapSize.set(LOOK.shadow.size, LOOK.shadow.size); sh.blurSamples = 12;
  const back = new THREE.DirectionalLight(col(l.rim.color), l.rim.i); back.position.set(...l.rim.pos); back.target.position.set(0, 1, 0); scene.add(back, back.target);

  /* ---------- the sky ---------- */
  {
    const g = new THREE.PlaneGeometry(900, 360, 1, 4), p = g.attributes.position, cs = new Float32Array(p.count * 3), stops = [col('sky.horizon'), col('sky.low'), col('sky.mid'), col('sky.high'), col('sky.high')];
    for (let i = 0; i < p.count; i++){ const k = clamp((p.getY(i) + 80) / 170 * 3, 0, 3), a = Math.floor(Math.min(2, k)), c = stops[a].clone().lerp(stops[a + 1], k - a); cs[i * 3] = c.r; cs[i * 3 + 1] = c.g; cs[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(cs, 3));
    const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false })); sky.position.set(0, 100, -300); shared.add(sky);
  }

  /* ---------- the sun: a soft round one with a smile ---------- */
  let sunG = null, sunY = 0;
  {
    const sp = place(0.13, 0.19, -170), S = 9;
    const g = new THREE.Group(); g.position.copy(sp);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(S * 5.2, S * 5.2), new THREE.MeshBasicMaterial({ map: glow, color: col('sky.sunGlow'), transparent: true, opacity: 0.7, depthWrite: false, fog: false })); halo.position.z = -1; g.add(halo);
    const body = new THREE.Mesh(new THREE.SphereGeometry(S, 40, 28), gloss(col('sky.sunGlow'), 0.9, 0.38)); body.material.fog = false; g.add(body);
    const f = new Bright(LOOK), zOn = (x, y) => Math.sqrt(S * S - x * x - y * y) - 0.05;
    for (const s of [-1, 1]){
      f.add(shapes.sphere(1, 16, 12), col('earth.clay'), { x: s * 3.1, y: 1.8, z: zOn(3.1, 1.8), sx: 0.75, sy: 1.15, sz: 0.4 });
      f.add(shapes.sphere(1.5, 16, 12), col('earth.peach'), { x: s * 5.0, y: -1.0, z: zOn(5.0, -1.0), sx: 0.8, sy: 0.8, sz: 0.3 });
    }
    f.add(shapes.torus(3.0, 0.38, 8, 28, Math.PI), col('earth.clay'), { y: -0.9, z: zOn(0, -3.9), rz: Math.PI, sz: 0.6 });
    const face = mesh(f, { mat: Object.assign(litMaterial(LOOK), { fog: false }) }); g.add(face);
    shared.add(g); sunG = g; sunY = g.position.y;
  }

  /* ---------- the meadow: rounded rolling hills (one soft mesh, colours by distance and height) ---------- */
  {
    const g = new THREE.PlaneGeometry(520, 260, 210, 130); g.rotateX(-Math.PI / 2); g.translate(0, 0, -100);
    const p = g.attributes.position, cs = new Float32Array(p.count * 3), near = col('meadow.lawn'), mid = col('meadow.soft'), far = col('meadow.far'), haze = col('meadow.haze'), top = col('meadow.grass'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++){
      const x = p.getX(i), z = p.getZ(i), y = hgt(x, z); p.setY(i, y);
      c.copy(near).lerp(col('meadow.fresh'), 0.5 * (1 - smooth(-4, -30, z))).lerp(mid, smooth(-6, -34, z)).lerp(far, smooth(-30, -80, z)).lerp(haze, smooth(-80, -140, z) * 0.7);
      c.lerp(top, 0.0).lerp(col('meadow.fresh'), 0.22 * (1 - smooth(-2, -30, z)) * (0.5 + 0.5 * Math.sin(x * 0.2 + z * 0.3)));
      cs[i * 3] = c.r; cs[i * 3 + 1] = c.g; cs[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cs, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, lit); m.receiveShadow = true; shared.add(m);
  }

  /* ---------- clouds: puffy piles of spheres ---------- */
  const cloudMat = Object.assign(litMaterial(LOOK), { emissive: col('shade.card'), emissiveIntensity: 0.45, fog: false });
  const cloud = (sx, sy, z, S) => {
    const p = new Bright(LOOK), o = place(sx, sy, z), w = col('shade.card');
    for (const [dx, dy, r, sc] of [[0, 0, 1.0, 1], [1.25, -0.18, 0.78, 1], [-1.2, -0.2, 0.74, 1], [0.45, 0.55, 0.8, 1], [-0.4, 0.45, 0.62, 1], [2.1, -0.38, 0.5, 1], [-2.0, -0.4, 0.5, 1]])
      p.add(shapes.sphere(r * S, 24, 16), w, { x: dx * S, y: dy * S, sy: 0.86 * sc });
    const m = mesh(p, { mat: cloudMat }); m.position.copy(o); shared.add(m);
  };
  cloud(0.42, 0.13, -110, 6.5); cloud(0.8, 0.26, -125, 7.5); cloud(0.64, 0.07, -100, 4.2); cloud(0.06, 0.36, -140, 6); cloud(0.97, 0.1, -90, 3.8); cloud(0.26, 0.4, -150, 5);

  /* ---------- trees (round lollipops and blobs), bushes, flowers ---------- */
  const treeAt = (x, z, S, tone = 'meadow.fresh') => {
    const p = new LP(LOOK), y = hgt(x, z);
    p.cy(0.18 * S, 0.26 * S, 1.8 * S, 'earth.bark', { y: 0.9 * S });
    p.sp(1.25 * S, tone, { y: 2.55 * S, sy: 1.05 }); p.sp(0.8 * S, 'meadow.grass', { x: 0.55 * S, y: 3.1 * S, z: 0.3 * S }); p.sp(0.62 * S, 'meadow.grass', { x: -0.7 * S, y: 2.1 * S, z: 0.5 * S });
    const m = mesh(p, { cast: true, receive: false }); m.position.set(x, y, z); shared.add(m);
  };
  const blobTree = (x, z, S, tone = 'meadow.leaf') => {
    const p = new LP(LOOK), y = hgt(x, z);
    p.cy(0.12 * S, 0.16 * S, 0.9 * S, 'earth.bark', { y: 0.4 * S });
    p.sp(0.95 * S, tone, { y: 1.4 * S, sy: 1.15 }); p.sp(0.55 * S, 'meadow.grass', { x: 0.45 * S, y: 1.15 * S, z: 0.45 * S });
    const m = mesh(p, { cast: true }); m.position.set(x, y, z); shared.add(m);
  };
  treeAt(-21, -7, 1.7); treeAt(26, -8, 1.9, 'meadow.leaf'); treeAt(-38, -30, 2.6, 'meadow.leaf'); treeAt(36, -36, 2.8); blobTree(-27, -3, 1.4, 'meadow.fresh'); blobTree(28, -2, 1.5, 'meadow.fresh');
  {
    const p = new LP(LOOK);
    for (const [x, z, r] of [[-24, 2, 1.4], [25, 1, 1.5]]){ const y = hgt(x, z); p.sp(r, 'meadow.deep', { x, y: y + r * 0.45, z, sy: 0.7 }); p.sp(r * 0.7, 'meadow.leaf', { x: x + r * 0.9, y: y + r * 0.3, z: z + 0.2, sy: 0.7 }); }
    shared.add(mesh(p, { cast: true, receive: false }));
  }
  {
    const p = new Bright(LOOK), pet = ['touch.cherry', 'touch.sunflower', 'touch.bubblegum', 'touch.grape', 'touch.skyBlue', 'touch.tangerine'];
    for (let i = 0; i < 26; i++){
      const x = (R() * 2 - 1) * 24, z = 12 - R() * 14, y = hgt(x, z), S = 0.8 + R() * 0.55, c = pet[(i * 5 + (R() * 6 | 0)) % pet.length];
      p.cy(0.05 * S, 0.07 * S, 0.8 * S, 'meadow.leaf', { x, y: y + 0.4 * S, z });
      for (let k = 0; k < 5; k++){ const a = k / 5 * TAU; p.add(shapes.sphere(0.2 * S, 12, 8), col(c), { x: x + Math.cos(a) * 0.27 * S, y: y + 0.85 * S + Math.sin(a) * 0.27 * S, z: z + 0.05, sz: 0.55 }); }
      p.add(shapes.sphere(0.17 * S, 12, 8), col('ui.gold'), { x, y: y + 0.85 * S, z: z + 0.12, sz: 0.7 });
    }
    shared.add(mesh(p, { cast: false }));
  }

  /* ---------- balloons ---------- */
  const lathe = (() => {
    const pts = [], n = 28;
    for (let i = 0; i <= n; i++){ const a = i / n * Math.PI, yn = -Math.cos(a); pts.push(new THREE.Vector2(Math.sin(a) * 0.92 * (1 + 0.1 * yn) * (1 - 0.08 * Math.max(0, -yn) ** 3), yn * 1.12)); }
    return new THREE.LatheGeometry(pts, 40);
  })();
  const mats = {};
  const matOf = (name) => mats[name] || (mats[name] = gloss(col(name), 0.16));
  const highlight = new THREE.MeshBasicMaterial({ color: col('shade.card'), transparent: true, opacity: 0.78, depthWrite: false });
  function balloon(name, S, tilt, seed){
    const g = new THREE.Group();
    const body = new THREE.Mesh(lathe, matOf(name)); body.castShadow = true; body.scale.setScalar(S); g.add(body);
    const k = new LP(LOOK); k.cn(0.17 * S, 0.26 * S, col(name, 'shade'), { y: -1.12 * S - 0.1 * S, rx: Math.PI }); k.sp(0.07 * S, col(name, 'shade'), { y: -1.12 * S - 0.27 * S });
    const pts = []; for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(Math.sin(i * 0.9 + seed) * 0.16 * S * (i / 8), -1.4 * S - i * 0.4 * S, Math.cos(i * 0.7 + seed) * 0.1 * S));
    k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.022 * S, 5, false), col('shade.light'));
    g.add(mesh(k));
    for (const [nx, ny, nz, sx, sy, a] of [[-0.5, 0.55, 0.67, 0.2, 0.42, 0.78], [-0.72, 0.2, 0.66, 0.07, 0.07, 0.7]]){
      const n = new THREE.Vector3(nx, ny, nz).normalize(), h = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), highlight);
      h.scale.set(sx * S, sy * S, 0.03 * S); h.position.set(n.x * 0.93 * S, n.y * 1.14 * S, n.z * 0.93 * S).addScaledVector(n, 0.02 * S); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); h.rotateZ(0.35); g.add(h);
    }
    g.rotation.z = tilt; return g;
  }
  const BALLOONS = [
    // [screen x, screen y, depth z, size, colour, tilt]
    [0.05, 0.4, -2, 1.3, 'touch.skyBlue', 0.08], [0.3, 0.25, -10, 1.0, 'touch.grape', -0.1], [0.47, 0.2, -8, 1.0, 'touch.tangerine', -0.05], [0.55, 0.45, -1, 1.3, 'touch.mint', 0.06],
    [0.5, 0.62, 2.5, 1.5, 'touch.bubblegum', 0.1], [0.87, 0.2, -5, 1.1, 'touch.sunflower', 0.12], [0.83, 0.6, -1, 1.5, 'touch.cherry', -0.08], [0.95, 0.38, -9, 1.0, 'touch.lagoon', 0.07],
    [0.72, 0.66, 0.5, 1.0, 'touch.grape', -0.12]
  ];
  BALLOONS.forEach(([sx, sy, z, S, name, tilt], i) => { const b = balloon(name, S, tilt, i + 3); b.position.copy(place(sx, sy, z)); groups.play.add(b); });

  /* ---------- hand orbs: soft glowing spheres in the band colours, with a halo ---------- */
  const orb = (fav, sx, sy, z = 3.2, S = 0.74) => {
    const c = col('fav.' + fav), g = new THREE.Group(); g.position.copy(place(sx, sy, z));
    const m = litMaterial(LOOK); m.vertexColors = false; m.color.copy(c); m.emissive = c.clone(); m.emissiveIntensity = 0.65; m.roughness = 0.4;
    g.add(new THREE.Mesh(new THREE.SphereGeometry(S, 36, 24), m));
    const inner = new THREE.Mesh(new THREE.SphereGeometry(S * 0.55, 20, 14), new THREE.MeshBasicMaterial({ color: col('shade.card'), transparent: true, opacity: 0.38 })); inner.position.set(-S * 0.14, S * 0.16, S * 0.34); g.add(inner);
    for (const [k, o] of [[4.4, 0.55], [2.5, 0.55]]){ const h = new THREE.Mesh(new THREE.PlaneGeometry(S * k, S * k), new THREE.MeshBasicMaterial({ map: glow, color: c, transparent: true, opacity: o, depthWrite: false })); h.position.z = -0.1; g.add(h); }
    groups.play.add(g);
  };
  DEFAULT_PLAYER_FAVS.forEach((fav, i) => orb(fav, [0.2, 0.47, 0.74, 0.62][i], [0.34, 0.33, 0.45, 0.5][i]));

  /* ---------- a balloon bursting: a ring, confetti, sparkle stars, shreds, and the +1 ---------- */
  {
    const C = place(0.7, 0.3, 1.5), g = new THREE.Group(); g.position.copy(C); groups.play.add(g);
    const ringMat = new THREE.MeshBasicMaterial({ color: col('shade.card'), transparent: true, opacity: 0.85, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.09, 8, 64), ringMat); g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.05, 8, 64), ringMat.clone()); ring2.material.opacity = 0.4; g.add(ring2);
    const dome = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.2), new THREE.MeshBasicMaterial({ map: glow, color: col('touch.cherry'), transparent: true, opacity: 0.35, depthWrite: false })); dome.position.z = -0.4; g.add(dome);
    const cf = new Bright(LOOK), CC = ['touch.cherry', 'touch.sunflower', 'touch.mint', 'touch.skyBlue', 'touch.bubblegum', 'touch.tangerine', 'touch.grape'], r2 = rng(21);
    for (let i = 0; i < 46; i++){
      const a = r2() * TAU, d = 1.1 + r2() * 1.75, z = (r2() - 0.4) * 1.8, s = 0.1 + r2() * 0.13, c = CC[i % CC.length], x = Math.cos(a) * d, y = Math.sin(a) * d * 0.95;
      if (i % 3 === 0) cf.sp(s, c, { x, y, z }); else if (i % 3 === 1) cf.rb(s * 2.3, s * 0.9, s * 0.5, c, { x, y, z, rz: r2() * TAU, rx: r2() }, s * 0.3); else cf.cy(s, s, s * 0.5, c, { x, y, z, rx: Math.PI / 2 + r2() * 0.6, rz: r2() });
    }
    for (let i = 0; i < 7; i++){ const a = i / 7 * TAU + 0.3; cf.sp(0.34, 'touch.cherry', { x: Math.cos(a) * 1.05, y: Math.sin(a) * 1.0, z: 0.2, sx: 1.2, sy: 0.55, sz: 0.5, rz: a }); }
    g.add(mesh(cf, { cast: true }));
    const st = new Bright(LOOK);
    for (const [x, y, s, c] of [[-2.5, 1.6, 0.34, 'touch.sunflower'], [2.4, 2.0, 0.28, 'shade.card'], [2.7, -1.5, 0.3, 'touch.sunflower'], [-1.9, -2.1, 0.24, 'shade.card'], [0.4, 2.9, 0.26, 'touch.sunflower']])
      st.add(starGeo(1, 0.46, 0.4, 0.1, 2), col(c), { x, y, z: 0.5, sx: s * 1.7, sy: s * 1.7, sz: s * 1.7, rz: x * 0.2 });
    g.add(mesh(st));
    /* "+1": chunky, puffy, with a pale sticker edge behind */
    const plus = new Bright(LOOK), edge = new Bright(LOOK);
    const sym = (p, e, c) => {
      p.rb(0.95 + e, 0.3 + e, 0.34 + e, c, { x: -0.62, y: 0 }, 0.14); p.rb(0.3 + e, 0.95 + e, 0.34 + e, c, { x: -0.62, y: 0 }, 0.14);
      p.rb(0.34 + e, 1.45 + e, 0.34 + e, c, { x: 0.55, y: 0 }, 0.15); p.rb(0.62 + e, 0.3 + e, 0.34 + e, c, { x: 0.38, y: 0.62, rz: -0.6 }, 0.14); p.rb(0.8 + e, 0.28 + e, 0.34 + e, c, { x: 0.55, y: -0.7 }, 0.13);
    };
    sym(plus, 0, 'ui.gold'); sym(edge, 0.3, 'shade.card');
    const glowy = (c, k) => Object.assign(litMaterial(LOOK), { emissive: col(c), emissiveIntensity: k });
    const tg = new THREE.Group(), bm = mesh(edge, { mat: glowy('shade.card', 0.3) }); bm.position.z = -0.2; tg.add(bm, mesh(plus, { cast: true, mat: glowy('ui.gold', 0.4) }));
    tg.position.set(0.15, 0.05, 1.9); tg.rotation.z = 0.1; tg.scale.setScalar(1.15); g.add(tg);
  }

  /* ---------- a balloon dog popping out: its own part list (pop-party-animals.js), as soft capsules ---------- */
  {
    const def = ANIMALS.dog, s = 4.4, body = col('touch.tangerine'), g = new THREE.Group(), fm = gloss(body, 0.2), dm = gloss(col('touch.tangerine', 'shade'), 0.3);
    const parts = def.parts(0.55);
    parts.forEach((p, i) => {
      const A = new THREE.Vector3(p.a[0] * s, -p.a[1] * s, 0), B = new THREE.Vector3(p.b[0] * s, -p.b[1] * s, 0), rad = p.w * s * 0.62, len = Math.max(0.01, A.distanceTo(B) - 2 * rad * 0);
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 8, 20), p.far ? dm : fm); m.castShadow = true;
      m.position.copy(A).add(B).multiplyScalar(0.5); m.position.z = p.far ? -0.45 : (i === parts.length - 1 ? 0.25 : 0); m.rotation.z = Math.atan2(B.y - A.y, B.x - A.x) - Math.PI / 2; g.add(m);
      if (p.eye){ const e = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshBasicMaterial({ color: col('shade.ink') })); e.scale.z = 0.5; const ez = m.position.z + Math.sqrt(Math.max(0, rad * rad - (p.eye[1] - (p.a[1] + p.b[1]) / 2) ** 2 * s * s)) * 0.97; e.position.set(p.eye[0] * s, -p.eye[1] * s, ez); g.add(e); const ey = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), highlight); ey.position.set(p.eye[0] * s - 0.04, -p.eye[1] * s + 0.06, ez + 0.07); g.add(ey); }
      if (p.nose){ const nn = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshStandardMaterial({ color: col('shade.ink'), roughness: 0.3 })); nn.position.set(B.x + rad * 0.92, -p.nose[1] * s, m.position.z); g.add(nn); }
    });
    /* twist marks and a few shiny dots on the body, like the balloon it is */
    const tw = new LP(LOOK);
    for (const [x, y, rz] of [[-0.42, 0, 0], [0.38, 0, 0]]) tw.to(0.17 * s * 0.5 + 0.0, 0.025 * s, col('touch.tangerine', 'shade'), { x: x * s, y: -y * s, ry: Math.PI / 2 });
    g.add(mesh(tw));
    const hl = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), highlight); hl.scale.set(0.9, 0.12, 0.05); hl.position.set(-0.1 * s, 0.1 * s, 0.14 * s + 0.13); hl.rotation.z = 0.05; g.add(hl);
    g.position.copy(place(0.27, 0.72, 0)); g.position.y = hgt(g.position.x, g.position.z) + 1.6 * s * 0.5 + 0.3; g.position.y += 0.6; g.rotation.z = 0.05; groups.play.add(g);
    /* a few sparkles round it: it has just popped out */
    const pf = new Bright(LOOK);
    for (const [x, y, k, c] of [[-2.1, 3.0, 0.3, 'touch.sunflower'], [5.9, 3.4, 0.24, 'shade.card'], [6.3, 0.6, 0.3, 'touch.sunflower'], [-2.6, 0.2, 0.2, 'shade.card']])
      pf.add(starGeo(1, 0.46, 0.4, 0.1, 2), col(c), { x, y, z: 0.6, sx: k * 1.6, sy: k * 1.6, sz: k * 1.6, rz: x * 0.3 });
    g.add(mesh(pf));
  }

  /* ---------- the end: the four characters facing us, arms up, with confetti and a few balloons going up ---------- */
  const endMat = litMaterial(LOOK);
  {
    const ex = [-9.5, -3.2, 3.2, 9.5], air = [0.1, 0.5, 0.25, 0.6], tt = [0.05, 0.19, 0.11, 0.17], turn = [0.14, -0.07, 0.08, -0.14], zz = [3, 3, 3, 3];
    GENERIC.forEach((look, i) => {
      const Rn = buildRunner(LOOK, look, { lit: endMat, ink: () => null });
      /* the face on the front of the head (the runner faces -z; we turn it round below) */
      const f = new LP(LOOK), d = 0.32, ink = 'shade.ink';
      const eye = (x, kind) => {
        if (kind === 'happy') f.add(shapes.torus(0.055, 0.016, 6, 14, Math.PI), col(ink), { x, y: 0.02, z: -d - 0.002 });
        else { f.sp(0.05, ink, { x, y: 0.04, z: -d - 0.004, sy: 1.3, sz: 0.4 }); f.sp(0.016, 'shade.card', { x: x - 0.012, y: 0.07, z: -d - 0.02 }); }
      };
      const E = look.face.eyes; eye(-0.14, E === 'happy' ? 'happy' : 'dot'); eye(0.14, E === 'wink' ? 'happy' : E === 'happy' ? 'happy' : 'dot');
      if (look.face.mouth === 'grin'){ f.add(new THREE.CircleGeometry(0.09, 18, Math.PI, Math.PI), col('shade.shadow'), { y: -0.07, z: -d - 0.006, ry: Math.PI, sy: 1.15 }); f.sp(0.034, 'touch.bubblegum', { y: -0.12, z: -d - 0.012, sy: 0.6, sz: 0.4 }); }
      else f.add(shapes.torus(0.07, 0.016, 6, 14, Math.PI), col(ink), { y: -0.02, z: -d - 0.002, rz: Math.PI });
      for (const s of [-1, 1]) f.sp(0.045, 'touch.bubblegum', { x: s * 0.235, y: -0.07, z: -d + 0.012, sy: 0.7, sz: 0.28 });
      const fm = mesh(f); Rn.m.head.add(fm);
      const wrap = new THREE.Group(); wrap.add(Rn.root); wrap.rotation.y = Math.PI + turn[i]; wrap.scale.setScalar(4.7);
      poseRunner(Rn, LOOK, { X: 0, Z: 0, t: tt[i], pose: 'cheer', air: air[i], scale: 1, look }, 1 / 60);
      const x = ex[i], z = zz[i];
      wrap.position.set(x, hgt(x, z), z); groups.end.add(wrap);
    });
    const cf = new Bright(LOOK), CC = ['touch.cherry', 'touch.sunflower', 'touch.mint', 'touch.skyBlue', 'touch.bubblegum', 'touch.tangerine', 'touch.grape'], r4 = rng(99);
    for (let i = 0; i < 120; i++){
      const p = place(0.04 + r4() * 0.92, 0.05 + r4() * 0.7, -1 + r4() * 5), s = 0.1 + r4() * 0.12, c = CC[i % CC.length];
      if (i % 3 === 0) cf.sp(s, c, { x: p.x, y: p.y, z: p.z }); else if (i % 3 === 1) cf.rb(s * 2.4, s * 0.9, s * 0.5, c, { x: p.x, y: p.y, z: p.z, rz: r4() * TAU, rx: r4() * 1.5, ry: r4() }, s * 0.3); else cf.cy(s * 0.9, s * 0.9, s * 0.45, c, { x: p.x, y: p.y, z: p.z, rx: Math.PI / 2 + r4() * 0.6, rz: r4() });
    }
    for (let i = 0; i < 9; i++){ const p = place(0.06 + r4() * 0.88, 0.1 + r4() * 0.35, 1 + r4() * 2); cf.add(starGeo(1, 0.46, 0.4, 0.1, 2), col(i % 2 ? 'touch.sunflower' : 'shade.card'), { x: p.x, y: p.y, z: p.z, sx: 0.3, sy: 0.3, sz: 0.3, rz: r4() }); }
    groups.end.add(mesh(cf, { cast: false }));
    [[0.25, 0.3, -6, 1.1, 'touch.bubblegum', 0.1], [0.36, 0.12, -10, 1.0, 'touch.sunflower', -0.1], [0.62, 0.12, -8, 1.1, 'touch.mint', 0.08], [0.95, 0.14, -9, 1.2, 'touch.skyBlue', -0.06]].forEach(([sx, sy, z, S, name, tilt], i) => { const b = balloon(name, S, tilt, i + 30); b.position.copy(place(sx, sy, z)); groups.end.add(b); });
  }

  /* ---------- views ---------- */
  let view = 'play';
  function setView(v){
    view = v; const c = CAMS[v]; camera.fov = c.fov; camera.position.set(...c.pos); camera.lookAt(...c.at); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    if (sunG) sunG.position.y = sunY + (v === 'play-low' ? 23 : 0);
    groups.play.visible = v !== 'end'; groups.end.visible = v === 'end';
  }
  function render(){ renderer.render(scene, camera); }
  setView('play');
  return { canvas, renderer, scene, camera, setView, render, get view(){ return view; }, info: () => ({ ...renderer.info.render, geometries: renderer.info.memory.geometries }) };
}
