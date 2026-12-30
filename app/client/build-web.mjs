/* Builds the game files the Windows app carries inside it: client/dist,
   with the page, the code, the fonts, and the body-tracking runtime and
   model (from `npm run offline`), so the app plays with no internet.
   Run from app/: node client/build-web.mjs (npm run client:web). */
import { build } from 'vite';
import { execSync } from 'node:child_process';
import { existsSync, copyFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/* The tracking files, fetched once into public/ (git-ignored). */
if (!existsSync('public/wasm/vision_wasm_internal.js') || !existsSync('public/models/pose_landmarker_lite.task')){
  execSync('node fetch-assets.mjs', { stdio: 'inherit' });
}

/* The small stamp on the home screen: when this was built, from what. */
const sha = (() => { try { return execSync('git rev-parse --short HEAD').toString().trim(); } catch { return 'nogit'; } })();
const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' · ' + sha;

await build({
  logLevel: 'warn',
  define: { __BUILD__: JSON.stringify(stamp) },
  /* only each art slot's own picture, not the Art picker's other tries (src/toolbox/art-files-tv.js) */
  resolve: { alias: [{ find: /^\.\/art-files\.js$/, replacement: fileURLToPath(new URL('../src/toolbox/art-files-tv.js', import.meta.url)) }] },
  build: { outDir: 'client/dist', emptyOutDir: true, target: 'es2020', chunkSizeWarningLimit: 4000 }
});
/* Lighter updates: MediaPipe ships three builds of its tracking engine, and
   the app only ever loads one. FilesetResolver.forVisionTasks(dir) asks for
   the "module" build only when told to (we never do), and the "nosimd" build
   only on a browser without WebAssembly SIMD, which WebView2 always has. The
   two spares were 25 MB of every installer and every update (about 5 MB
   once compressed). public/wasm keeps all three, so `npm run dev` in any
   browser is unchanged.
   The hand model (7.8 MB, about 5.5 MB compressed) is only for the Testing
   switch "Exact hands", off unless the owner turns it on; with it on, the
   tracker already fetches the same file from Google's CDN the first time
   (pose.js `_handerReady`). */
rmSync('client/dist/models/hand_landmarker.task', { force: true });
for (const f of ['vision_wasm_module_internal.js', 'vision_wasm_module_internal.wasm',
                 'vision_wasm_nosimd_internal.js', 'vision_wasm_nosimd_internal.wasm']){
  rmSync(`client/dist/wasm/${f}`, { force: true });
}
/* the window shown while an update installs */
copyFileSync('client/updating.html', 'client/dist/updating.html');
for (const f of ['index.html', 'updating.html', 'wasm/vision_wasm_internal.js', 'wasm/vision_wasm_internal.wasm', 'wasm/vision_bundle.js',
                 'models/pose_landmarker_lite.task']){
  if (!existsSync(`client/dist/${f}`)) throw new Error(`client/dist/${f} is missing`);
}
console.log('client/dist  ' + stamp);
