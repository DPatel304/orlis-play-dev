/* Pterry Flight look mock-up, direction B: real 3D with the 3D kit (throwaway spike, not the game).
   Pterry glides high over a river valley at golden hour: a winding river, a lake under a waterfall, forests, a herd of long-necks,
   a smoking volcano, snowy peaks far away, clouds at Pterry's height and below. Driven frame by frame: window.mk.step(dt), window.mk.render(). */
import * as THREE from 'three';
import { LOOK } from '../../app/src/kit3d/look.js';
import { litMaterial, makeRenderer, glassMaterial } from '../../app/src/kit3d/gl.js';
import { col, shapes, Parts, pastel } from '../../app/src/kit3d/geo.js';

const W = +(new URLSearchParams(location.search).get('w') || 1920), H = Math.round(W * 9 / 16), TAU = Math.PI * 2;
const canvas = document.getElementById('c'); canvas.width = W; canvas.height = H;
const renderer = makeRenderer(canvas, LOOK, true); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const lit = litMaterial(LOOK);
const tint = (n, k = 0.12, t) => pastel(col(n, t), k);
const FOG = col('sky.horizon').clone().lerp(col('earth.peach'), 0.35);
scene.fog = new THREE.Fog(FOG, 260, 1500);

/* ---------- noise ---------- */
const hash2 = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; h = (h ^ (h >>> 16)) >>> 0; return h / 4294967295; };
const sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function vnoise(x, y){ const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++){ s += a * vnoise(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };

/* ---------- the land ---------- */
const riverX = (z) => 34 * Math.sin(z / 95) + 16 * Math.sin(z / 41 + 1.3);
const CLIFF = -360, PLATEAU = 16, STEP = 20;
const LAKE = { x: riverX(-300) - 10, z: -300, r: 52 };
const VOLC = { x: 150, z: -500, r: 120, h: 92 };
function landH(x, z){
  const d = Math.abs(x - riverX(z));
  let h = 2 + 3 * fbm(x / 40, z / 40);
  h += sstep(50, 300, d) * 48 * (0.6 + 0.8 * fbm(x / 120 + 7, z / 120));          /* the valley sides */
  h += sstep(60, 200, d) * 26 * fbm(x / 35, z / 35, 3);                              /* rolling hills on them */
  h += sstep(-700, -980, z) * (90 + 170 * fbm(x / 70, 3, 4)) * sstep(20, 120, d);   /* the far ranges */
  h += sstep(CLIFF + 5, CLIFF - 5, z) * STEP;                                     /* the plateau the waterfall drops from */
  const lr = Math.hypot(x - LAKE.x, (z - LAKE.z) * 0.8);
  if (z < CLIFF + 8 && z > CLIFF - 40) h += sstep(30, 10, Math.abs(x - riverX(z))) * 0 ;
  if (lr < LAKE.r + 30) h = h * sstep(LAKE.r - 8, LAKE.r + 30, lr) - 3 * (1 - sstep(LAKE.r - 8, LAKE.r + 4, lr));
  if (d < 14) h -= (1 - sstep(5, 14, d)) * 5;                                       /* the river bed */
  const vr = Math.hypot(x - VOLC.x, z - VOLC.z);
  if (vr < VOLC.r){ const k = 1 - vr / VOLC.r; h += Math.pow(k, 1.5) * VOLC.h; if (vr < 16) h -= (1 - vr / 16) * 22; }
  return h;
}
const waterAt = (z) => z < CLIFF ? PLATEAU : 0;

{
  const SX = 1300, SZ = 1300, N = 320;
  const g = new THREE.PlaneGeometry(SX, SZ, N, N); g.rotateX(-Math.PI / 2); g.translate(0, 0, -SZ / 2 + 140);
  const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) p.setY(i, landH(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const nr = g.attributes.normal;
  const sand = tint('earth.sand', 0.1), g1 = tint('meadow.fresh', 0.08), g2 = tint('meadow.grass', 0.1), g3 = tint('meadow.lawn', 0.12), g4 = tint('meadow.soft', 0.1);
  const rock = tint('earth.sand', 0.05, 'shade'), rockW = tint('earth.clay', 0.25), snow = col('earth.snow'), ash = tint('fur.brown', 0.05), ashD = tint('fur.charcoal', 0.15);
  const flowers = [tint('dusk.rose', 0.15), tint('earth.peach', 0.1), tint('autumn.straw', 0.1)];
  const t = new THREE.Color();
  for (let i = 0; i < n; i++){
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = nr.getY(i), above = y - waterAt(z);
    const m = fbm(x / 28, z / 28);
    t.copy(g1).lerp(g2, sstep(0.35, 0.65, m)).lerp(g3, sstep(30, 80, above) * 0.8).lerp(g4, sstep(70, 120, above));
    const fl = fbm(x / 9 + 50, z / 9);
    if (fl > 0.68 && above > 1.5 && above < 40) t.lerp(flowers[Math.floor(hash2(Math.floor(x / 30), Math.floor(z / 30)) * 3)], sstep(0.68, 0.78, fl) * 0.7);
    if (above < 2.2) t.lerp(sand, 1 - sstep(0.6, 2.2, above));
    const steep = 1 - sstep(0.62, 0.86, up);
    t.lerp(rock.clone().lerp(rockW, m), steep * 0.85);
    const vr = Math.hypot(x - VOLC.x, z - VOLC.z);
    if (vr < VOLC.r * 0.8) t.lerp(ash.clone().lerp(ashD, m), sstep(VOLC.r * 0.85, VOLC.r * 0.5, vr));
    if (z < -650) t.lerp(FOG, sstep(-650, -950, z) * 0.45);
    if (vr > VOLC.r * 0.9) t.lerp(snow, sstep(140 + 30 * m, 165 + 30 * m, y) * (0.6 + 0.4 * up));
    c.set([t.r, t.g, t.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const land = new THREE.Mesh(g, lit); land.receiveShadow = true; scene.add(land);
  window.landTris = g.index.count / 3;
}

/* water: the valley's river and lake, and the plateau's river above the falls */
const waterMat = new THREE.MeshStandardMaterial({ color: tint('sea.sunlit', 0.05), roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.88 });
{
  const lo = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100 + CLIFF, 1, 1), waterMat); lo.rotation.x = -Math.PI / 2; lo.position.set(0, 0, (140 + CLIFF) / 2); scene.add(lo);
  const hi = new THREE.Mesh(new THREE.PlaneGeometry(1100, 700, 1, 1), waterMat); hi.rotation.x = -Math.PI / 2; hi.position.set(0, PLATEAU, CLIFF - 350); scene.add(hi);
}
/* the waterfall: a sheet of water down the cliff, a cloud of spray at its foot */
const spray = []; let fallTex = null;
{
  const wx = riverX(CLIFF), g = new THREE.PlaneGeometry(18, PLATEAU + 3, 1, 8), cc = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < g.attributes.position.count; i++){ const k = (g.attributes.position.getY(i) + (PLATEAU + 3) / 2) / (PLATEAU + 3); const cl = tint('sea.sunlit', 0.1).lerp(col('earth.snow'), 0.75 - 0.4 * k); cc.set([cl.r, cl.g, cl.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const tc = document.createElement('canvas'); tc.width = 64; tc.height = 128; const tx = tc.getContext('2d'); tx.fillStyle = '#ffffff'; tx.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 40; i++){ tx.fillStyle = `rgba(143,216,230,${0.25 + 0.4 * hash2(i, 5)})`; tx.fillRect(hash2(i, 1) * 64, hash2(i, 2) * 128, 2 + 4 * hash2(i, 3), 20 + 50 * hash2(i, 4)); }
  fallTex = new THREE.CanvasTexture(tc); fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping; fallTex.repeat.set(2, 1);
  const fall = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, map: fallTex, transparent: true, opacity: 0.95, side: THREE.DoubleSide }));
  fall.position.set(wx, PLATEAU / 2 - 1, CLIFF + 4); fall.rotation.x = -0.18; scene.add(fall);
  const pm = new THREE.MeshStandardMaterial({ color: col('earth.snow'), roughness: 1, transparent: true, opacity: 0.75 });
  for (let i = 0; i < 14; i++){ const s = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), pm); s.userData = { a: i / 14 * TAU, r: 3 + 6 * hash2(i, 9), sp: 0.4 + hash2(i, 3) }; s.position.set(wx, 1, CLIFF + 8); scene.add(s); spray.push(s); }
}

