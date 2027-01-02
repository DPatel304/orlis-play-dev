/* Two-Headed Cubo's 3D picture, seen from behind: the house is a corridor of rooms that runs away from us, with no ceiling; the walls between the rooms slide apart once they are through the door.
   One house and one set of things: show() puts a pair's things in place and draws their part of the screen, and then the other pair's. The renderer, the polish and the light are the kit's (Board3D).
   Places come in the game's units (art.js): how far to the side, y down from the ceiling (the floor at FLOOR), how far along the house. A unit is K in the scene, and along the house is -Z.
   The fruit, trees, fences, cottages, car and animals are the asset library's models; Cubo is the kit's, his shared body, the furniture, the shirt, the boots and the toast simple shapes. */
import * as THREE from 'three';
import { blobTexture, Board3D, buildCharacter, col, disposeCharacter, faceted, inked, litMaterial, LOOK, lookKey, LP, model, MODELS3D, modelsOn, paint, PROPORTIONS, shapes, strong } from '../../../../kit/3d.js';
import { alpha, clamp, color, crew, lerp, newCanvas, PLAYER_COLORS, startTheme, tone } from '../../../../kit/index.js';
import { BOWL, FLOOR, HEAD, HIP, HOSE, NECK, onBody, ROOM, SHOULDER, STOOL, TOASTER, WIDE } from '../art.js';
import { ENTRY, EXIT, PAN, STATIONS, SURPRISES, TUMBLE } from '../game.js';

const K = 2.4, HALF = 1.05, WALL = 1.25, DOOR = { w: 0.56, h: 0.72 }, AHEAD = 0.1;      /* the scene's size of a unit; half a room's width, its walls' height, its doors; how far in front of him the things are */
/* the camera: behind him and above, looking at his middle; PX.unit: how much of the screen's height a unit is there, PX.mid: the y in the screen's middle */
const CAM = { back: 1.5, up: 0.98, fov: 43 }; export const PX = { mid: 0.44 };
PX.unit = 1 / (2 * Math.hypot(CAM.back, CAM.up - FLOOR + PX.mid) * Math.tan(CAM.fov * Math.PI / 360));
const SEGS = 10, LOOP = 14.4, CAR = { x: 0.47, z: 0.3, long: 0.62 }, SIDES = [0, 1], sign = (s) => s ? 1 : -1;
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const Y = (y) => (FLOOR - y) * K;
const lp = (f) => { const p = new LP(LOOK); f(p); return p.build(); };
/* a block in units: at x to the side, its middle h over the floor, z along the house */
const box = (p, c, x, h, z, w, t, d, r = 0.012) => p.rb(w * K, t * K, d * K, c, { x: x * K, y: h * K, z: -z * K }, r * K);

/* ---------- the shapes ---------- */
const flatShape = (pts, deep) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelSize: deep * 0.3, bevelThickness: deep * 0.3, bevelSegments: 2, curveSegments: 12 }).translate(0, 0, -deep / 2); };
const shirtGeo = () => lp(p => {
  const s = 0.15 * K, P = [[-0.5, 0.5], [0.5, 0.5], [1.05, 0.12], [0.8, -0.24], [0.6, -0.1], [0.6, -0.62], [-0.6, -0.62], [-0.6, -0.1], [-0.8, -0.24], [-1.05, 0.12]].map(q => q.map(v => v * s));
  p.add(flatShape(P, 0.05 * K), strong('thing.teal')); p.rb(s * 1.24, s * 0.16, 0.085 * K, col('earth.snow'), { y: -s * 0.3 }, 0.01);
});
const bootGeo = () => lp(p => { box(p, 'toy.red', 0, 0.045, 0, 0.066, 0.09, 0.066, 0.02); box(p, 'toy.red', 0, 0.022, 0.025, 0.07, 0.044, 0.115, 0.02); box(p, col('earth.snow'), 0, 0.088, 0, 0.076, 0.018, 0.076, 0.008); });
const toastGeo = () => lp(p => {
  const s = 0.042 * K, slice = (k) => { const h = new THREE.Shape(); h.moveTo(-s * k, -s * k); h.lineTo(-s * k, s * 0.2 * k); h.bezierCurveTo(-s * 1.6 * k, s * 1.3 * k, s * 1.6 * k, s * 1.3 * k, s * k, s * 0.2 * k); h.lineTo(s * k, -s * k); return h; };
  p.add(new THREE.ExtrudeGeometry(slice(1), { depth: 0.022 * K, bevelEnabled: false }).translate(0, 0, -0.011 * K), strong('room.wood')); p.add(new THREE.ExtrudeGeometry(slice(0.76), { depth: 0.027 * K, bevelEnabled: false }).translate(0, 0, -0.0135 * K), col('toy.cream'));
});
/* a hat as Cubo wears it, its bottom at 0 */
const HK = HEAD * 2 * K / PROPORTIONS.head.w, hatGeo = (id) => { const { w, h, d } = PROPORTIONS.head; return lp(p => MODELS3D[id].build(p, { w, h, d, top: 0, front: -d / 2, back: d / 2 })).scale(HK, HK, HK); };

/* a boot or a hat in its owner's colour (the owner, 2026-12-29: "obvious that each shoe needs to be on a specific foot and same with the hats"): what is painted first is its main colour, and the trim stays */
const dyes = new Map();
function dyed(geo, hex){
  const key = geo.uuid + hex; if (dyes.has(key)) return dyes.get(key);
  const g = geo.clone(), a = g.attributes.color, main = [a.getX(0), a.getY(0), a.getZ(0)], to = new THREE.Color(hex);
  for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) - main[0]) + Math.abs(a.getY(i) - main[1]) + Math.abs(a.getZ(i) - main[2]) < 0.01) a.setXYZ(i, to.r, to.g, to.b);
  dyes.set(key, g); return g;
}

