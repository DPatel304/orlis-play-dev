/* Cubo Kart's level: a dinosaur jungle by the sea. The road goes through a dinosaur's ribs, up a volcano and over its crater, past a nest of eggs and through a hollow log; far off behind it all are
   mountains, the sea, islands in the air, balloons. Made once; what is near the road goes into the stretch of the lap it stands on, so a view draws only what it can see. */
import * as THREE from 'three';
import { cloudySky, col, paint as brushed, Parts, shapes, strong } from '../../../kit/3d.js';
import { clamp, lerp } from '../../../kit/index.js';
import { EDGE, GUIDES, HALF, LAP, nearest, overGap, placeAt, VOLCANO } from './track.js';

export const RAINBOW = ['touch.cherry', 'touch.tangerine', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'touch.grape'];
/* what stands beside the road: [[model, size]...], how many, how far from the road (from, to), and how much room each wants */
const THINGS = [
  [[['pterry-longneck-far', 1.1]], 6, 20, 34, 1], [[['pterry-trike-far', 0.62]], 8, 14, 24, 1.1], [[['pterry-tree-round', 0.8], ['pterry-tree-tall', 0.9]], 56, 14, 52, 0.9],
  [[['summer-palm', 3.6]], 12, 12, 24, 1], [[['pterry-bush', 0.8], ['summer-rock', 2]], 34, 10, 17, 1.4]
];
export const MODELS = THINGS.flatMap(t => t[0].map(m => m[0]));
/* where on the lap: a dinosaur's ribs, a nest of eggs, a hollow log */
export const RIBS = 0.155, EGGS = 0.7, LOG = 0.86;
const out = (x, z) => Math.hypot(x - VOLCANO.X, z - VOLCANO.Z);

/* the sky, from the top down to the horizon; a sunset, picked by the owner over a sunny day and a night (2026-12-29) */
const SKY = ['toy.purple', 'outer.coral', 'earth.peach'];

/* the painted land by day's end and after dark: calmer than the karts, so they stand out (the owner, 2026-12-30: "Calmer colors ... Do it"). sky: from the top down; haze: what fades into the distance; ground: grass, its light and its shade;
   cloud: lit, in the shade, the line round it; tint: what the paint is multiplied by in the shade and in the light */
export const TIMES = {
  sunset: { name: 'Sunset', sky: ['sea.far', 'sky.high', 'sky.low', 'beach.umbrella', 'room.wallLight'], haze: 'beach.umbrella', road: 'earth.sand', ground: ['meadow.grass', 'meadow.soft', 'outer.teal'], cloud: ['shade.paper', 'shade.light', 'shade.mid'], tint: {} },
  night: { name: 'After dark', sky: ['night.sky', 'night.farHills', 'dusk.deep', 'dusk.high', 'dusk.rose'], haze: 'dusk.deep', road: 'shade.light', ground: ['meadow.grass', 'meadow.soft', 'outer.teal'], cloud: ['dusk.high', 'dusk.deep', 'night.farHills'], stars: true,
    tint: { shade: new THREE.Color(0.24, 0.24, 0.52), light: new THREE.Color(0.52, 0.58, 0.95) } }
};