/* ---------- trees: three kinds, one instanced mesh each ---------- */
function treeGeo(kind){
  const P = new Parts(), trunk = tint('earth.bark', 0.1);
  if (kind === 0){ P.add(shapes.cyl(0.35, 0.5, 3, 8), trunk, { y: 1.5 }); P.add(shapes.sphere(2.6, 9, 7), tint('meadow.fresh', 0.05), { y: 4.6, sy: 0.9 }); P.add(shapes.sphere(1.6, 8, 6), tint('meadow.fresh', 0.18), { x: -1.0, y: 5.8, z: 0.6 }); }
  else if (kind === 1){ P.add(shapes.cyl(0.3, 0.4, 2, 6), trunk, { y: 1 }); P.add(shapes.cone(2.4, 4.2, 10), tint('meadow.deep', 0.05), { y: 3.6 }); P.add(shapes.cone(1.8, 3.4, 10), tint('meadow.deep', 0.12), { y: 5.6 }); P.add(shapes.cone(1.1, 2.4, 10), tint('meadow.deep', 0.18), { y: 7.4 }); }
  else { P.add(shapes.cyl(0.28, 0.42, 6.5, 7), trunk, { y: 3.2, rz: 0.12 }); for (let k = 0; k < 6; k++){ const a = k / 6 * TAU; P.add(shapes.sphere(1, 8, 6), tint('meadow.leaf', 0.05), { x: Math.cos(a) * 1.7 + 0.4, y: 6.4, z: Math.sin(a) * 1.7, sx: 2.1, sy: 0.32, sz: 0.7, ry: -a, rz: -0.35 }); } }
  return P.build();
}
const TREES = [];
{
  const kinds = [0, 1, 2].map(treeGeo), lists = [[], [], []];
  let tries = 0;
  while (tries++ < 60000){
    const x = (hash2(tries, 1) - 0.5) * 900, z = 120 - hash2(tries, 2) * 900, y = landH(x, z), above = y - waterAt(z);
    if (above < 1.6 || above > 110) continue;
    const forest = fbm(x / 60 + 11, z / 60 - 4);
    if (forest < 0.54 && hash2(tries, 7) > 0.03) continue;
    if (above > 45 && hash2(tries, 11) > 0.45) continue;
    if (Math.hypot(x - VOLC.x, z - VOLC.z) < VOLC.r * 0.7) continue;
    const s = (landH(x + 2, z) - landH(x - 2, z)) ** 2 + (landH(x, z + 2) - landH(x, z - 2)) ** 2; if (s > 9) continue;
    const kind = above > 45 ? 1 : (Math.abs(x - riverX(z)) < 40 && hash2(tries, 5) < 0.45 ? 2 : (hash2(tries, 4) < 0.6 ? 0 : 1));
    lists[kind].push([x, y - 0.4, z, 0.8 + 0.7 * hash2(tries, 6), hash2(tries, 8) * TAU]);
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cl = new THREE.Color();
  lists.forEach((L, k) => {
    const im = new THREE.InstancedMesh(kinds[k], lit, L.length); im.castShadow = true; im.receiveShadow = true;
    L.forEach(([x, y, z, s, r], i) => { q.setFromEuler(e.set(0, r, 0)); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m); cl.setHSL(0, 0, 0.88 + 0.12 * hash2(i, k)); im.setColorAt(i, cl); });
    scene.add(im); TREES.push(L.length);
  });
  window.treeTris = kinds.map((g, k) => g.attributes.position.count / 3 * lists[k].length).reduce((a, b) => a + b, 0);
}

