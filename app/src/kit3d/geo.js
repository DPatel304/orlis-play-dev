/* Procedural geometry for the 3D kit (first made for the look-off's 3D styles, removed in 0119): boxes, rounded boxes, spheres, cylinders and so on, built in code (no model files). A `Parts` list collects pieces with a colour each and
   merges them into ONE geometry with vertex colours (one draw call for a whole toy, or a whole lap of scenery). Palette colours come in by name through `col()` (assets.color). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { color } from '../games/assets/palette.js';

const memo = new Map();
/* a palette colour as a three.js Color: col('toy.red'), col('fav.sky', 'shade') (the tone as in assets.color) */
export function col(name, tone){
  const k = tone ? name + '/' + tone : name;
  let c = memo.get(k);
  if (!c){ c = new THREE.Color(color(name, tone)); memo.set(k, c); }
  return c;
}
export const lerpCol = (a, b, k) => a.clone().lerp(b, k);

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
/* a transform from { x, y, z, rx, ry, rz, sx, sy, sz } */
export function matrixOf(o = {}, out = new THREE.Matrix4()){
  _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e);
  _p.set(o.x || 0, o.y || 0, o.z || 0); _s.set(o.sx == null ? 1 : o.sx, o.sy == null ? 1 : o.sy, o.sz == null ? 1 : o.sz);
  return out.compose(_p, _q, _s);
}

/* the shapes (sizes in RH); `r` is the rounding, `seg` how many segments the rounding has */
export const shapes = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  rbox: (w, h, d, r = 0.05, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, Math.min(w, h, d) / 2 - 1e-3)),
  sphere: (r, ws = 12, hs = 8) => new THREE.SphereGeometry(r, ws, hs),
  cyl: (rt, rb, h, seg = 12) => new THREE.CylinderGeometry(rt, rb, h, seg),
  cone: (r, h, seg = 12) => new THREE.ConeGeometry(r, h, seg),
  torus: (R, r, rs = 8, ts = 20, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc),
  capsule: (r, len, cs = 4, rs = 8) => new THREE.CapsuleGeometry(r, len, cs, rs)
};

/* a flat 5-point star, extruded (bevelled for a puffy one) */
export function starGeo(R = 0.5, r = 0.22, depth = 0.18, bevel = 0.06, curve = 2){
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++){ const a = i * Math.PI / 5 + Math.PI / 2, rr = i % 2 ? r : R; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: curve, curveSegments: 1 });
  g.translate(0, 0, -depth / 2);
  return g;
}

/* ---------- collecting pieces into one geometry ---------- */
export class Parts {
  constructor(){ this.list = []; this.tris = 0; }
  /* add a shape with a colour (a THREE.Color, or a palette name) and a transform { x y z rx ry rz sx sy sz } */
  add(geo, c, o){
    const colr = typeof c === 'string' ? col(c) : c;
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (o) g.applyMatrix4(matrixOf(o));
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++){ a[i * 3] = colr.r; a[i * 3 + 1] = colr.g; a[i * 3 + 2] = colr.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.list.push(g); this.tris += n / 3;
    if (geo !== g) geo.dispose();
    return this;
  }
  /* append an already built geometry (non-indexed, with position, normal and colour: what `build()` makes), moved by { x y z rx ry rz sx sy sz } */
  append(built, o){
    const g = built.clone(); if (o) g.applyMatrix4(matrixOf(o));
    this.list.push(g); this.tris += g.attributes.position.count / 3; return this;
  }
  /* the merged geometry (empty parts give an empty geometry) */
  build(){
    const g = this.list.length ? mergeGeometries(this.list, false) : new THREE.BufferGeometry();
    for (const p of this.list) p.dispose();
    this.list.length = 0;
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
/* the same shape with smooth (averaged) normals: what an outline hull needs, so it grows evenly and does not tear at the corners */
export const smoothed = (g) => toCreasedNormals(g, Math.PI);

/* a tint of a colour toward white (pastel) or toward the palette's shadow */
export const pastel = (c, k) => c.clone().lerp(col('shade.card'), k);

/* free a whole object tree */
export function disposeTree(root){
  const seen = new Set();
  root.traverse((o) => {
    if (o.geometry && !seen.has(o.geometry)){ seen.add(o.geometry); o.geometry.dispose(); }
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) if (!seen.has(m)){ seen.add(m); for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose(); }
    if (o.isInstancedMesh && o.dispose) o.dispose();
  });
}
