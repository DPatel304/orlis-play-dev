/* Turbo Cubo's level: one lap through four lands (mushroom grove, dinosaur jungle, beach, block town), each with its own ground, road and things beside it, and what stands far off behind them all:
   mountains and a volcano, the sea, islands in the air, balloons. Made once; what is near the road goes into the stretch of the lap it stands on, so a view draws only what it can see. */
import * as THREE from 'three';
import { col, Parts, shapes, strong } from '../../../kit/3d.js';
import { clamp, lerp } from '../../../kit/index.js';
import { EDGE, HALF, LAP, nearest, placeAt, ROAD } from './track.js';

export const RAINBOW = ['touch.cherry', 'touch.tangerine', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'touch.grape'];
/* a land: where on the lap it starts (it ends where the next begins), its ground (middle, light, deep), road and kerbs, and its things: [[model, size]...], how many, how far from the road (from, to), and how much room each wants */
export const LANDS = [
  { name: 'grove', from: 0.88, ground: ['outer.mint', 'outer.stalk', 'outer.teal'], road: ['dusk.deep'], kerbs: ['toy.yellow', 'toy.purple'], things: [[[['pterry-mushroom-coral', 1.5], ['pterry-mushroom-teal', 1.6]], 5, 16, 34, 1.3], [[['pterry-mushroom-coral', 0.6], ['pterry-mushroom-teal', 0.6]], 9, 11, 40, 1.2], [[['pterry-mushroom-teal', 0.22], ['pterry-mushroom-coral', 0.2], ['pterry-bush', 0.6]], 14, 9, 16, 1.5]] },
  { name: 'jungle', from: 0.17, ground: ['touch.mint', 'outer.stalk', 'thing.teal'], road: ['earth.clay'], kerbs: ['earth.snow', 'touch.mint'], things: [[[['pterry-longneck-far', 1.1]], 3, 20, 34, 1], [[['pterry-trike-far', 0.62]], 4, 13, 22, 1.1], [[['pterry-tree-round', 0.8], ['pterry-tree-tall', 0.9]], 20, 13, 50, 0.9], [[['pterry-bush', 0.8], ['summer-rock', 2]], 12, 9, 16, 1.4]] },
  { name: 'beach', from: 0.42, ground: ['summer.sand', 'earth.snow', 'summer.sandWet'], road: ['earth.path', 'earth.sand'], kerbs: ['touch.cherry', 'earth.snow'], things: [[[['summer-sandcastle', 3.4]], 2, 14, 18, 1], [[['summer-palm', 3.6]], 9, 11, 22, 1], [[['summer-umbrella', 1.5], ['summer-stall', 2]], 7, 10, 16, 1.2], [[['summer-crab', 1.5], ['summer-shell', 2], ['summer-rock', 2.4]], 9, 9, 13, 1.4]] },
  { name: 'town', from: 0.67, ground: ['touch.skyBlue', 'sky.bright', 'toy.purple'], road: ['dusk.deep'], kerbs: RAINBOW, things: [[[['base-drum', 5], ['base-present', 4], ['base-star', 4]], 8, 12, 24, 1.3], [[['pterry-bush', 0.6], ['base-star', 1.4]], 8, 9, 13, 1.5]] }
];
const END = (n) => LANDS[(n + 1) % LANDS.length].from;
/* (the first land runs over the start line: whatever is not in one of the others) */
export function landAt(d){ const at = ((d / LAP) % 1 + 1) % 1; return at >= LANDS[0].from ? LANDS[0] : LANDS.slice(1).findLast(l => at >= l.from) || LANDS[0]; }
const spot = (n, u) => ((LANDS[n].from + u * ((END(n) - LANDS[n].from + 1) % 1)) % 1) * LAP;