/* ---------- the volcano's glow and smoke ---------- */
const smoke = [];
{
  const top = landH(VOLC.x + 17, VOLC.z) + 2;
  const glow = new THREE.Mesh(new THREE.SphereGeometry(13, 16, 10), new THREE.MeshBasicMaterial({ color: col('thing.orange'), fog: false })); glow.position.set(VOLC.x, top - 8, VOLC.z); glow.scale.y = 0.45; scene.add(glow);
  const sm = new THREE.MeshStandardMaterial({ color: tint('shade.light', 0.1), roughness: 1, transparent: true, opacity: 0.92 });
  for (let i = 0; i < 34; i++){ const s = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), sm); s.userData = { k: i / 34, top, jx: (hash2(i, 1) - 0.5) * 14, jy: (hash2(i, 2) - 0.5) * 10, js: 0.7 + 0.6 * hash2(i, 3) }; scene.add(s); smoke.push(s); }
}

/* ---------- dinosaurs: a herd of long-necks by the lake, a horned mother and baby on the meadow ---------- */
function longneck(c){
  const P = new Parts(), b = tint(c, 0.1), s = tint(c, 0.0, 'shade');
  P.add(shapes.sphere(3, 14, 10), b, { y: 4.4, sx: 1.45, sy: 0.85 });
  for (const [x, z] of [[-2.4, -1.2], [-2.4, 1.2], [2.2, -1.2], [2.2, 1.2]]) P.add(shapes.cyl(0.75, 0.8, 3.4, 8), s, { x, y: 1.7, z });
  P.add(shapes.capsule(0.75, 7, 4, 8), b, { x: 5.6, y: 8.6, rz: -0.62 });
  P.add(shapes.sphere(1.15, 12, 8), b, { x: 8.2, y: 12.3, sx: 1.4 });
  P.add(shapes.cone(1.3, 8, 10), b, { x: -7.2, y: 3.8, rz: Math.PI / 2 + 0.25 });
  P.add(shapes.sphere(0.24, 8, 6), col('shade.ink'), { x: 8.9, y: 12.8, z: 0.75 }); P.add(shapes.sphere(0.24, 8, 6), col('shade.ink'), { x: 8.9, y: 12.8, z: -0.75 });
  return P.build();
}
function trike(c, scale = 1){
  const P = new Parts(), b = tint(c, 0.1), s = tint(c, 0, 'shade'), frill = tint('earth.peach', 0.05);
  P.add(shapes.sphere(2.2, 12, 9), b, { y: 2.6, sx: 1.4, sy: 0.85 });
  for (const [x, z] of [[-1.5, -1], [-1.5, 1], [1.5, -1], [1.5, 1]]) P.add(shapes.cyl(0.55, 0.6, 1.8, 8), s, { x, y: 0.9, z });
  P.add(shapes.sphere(1.3, 12, 8), b, { x: 3.4, y: 3, sx: 1.3 });
  P.add(shapes.cyl(2, 2, 0.4, 14), frill, { x: 2.6, y: 3.8, rz: Math.PI / 2 - 0.4 });
  P.add(shapes.cone(0.3, 1.6, 8), col('earth.snow'), { x: 4.2, y: 4.5, z: 0.6, rz: -0.9 }); P.add(shapes.cone(0.3, 1.6, 8), col('earth.snow'), { x: 4.2, y: 4.5, z: -0.6, rz: -0.9 });
  P.add(shapes.cone(0.8, 3, 8), b, { x: -3.6, y: 2.4, rz: Math.PI / 2 + 0.2 });
  const g = P.build(); g.scale(scale, scale, scale); return g;
}
const herd = [];
{
  const L = longneck('dusk.deep'); L.scale(1, 1, 1);
  const spots = [[-28, -228, 0.4], [-12, -240, 0.1], [4, -222, 2.7], [-40, -210, 0.6], [-20, -205, 0.3]];
  for (const [dx, z, r] of spots){ const x = LAKE.x + dx + 50, m = new THREE.Mesh(L, lit); m.scale.setScalar(1.8); m.castShadow = true; m.position.set(x, landH(x, z) - 0.3, z); m.rotation.y = r; scene.add(m); herd.push(m); }
  const T = trike('thing.orange'), B = trike('earth.peach', 0.55);
  for (const [g, x, z] of [[T, riverX(-150) + 46, -150], [B, riverX(-150) + 38, -146]]){ const m = new THREE.Mesh(g, lit); m.scale.setScalar(1.8); m.castShadow = true; m.position.set(x, landH(x, z) - 0.2, z); m.rotation.y = 2.4; scene.add(m); }
}

