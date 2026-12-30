/* Boo Who in 3D: the old house at night, the bed with the children and their flashlights, the ghosts and whoever is under them.
   picture(c, W, H, game) draws the game as it is and gives the house; null with no WebGL (art.js then draws a flat house).
   The bed is at z = 0 and the house comes towards us. The renderer, the polish and the quality steps are the kit's (Board3D). The friends are the asset library's models; the house, the bed and the sheets are
   simple shapes in palette colours, as the owner picked them ("A: Moonlight", 2026-12-30).
   THE FLASHLIGHTS cost nothing: no lamp and no shadow, but a round patch of the screen where every surface of the house is lit (`torchlit`), which is also just what the rules measure. */
import * as THREE from 'three';
import { alpha, clamp, color, crew, drawPic, fxState, lerp, newCanvas, pic, PLAYER_COLORS } from '../../../kit/index.js';
import { Board3D, buildCharacter, disposeCharacter, inked, LOOK, lookKey, LP, model, paint, Parts, poseCharacter, smoothed, strong } from '../../../kit/3d.js';
import { away, EYE, FOV, FRIENDS, GIANT_AT, GIANT_TALL, LIGHT, LONG, ROOMS, SHEETS, STOP, TILT, TOP } from './house.js';
import { seatX } from './art.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), DOWN = V(0, -1, 0), GHOSTS = 14, BED = 0.92, KID = 1.12, REACH = 14, STRIDE = 4.4;      /* BED: how high the bed is; REACH: how far off a light ends; STRIDE: metres between two beams of a ceiling */
const PAPER = { hall: ['sea.shade', 'sea.deep'], library: ['sea.shade', 'sea.deep'], attic: ['room.woodDeep', 'room.woodDark'], ballroom: ['sea.deep', 'sea.far'] };
const PICTURES = [['bear-awake', 'sky.bright'], ['crab', 'touch.sunflower'], ['gumdrop-green', 'earth.peach'], ['dolphin', 'sky.bright'], ['pear', 'touch.sunflower'], ['bluebird-up', 'meadow.haze']], TOYS = ['base-drum', 'base-boat', 'base-kart', 'base-bell', 'base-ball', 'base-sled'];
const PARTY = [['pterry-longneck', 6, 'y', 0.8, -14, 0], ['pterry-trike', 2.7, 'y', -4.4, -11, 0.5], ['base-bear', 2.7, 'y', -1.9, -8.4, 0.15], ['summer-crab', 2.4, 'x', 1.6, -7.4, -0.1], ['base-squirrel', 2, 'y', 4.4, -8.4, 0], ['base-bear', 1.6, 'y', -4.6, -7, 0.4], ['base-present', 1.2, 'y', -3, -5.6, 0.3], ['base-drum', 1.1, 'y', 6.3, -7, 0]];
const NEEDED = [...new Set([...FRIENDS.map(f => f[0]), ...PARTY.map(p => p[0]), ...TOYS])];
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, pal = (n, k = 1) => strong(n).clone().multiplyScalar(k), settle = (u) => { u = clamp(u, 0, 1); return 1 - (1 - u) ** 3 * Math.cos(u * 7); };
const lp = (f) => { const p = new LP(LOOK); f(p); return p.build(); };

let house = null, broken = false;
export function picture(c, W, H, game){
  if (broken || typeof document === 'undefined') return null;
  house ||= new House();
  if (!house.draw(c, W, H, { t: game.idle, game })){ broken = house.broken; return null; }
  return house;
}

