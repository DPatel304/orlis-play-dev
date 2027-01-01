/* Cubo Putt in 3D: a valley of dinosaurs, the green with its bumpers, the volcano it climbs, the balls, the child's putter and everyone's Cubos. The dinosaurs, trees, toadstools and eggs are the library's; the rest is made in code.
   One sun and no cast shadows: a soft dark spot lies under each thing. What never moves is one shape.
   picture(c, W, H, hole, shown) draws what the game hands it and says whether it could; without WebGL the game draws the flat picture (art.js). */
import * as THREE from 'three';
import { clamp, color, crew, lerp, newCanvas, PLAYER_COLORS } from '../../../kit/index.js';
import { blobTexture, buildCharacter, disposeCharacter, dprOf, Governor, litMaterial, LOOK, lookKey, makeCanvas, makeRenderer, model, Parts, poseCharacter, shapes, show3D, smoothed, webglAvailable } from '../../../kit/3d.js';
import { at, BUMP, EYE, lengthOf, round, wayOf } from './course.js';
import { dimples, felt, flat, ground, HORIZON, mix, rays, ready, rock, valley } from './art.js';

const FAR = 80, TILES = 5, HIGH = 62, FOOT = 7, TAIL = 26, LAVA = 16, PUFFS = 14, SPOTS = 90, UP = new THREE.Vector3(0, 1, 0);      /* how far the hills stand, how often they repeat, how high the sky is, how far below us it starts; the most of each thing at once */
/* who lives here: [model, x, z, size, turn], and the trees and bushes */
const HERDS = [['pterry-longneck', -6.3, -14.6, 0.4, -0.2, 8, 2.8], ['pterry-trike', 8.3, -13.5, 0.33, Math.PI + 0.55, 4.6, 2.3]];
const PLANTS = [['mushroom-coral', -10.5, -18, 0.42], ['mushroom-teal', -13.2, -21, 0.5], ['mushroom-coral', 13.3, -20, 0.5], ['mushroom-teal', 10.6, -23, 0.5], ['tree-round', -17, -28, 0.55], ['tree-tall', -8.5, -30, 0.5], ['tree-round', 17.5, -28, 0.55], ['tree-tall', 12.5, -32, 0.5], ['tree-tall', -21, -30, 0.55], ['tree-round', -14, 4, 0.55], ['tree-tall', -19, -8, 0.5], ['tree-round', 19, -6, 0.5], ['tree-tall', 14, 6, 0.5], ['tree-tall', 0, 17, 0.5], ['tree-round', -8, 15, 0.5], ['tree-round', 9, 16, 0.55],
  ['bush', -7.3, -8.2, 0.55], ['bush', -8.4, -9, 0.8], ['bush', 7.8, -7.2, 0.5], ['bush', -3.2, -19.5, 0.6], ['bush', 9.6, -19, 0.8], ['bush', -6, -18.8, 0.8], ['bush', -4.6, -23.3, 0.7], ['bush', 8.3, -21.8, 0.6], ['bush', -9, 2, 0.8], ['bush', 9.5, 1, 0.9]];
const EGGS = [[9.4, -10.4, 0.1], [10.3, -10.2, -0.2], [9.9, -9.7, 0.25]];
const MODELS = [...HERDS.map(h => h[0]), ...new Set(PLANTS.map(p => 'pterry-' + p[0])), 'base-egg'];
/* how a Cubo holds its putter, in shares of its height (it faces -z): where the putter's middle is, which way its grip points, and where along it the hands are (right, left) */
const HOLD = [{ at: [0, 0.27, -0.35], to: [0, 0.84, 0.5], hands: [0.13, 0.22] }, { at: [0.02, 1.2, -0.12], to: [1, 0.12, 0], hands: [0.33, -0.26] }].map(h => ({ at: new THREE.Vector3(...h.at), way: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...h.to).normalize()), hands: h.hands })), ARM = 0.25;
let art = null;

