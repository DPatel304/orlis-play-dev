/* Cubo's Board Game, the floating board in 3D (the owner, 2026-12-27: "make it floating, make it square, make the actual board game more angular and then the
   background could be 2D and better graphics", and picked "1 Sunset sky"): a square slab of grass and earth with crisp edges, straight sand paths with square
   corners, square clean spaces, a square pond and a few blocky trees, in front of a painted sunset (sunsetSky: the scene's background, a 2D painting with
   the shared cloud pictures). board.js floatBoard has the spaces; view3d.js calls floatLand for the 'float' board. */
import * as THREE from 'three';
import { pic, color, alpha } from '../../../kit/index.js';
import { strong, BOARD3D, model, painted } from '../../../kit/3d.js';
import { FLOAT, elev } from './board.js';

export const SPACE = 'earth.plumRoof';   /* the spaces' colour: a soft plum, like the sunset's shadows, that no player wears (the owner, 2026-12-27: "a different color for the board game pieces") */
const mat = (n) => new THREE.MeshLambertMaterial({ color: strong(n), flatShading: true });
function box(world, w, h, d, n, x, y, z){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(n)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; world.add(m); return m;
}
/* the clouds of the painted sky: [picture, x, y, width] (fractions of the picture), and the pictures it waits for */
const CLOUDS = [['cloud-long', -0.05, 0.62, 0.5], ['cloud-puffy', 0.62, 0.55, 0.42], ['cloud-small', 0.1, 0.2, 0.18], ['cloud-long', 0.55, 0.12, 0.38],
  ['cloud-puffy', -0.08, 0.82, 0.45], ['cloud-long', 0.6, 0.85, 0.55], ['cloud-small', 0.82, 0.32, 0.15]];
export const SKY_PICS = [...new Set(CLOUDS.map(c => c[0]))];

