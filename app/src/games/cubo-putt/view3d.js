/* Cubo Putt in 3D: a valley of dinosaurs, the green with its bumpers, the volcano it climbs, the balls and everyone's Cubos with their putters. The dinosaurs, trees, toadstools and eggs are the library's; the rest is made in code.
   One sun and no cast shadows: a soft dark spot lies under each thing. What never moves is one shape.
   picture(c, W, H, hole, shown) draws what the game hands it and says whether it could; without WebGL the game draws the flat picture (art.js). */
import * as THREE from 'three';
import { clamp, color, crew, lerp, newCanvas, PLAYER_COLORS } from '../../../kit/index.js';
import { blobTexture, buildCharacter, disposeCharacter, dprOf, Governor, litMaterial, LOOK, lookKey, makeCanvas, makeRenderer, model, Parts, poseCharacter, shapes, show3D, smoothed, webglAvailable } from '../../../kit/3d.js';
import { BUMP, CUP, edgeOf, floorAt, FLOOR, RAMP, round, slopeAt, VOLCANO, wayOf } from './course.js';
import { dimples, felt, flat, ground, HORIZON, mix, rays, ready, rock, valley } from './art.js';

const FAR = 80, TILES = 5, HIGH = 62, FOOT = 7, TAIL = 26, LAVA = 16, PUFFS = 14, SPOTS = 90, UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(0, 0, 1);      /* how far the hills stand, how often they repeat, how high the sky is, how far below us it starts; the most of each thing at once */
const PLANTS = ['bush', 'tree-round', 'bush', 'tree-tall', 'bush', 'mushroom-coral', 'tree-round', 'bush', 'mushroom-teal'];      /* what grows all round a hole */
const DINO = 0.52, LONG = 1.07, LEGGY = 0.9;      /* the long-neck over the green: its size, and how much longer and taller than usual it stands (so that a ball and our eyes go under it) */
const MODELS = ['pterry-longneck', 'pterry-trike', ...new Set(PLANTS.map(p => 'pterry-' + p)), 'base-egg'];
/* how a Cubo holds its putter, in shares of its height (it faces -z). To putt: both hands together below its chest, the putter down and out to the ball, all of it turning about its shoulders. At rest: the right hand on the grip
   and the head on the ground beside it. For joy: that arm up, and the putter with it. ARM: how long an arm is */
const GRIP = new THREE.Vector3(0, 0.285, -0.23), DOWN = new THREE.Vector3(0, -0.245, -0.25), CLUB = DOWN.length(), SHOULDERS = 0.48, LIE = Math.atan2(-DOWN.z, -DOWN.y), REST = 0.62, RAISED = 2.95, ARM = 0.25;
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
/* a putter: the grip at 0, a slim shaft down from it, and a small flat head on the ground, its toe to -x and its face to +z */
const putter = (tint) => parts(p => { const c = Math.cos(LIE), s = Math.sin(LIE), at = (x, y) => ({ x: x * c - y * s, y: -CLUB + x * s + y * c, rz: LIE });
  p.add(shapes.cyl(0.011, 0.011, CLUB, 10), 'summer.skyLow', { y: -CLUB / 2 }).add(shapes.capsule(0.024, 0.14, 4, 12), 'shade.ink', { y: 0.01 }).add(shapes.cyl(0.026, 0.026, 0.018, 12), tint, { y: -0.075 });
  p.add(shapes.rbox(0.19, 0.06, 0.055, 0.022, 3), tint, at(-0.06, 0.02)).add(shapes.rbox(0.194, 0.02, 0.059, 0.009, 2), 'earth.snow', at(-0.06, 0.03)); });

