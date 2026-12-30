/* What a downloaded game of our own shares with the app while it plays (docs/game-kit.md, "Our own games, downloaded"): the parts that hold what is
   happening now (the players, the sound, who is who, the pictures already open, the one three.js). Everything else of the kit goes inside the
   game's file, so a change to the kit never holds a game back or alters one already out. */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), src = join(root, 'src');
export const LIVE = [
  'audio/sound', 'audio/songs', 'audio/songs/data', 'audio/cues', 'audio/voice', 'audio/beat-clock',
  'tracking/pose', 'tracking/pose-shared', 'tracking/tuning', 'tracking/away', 'tracking/switches',
  'games/common', 'games/hud', 'games/assets/props', 'stage/stage',
  'ui/crew', 'ui/handsmode', 'ui/frame-rate', 'ui/art-slots', 'ui/model-slots', 'ui/avatar-art', 'ui/accessories', 'ui/avatars', 'ui/draw-cache', 'ui/draw-log', 'ui/motion', 'ui/paper-cut'
];
/* the live parts by name: 'ui/crew' -> its file; 'three' -> itself. A name is written into every game already out, so it stays when its file moves:
   the ones called ui/ are in src/toolbox/ now */
const fileOf = (p) => p.replace(/^ui\//, 'toolbox/') + '.js';
export const liveParts = () => new Map([...LIVE.map(p => [p, join(src, fileOf(p))]), ['three', 'three']]);
for (const [p, file] of liveParts()) if (p !== 'three' && !existsSync(file)) throw new Error(`kit/live.mjs: no ${p}`);

/* what each live part exports */
let names = null;
export const exportsOf = () => (names ||= (async () => {
  const out = {};
  for (const [p, file] of liveParts()){
    const r = await build({ stdin: { contents: `export * from ${JSON.stringify(file)}`, resolveDir: root }, bundle: true, write: false, metafile: true, format: 'esm', outdir: '/', logLevel: 'silent', external: ['virtual:*'],
      loader: Object.fromEntries(['.ogg', '.webp', '.glb', '.webm', '.mp3', '.woff2', '.css'].map(e => [e, 'empty'])) });
    out[p] = Object.values(r.metafile.outputs)[0].exports;
  }
  return out;
})());

/* esbuild: a live part is asked of the app as each name is needed: orlis("ui/crew","crew") */
export const fromApp = {
  name: 'orlis-live',
  setup(b){
    const byFile = new Map([...liveParts()].map(([p, f]) => [f, p]));
    b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'orlis-live', sideEffects: false }));
    b.onResolve({ filter: /^\.|^\// }, (a) => { const p = byFile.get(resolve(a.resolveDir, a.path)); return p ? { path: p, namespace: 'orlis-live', sideEffects: false } : undefined; });
    /* (the app's own modules only declare things, so a game carries just the parts it uses) */
    b.onResolve({ filter: /^\.|^\// }, (a) => { const path = resolve(a.resolveDir, a.path); return path.startsWith(src) && a.kind !== 'entry-point' ? { path, sideEffects: false } : undefined; });
    b.onLoad({ filter: /.*/, namespace: 'orlis-live' }, async ({ path }) => ({ loader: 'js',
      contents: (await exportsOf())[path].map((n, i) => `const _${i} = /* @__PURE__ */ orlis(${JSON.stringify(path)}, ${JSON.stringify(n)}); export { _${i} as ${n} };`).join('\n') }));
  }
};
/* what a packed game asks of the app: ["ui/crew crew", ...] (the app checks it has them all before it starts the game) */
export const needsOf = (code) => [...new Set([...code.matchAll(/orlis\("([a-z0-9/-]+)","([\w$]+)"\)/gi)].map(m => `${m[1]} ${m[2]}`))].sort();
/* the app's side (vite.config.js): every live part, loaded when a downloaded game first needs it */
export const liveModule = (at = (file) => `/src/${file}`) => `export default {${[...liveParts().keys()].map(p => `'${p}': () => import('${p === 'three' ? p : at(fileOf(p))}')`).join(', ')}};`;
