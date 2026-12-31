/* A shape with each shared corner kept once (three.js: an index). Pieces are built with every triangle holding its own three corners; the graphics chip then works out the same corner up to six times.
   Only corners that match in everything (place, light, colour) are joined, and the triangles keep their order, so the picture is the same to the pixel. */
import * as THREE from 'three';

export function weld(g){
  const at = Object.values(g.attributes), n = g.attributes.position?.count || 0, size = at.reduce((s, a) => s + a.itemSize, 0);
  if (g.index || !n) return g;
  const row = new Float32Array(n * size), bits = new Int32Array(row.buffer); let o = 0;
  for (const a of at){ for (let i = 0; i < n; i++) for (let k = 0; k < a.itemSize; k++) row[i * size + o + k] = a.array[i * a.itemSize + k]; o += a.itemSize; }
  const mask = 2 ** Math.ceil(Math.log2(n * 2)) - 1, slots = new Int32Array(mask + 1), index = new Uint32Array(n), first = [];      /* (slots: a hash table of the corners kept, each as its number + 1) */
  const same = (a, b) => { for (let k = 0; k < size; k++) if (bits[a + k] !== bits[b + k]) return false; return true; };
  for (let i = 0; i < n; i++){
    const at0 = i * size; let h = 0; for (let k = 0; k < size; k++) h = Math.imul(h ^ bits[at0 + k], 0x9E3779B1) ^ (h >>> 15);
    for (h = (h ^ (h >>> 13)) & mask; slots[h] && !same(first[slots[h] - 1] * size, at0);) h = (h + 1) & mask;
    index[i] = (slots[h] ||= first.push(i)) - 1;
  }
  if (first.length > n * 0.8) return g;      /* (hard edges everywhere: nothing to win) */
  for (const [k, a] of Object.entries(g.attributes)){
    const s = a.itemSize, to = new a.array.constructor(first.length * s); first.forEach((from, i) => { for (let j = 0; j < s; j++) to[i * s + j] = a.array[from * s + j]; });
    g.setAttribute(k, new THREE.BufferAttribute(to, s, a.normalized));
  }
  return g.setIndex(new THREE.BufferAttribute(first.length < 65536 ? new Uint16Array(index) : index, 1));
}
/* a library model ready for a lit material: one saved without its light's directions gets them, a flat one for each triangle (as a copy; the model itself is shared) */
export function faceted(g){
  if (g.attributes.normal) return g;
  const o = g.index ? g.toNonIndexed() : g.clone(); o.computeVertexNormals(); return weld(o);
}