const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const paint = (g, f) => { const at = g.attributes.position, c = new THREE.Color(), a = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++){ f(at, i, c); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
/* is a place in the sea? to the north, but for the volcano (0 no, 1 well out) */
const sea = (x, z) => clamp((-z - 74 - 5 * Math.sin(x / 17)) / 14, 0, 1) * clamp((out(x, z) - 30) / 14, 0, 1);
/* how high the ground is: as high as the road beside it, rolling further off, and down under the sea; the volcano is higher beside the road than under it, and has a hole in the middle */
function groundAt(x, z){
  const { far, Y } = nearest(x, z), off = clamp((far - EDGE - 3) / 25, 0, 1), r = out(x, z), up = VOLCANO.rise(Math.max(r, VOLCANO.rim)), walls = clamp((far - EDGE) / 7, 0, 1);
  const land = lerp(lerp(Y - 0.35, Math.max(0, Math.sin(x / 21) * Math.cos(z / 17) * 3 + 1), off), -4, sea(x, z) * clamp((far - EDGE - 2) / 8, 0, 1));
  return up ? lerp(Math.min(Y - 0.35, up - 0.35 + clamp(r - VOLCANO.rim, 0, 1) * 9), up * 1.75 + land * (1 - up / VOLCANO.high), walls) - 7 * clamp(VOLCANO.rim + 0.2 + walls * 2 - r, 0, 1) : land;
}

/* the sky, the ground, the sea and all that is far off (painted: which of TIMES, if any). Returns what moves: the balloons and clouds, going round slowly */
export function buildLand(world, scene, lights, flat, painted){
  const [top, mid, low] = SKY.map(strong), rand = rng(5), tint = painted?.tint, far = new THREE.MeshLambertMaterial({ vertexColors: true, fog: !!painted, flatShading: true }); if (painted) brushed(far, { size: 60, strength: 0.8, rim: 0, ...tint });
  scene.background = low.clone(); scene.fog = painted ? new THREE.Fog(col(painted.haze), 45, 430) : new THREE.Fog(low.clone(), 60, 420);
  lights.hemi.intensity *= 0.85; for (const l of [lights.sun, lights.hemi]) l.color.lerp(low, 0.55);
  const dome = paint(new THREE.SphereGeometry(620, 32, 40), (at, i, c) => { const h = clamp(at.getY(i) / 620 * 2.4, 0, 1); c.copy(h < 0.3 ? low : mid).lerp(h < 0.3 ? mid : top, h < 0.3 ? h / 0.3 : (h - 0.3) / 0.7); });
  const add = (g, m, order = 0) => { const o = new THREE.Mesh(g, m); o.renderOrder = order; world.add(o); return o; };
  add(dome, painted ? new THREE.MeshBasicMaterial({ map: cloudySky(painted.sky, painted.cloud, painted.stars), side: THREE.BackSide, fog: false, depthWrite: false }) : new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }), -9);
  /* wide soft swells of light and shade on the ground */
  const [m, l, d] = (painted?.ground || ['touch.mint', 'outer.stalk', 'thing.teal']).map(n => col(n));
  const ground = paint(new THREE.PlaneGeometry(440, 440, 88, 88).rotateX(-Math.PI / 2), (at, i, c) => {
    const x = at.getX(i), z = at.getZ(i), f = Math.sin(z / 13 + 1.4 * Math.sin(x / 19)) * 0.6 + Math.sin(x / 16 - z / 23) * 0.4;
    at.setY(i, groundAt(x, z) - 6 * clamp((VOLCANO.reach - 4 - out(x, z)) / 6, 0, 1)); c.copy(m).lerp(f > 0 ? l : d, Math.abs(f) * 0.5);
  });
  const turf = painted ? brushed(new THREE.MeshLambertMaterial({ vertexColors: true }), { tile: 'grass', size: 6, by: 'world', strength: 0.95, rim: 0, top: 0, shade: new THREE.Color(0.3, 0.55, 0.62), light: new THREE.Color(1.0, 1.06, 0.8), ...tint }) : flat;
  ground.computeVertexNormals(); add(ground, turf).receiveShadow = !!painted; volcano(add, painted ? brushed(new THREE.MeshLambertMaterial({ vertexColors: true }), { size: 9, strength: 0.9, rim: 0, ...tint }) : flat, [m, l, d], painted);
  add(new THREE.CircleGeometry(610, 48).rotateX(-Math.PI / 2).translate(0, -0.9, 0), new THREE.MeshLambertMaterial({ color: strong('sea.sunlit') }));
  /* the mountains, blue with distance and white on top, all round but over the sea; green hills in front */
  const P = new Parts(), hills = new Parts(), peak = strong('night.dusk'), snow = strong('earth.snow').clone().lerp(peak, 0.15);
  const angle = (k, n) => -Math.PI * 0.32 + (k + 0.5) / n * Math.PI * 1.64;                          /* (the sea is at -PI / 2) */
  const at = (a, r) => ({ x: Math.cos(a) * r, z: Math.sin(a) * r });
  for (let k = 0; k < 22; k++){ const a = angle(k, 22) + (rand() - 0.5) * 0.08, h = 60 + rand() * 75, r = h * (0.62 + rand() * 0.2), o = at(a, 330 + (k % 3) * 40), ry = rand() * 6;
    P.add(new THREE.ConeGeometry(r, h, 7), peak.clone().lerp(low, 0.12 + (k % 3) * 0.16), { ...o, y: h / 2 - 6, ry }).add(new THREE.ConeGeometry(r * 0.33, h * 0.33, 7), snow, { ...o, y: h * 0.838 - 5.4, ry }); }
  for (let k = 0; k < 24; k++){ const a = angle(k, 24), r = 185 + rand() * 35; hills.add(shapes.sphere(1, 14, 7), strong(['thing.teal', 'touch.mint', 'outer.teal'][k % 3]).clone().lerp(low, 0.2), { ...at(a, r), y: -4, sx: 30 + rand() * 25, sz: 30, sy: 14 + rand() * 18 }); }
  /* out at sea: little islands; in the air: islands with a waterfall */
  for (const [a, r, s] of [[-1.9, 240, 22], [-1.45, 300, 34], [-1.15, 210, 14]]) hills.add(shapes.sphere(1, 14, 8), strong('summer.sand'), { ...at(a, r), y: -3, sx: s * 1.4, sy: s * 0.3, sz: s }).add(shapes.sphere(1, 14, 8), strong('touch.mint').clone().lerp(low, 0.15), { ...at(a, r), y: 0, sx: s, sy: s * 0.62, sz: s * 0.75 });
  for (const [a, r, y, s] of [[2.5, 215, 44, 17], [0.35, 225, 50, 20], [1.5, 220, 42, 15], [-2.3, 230, 48, 19], [-0.75, 225, 40, 15], [3.75, 215, 52, 13]]){
    const o = at(a, r), turn = -a - Math.PI / 2;
    P.add(new THREE.ConeGeometry(s, s * 1.5, 8), strong('night.dusk').clone().lerp(low, 0.25), { ...o, y: y - s * 0.75, rx: Math.PI, ry: a }).add(new THREE.CylinderGeometry(s * 1.04, s, s * 0.22, 8), strong('touch.mint'), { ...o, y: y + s * 0.08, ry: -a });
    P.add(shapes.box(s * 0.34, s * 1.9, s * 0.12), strong('sky.bright'), { x: o.x + Math.sin(turn) * s * 0.98, z: o.z + Math.cos(turn) * s * 0.98, y: y - s * 0.78, ry: turn });
    [[-0.4, 0.55], [0.35, 0.8], [0.05, 0.42]].forEach(([q, h], i) => P.add(shapes.cyl(s * 0.05, s * 0.07, s * h, 7), strong('outer.stalk'), { x: o.x + q * s, z: o.z + q * s * 0.5, y: y + s * (0.18 + h / 2) }).add(shapes.sphere(s * 0.26, 10, 6), strong(i % 2 ? 'outer.coral' : 'touch.cherry'), { x: o.x + q * s, z: o.z + q * s * 0.5, y: y + s * (0.18 + h), sy: 0.55 }));
  }
  add(P.build(), far); add(hills.build(), painted ? brushed(new THREE.MeshLambertMaterial({ vertexColors: true }), { size: 26, strength: 0.9, ...tint }) : new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }));
  /* the sun */
  if (!painted){ const orb = new Parts().add(new THREE.CircleGeometry(26, 40), strong('touch.sunflower').clone().lerp(strong('earth.snow'), 0.35), {}); add(orb.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), -8).position.set(-330, 190, -400); world.children.at(-1).lookAt(0, 0, 0); }
  /* balloons, striped, in a ring that turns */
  const air = new Parts();
  for (let k = 0; k < 9; k++){ const a = k * 0.698 + (k % 2) * 0.2, o = { ...at(a, 118 + (k * 37) % 60), y: 34 + (k * 23) % 30 }, s = 6 + k % 3 * 1.6;
    for (let q = 0; q < 8; q++) air.add(new THREE.SphereGeometry(s, 3, 12, q * Math.PI / 4, Math.PI / 4), strong(q % 2 ? 'earth.snow' : RAINBOW[(k * 5) % 6]), { ...o, sy: 1.12 });
    air.add(shapes.cyl(s * 0.42, s * 0.2, s * 0.6, 12), strong(RAINBOW[(k * 5) % 6]), { ...o, y: o.y - s * 1.12 }).add(shapes.rbox(s * 0.45, s * 0.36, s * 0.45, 0.2, 2), strong('earth.bark'), { ...o, y: o.y - s * 1.85 }); }
  return add(air.build(), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }));
}

