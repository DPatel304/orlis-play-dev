/* The one big thing on each of Cubo Putt's holes, in 3D. THINGS[name](v, hole) puts it into the valley (view3d.js: v.add a mesh, v.dark a soft spot under it) and gives back what moves it: ({ t, bumped, gulp }) => {}.
   bumped: s since a ball hit it; gulp: how far the dinosaur has swallowed one (0..1), or null. */
import * as THREE from 'three';
import { clamp, color, lerp } from '../../../kit/index.js';
import { Parts, shapes } from '../../../kit/3d.js';
import { BUMP, floorAt, FLOOR, rideOf } from './course.js';
import { bow, EGG, eggAt, jaw, NECKS, TAIL, tailAt } from './holes.js';

const LONG = 1.07, LEGGY = 0.9, UP = new THREE.Vector3(0, 1, 0);      /* how much longer between its feet, and taller, the long-neck over the first green stands */
export const tone = (name) => new THREE.Color(name[0] === '#' ? name : color(name));
/* a dinosaur with every point moved by f(x, y, z), which gives the new one */
const moved = (g, f) => { g = g.clone(); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i))); g.computeVertexNormals(); return g; };
const wobble = (since, much = 0.06) => Math.exp(-since * 3) * Math.sin(since * 20) * much;
/* stood over a green: its neck bent down and round to us, to look at the ball */
const tall = (x, y, z) => {
  const k = clamp((y - 6.5) / 5, 0, 1) * clamp(x - 2, 0, 1); if (!k) return [x + LONG * clamp(x / 0.7, -1, 1), y < 2 ? y * (1 + LEGGY / 2) : y + LEGGY, z];
  const c = Math.cos(k * 1.05), s = Math.sin(k * 1.05), out = (x - 3.2) * c + (y - 6.5) * s; return [3.2 + LONG + out * Math.cos(k) + z * Math.sin(k), 6.5 + LEGGY - (x - 3.2) * s + (y - 6.5) * c, z * Math.cos(k) + out * Math.sin(k)];
};

/* an orange and white bumper from point to point, [Vector3]; stripes of about 1.1 m */
export function bumper(all, pts, r = BUMP){
  const up = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1); let far = 0;
  for (let i = 1; i < pts.length; i++){ const a = pts[i - 1], b = pts[i], l = a.distanceTo(b); all.add(new THREE.CylinderGeometry(r, r, l * 1.06, 10, 1, true), Math.floor(far / 1.1) % 2 ? 'earth.snow' : 'thing.orange'); far += l; all.list.at(-1).applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, up.copy(b).sub(a).normalize()), one)); }
}
/* the felt a ball rides on, with a bumper along both sides */
function track(v, hole, wide){
  const r = rideOf(hole), n = r.line.length, at = [], uv = [], lit = [], ix = [], all = new Parts(), up = (k, h) => [r.line[k][1] - r.up[k][1] * h, r.line[k][2] + r.up[k][0] * h];
  for (let k = 0; k < n; k++) for (const s of [0, 1]){ const [y, z] = up(k, 0.02), b = 0.78 - r.up[k][1] * 0.3; at.push(r.line[k][0] + (s * 2 - 1) * wide, y, z); uv.push(s * wide / 3.3, k / n * r.long / 2.2); lit.push(b, b, b); if (k && s) ix.push(k * 2 - 2, k * 2 - 1, k * 2, k * 2, k * 2 - 1, k * 2 + 1); }
  v.surface(at, uv, lit, ix); for (const s of [-1, 1]) bumper(all, r.line.map((p, k) => k % 3 && k < n - 1 ? null : new THREE.Vector3(p[0] + s * (wide + 0.16), ...up(k, 0.1))).filter(Boolean), 0.2); v.add(all.build(), v.shiny);
}

