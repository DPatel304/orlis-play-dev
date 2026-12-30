#!/usr/bin/env node
/* Pack the Blender models (the performance audit, 2026-12-15): every .glb in src/art/models/ is stored with meshopt compression
   (EXT_meshopt_compression), its numbers first rounded to steps too fine to see (`rounded`: Blender writes digits no screen can show, and they do
   not compress). Every triangle keeps its corners and its order; the only change the coder makes is which corner of a triangle is listed first
   (same triangle, same facing). toolbox/model-slots.js reads the files with three.js's meshopt decoder.

     cd app && node tools/pack-models.mjs            (packs the files not packed and rounded yet; the others are left alone)

   Run it after a Blender script (tools/blender/*.py) writes a model: test/model-slots.test.mjs fails on a model that is not packed.
   Each file is read back after packing and compared with the rounded original; if anything but the corner order differs, the file is left as it was
   and the tool says so (exit code 1). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'art', 'models');
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

/* a file is packed when its JSON says it needs the meshopt extension (read straight from the .glb's JSON chunk: also what the test checks) */
export const isPacked = (buf) => { const n = buf.readUInt32LE(12); return (JSON.parse(buf.subarray(20, 20 + n).toString('utf8')).extensionsRequired || []).includes('EXT_meshopt_compression'); };

/* Round a model's numbers in place; true if any changed. Positions: to 1/4096 of the model's size, and never coarser than 1/256 of a unit (the
   meadow and the beach are 200 and 410 units across); normals to 1/128; the light and markings (16 bits a channel) to 8 bits. */
export function rounded(doc){
  let changed = false;
  const to = (a, step) => { const x = a.getArray(), y = x.map(v => Math.round(v / step) * step); if (y.some((v, i) => v !== x[i])){ a.setArray(y); changed = true; } };
  const prims = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()), all = (k) => new Set(prims.map(p => p.getAttribute(k)).filter(Boolean));
  const size = Math.max(...[...all('POSITION')].flatMap(a => [...a.getMin([]), ...a.getMax([])]).map(Math.abs));
  for (const a of all('POSITION')) to(a, 2 ** Math.min(-8, Math.ceil(Math.log2(size)) - 12));
  for (const a of all('NORMAL')) to(a, 1 / 128);
  for (const a of all('COLOR_0')) if (a.getComponentType() === 5123) to(a, 257);
  return changed;
}

/* the same model: the same vertex data bit for bit, and the same triangles in the same order, each turned at most to start at another corner */
function same(a, b){
  const la = a.getRoot().listAccessors(), lb = b.getRoot().listAccessors();
  if (la.length !== lb.length) return 'a different number of accessors';
  const idx = new Set(a.getRoot().listMeshes().flatMap(m => m.listPrimitives()).map(p => p.getIndices()).filter(Boolean));
  for (let i = 0; i < la.length; i++){
    const x = la[i], y = lb[i], xa = x.getArray(), ya = y.getArray();
    if (x.getType() !== y.getType() || x.getComponentType() !== y.getComponentType() || x.getNormalized() !== y.getNormalized() || xa.length !== ya.length) return `accessor ${i} changed its type`;
    if (!idx.has(x)){ if (!Buffer.from(xa.buffer, xa.byteOffset, xa.byteLength).equals(Buffer.from(ya.buffer, ya.byteOffset, ya.byteLength))) return `accessor ${i}'s values changed`; continue; }
    for (let t = 0; t < xa.length; t += 3){
      const ok = [0, 1, 2].some(r => xa[t] === ya[t + r] && xa[t + 1] === ya[t + (r + 1) % 3] && xa[t + 2] === ya[t + (r + 2) % 3]);
      if (!ok) return `triangle ${t / 3} of accessor ${i} changed`;
    }
  }
  return null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)){
  let before = 0, after = 0, packed = 0, bad = 0;
  for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.glb')).sort()){
    const file = path.join(DIR, f), buf = fs.readFileSync(file);
    const doc = await io.readBinary(new Uint8Array(buf)), was = await io.readBinary(new Uint8Array(buf));
    rounded(was);
    if (!rounded(doc) && isPacked(buf)) continue;
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });   /* (QUANTIZE packs the data as it is; `rounded` is all that changes it) */
    const out = Buffer.from(await io.writeBinary(doc));
    const why = same(was, await io.readBinary(new Uint8Array(out)));
    if (why){ console.log(`NOT packed ${f}: ${why}`); bad++; continue; }
    fs.writeFileSync(file, out); packed++; before += buf.length; after += out.length;
    console.log(`packed ${f.padEnd(30)} ${(buf.length / 1024).toFixed(0).padStart(6)} KB -> ${(out.length / 1024).toFixed(0).padStart(5)} KB`);
  }
  console.log(packed ? `${packed} packed: ${(before / 1048576).toFixed(2)} MB -> ${(after / 1048576).toFixed(2)} MB` : 'every model is packed and rounded already');
  process.exit(bad ? 1 : 0);
}