/* ---------- surfaces ---------- */
const beams = { uAt: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) }, uCol: { value: [0, 1, 2, 3].map(() => new THREE.Color()) }, uWarm: { value: new THREE.Color() }, uRes: { value: new THREE.Vector2(1920, 1080) } };
/* a material the flashlights light: each is a round patch of the screen (uAt: x, y and radius in screen heights, and how strong), warm in the middle, with a rim in its child's colour */
function torchlit(m){
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, beams);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uAt[4]; uniform vec3 uCol[4]; uniform vec3 uWarm; uniform vec2 uRes;')
      .replace('#include <opaque_fragment>', `{ vec2 q = gl_FragCoord.xy / uRes.y; float nl = 0.4 + 0.6 * abs(dot(normalize(normal), normalize(vViewPosition))), far = clamp(18.0 / length(vViewPosition), 0.35, 1.1);
        for (int i = 0; i < 4; i++){ float d = distance(q, uAt[i].xy) / uAt[i].z; outgoingLight += (diffuseColor.rgb * uWarm * (1.0 - smoothstep(0.84, 1.0, d)) * nl * far * 0.62 + (0.25 + diffuseColor.rgb) * uCol[i] * smoothstep(0.76, 0.88, d) * (1.0 - smoothstep(0.92, 1.0, d)) * 0.55) * uAt[i].w; } }\n#include <opaque_fragment>`);
  };
  return m;
}
/* the brush strokes stay on a thing that moves (the kit's stay where they are in the world) */
const local = (m) => { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.vertexShader = s.vertexShader.replace('(modelMatrix * pw).xyz', 'pw.xyz'); }; const key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + 'local'; return m; };
const mats = {}, surface = (tile = 'strokes', size = 2.4, o = {}) => mats[tile + size + JSON.stringify(o)] ||= local(paint(torchlit(new THREE.MeshLambertMaterial({ vertexColors: true, ...o })), { tile, size, strength: 0.7, flat: true, top: 0.1, extra: '/* torchlit */' }));
let bedMat; const own = () => bedMat ||= local(paint(new THREE.MeshLambertMaterial({ vertexColors: true }), { size: 1.4, strength: 0.4, flat: true, top: 0.1 }));      /* (the bed and the children: their lights shine away from them) */
const mesh = (g, m = surface(), ink = true) => { const o = new THREE.Mesh(g, m); if (ink) inked(o, { wide: 0.0026 }); return o; };
const texture = (w, h, f) => { const cv = newCanvas(w, h); f(cv.getContext('2d')); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
/* wallpaper: stripes, and a flower in each */
const paper = ([a, b]) => texture(256, 256, k => {
  k.fillStyle = color(a); k.fillRect(0, 0, 256, 256); k.fillStyle = color(b); k.fillRect(0, 0, 128, 256); k.globalAlpha = 0.5;
  for (const [x, y] of [[64, 64], [192, 192]]){ k.fillStyle = color(x < 128 ? a : b); for (let i = 0; i < 4; i++){ const t = i * Math.PI / 2; k.beginPath(); k.ellipse(x + Math.cos(t) * 24, y + Math.sin(t) * 24, 20, 11, t, 0, 7); k.fill(); } }
});
const night = () => texture(256, 512, k => {
  const r = rng(8), g = k.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, color('night.sky')); g.addColorStop(1, color('sea.far')); k.fillStyle = g; k.fillRect(0, 0, 256, 512); k.fillStyle = color('night.star');
  for (let i = 0; i < 26; i++){ k.globalAlpha = 0.5 + r() * 0.5; k.beginPath(); k.arc(r() * 256, r() * 380, 1.4 + r() * 2.6, 0, 7); k.fill(); } k.globalAlpha = 1; k.fillStyle = color('night.moon'); k.beginPath(); k.arc(150, 170, 50, 0, 7); k.fill();
});
const glowing = (map, name, opacity) => new THREE.MeshBasicMaterial({ map, color: pal(name), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

/* ---------- a sheet with somebody under it: cube-headed like Cubo, its hem in waves. TOP metres tall, its hem at 0 ---------- */
const CLOTH = {
  dots(k){ for (let y = 0; y < 7; y++) for (let x = 0; x < 13; x++){ k.beginPath(); k.ellipse((x + (y % 2) / 2 + 0.25) / 13 * 1024, 40 + y * 72, 15, 19, 0, 0, 7); k.fill(); } },
  stripes(k){ for (let y = 0; y < 6; y++) k.fillRect(0, 195 + y * 54, 1024, 20); }, hem(k){ k.fillRect(0, 440, 1024, 72); },
  checks(k){ for (let i = 0; i < 160; i++) if ((i % 32 + (i >> 5)) % 2) k.fillRect(i % 32 * 32, 352 + (i >> 5) * 32, 32, 32); }
}, DYE = { dots: 'toy.orange', stripes: 'touch.lagoon', checks: 'toy.red', hem: 'touch.mint' };
const cloth = (kind) => surface('strokes', 2.2, { side: THREE.DoubleSide, emissive: pal('sky.mid'), emissiveIntensity: 0.13, map: CLOTH[kind] ? clothMap(kind) : null, name: kind });
const maps = {}, clothMap = (kind) => maps[kind] ||= texture(1024, 512, k => { k.fillStyle = color('earth.snow'); k.fillRect(0, 0, 1024, 512); k.fillStyle = color(DYE[kind]); k.globalAlpha = 0.8; CLOTH[kind](k); });
function sheetGeo(waves = 7, wide = 0.64, flare = 1.3){
  const N = 72, M = 32, at = [], uv = [], ix = [], bend = (u, e) => (Math.abs(Math.cos(u)) ** e + Math.abs(Math.sin(u)) ** e) ** (-1 / e);
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++){
    const v = j / M, u = i / N * Math.PI * 2, top = Math.min(1, v / 0.3), low = Math.max(0, (v - 0.4) / 0.6) ** 1.6, wave = Math.sin(u * waves);
    const r = wide * (v < 0.3 ? (1 - (1 - top) ** 3.2) ** (1 / 3.2) : 1 + (flare - 1) * ((v - 0.3) / 0.7) ** 1.5) * (1 + 0.11 * low * wave) * bend(u, 3.6 - 1.3 * Math.max(0, (v - 0.35) / 0.65));
    at.push(Math.cos(u) * r, TOP * (1 - (v < 0.3 ? 0.3 * (1 - (1 - top ** 2.4) ** (1 / 2.4)) : v)) + 0.09 * low * Math.sin(u * waves + 0.6), Math.sin(u) * r); uv.push(i / N, 1 - v);
    if (i < N && j < M){ const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  /* the arms, in plain cloth (all their corners at the top of the pattern) */
  for (const s of [-1, 1]){ const g = new THREE.CapsuleGeometry(0.12, 0.22, 4, 10).applyMatrix4(new THREE.Matrix4().compose(V(s * wide * 1.12, TOP * 0.55, wide * 0.45), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9, 0, s * 0.9)), V(1, 1, 1))), from = at.length / 3, p = g.attributes.position; for (let i = 0; i < p.count; i++){ at.push(p.getX(i), p.getY(i), p.getZ(i)); uv.push(0, 0.999); } for (const i of g.index.array) ix.push(from + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(at.length).fill(0.96), 3)); g.setIndex(ix); g.computeVertexNormals();
  /* (no seam down its side) */
  const n = g.attributes.normal, a = V(0, 0, 0), b = V(0, 0, 0); for (let j = 0; j <= M; j++){ const i = j * (N + 1); a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, i + N)).normalize(); n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(i + N, a.x, a.y, a.z); }
  return g;
}
/* its three faces: calm, surprised, and giggling once the light is on it */
const faceGeo = (mood) => {
  const p = new Parts(), ball = () => new THREE.SphereGeometry(1, 16, 12), y = TOP * 0.77, z = 0.632, arch = (R, r) => new THREE.TorusGeometry(R, r, 6, 16, Math.PI);
  for (const s of [-1, 1]) if (mood === 'giggle') p.add(arch(0.105, 0.03), 'shade.ink', { x: s * 0.21, y: y - 0.02, z }); else p.add(ball(), 'shade.ink', { x: s * 0.2, y, z, sx: 0.092, sy: 0.135, sz: 0.035 }).add(ball(), 'earth.snow', { x: s * 0.2 - 0.025, y: y + 0.05, z: z + 0.03, sx: 0.032, sy: 0.04, sz: 0.012 });
  if (mood === 'calm') p.add(arch(0.1, 0.024), 'shade.ink', { y: y - 0.17, z, rz: Math.PI });
  else { const w = mood === 'boo' ? 0.1 : 0.13; p.add(ball(), 'shade.ink', { y: y - 0.24, z, sx: w, sy: 0.22 - w, sz: 0.03 }).add(ball(), 'toy.pink', { y: y - 0.29, z: z + 0.016, sx: 0.06, sy: 0.032, sz: 0.02 }); }
  return p.build();
};