/* ---------- clouds: soft heaps, some at Pterry's height and some below ---------- */
const clouds = [];
{
  const cw = tint('shade.card', 0), cs = tint('sky.mist', 0.1);
  function cloudGeo(seed){ const P = new Parts(); const n = 7 + Math.floor(hash2(seed, 1) * 6);
    for (let i = 0; i < n; i++){ const a = (i / n - 0.5) * 2, r = 4 + 4 * hash2(seed, i + 3) * (1 - Math.abs(a) * 0.5); P.add(shapes.sphere(r, 14, 10), i % 3 ? cw : cs, { x: a * 13, y: r * 0.35 + hash2(seed, i) * 2, z: (hash2(seed, i + 9) - 0.5) * 8, sy: 0.75 }); }
    return P.build(); }
  const spots = [[-70, 52, -60], [85, 60, -120], [-120, 70, -220], [130, 48, -260], [-30, 34, -160], [60, 30, -330], [-160, 80, -420], [180, 90, -470], [10, 110, -700], [-90, 40, -20], [70, 66, -20]];
  spots.forEach(([x, y, z], i) => { const m = new THREE.Mesh(cloudGeo(i + 4), lit); m.position.set(x, y, z); m.castShadow = true; m.scale.setScalar(1 + hash2(i, 2) * 0.6); scene.add(m); clouds.push(m); });
}

