#!/usr/bin/env node
/* A lighter copy of a Blender model for the distance (Pterry Flight's dinosaurs, 2026-12-23): 'pterry-longneck' (6,480 triangles) gets 'pterry-longneck-far'
   with about a fifth of them. The corners that stay keep their place, normal and markings, so far away it is the same dinosaur. All the parts of one colour
   become one part, so the file stays small.

     cd app && node tools/far-models.mjs && node tools/pack-models.mjs        (run it again after tools/blender/pterry-dinos.py) */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'models'), KEEP = 0.2, ERROR = 0.2;
await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const slot of ['pterry-longneck', 'pterry-trike']){
  const parts = new Map(); let from = 0, to = 0;      /* a material's name -> its corners and triangles */
  for (const node of (await io.read(path.join(DIR, slot + '.glb'))).getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives() || []){
    const I = new Uint32Array(prim.getIndices().getArray()), P = new Float32Array(prim.getAttribute('POSITION').getArray());
    const [idx] = MeshoptSimplifier.simplify(I, P, 3, Math.ceil(I.length / 3 * KEEP) * 3, ERROR, ['Permissive']), [map] = MeshoptSimplifier.compactMesh(idx);
    const name = prim.getMaterial().getName(), at = parts.get(name) || { index: [] }; parts.set(name, at);
    const base = (at.POSITION || []).length / 3, move = new THREE.Matrix4().fromArray(node.getWorldMatrix()), turn = new THREE.Matrix3().getNormalMatrix(move);
    for (const sem of prim.listSemantics()){
      const a = prim.getAttribute(sem), to = at[sem] ||= []; at[sem + '/type'] = a.getType();
      map.forEach((q, i) => {
        if (q === 0xffffffff) return;
        const e = a.getElement(i, []), v = sem === 'POSITION' ? new THREE.Vector3(...e).applyMatrix4(move).toArray() : sem === 'NORMAL' ? new THREE.Vector3(...e).applyMatrix3(turn).normalize().toArray() : e;
        v.forEach((x, k) => { to[(base + q) * v.length + k] = x; });
      });
    }
    for (const i of idx) at.index.push(base + i);
    from += I.length / 3; to += idx.length / 3;
  }
  const doc = new Document(), buf = doc.createBuffer(), mesh = doc.createMesh(slot);
  for (const [name, at] of parts){
    const prim = doc.createPrimitive().setMaterial(doc.createMaterial(name)).setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(at.index)).setBuffer(buf));
    for (const sem of Object.keys(at).filter(k => at[k + '/type'])) prim.setAttribute(sem, doc.createAccessor().setType(at[sem + '/type']).setArray(new Float32Array(at[sem])).setBuffer(buf));
    mesh.addPrimitive(prim);
  }
  doc.createScene().addChild(doc.createNode(slot).setMesh(mesh));
  await io.write(path.join(DIR, slot + '-far.glb'), doc);
  console.log(slot, from, '->', to, 'triangles');
}
