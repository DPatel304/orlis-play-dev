/* Module resolution hooks. Two of the src dependencies only exist in a
   browser; both are redirected here so the rest of the tree loads under Node
   without touching src/. */

const VISION = new URL('./stub-vision.mjs', import.meta.url).href;
const SOUND  = new URL('./stub-sound.mjs',  import.meta.url).href;

/* The shared kit library (vite.config.js builds it into the app): under Node, built the same way when a test asks for it. */
const KIT_LIB = 'orlis-kit-lib:lib.js', BUILT_IN = 'orlis-built-in:built-in.js';

export async function resolve(specifier, context, next){
  if (specifier === 'virtual:orlis-kit-lib') return { url: KIT_LIB, shortCircuit: true, format: 'module' };
  /* (what the built-in games are: nothing under Node, as in development; a test sets it with setBuiltInSources) */
  if (specifier === 'virtual:orlis-built-in') return { url: BUILT_IN, shortCircuit: true, format: 'module' };
  if (specifier === 'virtual:orlis-live') return { url: 'orlis-live:live.js', shortCircuit: true, format: 'module' };
  if (specifier === '@mediapipe/tasks-vision'){
    return { url: VISION, shortCircuit: true, format: 'module' };
  }
  const resolved = await next(specifier, context);
  if (resolved.url.endsWith('/src/audio/sound.js')){
    return { url: SOUND, shortCircuit: true, format: 'module' };
  }
  return resolved;
}

export async function load(url, context, next){
  if (url === KIT_LIB){
    const { bundleLib } = await import('../../kit/build-orlis.mjs');
    return { format: 'module', shortCircuit: true, source: `export default ${JSON.stringify(await bundleLib())};` };
  }
  if (url === 'orlis-live:live.js') return { format: 'module', shortCircuit: true, source: (await import('../../kit/live.mjs')).liveModule((file) => new URL(`../../src/${file}`, import.meta.url).href) };
  if (url === BUILT_IN) return { format: 'module', shortCircuit: true, source: 'export default { dev: true };' };
  /* (the catalogue: the app loads a game's code when it starts; under Node every game's code is loaded with the catalogue, so a test finds it there, as before) */
  if (url.endsWith('/src/games/index.js')){
    const r = await next(url, context);
    return { ...r, source: String(r.source) + '\nawait loadAll(true);\n' };
  }
  return next(url, context);
}
