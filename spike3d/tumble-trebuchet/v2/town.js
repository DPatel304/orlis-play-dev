/* ---------- the town: a domino machine. Nothing is woken by the landing; things wake only when something moving hits them ---------- */
const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) });
world.allowSleep = true; world.broadphase = new CANNON.SAPBroadphase(world); world.solver.iterations = 10;
world.defaultContactMaterial.friction = 0.6; world.defaultContactMaterial.restitution = 0.12;
world.addBody(new CANNON.Body({ mass: 0, shape: new CANNON.Plane(), quaternion: new CANNON.Quaternion().setFromEuler(-Math.PI / 2, 0, 0) }));
const bodies = [], buildings = [];
let curB = null;
const piece = (geoBuild, shape, mass, x, y, z, ry = 0) => {
  const m = mesh(geoBuild); const b = new CANNON.Body({ mass, shape, position: new CANNON.Vec3(x, y, z) });
  b.quaternion.setFromEuler(0, ry, 0); b.sleepSpeedLimit = 0.35; b.sleepTimeLimit = 0.5; b.allowSleep = true;
  world.addBody(b); b.sleep(); const o = { m, b, bld: curB, moved: false }; bodies.push(o); if (curB) curB.parts.push(o);
  m.position.copy(b.position); m.quaternion.copy(b.quaternion); return b;
};
const DENS = 0.45;
const boxPiece = (w, h, d, c, x, y, z, deco, ry = 0) => piece((p) => { R(p, w, h, d, c, {}, Math.min(0.25, Math.min(w, h, d) * 0.15)); if (deco) deco(p, w, h, d); }, new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)), w * h * d * DENS, x, y, z, ry);
const icing = (p, w, h, d) => { R(p, w * 1.04, h * 0.12, d * 1.04, 'earth.snow', { y: h * 0.47 }, 0.08); for (let k = 0; k < 4; k++) S(p, Math.min(w, d) * 0.08, 'earth.snow', { x: (k / 3 - 0.5) * w * 0.8, y: h * 0.38, z: -d * 0.52 }); };
const windows = (c) => (p, w, h, d) => { for (const sx of [-0.25, 0.25]) R(p, w * 0.22, h * 0.36, 0.08, c, { x: sx * w, y: 0.02, z: -d / 2 - 0.02 }, 0.05); };
const sprinkTop = (p, w, h, d) => { for (let k = 0; k < 6; k++) R(p, 0.12, 0.12, 0.45, ['thing.scarlet', 'thing.teal', 'ui.gold'][k % 3], { x: (rnd() - 0.5) * w * 0.8, y: h / 2 + 0.05, z: (rnd() - 0.5) * d * 0.8, ry: rnd() * 3 }, 0.04); };
const KINDS = [
  (x, z) => { let y = 0; for (let j = 0; j < 3; j++){ const w = 5 - j * 0.9, h = 2.4; boxPiece(w, h, w, j % 2 ? 'zone.bookRose' : 'zone.cream', x, y + h / 2, z, icing); y += h; } piece((p) => S(p, 0.7, 'thing.scarlet', {}), new CANNON.Sphere(0.7), 1, x, y + 0.7, z); return y; },     /* layer cake */
  (x, z) => { for (let j = 0; j < 4; j++) boxPiece(4.2, 2.6, 4.2, 'earth.clay', x, 1.3 + j * 2.6, z, j === 3 ? icing : windows(j % 2 ? 'thing.teal' : 'thing.scarlet')); return 10.4; },                       /* gingerbread tower */
  (x, z) => { for (let j = 0; j < 5; j++) boxPiece(1.8, 2.2, 1.8, j % 2 ? 'earth.snow' : 'thing.scarlet', x, 1.1 + j * 2.2, z); return 11; },                                                           /* candy-cane pillar */
  (x, z) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) boxPiece(2.3, 1.6, 4.6, 'thing.cocoa', x + (i - 0.5) * 2.35, 0.8 + j * 1.6, z, (p, w, h, d) => R(p, w * 0.8, h * 0.15, d * 0.85, col('thing.cocoa', 'light'), { y: h * 0.5 }, 0.05)); return 4.8; },   /* chocolate block */
  (x, z) => { for (let j = 0; j < 6; j++) boxPiece(3.4, 1.4, 3.4, ['thing.teal', 'earth.snow'][j % 2], x, 0.7 + j * 1.4, z, j === 5 ? icing : null); return 8.4; },                                          /* mint tower */
  (x, z) => { for (let j = 0; j < 4; j++) boxPiece(3.6, 1.8, 3.6, 'earth.peach', x, 0.9 + j * 1.8, z, windows('thing.orange')); piece((p) => CO(p, 2.4, 2.4, 'thing.scarlet', {}), new CANNON.Sphere(1.2), 1.5, x, 8.3, z); return 9.5; }, /* peach shop, gumdrop roof */
  (x, z) => { for (let j = 0; j < 8; j++) piece((p) => { CY(p, 1.5, 1.5, 0.55, ['dusk.rose', 'thing.teal', 'ui.gold', 'zone.bookSage'][j % 4], { y: 0.3 }); CY(p, 1.35, 1.35, 0.35, 'zone.cream', { y: -0.1 }); }, new CANNON.Box(new CANNON.Vec3(1.2, 0.48, 1.2)), 1.2, x, 0.5 + j * 0.97, z); return 7.8; },  /* macaron stack */
  (x, z) => { boxPiece(3.2, 5, 3.2, 'zone.cream', x, 2.5, z, windows('thing.scarlet')); for (let j = 0; j < 3; j++) piece((p) => S(p, 1.6, ['dusk.rose', 'zone.bookSage', 'earth.snow'][j], {}), new CANNON.Sphere(1.6), 2, x, 6.6 + j * 3.1, z); return 14; }, /* ice-cream tower */
  (x, z) => { for (let j = 0; j < 5; j++) boxPiece(5.6, 1.2, 1.0, j % 2 ? 'earth.sand' : 'zone.bookRose', x, 0.6 + j * 1.2, z, sprinkTop); for (let j = 0; j < 5; j++) boxPiece(1.0, 1.2, 5.6, j % 2 ? 'zone.bookRose' : 'earth.sand', x + 3.3, 0.6 + j * 1.2, z + 2.3); return 6; }, /* wafer walls */
];
/* the chain: domino lines (chocolate and wafer bars) that snake through the town between the set pieces */
const path = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
const LINES = {
  A: path([[0, 311], [0, 318], [-6, 326], [-18, 334], [-30, 342], [-38, 353]]),
  B: path([[-42, 370], [-40, 382], [-28, 392], [-10, 396], [4, 404], [8, 413]]),
  C: path([[-56, 362], [-66, 374], [-70, 392], [-62, 412], [-46, 428], [-30, 442], [-18, 454], [-9, 461]]),
};
const SET = { V1: [-41, 358], ROCKET: [10, 420], V2: [52, 456], GOLD: [0, 466], LAND: [0, 297] };
const lineDots = [], DOM = [];
for (const [k, c] of Object.entries(LINES)){
  const n = Math.floor(c.getLength() / 2.7), pts = c.getSpacedPoints(n);
  pts.forEach((q, i) => { if (i === pts.length - 1) return; const nx = pts[i + 1], ry = Math.atan2(nx.x - q.x, nx.z - q.z);
    const wide = k === 'A' ? Math.max(2.6, 9 - i * 1.1) : 2.6, h = k === 'A' ? Math.min(4.4, 2.6 + i * 0.3) : 4.4;
    curB = null;
    piece((p) => { R(p, wide, h, 0.5, i % 2 ? 'thing.cocoa' : 'zone.bookRose', {}, 0.12); R(p, wide * 0.84, h * 0.12, 0.54, 'earth.snow', { y: h * 0.2 }, 0.05); R(p, wide * 0.84, h * 0.12, 0.54, 'earth.snow', { y: -h * 0.2 }, 0.05); },
      new CANNON.Box(new CANNON.Vec3(wide / 2, h / 2, 0.25)), wide * h * 0.5 * 0.4, q.x, h / 2, q.z, ry); { const o = bodies.at(-1), b = o.b; o.line = k; b.type = CANNON.Body.KINEMATIC; b.mass = 0; b.updateMassProperties(); b.collisionFilterGroup = 2; b.collisionFilterMask = 0xffff & ~2; b.wakeUp(); b.allowSleep = false;
      const f = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)); DOM.push({ o, P: new THREE.Vector3(q.x, 0, q.z).addScaledVector(f, 0.25), ry, h, th: 0, w: 0, state: 0, line: k, idx: i, gap: 2.7 }); }
    lineDots.push([q.x, q.z]); });
}
/* the set pieces (static until they go off) */
const volcano = (x, z, s) => { const m = mesh((p) => { CY(p, 2.2 * s, 7 * s, 8 * s, 'thing.cocoa', { y: 4 * s }); CY(p, 2.4 * s, 3.4 * s, 1.6 * s, 'zone.bookRose', { y: 7.4 * s }); for (let k = 0; k < 6; k++){ const a = k / 6 * TAU; S(p, 0.9 * s, 'zone.bookRose', { x: Math.cos(a) * 3 * s, y: 6.4 * s, z: Math.sin(a) * 3 * s, sy: 1.6 }); } CY(p, 2.1 * s, 2.1 * s, 0.3 * s, 'thing.orange', { y: 8.2 * s }); for (let k = 0; k < 10; k++){ const a = rnd() * TAU, r = 3 + rnd() * 3; S(p, 0.35 * s, ['thing.scarlet', 'ui.gold', 'thing.teal'][k % 3], { x: Math.cos(a) * r * s, y: (8 - r * 1.1) * s, z: Math.sin(a) * r * s }); } }, { pos: [x, 0, z] });
  const b = new CANNON.Body({ mass: 0, shape: new CANNON.Cylinder(3 * s, 6.5 * s, 8 * s, 12), position: new CANNON.Vec3(x, 4 * s, z) }); world.addBody(b); return { m, b, x, z, s, gone: false }; };