/* the sky and its light: from the top down to the horizon, how far off the mountains look, and the sunlight's colour and strength */
export const SKIES = {
  day: { sky: ['touch.skyBlue', 'sky.bright', 'sky.horizon'], peaks: 'dusk.high', sun: 1, hemi: 1, orb: 'ui.gold' },
  sunset: { sky: ['toy.purple', 'outer.coral', 'earth.peach'], peaks: 'night.dusk', sun: 0.95, hemi: 0.85, tint: 'earth.peach', orb: 'touch.sunflower' },
  night: { sky: ['night.sky', 'night.shade', 'toy.purple'], peaks: 'night.farHills', sun: 0.4, hemi: 0.6, tint: 'dusk.high', orb: 'earth.snow', stars: true }
};

const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const paint = (g, f) => { const at = g.attributes.position, c = new THREE.Color(), a = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++){ f(at, i, c); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
/* is a place in the sea? north of the beach (0 no, 1 well out) */
const sea = (x, z) => clamp((-z - 84 - 5 * Math.sin(x / 17)) / 14, 0, 1);
/* how high the ground is: as high as the road beside it, rolling further off, and down under the sea */
function groundAt(x, z){
  const { far, Y } = nearest(x, z), off = clamp((far - EDGE - 3) / 25, 0, 1);
  return lerp(lerp(Y - 0.35, Math.max(0, Math.sin(x / 21) * Math.cos(z / 17) * 3 + 1), off), -4, sea(x, z) * clamp((far - EDGE - 2) / 8, 0, 1));
}

/* the sky, the ground, the sea and all that is far off. Returns what moves: the balloons and clouds, going round slowly */
export function buildLand(world, scene, lights, flat, mood){
  const S = SKIES[mood], [top, mid, low] = S.sky.map(strong), rand = rng(5), far = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, flatShading: true });
  scene.background = low.clone(); scene.fog = new THREE.Fog(low.clone(), 60, 420);
  lights.sun.intensity *= S.sun; lights.hemi.intensity *= S.hemi; if (S.tint) for (const l of [lights.sun, lights.hemi]) l.color.lerp(strong(S.tint), 0.55);
  const dome = paint(new THREE.SphereGeometry(620, 32, 40), (at, i, c) => { const h = clamp(at.getY(i) / 620 * 2.4, 0, 1); c.copy(h < 0.3 ? low : mid).lerp(h < 0.3 ? mid : top, h < 0.3 ? h / 0.3 : (h - 0.3) / 0.7); });
  const add = (g, m, order = 0) => { const o = new THREE.Mesh(g, m); o.renderOrder = order; world.add(o); return o; };
  add(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }), -9);
  /* each corner of the ground takes its colour from the lands around it, the nearer the more; wide soft swells of light and shade */
  const near = ROAD.filter((_, i) => i % 6 === 0).map((r, i) => [r.X, r.Z, LANDS.indexOf(landAt(i * 6))]), grounds = LANDS.map(l => l.ground.map(n => col(n))), c2 = new THREE.Color();
  const ground = paint(new THREE.PlaneGeometry(440, 440, 88, 88).rotateX(-Math.PI / 2), (at, i, c) => {
    const x = at.getX(i), z = at.getZ(i), f = Math.sin(z / 13 + 1.4 * Math.sin(x / 19)) * 0.6 + Math.sin(x / 16 - z / 23) * 0.4, w = LANDS.map(() => 0);
    for (const [X, Z, n] of near) w[n] += 1 / ((X - x) ** 2 + (Z - z) ** 2 + 60) ** 2;
    const all = w.reduce((a, b) => a + b, 0); c.setRGB(0, 0, 0); at.setY(i, groundAt(x, z));
    grounds.forEach(([m, l, d], n) => { c2.copy(m).lerp(f > 0 ? l : d, Math.abs(f) * 0.5).multiplyScalar(w[n] / all); c.add(c2); });
  });
  ground.computeVertexNormals(); add(ground, flat);
  add(new THREE.CircleGeometry(610, 48).rotateX(-Math.PI / 2).translate(0, -0.9, 0), new THREE.MeshLambertMaterial({ color: strong('sea.sunlit') }));
  /* the mountains, blue with distance and white on top, all round but over the sea; a volcano behind the jungle; green hills in front */
  const P = new Parts(), hills = new Parts(), peak = strong(S.peaks), snow = strong('earth.snow').clone().lerp(peak, 0.15);
  const angle = (k, n) => -Math.PI * 0.32 + (k + 0.5) / n * Math.PI * 1.64;                          /* (the sea is at -PI / 2) */
  const at = (a, r) => ({ x: Math.cos(a) * r, z: Math.sin(a) * r });
  for (let k = 0; k < 22; k++){ const a = angle(k, 22) + (rand() - 0.5) * 0.08, h = 60 + rand() * 75, r = h * (0.62 + rand() * 0.2), o = at(a, 330 + (k % 3) * 40), ry = rand() * 6;
    P.add(new THREE.ConeGeometry(r, h, 7), peak.clone().lerp(low, 0.12 + (k % 3) * 0.16), { ...o, y: h / 2 - 6, ry }).add(new THREE.ConeGeometry(r * 0.33, h * 0.33, 7), snow, { ...o, y: h * 0.838 - 5.4, ry }); }
  const v = at(Math.PI * 1.02, 300), rock = strong('night.dusk');
  P.add(new THREE.CylinderGeometry(20, 88, 96, 11), rock, { ...v, y: 42 }).add(new THREE.CylinderGeometry(17, 21, 5, 11), strong('touch.tangerine'), { ...v, y: 91 });
  for (const [a, h] of [[0.5, 56], [1.3, 34], [2.1, 48], [3, 30]]) P.add(new THREE.CylinderGeometry(21, 21 + h * 0.71, h, 2, 1, true, a, 0.24), strong('touch.tangerine'), { ...v, y: 90.5 - h / 2 });
  for (let k = 0; k < 7; k++) P.add(shapes.sphere(9 + k * 2.4, 10, 7), strong('earth.snow').clone().lerp(low, 0.3), { x: v.x + k * 7, z: v.z + k * 5, y: 104 + k * 10 });
  for (let k = 0; k < 24; k++){ const a = angle(k, 24), r = 185 + rand() * 35; hills.add(shapes.sphere(1, 14, 7), strong(['thing.teal', 'touch.mint', 'outer.teal'][k % 3]).clone().lerp(low, 0.2), { ...at(a, r), y: -4, sx: 30 + rand() * 25, sz: 30, sy: 14 + rand() * 18 }); }
  /* out at sea: little islands; in the air: islands with a waterfall */
  for (const [a, r, s] of [[-1.9, 240, 22], [-1.45, 300, 34], [-1.15, 210, 14]]) hills.add(shapes.sphere(1, 14, 8), strong('summer.sand'), { ...at(a, r), y: -3, sx: s * 1.4, sy: s * 0.3, sz: s }).add(shapes.sphere(1, 14, 8), strong('touch.mint').clone().lerp(low, 0.15), { ...at(a, r), y: 0, sx: s, sy: s * 0.62, sz: s * 0.75 });
  for (const [a, r, y, s] of [[2.5, 215, 44, 17], [0.35, 225, 50, 20], [1.5, 220, 42, 15], [-2.3, 230, 48, 19], [-0.75, 225, 40, 15], [3.75, 215, 52, 13]]){
    const o = at(a, r), turn = -a - Math.PI / 2;
    P.add(new THREE.ConeGeometry(s, s * 1.5, 8), rock.clone().lerp(low, 0.25), { ...o, y: y - s * 0.75, rx: Math.PI, ry: a }).add(new THREE.CylinderGeometry(s * 1.04, s, s * 0.22, 8), strong('touch.mint'), { ...o, y: y + s * 0.08, ry: -a });
    P.add(shapes.box(s * 0.34, s * 1.9, s * 0.12), strong('sky.bright'), { x: o.x + Math.sin(turn) * s * 0.98, z: o.z + Math.cos(turn) * s * 0.98, y: y - s * 0.78, ry: turn });
    [[-0.4, 0.55], [0.35, 0.8], [0.05, 0.42]].forEach(([q, h], i) => P.add(shapes.cyl(s * 0.05, s * 0.07, s * h, 7), strong('outer.stalk'), { x: o.x + q * s, z: o.z + q * s * 0.5, y: y + s * (0.18 + h / 2) }).add(shapes.sphere(s * 0.26, 10, 6), strong(i % 2 ? 'outer.coral' : 'touch.cherry'), { x: o.x + q * s, z: o.z + q * s * 0.5, y: y + s * (0.18 + h), sy: 0.55 }));
  }
  add(P.build(), far); add(hills.build(), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }));
  /* the sun or the moon, and the stars */
  const orb = new Parts().add(new THREE.CircleGeometry(26, 40), strong(S.orb).clone().lerp(strong('earth.snow'), 0.35), {}); add(orb.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), -8).position.set(-330, 190, -400); world.children.at(-1).lookAt(0, 0, 0);
  if (S.stars){ const p = []; for (let k = 0; k < 260; k++){ const a = rand() * 6.283, e = 0.12 + rand() * 1.1; p.push(Math.cos(a) * Math.cos(e) * 560, Math.sin(e) * 560, Math.sin(a) * Math.cos(e) * 560); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); world.add(new THREE.Points(g, new THREE.PointsMaterial({ color: strong('night.star'), size: 3.4, sizeAttenuation: false, fog: false }))); }
  /* balloons, striped, in a ring that turns */
  const air = new Parts();
  for (let k = 0; k < 9; k++){ const a = k * 0.698 + (k % 2) * 0.2, o = { ...at(a, 118 + (k * 37) % 60), y: 34 + (k * 23) % 30 }, s = 6 + k % 3 * 1.6;
    for (let q = 0; q < 8; q++) air.add(new THREE.SphereGeometry(s, 3, 12, q * Math.PI / 4, Math.PI / 4), strong(q % 2 ? 'earth.snow' : RAINBOW[(k * 5) % 6]), { ...o, sy: 1.12 });
    air.add(shapes.cyl(s * 0.42, s * 0.2, s * 0.6, 12), strong(RAINBOW[(k * 5) % 6]), { ...o, y: o.y - s * 1.12 }).add(shapes.rbox(s * 0.45, s * 0.36, s * 0.45, 0.2, 2), strong('earth.bark'), { ...o, y: o.y - s * 1.85 }); }
  return add(air.build(), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }));
}