/* the volcano the road goes over: dark rock out of the green, rivers of lava down its sides, a lake of it in the crater, and smoke. Rings of corners, closer together than the ground's */
function volcano(add, flat, [green, light, deep], painted){
  const rock = strong('night.dusk'), hot = strong('touch.tangerine'), bright = strong('touch.sunflower'), N = 160, R = 40, { X, Z, reach } = VOLCANO, g = new THREE.CylinderGeometry(1, 0, 1, N, R, true);
  paint(g, (at, i, c) => {
    const ring = Math.floor(i / (N + 1)), a = i % (N + 1) / N * Math.PI * 2, r = 3 + ring / R * (reach - 3), x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r, up = clamp((reach - r) / reach * 1.6, 0, 1), far = nearest(x, z).far;
    const stream = Math.abs(Math.sin(a * 3.5 + 0.4 + Math.sin(r / 4) * 0.22)), lava = far > EDGE + 2 && r > VOLCANO.rim ? clamp((0.2 - stream) * 14, 0, 1) * clamp((reach * 0.92 - r) / 6, 0, 1) : 0;
    at.setXYZ(i, x, groundAt(x, z) + 0.04, z);
    c.copy(green).lerp(light, 0.3 + 0.3 * Math.sin(a * 9)).lerp(rock, clamp(up * 2.2 - 0.35 + 0.15 * Math.sin(a * 13 + r), 0, 1)).lerp(deep, 0.12).lerp(hot, r < VOLCANO.rim + 1 ? 0.55 : lava).lerp(bright, lava * 0.35);
  });
  g.computeVertexNormals(); const side = painted ? flat : flat.clone(); side.side = THREE.DoubleSide; add(g, side);
  const lake = paint(new THREE.CircleGeometry(12, 40).rotateX(-Math.PI / 2), (at, i, c) => c.copy(hot).lerp(bright, i % 3 / 2)); add(lake, new THREE.MeshBasicMaterial({ vertexColors: true })).position.set(X, VOLCANO.high - 3.6, Z);
  const smoke = new Parts(); for (let k = 0; k < 8; k++) smoke.add(shapes.sphere(2.6 + k * 0.9, painted ? 24 : 10, painted ? 16 : 7), strong('earth.snow').clone().lerp(strong('outer.coral'), 0.5 - k * 0.05 + k % 2 * 0.08), { x: X + 4 + k * 2.6 + k % 3 * 2, y: 17 + k * 3.8, z: Z - 12 - k * 1.8 });
  add(smoke.build(), painted ? brushed(new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }), { size: 16, strength: 0.7, shade: new THREE.Color(0.72, 0.6, 0.85), light: new THREE.Color(1.15, 1.05, 1), rim: 0.1, ...painted.tint }) : new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
}