const V1 = volcano(SET.V1[0], SET.V1[1], 1.0), V2 = volcano(SET.V2[0], SET.V2[1], 1.5);
const rocket = { m: mesh((p) => { CY(p, 1.3, 1.3, 6, 'thing.teal', { y: 3 }); CY(p, 1.32, 1.32, 2, 'thing.scarlet', { y: 3 }); CY(p, 0.6, 1.3, 1.6, 'thing.teal', { y: 6.8 }); CY(p, 0.55, 0.55, 0.8, 'thing.scarlet', { y: 7.9 }); S(p, 0.4, 'earth.snow', { y: 2.4, z: -1.33 }); }, { pos: [SET.ROCKET[0], 0, SET.ROCKET[1]] }), on: -1, done: false, b: null };
rocket.b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(1.3, 4, 1.3)), position: new CANNON.Vec3(SET.ROCKET[0], 4, SET.ROCKET[1]) }); world.addBody(rocket.b);
/* the golden cupcake castle: the last thing to go */
curB = { x: SET.GOLD[0], z: SET.GOLD[1], h: 16, parts: [], hit: false, big: true };
buildings.push(curB);
for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) for (let j = 0; j < 4; j++) boxPiece(2.2, 2.4, 2.2, j % 2 ? 'ui.gold' : 'zone.cream', SET.GOLD[0] + dx, 1.2 + j * 2.4, SET.GOLD[1] + dz, j === 3 ? icing : null);
const gold = piece((p) => { CY(p, 2.6, 2.0, 3.2, 'ui.gold', {}); S(p, 2.6, 'zone.cream', { y: 1.9, sy: 0.7 }); S(p, 0.7, 'thing.scarlet', { y: 3.4 }); }, new CANNON.Box(new CANNON.Vec3(2.6, 1.6, 2.6)), 8, SET.GOLD[0], 1.6, SET.GOLD[1]);
/* the buildings fill the town, kept clear of the domino lines and the set pieces */
const clear = (x, z) => {
  if (Math.hypot(x - SET.LAND[0], z - SET.LAND[1]) < 16) return false;
  for (const [k, [sx, sz]] of Object.entries(SET)) if (Math.hypot(x - sx, z - sz) < (k === 'V2' ? 13 : k === 'GOLD' ? 10 : 8)) return false;
  for (const [dx, dz] of lineDots) if (Math.hypot(x - dx, z - dz) < 5.2) return false;
  return true;
};
for (let z = TOWN.z0 + 4; z <= TOWN.z1; z += 11) for (let x = -TOWN.x; x <= TOWN.x; x += 11){
  const jx = x + (rnd() - 0.5) * 2.5, jz = z + (rnd() - 0.5) * 2.5;
  if (!clear(jx, jz)) continue;
  /* the street just past the landing (where the jawbreaker rolls on) stays busy: small shops */
  curB = { x: jx, z: jz, h: 0, parts: [], hit: false };
  curB.h = KINDS[Math.floor(rnd() * KINDS.length)](jx, jz); buildings.push(curB);
}
/* the first thing the jawbreaker meets: a little gingerbread shop at the end of the plaza, just in front of the first dominoes */
curB = { x: 0, z: 305, h: 5, parts: [], hit: false }; buildings.push(curB);
for (let j = 0; j < 2; j++) for (let i = -1; i <= 1; i++) boxPiece(2, 2, 2, j ? 'earth.peach' : 'earth.clay', i * 2.05, 1 + j * 2, 305, windows('thing.teal'));
piece((p) => CO(p, 3.6, 2.4, 'thing.scarlet', {}), new CANNON.Sphere(1.4), 1, 0, 5.4, 305);
curB = null;
/* gumball machines: anything that bumps one makes it pop, spraying gumballs and shoving its neighbours, so the crash keeps travelling through the town */
const poppers = [];
for (const b of buildings.slice()){ if (b.big || b.z < 312 || rnd() > 0.22) continue; const x = b.x + 4.6, z = b.z + 1; if (!clear(x, z)) continue;
  curB = null; const pb = piece((p) => { CY(p, 1.0, 1.3, 2.2, 'thing.scarlet', { y: -0.8 }); S(p, 1.5, 'earth.snow', { y: 1.0 }); for (let k = 0; k < 9; k++){ const a = k * 2.4, e = (k % 3) * 0.45 - 0.2; S(p, 0.4, ['thing.scarlet', 'ui.gold', 'thing.teal', 'thing.orange'][k % 4], { x: Math.cos(a) * 1.0, y: 1.0 + e, z: Math.sin(a) * 1.0 }); } S(p, 0.35, 'ui.gold', { y: 2.6 }); }, new CANNON.Box(new CANNON.Vec3(1.2, 1.9, 1.2)), 2, x, 1.9, z);
  bodies.at(-1).popper = true; poppers.push(bodies.at(-1)); }
