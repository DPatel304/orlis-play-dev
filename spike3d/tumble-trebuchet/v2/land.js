/* ---------- the candy land: a long meadow from the trebuchet to the town (z 0 to 500) ---------- */
const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
const TOWN = { z0: 290, z1: 480, x: 85 };
mesh((p) => {
  p.add(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), tint('zone.rugTeal', 0.05), {});
  p.add(new THREE.PlaneGeometry(10, 280).rotateX(-Math.PI / 2), tint('zone.bookRose', 0), { y: 0.02, z: 140 });
  for (let z = 2; z < 280; z += 6) p.add(new THREE.PlaneGeometry(1.2, 2.6).rotateX(-Math.PI / 2), tint('earth.snow', 0), { y: 0.04, z });
  /* the town floor: vanilla icing with candy-striped streets */
  p.add(new THREE.PlaneGeometry(TOWN.x * 2 + 30, TOWN.z1 - TOWN.z0 + 30).rotateX(-Math.PI / 2), tint('zone.cream', 0), { y: 0.03, z: (TOWN.z0 + TOWN.z1) / 2 });
  for (let x = -TOWN.x; x <= TOWN.x; x += 22) p.add(new THREE.PlaneGeometry(3, TOWN.z1 - TOWN.z0 + 20).rotateX(-Math.PI / 2), tint('dusk.rose', 0.1), { x: x + 11, y: 0.045, z: (TOWN.z0 + TOWN.z1) / 2 });
  /* the landing plaza: a big peppermint swirl */
  for (let k = 0; k < 12; k++) p.add(new THREE.CircleGeometry(14, 24, k / 12 * TAU, TAU / 12).rotateX(-Math.PI / 2), tint(k % 2 ? 'earth.snow' : 'thing.scarlet', 0.05), { y: 0.06, z: 297 });
}, { cast: false });
/* two chocolate rivers with wafer bridges */
for (const zr of [92, 205]) mesh((p) => { p.add(new THREE.PlaneGeometry(2400, 12).rotateX(-Math.PI / 2), tint('thing.cocoa', 0.1), { y: 0.05, z: zr }); R(p, 12, 0.8, 16, 'earth.sand', { y: 0.4, z: zr }); for (let x = -5; x <= 5; x += 2.5) R(p, 0.5, 2, 0.5, 'thing.scarlet', { x, y: 1.4, z: zr - 7 }), R(p, 0.5, 2, 0.5, 'thing.scarlet', { x, y: 1.4, z: zr + 7 }); }, { cast: false });
/* a candy rainbow arching over the meadow (the jawbreaker flies over its top) */
mesh((p) => { const cs = ['thing.scarlet', 'thing.orange', 'ui.gold', 'thing.teal', 'fav.sky', 'dusk.rose']; cs.forEach((c, i) => p.add(new THREE.TorusGeometry(78 - i * 2.6, 1.4, 8, 60, Math.PI), tint(c, 0.05), { z: 150 })); for (const s of [-1, 1]) S(p, 9, 'earth.snow', { x: s * 72, y: 2, z: 150 }), S(p, 7, 'earth.snow', { x: s * 80, y: 4, z: 153 }); }, { cast: false });
/* gumdrop hills, ice-cream scoop mountains, lollipop and candy-cane groves, cotton-candy clouds */
mesh((p) => {
  const cols = ['thing.teal', 'thing.orange', 'thing.scarlet', 'ui.gold', 'dusk.rose'];
  for (let k = 0; k < 120; k++){ const x = (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 160), z = -20 + rnd() * 520; if (Math.abs(x) < TOWN.x + 14 && z > TOWN.z0 - 14) continue; if (Math.abs(x) < 34 && z < 60) continue; S(p, 3 + rnd() * 6, cols[k % 5], { x, y: 0, z, sy: 0.8 }); }
  for (let k = 0; k < 16; k++){ const x = -450 + k * 60 + rnd() * 20, z = 620 + rnd() * 100, r = 36 + rnd() * 26, c = ['dusk.rose', 'zone.bookSage', 'zone.cream', 'thing.cocoa', 'zone.bookRose'][k % 5];
    S(p, r, c, { x, y: -r * 0.25, z, sy: 0.9 }); for (let j = 0; j < 7; j++){ const a = j / 7 * TAU; S(p, r * 0.22, c, { x: x + Math.cos(a) * r * 0.9, y: r * 0.05, z: z + Math.sin(a) * r * 0.9 - r * 0.2 }); } S(p, r * 0.14, 'thing.scarlet', { x, y: r * 0.72, z }); }
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++){ const x = s * (200 + rnd() * 60), z = 40 + k * 90, r = 30 + rnd() * 20; S(p, r, ['zone.cream', 'dusk.rose', 'zone.bookSage'][k % 3], { x, y: -r * 0.3, z }); }
}, { cast: false });
const lolly = (p, x, z, h, c) => { CY(p, 0.18, 0.18, h, 'earth.snow', { x, y: h / 2, z }); CY(p, h * 0.28, h * 0.28, 0.5, c, { x, y: h + h * 0.2, z, rx: Math.PI / 2 }); TO(p, h * 0.17, 0.12, 'earth.snow', { x, y: h + h * 0.2, z: z - 0.27 }); TO(p, h * 0.08, 0.1, 'earth.snow', { x, y: h + h * 0.2, z: z - 0.27 }); };
const cane = (p, x, z, h) => { for (let j = 0; j < 8; j++) CY(p, 0.3, 0.3, h / 8, j % 2 ? 'earth.snow' : 'thing.scarlet', { x, y: h / 16 + j * h / 8, z }, 12); TO(p, 0.9, 0.3, 'thing.scarlet', { x: x + 0.9, y: h, z }); };
mesh((p) => {
  for (let k = 0; k < 150; k++){ const s = rnd() < 0.5 ? -1 : 1, x = s * (16 + rnd() * 70), z = -10 + rnd() * 270; if (Math.abs(z - 92) < 9 || Math.abs(z - 205) < 9) continue; const h = 3 + rnd() * 4; if (k % 3) lolly(p, x, z, h, ['thing.scarlet', 'thing.teal', 'thing.orange', 'dusk.rose'][k % 4]); else cane(p, x, z, h + 1); }
});
const clouds = [];
for (let k = 0; k < 26; k++){ const x = (k % 2 ? -1 : 1) * (38 + rnd() * 90), y = 45 + rnd() * 60, z = 40 + rnd() * 240; clouds.push(mesh((p) => { for (let j = 0; j < 5; j++) S(p, 5 + rnd() * 5, j % 2 ? 'dusk.rose' : 'zone.bookRose', { x: j * 6 - 12, y: rnd() * 4, z: rnd() * 5 }); }, { cast: false, receive: false, pos: [x, y, z] })); }
/* gummy bears watching from safe hills on both sides of the town (they only cheer) */
const bears = [];
for (let k = 0; k < 14; k++){
  const c = ['thing.scarlet', 'thing.orange', 'thing.teal', 'ui.gold', 'dusk.rose'][k % 5];
  const m = mesh((p) => { CY(p, 0.75, 0.85, 1.6, c, { y: 1.1 }); S(p, 0.65, c, { y: 2.3 }); S(p, 0.22, c, { x: -0.45, y: 2.85 }); S(p, 0.22, c, { x: 0.45, y: 2.85 }); S(p, 0.12, 'shade.ink', { x: -0.22, y: 2.4, z: -0.55 }); S(p, 0.12, 'shade.ink', { x: 0.22, y: 2.4, z: -0.55 }); S(p, 0.3, c, { x: -0.45, y: 0.3 }); S(p, 0.3, c, { x: 0.45, y: 0.3 }); });
  const armL = mesh((p) => CY(p, 0.18, 0.18, 1.0, c, { y: 0.5 })), armR = mesh((p) => CY(p, 0.18, 0.18, 1.0, c, { y: 0.5 }));
  const x = (k % 2 ? 1 : -1) * (TOWN.x + 22 + (k >> 2) * 3), z = TOWN.z0 + 10 + (k >> 1) * 22;
  m.position.set(x, 0, z); m.rotation.y = Math.PI / 2 * (x > 0 ? 1 : -1); m.scale.setScalar(1.6); armL.position.set(x, 2.6, z - 1.3); armR.position.set(x, 2.6, z + 1.3); armL.scale.setScalar(1.6); armR.scale.setScalar(1.6);
  bears.push({ m, armL, armR, k });
}
