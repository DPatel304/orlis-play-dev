/* Cubo's Board Game, the floating board in 3D (the owner, 2026-12-27: "make it floating, make it square, make the actual board game more angular and then the
   background could be 2D and better graphics", and picked "1 Sunset sky"): a square slab of grass and earth with crisp edges, straight sand paths with square
   corners, square clean spaces, a square pond and a few blocky trees, in front of a painted sunset (sunsetSky: the scene's background, a 2D painting with
   the shared cloud pictures). board.js floatBoard has the spaces; view3d.js calls floatLand for the 'float' board. */
import * as THREE from 'three';
import { pic, color, alpha } from '../../../kit/index.js';
import { strong, BOARD3D } from '../../../kit/3d.js';
import { FLOAT, elev } from './board.js';

const mat = (n) => new THREE.MeshLambertMaterial({ color: strong(n), flatShading: true });
function box(world, w, h, d, n, x, y, z){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(n)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; world.add(m); return m;
}
/* the clouds of the painted sky: [picture, x, y, width] (fractions of the picture), and the pictures it waits for */
const CLOUDS = [['cloud-long', -0.05, 0.62, 0.5], ['cloud-puffy', 0.62, 0.55, 0.42], ['cloud-small', 0.1, 0.2, 0.18], ['cloud-long', 0.55, 0.12, 0.38],
  ['cloud-puffy', -0.08, 0.82, 0.45], ['cloud-long', 0.6, 0.85, 0.55], ['cloud-small', 0.82, 0.32, 0.15]];
export const SKY_PICS = [...new Set(CLOUDS.map(c => c[0]))];

/* the corners, each its own place (the owner, 2026-12-27: it should feel as big as a party board): a grove with a giant tree at the back left, a stone tower
   at the back right (both on the raised level, towering over the Cubos), the pond at the front left, a flower garden at the front right; all low at the front,
   so nothing stands between the camera and a Cubo */
const GROVE = [[-4.6, -6.6, 2.6], [-2.6, -6.9, 1.1], [-6.3, -5.6, 1.0]], TOWER = [4.8, -6.6], POND = [-4.2, 4.4], GARDEN = [4.4, 4.4];
const BLOOMS = ['touch.bubblegum', 'earth.snow', 'touch.sunflower'];
export function floatLand(world, B){
  const F = FLOAT, S = F.slab, G = F.half, T = BOARD3D.tileTop, h = S / 2, back = h + F.ledge;   /* back: how deep the raised level is */
  /* the slab: a grass top, two earth layers, smaller rock steps under it; the raised level at the back, earth faced, grass topped */
  box(world, S, 0.5, S, 'meadow.fresh', 0, -0.25, 0); box(world, S - 0.02, 1, S - 0.02, 'earth.clay', 0, -1, 0); box(world, S - 0.04, 1.2, S - 0.04, 'earth.bark', 0, -2.1, 0);
  [0.86, 0.66, 0.46, 0.26].forEach((k, i) => box(world, S * k, 1.3, S * k, i % 2 ? 'fur.charcoal' : 'earth.bark', 0.4 * (i % 2), -3.35 - i * 1.3, -0.3 * i));
  box(world, S, F.rise - 0.3, back, 'earth.clay', 0, (F.rise - 0.3) / 2, -h + back / 2); box(world, S, 0.3, back, 'meadow.fresh', 0, F.rise - 0.15, -h + back / 2);
  /* the paths: sand squares close together along the straight lines, so they read as strips with square corners, up and down the level; solid steps where they climb */
  const pts = B.lines.flatMap(L => L.flatMap((q, i) => i + 1 < L.length ? [0, 0.25, 0.5, 0.75].map(t => [q[0] + (L[i + 1][0] - q[0]) * t, q[1] + (L[i + 1][1] - q[1]) * t]) : [q]));
  const sand = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.04, 2.2), mat('earth.path'), pts.length), o = new THREE.Object3D();
  pts.forEach(([x, z], i) => { o.position.set(x, elev(x, z) + 0.02, z); o.updateMatrix(); sand.setMatrixAt(i, o.matrix); }); sand.receiveShadow = true; world.add(sand);
  for (const x of [-G, G]) for (let k = 1; k <= F.steps; k++){ const y = F.rise * k / F.steps, z = F.ledge - (k - 0.5) * F.stairs / F.steps; box(world, 2.2, y, F.stairs / F.steps, 'earth.sand', x, y / 2, z); }
  /* the square spaces: a white rim and a green top, their top where a Cubo stands (BOARD3D.tileTop) */
  for (const sp of B.spaces) if (!sp.ground){ const y = elev(sp.X, sp.Z); box(world, 1.8, T - 0.02, 1.8, 'earth.snow', sp.X, y + (T - 0.02) / 2, sp.Z); box(world, 1.5, 0.04, 1.5, 'meadow.deep', sp.X, y + T - 0.01, sp.Z); }
  /* the grove: blocky trees, the giant one three times a Cubo's height */
  for (const [x, z, s] of GROVE){ const y = elev(x, z); box(world, 0.35 * s, 1.4 * s, 0.35 * s, 'earth.bark', x, y + 0.7 * s, z); box(world, 1.5 * s, 1.1 * s, 1.5 * s, 'meadow.leaf', x, y + 1.8 * s, z); box(world, 1.0 * s, 0.8 * s, 1.0 * s, 'meadow.fresh', x, y + 2.7 * s, z); }
  /* the stone tower: shrinking stone blocks with a gold cap */
  { const [x, z] = TOWER, y = elev(x, z); [[2.4, 1.6], [2.0, 1.6], [1.6, 1.6], [1.2, 1.2]].reduce((b, [w, hh], i) => { box(world, w, hh, w, i % 2 ? 'shade.light' : 'shade.mid', x, y + b + hh / 2, z); return b + hh; }, 0);
    box(world, 1.5, 0.5, 1.5, 'ui.gold', x, y + 6.25, z); }
  /* the pond: a square of water in a white rim, and the garden: low beds of flowers in one colour each */
  { const [x, z] = POND; box(world, 4.2, 0.06, 3.2, 'earth.snow', x, 0.03, z); box(world, 3.8, 0.08, 2.8, 'touch.lagoon', x, 0.04, z); }
  BLOOMS.forEach((n, k) => { const [x, z] = GARDEN; box(world, 1.0, 0.12, 2.6, 'earth.bark', x + (k - 1) * 1.4, 0.06, z); for (let j = 0; j < 3; j++) box(world, 0.32, 0.32, 0.32, n, x + (k - 1) * 1.4, 0.28, z + (j - 1) * 0.8); });
}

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
