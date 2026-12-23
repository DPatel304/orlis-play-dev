/* Orlis Server.exe in parts, so a running server updating itself downloads only what changed (src/update.js). Of its 107 MB, 86 are Node
   itself and 18 the asset review page's files (dist/*.gen.json), and most builds change neither.
     node parts.mjs <exe> <out> <base url> [<list of the files already up>]
   Writes <out>/parts.json, [{ bytes, sha256, head, url }] in order (head: its first 64 bytes, to find it by in the exe that's running), and
   <out>/part-<hash>.br, compressed, for each part that isn't up already. */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { brotliCompressSync, constants } from 'node:zlib';
import { pathToFileURL } from 'node:url';

/* Where to cut: round Node's own code and data (from its first section up to its resources, which is where the server is stamped in), and
   round each big data file. */
export function split(exe, data = []){
  const pe = exe.readUInt32LE(0x3c), first = pe + 24 + exe.readUInt16LE(pe + 20), cuts = new Set([0, exe.length]);
  const sections = Array.from({ length: exe.readUInt16LE(pe + 6) }, (_, i) => first + 40 * i)
    .map(at => ({ name: exe.toString('latin1', at, at + 8).replace(/\0+$/, ''), at: exe.readUInt32LE(at + 20) }));
  cuts.add(sections[0].at).add(sections.find(s => s.name === '.rsrc').at);
  for (const d of data){ const at = exe.indexOf(d); if (at >= 0) cuts.add(at).add(at + d.length); }
  const at = [...cuts].sort((a, b) => a - b);
  return at.slice(1).map((end, i) => exe.subarray(at[i], end));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href){
  const [exe, out, base, list] = process.argv.slice(2);
  const up = new Set(list && existsSync(list) ? readFileSync(list, 'utf8').split(/\r?\n/) : []);
  mkdirSync(out, { recursive: true });
  const data = readdirSync('dist').filter(f => f.endsWith('.gen.json')).map(f => readFileSync(`dist/${f}`));
  const parts = split(readFileSync(exe), data).map(p => {
    const sha256 = createHash('sha256').update(p).digest('hex'), name = `part-${sha256.slice(0, 16)}.br`;
    if (!up.has(name)){
      const z = brotliCompressSync(p, { params: { [constants.BROTLI_PARAM_QUALITY]: 9, [constants.BROTLI_PARAM_LGWIN]: 24 } });
      writeFileSync(`${out}/${name}`, z);
      console.log(`${name}: ${p.length} bytes, ${z.length} to download`);
    } else console.log(`${name}: ${p.length} bytes, already up`);
    return { bytes: p.length, sha256, head: p.subarray(0, 64).toString('base64'), url: `${base}/${name}` };
  });
  writeFileSync(`${out}/parts.json`, JSON.stringify(parts));
}