/* the long-neck stood over a green: longer between its feet, taller, and its neck bent down and round to us, to look at the ball */
const tall = (g) => {
  const p = g.attributes.position, AT = 3.2, FROM = 6.5;
  for (let i = 0; i < p.count; i++){
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = clamp((y - FROM) / 5, 0, 1) * clamp(x - 2, 0, 1); if (!k){ p.setXY(i, x + LONG * clamp(x / 0.7, -1, 1), y < 2 ? y * (1 + LEGGY / 2) : y + LEGGY); continue; }
    const c = Math.cos(k * 1.05), s = Math.sin(k * 1.05), out = (x - AT) * c + (y - FROM) * s; p.setXYZ(i, AT + LONG + out * Math.cos(k) + z * Math.sin(k), FROM + LEGGY - (x - AT) * s + (y - FROM) * c, z * Math.cos(k) + out * Math.sin(k));
  }
  g.computeVertexNormals(); return g;
};

class Valley {
  constructor(hole){
    this.canvas = makeCanvas(2, 2); this.renderer = makeRenderer(this.canvas, LOOK); if (!this.renderer) return;
    this.renderer.shadowMap.enabled = false; this.renderer.setClearColor(color('sky.clear'), 1); this.gov = new Governor({ tiers: [{ pr: 1 }, { pr: 0.75 }, { pr: 0.5 }] }); this.last = 0; this.key = ''; this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.o = new THREE.Object3D(); this.hole = hole;
    const S = this.scene = new THREE.Scene(), sun = new THREE.DirectionalLight(tone('earth.snow').lerp(tone('sky.sunGlow'), 0.4), 2.1); this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 190); sun.position.set(6, 10, 10); S.add(sun, new THREE.HemisphereLight(color('earth.snow'), color('sky.horizon'), 2.5));
    const mesh = this.mesh = (g, m, o = {}) => { const k = Object.assign(new THREE.Mesh(g, m), { frustumCulled: false }, o); S.add(k); return k; }, many = (g, m, n, o = {}) => { const k = Object.assign(new THREE.InstancedMesh(g, m, n), { frustumCulled: false, count: 0 }, o); S.add(k); return k; };
    this.sky = mesh(new THREE.CylinderGeometry(FAR, FAR, HIGH, 60, 1, true), plain({ side: THREE.BackSide, depthWrite: false, map: paper(2048, 1024, (g, w, h) => valley(g, w, h, 0.25), again) }), { renderOrder: -9 }); this.sky.material.map.repeat.set(-TILES, 1); this.sky.rotation.y = 0.35;
    const land = mesh(new THREE.CircleGeometry(FAR, 48).rotateX(-Math.PI / 2), plain({ depthWrite: false, map: paper(1024, 1024, ground, again) }), { renderOrder: -8 }); land.material.map.repeat.set(9, 9);
    this.rays = mesh(new THREE.PlaneGeometry(46, 46), glass({ map: paper(512, 512, rays) }), { renderOrder: -7, visible: false });
    this.lit = litMaterial(LOOK); this.green(); this.volcano(); this.ramp(); this.scenery();
    /* soft dark spots; lava and smoke */
    const spot = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.spots = many(spot, glass({ map: blobTexture(true), color: tone('shade.shadow'), opacity: 0.45 }), SPOTS, { renderOrder: -4 });
    this.lava = many(shapes.sphere(1, 20, 14), shiny({ emissive: tone('thing.orange'), emissiveIntensity: 0.3 }), LAVA); this.puffs = many(shapes.sphere(1, 20, 14), new THREE.MeshLambertMaterial({ color: tone('shade.paper'), emissive: tone('earth.snow'), emissiveIntensity: 0.12 }), PUFFS); for (let k = 0; k < LAVA; k++) this.lava.setColorAt(k, tone(k % 3 ? 'thing.orange' : 'toy.yellow'));
    /* the balls with their tails, and the star behind one */
    const ball = shapes.sphere(1, 32, 24); this.balls = PLAYER_COLORS.map(col => mesh(ball, shiny({ map: paper(512, 256, dimples(col)) }))); this.tails = PLAYER_COLORS.map(col => [[1, tone(col).lerp(tone('earth.snow'), 0.2), 0.55], [0.4, tone('earth.snow'), 0.8]].map(([w, tint, a]) => { const g = ribbon(TAIL), c = new Float32Array(TAIL * 8); for (let k = 0; k < TAIL * 2; k++) c.set([tint.r, tint.g, tint.b, a * (1 - (k >> 1) / (TAIL - 1)) ** 1.3], k * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return Object.assign(mesh(g, glass({ vertexColors: true, side: THREE.DoubleSide }), { renderOrder: 3 }), { wide: w }); }));
    this.star = mesh(parts(p => [[1.5, 0.98, 0.02, 'earth.snow'], [1.28, 0.82, 0.04, 'toy.yellow'], [1.02, 0.66, 0.06, 'sky.sun']].forEach(([a, b, z, tint]) => { const s = new THREE.Shape(); for (let k = 0; k < 24; k++){ const r = k % 2 ? b : a * (k % 4 ? 0.85 : 1), q = k * Math.PI / 12 + 0.1; s[k ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r); } p.add(new THREE.ShapeGeometry(s), tint, { z }); })), plain({ vertexColors: true }), { visible: false });
    this.kids = PLAYER_COLORS.map(() => null);
  }
  /* the green: the felt inside the hole's edge, its bumper all the way round, and the cup with its flag */
  green(){
    const hole = this.hole, edge = edgeOf(hole), at = [], uv = [], lit = [], ix = [], all = new Parts(), orange = tone('thing.orange'), white = tone('earth.snow'), zs = [...new Set(edge.map(e => e[1]))].sort((a, b) => b - a), high = (x, z) => floorAt(hole, x, z);
    /* the felt, row by row between two corners, brighter where it turns to the sun and darker where it turns away */
    for (let q = 1; q < zs.length; q++){
      const [z0, z1] = [zs[q - 1], zs[q]], mid = (z0 + z1) / 2, sides = edge.map((a, k) => [a, edge[(k + 1) % edge.length]]).filter(([a, b]) => (a[1] - mid) * (b[1] - mid) < 0).map(([a, b]) => (z) => lerp(a[0], b[0], (z - a[1]) / (b[1] - a[1]))).sort((a, b) => a(mid) - b(mid)), rows = Math.ceil((z0 - z1) / 0.3);
      for (let e = 0; e < sides.length; e += 2){ const cols = Math.ceil((sides[e + 1](mid) - sides[e](mid)) / 0.5); for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++){ const z = lerp(z0, z1, r / rows), x = lerp(sides[e](z), sides[e + 1](z), c / cols), [sx, sz] = slopeAt(hole, x, z), l = Math.hypot(sx, sz, 1), k = clamp(1 + ((-sx * 0.4 + 0.75 - sz * 0.55) / l - 0.75) * 1.1, 0.6, 1.25), n = at.length / 3; at.push(x, high(x, z), z); uv.push(x / 6.6 + 1 / 3, z / 2.2); lit.push(k, k, k); if (r && c) ix.push(n - cols - 2, n - 1, n - cols - 1, n - 1, n, n - cols - 1); } }
    }
    const g = new THREE.BufferGeometry(); for (const [n, list, wide] of [['position', at, 3], ['uv', uv, 2], ['color', lit, 3]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(list), wide)); g.setIndex(ix); this.mesh(g, plain({ vertexColors: true, side: THREE.DoubleSide, map: paper(1024, 512, (c, w, h) => felt(c, w, h, false), again) }));
    const mid = edge.map(([x, z], k) => { const [ax, az] = edge.at(k - 1), [bx, bz] = edge[(k + 1) % edge.length], out = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0); return [-(z1 - z0) / l, (x1 - x0) / l]; }, [m, n] = [out(ax, az, x, z), out(x, z, bx, bz)], q = 0.2 / (1 + m[0] * n[0] + m[1] * n[1]); return [x + (m[0] + n[0]) * q, z + (m[1] + n[1]) * q]; });      /* (the bumper's own middle, a hand outside the felt) */
    /* the bumpers, and under them a wall of planks down to the grass */
    const wall = [], tint = [], wood = ['spring.rockBrown', 'fur.brown'].map(tone), up = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    mid.forEach(([x, z], k) => {
      const [bx, bz] = mid[(k + 1) % mid.length], [fx, fz] = edge[k], [gx, gz] = edge[(k + 1) % edge.length], n = Math.max(1, Math.round(Math.hypot(bx - x, bz - z) / 1.1)) * 2, p = (i) => new THREE.Vector3(lerp(x, bx, i / n), high(lerp(fx, gx, i / n), lerp(fz, gz, i / n)) + 0.14, lerp(z, bz, i / n));
      for (let i = 0; i < n; i++){ const a = p(i), b = p(i + 1), l = a.distanceTo(b), turn = new THREE.Quaternion().setFromUnitVectors(UP, up.copy(b).sub(a).normalize()); all.add(shapes.cyl(BUMP, BUMP, l * 1.03, 14), (i >> 1) % 2 ? white : orange); all.list.at(-1).applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), turn, one)); if (a.y + b.y > 0.9) for (const [q, low] of [[a, 0], [a, 1], [b, 0], [b, 0], [a, 1], [b, 1]]){ wall.push(q.x, low ? -0.1 : q.y, q.z); wood[i % 2].clone().multiplyScalar(low ? 0.75 : 1).toArray(tint, tint.length); } }
      all.add(shapes.sphere(0.34, 18, 14), 'toy.yellow', { ...p(0) });
    });
    if (wall.length){ const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wall), 3)); w.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tint), 3)); this.mesh(w, plain({ vertexColors: true, side: THREE.DoubleSide })); }
    this.mesh(all.build(), shiny({ vertexColors: true })); const [x, z] = hole.cup, floor = high(x, z), disc = (r, tint, y) => this.mesh(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), plain({ color: tone(tint), depthWrite: false }), { renderOrder: -4 }).position.set(x, floor + y, z); disc(CUP + 0.09, 'earth.snow', 0.02); disc(CUP, 'shade.ink', 0.03);
    this.flag = this.pennant(parts(q => { for (let i = 0; i < 6; i++) q.add(shapes.cyl(0.055, 0.055, 0.55, 12), i % 2 ? 'earth.snow' : 'touch.cherry', { y: 0.275 + i * 0.55 }); q.add(shapes.sphere(0.12, 14, 10), 'toy.yellow', { y: 3.35 }); }), 3.25); this.flag.position.set(x, floor, z); this.flag.scale.setScalar(0.85); this.scene.add(this.flag);
  }
  /* the volcano's ramp: the felt along its line, and the fat bumpers along both its sides, orange and white */
  ramp(){
    const way = wayOf(RAMP), n = way.length, g = ribbon(n), uv = new Float32Array(n * 4); way.forEach((p, k) => { for (const s of [0, 1]){ const d = (s * 2 - 1) * p.w; g.attributes.position.setXYZ(k * 2 + s, p.x + p.nx * d, p.y, p.z + p.nz * d); uv.set([s, p.s / 3], (k * 2 + s) * 2); } }); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.mount.add(new THREE.Mesh(g, plain({ side: THREE.DoubleSide, map: paper(1024, 512, felt, again) })));
    const rails = [], orange = tone('thing.orange'), white = tone('earth.snow'), long = way.at(-1).s;
    for (const s of [-1, 1]){
      const pts = way.filter((_, k) => k % 3 === 0 || k === n - 1).map(p => new THREE.Vector3(p.x + p.nx * (p.w + 0.2) * s, p.y + 0.14, p.z + p.nz * (p.w + 0.2) * s)), many = 120, t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), many, BUMP, 12), c = new Float32Array(t.attributes.position.count * 3);
      for (let i = 0; i < c.length / 3; i++) (Math.floor(i / 13) / many * long / 1.5 % 2 < 1.35 ? orange : white).toArray(c, i * 3); t.setAttribute('color', new THREE.BufferAttribute(c, 3)); t.deleteAttribute('uv'); rails.push(new Parts().append(t).add(shapes.sphere(0.34, 18, 14), 'toy.yellow', pts.at(-1)).build());
    }
    const all = new Parts(); rails.forEach(r => all.append(r)); this.mount.add(new THREE.Mesh(all.build(), shiny({ vertexColors: true })));
  }
  /* all that lives round a hole: the herd, the eggs, flowers, and trees and bushes wherever there is room */
  scenery(){
    const hole = this.hole, edge = edgeOf(hole), [px, pz] = hole.peak, herd = hole.herd || [], still = new Parts(), spots = this.under = [[px, 0.03, pz + 2, 19, 14]], [ex, ez] = hole.eggs, far = Math.min(...edge.map(e => e[1]));
    const away = (x, z) => Math.min(...edge.map(([ax, az], k) => { const [bx, bz] = edge[(k + 1) % edge.length], dx = bx - ax, dz = bz - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * u, z - az - dz * u); }), Math.hypot(x - ex, z - ez) - 1, Math.hypot(x - px, z - pz) - VOLCANO.foot, ...herd.map(h => Math.hypot(x - h[1], z - h[2]) - 2.5));
    for (let k = 0; k < 90; k++){ const x = -26 + 52 * (k * 0.618 % 1), z = 16 + (far - 34) * (k * 0.755 % 1), n = PLANTS[k % PLANTS.length], bush = n === 'bush', s = (bush ? 0.6 : 0.45) + 0.2 * (k * 0.377 % 1), room = away(x, z); if (Math.abs(x) < 7 && z < far || z < pz + 14 && Math.abs(x - px + 3) < 7 || room < (bush ? 2 : 4.5)) continue; still.append(model('pterry-' + n), { x, y: bush ? s * 1.1 : 0, z, sx: s, sy: s, sz: s, ry: k * 1.3 }); spots.push([x, 0.02, z, s * (bush ? 4 : 9), s * (bush ? 2 : 4)]); }
    const egg = smoothed(model('base-egg')); [[-0.5, -0.3, 0.1], [0.4, -0.1, -0.2], [0, 0.4, 0.25]].forEach(([x, z, t]) => still.append(egg, { x: ex + x, y: 0.42, z: ez + z, sx: 1.05, sy: 1.05, sz: 1.05, ry: t * 3, rz: t })); spots.push([ex, 0.02, ez, 2.6, 1.3]);
    for (let k = 0; k < 110; k++){ const x = -13 + 26 * (k * 0.618 % 1), z = 2 + (far - 4) * (k * 0.755 % 1); if (away(x, z) < 0.7 || Math.abs(x) < 2.6) continue; still.add(shapes.sphere(0.1, 8, 6), ['earth.snow', 'toy.yellow', 'toy.pink'][k % 3], { x, y: 0.12, z, sy: 0.6 }).add(shapes.sphere(0.045, 6, 4), k % 3 === 1 ? 'thing.orange' : 'toy.yellow', { x, y: 0.18, z: z + 0.04 }); }
    this.mesh(still.build(), this.lit); this.herd = herd.map(([n, x, z, s, ry, w, d]) => { const m = this.mesh(smoothed(model(n)), this.lit); m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = ry; m.size = s; spots.push([x, 0.02, z + 0.1, w, d]); return m; });
    if (hole.arch){ const { z, feet, r } = hole.arch, g = tall(smoothed(model('pterry-longneck')).clone()), y = floorAt(hole, 0, z); this.dino = this.mesh(g, this.lit); this.dino.position.set(0, y, z); for (const [fx, fz] of feet) spots.push([fx, y + 0.03, fz, r * 3.4, r * 2.6]); spots.push([0, y + 0.02, z, 6.5, 3.2]); }
  }
  /* the volcano, round, its rim a fat ring, and the glow inside */
  volcano(){
    const v = VOLCANO, [x, z] = this.hole.peak;
    const line = [[v.foot + 0.5, 0], ...Array.from({ length: 25 }, (_, k) => [round(v, k / 24 * v.high), k / 24 * v.high]), [v.rim - 0.12, v.high + 0.18], [v.rim - 0.45, v.high + 0.1], [v.rim - 0.75, v.high - 0.5]], g = new THREE.LatheGeometry(line.map(p => new THREE.Vector2(...p)), 72, Math.PI), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + 0.035 * clamp((Math.abs(a) - 0.35) * 4, 0, 1) * Math.sin(a * 7 + 1) * (1 - y / v.high); p.setXYZ(i, x * k, y, z * k); uv.setY(i, clamp(y / (v.high + 0.2), 0, 1)); } g.computeVertexNormals();
    this.mount = new THREE.Group(); this.mount.position.set(x, 0, z); this.scene.add(this.mount); const add = (q, m, y = 0) => { const k = new THREE.Mesh(q, m); k.position.y = y; k.frustumCulled = false; this.mount.add(k); return k; };
    add(g, new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide, map: paper(2048, 1024, rock) })); add(shapes.torus(v.rim - 0.1, 0.3, 12, 44).rotateX(Math.PI / 2), shiny({ color: tone('thing.orange') }), v.high + 0.05); this.glow = add(new THREE.CircleGeometry(v.rim - 0.3, 32).rotateX(-Math.PI / 2), plain({ color: tone('dino.goldBelly') }), v.high - 0.05);
    this.pole = this.pennant(parts(q => q.add(shapes.cyl(0.07, 0.07, 3.5, 12), 'earth.snow', { y: 1.75 }).add(shapes.sphere(0.16, 14, 10), 'toy.yellow', { y: 3.6 })), 3.5); this.pole.position.set(v.rim - 0.3, v.high, -0.2); this.pole.rotation.z = -0.05; this.mount.add(this.pole);
  }
  /* a flag: its pole, and the cloth that waves at the top of it */
  pennant(pole, high){
    const s = new THREE.Shape(), m = Object.assign(new THREE.Mesh(pole, shiny({ vertexColors: true })), { frustumCulled: false }); s.moveTo(0, 0); s.quadraticCurveTo(0.9, 0.25, 1.9, -0.45); s.quadraticCurveTo(0.9, -0.75, 0, -1.15);
    m.cloth = Object.assign(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 8 }), shiny({ color: tone('touch.cherry') })), { frustumCulled: false }); m.cloth.position.y = high; m.add(m.cloth); return m;
  }
  put(m, n, x, y, z, sx, sy = sx, sz = sx, rot = 0){ const o = this.o; o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rot, 0, 0); o.updateMatrix(); m.setMatrixAt(n, o.matrix); }

  draw(W, H, dpr, { t, dt, cam: eye, balls, kids, rumble, blown, star, joy, bumped = 9, pull = 0 }){
    const now = performance.now(), R = this.renderer, cam = this.camera, [px, pz] = this.hole.peak, v = { x: px, z: pz, high: VOLCANO.high }; this.gov.frame(now - this.last); this.last = now;
    const s = Math.min(dpr, 1920 / W) * this.gov.cfg.pr, w = Math.round(W * s), h = Math.round(H * s), key = [w, h, W, H].join(); if (key !== this.key){ this.key = key; R.setSize(w, h, false); cam.aspect = W / H; cam.setViewOffset(W, H, 0, (0.5 - HORIZON) * H, W, H); }
    const shake = rumble * 0.05; cam.position.set(eye.x + Math.sin(t * 47) * shake, eye.y + Math.sin(t * 61) * shake, eye.z); cam.lookAt(eye.at[0], eye.at[1], eye.at[2]); cam.updateMatrixWorld(); this.sky.position.set(eye.x, HIGH / 2 - FOOT, eye.z);
    let n = 0; const dark = (x, y, z, a, b = a, slope = 0) => n < SPOTS && this.put(this.spots, n++, x, y, z, a, 1, b, slope); for (const q of this.under) dark(...q);
    /* the herd breathes, and hops for joy; the long-neck wobbles when a ball tickles its feet */
    this.herd.forEach((m, k) => { const hop = Math.abs(Math.sin(t * 7 + k)) * 0.7 * joy; m.position.y = hop; m.scale.set(m.size, m.size * (1 + Math.sin(t * 2 + k * 2) * 0.012 + hop * 0.05), m.size); m.rotation.z = Math.sin(t * 1.1 + k) * 0.012; });
    if (this.dino){ const q = Math.exp(-bumped * 3) * Math.sin(bumped * 20) * 0.06; this.dino.scale.set(DINO * (1 - q), DINO * (1 + q + Math.sin(t * 2) * 0.008), DINO * (1 - q)); this.dino.rotation.z = Math.sin(t * 1.1) * 0.008; }
    /* the volcano trembles, smokes a little, and blows */
    if (v){
      const q = rumble * Math.sin(t * 38) * 0.025; this.mount.scale.set(1 - Math.abs(q), 1 - Math.abs(q) * 0.6, 1 - Math.abs(q)); for (const f of [this.pole, this.flag]){ f.cloth.rotation.y = Math.sin(t * 3) * 0.25 - 0.15; f.cloth.scale.x = 1 + Math.sin(t * 5) * 0.05; } this.flag.position.y = floorAt(this.hole, ...this.hole.cup) + pull; const top = v.high, on = blown != null;
      for (let k = 0; k < PUFFS; k++){
        if (on && blown < 2.6){ const a = k / PUFFS * 6.283, u = clamp(blown / 0.5, 0, 1), out = (1.5 + 1.1 * (k % 3) / 2) * (1 - (1 - u) ** 3), r = (0.5 + 0.28 * (k % 4) / 3) * Math.min(1, blown * 9) * clamp((2.6 - blown) / 1.1, 0, 1); this.put(this.puffs, k, v.x + Math.cos(a) * out, top + 0.25 + 0.5 * (k % 2) * u + blown * 0.35, v.z + Math.sin(a) * out * 0.8 - 0.4, r); }
        else { const live = 4 + Math.round(rumble * 6), u = (t * (0.3 + rumble * 0.9) + k / live) % 1; this.put(this.puffs, k, v.x + Math.sin(k * 2.4 + u * 3) * 0.5 + u * 0.8, top + 0.1 + u * 2.6, v.z - 0.3, k < live ? Math.sin(u * Math.PI) * (0.32 + rumble * 0.2) : 0); }
      }
      this.lava.count = on && blown < 2.4 ? LAVA : 0; if (this.lava.count) for (let k = 0; k < LAVA; k++){ const late = (k % 4) * 0.09, u = Math.max(0, blown - late), a = k * 2.4, out = 1.6 + k * 0.618 % 1 * 2.6, up = 9.5 + k * 0.377 % 1 * 5, y = top + up * u - 7.5 * u * u; this.put(this.lava, k, v.x + Math.cos(a) * out * u, y, v.z + Math.sin(a) * out * 0.6 * u + 0.4, u > 0 && y > 0 ? 0.24 + 0.2 * (k % 3) / 2 : 0); }
      this.puffs.count = PUFFS; this.puffs.instanceMatrix.needsUpdate = this.lava.instanceMatrix.needsUpdate = true;
      const a = on ? clamp(blown * 12, 0, 1) * clamp((2.5 - blown) / 0.8, 0, 1) : rumble * 0.35; this.rays.visible = a > 0.01; if (this.rays.visible){ this.rays.material.opacity = a; this.rays.position.set(v.x, top + 2.2, v.z - 6); this.rays.quaternion.copy(cam.quaternion); this.rays.rotateZ(t * 0.25); }
    }
    this.star.visible = !!star && star.size > 0.02; if (this.star.visible){ this.star.position.set(star.x, star.y, star.z).addScaledVector(cam.getWorldDirection(this.v), 0.9); this.star.quaternion.copy(cam.quaternion); this.star.rotateZ(star.turn); this.star.scale.setScalar(star.size); }
    /* the balls: round they go the way they roll, a tail behind a fast one */
    this.balls.forEach((m, i) => {
      const b = balls.find(q => q.i === i); m.visible = !!b; for (const tail of this.tails[i]) tail.visible = !!b && b.tail.length > 2; if (!b) return; m.position.set(b.x, b.y, b.z); m.scale.setScalar(b.r); m.quaternion.setFromAxisAngle(this.v.set(b.nx, 0, b.nz), -b.spin); if (b.floor != null) dark(b.x, b.floor + 0.03, b.z, b.r * 3.2, b.r * 2.4, Math.atan(b.slope || 0));
      if (b.tail.length > 2) for (const tail of this.tails[i]){ const g = tail.geometry, p = g.attributes.position; for (let k = 0; k < TAIL; k++){ const q = b.tail[Math.min(k, b.tail.length - 1)], r = b.r * 0.95 * tail.wide * (1 - k / TAIL * 0.6); for (const e of [0, 1]) p.setXYZ(k * 2 + e, q.x + q.nx * r * (e * 2 - 1), q.y, q.z + q.nz * r * (e * 2 - 1)); } p.needsUpdate = true; }
    });
    this.kids.forEach((k, i) => { const on = kids.find(q => q.i === i); if (k) k.root.visible = !!on; if (on){ this.kid(i, on, t, dt); dark(on.x, (on.floor ?? 0.14) + 0.03, on.z, on.tall * clamp(1 - on.y * 0.3, 0.3, 1), on.tall * 0.5); } });
    this.spots.count = n; this.spots.instanceMatrix.needsUpdate = true; R.render(this.scene, cam);
  }
  /* a child's Cubo with its putter. swing: null at rest, else how far its arms have swung (rad, + is back); gaze: how far it looks up from the ball to the hole; lift: for joy */
  kid(i, { x, y, z, floor = 0.14, tall, turn, landed = 9, lift = 0, swing = null, gaze = 0 }, t, dt){
    const look = crew.lookOf(i), key = lookKey(look); let k = this.kids[i];
    if (!k || k.key !== key){ if (k){ this.scene.remove(k.root); disposeCharacter(k); } k = this.kids[i] = buildCharacter(LOOK, look); this.scene.add(k.root); k.club = new THREE.Mesh(putter(tone(PLAYER_COLORS[i])), shiny({ vertexColors: true })); k.m.armR.parent.add(k.club); }
    poseCharacter(k, LOOK, { X: x, Z: -z, t: t + i, pose: 'stand', air: y + floor, scale: tall, turn }, dt); if (landed > 0) k.root.scale.y *= 1 - Math.exp(-landed * 8) * Math.cos(landed * 18) * 0.25;
    const { club, m } = k, a = swing || 0, hand = (n) => this.v.set(0, n, 0).applyQuaternion(club.quaternion).add(club.position), reach = (arm, to) => { to.sub(arm.position); arm.scale.set(1, to.length() / ARM, 1); arm.quaternion.setFromUnitVectors(UP, to.normalize().negate()); };
    if (swing != null){
      const up = this.w.copy(DOWN).negate().normalize(), face = new THREE.Vector3(-1, 0, 0); club.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, face), up, face)); club.position.copy(GRIP);
      const turned = new THREE.Quaternion().setFromAxisAngle(AHEAD, a); club.quaternion.premultiply(turned); club.position.y -= SHOULDERS; club.position.applyQuaternion(turned).y += SHOULDERS;
      reach(m.armR, hand(-0.035)); reach(m.armL, hand(0.045)); m.head.rotation.set(-0.3 * (1 - gaze), gaze * 1.05, a * 0.12); m.body.rotation.y = -a * 0.25;
    } else {
      const out = lerp(REST, RAISED, lift); club.position.set(lerp(0.44, 0.4, lift), lerp(0.33, 0.8, lift), -0.06); club.rotation.set(0, Math.PI, 0); club.rotation.z = -out; m.body.rotation.y = 0;
      reach(m.armR, hand(0)); reach(m.armL, this.v.set(-0.4, lerp(0.2, 0.84, lift), -0.03)); m.head.rotation.x = 0; m.head.rotation.y = 0;
    }
  }
}