export function picture(c, W, H, hole, shown){
  if (art === false || typeof document === 'undefined') return false;
  if (!art){
    if (!MODELS.every(n => model(n)) || !ready()) return false;      /* (still loading: the flat picture until they are here) */
    art = webglAvailable() && new Valley(hole); if (!art || !art.renderer) return art = false;
  }
  art.draw(W, H, dprOf(c), shown); show3D(c, art.canvas, W, H); return true;
}
/* where a place is on the screen, by the picture's own camera: { x, y, k } */
export const spotOf = (W, H, p) => { const q = art && art.v.set(p.x, p.y, p.z).project(art.camera); return q && q.z < 1 ? { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H } : { x: W / 2, y: H * 0.3 }; };
/* the cover, false until the models and the pictures are there */
export function cover(c, W, H, hole, shown){ const good = picture(c, W, H, hole, shown); if (!good) flat(c, W, H, hole, { ...shown, cols: PLAYER_COLORS }); return good; }

const tone = (name) => new THREE.Color(name[0] === '#' ? name : color(name)), plain = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o }), glass = (o) => plain({ transparent: true, depthWrite: false, ...o }), shiny = (o) => new THREE.MeshStandardMaterial({ roughness: 0.26, ...o });
const paper = (w, h, draw, o) => { const cv = newCanvas(w, h); draw(cv.getContext('2d'), w, h); return Object.assign(new THREE.CanvasTexture(cv), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }, o); }, again = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping };
const parts = (fill) => { const p = new Parts(); fill(p); return p.build(); };
/* a ribbon of n pieces whose two edges are written each frame */
const ribbon = (n) => { const g = new THREE.BufferGeometry(), ix = []; for (let k = 1; k < n; k++) ix.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k, 2 * k - 1, 2 * k + 1); g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); return g; };
/* a putter's head, its face away from us, and its stick, 1 long and straight up */
const head = (p, tint, o = {}) => { const s = o.s || 1, put = (g, t, x, y) => p.add(g, t, { x: (o.x || 0) + x * s, y: (o.y || 0) + y * s, z: o.z || 0, sx: s, sy: s, sz: s }); put(shapes.rbox(1.25, 0.46, 0.5, 0.2, 5), tint, 0, 0); put(shapes.rbox(1.27, 0.15, 0.52, 0.07, 3), 'earth.snow', 0, 0.02); put(shapes.sphere(0.17, 16, 12), 'earth.snow', 0.38, 0.24); };