/* ---------- a room: its pieces gathered into a few big shapes ---------- */
class Room {
  constructor(){ this.soft = new LP(LOOK); this.wood = new LP(LOOK); this.plain = new Parts(); this.panes = []; this.glows = []; this.shafts = []; this.candles = []; }
  /* f draws a thing about 0; it is put at xf. grain: wood */
  put(f, xf = {}, grain = false){ const g = lp(f); this[grain ? 'wood' : 'soft'].append(g, xf); g.dispose(); }
  candle(x, y, z, s = 1){
    this.put(p => { p.cy(0.22 * s, 0.1 * s, 0.1 * s, 'ui.gold'); p.cy(0.08 * s, 0.08 * s, 0.42 * s, 'toy.cream', { y: 0.25 * s }); }, { x, y, z });
    this.plain.add(new THREE.SphereGeometry(0.09 * s, 10, 8), 'sky.sunGlow', { x, y: y + 0.6 * s, z, sy: 1.9 }); this.glows.push(new THREE.PlaneGeometry(2.4 * s, 2.4 * s).translate(x, y + 0.6 * s, z + 0.15)); this.candles.push(V(x * 0.9, y + 0.7 * s, z));
  }
  /* a tall window with the night in it; side: -1 on the left, 1 on the right, 0 at the end */
  window(x, y, z, side, h, w){
    const ry = side ? -side * Math.PI / 2 : 0, r = w / 2, sh = new THREE.Shape(); sh.moveTo(-r, -h / 2); sh.lineTo(r, -h / 2); sh.lineTo(r, h / 2 - r); sh.absarc(0, h / 2 - r, r, 0, Math.PI); sh.lineTo(-r, -h / 2);
    const g = new THREE.ShapeGeometry(sh, 12), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5); this.panes.push(g.translate(0, 0, 0.03).rotateY(ry).translate(x, y, z));
    this.put(p => { const c = 'room.woodDeep'; for (const s of [-1, 1]) p.rb(0.16, h - r, 0.24, c, { x: s * r, y: -w / 4 }); p.rb(w + 0.5, 0.2, 0.42, c, { y: -h / 2 }); p.to(r, 0.09, c, { y: h / 2 - r }, Math.PI); p.rb(0.08, h, 0.1, c, { z: 0.06 }); for (const f of [-0.25, 0.12]) p.rb(w, 0.08, 0.1, c, { y: f * h, z: 0.06 }); }, { x, y, z, ry });
    if (side){ const g = new THREE.BufferGeometry(), to = x - side * 5.4, a = z - w / 2, b = z + w / 2; g.setAttribute('position', new THREE.Float32BufferAttribute([x, y + 1.2, a, x, y + 1.2, b, to, 0.05, a + 0.7, to, 0.05, b + 0.7], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); g.setIndex([0, 1, 2, 2, 1, 3]); this.shafts.push(g); }
  }
  door(x, z, side, open){
    const h = 3.5, ry = -side * Math.PI / 2; this.put(p => { p.add(new THREE.PlaneGeometry(1.8, h), 'night.shade', { y: h / 2, z: 0.02 }); for (const s of [-1, 1]) p.rb(0.24, h, 0.34, 'room.woodDeep', { x: s * 1.02, y: h / 2 }); p.rb(2.5, 0.3, 0.42, 'room.woodDeep', { y: h + 0.1, rz: 0.03 }); }, { x, z, ry });
    const c = Math.cos(ry), s = Math.sin(ry); this.put(p => { p.rb(1.8, h - 0.08, 0.12, 'room.wood', { x: 0.9, y: h / 2 }, 0.03); for (const v of [0.27, 0.72]) for (const u of [0.5, 1.3]) p.rb(0.58, h * 0.34, 0.06, 'room.woodDark', { x: u, y: h * v, z: 0.07 }, 0.02); p.sp(0.09, 'ui.gold', { x: 1.62, y: h * 0.48, z: 0.13 }); }, { x: x - 0.9 * c + 0.1 * s, z: z + 0.9 * s + 0.1 * c, ry: ry - open }, true);
  }
  armchair(x, z, ry, c){ this.put(p => { p.rb(1.7, 0.5, 1.4, c, { y: 0.55 }); p.rb(1.7, 1.9, 0.45, c, { y: 1.35, z: -0.6 }); for (const s of [-1, 1]){ p.rb(0.4, 0.95, 1.5, c, { x: s * 0.85, y: 0.75 }); for (const q of [-0.5, 0.5]) p.cy(0.07, 0.05, 0.3, 'room.woodDeep', { x: s * 0.75, y: 0.13, z: q }); } p.rb(1.3, 0.24, 1.2, 'toy.yellow', { y: 0.88, z: 0.1 }); }, { x, z, ry }); }
  clock(x, z, ry){ const W = 'room.woodDark'; this.put(p => { p.rb(1.1, 0.5, 0.7, W, { y: 0.25 }); p.rb(0.85, 2.1, 0.55, W, { y: 1.5 }); p.rb(1.2, 1.15, 0.75, W, { y: 2.95 }); p.rb(1.36, 0.2, 0.85, 'ui.gold', { y: 3.55 }); p.cy(0.44, 0.44, 0.08, 'toy.cream', { y: 2.95, z: 0.4, rx: Math.PI / 2 }); p.rb(0.06, 0.34, 0.05, 'shade.ink', { y: 3.08, z: 0.46 }); p.rb(0.26, 0.06, 0.05, 'shade.ink', { x: 0.1, y: 2.95, z: 0.46 }); p.cy(0.17, 0.17, 0.05, 'ui.gold', { y: 1.15, z: 0.3, rx: Math.PI / 2 }); p.rb(0.05, 0.9, 0.04, 'ui.gold', { y: 1.65, z: 0.29 }); }, { x, z, ry }); }
  shelf(x, z, ry, r, w = 3.4, h = 5){
    const books = ['toy.red', 'touch.lagoon', 'toy.yellow', 'toy.green', 'toy.orange', 'toy.cream', 'sea.deep'];
    this.put(p => {
      p.rb(w, h, 0.12, 'room.woodDeep', { y: h / 2, z: -0.35 }); for (const s of [-1, 1]) p.rb(0.16, h, 0.8, 'room.woodDark', { x: s * w / 2, y: h / 2 }); p.rb(w + 0.4, 0.25, 0.95, 'room.woodDark', { y: h + 0.1 });
      for (let y = 0.1; y < h - 0.3; y += 0.98){ p.rb(w, 0.12, 0.8, 'room.woodDark', { y }); for (let q = -w / 2 + 0.2; q < w / 2 - 0.3;){ const t = 0.18 + r() * 0.16, tall = 0.55 + r() * 0.25; if (r() > 0.12) p.add(new THREE.BoxGeometry(t, tall, 0.5), strong(books[r() * 7 | 0]), { x: q + t / 2, y: y + 0.07 + tall / 2, z: 0.02, rz: r() > 0.88 ? 0.16 : 0 }); q += t + 0.02; } }
    }, { x, z, ry });
  }
  web(x, y, z, s, flip){ for (let i = 0; i <= 4; i++){ const a = i / 4 * Math.PI / 2, b = (i + 1) / 4 * Math.PI / 2, lines = [[0, 0, Math.cos(a) * 1.25, Math.sin(a) * 1.25], ...(i < 4 ? [0.35, 0.6, 0.85, 1.1].map(r => [Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r]) : [])]; for (const [x0, y0, x1, y1] of lines){ const dx = (x1 - x0) * s * flip, dy = (y0 - y1) * s; this.plain.add(new THREE.BoxGeometry(0.025, Math.hypot(dx, dy), 0.02), 'sea.far', { x: x + (x0 + x1) / 2 * s * flip, y: y - (y0 + y1) / 2 * s, z, rz: Math.atan2(dy, dx) - Math.PI / 2 }); } } }
  chandelier(x, y, z, s){ this.put(p => { p.cy(0.04, 0.04, 3 * s, 'ui.gold', { y: 1.6 * s }); p.sp(0.25 * s, 'ui.gold'); p.to(1.3 * s, 0.07 * s, 'ui.gold', { rx: Math.PI / 2 }); for (let i = 0; i < 4; i++) p.cy(0.035 * s, 0.035 * s, 2.6 * s, 'ui.gold', { rz: Math.PI / 2, ry: i * Math.PI / 4 }); }, { x, y, z }); for (let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; this.candle(x + Math.cos(a) * 1.3 * s, y + 0.1 * s, z + Math.sin(a) * 1.3 * s, 0.8 * s); } }
  /* a picture hanging a little crooked; its frame here, its picture hung by the house */
  picture(x, y, z, side, tilt){ const ry = -side * Math.PI / 2; this.put(p => { for (const s of [-1, 1]){ p.rb(2, 0.17, 0.18, 'ui.gold', { y: s * 1.05 }); p.rb(0.17, 2.4, 0.18, 'ui.gold', { x: s * 0.85 }); } }, { x, y, z, ry, rz: 0 }); (this.hung ||= []).push({ x: x - side * 0.05, y, z, ry, tilt }); }
}

