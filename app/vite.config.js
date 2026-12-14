import { bundleLib } from './kit/build-orlis.mjs';

/* The shared kit library (kit/runtime/lib.js): built with the app, and loaded by the sandbox the first time a kit 3 Store game
   starts (src/ui/sandbox.js), so a downloaded game carries only its own code. */
const LIB = 'virtual:orlis-kit-lib';
const kitLibrary = {
  name: 'orlis-kit-library',
  resolveId: (id) => id === LIB ? '\0' + LIB : null,
  async load(id){ if (id === '\0' + LIB) return `export default ${JSON.stringify(await bundleLib())};`; }
};

export default {
  server: { host: true, port: 5173 },
  build: { target: 'es2020' },
  plugins: [kitLibrary]
};