/* ---------- the house ---------- */
const leafGeo = () => lp(p => { box(p, 'room.wood', DOOR.w / 2, DOOR.h / 2, 0, DOOR.w, DOOR.h, 0.035); for (const h of [0.2, 0.52]) box(p, 'room.woodDark', DOOR.w / 2, h, 0, DOOR.w * 0.62, 0.22, 0.045); p.sp(0.024 * K, 'ui.gold', { x: DOOR.w * 0.86 * K, y: 0.34 * K, z: 0.035 * K }); });
/* half the wall at a room's end (s -1 the left, 1 the right), with half its door frame */
const wallGeo = (c, s) => lp(p => {
  const side = HALF - DOOR.w / 2; box(p, c, s * (DOOR.w / 2 + side / 2), WALL / 2, 0, side, WALL, 0.05, 0.002); box(p, col('room.woodDark'), s * (DOOR.w / 2 + 0.02), DOOR.h / 2, 0, 0.045, DOOR.h, 0.08); box(p, col('earth.snow'), s * (DOOR.w / 2 + 0.04 + side / 2), 0.03, 0, side - 0.04, 0.06, 0.07);
  box(p, c, s * DOOR.w / 4, (WALL + DOOR.h) / 2, 0, DOOR.w / 2 + 0.01, WALL - DOOR.h, 0.05, 0.002); box(p, col('room.woodDark'), s * (DOOR.w + 0.085) / 4, DOOR.h + 0.02, 0, (DOOR.w + 0.085) / 2 + 0.01, 0.045, 0.08);
});
const WALLS = [['toy.pink', 'earth.snow', 0.55], ['touch.mint', 'earth.snow', 0.5]].map(([a, b, k]) => () => col(a).clone().lerp(col(b), k));
function floor(p, k){
  const z0 = k * ROOM;
  const n = 14; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) box(p, k ? ((i + j * 3) % 2 ? col('earth.snow') : col('sky.mist')) : col((i + j) % 3 ? 'room.woodLight' : 'earth.sand'), -HALF + (i + 0.5) * HALF * 2 / n, -0.025, z0 + (j + 0.5) * ROOM / 4, HALF * 2 / n - 0.004, 0.05, ROOM / 4 - 0.004, 0.004);
  box(p, col('room.woodDark'), 0, -0.05, z0 + ROOM / 2, HALF * 2, 0.03, ROOM, 0.001);
}
/* the walls with stripes (or tiles), a skirting board and windows */
function room(p, k){
  const z0 = k * ROOM, c = WALLS[k](), pale = c.clone().lerp(col('earth.snow'), 0.45);
  for (const s of [-1, 1]){
    box(p, c, s * (HALF + 0.03), WALL / 2, z0 + ROOM / 2, 0.06, WALL, ROOM, 0.002); box(p, col('earth.snow'), s * (HALF - 0.005), 0.03, z0 + ROOM / 2, 0.02, 0.06, ROOM, 0.004); box(p, col('earth.snow'), s * (HALF + 0.02), WALL, z0 + ROOM / 2, 0.1, 0.03, ROOM, 0.004);
    if (!k) for (let i = 0; i < 16; i++) box(p, pale, s * HALF, WALL / 2, z0 + (i + 0.5) * ROOM / 16, 0.008, WALL - 0.04, ROOM / 34, 0.001);
    else for (let i = 0; i < 16; i++) for (const r of [0, 1]) box(p, (i + r) % 2 ? pale : col('earth.snow'), s * HALF, 0.36 + r * 0.16, z0 + (i + 0.5) * ROOM / 16, 0.01, 0.15, ROOM / 16 - 0.01, 0.002);
    for (const z of [0.95, 2.6, 4.3]){
      box(p, col('earth.snow'), s * HALF, 0.82, z0 + z, 0.03, 0.44, 0.56); box(p, col('sky.clear'), s * (HALF - 0.012), 0.82, z0 + z, 0.012, 0.36, 0.48); box(p, col('earth.snow'), s * (HALF - 0.02), 0.82, z0 + z, 0.012, 0.36, 0.02); box(p, col('earth.snow'), s * (HALF - 0.02), 0.82, z0 + z, 0.012, 0.02, 0.48);
      for (const d of [-1, 1]) box(p, k ? 'toy.yellow' : 'toy.red', s * (HALF - 0.035), 0.82, z0 + z + d * 0.29, 0.03, 0.5, 0.12, 0.014);
    }
  }
}
const furniture = {
  shirt: (p, z) => { for (const s of [-1, 1]){ box(p, 'room.woodDark', s * 0.36, 0.35, z, 0.026, 0.7, 0.026); box(p, 'room.woodDark', s * 0.36, 0.012, z, 0.05, 0.024, 0.2); } p.cy(0.01 * K, 0.01 * K, 0.76 * K, 'ui.gold', { y: 0.69 * K, z: -z * K, rz: Math.PI / 2 }); },
  hat: (p, z) => { for (const s of [-1, 1]){ p.cy(0.012 * K, 0.012 * K, 0.42 * K, 'room.woodDark', { x: s * 0.3 * K, y: 0.21 * K, z: -z * K }); p.cy(0.075 * K, 0.085 * K, 0.025 * K, 'room.woodDark', { x: s * 0.3 * K, y: 0.0125 * K, z: -z * K }); p.sp(0.035 * K, 'room.woodDark', { x: s * 0.3 * K, y: 0.42 * K, z: -z * K }); } },
  boot: (p, z) => { for (const s of [-1, 1]){ box(p, 'toy.yellow', s * 0.3, FLOOR - STOOL - 0.012, z, 0.17, 0.028, 0.17); for (const a of [-1, 1]) for (const b of [-1, 1]) box(p, 'room.woodDark', s * 0.3 + a * 0.06, 0.1, z + b * 0.06, 0.02, 0.2, 0.02); } p.cy(0.5 * K, 0.5 * K, 0.012 * K, 'thing.teal', { y: 0.003 * K, z: -z * K }); p.cy(0.4 * K, 0.4 * K, 0.014 * K, col('earth.snow'), { y: 0.004 * K, z: -z * K }); },
  table: (p, z) => { for (const s of [-1, 1]){ box(p, 'room.wood', s * 0.32, FLOOR - 0.735, z + 0.02, 0.32, 0.03, 0.26); for (const a of [-1, 1]) for (const b of [-1, 1]) box(p, 'room.woodDark', s * 0.32 + a * 0.13, 0.075, z + 0.02 + b * 0.1, 0.022, 0.15, 0.022); } },
  fruit: (p, z) => {
    furniture.table(p, z);
    for (const s of [-1, 1]){ box(p, 'room.wood', s * 0.28, FLOOR - 0.482, z, 0.16, 0.022, 0.12); box(p, 'room.woodDark', s * 0.28, 0.3, z + 0.07, 0.03, 0.27, 0.022); p.add(new THREE.LatheGeometry([[0.02, 0], [0.045, 0.004], [0.068, 0.03], [0.076, 0.062], [0.07, 0.062], [0.06, 0.032], [0, 0.014]].map(([r, h]) => new THREE.Vector2(r * K, h * K)), 24), strong('thing.teal'), { x: s * BOWL.x * K, y: (FLOOR - 0.72) * K, z: -(z - 0.01) * K }); }
  },
  toaster: (p, z) => { furniture.table(p, z); for (const s of [-1, 1]){ box(p, 'toy.steel', s * TOASTER.x, FLOOR - 0.672, z, 0.13, 0.095, 0.085, 0.03); box(p, 'shade.ink', s * TOASTER.x, FLOOR - 0.622, z, 0.09, 0.006, 0.026, 0.002); box(p, 'toy.red', s * (TOASTER.x + 0.068), FLOOR - 0.66, z, 0.014, 0.03, 0.02, 0.005); } }
};
/* what stands along the walls */
const w = HALF - 0.17;
/* a bed with a quilt, toy blocks, a chest of drawers */
function bedroom(p){
  box(p, 'room.wood', -w + 0.03, 0.09, 1.75, 0.34, 0.1, 0.9); box(p, col('earth.snow'), -w + 0.03, 0.16, 1.75, 0.32, 0.08, 0.86, 0.03); box(p, 'toy.blue', -w + 0.03, 0.18, 1.6, 0.35, 0.09, 0.58, 0.03); box(p, col('earth.snow'), -w + 0.03, 0.23, 2.05, 0.24, 0.06, 0.16, 0.025); box(p, 'room.wood', -w + 0.03, 0.2, 2.21, 0.36, 0.38, 0.04);
  box(p, 'room.wood', w + 0.04, 0.2, 1.95, 0.22, 0.4, 0.6); for (const h of [0.09, 0.21, 0.33]){ box(p, 'room.woodLight', w - 0.075, h, 1.95, 0.02, 0.1, 0.54); p.sp(0.013 * K, 'ui.gold', { x: (w - 0.09) * K, y: h * K, z: -1.95 * K }); }
  [['toy.red', 0, 0], ['toy.yellow', 0.13, 0.03], ['toy.green', 0.06, 0.02, 0.12]].forEach(([c, z, x, h = 0]) => box(p, c, w + x, h + 0.06, 3.35 + z, 0.115, 0.115, 0.115)); box(p, 'toy.purple', -w, 0.06, 3.5, 0.13, 0.13, 0.13);
}
/* a fridge, counters with a stove */
function kitchen(p){
  box(p, col('sky.mist'), w - 0.01, 0.42, ROOM + 1.9, 0.32, 0.84, 0.36, 0.03); box(p, 'toy.steel', w - 0.18, 0.5, ROOM + 1.78, 0.015, 0.2, 0.02); box(p, 'toy.steel', w - 0.175, 0.56, ROOM + 1.9, 0.01, 0.008, 0.36, 0.001);
  for (const [s, z, l] of [[-1, 1.9, 1.1], [1, 3.4, 0.9], [-1, 3.6, 0.8]]){ box(p, col('earth.snow'), s * w, 0.14, ROOM + z, 0.3, 0.28, l); box(p, 'room.wood', s * w, 0.295, ROOM + z, 0.33, 0.03, l + 0.02); for (let i = 0; i < 3; i++) box(p, 'toy.yellow', s * (w - 0.155), 0.15, ROOM + z + (i - 1) * l / 3, 0.012, 0.2, l / 3 - 0.03); }
  for (const z of [1.72, 2.05]) p.cy(0.07 * K, 0.07 * K, 0.012 * K, 'shade.ink', { x: -w * K, y: 0.315 * K, z: -(ROOM + z) * K }); p.cy(0.075 * K, 0.065 * K, 0.09 * K, 'toy.red', { x: -w * K, y: 0.36 * K, z: -(ROOM + 2.05) * K });
}