/* calm grass with a gentle swell of light (two greens, never busy), on a top w x d at height y */
function grass(world, w, d, x, y, z){
  const g = new THREE.PlaneGeometry(w, d, Math.round(w), Math.round(d)).rotateX(-Math.PI / 2), v = g.attributes.position, cols = new Float32Array(v.count * 3);
  const lo = new THREE.Color(strong('meadow.fresh')), hi = new THREE.Color(strong('meadow.sunlit')), k = new THREE.Color();
  for (let i = 0; i < v.count; i++){ const X = v.getX(i) + x, Z = v.getZ(i) + z, n = 0.5 + 0.25 * Math.sin(X * 0.42 + Math.sin(Z * 0.3) * 2) + 0.25 * Math.sin(Z * 0.5 + Math.cos(X * 0.27) * 2); k.copy(lo).lerp(hi, n * 0.2).toArray(cols, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(x, y + 0.002, z); m.receiveShadow = true; world.add(m);
}
export function floatLand(world, B){
  const F = FLOAT, S = F.slab, G = F.half, T = BOARD3D.tileTop, h = S / 2, back = h + F.ledge;   /* back: how deep the raised level is */
  /* the slab: grass on earth layers (the mossy rocks hanging under it are scenery, board.js floatScenery); the raised level at the back, earth faced, grass topped */
  box(world, S, 0.5, S, 'meadow.fresh', 0, -0.25, 0); box(world, S - 0.02, 1, S - 0.02, 'earth.clay', 0, -1, 0); box(world, S - 0.04, 1.2, S - 0.04, 'earth.bark', 0, -2.1, 0);
  grass(world, S, S, 0, 0, 0);
  box(world, S, F.rise, back, 'earth.clay', 0, F.rise / 2, -h + back / 2); grass(world, S, back, 0, F.rise, -h + back / 2);
  /* the paths: sand squares close together along the straight lines, so they read as strips with square corners, up and down the level; solid steps where they climb */
  const pts = B.lines.flatMap(L => L.flatMap((q, i) => i + 1 < L.length ? [0, 0.25, 0.5, 0.75].map(t => [q[0] + (L[i + 1][0] - q[0]) * t, q[1] + (L[i + 1][1] - q[1]) * t]) : [q]));
  const sand = new THREE.InstancedMesh(new THREE.BoxGeometry(F.path, 0.04, F.path), mat('earth.path'), pts.length), o = new THREE.Object3D();
  pts.forEach(([x, z], i) => { o.position.set(x, elev(x, z) + 0.02, z); o.updateMatrix(); sand.setMatrixAt(i, o.matrix); }); sand.receiveShadow = true; world.add(sand);
  for (const x of [-G, G]) for (let k = 1; k <= F.steps; k++){ const y = F.rise * k / F.steps, z = F.ledge - (k - 0.5) * F.stairs / F.steps; box(world, F.path, y, F.stairs / F.steps, 'earth.sand', x, y / 2, z); }
  /* the square spaces: a white rim and a green top, their top where a Cubo stands (BOARD3D.tileTop) */
  for (const sp of B.spaces) if (!sp.ground){ const y = elev(sp.X, sp.Z); box(world, F.tile, T - 0.02, F.tile, 'earth.snow', sp.X, y + (T - 0.02) / 2, sp.Z); box(world, F.tile - 0.4, 0.04, F.tile - 0.4, SPACE, sp.X, y + T - 0.01, sp.Z); }
}
/* bluebirds (Spring's 3D bird and its wing) fly across high over the board now and then, three together: a frame function, or null until the models are in */
export function floatBirds(world){
  const body = model('spring-bluebird'), wing = model('spring-bluebird-wing'); if (!body || !wing) return null;
  const m = painted(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const flock = [[0, 0, 0], [-1.6, 0.6, 0.9], [-1.2, -0.5, -1.1]].map(([dx, dy, dz]) => { const g = new THREE.Group(), w = [0, 1].map(i => { const x = new THREE.Mesh(wing, m); x.position.set(0.02, 0.27, i ? -0.13 : 0.13); if (i) x.scale.z = -1; return x; });
    g.add(new THREE.Mesh(body, m), ...w); g.scale.setScalar(1.6); world.add(g); return { g, w, dx, dy, dz }; });
  return (t) => { const k = Math.floor(t / BIRDS.every), u = (t % BIRDS.every) / BIRDS.fly, dir = k % 2 ? -1 : 1, z = BIRDS.lanes[k % BIRDS.lanes.length];
    for (const b of flock){ b.g.visible = u < 1; if (u >= 1) continue;
      b.g.position.set(dir * (-BIRDS.span + u * 2 * BIRDS.span) + dir * b.dx, BIRDS.y + b.dy + 0.4 * Math.sin(t * 2 + b.dz), z + b.dz); b.g.rotation.set(0, dir > 0 ? 0 : Math.PI, 0.12 * Math.sin(t * 3));
      const fl = Math.sin(t * 18 + b.dx) * 0.9; b.w[0].rotation.x = -fl; b.w[1].rotation.x = fl; } };
}
const BIRDS = { every: 13, fly: 7, span: 40, y: 7.5, lanes: [-18, -6, -22] };   /* (a pass every 13 s, 6 s across, behind or over the back of the board: never in front of a Cubo) */

/* the painted sunset behind the board, once its cloud pictures are in (else null) */
export function sunsetSky(W = 1920, H = 1080){
  const ims = SKY_PICS.map(pic); if (ims.some(im => !im)) return null;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, H);
  [[0, 'dusk.high'], [0.45, 'dusk.rose'], [0.8, 'earth.peach'], [1, 'sky.sunGlow']].forEach(([u, n]) => g.addColorStop(u, color(n))); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const sun = c.createRadialGradient(W * 0.72, H * 0.72, 0, W * 0.72, H * 0.72, H * 0.5); [[0, 0.95], [0.25, 0.5], [1, 0]].forEach(([u, a]) => sun.addColorStop(u, alpha('sky.sun', a)));
  c.fillStyle = sun; c.fillRect(0, 0, W, H);
  for (const [id, x, y, w] of CLOUDS){ const im = pic(id), ww = w * W; c.drawImage(im, x * W, y * H, ww, ww * im.height / im.width); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