export const THINGS = {
  neck(v, hole){
    const [x, , z] = hole.big, y = floorAt(hole, x, z), m = v.add(moved(v.smooth('pterry-longneck'), tall), v.lit); m.position.set(x, y, z); for (const [px, pz, r] of hole.posts) v.dark(px, y + 0.03, pz, r * 3.4, r * 2.6); v.dark(x, y + 0.02, z, 6.5, 3.2);
    return ({ t, bumped }) => { const q = wobble(bumped); m.scale.set(0.52 * (1 - q), 0.52 * (1 + q + Math.sin(t * 2) * 0.008), 0.52 * (1 - q)); m.rotation.z = Math.sin(t * 1.1) * 0.008; };
  },
  stools(v, hole){
    const list = hole.posts.map(([x, z], k) => { const m = v.add(v.smooth('pterry-mushroom-' + (k % 2 ? 'teal' : 'coral')), v.lit), y = floorAt(hole, x, z); m.position.set(x, y - 0.05, z); v.dark(x, y + 0.03, z, 2, 1.3); return m; });
    return ({ bumped }) => list.forEach(m => { const q = Math.exp(-bumped * 5) * Math.cos(bumped * 22) * 0.3; m.scale.set(0.24 * (1 + q * 0.5), 0.13 * (1 - q), 0.24 * (1 + q * 0.5)); });
  },
  egg(v, hole){
    const g = v.smooth('base-egg').clone().center(), m = v.add(g, v.lit), y = floorAt(hole, 0, EGG.z); g.computeBoundingBox(); const size = EGG.r / g.boundingBox.max.y, spot = v.dark(0, y + 0.03, EGG.z, 2.6, 1.8); m.scale.setScalar(size);
    return ({ t, bumped }) => { const x = spot[0] = eggAt(t); m.position.set(x, y + EGG.r, EGG.z); m.rotation.z = -x / EGG.r + wobble(bumped, 0.3); };
  },
  stream(v, hole){
    const [near, far] = hole.stream, w = 90, g = new THREE.PlaneGeometry(w, near - far + 2.2).rotateX(-Math.PI / 2), m = v.add(g, v.water); m.position.set(0, 0.05, (near + far) / 2); v.water.map.repeat.set(w / 7, 1);
    return ({ t }) => { v.water.map.offset.x = -t * 0.12; };
  },
  /* the long-neck beside the green; its tail, lowered, bends from side to side in the graphics card */
  tail(v){
    const size = TAIL.long / 7.5, turn = { value: 0 }, mat = v.lit.clone(), was = v.lit.onBeforeCompile; mat.customProgramCacheKey = () => 'cubo-putt-tail';
    mat.onBeforeCompile = (sh, r) => { was(sh, r); sh.uniforms.wag = turn; sh.vertexShader = 'uniform float wag;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat far = clamp((-3.0 - position.x) / 7.5, 0.0, 1.0), wa = wag * far; if (far > 0.0) transformed.xz = vec2(-3.0 + (position.x + 3.0) * cos(wa) - position.z * sin(wa), (position.x + 3.0) * sin(wa) + position.z * cos(wa));'); };
    const m = v.add(moved(v.smooth('pterry-longneck'), (x, y, z) => { const d = clamp((-3 - x) / 7.5, 0, 1); return [x, y - clamp(d * 3, 0, 1) * (lerp(5.6, 1.4, d) - lerp(1.5, 0.75, d)), z]; }), mat); m.position.set(TAIL.x - 3 * size, 0, TAIL.z); m.rotation.y = Math.PI; m.scale.setScalar(size); v.dark(TAIL.x - 3 * size, 0.03, TAIL.z, 9, 4.5);
    return ({ t, bumped }) => { turn.value = tailAt(t); m.scale.y = size * (1 + wobble(bumped, 0.04)); };
  },
  /* asleep with its chin on the green: the jaw goes up and down as it snores, and what it swallows runs down it as a lump */
  mouth(v, hole){
    const { z } = hole.mouth, ball = (r) => shapes.sphere(r, 24, 16), skin = 'dino.horn', pale = 'dino.goldBelly', part = (fill) => { const p = new Parts(); fill(p); return p.build(); }, y = floorAt(hole, 0, z);
    v.add(part(p => { p.add(shapes.rbox(3.9, 0.42, 3.2, 0.2, 4), pale, { y: y - 0.3, z: z - 1.5 }).add(ball(1), 'toy.pink', { y: y - 0.14, z: z - 1, sx: 1, sy: 0.14, sz: 1.5 }).add(shapes.rbox(2.9, 2, 0.3, 0.1, 2), 'shade.ink', { y: 0.95, z: z - 2.5 }); for (const s of [-1, 1]) p.add(shapes.rbox(0.5, 1.1, 2.6, 0.2, 3), skin, { x: s * 1.75, y: 0.5, z: z - 1.9 }).add(ball(0.9), skin, { x: s * 2.5, y: 0.3, z: z - 4.6, sy: 0.55, sz: 1.2 }); }), v.shiny);
    const head = v.add(part(p => { p.add(new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), skin, { z: 1.3, sx: 2.1, sy: 1.75, sz: 2.1 }).add(shapes.cyl(1, 1, 0.12, 36), pale, { z: 1.3, sx: 2.02, sz: 2.02 }); for (const s of [-1, 1]){ p.add(ball(0.13), 'shade.ink', { x: s * 0.45, y: 0.95, z: 3.03, sz: 0.6 }).add(ball(0.5), skin, { x: s * 1.05, y: 1.35, z: 1.9 }).add(shapes.torus(0.3, 0.055, 10, 24, Math.PI), 'shade.ink', { x: s * 1.12, y: 1.5, z: 2.37, rz: Math.PI, rx: -0.2 }); for (const a of [0.25, 0.6, 0.95]) p.add(shapes.capsule(0.13, 0.12, 4, 10), 'earth.snow', { x: s * 1.9 * Math.sin(a), y: -0.06, z: 1.3 + 1.9 * Math.cos(a) }); } }), v.shiny); head.position.set(0, 0.75, z - 3.1);
    const body = [[-4.9, 1.5, 2.3, 2], [-6.5, 1.1, 2, 1.7], [-7.6, 0.7, 1.5, 1.3]].map(([dz, h, wide, deep]) => Object.assign(v.add(part(p => p.add(ball(1), skin, { sx: wide, sy: h + 0.5, sz: deep }).add(shapes.cone(0.42, 0.9, 12), 'dino.goldDeep', { y: h + 0.75, sz: 0.5 })), v.shiny), { at: [0, 0.35, z + dz] }));
    body.forEach(m => m.position.set(...m.at)); v.add(new THREE.CircleGeometry(0.62, 24), v.ink).position.set(0, 0.62, z - 8.95); v.dark(0, 0.03, z - 4.6, 8, 11);
    return ({ t, bumped, gulp }) => { const open = gulp != null ? 0 : jaw(t); head.rotation.x = -0.42 * open + wobble(bumped, 0.1); body.forEach((m, k) => { const q = gulp == null ? 0.03 * Math.sin(t * 1.3 - k * 0.6) : 0.32 * clamp(1 - Math.abs(gulp * 4 - k - 0.6), 0, 1); m.scale.set(1 + q, 1 + q, 1); }); };
  },
  loop(v, hole){ track(v, hole, hole.ride.wide); v.dark(1.3, 0.2, hole.ride.pts[0][2], 5, 3.5); return () => {}; },
  back(v, hole){
    const m = v.add(moved(v.smooth('pterry-longneck'), (x, y, z) => [...bow(x, y), z]), v.lit); m.rotation.y = Math.PI / 2; m.position.set(0, FLOOR - 0.1, NECKS.z); v.dark(0, 0.03, NECKS.z, 7, 13); track(v, hole, 0.85);
    return ({ t, bumped }) => { m.scale.setScalar(NECKS.size); m.scale.x *= 1 + Math.sin(t * 2) * 0.004 + wobble(bumped, 0.02); };
  }
};
