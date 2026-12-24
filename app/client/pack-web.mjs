/* The app's own files packed so an installed app can take only the ones that changed (src-tauri/src/web.rs), instead of the whole installer:
     web-<version>.pack   every file of client/dist and dist-pad, each compressed, one after another
     web-<version>.json   what is where in it: { version, shell, files: [{ path, sha256, bytes, at, len }] } (signed by the workflow)
   shell is the app's Rust side (its git hash): an app with another one needs the installer.
   Run from app/, after client:web and build:pad: node client/pack-web.mjs <version> <shell> <folder> */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { brotliCompress, constants } from 'node:zlib';

const [version, shell, out] = process.argv.slice(2);
if (!version || !shell || !out) throw new Error('usage: node client/pack-web.mjs <version> <shell> <folder>');
const list = (dir, prefix) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
  .map(f => `${f.parentPath}/${f.name}`.replace(/\\/g, '/')).map(from => ({ from, path: prefix + from.slice(dir.length + 1) }));
/* (by kind: the code changes together, so it sits together and comes in one go) */
const kind = (p) => p.slice(p.lastIndexOf('.'));
const files = [...list('client/dist', ''), ...list('dist-pad', 'dist-pad/')]
  .sort((a, b) => kind(a.path).localeCompare(kind(b.path)) || a.path.localeCompare(b.path));
const squeeze = promisify(brotliCompress);
const packed = await Promise.all(files.map(async ({ from, path }) => {
  const raw = readFileSync(from);
  const data = await squeeze(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: raw.length > 5e6 ? 9 : 11 } });
  return { data, path, sha256: createHash('sha256').update(raw).digest('hex'), bytes: raw.length };
}));
let at = 0;
const index = packed.map(({ data, ...f }) => { const e = { ...f, at, len: data.length }; at += data.length; return e; });
writeFileSync(`${out}/web-${version}.pack`, Buffer.concat(packed.map(p => p.data)));
writeFileSync(`${out}/web-${version}.json`, JSON.stringify({ version, shell, files: index }));
console.log(`web-${version}.pack: ${index.length} files, ${(at / 1e6).toFixed(1)} MB`);