/* ---------- Pterry ---------- */
function pterryGeo(){
  const P = new Parts(), body = tint('thing.teal', 0.04), belly = tint('earth.peach', 0.05), wing = tint('earth.clay', 0.04), wingL = tint('earth.peach', 0.15), bone = tint('thing.teal', 0, 'shade');
  P.add(shapes.capsule(0.55, 1.5, 6, 12), body, { rx: Math.PI / 2 });
  P.add(shapes.sphere(0.5, 12, 8), belly, { y: -0.18, z: -0.2, sx: 0.9, sy: 0.8, sz: 1.7 });
  P.add(shapes.sphere(0.58, 14, 10), body, { y: 0.4, z: -1.45, sz: 1.25 });
  P.add(shapes.cone(0.26, 1.5, 10), tint('earth.peach', 0.0), { y: 0.25, z: -2.45, rx: -Math.PI / 2 });
  P.add(shapes.cone(0.3, 2.1, 8), tint('earth.peach', 0.0), { y: 0.85, z: -0.6, rx: Math.PI / 2 - 0.55 });
  P.add(shapes.cone(0.14, 0.8, 8), body, { z: 1.4, rx: Math.PI / 2 });
  for (const sgn of [-1, 1]){
    const sh = new THREE.Shape(); sh.moveTo(0, 0.25); sh.lineTo(1.8, 0.45); sh.lineTo(3.9, 0.05); sh.lineTo(3.4, -0.35); sh.quadraticCurveTo(2.6, -0.45, 2.3, -0.95); sh.quadraticCurveTo(1.4, -0.9, 0.9, -1.55); sh.quadraticCurveTo(0.4, -1.1, 0, -1.1); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); if (sgn < 0) g.scale(-1, 1, 1);
    P.add(g, wing, { x: sgn * 0.35, y: 0.05, z: -0.35, sx: 1.25, sz: 1.6, rz: sgn * 0.1 });
    P.add(shapes.capsule(0.12, 4.6, 3, 6), bone, { x: sgn * 2.75, y: 0.28, z: -0.62, rz: Math.PI / 2 + sgn * 0.1, ry: sgn * 0.08 });
  }
  return P.build();
}
const pterry = new THREE.Mesh(pterryGeo(), lit); pterry.castShadow = true; scene.add(pterry);
const pteroBaby = (() => { const g = pterryGeo(); g.scale(0.45, 0.45, 0.45); return g; })();
const flock = []; for (let i = 0; i < 5; i++){ const m = new THREE.Mesh(pteroBaby, lit); scene.add(m); flock.push(m); }
/* Pterry's soft shadow on the land far below: a blob, so the height reads */
const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(52,40,96,0.55)'); r.addColorStop(1, 'rgba(52,40,96,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const pShadow = new THREE.Mesh(new THREE.PlaneGeometry(9, 4), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); pShadow.rotation.x = -Math.PI / 2;

/* ---------- sky dome and the sun ---------- */
const SUN_DIR = new THREE.Vector3(-0.42, 0.28, -1).normalize();
{
  const g = new THREE.SphereGeometry(1800, 32, 16), n = g.attributes.position.count, a = new Float32Array(n * 3);
  const top = col('sky.high'), mid = col('sky.mid'), low = FOG.clone(), glow = col('sky.sunGlow'), rose = col('dusk.rose');
  const v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < n; i++){
    v.fromBufferAttribute(g.attributes.position, i).normalize();
    const y = Math.max(0, v.y), toSun = Math.max(0, v.dot(SUN_DIR));
    c.copy(low).lerp(rose, 0.25 * sstep(0.0, 0.25, y) * (1 - toSun)).lerp(mid, sstep(0.05, 0.3, y)).lerp(top, sstep(0.25, 0.7, y)).lerp(glow, Math.pow(toSun, 5) * 0.85);
    a.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
  const st = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,250,230,1)'); r.addColorStop(0.18, 'rgba(255,244,207,1)'); r.addColorStop(0.3, 'rgba(255,226,160,0.5)'); r.addColorStop(1, 'rgba(255,226,160,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, fog: false, depthWrite: false, transparent: true })); sun.scale.set(520, 520, 1); sun.position.copy(SUN_DIR).multiplyScalar(1600); sun.renderOrder = -1; scene.add(sun);
  window.sunSprite = sun;
}
const l = LOOK.light;
scene.add(new THREE.HemisphereLight(col(l.hemiSky), col('earth.peach'), 1.5));
const sunL = new THREE.DirectionalLight(col('sky.sunGlow'), 2.9); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048);
Object.assign(sunL.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, near: 1, far: 800 }); sunL.shadow.bias = -0.0006; sunL.shadow.normalBias = 0.5;
scene.add(sunL, sunL.target);
const back = new THREE.DirectionalLight(col('sky.sun'), 0.6); back.position.set(30, 40, 60); scene.add(back);

