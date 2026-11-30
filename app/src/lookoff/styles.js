/* The look-off's styles: a registry of the art modules, loaded when asked for, never all at once.

     A  flat 2D      today's Tiny Dash playroom art, plus the juice toolkit        art-a.js
     B  soft 2D      rounded, softly shaded, highlight and rim light               art-b.js
     C  3D toy                                                                     art-c.js
     D  3D soft and cute                                                           art-d.js

   `STYLES[id]()` returns a promise of the style's module. A module that cannot be loaded (it does not exist yet, a 3D one that cannot make its WebGL, a syntax error) is NOT an error for the
   game: `loadStyle` answers { id: 'A', ready: false, wanted: id } with style A's art, the chip shows the style as "not ready", and the game plays on in A.

   Why the loader is not a plain `import('./art-c.js')` for each: vite refuses to serve a module whose literal dynamic import does not exist, which would break the whole game while the 3D
   files are missing. `import.meta.glob` finds the files that do exist (in the dev server and in the build); outside vite (the tests, node) it is absent and a plain import is used. Once all four
   files exist this is the same as `{ A: () => import('./art-a.js'), ... }`. */
import { ZONE_IDS } from './slice.js';

export const KEYS = ['A', 'B', 'C', 'D'];
export const NAMES = { A: 'Flat 2D', B: 'Soft 2D', C: '3D toy', D: '3D soft and cute' };
/* the key that chooses each (1 to 4) */
export const KEY_OF = { A: '1', B: '2', C: '3', D: '4' };

const GLOB = (() => { try { return import.meta.glob('./art-*.js'); } catch (e){ return null; } })();
const load = (file) => GLOB ? (GLOB[file] ? GLOB[file]() : Promise.reject(new Error('no such style file: ' + file))) : import(/* @vite-ignore */ file);

export const STYLES = { A: () => load('./art-a.js'), B: () => load('./art-b.js'), C: () => load('./art-c.js'), D: () => load('./art-d.js') };

/* does a module's art carry what the Run engine reads (the interface in README.md)? Returns null if so, else why not. */
export function checkArt(art){
  if (!art || typeof art !== 'object') return 'no art';
  if (!art.stages || typeof art.stages !== 'object') return 'no stages';
  for (const id of ZONE_IDS) if (typeof art.stages[id] !== 'function') return 'no stage for ' + id;
  if (typeof art.runner !== 'function') return 'no runner';
  if (typeof art.dxFor !== 'function') return 'no dxFor';
  if (!art.warmPoses || typeof art.warmPoses !== 'object') return 'no warmPoses';
  return null;
}

/* The looks of one game: loads each style once and remembers it. registry: { id: () => Promise<module> } (the tests pass their own). */
export function createLooks(registry = STYLES){
  const cache = new Map();                        /* id -> Promise<{ id, ready, art, wanted, error }> */
  const fetchOne = async (id) => {
    const load1 = registry[id];
    if (typeof load1 !== 'function') return { id, ready: false, art: null, error: 'unknown style ' + id };
    try {
      const mod = await load1();
      const art = mod && (mod.art || mod.default);
      const bad = checkArt(art);
      if (bad) return { id, ready: false, art: null, error: bad };
      return { id, ready: true, art };
    } catch (e){ return { id, ready: false, art: null, error: e && e.message ? e.message : String(e) }; }
  };
  const get = (id) => { if (!cache.has(id)) cache.set(id, fetchOne(id)); return cache.get(id); };
  return {
    registry,
    /* { id, ready: true, art } for a style that loads; for one that does not, { id: 'A', ready: false, wanted: id, error, art: A's art } (style A is the fallback) */
    async loadStyle(id){
      const r = await get(id);
      if (r.ready) return r;
      const a = id === 'A' ? r : await get('A');
      return { id: 'A', ready: false, wanted: id, error: r.error, art: a.art };
    },
    forget(id){ cache.delete(id); }
  };
}