class Valley {
  constructor(hole){
    this.canvas = makeCanvas(2, 2); this.renderer = makeRenderer(this.canvas, LOOK); if (!this.renderer) return;
    this.renderer.shadowMap.enabled = false; this.renderer.setClearColor(color('sky.clear'), 1); this.gov = new Governor({ tiers: [{ pr: 1 }, { pr: 0.75 }, { pr: 0.5 }] }); this.last = 0; this.key = ''; this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.o = new THREE.Object3D(); this.hole = hole;
    const S = this.scene = new THREE.Scene(), sun = new THREE.DirectionalLight(tone('earth.snow').lerp(tone('sky.sunGlow'), 0.4), 2.1); this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 190); sun.position.set(6, 10, 10); S.add(sun, new THREE.HemisphereLight(color('earth.snow'), color('sky.horizon'), 2.5));
    const mesh = this.mesh = (g, m, o = {}) => { const k = Object.assign(new THREE.Mesh(g, m), { frustumCulled: false }, o); S.add(k); return k; }, many = (g, m, n, o = {}) => { const k = Object.assign(new THREE.InstancedMesh(g, m, n), { frustumCulled: false, count: 0 }, o); S.add(k); return k; };
    this.sky = mesh(new THREE.CylinderGeometry(FAR, FAR, HIGH, 60, 1, true), plain({ side: THREE.BackSide, depthWrite: false, map: paper(2048, 1024, (g, w, h) => valley(g, w, h, 0.25), again) }), { renderOrder: -9 }); this.sky.material.map.repeat.set(-TILES, 1); this.sky.rotation.y = 0.35;
    const land = mesh(new THREE.CircleGeometry(FAR, 48).rotateX(-Math.PI / 2), plain({ depthWrite: false, map: paper(1024, 1024, ground, again) }), { renderOrder: -8 }); land.material.map.repeat.set(9, 9);
    this.rays = mesh(new THREE.PlaneGeometry(46, 46), glass({ map: paper(512, 512, rays) }), { renderOrder: -7, visible: false });
    this.lit = litMaterial(LOOK); this.green(); this.scenery();
    /* soft dark spots; lava and smoke */
    const spot = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.spots = many(spot, glass({ map: blobTexture(true), color: tone('shade.shadow'), opacity: 0.45 }), SPOTS, { renderOrder: -4 });
    this.lava = many(shapes.sphere(1, 20, 14), shiny({ emissive: tone('thing.orange'), emissiveIntensity: 0.3 }), LAVA); this.puffs = many(shapes.sphere(1, 20, 14), new THREE.MeshLambertMaterial({ color: tone('shade.paper'), emissive: tone('earth.snow'), emissiveIntensity: 0.12 }), PUFFS); for (let k = 0; k < LAVA; k++) this.lava.setColorAt(k, tone(k % 3 ? 'thing.orange' : 'toy.yellow'));
    /* the balls with their tails, and the star behind one */
    const ball = shapes.sphere(1, 32, 24); this.balls = PLAYER_COLORS.map(col => mesh(ball, shiny({ map: paper(512, 256, dimples(col)) }))); this.tails = PLAYER_COLORS.map(col => [[1, tone(col).lerp(tone('earth.snow'), 0.2), 0.55], [0.4, tone('earth.snow'), 0.8]].map(([w, tint, a]) => { const g = ribbon(TAIL), c = new Float32Array(TAIL * 8); for (let k = 0; k < TAIL * 2; k++) c.set([tint.r, tint.g, tint.b, a * (1 - (k >> 1) / (TAIL - 1)) ** 1.3], k * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return Object.assign(mesh(g, glass({ vertexColors: true, side: THREE.DoubleSide }), { renderOrder: 3 }), { wide: w }); }));
    this.star = mesh(parts(p => [[1.5, 0.98, 0.02, 'earth.snow'], [1.28, 0.82, 0.04, 'toy.yellow'], [1.02, 0.66, 0.06, 'sky.sun']].forEach(([a, b, z, tint]) => { const s = new THREE.Shape(); for (let k = 0; k < 24; k++){ const r = k % 2 ? b : a * (k % 4 ? 0.85 : 1), q = k * Math.PI / 12 + 0.1; s[k ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r); } p.add(new THREE.ShapeGeometry(s), tint, { z }); })), plain({ vertexColors: true }), { visible: false });
    /* the putter of whoever's turn it is: its head, and its stick from there to our hands */
    const own = shiny({ vertexColors: true }); this.putters = PLAYER_COLORS.map(col => [mesh(parts(p => head(p, tone(col))), own), mesh(parts(p => { p.add(shapes.cyl(0.066, 0.066, 0.62, 14), 'summer.skyLow', { y: 0.31 }); p.add(shapes.cyl(0.12, 0.12, 0.5, 18), tone(col), { y: 0.8 }); for (const y of [0.58, 0.66, 0.74, 0.82, 0.9]) p.add(shapes.cyl(0.135, 0.135, 0.022, 18), 'earth.snow', { y }); }), own)]);
    this.kids = PLAYER_COLORS.map(() => null);
  }
  /* the green: the felt along the hole's line, and the fat bumpers along both its sides, orange and white */
  green(){
    const way = wayOf(this.hole), n = way.length, g = ribbon(n), uv = new Float32Array(n * 4); way.forEach((p, k) => { for (const s of [0, 1]){ const d = (s * 2 - 1) * p.w; g.attributes.position.setXYZ(k * 2 + s, p.x + p.nx * d, p.y, p.z + p.nz * d); uv.set([s, p.s / 3], (k * 2 + s) * 2); } }); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.mesh(g, plain({ side: THREE.DoubleSide, map: paper(1024, 512, felt, again) }), { renderOrder: -5 });
    const rails = [], orange = tone('thing.orange'), white = tone('earth.snow'), long = lengthOf(this.hole);
    for (const s of [-1, 1]){
      const pts = way.filter((_, k) => k % 3 === 0 || k === n - 1).map(p => new THREE.Vector3(p.x + p.nx * (p.w + 0.2) * s, p.y + 0.14, p.z + p.nz * (p.w + 0.2) * s)), many = 420, t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), many, BUMP, 12), c = new Float32Array(t.attributes.position.count * 3);
      for (let i = 0; i < c.length / 3; i++) (Math.floor(i / 13) / many * long / 1.5 % 2 < 1.35 ? orange : white).toArray(c, i * 3); t.setAttribute('color', new THREE.BufferAttribute(c, 3)); t.deleteAttribute('uv'); rails.push(new Parts().append(t).add(shapes.sphere(0.34, 18, 14), 'toy.yellow', pts.at(-1)).build());
    }
    const all = new Parts(); rails.forEach(r => all.append(r)); this.mesh(all.build(), shiny({ vertexColors: true }));
  }
  scenery(){
    const still = new Parts(), spots = this.under = [], put = (n, x, z, s, ry = 0, y = 0, o = {}) => still.append(model(n), { x, y, z, sx: s, sy: s, sz: s, ry, ...o });
    PLANTS.forEach(([n, x, z, s], k) => { const bush = n === 'bush'; put('pterry-' + n, x, z, s, k * 1.3, bush ? s * 1.1 : 0); spots.push([x, 0.02, z, s * (bush ? 4 : 9), s * (bush ? 2 : 4)]); });
    const egg = smoothed(model('base-egg')); EGGS.forEach(([x, z, t]) => still.append(egg, { x, y: 0.42, z, sx: 1.05, sy: 1.05, sz: 1.05, ry: t * 3, rz: t })); spots.push([9.9, 0.02, -10.1, 2.6, 1.3]);
    for (let k = 0; k < 60; k++){ const x = -15 + 30 * (k * 0.618 % 1), z = 2 - 21 * (k * 0.755 % 1); if (Math.abs(x) < (z > -8 ? 6.6 : 3.8)) continue; still.add(shapes.sphere(0.1, 8, 6), ['earth.snow', 'toy.yellow', 'toy.pink'][k % 3], { x, y: 0.12, z, sy: 0.6 }).add(shapes.sphere(0.045, 6, 4), k % 3 === 1 ? 'thing.orange' : 'toy.yellow', { x, y: 0.18, z: z + 0.04 }); }
    this.mesh(still.build(), this.lit); this.herd = HERDS.map(([n, x, z, s, ry, w, d]) => { const m = this.mesh(smoothed(model(n)), this.lit); m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = ry; spots.push([x, 0.02, z + 0.1, w, d]); return m; });
    this.stools = (this.hole.toadstools || []).map(o => { const m = this.mesh(smoothed(model('pterry-mushroom-' + o.tint)), this.lit); m.position.set(o.x, 0.1, o.z); spots.push([o.x, 0.16, o.z, 1.7, 0.8]); return m; });
    const v = this.hole.hill; if (!v) return; spots.push([v.x, 0.03, v.z + 2, 19, 14]);
    /* the volcano, round, its rim a fat ring, and the glow inside */
    const line = [[v.foot + 0.5, 0], ...Array.from({ length: 25 }, (_, k) => [round(v, k / 24 * v.high), k / 24 * v.high]), [v.rim - 0.12, v.high + 0.18], [v.rim - 0.45, v.high + 0.1], [v.rim - 0.75, v.high - 0.5]], g = new THREE.LatheGeometry(line.map(p => new THREE.Vector2(...p)), 72, Math.PI), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + 0.035 * clamp((Math.abs(a) - 0.35) * 4, 0, 1) * Math.sin(a * 7 + 1) * (1 - y / v.high); p.setXYZ(i, x * k, y, z * k); uv.setY(i, clamp(y / (v.high + 0.2), 0, 1)); } g.computeVertexNormals();
    this.mount = new THREE.Group(); this.mount.position.set(v.x, 0, v.z); this.scene.add(this.mount); const add = (q, m, y = 0) => { const k = new THREE.Mesh(q, m); k.position.y = y; k.frustumCulled = false; this.mount.add(k); return k; };
    add(g, new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide, map: paper(2048, 1024, rock) })); add(shapes.torus(v.rim - 0.1, 0.3, 12, 44).rotateX(Math.PI / 2), shiny({ color: tone('thing.orange') }), v.high + 0.05); this.glow = add(new THREE.CircleGeometry(v.rim - 0.3, 32).rotateX(-Math.PI / 2), plain({ color: tone('dino.goldBelly') }), v.high - 0.05);
    const cloth = new THREE.Shape(); cloth.moveTo(0, 0); cloth.quadraticCurveTo(0.9, 0.25, 1.9, -0.45); cloth.quadraticCurveTo(0.9, -0.75, 0, -1.15); this.pole = add(parts(q => q.add(shapes.cyl(0.07, 0.07, 3.5, 12), 'earth.snow', { y: 1.75 }).add(shapes.sphere(0.16, 14, 10), 'toy.yellow', { y: 3.6 })), shiny({ vertexColors: true }), v.high); this.pole.position.x = v.rim - 0.3; this.pole.position.z = -0.2; this.pole.rotation.z = -0.05;
    this.cloth = new THREE.Mesh(new THREE.ExtrudeGeometry(cloth, { depth: 0.06, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 8 }), shiny({ color: tone('touch.cherry') })); this.cloth.position.y = 3.5; this.pole.add(this.cloth);
  }
  put(m, n, x, y, z, sx, sy = sx, sz = sx, rot = 0){ const o = this.o; o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rot, 0, 0); o.updateMatrix(); m.setMatrixAt(n, o.matrix); }

  draw(W, H, dpr, { t, dt, cam: eye, balls, putter, kids, rumble, blown, star, joy, bumped }){
    const now = performance.now(), R = this.renderer, cam = this.camera, v = this.hole.hill; this.gov.frame(now - this.last); this.last = now;
    const s = Math.min(dpr, 1920 / W) * this.gov.cfg.pr, w = Math.round(W * s), h = Math.round(H * s), key = [w, h, W, H].join(); if (key !== this.key){ this.key = key; R.setSize(w, h, false); cam.aspect = W / H; cam.setViewOffset(W, H, 0, (0.5 - HORIZON) * H, W, H); }
    const shake = rumble * 0.05; cam.position.set(eye.x + Math.sin(t * 47) * shake, eye.y + Math.sin(t * 61) * shake, eye.z); cam.lookAt(eye.at[0], eye.at[1], eye.at[2]); cam.updateMatrixWorld(); this.sky.position.set(eye.x, HIGH / 2 - FOOT, eye.z);
    let n = 0; const dark = (x, y, z, a, b = a, slope = 0) => n < SPOTS && this.put(this.spots, n++, x, y, z, a, 1, b, slope); for (const q of this.under) dark(...q);
    /* the herd breathes, and hops for joy; a toadstool that was hit squashes */
    this.herd.forEach((m, k) => { const [,,, size] = HERDS[k], hop = Math.abs(Math.sin(t * 7 + k)) * 0.7 * joy; m.position.y = hop; m.scale.set(size, size * (1 + Math.sin(t * 2 + k * 2) * 0.012 + hop * 0.05), size); m.rotation.z = Math.sin(t * 1.1 + k) * 0.012; });
    this.stools.forEach((m, k) => { const since = bumped?.[k] ?? 9, q = Math.exp(-since * 5) * Math.cos(since * 22) * 0.35; m.scale.set(0.16 * (1 + q * 0.6), 0.1 * (1 - q), 0.16 * (1 + q * 0.6)); });
    /* the volcano trembles, smokes a little, and blows */
    if (v){
      const q = rumble * Math.sin(t * 38) * 0.025; this.mount.scale.set(1 - Math.abs(q), 1 - Math.abs(q) * 0.6, 1 - Math.abs(q)); this.cloth.rotation.y = Math.sin(t * 3) * 0.25 - 0.15; this.cloth.scale.x = 1 + Math.sin(t * 5) * 0.05; const top = v.high, on = blown != null;
      for (let k = 0; k < PUFFS; k++){
        if (on && blown < 2.6){ const a = k / PUFFS * 6.283, u = clamp(blown / 0.5, 0, 1), out = (1.5 + 1.1 * (k % 3) / 2) * (1 - (1 - u) ** 3), r = (0.5 + 0.28 * (k % 4) / 3) * Math.min(1, blown * 9) * clamp((2.6 - blown) / 1.1, 0, 1); this.put(this.puffs, k, v.x + Math.cos(a) * out, top + 0.25 + 0.5 * (k % 2) * u + blown * 0.35, v.z + Math.sin(a) * out * 0.8 - 0.4, r); }
        else { const live = 4 + Math.round(rumble * 6), u = (t * (0.3 + rumble * 0.9) + k / live) % 1; this.put(this.puffs, k, v.x + Math.sin(k * 2.4 + u * 3) * 0.5 + u * 0.8, top + 0.1 + u * 2.6, v.z - 0.3, k < live ? Math.sin(u * Math.PI) * (0.32 + rumble * 0.2) : 0); }
      }
      this.lava.count = on && blown < 2.4 ? LAVA : 0; if (this.lava.count) for (let k = 0; k < LAVA; k++){ const late = (k % 4) * 0.09, u = Math.max(0, blown - late), a = k * 2.4, out = 1.6 + k * 0.618 % 1 * 2.6, up = 9.5 + k * 0.377 % 1 * 5, y = top + up * u - 7.5 * u * u; this.put(this.lava, k, v.x + Math.cos(a) * out * u, y, v.z + Math.sin(a) * out * 0.6 * u + 0.4, u > 0 && y > 0 ? 0.24 + 0.2 * (k % 3) / 2 : 0); }
      this.puffs.count = PUFFS; this.puffs.instanceMatrix.needsUpdate = this.lava.instanceMatrix.needsUpdate = true;
      const a = on ? clamp(blown * 12, 0, 1) * clamp((2.5 - blown) / 0.8, 0, 1) : rumble * 0.35; this.rays.visible = a > 0.01; if (this.rays.visible){ this.rays.material.opacity = a; this.rays.position.set(v.x, top + 2.2, v.z - 6); this.rays.quaternion.copy(cam.quaternion); this.rays.rotateZ(t * 0.25); }
    }
    this.star.visible = !!star && star.size > 0.02; if (this.star.visible){ this.star.position.set(star.x, star.y, star.z - 0.9); this.star.quaternion.copy(cam.quaternion); this.star.rotateZ(star.turn); this.star.scale.setScalar(star.size); }
    /* the balls: round they go the way they roll, a tail behind a fast one */
    this.balls.forEach((m, i) => {
      const b = balls.find(q => q.i === i); m.visible = !!b; for (const tail of this.tails[i]) tail.visible = !!b && b.tail.length > 2; if (!b) return; m.position.set(b.x, b.y, b.z); m.scale.setScalar(b.r); m.quaternion.setFromAxisAngle(this.v.set(b.nx, 0, b.nz), -b.spin); if (b.floor != null) dark(b.x, b.floor + 0.03, b.z, b.r * 3.2, b.r * 2.4, Math.atan(b.slope || 0));
      if (b.tail.length > 2) for (const tail of this.tails[i]){ const g = tail.geometry, p = g.attributes.position; for (let k = 0; k < TAIL; k++){ const q = b.tail[Math.min(k, b.tail.length - 1)], r = b.r * 0.95 * tail.wide * (1 - k / TAIL * 0.6); for (const e of [0, 1]) p.setXYZ(k * 2 + e, q.x + q.nx * r * (e * 2 - 1), q.y, q.z + q.nz * r * (e * 2 - 1)); } p.needsUpdate = true; }
    });
    this.putters.forEach(([top, stick], i) => {
      const on = putter?.i === i; top.visible = stick.visible = on; if (!on) return; const { x, y, z, hand, turn, roll } = putter; top.position.set(x, y, z); top.rotation.set(0, turn, roll); top.updateMatrixWorld(); const from = top.localToWorld(this.v.set(0.38, 0.3, 0)), long = this.w.set(...hand).sub(from), l = long.length();
      stick.position.copy(from); stick.scale.set(1, l, 1); stick.quaternion.setFromUnitVectors(UP, long.divideScalar(l)); dark(x, 0.17, z + 0.05, 1.9 * clamp(1.2 - y * 0.55, 0, 1), 0.8 * clamp(1.2 - y * 0.55, 0, 1));
    });
    this.kids.forEach((k, i) => { const on = kids.find(q => q.i === i); if (k) k.root.visible = !!on; if (on){ this.kid(i, on, t, dt); dark(on.x, (on.floor ?? 0.14) + 0.03, on.z, on.tall * clamp(1 - on.y * 0.3, 0.3, 1), on.tall * 0.5); } });
    this.spots.count = n; this.spots.instanceMatrix.needsUpdate = true; R.render(this.scene, cam);
  }
  /* a child's Cubo, both hands on its putter: in front of it with the head on the ground, and up over its head for joy (lift 1) */
  kid(i, { x, y, z, floor = 0.14, tall, turn, landed = 9, lift = 0 }, t, dt){
    const look = crew.lookOf(i), key = lookKey(look), tint = tone(PLAYER_COLORS[i]); let k = this.kids[i];
    if (!k || k.key !== key){
      if (k){ this.scene.remove(k.root); disposeCharacter(k); } k = this.kids[i] = buildCharacter(LOOK, look); this.scene.add(k.root);
      k.club = new THREE.Mesh(parts(p => { p.add(shapes.cyl(0.018, 0.018, 0.5, 10), 'summer.skyLow', { y: -0.05 }).add(shapes.cyl(0.034, 0.034, 0.24, 12), 'earth.snow', { y: 0.21 }); for (const q of [0.12, 0.18, 0.24, 0.3]) p.add(shapes.cyl(0.037, 0.037, 0.03, 12), tint, { y: q }); head(p, tint, { x: -0.07, y: -0.3, s: 0.2 }); }), shiny({ vertexColors: true })); k.m.armR.parent.add(k.club);
    }
    poseCharacter(k, LOOK, { X: x, Z: -z, t: t + i, pose: 'stand', air: y + floor, scale: tall, turn }, dt); if (landed > 0) k.root.scale.y *= 1 - Math.exp(-landed * 8) * Math.cos(landed * 18) * 0.25;
    const { club, m } = k; club.position.lerpVectors(HOLD[0].at, HOLD[1].at, lift); club.quaternion.slerpQuaternions(HOLD[0].way, HOLD[1].way, lift);
    for (const [arm, n] of [[m.armR, 0], [m.armL, 1]]){ const to = this.v.set(0, lerp(HOLD[0].hands[n], HOLD[1].hands[n], lift), 0).applyQuaternion(club.quaternion).add(club.position).sub(arm.position); arm.scale.set(1, to.length() / ARM, 1); arm.quaternion.setFromUnitVectors(UP, to.normalize().negate()); }
  }
}