/* ---------- the flight ---------- */
const camera = new THREE.PerspectiveCamera(52, W / H, 0.5, 2500);
const ALT = 74;          /* Pterry's height over the valley floor (the 2D game flies at 1 to 5 units over the ground, with trees 1 to 3 tall) */
let t = 0;
function place(){
  const z = 40 - t * 9, x = riverX(z - 40) * 0.8 + 6 * Math.sin(t * 0.4), y = ALT + 3 * Math.sin(t * 0.7);
  const ahead = riverX(z - 60) * 0.8, bank = Math.max(-0.4, Math.min(0.4, (ahead - x) * -0.02)) + 0.12 * Math.sin(t * 0.5);
  pterry.position.set(x, y, z); pterry.rotation.set(-0.08 + 0.05 * Math.sin(t * 1.3), (x - ahead) * 0.004, bank);
  const flap = Math.sin(t * 2.2) * 0.05; pterry.scale.set(1, 1 + flap, 1);
  camera.position.set(x - bank * 5, y + 9, z + 12); camera.lookAt(x, y - 10, z - 40); camera.rotateZ(bank * 0.25);
  flock.forEach((m, i) => { const a = i * 1.3 + t * 0.6; m.position.set(x - 9 + i * 2.2 + Math.sin(a) * 0.6, y + 1.4 + (i % 2) * 0.9 + Math.sin(a * 1.4) * 0.4, z - 12 - (i % 3) * 2.2); m.rotation.set(0.15, 0.15, 0.2 * Math.sin(a)); });
  const gy = landH(x, z + 6), wy = Math.max(gy, waterAt(z)) + 0.6; pShadow.position.set(x + 5, wy, z + 6); const k = Math.max(0.6, 1.2 - (y - wy) / 120); pShadow.scale.set(k, k, 1);
  sunL.position.set(x - SUN_DIR.x * 300, 300, z - SUN_DIR.z * 300 * -1); sunL.position.copy(SUN_DIR).multiplyScalar(400).add(new THREE.Vector3(x, 0, z - 80)); sunL.target.position.set(x, 0, z - 80);
  smoke.forEach((s) => { const u = s.userData, k = (u.k + t * 0.035) % 1, r = (7 + 16 * k) * u.js; s.position.set(VOLC.x - 50 * k + u.jx * k, u.top - 6 + 70 * k + u.jy * k, VOLC.z + 20 * k); s.scale.setScalar(r * Math.min(1, 0.4 + k * 6)); s.material.opacity = 0.92; });
  spray.forEach((s) => { const u = s.userData, a = u.a + t * u.sp; s.position.set(riverX(CLIFF) + Math.cos(a) * u.r, 1.5 + Math.abs(Math.sin(a * 2)) * 2.5, CLIFF + 7 + Math.sin(a) * u.r * 0.5); s.scale.setScalar(2.2 + Math.sin(a * 3)); });
  herd.forEach((m, i) => { m.rotation.z = 0.03 * Math.sin(t + i); });
  if (fallTex) fallTex.offset.y = t * 1.2;
  clouds.forEach((m, i) => { m.position.x += 0.02 * (i % 2 ? 1 : -1); });
}

window.mk = {
  get t(){ return t; },
  set(v){ t = v; place(); },
  step(dt){ t += dt; place(); },
  render(){ renderer.render(scene, camera); return renderer.info.render; },
  info(){ return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, trees: TREES, landTris: window.landTris, treeTris: window.treeTris }; },
  ms(n = 20, shadows = true){ renderer.shadowMap.enabled = shadows; sunL.castShadow = shadows; const gl = renderer.getContext(), px = new Uint8Array(4); const a = performance.now(); for (let i = 0; i < n; i++){ t += 1 / 30; place(); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - a) / n; }
};
place(); renderer.render(scene, camera);
