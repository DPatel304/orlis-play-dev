/* A house made of painted pictures on a 3D box (the owner, 2026-12-11: "putting 2d images on top of a 3d shape. So a 3d cube, and then put a 2d house image on each side of the
   3d cube. Would that work?"). The four walls carry their painted pictures (the front with the door, the back, and the side on both ends); the two triangles under the roof carry the
   painted gable; the two roof slopes carry the painted roof tile, repeated. So a 2D painted look stands in a real 3D scene, lit by the scene's light and turning with the camera.

   Cheap on purpose (the owner: "I really want to make sure performance doesn't suffer in 3d"): the walls and gables are ONE mesh whose pictures are packed into one texture (an atlas,
   2 x 2 cells), and the roof is one more, so the whole house is 2 draws and 14 triangles.

   The kit never loads a picture itself (decision 0144, test/kit3d.test.mjs): the game hands in images it already has (art-slots' pic()). Without them (or with no canvas to pack
   them on) the house is built in plain palette colours (cream walls, a terracotta roof), so it still stands.

     const house = pictureHouse({ front: pic('house-front'), side: pic('house-side'), back: pic('house-back'), roof: pic('house-roof'), gable: pic('house-gable') });
     house.position.set(x, ground(x, z), z); scene.add(house);
   Sizes are in scene units: w (front width), d (depth), h (wall height), roof (the ridge's height over the walls), eave (how far the roof stands out), rows (how many times the roof
   tile repeats up a slope). */
import * as THREE from 'three';
import { col } from './geo.js';
import { makeCanvas } from './gl.js';

/* GLOW: how much of each picture shines by itself, so it keeps its painted brightness; the scene's light adds the rest (a wall in shade is a little darker) */
export const GLOW = 0.5;
export const HOUSE = { w: 4, d: 3, h: 3, roof: 1.6, eave: 0.25, rows: 2.5, wall: 'earth.sand', tiles: 'earth.clay' };
/* the atlas cells [u0, v0] (each half the width and half the height; v from the bottom, as three.js counts) */
const CELL = { front: [0, 0.5], back: [0.5, 0.5], side: [0, 0], gable: [0.5, 0] };

function packed(pics){
  if (!['front', 'back', 'side', 'gable'].every(k => pics[k])) return null;
  const cw = 512, ch = 384, cv = makeCanvas(cw * 2, ch * 2), g = cv && cv.getContext && cv.getContext('2d');
  if (!g) return null;
  for (const [k, [u, v]] of Object.entries(CELL)) g.drawImage(pics[k], u * cw * 2, (0.5 - v) * ch * 2, cw, ch);
  return cv;
}
function material(img, fallback, o = {}){
  if (!img) return new THREE.MeshLambertMaterial({ color: col(fallback), side: o.side || THREE.FrontSide });
  const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (o.rep){ t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.needsUpdate = true;
  const m = new THREE.MeshLambertMaterial({ map: t, side: o.side || THREE.FrontSide, alphaTest: o.cut ? 0.5 : 0 });
  m.emissive = new THREE.Color(1, 1, 1); m.emissiveMap = t; m.emissiveIntensity = GLOW;
  return m;
}

export function pictureHouse(pics = {}, o = {}){
  const { w, d, h, roof, eave, rows } = { ...HOUSE, ...o };
  const g = new THREE.Group(), atlas = packed(pics);
  /* the walls and gables: quads and triangles with their corners [x, y, z] and their spots in the atlas */
  const pos = [], uv = [];
  const put = (cell, pts, uvs) => { const [u0, v0] = CELL[cell]; for (const p of pts) pos.push(...p); for (const [u, v] of uvs) uv.push(u0 + u * 0.5, v0 + v * 0.5); };
  const quad = (cell, a, b, c, e) => put(cell, [a, b, c, a, c, e], [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]);   /* a b c e: bottom left, bottom right, top right, top left, seen from outside */
  const X = w / 2, Z = d / 2;
  quad('front', [-X, 0, Z], [X, 0, Z], [X, h, Z], [-X, h, Z]);
  quad('back', [X, 0, -Z], [-X, 0, -Z], [-X, h, -Z], [X, h, -Z]);
  quad('side', [X, 0, Z], [X, 0, -Z], [X, h, -Z], [X, h, Z]);
  quad('side', [-X, 0, -Z], [-X, 0, Z], [-X, h, Z], [-X, h, -Z]);
  put('gable', [[-X, h, Z], [X, h, Z], [0, h + roof, Z]], [[0, 0], [1, 0], [0.5, 1]]);
  put('gable', [[X, h, -Z], [-X, h, -Z], [0, h + roof, -Z]], [[0, 0], [1, 0], [0.5, 1]]);
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wg.computeVertexNormals();
  g.add(new THREE.Mesh(wg, material(atlas, HOUSE.wall, { cut: true })));
  /* the roof: two slopes from the eaves (out past the walls) to the ridge, the tile repeated `rows` times up each slope */
  const k = roof / X, ex = X + eave, ey = h - eave * k, rz = Z + eave, slope = Math.hypot(ex, h + roof - ey), along = Math.max(1, Math.round(rows * 2 * rz / slope));
  const rp = [], ru = [];
  for (const s of [1, -1]){
    const a = [s * ex, ey, s * rz], b = [s * ex, ey, -s * rz], c = [0, h + roof, -s * rz], e = [0, h + roof, s * rz];
    for (const p of [a, b, c, a, c, e]) rp.push(...p);
    ru.push(0, 0, along, 0, along, rows, 0, 0, along, rows, 0, rows);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); rg.computeVertexNormals();
  g.add(new THREE.Mesh(rg, material(pics.roof, HOUSE.tiles, { rep: true, side: THREE.DoubleSide })));
  g.userData.dispose = () => g.traverse(m => { if (m.material){ if (m.material.map) m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); } });
  return g;
}