curB = null;
/* gumballs and lollipop lamps along the streets */
for (let k = 0; k < 90; k++){ const x = -TOWN.x + rnd() * TOWN.x * 2, z = TOWN.z0 + rnd() * (TOWN.z1 - TOWN.z0); if (!clear(x, z)) continue; const c = ['thing.scarlet', 'thing.teal', 'ui.gold', 'thing.orange'][k % 4]; piece((p) => S(p, 0.8, c, {}), new CANNON.Sphere(0.8), 0.8, x, 0.8, z); }
for (let k = 0; k < 40; k++){ const x = -TOWN.x + rnd() * TOWN.x * 2, z = TOWN.z0 + rnd() * (TOWN.z1 - TOWN.z0); if (!clear(x, z)) continue; piece((p) => { CY(p, 0.2, 0.2, 5, 'earth.snow', {}); CY(p, 1.2, 1.2, 0.4, ['dusk.rose', 'thing.teal', 'ui.gold'][k % 3], { y: 2.8, rx: Math.PI / 2 }); }, new CANNON.Box(new CANNON.Vec3(0.3, 3, 0.3)), 0.6, x, 3, z); }
const ballBody = new CANNON.Body({ mass: 60, shape: new CANNON.Sphere(BALL_R * 1.4), linearDamping: 0.15, angularDamping: 0.2 });
