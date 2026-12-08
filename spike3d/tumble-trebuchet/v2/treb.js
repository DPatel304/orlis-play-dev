/* ---------- the trebuchet (at the origin, throwing toward +z) ---------- */
const TB = new THREE.Group(); scene.add(TB);
const frame = mesh((p) => {
  R(p, 7, 0.8, 9, 'thing.cocoa', { y: 0.6 });                                         /* chocolate-bar base */
  for (let j = -1; j <= 1; j++) R(p, 6.6, 0.15, 0.25, 'thing.cocoa', { y: 1.05, z: j * 2.9 });
  for (const s of [-1, 1]){ R(p, 0.7, 7.5, 0.7, 'earth.snow', { x: s * 2.6, y: 4.3, z: -1.4, rx: 0.2 }); R(p, 0.7, 7.5, 0.7, 'earth.snow', { x: s * 2.6, y: 4.3, z: 1.4, rx: -0.2 }); for (let j = 0; j < 5; j++) R(p, 0.74, 0.5, 0.74, 'thing.scarlet', { x: s * 2.6, y: 1.5 + j * 1.4, z: -1.4 + j * 0.27 }); }
  CY(p, 0.35, 0.35, 6, 'ui.gold', { y: 7.7, rz: Math.PI / 2 });                       /* the axle */
  for (const s of [-1, 1]) for (const z of [-3.6, 3.6]) CY(p, 0.9, 0.9, 0.5, 'thing.orange', { x: s * 3.7, y: 0.9, z, rz: Math.PI / 2 }), S(p, 0.35, 'earth.snow', { x: s * 3.95, y: 0.9, z });
});
TB.add(frame);
/* the throwing arm: a long candy-cane beam pivoting on the axle; the counterweight (a giant cupcake) on the short end; the sling on the long end */
const armPivot = new THREE.Group(); armPivot.position.set(0, 7.7, 0); TB.add(armPivot);
const arm = mesh((p) => {
  for (let j = 0; j < 12; j++) R(p, 0.55, 0.55, 1.0, j % 2 ? 'earth.snow' : 'thing.scarlet', { z: -2.4 + j * 0.95 - 0.5 }, 0.15);
  CY(p, 1.7, 1.3, 1.8, 'zone.bookRose', { y: -1.6, z: -3.2 }); S(p, 1.5, 'zone.cream', { y: -0.5, z: -3.2, sy: 0.7 }); S(p, 0.5, 'thing.scarlet', { y: 0.3, z: -3.2 });   /* cupcake, upside-down hanging below the short end */
}); armPivot.add(arm); arm.position.set(0, 0, 0);
const sling = mesh((p) => { TO(p, 0.9, 0.1, 'thing.cocoa', { rx: Math.PI / 2 }); }); armPivot.add(sling);
/* the winch (stage 1) at the left back, the hamster wheel (stage 2) at the right, the release rope (stage 3) */
const winch = mesh((p) => { CY(p, 0.6, 0.6, 1.4, 'thing.teal', { rz: Math.PI / 2 }); R(p, 0.2, 1.4, 0.2, 'earth.snow', { x: -0.8, y: 0.7 }); S(p, 0.28, 'thing.scarlet', { x: -0.8, y: 1.4 }); }); winch.position.set(-5.2, 2.0, -4.6); winch.scale.setScalar(1.5); TB.add(winch);
const wheel = mesh((p) => { TO(p, 2.2, 0.22, 'ui.gold', { ry: Math.PI / 2 }); TO(p, 2.2, 0.22, 'ui.gold', { ry: Math.PI / 2, x: 1.4 }); for (let j = 0; j < 14; j++){ const a = j / 14 * TAU; CY(p, 0.09, 0.09, 1.4, 'earth.snow', { x: 0.7, y: Math.cos(a) * 2.2, z: Math.sin(a) * 2.2, rz: Math.PI / 2 }); } }); wheel.position.set(5.0, 3.6, -2.5); wheel.scale.setScalar(1.25); TB.add(wheel);
mesh((p) => { CY(p, 0.2, 0.2, 2.2, 'thing.cocoa', { x: 5.0 + 0.9, y: 3.6, z: -2.5, rz: Math.PI / 2 }); R(p, 0.45, 3.6, 0.45, 'earth.snow', { x: 7.4, y: 1.8, z: -2.5 }); }, {});
const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), new THREE.MeshStandardMaterial({ color: col('earth.snow') })); scene.add(rope);
/* the jawbreaker: a big peppermint ball with a friendly face */
function jawbreaker(r){
  const g = new THREE.Group();
  const p = new Parts(); S(p, r, 'earth.snow', {});
  for (let k = 0; k < 8; k += 2) p.add(new THREE.SphereGeometry(r * 1.005, 18, 12, k / 8 * TAU, TAU / 8), tint('thing.scarlet', 0.02), {});
  p.add(new THREE.SphereGeometry(r * 1.01, 18, 12, 0, TAU, Math.PI * 0.62, 0.12), col('fav.sky'), {});   /* the band in the child's colour */
  S(p, r * 0.16, 'shade.ink', { x: -r * 0.3, y: r * 0.2, z: -r * 0.93 }); S(p, r * 0.16, 'shade.ink', { x: r * 0.3, y: r * 0.2, z: -r * 0.93 });
  TO(p, r * 0.3, r * 0.06, 'shade.ink', { y: -r * 0.12, z: -r * 0.96, rz: Math.PI, sy: 0.8 });
  const m = new THREE.Mesh(p.build(), lit); m.castShadow = true; g.add(m); scene.add(g); return g;
}
const BALL_R = 1.3, ball = jawbreaker(BALL_R);

/* ---------- Cubo ---------- */
const cubo = buildCharacter(LOOK, { colour: 'sky', top: 'none', face: 'smile' });
cubo.root.scale.setScalar(3.0); scene.add(cubo.root);