/* the road: each land's own colours (planks on the beach), kerbs and middle line; on() paints a flat piece of it */
export function paintRoad(on){
  for (let d = 0; d < LAP; d += 2){
    const to = Math.min(LAP, d + 2), n = d / 2, l = landAt(d);
    on(d, to, -HALF, HALF, col(l.road[n % l.road.length]), 0);
    for (const s of [-1, 1]) on(d, to, s < 0 ? -HALF - 0.7 : HALF - 0.1, s < 0 ? -HALF + 0.1 : HALF + 0.7, strong(l.kerbs[n % l.kerbs.length]), 0.06);
    if (n % 4 < 2) on(d, to, -0.12, 0.12, strong('ui.gold'), 0.04);
  }
}

/* what stands beside and over the road, in `count` stretches of the lap: a list of Parts */
export function sceneryOf(geo, count){
  const rand = rng(11), parts = Array.from({ length: count }, () => new Parts()), taken = [], part = (d) => parts[Math.floor(((d / LAP) % 1 + 1) % 1 * count)];
  LANDS.forEach((land, n) => land.things.forEach(([list, many, x0, x1, room]) => {
    for (let k = 0, tries = 0; k < many && tries < many * 14; tries++){
      const d = spot(n, 0.04 + rand() * 0.92), p = placeAt(d, (rand() < 0.5 ? -1 : 1) * lerp(x0, x1, rand() ** 1.4)), [slot, size] = list[Math.floor(rand() * list.length)], g = geo[slot], s = size * (0.85 + rand() * 0.3); if (!g) break;
      g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox, r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 * s, by = nearest(p.X, p.Z);
      if (by.far < EDGE + Math.min(r, 7) + 0.8 || sea(p.X, p.Z) > 0.1 || taken.some(q => Math.hypot(q.X - p.X, q.Z - p.Z) < (q.r + r) * room)) continue;
      taken.push({ X: p.X, Z: p.Z, r }); k++;
      part(d).append(g, { x: p.X, y: groundAt(p.X, p.Z) - 0.1, z: p.Z, ry: p.turn + (rand() - 0.5) * 1.2, sx: s, sy: s, sz: s });
    }
  }));
  /* the jungle: through the ribs of a dinosaur, a backbone over the road and its skull at the end */
  const bone = strong('outer.stalk').clone().lerp(strong('earth.snow'), 0.5), J = LANDS.findIndex(l => l.name === 'jungle'), T = LANDS.findIndex(l => l.name === 'town');
  for (let k = 0; k < 9; k++){ const d = spot(J, 0.42) + k * 4, p = placeAt(d), R = 8.6 - Math.abs(k - 4) * 0.22, o = { x: p.X, z: p.Z, ry: p.turn };
    part(d).add(shapes.torus(R, 0.42, 7, 22, Math.PI * 1.1), bone, { ...o, y: p.Y - 0.4, rz: -Math.PI * 0.05 }).add(shapes.sphere(1, 10, 7), bone, { ...o, y: p.Y + R - 0.2, sx: 0.8, sy: 0.75, sz: 1.9 }).add(shapes.cone(0.42, 1.5, 7), bone, { ...o, y: p.Y + R + 1 }); }
  { const d = spot(J, 0.42) + 40, p = placeAt(d, 10.5), s = Math.sin(p.turn), q = Math.cos(p.turn), o = (x, y, z) => ({ x: p.X + x * q + z * s, y: p.Y + y, z: p.Z - x * s + z * q, ry: p.turn }), eye = strong('shade.ink');
    part(d).add(shapes.sphere(1, 16, 12), bone, { ...o(0, 2.6, 0), sx: 2, sy: 1.9, sz: 2.1 }).add(shapes.rbox(2.6, 1.3, 3, 0.5, 3), bone, o(0, 2, 2.4)).add(shapes.rbox(2.3, 0.6, 2.8, 0.25, 3), bone, o(0, 0.7, 2.1));
    for (const e of [-1, 1]){ part(d).add(shapes.sphere(0.55, 12, 8), eye, o(e * 1.1, 3.2, 1.5)).add(shapes.sphere(0.16, 8, 6), eye, o(e * 0.4, 2.5, 3.85)); for (let z = 0; z < 4; z++) part(d).add(shapes.cone(0.2, 0.55, 6), strong('earth.snow'), { ...o(e * 0.98, 1.2, 1.7 + z * 0.62), rx: Math.PI }); } }
  /* the town: towers of toy blocks on both sides, and gates of them over the road */
  const block = (d, x, up, s, c, turn = 0) => { const p = placeAt(d, x); part(d).add(shapes.rbox(s, s, s, s * 0.08, 1), strong(RAINBOW[c % 6]), { x: p.X, y: p.Y + up, z: p.Z, ry: p.turn + turn }); };
  for (let k = 0; k < 6; k++){ const d = spot(T, 0.24) + k * 9; for (const s of [-1, 1]) for (let h = 0; h < 4; h++) block(d, s * 9.7, 0.9 + h * 1.8, 1.8, k + h); for (let q = 0; q < 12; q++) block(d, (q - 5.5) * 1.77, 8.1, 1.8, k + q); }
  for (let k = 0; k < 26; k++){ const d = spot(T, 0.06 + rand() * 0.86), x = (k % 2 ? -1 : 1) * (15 + rand() * 20), p = placeAt(d, x), s = 3 + rand() * 2.2, high = 1 + Math.floor(rand() * 5); if (nearest(p.X, p.Z).far < EDGE + s + 2 || taken.some(q => Math.hypot(q.X - p.X, q.Z - p.Z) < q.r + s)) continue; taken.push({ X: p.X, Z: p.Z, r: s * 0.7 }); const y = groundAt(p.X, p.Z) - p.Y; for (let h = 0; h < high; h++) block(d, x, y + s * (h + 0.45), s, k + h, (rand() - 0.5) * 0.5); }
  return parts.filter(p => p.list.length);
}