class House extends Board3D {
  land(world){
    const { scene, sun, hemi, renderer } = this.A; renderer.shadowMap.enabled = false; scene.environmentIntensity = 0.2; beams.uWarm.value.copy(pal('room.glow'));
    this.dark = { hemi: pal('sea.far'), low: pal('night.hills'), sun: pal('sky.bright'), fog: pal('sea.shade', 0.42) }; this.bright = { hemi: pal('room.glow'), low: pal('room.woodLight'), sun: pal('sky.sunGlow'), fog: pal('sea.deep') };
    scene.fog = new THREE.Fog(this.dark.fog.clone(), 17, 46); scene.background = scene.fog.color; this.hemi = hemi; this.sun = sun; sun.position.set(-6, 9, 8);
    this.lamps = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(pal('touch.tangerine'), 0, 10, 1.7); scene.add(l); return l; }); this.lamp = new THREE.PointLight(pal('sky.sun'), 15, 7, 1.4); this.lamp.position.set(0, 4.6, 3.9); scene.add(this.lamp);
    this.pane = new THREE.MeshBasicMaterial({ map: night() }); this.halo = glowing(texture(128, 128, k => { const g = k.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [u, a] of [[0, 1], [0.2, 0.45], [0.45, 0.13], [0.75, 0.02], [1, 0]]) g.addColorStop(u, alpha('earth.snow', a)); k.fillStyle = g; k.fillRect(0, 0, 128, 128); }), 'touch.tangerine', 0.5); this.unlit = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.shaft = glowing(texture(64, 64, k => { const g = k.createLinearGradient(0, 0, 64, 0); [[0, 0], [0.3, 1], [0.7, 1], [1, 0]].forEach(([u, a]) => g.addColorStop(u, color(a ? 'earth.snow' : 'night.shade'))); k.fillStyle = g; k.fillRect(0, 0, 64, 64); }), 'sky.high', 0.1);
    this.rooms = ROOMS.map((r, n) => this._room(world, r, n)); this._bed(world); this._ghosts(world); this.kids4 = [];
  }

  /* ---------- the house ---------- */
  _room(world, { id, half, tall }, n){
    const g = new THREE.Group(), R = new Room(), r = rng(11 + n * 7), last = n === ROOMS.length - 1, long = last ? 36 : LONG, front = n ? 0 : 10, len = long + front, mid = (front - long) / 2; world.add(g); g.at = n * LONG; g.long = long;
    /* the walls in their paper, the ceiling, the boards of the floor, the wainscot and the beams */
    const map = paper(PAPER[id]), wall = (w, h) => { const q = new THREE.PlaneGeometry(w, h, Math.ceil(w / 4), 2), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2.2, uv.getY(i) * h / 2.2); return q; };
    const m = torchlit(new THREE.MeshLambertMaterial({ map })), add = (geo, mat, ink = false) => { const o = mesh(geo, mat, ink); g.add(o); return o; };
    for (const s of [-1, 1]) add(wall(len, tall).rotateY(-s * Math.PI / 2).translate(s * half, tall / 2, mid), m);
    const end = (z, wide, high) => { if (last){ add(wall(half * 2, tall).translate(0, tall / 2, z), m); return; } for (const s of [-1, 1]) add(wall(12 - wide, 12).translate(s * (12 + wide) / 2, 6, z), m); add(wall(wide * 2, 12 - high).translate(0, (12 + high) / 2, z), m); R.put(p => { for (const s of [-1, 1]) p.rb(0.5, high, 0.7, 'room.woodDeep', { x: s * wide, y: high / 2 }); p.rb(wide * 2 + 1.2, 0.55, 0.8, 'room.woodDeep', { y: high }); }, { z }); };
    end(-long + 0.05, 4.4, 5.6);
    R.soft.add(new THREE.BoxGeometry(half * 2, 0.1, len), pal('sea.shade', 0.4), { y: tall + 0.05, z: mid });
    for (let x = -half; x < half; x += 0.7) for (let z = front; z > -long;){ const l = Math.min(3 + r() * 3.4, z + long); R.wood.add(new THREE.BoxGeometry(0.68, 0.1, l - 0.03), pal(r() > 0.5 ? 'room.wood' : 'room.woodDark', 0.85 + r() * 0.25), { x: x + 0.35, y: -0.05, z: z - l / 2 }); z -= l; }
    for (const s of [-1, 1]){ R.wood.add(new THREE.BoxGeometry(0.2, 1.15, len), strong('room.woodDeep'), { x: s * (half - 0.05), y: 0.58, z: mid }); R.soft.rb(0.34, 0.16, len, 'room.woodDeep', { x: s * (half - 0.1), y: 1.2, z: mid }, 0.04); R.soft.rb(0.4, 0.4, len, 'room.woodDeep', { x: s * (half - 0.1), y: tall - 0.15, z: mid }, 0.05); }
    for (let z = front - 1; z > -long + 1; z -= STRIDE) R.soft.rb(half * 2, 0.34, 0.4, 'room.woodDeep', { y: tall - 0.12, z }, 0.05);
    this[`_${id}`](R, half, tall, long, r);
    if (!last) for (const s of [-1, 1]) R.web(s * (half - 0.25), tall - 0.25, front - 1 - STRIDE * 3 + 0.25, 1.4, -s);
    g.toys = R.toys || []; g.candles = R.candles; g.hung = (R.hung || []).map((q, i) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.1), torchlit(new THREE.MeshLambertMaterial({ map: texture(256, 320, () => {}) }))); o.position.set(q.x, q.y, q.z); o.rotation.y = q.ry; o.of = PICTURES[(i + n * 2) % PICTURES.length]; g.add(o); return o; });
    add(R.soft.build(), surface(), true); add(R.wood.build(), surface('wood', 2.6), true); add(R.plain.build(), this.unlit);
    for (const [list, mat] of [[R.panes, this.pane], [R.glows, this.halo], [R.shafts, this.shaft]]) for (const q of list) add(q, mat);
    return g;
  }
  _rug(R, w, from, len){ R.soft.add(new THREE.BoxGeometry(w, 0.05, len), strong('toy.red'), { y: 0.02, z: from - len / 2 }); for (const s of [-1, 1]) R.soft.add(new THREE.BoxGeometry(0.16, 0.06, len), strong('ui.gold'), { x: s * (w / 2 - 0.22), y: 0.02, z: from - len / 2 }); for (let z = from - 1; z > from - len + 0.5; z -= 2.2) R.soft.add(new THREE.BoxGeometry(0.62, 0.06, 0.62), strong('ui.gold'), { y: 0.021, z, ry: Math.PI / 4 }); }
  _hall(R, half, tall, long){
    this._rug(R, 3.6, 10, long + 10);
    for (let z = 0; z > -long + 3; z -= 9){ R.window(-half + 0.02, 3.3, z, -1, 3.4, 1.8); R.door(half - 0.02, z - 4.6, 1, 0.5); R.picture(half - 0.06, 3.5, z - 0.4, 1); R.picture(-half + 0.06, 3.5, z - 4.6, -1); R.candle(half - 0.35, 2.7, z - 2.3); R.candle(-half + 0.35, 2.7, z - 2.3); }
    R.armchair(-half + 1.3, -7.3, 0.75, 'toy.green'); R.clock(-half + 0.8, -11.6, Math.PI / 2 - 0.3); R.clock(half - 0.8, -18.2, -Math.PI / 2 + 0.2); R.armchair(half - 1.3, -27.4, -0.75, 'toy.orange'); R.chandelier(0, tall - 1.1, -14, 0.8); R.chandelier(0, tall - 1.1, -31, 0.8);
  }
  _library(R, half, tall, long, r){
    this._rug(R, 5, -2, long - 4);
    for (const s of [-1, 1]) for (let z = -3; z > -long + 2; z -= 3.9) if ((-z - 3) % 15.6 < 11) R.shelf(s * (half - 0.5), z, -s * Math.PI / 2, r, 3.6, 5.2); else { R.window(s * (half - 0.02), 3.6, z, s, 4, 2); R.candle(s * (half - 0.35), 2.7, z + 1.6); R.armchair(s * (half - 1.6), z, -s * 0.8, s > 0 ? 'toy.orange' : 'toy.green'); }
    for (const z of [-9, -27]) R.put(p => { for (const s of [-1, 1]) p.rb(0.12, 5.6, 0.12, 'room.wood', { z: s * 0.35, y: 2.7 }); for (let i = 0; i < 8; i++) p.rb(0.1, 0.09, 0.7, 'room.wood', { y: 0.4 + i * 0.62 }); }, { x: half - 1.5, z, rz: -0.13 });
    R.chandelier(0, tall - 1.2, -12, 0.9); R.chandelier(0, tall - 1.2, -30, 0.9); R.clock(-half + 1.2, -long + 1.2, 0.5);
  }
  _attic(R, half, tall, long, r){
    for (let z = 2; z > -long + 1; z -= STRIDE) for (const s of [-1, 1]) R.put(p => p.rb(0.34, 5.4, 0.34, 'room.woodDark'), { x: s * (half - 1.5), y: tall - 1.5, z, rz: s * 0.95 }, true);
    R.toys = []; const box = (x, z, s, ry) => R.put(p => { p.rb(1.3, 1, 1.1, 'room.wood', { y: 0.5 }, 0.04); for (const y of [0.2, 0.8]) p.rb(1.36, 0.12, 1.16, 'room.woodDark', { y }, 0.03); }, { x, z, ry, sx: s, sy: s, sz: s }, true);
    const trunk = (x, z, ry, c) => R.put(p => { p.rb(1.8, 0.9, 1.1, c, { y: 0.45 }); p.cy(0.55, 0.55, 1.8, c, { y: 0.9, rz: Math.PI / 2 }); for (const q of [-0.6, 0.6]) p.rb(0.16, 1.05, 1.18, 'ui.gold', { x: q, y: 0.52 }); p.rb(0.3, 0.3, 0.12, 'ui.gold', { y: 0.8, z: 0.56 }); }, { x, z, ry });
    for (let z = -2, k = 0; z > -long + 3; z -= 4.6, k++) for (const s of [-1, 1]){ const x = s * (half - 1.2 - r() * 0.4), turn = r() * 0.8 - 0.4; if ((k + (s > 0)) % 3 === 1) trunk(x, z, -s * 0.9, k % 2 ? 'touch.lagoon' : 'thing.scarlet'); else { box(x, z, 1.1, turn); if (k % 2) box(x - s * 0.1, z - 1.3, 1.4, -turn); } if ((k + (s > 0)) % 3) R.toys.push([TOYS[(k * 2 + (s > 0)) % TOYS.length], x, (k + (s > 0)) % 3 === 1 ? 1.45 : 1.1, z, -s * 0.7]); }
    for (let z = -6; z > -long + 3; z -= 11){ R.window(-half + 0.02, 3.2, z, -1, 2.6, 2.2); R.window(half - 0.02, 3.2, z - 5, 1, 2.6, 2.2); R.candle(half - 0.4, 2.6, z); R.candle(-half + 0.4, 2.6, z - 5); }
  }
  _ballroom(R, half, tall, long){
    const end = -long; for (const x of [-7.4, 7.4]) R.window(x, 5.2, end + 0.1, 0, 6.2, 3.1); for (const s of [-1, 1]) for (const z of [-6, -14, -22]){ R.window(s * (half - 0.03), 5, z, s, 5.4, 2.6); R.candle(s * (half - 0.4), 3.6, z - 3.6, 1.3); }
    R.put(p => { for (const x of [-4.4, 4.4]){ p.cy(0.5, 0.55, tall, 'room.woodDeep', { x, y: tall / 2 }); for (const y of [0.25, tall - 0.5]) p.rb(1.5, 0.5, 1.5, 'ui.gold', { x, y }); } }, { z: end + 1 }); const z = -STOP + GIANT_AT[2] + 2;
    for (const [q, y, c] of [[7, 0.02, 'toy.red'], [6.6, 0.025, 'ui.gold'], [6.3, 0.03, 'toy.red']]) R.soft.add(new THREE.CylinderGeometry(q, q, 0.05, 40), strong(c), { y, z }); for (const x of [-5.4, 5.4]) R.chandelier(x, tall - 2.4, z, 0.95);
  }

  /* ---------- the bed and the children ---------- */
  _bed(world){
    const w = 5, B = this.bed = new THREE.Group(); B.position.z = 1.5; world.add(B); this.kitted = [];
    B.add(mesh(lp(p => {
      p.rb(w, 0.34, 2.5, 'sky.low', { y: 0.72, z: -0.3 }, 0.14); p.rb(w + 0.14, 0.2, 1.9, 'touch.lagoon', { y: 0.86, z: -0.62 }, 0.09); p.rb(w + 0.16, 0.12, 0.3, 'sky.low', { y: 0.93, z: 0.3 }, 0.06); for (let i = 0; i < 6; i++) p.rb(0.4, 0.05, 1.7, 'toy.yellow', { x: -2.1 + i * 0.84, y: 0.95, z: -0.65 }, 0.02);
      p.rb(w + 0.1, 0.3, 3, 'room.wood', { y: 0.45 }); p.cy(0.055, 0.055, w, 'ui.gold', { y: 1.42, z: -1.62, rz: Math.PI / 2 }); for (let i = 1; i < 8; i++) p.cy(0.035, 0.035, 0.75, 'ui.gold', { x: -w / 2 + i * w / 8, y: 1.05, z: -1.62 });
      for (const s of [-1, 1]){ p.cy(0.09, 0.09, 1.25, 'ui.gold', { x: s * w / 2, y: 0.95, z: -1.62 }); p.sp(0.17, 'ui.gold', { x: s * w / 2, y: 1.65, z: -1.62 }); for (const q of [-1.4, 1.2]) p.cy(0.3, 0.3, 0.16, 'toy.red', { x: s * 2.2, y: 0.3, z: q, rz: Math.PI / 2 }); }
    }), own()));
    /* a beam of light: a cone, bright at the torch */
    const cone = new THREE.CylinderGeometry(0.06, 1, 1, 32, 1, true).translate(0, -0.5, 0), bulb = new THREE.CircleGeometry(0.14, 20).rotateX(Math.PI / 2).translate(0, -0.325, 0), glow = new THREE.MeshBasicMaterial({ color: pal('sky.sun'), side: THREE.DoubleSide });
    this.torches = beams.uAt.value.map(() => {
      const g = new THREE.Group(), body = new THREE.Mesh(undefined, own()), lens = new THREE.Mesh(bulb, glow), beam = new THREE.Mesh(cone, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color() }, a: { value: 1 } },
        vertexShader: 'varying float k; varying vec3 n; varying vec3 v; void main(){ k = uv.y; n = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position, 1.0); v = -normalize(q.xyz); gl_Position = projectionMatrix * q; }',
        fragmentShader: 'uniform vec3 c; uniform float a; varying float k; varying vec3 n; varying vec3 v; void main(){ gl_FragColor = vec4(c, a * 0.42 * pow(abs(dot(normalize(n), v)), 0.75) * (0.12 + 0.88 * pow(k, 1.6))); }' }));
      beam.renderOrder = 5; beam.frustumCulled = false; world.add(g, beam); g.add(body, lens); return { g, body, lens, beam };
    });
  }
  _kids4(g, t, dt){
    const seats = g.seats, n = seats.length, party = g.party > 0.3, at = beams.uAt.value;
    this.torches.forEach((T, i) => { T.g.visible = T.beam.visible = false; at[i].w = 0; if (this.kitted[i]) this.kitted[i].root.visible = false; });
    if (fxState.hidePlayers) return;
    seats.forEach((i, k) => {
      const kid = g.kids[i], look = crew.lookOf(i), key = lookKey(look), T = this.torches[i]; let R = this.kitted[i];
      if (!R || R.key !== key){ if (R){ this.world.remove(R.root); disposeCharacter(R); } R = this.kitted[i] = buildCharacter(LOOK, look, { lit: own() }); this.world.add(R.root); for (const q of ['head', 'body', 'armL', 'armR', 'legL', 'legR']) inked(R.m[q], { wide: 0.0026 }); const hue = new THREE.Color(PLAYER_COLORS[i]); T.body.geometry = lp(p => { p.cy(0.085, 0.085, 0.36, hue); p.cy(0.09, 0.16, 0.16, 'toy.yellow', { y: -0.24 }); }); T.beam.material.uniforms.c.value.copy(hue).lerp(pal('room.glow'), 0.45); beams.uCol.value[i].copy(hue); }
      const X = seatX(k, n), rock = Math.sin(t * 2.2 + i) * 0.02, hurt = kid.dark ? Math.sin(t * 22) * 0.1 : 0;
      poseCharacter(R, LOOK, { X, Z: -1.25, t: kid.duck ? 0.6 : t + i, pose: party ? 'cheer' : kid.duck ? 'crouch' : 'stand', air: BED, scale: KID, turn: party ? Math.PI : 0 }, dt); R.root.visible = true; R.root.rotation.z = rock + hurt; if (party) return;
      const L = g.light(i), side = kid.side, arm = R.m[side > 0 ? 'armR' : 'armL'], sh = V(X + side * 0.3, BED + (kid.duck ? 0.3 : 0.56) * KID, 1.22), to = V(...away(L.x, L.y, REACH + EYE[2], this.W / this.H)), d = to.clone().sub(sh).normalize(), held = d.clone().multiplyScalar(0.55).add(V(side * 0.8, kid.up ? 0.5 : -0.25, 0)).normalize();
      arm.quaternion.setFromUnitVectors(DOWN, held); if (side > 0) R.m.armL.rotation.set(0, 0, -0.1); else R.m.armR.rotation.set(0, 0, 0.1); R.m.head.rotation.y = -Math.atan2(d.x, -d.z) * 0.7; R.m.head.rotation.x = d.y * 0.4;
      T.g.visible = true; T.g.position.copy(sh).addScaledVector(held, 0.38 * KID); d.copy(to).sub(T.g.position); const far = d.length(); T.g.quaternion.setFromUnitVectors(DOWN, d.normalize());
      const on = kid.dark ? (Math.sin(t * 40) > 0.75 ? 0.4 : 0) : kid.up ? 1 : 0.55, wide = LIGHT * (REACH + EYE[2]) / (0.5 / Math.tan(FOV * Math.PI / 360)); T.lens.visible = on > 0; T.beam.visible = on > 0; T.beam.position.copy(T.g.position).addScaledVector(d, 0.36); T.beam.quaternion.copy(T.g.quaternion); T.beam.scale.set(wide, far, wide); T.beam.material.uniforms.a.value = on;
      at[i].set(L.x * this.W / this.H, 1 - L.y, LIGHT, on);
    });
  }

  /* ---------- the ghosts ---------- */
  _ghosts(world){
    const sheet = sheetGeo(), faces = ['calm', 'boo', 'giggle'].map(faceGeo); this.sheet = sheet;
    const make = (geo) => { const g = new THREE.Group(), s = new THREE.Group(), body = mesh(geo, cloth('plain')), fs = faces.map(f => new THREE.Mesh(f, this.unlit)), friend = new THREE.Mesh(undefined, surface('strokes', 1.6)); s.add(body, ...fs); g.add(s, friend); g.visible = false; world.add(g); return Object.assign(g, { sheet: s, body, faces: fs, friend }); };
    this.pool = Array.from({ length: GHOSTS }, () => make(sheet)); this.boss = make(sheetGeo(10, 0.64, 1.45)); this.boss.body.material = cloth('dots');
  }
  /* a model with its feet at 0, its middle over them, and `size` long along `by` */
  _sized(slot, size, by){ this.sizes ||= {}; return this.sizes[slot + size + by] ||= (() => { const g = smoothed(model(slot).clone()); g.computeBoundingBox(); const b = g.boundingBox, k = size / (b.max[by] - b.min[by]), m = b.getCenter(V(0, 0, 0)); return g.translate(-m.x, -b.min.y, -m.z).scale(k, k, k); })(); }
  _ghost(G, o, g, t){
    const s = g.spot(o), off = o.off ? g.t - o.off : 0, tickle = o.lit && !o.off ? Math.sin(t * 24 + o.n) * 0.05 : 0, grow = clamp((g.t - o.born) / 0.4, 0, 1) || +!!g.poster; G.visible = true; G.position.set(s.x, s.y, s.z); G.scale.setScalar(o.size * grow); G.rotation.set(0, -s.x * 0.08, 0);
    G.body.material = cloth(SHEETS[o.sheet]); G.faces.forEach((f, k) => { f.visible = k === (o.lit || o.off ? 2 : o.n % 2); });
    /* the sheet: a sway and a giggle; found, it whirls up and away */
    const S = G.sheet; S.visible = off < 0.9; S.position.set(off * 1.6, off * 5.5, -off * 1.5); S.rotation.set(0, off * 3, tickle + Math.sin(t * 1.6 + o.n) * 0.06 - off * 1.3); S.scale.set(1 + tickle * 0.6, 1 - tickle * 0.6, 1).multiplyScalar(1 - clamp(off - 0.4, 0, 0.5) * 1.8);
    const [slot, size, by, turn] = FRIENDS[o.friend], F = G.friend; F.visible = !!o.off; F.geometry = this._sized(slot, size, by); const hop = o.off ? Math.abs(Math.sin(off * 7)) * 0.35 : 0, go = clamp((off - 1.2) / 0.5, 0, 1); F.position.set(0, hop - 0.12 - go * go * 5, 0); F.rotation.y = turn + (o.off ? Math.sin(off * 9) * 0.25 : 0); F.scale.setScalar(o.off ? 0.6 + 0.6 * settle(off / 0.5) : 0.6);
  }
  stand(){
    if (!NEEDED.map(model).every(Boolean)) return false;
    const put = (slot, size, by, x, y, z, ry, parent) => { const o = mesh(this._sized(slot, size, by), surface('strokes', 1.6)); o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };
    for (const r of this.rooms) for (const [slot, x, y, z, ry] of r.toys) put(slot, 1, 'y', x, y, z, ry, r);
    this.crowd = new THREE.Group(); this.world.add(this.crowd); this.guests = PARTY.map(([slot, size, by, x, z, ry]) => put(slot, size, by, x, 0, z, ry, this.crowd));
    /* the books that fly out of the library: a cover and its pages on each side, flapping about the back */
    this.books = ['toy.red', 'toy.yellow', 'touch.lagoon', 'toy.orange', 'touch.mint', 'toy.yellow', 'toy.red'].map(c => { const o = new THREE.Group(); o.visible = false; o.wings = [-1, 1].map(s => { const w = mesh(lp(p => { p.rb(0.72, 0.07, 1.02, c, { x: s * 0.37 }, 0.03); p.rb(0.62, 0.12, 0.9, 'earth.snow', { x: s * 0.33, y: 0.08 }, 0.04); }), surface('strokes', 1.6, { emissive: pal(c), emissiveIntensity: 0.25 })); o.add(w); return w; }); this.world.add(o); return o; });
    /* flags across the ballroom */
    const F = ['toy.red', 'toy.yellow', 'touch.lagoon', 'toy.orange', 'touch.mint']; this.crowd.add(this.flags = mesh(lp(p => { for (const a of [-10, 0]) for (let i = 0; i < 13; i++){ const u = (i + 0.5) / 13, x = a + 10 * u, y = 8.6 - Math.sin(Math.PI * u) * 1.5; p.cn(0.34, 0.8, F[i % 5], { x, y: y - 0.35, z: -9, rx: Math.PI, sz: 0.2 }); p.rb(0.82, 0.05, 0.05, 'earth.snow', { x, y: y + 0.05, z: -9, rz: Math.atan2(-Math.cos(Math.PI * u) * 1.5 * Math.PI, 10) }); } }))); return true;
  }

  /* ---------- a frame ---------- */
  _aim(W, H){ const cam = this.camera; cam.aspect = W / H; cam.fov = FOV; cam.updateProjectionMatrix(); cam.position.set(...EYE); cam.rotation.set(-TILT, 0, 0); cam.updateMatrixWorld(true); }
  frame({ game: g }, t, dt){
    const z = g.z, A = this.A, lit = clamp(g.party / 0.8, 0, 1), { dark, bright } = this; beams.uRes.value.set(A.pw, A.ph);
    for (const [c, k] of [[this.hemi.color, 'hemi'], [this.hemi.groundColor, 'low'], [this.sun.color, 'sun'], [A.scene.fog.color, 'fog']]) c.copy(dark[k]).lerp(bright[k], lit);
    this.hemi.intensity = lerp(0.95, 2.3, lit); this.sun.intensity = lerp(0.8, 1.6, lit); A.scene.fog.near = lerp(17, 30, lit); A.scene.fog.far = lerp(46, 90, lit); this.lamp.intensity = 15 * (1 - lit);
    /* the rooms in sight, and the four candles nearest ahead that throw their light on them */
    const near = [];
    for (const r of this.rooms){ r.position.z = z - r.at; r.visible = r.position.z < 48 && r.position.z - r.long < 9; if (!r.visible) continue; for (const o of r.hung) if (!o.done && pic(o.of[0])){ o.done = true; const cv = o.material.map.image, k = cv.getContext('2d'); k.fillStyle = color(o.of[1]); k.fillRect(0, 0, 256, 320); k.fillStyle = color(o.of[1], 'shade'); k.fillRect(0, 230, 256, 90); drawPic(k, o.of[0], 128, 165, 190); o.material.map.needsUpdate = true; } for (const q of r.candles) if (q.z + r.position.z < 5) near.push([q, q.z + r.position.z]); }
    near.sort((a, b) => b[1] - a[1]); this.lamps.forEach((l, k) => { const q = near[k]; l.intensity = q ? 9 * clamp((5 - q[1]) / 2, 0, 1) * (0.92 + 0.08 * Math.sin(t * 9 + q[0].x * 5 + q[0].z)) : 0; if (q) l.position.set(q[0].x, q[0].y, q[1]); });
    this.bed.rotation.z = Math.sin(t * 2.2) * 0.008; this.bed.position.y = Math.abs(Math.sin(t * 5)) * 0.02 * (g.giant ? 0 : 1);
    this.pool.forEach((G, k) => { const o = g.ghosts[k]; if (o) this._ghost(G, o, g, t); else G.visible = false; });
    this._boss(g, t, lit); this._flock(g, t); this._kids4(g, t, dt);
  }
  _boss(g, t, lit){
    const b = g.giant, G = this.boss, S = GIANT_TALL / TOP; G.visible = !!b && g.party < 1.6; this.crowd.visible = !!b && g.party > 0; G.friend.visible = false; if (!b) return;
    const up = 1 - (1 - clamp(b.t / 1.3, 0, 1)) ** 3, off = g.party, jolt = b.lit ? Math.sin(t * 20) * 0.02 * b.lit : 0; G.position.set(GIANT_AT[0], lerp(-9, GIANT_AT[1], up) + Math.sin(t * 1.4) * 0.15 + off * off * 9, GIANT_AT[2] - off * 2); G.scale.setScalar(S); G.sheet.rotation.set(0, off * 1.6, Math.sin(t * 1.1) * 0.04 + jolt - off * 0.6); G.faces.forEach((f, k) => { f.visible = k === (off || b.lit > 1 ? 2 : b.lit ? 0 : 1); });
    if (lit) this.guests.forEach((o, k) => { const u = g.party * 1.6 - k * 0.12; o.scale.setScalar(Math.max(0.001, settle(u))); o.position.y = Math.abs(Math.sin(t * 4.5 + k * 1.1)) * 0.35; o.rotation.z = Math.sin(t * 4.5 + k) * 0.06; }); this.flags.position.y = (1 - settle(g.party)) * 5;
  }
  _flock(g, t){
    const f = g.flight; this.books.forEach((o, k) => {
      o.visible = f != null; if (f == null) return; const flap = Math.sin(t * 13 + k * 2), s = k % 2 ? 1 : -1;
      o.position.set((k - 3) * 1.05 * (0.6 + 0.4 * f), 2.4 + (k % 2) * 0.4 - flap * 0.12, lerp(-34, 1.5, f) - (k % 3) * 1.6); o.rotation.set(0.75, s * 0.15, s * 0.1); o.wings.forEach((w, n) => { w.rotation.z = (n ? 1 : -1) * (0.25 + flap * 0.6); });
    });
  }
}