/* ---------- a library model ---------- (with normals worked out for the ones saved without; turned by ry, `size` along its longest side or its height, standing on 0 or with its middle there) */
function sized(slot, size, { up = false, stand = false, ry = 0 } = {}){
  const g = model(slot); if (!g) return shapes.sphere(size / 2, 14, 10);
  const o = faceted(g.clone()); o.rotateY(ry); o.computeBoundingBox();
  const b = o.boundingBox, s = b.getSize(new THREE.Vector3()), m = b.getCenter(new THREE.Vector3()), k = size / (up ? s.y : Math.max(s.x, s.y, s.z));
  return o.translate(-m.x, stand ? -b.min.y : -m.y, -m.z).scale(k, k, k);
}
const MODELS = ['spring-tree', 'spring-tree-wide', 'spring-fence', 'spring-hedge', 'spring-cottage', 'spring-cloud-a', 'spring-strawberry', 'base-orange', 'base-pear', 'base-kart', 'base-squirrel', 'base-ball', 'spring-bluebird'];

export class House extends Board3D {
  constructor(painted = false){ super('spring'); this.painted = painted; this.eased = [{}, {}]; }
  /* the sun comes along with them, and its shadows cover only what is near */
  land(world){
    this.rigs = []; this.lines = []; this.clouds = [];      /* (all of it is new again after the browser has taken the picture away) */
    const { scene, sun } = this.A, lit = this.lit = litMaterial(LOOK);
    this.mesh = (g, m = lit, casts = true) => { const o = new THREE.Mesh(g, m); o.castShadow = casts; o.receiveShadow = m === lit; return o; };                      /* (with these soft shadows what receives one casts one too, and the walls are not to darken the floor) */ this.put = (o) => { world.add(o); return o; };
    if (this.painted) paint(lit, { strength: 0.45, size: 2, rim: 0.25, shade: new THREE.Color(0.62, 0.55, 0.76), light: new THREE.Color(1.06, 1.02, 0.95) });
    scene.background = strong('sky.clear'); scene.fog = new THREE.Fog(strong('sky.horizon'), 26, 75);
    Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 40 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    const plain = new THREE.MeshBasicMaterial({ vertexColors: true });      /* (the walls keep their colour, whichever way they face) */
    /* (painted: walls and boards a shade deeper where they meet, and the sun through the windows on the boards) */
    const wide = (HALF * K).toFixed(2), long = (ROOM * K).toFixed(3);
    if (this.painted) paint(plain, { flat: true, size: 3.4, strength: 0.18, top: 0, extra: `diffuseColor.rgb *= mix(vec3(0.74, 0.66, 0.8), vec3(1.0), smoothstep(0.0, 1.5, pAt.y)) * mix(vec3(0.86, 0.8, 0.9), vec3(1.0), smoothstep(${wide}, ${wide} - 0.9, abs(pAt.x) * step(0.5, abs(pN.z))));` });
    const board = (strength) => !this.painted ? lit : paint(litMaterial(LOOK), { tile: 'wood', by: 'world', size: 2.6, strength, rim: 0, top: 0, shade: new THREE.Color(0.6, 0.5, 0.66), light: new THREE.Color(1.02, 0.96, 0.9), extra: `
      diffuseColor.rgb *= mix(vec3(0.62, 0.52, 0.7), vec3(1.0), smoothstep(0.0, 0.75, ${wide} - abs(pAt.x))); { float rz = mod(-pAt.z, ${long}), sx = pAt.x + ${wide}; for (int i = 0; i < 3; i++){ float wz = (i == 0 ? 0.95 : i == 1 ? 2.6 : 4.3) * ${K.toFixed(1)}; vec2 q = vec2(sx - 1.75, rz - wz - (sx - 1.75) * 0.35); vec2 e = smoothstep(vec2(0.0), vec2(0.14), vec2(0.95, 0.52) - abs(q)); float bar = smoothstep(0.02, 0.07, abs(q.x)) * smoothstep(0.02, 0.07, abs(q.y)); diffuseColor.rgb *= 1.0 + vec3(0.42, 0.34, 0.16) * e.x * e.y * bar; } }` });
    const turf = !this.painted ? lit : paint(litMaterial(LOOK), { tile: 'grass', by: 'world', size: 5, strength: 0.9, rim: 0, top: 0, shade: new THREE.Color(0.4, 0.55, 0.62), light: new THREE.Color(1.0, 1.0, 0.9) });
    const z = (k, n) => k * ROOM + STATIONS[n] + AHEAD, stuff = [(p) => { bedroom(p); furniture.hat(p, z(0, 1)); furniture.boot(p, z(0, 2)); }, (p) => { kitchen(p); furniture.fruit(p, z(1, 0)); furniture.toaster(p, z(1, 1)); }];
    this.rooms = SIDES.map(k => { const g = this.put(new THREE.Group()); g.add(Object.assign(this.mesh(lp(p => floor(p, k)), board(k ? 0.35 : 0.75), false), { receiveShadow: true }), this.mesh(lp(p => room(p, k)), plain, false), this.mesh(lp(stuff[k]))); return g; });
    this.rail = this.put(this.mesh(lp(p => furniture.shirt(p, z(0, 0)))));
    const leaf = leafGeo();
    this.ends = SIDES.map(k => { const g = this.put(new THREE.Group()), halves = [-1, 1].map(s => this.mesh(wallGeo(WALLS[k](), s), plain, false)), l = this.mesh(leaf); l.position.x = -DOOR.w / 2 * K; g.position.z = -(k + 1) * ROOM * K; g.add(...halves); halves[0].add(l); return Object.assign(g, { leaf: l, halves }); });
    /* the yard: a lawn, a sandy path and stepping stones */
    this.yard = this.put(new THREE.Group());
    this.yard.add(this.mesh(lp(p => {
      p.add(new THREE.BoxGeometry(160, 0.1, 170), strong('meadow.grass'), { y: -0.06, z: -2 * ROOM * K - 85.1 });
    }), turf, false), this.mesh(lp(p => { p.add(new THREE.BoxGeometry(HALF * 1.7 * K, 0.1, 170), col('earth.sand'), { y: -0.045, z: -2 * ROOM * K - 85.1 });
      for (let i = 0; i < 90; i++) p.cy(0.09 * K, 0.09 * K, 0.02 * K, col('earth.path'), { x: (i % 2 ? 0.2 : -0.24) * K, y: -0.005 * K, z: -(2 * ROOM + 0.4 + i * 0.32) * K, sz: 0.7 });
    }), !this.painted ? lit : paint(litMaterial(LOOK), { tile: 'clay', by: 'world', size: 4, strength: 0.8, rim: 0, top: 0, shade: new THREE.Color(0.66, 0.55, 0.7), light: new THREE.Color(1.04, 1, 0.93) }), false)); this.yard.children[0].receiveShadow = this.yard.children[1].receiveShadow = true;
    if (this.painted){ const cv = newCanvas(2048, 1024), scene2D = startTheme('spring', 'side'); this.far2D = { cv, scene2D, map: new THREE.CanvasTexture(cv) }; this.far2D.map.colorSpace = THREE.SRGBColorSpace; this.hills = this.put(new THREE.Mesh(new THREE.PlaneGeometry(92, 46), new THREE.MeshBasicMaterial({ map: this.far2D.map, fog: false }))); this.hills.renderOrder = -5; }
    this.pump = this.put(this.mesh(lp(p => { box(p, 'toy.red', 0, 0.13, 0, 0.075, 0.24, 0.075, 0.03); box(p, 'shade.ink', 0, 0.012, 0, 0.2, 0.024, 0.09); box(p, 'ui.gold', 0, 0.245, 0, 0.085, 0.02, 0.085); }))); this.handle = this.mesh(lp(p => { p.cy(0.011 * K, 0.011 * K, 0.2 * K, 'toy.steel', { y: 0.1 * K }); box(p, 'shade.ink', 0, 0.2, 0, 0.2, 0.03, 0.035); })); this.pump.add(this.handle);
    /* its hose, lying on the ground or held on the tyre */
    const px = -0.36, at = 2 * ROOM + STATIONS[2] + AHEAD, V = (x, y, k) => new THREE.Vector3(x * K, Y(y), -(at + k) * K); this.pump.position.set(px * K, 0, -at * K);
    this.hoses = [FLOOR - 0.02, HOSE.y].map(y => this.put(this.mesh(lp(p => { const e = V(HOSE.x, y, 0); p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(px, FLOOR - 0.04, 0), V(px + 0.14, FLOOR - 0.012, -0.05), V(0.04, FLOOR - 0.012, -0.08), e]), 28, 0.011 * K, 8), strong('shade.ink')); p.sp(0.024 * K, 'ui.gold', { x: e.x, y: e.y, z: e.z }); }))));
    /* what they carry and wear */
    const boot = bootGeo().scale(1.2, 1.2, 1.2), slice = toastGeo(); this.bootGeo = boot; this.hatGeo = { 'sun-hat': hatGeo('sun-hat'), beanie: hatGeo('beanie') };
    this.shirt = this.put(this.mesh(shirtGeo()));
    this.things = { 'sun-hat': this.mesh(this.hatGeo['sun-hat']), beanie: this.mesh(this.hatGeo.beanie), 'boot-1': this.mesh(boot), boot1: this.mesh(boot), toast0: this.mesh(slice), toast1: this.mesh(slice) };
    const blob = new THREE.MeshBasicMaterial({ map: blobTexture(true), color: strong('shade.shadow'), transparent: true, opacity: 0.35, depthWrite: false });
    this.under = this.put(new THREE.Mesh(new THREE.PlaneGeometry(0.42 * K, 0.36 * K).rotateX(-Math.PI / 2), blob));
    /* the glow of what to do: a soft gold light, pulsing, over everything */
    const cv = newCanvas(128, 128), g = cv.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [q, a] of [[0, 0.35], [0.5, 0.35], [0.62, 1], [0.76, 1], [0.84, 0.3], [1, 0]]) r.addColorStop(q, alpha('earth.snow', a)); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const glow = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: strong('toy.yellow'), transparent: true, opacity: 0.85, depthWrite: false, depthTest: false, fog: false });
    this.glows = Array.from({ length: 6 }, () => this.put(new THREE.Sprite(glow.clone()))); this.gold = glow.color;
    /* where a boot or a hat belongs, a see-through one in its colour until it is on */
    this.ghost = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
    /* arms and legs: short round pieces along a curve, one draw for them all */
    this.limb = new THREE.MeshStandardMaterial({ roughness: 0.7 }); if (this.painted) paint(this.limb, { strength: 0, rim: 0.25 });   /* (one for every pair: painted once) */
  }
  stand(){
    if (modelsOn() && MODELS.map(model).some(g => !g)) return false;
    const T = this.things, yard = 2 * ROOM, tree = [sized('spring-tree', 2.6 * K, { up: true, stand: true }), sized('spring-tree-wide', 2.3 * K, { up: true, stand: true })], fence = sized('spring-fence', 0.62 * K, { stand: true }), hedge = sized('spring-hedge', 0.8 * K, { stand: true }), home = sized('spring-cottage', 2.6 * K, { stand: true });
    const fruit = { strawberry: sized('spring-strawberry', 0.1 * K), orange: sized('base-orange', 0.1 * K), pear: sized('base-pear', 0.12 * K) };
    Object.assign(T, { strawberry: this.mesh(fruit.strawberry), orange: this.mesh(fruit.orange), pear0: this.mesh(fruit.pear), pear1: this.mesh(fruit.pear) });
    for (const m of Object.values(T)) this.put(m); if (this.painted) for (const m of [...Object.values(T), this.shirt, this.pump, this.handle]) inked(m);
    /* in the bowls, once they are there: each side's fruit in the other one's bowl */
    this.served = SIDES.map(s => { const m = this.put(this.mesh(s ? fruit.strawberry : fruit.orange)); m.position.set(sign(s) * BOWL.x * K, Y(BOWL.y - 0.045), -(ROOM + STATIONS[0] + AHEAD) * K); return m; });
    const stand = (g, x, z, ry = 0, k = 1, y = 0) => { const m = this.mesh(g); this.yard.add(m); m.position.set(x * K, y * K, -(yard + z) * K); m.rotation.y = ry; m.scale.setScalar(k); return m; };
    /* two trees reach over the path with a pear each; fences and hedges along it, more trees and cottages further off */
    for (const s of SIDES) stand(tree[s], sign(s) * 0.82, STATIONS[0] + 0.45, s * 2, 0.55);
    const row = (n, f) => Array.from({ length: n * 2 }, (_, i) => f(i >> 1, i % 2 ? 1 : -1));
    this._line(fence, yard, row(24, (i, s) => [s * 1.12, 0.35 + i * 0.6, Math.PI / 2, 0.95])); this._line(hedge, yard, row(6, (i, s) => [s * (1.65 + (i * 7 % 3) * 0.2), 1 + i * 2.4, i, 1]));
    for (const n of SIDES) this._line(tree[n], yard, row(2, (i, s) => [s * (2.7 + (i + n) * 0.5), 2.2 + i * 7.2 + (n === (s > 0 ? 1 : 0) ? 3.6 : 0), i * 1.3 + s, 0.8 + i * 0.15]));
    this._line(home, yard, [[-3.2, 5.2, 0.6, 1], [3.5, 9.4, -0.6, 1]]);
    const puff = this.puff = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), cloud = sized('spring-cloud-a', 4.5 * K); for (const [x, y, z, k] of [[-8, 5.4, 20, 1], [5, 6.6, 24, 1.3], [12, 4.8, 21, 0.9]]){ const m = new THREE.Mesh(cloud, puff); this.yard.add(m); this.clouds.push(Object.assign(m, { z: -(yard + z) * K })); m.position.set(x * K, y * K, -(yard + z) * K); m.scale.setScalar(k); }
    /* the gate's two halves, on their posts */
    const at = STATIONS[1] + AHEAD + 0.08, half = sized('spring-fence', 0.36 * K, { stand: true }).translate(0.18 * K, 0, 0).scale(1, 1.9, 1);
    this.gate = SIDES.map(s => { const m = stand(half, sign(s) * 0.37, at, s ? Math.PI : 0); return m; });
    this.yard.add(this.mesh(lp(p => { for (const s of [-1, 1]){ box(p, 'room.woodDark', s * 0.4, 0.2, yard + at, 0.06, 0.4, 0.06); p.sp(0.045 * K, 'toy.yellow', { x: s * 0.4 * K, y: 0.43 * K, z: -(yard + at) * K }); } })));
    for (const s of [-1, 1]) stand(fence, s * 0.75, at, 0, 1.05);
    this.car = this.put(new THREE.Group()); this.kart = this.mesh(sized('base-kart', CAR.long * K, { stand: true, ry: Math.PI / 2 })); this.car.add(this.kart); if (this.painted) inked(this.kart);
    this.visitors = { squirrel: this.put(this.mesh(sized('base-squirrel', 0.17 * K, { up: true, stand: true }))), bird: this.put(this.mesh(sized('spring-bluebird', 0.16 * K))), ball: this.put(this.mesh(sized('base-ball', 0.17 * K))) };
    return true;
  }

  /* what lines the path, [x, z, turn, size] each: it comes again every LOOP units, as far as they drive. One draw for each kind */
  _line(geo, from, list){ const m = new THREE.InstancedMesh(geo, this.lit, list.length); m.frustumCulled = false; this.yard.add(m); this.lines.push({ m, from, list, at: null }); }
  _roll(z){
    const M = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
    for (const l of this.lines){
      const at = Math.floor((z - l.from) * 2); if (at === l.at) continue; l.at = at;
      l.list.forEach(([x, z0, ry, k], i) => { const far = l.from + z0, on = far + LOOP * Math.max(0, Math.ceil((z - 2.4 - far) / LOOP)); l.m.setMatrixAt(i, M.compose(new THREE.Vector3(x * K, 0, -on * K), new THREE.Quaternion().setFromAxisAngle(up, ry), new THREE.Vector3(k, k, k))); });
      l.m.instanceMatrix.needsUpdate = true;
    }
    for (const c of this.clouds) c.position.z = c.z - Math.max(0, z - 2 * ROOM - STATIONS[2]) * K;
  }

  /* ---------- the Cubo with two heads ---------- */
  _rig(n, who, t){
    const looks = who.map(i => { const { wear, ...look } = crew.lookOf(i); return look; }), key = looks.map(lookKey).join(); let r = this.rigs[n];
    if (r?.key === key) return r;
    if (r){ r.heads.forEach(h => disposeCharacter(h.R)); this.world.remove(r.root); r.limbs.dispose(); }
    const root = this.put(new THREE.Group()), body = new THREE.Group(), tall = SHOULDER - HIP + 0.02; root.add(body);
    const torso = (f) => { const m = this.mesh(lp(f)); body.add(m); return m; }, base = (p, c) => box(p, c, 0, tall / 2, 0, WIDE * 2, tall + 0.02, 0.2, 0.045);
    r = this.rigs[n] = { key, root, body, turn: [0, 0],
      pyjamas: torso(p => { base(p, col('earth.snow')); for (const u of [0.24, 0.52, 0.8]) box(p, 'toy.blue', 0, tall * u, 0, WIDE * 2 + 0.008, 0.022, 0.208, 0.01); }),
      shirt: torso(p => { base(p, 'thing.teal'); box(p, col('earth.snow'), 0, tall * 0.35, 0, WIDE * 2 + 0.008, 0.026, 0.208, 0.01); for (const s of [-1, 1]) box(p, 'thing.teal', s * (WIDE + 0.012), tall * 0.78, 0, 0.06, 0.065, 0.1, 0.025); }),
      heads: looks.map((look, s) => {
        const R = buildCharacter(LOOK, look), g = new THREE.Group(), h = R.m.head, hats = Object.entries(this.hatGeo).map(([id, geo]) => { const m = this.mesh(dyed(geo, PLAYER_COLORS[who[s]])); m.position.y = HEAD * 1.8 * K; if (id === 'sun-hat') m.scale.multiplyScalar(0.86); g.add(m); return Object.assign(m, { hat: id }); });
        h.position.set(0, HEAD * 0.9 * K, 0); h.scale.setScalar(HK); g.add(h); body.add(g); g.position.set(sign(s) * NECK * K, (SHOULDER - HIP) * K, 0); return { R, g, hats };
      }),
      feet: SIDES.map(s => { const g = new THREE.Group(), shoe = this.mesh(lp(p => box(p, 'shade.ink', 0, 0.016, 0.01, 0.068, 0.032, 0.095, 0.012))), boot = this.mesh(dyed(this.bootGeo, PLAYER_COLORS[who[s]])); g.add(shoe, boot); root.add(g); return Object.assign(g, { shoe, boot }); }),
      hands: SIDES.map(s => { const m = this.mesh(shapes.sphere(0.03 * K, 16, 12), new THREE.MeshStandardMaterial({ color: new THREE.Color(tone(PLAYER_COLORS[who[s]], 'light')), roughness: 0.7 })); root.add(m); return m; }),
      limbs: new THREE.InstancedMesh(shapes.capsule(1, 3, 6, 14), this.limb, SEGS * 4) };
    r.limbs.castShadow = true; r.limbs.frustumCulled = false; root.add(r.limbs);
    if (this.painted){ const all = []; root.traverse(o => { if (o.isMesh && !o.isInk) all.push(o); }); all.forEach(o => inked(o, { far: 10 })); r.heads.forEach(({ R }) => paint(R.m.head.material, { strength: 0, rim: 0.25 })); }
    for (let i = 0; i < SEGS * 4; i++) r.limbs.setColorAt(i, new THREE.Color(PLAYER_COLORS[who[i < SEGS * 2 ? +(i >= SEGS) : +(i >= SEGS * 3)]]));
    return r;
  }
  /* limb n of a rig: a bent tube through three places */
  _noodle(r, n, a, q, b, w){
    const P = this._a ||= new THREE.Vector3(), Q = this._b ||= new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), M = this._m ||= new THREE.Matrix4(), rot = this._q ||= new THREE.Quaternion(), k = this._k ||= new THREE.Vector3();
    const at = (u, o) => o.set(...['x', 'y', 'z'].map(c => (1 - u) ** 2 * a[c] + 2 * u * (1 - u) * q[c] + u * u * b[c]));
    for (let i = 0; i < SEGS; i++){
      at(i / SEGS, P); at((i + 1) / SEGS, Q); const len = P.distanceTo(Q); rot.setFromUnitVectors(up, k.copy(Q).sub(P).normalize());
      r.limbs.setMatrixAt(n * SEGS + i, M.compose(P.add(Q).multiplyScalar(0.5), rot, k.set(w * K, Math.max(len / 3, w * K * 0.4), w * K)));      /* (a piece is 3 long, and its round ends reach into the next) */
    }
  }
  /* z: where he is along the house */
  _cubo(g, p, t, dt, z, lift, side){
    const { b } = p, who = g._who(p.n), r = this._rig(p.n, who, t), job = p.jobs[p.job], E = this.eased[p.n], driving = p.home != null, sat = g.t < p.sit, left = g._left(p), here = p.pan >= PAN, ghost = (m, on, due) => { m.visible = on || due; m.material = on ? this.lit : this.ghost; m.castShadow = on; }; this.ghost.opacity = 0.5 + 0.25 * Math.sin(t * 5);
    r.root.visible = !g.hidePlayers; r.root.position.set(side * K, 0, -z * K);
    const V = (x, y, f = 0) => new THREE.Vector3(x * K, Y(y) + lift * K, -f * K), on = (dx, up, f) => { const q = onBody(b, dx, up); return V(q.x - b.x, q.y, f); };
    r.body.position.copy(on(0, 0)); r.body.rotation.z = -b.lean; r.pyjamas.visible = !b.shirt; r.shirt.visible = !!b.shirt;
    /* the heads look where they are going, at each other when something is done or dropped, and round at us to be fed */
    const feed = here && !left && job?.to === 'mouth', lost = g._lost(job) >= 0, chat = b.shy > 0 || lost && Math.sin(t * 2.2) > 0.2 || !job && here;
    r.heads.forEach(({ R, g: head, hats }, s) => {
      const to = g.poster ? sign(s) * 0.25 : feed ? -sign(s) * (Math.PI - 0.35) : chat || driving ? sign(s) * 2 : 0; r.turn[s] = lerp(r.turn[s], to, 1 - Math.exp(-dt * 9)); head.rotation.set(0, r.turn[s], 0);
      head.rotation.z = -b.nod * (s ? 1.3 : 0.9); head.position.y = (SHOULDER - HIP + 0.006 * Math.sin(t * 2.4 + s * 1.7)) * K;
      const wow = !left && b.feet[s].since < 0.3; R.m.faceWow.visible = wow || sat; R.m.face.visible = !R.m.faceWow.visible;
      for (const h of hats){ ghost(h, b.hats[s]?.id === h.hat, here && !left && job?.to === 'head' && !b.hats[s] && job.things[g._mate(p, s)].id === h.hat); h.rotation.z = -(b.hats[s]?.rot || 0) * 0.6 - sign(s) * (h.hat === 'sun-hat' ? 0.24 : 0.06);      /* (worn a little to the outside: its brim clear of the other head) */ }
    });
    r.feet.forEach((f, s) => {
      const q = b.feet[s], wide = sign(s) * (sat ? 0.17 : 0.075), E1 = E[s] ??= { x: wide }; E1.x = lerp(E1.x, wide, 1 - Math.exp(-dt * 14)); const fwd = clamp(q.x - b.x - sign(s) * (Math.abs(q.x - b.to) > 0.12 ? 0.17 : 0.07), -0.16, 0.16), y = FLOOR - q.up;
      f.position.copy(V(E1.x, y, fwd)); f.rotation.x = q.up * 4; f.shoe.visible = !b.boots[s]; ghost(f.boot, !!b.boots[s], here && !left && job?.how === 'wear'); f.visible = r.limbs.visible = true;
      const hip = on(sign(s) * 0.06, 0.01, 0); this._noodle(r, 2 + s, hip, V(E1.x * 1.15 + sign(s) * q.up * 0.5, (FLOOR - HIP + y) / 2 - q.up * 0.3, fwd / 2 + 0.03 + q.up * 0.5), V(E1.x, y - 0.04, fwd), 0.021);
    });
    b.hands.forEach((h, s) => {      /* (in the kart each keeps to its own side, clear of the seat) */
      const own = (x) => driving ? lerp(x, sign(s) * Math.max(0.24, sign(s) * x), smooth(0, 0.4, g.t - p.home)) : x, x = own(h.x - b.x), f = this._reach(x), at = V(x, h.y, f), from = on(sign(s) * WIDE * 0.95, SHOULDER - HIP - 0.03, 0);
      r.hands[s].position.copy(at); this._noodle(r, s, from, V(own(h.bend.x - b.x) + sign(s) * 0.04, h.bend.y, f * 0.7 - 0.02), at, 0.0165);
    });
    r.limbs.instanceMatrix.needsUpdate = true;
  }
  /* how far in front of him a hand is: beside him it reaches forward, and in the middle it comes round to our side, so his back never hides it */
  _reach(x){ return lerp(-0.17, AHEAD, smooth(0.13, 0.24, Math.abs(x))); }

  /* ---------- a frame ---------- */
  /* how far they have come: through a door they walk on while the rules already have them in the next room */
  _along(p){ return p.b.x - (p.stage && p.pan < PAN ? (ROOM - EXIT + ENTRY) * (1 - smooth(0.12, 0.62, p.pan / PAN)) : 0); }
  frame({ game: g, p, t }){
    const dt = this.step, { b } = p, job = p.jobs[p.job], left = g._left(p), going = p.pan < PAN && p.stage > 0, busy = !left && !going && p.home == null, drive = p.home == null ? 0 : smooth(0, 0.5, g.t - p.home), z = this._along(p), last = this.last ||= [0, 0];
    b.shy = p.score !== last[p.n] ? 1.1 : Math.max(0, (b.shy || 0) - dt); last[p.n] = p.score;
    this.rigs.forEach((r, n) => { if (r) r.root.visible = n === p.n; });
    if (this.hills){ const F = this.far2D; this.hills.visible = p.stage === 2; if (!F.done){ const g2 = F.cv.getContext('2d'); F.done = F.scene2D.draw(g2, 2048, 1024, { t: 0 }); F.map.needsUpdate = true; } this.hills.position.set(0, 7.4, -(this._along(p) + 24) * K); }
    const side = drive * CAR.x, at = drive ? lerp(z, 2 * ROOM + STATIONS[2] + CAR.z + p.drive - 0.07, drive) : z; this._cubo(g, p, t, dt, at, drive * 0.15 + (drive > 0 && drive < 1 ? Math.sin(drive * Math.PI) * 0.15 : 0), side);
    if (drive > 0.5){ const r = this.rigs[p.n]; r.feet.forEach(f => { f.visible = false; }); }
    this.under.position.set(side * K, 0.012 * K, -at * K); this.under.visible = !g.hidePlayers && !drive;
    /* the camera, and the sun with it */
    const S = this.spot ||= [null, null]; S[p.n] ??= { z, x: 0 }; S[p.n].z = Math.abs(S[p.n].z - at) > 3 ? at : lerp(S[p.n].z, at, 1 - Math.exp(-dt * (going ? 4 : 7))); S[p.n].x = side * 0.7; this.eye = { ...S[p.n], poster: g.poster, tight: g.pairs.length > 1 };
    const { sun } = this.A; sun.target.position.set(0, 0, -(at + 0.6) * K); sun.position.set(-4, 11, -(at + 0.6) * K + 6); sun.target.updateMatrixWorld();
    /* the doors: open as they come, and then the wall slides apart to both sides, like a stage set */
    this.ends.forEach((e, k) => {
      const through = p.stage > k + 1 || p.stage === k + 1 && !going, u = p.stage === k + 1 ? p.pan / PAN : through ? 1 : 0; e.leaf.rotation.y = smooth(0, 0.18, u) * 1.75; e.halves.forEach((h, s) => { h.position.x = sign(s) * smooth(0.4, 0.72, u) * (HALF + 0.1) * K; }); e.visible = u < 1 && p.stage >= k && !g.poster;
    });
    this.rooms.forEach((r, k) => { r.visible = !g.poster && (p.stage === k || p.stage === k + 1 && p.pan < PAN * 1.6); }); this.yard.visible = p.stage === 2; if (this.yard.visible) this._roll(g.poster ? at - 7 : at);
    this.used = 0;
    if (!job && p.stage < 2 && !going) this._glow(0, Y(FLOOR - 0.4), (p.stage + 1) * ROOM, 0.3, t);
    this._jobs(g, p, t, busy, z);
    for (let n = this.used; n < this.glows.length; n++) this.glows[n].visible = false;
    for (const [n, m] of Object.entries(this.visitors)){
      const v = SURPRISES.find(([s, kind]) => kind === n && g.t > s && g.t < s + 4); m.visible = !!v; if (!v) continue;
      const u = (g.t - v[0]) / 4, x = lerp(1, -1, u) * (n === 'bird' ? 1.2 : 0.95); m.position.set(x * K, (n === 'bird' ? 0.78 + 0.05 * Math.sin(u * 20) : n === 'ball' ? 0.085 + Math.abs(Math.sin(u * 13)) * 0.25 : Math.abs(Math.sin(u * 30)) * 0.04) * K, -(z + 0.95) * K); m.rotation.set(0, n === 'ball' ? 0 : Math.PI, n === 'ball' ? u * 14 : 0);
    }
    this.car.position.set(CAR.x * K, Math.abs(Math.sin(t * 14)) * 0.006 * K * (drive ? 1 : 0), -(2 * ROOM + STATIONS[2] + CAR.z + p.drive) * K);
  }
  _glow(x, y, along, size, t, hex){ const m = this.glows[this.used++]; if (!m) return; m.visible = true; hex ? m.material.color.set(hex) : m.material.color.copy(this.gold); m.position.set(x * K, y, -along * K); m.scale.setScalar(size * K * (1 + 0.1 * Math.sin(t * 5))); }
  _jobs(g, p, t, busy, z){
    const { b } = p, now = p.jobs[p.job], who = g._who(p.n), T = this.things;
    for (const m of Object.values(T)) m.visible = false; this.served.forEach((m, s) => { m.visible = p.stage > 1 || p.stage === 1 && p.jobs[0].half[s]; });
    /* every room's things: waiting where they belong, or where the round has them */
    const ahead = this.fresh ||= [0, 1, 2].map(k => g._jobs(k));
    for (let k = p.stage; k < 3; k++) for (const job of k === p.stage ? p.jobs : ahead[k]) job.things.forEach((o, s) => {
      if (!o?.kind || o.state === 'done' || job.same && o === p.jobs[1]?.things[s] && job !== now) return;
      if (o.kind === 'toast' && o.state === 'wait') return;
      const m = T[o.id || (o.kind === 'fruit' ? o.pic === 'pear' ? 'pear' + s : o.pic : o.kind + (o.kind === 'boot' ? o.side : s))]; m.visible = true; const own = (o.kind === 'hat' || o.kind === 'boot') && PLAYER_COLORS[who[g._mate(p, s)]]; if (own) m.geometry = dyed(this.hatGeo[o.id] || this.bootGeo, own);
      let x = o.x - job.x, along = job.x + AHEAD; const u = clamp(o.since / TUMBLE, 0, 1), side = sign(s) * 0.15;
      if (o.state === 'held'){ x = o.x - b.x; along = z + this._reach(x); }
      if (o.state === 'drop'){ x = lerp(o.from.x - o.base, side, u); along = lerp(o.base, o.end - side, u) + AHEAD; }
      if (o.state === 'floor'){ x = side; along = o.end - side + AHEAD; }
      const low = o.kind === 'boot' && o.state !== 'held' ? 0.045 : 0; m.position.set(x * K, Math.max(0.03, Y(o.y) - (o.kind === 'boot' && o.state === 'held' ? 0.045 * K : o.kind === 'hat' ? 0.03 * K : 0) - (o.state === 'floor' ? low * K : 0)), -along * K);
      m.rotation.set(o.state === 'drop' ? -o.rot : 0, 0, o.state === 'drop' ? 0 : -(o.rot || 0)); m.scale.setScalar(job === now ? 1.15 : 1);
      if (job === now && (busy || o.state === 'floor') && (o.state === 'floor' || o.state === 'fly' || o.state === 'wait' && job.how !== 'catch')) this._glow(x, m.position.y + (o.kind === 'boot' ? 0.045 * K : 0), along, 0.2, t);
    });
    /* the shirt hangs by its sleeves until both pull */
    const [shirt] = p.stage ? [] : p.jobs, hung = shirt && !(shirt.half[0] && shirt.half[1]); this.shirt.visible = !!hung; this.rail.visible = !!shirt && !g.poster && (hung || shirt.since < 0.6); this.rail.position.y = hung || !shirt ? 0 : -smooth(0, 0.5, shirt.since) * 0.8 * K;      /* (its rail sinks away, so he does not walk through it) */ if (hung){ this.shirt.position.set(0, Y(0.3), -(shirt.x + AHEAD) * K); this.shirt.rotation.z = (shirt.held[0] - shirt.held[1]) * 0.25; }
    /* the gate swings away, the pump goes down and the tyres fill */
    const gate = p.stage === 2 && p.jobs[1], open = gate && gate.half[0] ? smooth(0, 0.6, gate.since) : 0; this.gate.forEach((m, s) => { m.rotation.y = s ? Math.PI - open * 1.9 : open * 1.9; });
    const pump = p.stage === 2 && p.jobs[2], air = pump ? (pump.jumps[0] + pump.jumps[1]) / (2 * pump.times) : 0, on = !!pump && (pump.held[0] || pump.held[1]); this.handle.position.y = (0.25 - 0.11 * (pump ? pump.bump : 0)) * K; this.hoses.forEach((h, n) => { h.visible = p.home == null && (n === 1) === on; });
    this.kart.scale.set(1 + 0.1 * (1 - air), 0.62 + 0.38 * clamp(air, 0, 1), 1);
    if (!busy || !now) return;
    /* where to put a hand, where to take what is held, and whose jump it is */
    if (now.how === 'touch' || now.how === 'pump') now.things.forEach((o, s) => { if (!now.held[s] && (now.how === 'touch' || !on && !s)) this._glow(o.x - now.x, Y(o.y), now.x + AHEAD, 0.2, t); });
    if (now.to) b.hands.forEach((h, s) => { if (h.hold){ const q = g._goal(p, s), x = q.x - b.x; this._glow(x, Y(q.y), z + this._reach(x), 0.17, t, now.to !== 'bowl' && PLAYER_COLORS[who[g._mate(p, s)]]); } });
    for (const s of SIDES) if (g._ready(p, s) || now.how === 'catch' && now.things[1 - s].state === 'wait') this._glow(sign(s) * 0.075, Y(FLOOR - 0.03), z - 0.06, 0.2, t, PLAYER_COLORS[who[s]]);
  }
  /* behind him and above; on the cover in front of him */
  _aim(W, H){
    const cam = this.camera, e = this.eye || { x: 0, z: STATIONS[0] }; cam.aspect = W / H; cam.fov = CAM.fov; cam.updateProjectionMatrix();
    if (e.poster){ cam.fov = 34; cam.updateProjectionMatrix(); cam.position.set(-0.35 * K, 0.42 * K, -(e.z + 1.15) * K); cam.lookAt(0, 0.28 * K, -e.z * K); }
    else { cam.position.set(e.x * K, CAM.up * K, -(e.z - CAM.back) * K); cam.lookAt(e.x * K, Y(PX.mid), -e.z * K); }
    cam.updateMatrixWorld(true);
  }

  /* pair p's part of the screen (c has its left end at 0) */
  show(c, W, H, scene){
    const { p, t } = scene, was = this.was ||= [t, t]; if (this.broken) return;
    const dt = clamp(t - was[p.n], 0.001, 0.1), first = this.A?.last; was[p.n] = t; if (p.n && this.A) this.A.last = 0;      /* (the governor times whole pictures, not halves) */
    this.step = dt; this.draw(c, W, H, scene); if (p.n && this.A) this.A.last = first;
  }
}

/* the line between two pairs */
export function divider(c, W, H){ c.fillStyle = color('shade.ink'); c.fillRect(W / 2 - H * 0.005, 0, H * 0.01, H); }