/* the road, with a gap over the crater: clay, and dark rock with glowing kerbs on the volcano; on() paints a flat piece of it */
export function paintRoad(on, painted){
  for (let d = 0; d < LAP; d++){
    if (overGap(d + 0.5)) continue;
    const to = Math.min(LAP, d + 1), n = Math.floor(d / 2), p = placeAt(d), hot = out(p.X, p.Z) < VOLCANO.reach * 0.8;
    on(d, to, -HALF, HALF, col(hot ? 'dusk.deep' : painted?.road || 'earth.clay'), 0);
    for (const s of [-1, 1]) on(d, to, s < 0 ? -HALF - 0.7 : HALF - 0.1, s < 0 ? -HALF + 0.1 : HALF + 0.7, strong(n % 2 ? 'earth.snow' : hot ? 'touch.tangerine' : painted ? 'touch.cherry' : 'touch.mint'), 0.06);
    if (n % 4 < 2) on(d, to, -0.12, 0.12, strong('ui.gold'), 0.04);
  }
}

/* what stands beside and over the road, in `count` stretches of the lap: a list of Parts */
export function sceneryOf(geo, count, painted){
  const rand = rng(11), parts = Array.from({ length: count }, () => new Parts()), taken = [[RIBS * LAP + 40, 12.5], [EGGS * LAP, 13]].concat(painted ? GUIDES : []).map(([d, x]) => ({ ...placeAt(d, x), r: 6 })), part = (d) => parts[Math.floor(((d / LAP) % 1 + 1) % 1 * count)];
  THINGS.forEach(([list, many, x0, x1, room]) => {
    for (let k = 0, tries = 0; k < many && tries < many * 14; tries++){
      const d = rand() * LAP, p = placeAt(d, (rand() < 0.5 ? -1 : 1) * lerp(x0, x1, rand() ** 1.4)), [slot, size] = list[Math.floor(rand() * list.length)], g = geo[slot], s = size * (0.85 + rand() * 0.3); if (!g) break;
      g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox, r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 * s, by = nearest(p.X, p.Z);
      if (by.far < EDGE + Math.min(r, 7) + 0.8 || sea(p.X, p.Z) > 0.1 || out(p.X, p.Z) < VOLCANO.reach * 0.7 || taken.some(q => Math.hypot(q.X - p.X, q.Z - p.Z) < (q.r + r) * room)) continue;
      taken.push({ X: p.X, Z: p.Z, r }); k++;
      part(d).append(g, { x: p.X, y: groundAt(p.X, p.Z) - 0.1, z: p.Z, ry: p.turn + (rand() - 0.5) * 1.2, sx: s, sy: s, sz: s });
    }
  });
  /* through the ribs of a dinosaur, a backbone over the road and its skull at the end */
  const bone = strong('outer.stalk').clone().lerp(strong('earth.snow'), 0.5), moss = strong('touch.mint'), bark = strong('earth.bark'), jaw = RIBS * LAP;
  for (let k = 0; k < 9; k++){ const d = jaw + k * 4, p = placeAt(d), R = 10 - Math.abs(k - 4) * 0.22, o = { x: p.X, z: p.Z, ry: p.turn };
    part(d).add(shapes.torus(R, 0.42, 7, 22, Math.PI * 1.1), bone, { ...o, y: p.Y - 0.4, rz: -Math.PI * 0.05 }).add(shapes.sphere(1, 10, 7), bone, { ...o, y: p.Y + R - 0.2, sx: 0.8, sy: 0.75, sz: 1.9 }).add(shapes.cone(0.42, 1.5, 7), bone, { ...o, y: p.Y + R + 1 }); }
  { const d = jaw + 40, p = placeAt(d, 12.5), s = Math.sin(p.turn), q = Math.cos(p.turn), o = (x, y, z) => ({ x: p.X + x * q + z * s, y: p.Y + y, z: p.Z - x * s + z * q, ry: p.turn }), eye = strong('shade.ink');
    part(d).add(shapes.sphere(1, 16, 12), bone, { ...o(0, 2.6, 0), sx: 2, sy: 1.9, sz: 2.1 }).add(shapes.rbox(2.6, 1.3, 3, 0.5, 3), bone, o(0, 2, 2.4)).add(shapes.rbox(2.3, 0.6, 2.8, 0.25, 3), bone, o(0, 0.7, 2.1));
    for (const e of [-1, 1]){ part(d).add(shapes.sphere(0.55, 12, 8), eye, o(e * 1.1, 3.2, 1.5)).add(shapes.sphere(0.16, 8, 6), eye, o(e * 0.4, 2.5, 3.85)); for (let z = 0; z < 4; z++) part(d).add(shapes.cone(0.2, 0.55, 6), strong('earth.snow'), { ...o(e * 0.98, 1.2, 1.7 + z * 0.62), rx: Math.PI }); } }
  /* a nest of eggs on the inside of a bend, as big as a kart */
  for (let k = 0; k < 7; k++){ const d = EGGS * LAP + (k % 4) * 3.2 - 5, p = placeAt(d, 11 + (k >> 2) * 3), s = 1 + k % 3 * 0.25, y = groundAt(p.X, p.Z), c = strong(['earth.snow', 'touch.lagoon', 'outer.coral'][k % 3]);
    part(d).add(shapes.sphere(1, 14, 10), c, { x: p.X, y: y + s * 1.1, z: p.Z, sx: s, sy: s * 1.35, sz: s }).add(shapes.torus(s * 1.25, 0.4, 6, 14), bark, { x: p.X, y: y + 0.3, z: p.Z, rx: Math.PI / 2 });
    for (let q = 0; q < 7; q++){ const a = q * 2.4, h = q / 7 * 1.6 - 0.6, w = Math.sqrt(1 - h * h * 0.8); part(d).add(shapes.sphere(0.2, 8, 6), moss, { x: p.X + Math.cos(a) * w * s * 0.96, y: y + s * (1.1 + h * 1.25), z: p.Z + Math.sin(a) * w * s * 0.96 }); } }
  /* a hollow log right over the road, with moss and mushrooms of light on it */
  for (let k = 0; k < 6; k++){ const d = LOG * LAP + k * 3, p = placeAt(d), o = { x: p.X, y: p.Y - 0.6, z: p.Z, ry: p.turn }, R = 9.6;
    part(d).add(shapes.torus(R, 0.85, 7, 24, Math.PI), strong('earth.bark').clone().lerp(strong('earth.sand'), 0.35), { ...o, sz: 2.1 });      /* (light wood: in its own shade dark bark was a black wall) */
    for (const a of [0.7, 1.2, 1.75, 2.3]) part(d).add(shapes.sphere(1, 9, 6), moss, { x: p.X + Math.cos(a + k * 0.1) * (R + 0.6) * Math.cos(p.turn), y: p.Y - 0.6 + Math.sin(a + k * 0.1) * (R + 0.6), z: p.Z - Math.cos(a + k * 0.1) * (R + 0.6) * Math.sin(p.turn), sx: 1.5, sy: 0.6, sz: 1.5 }); }
  return parts.filter(p => p.list.length);
}
