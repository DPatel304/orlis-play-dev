/* The 3D model files by slot, and which families of them a game's code names: only the names, so the app can ask (services/sandbox.js) without
   loading three.js. The models themselves: toolbox/model-slots.js. */
let FOUND = {};
try { FOUND = import.meta.glob(['../assets/models/*.glb', '../games/*/art/*.glb'], { eager: true, query: '?url', import: 'default' }); } catch { FOUND = {}; }   /* (Node: no glob, no models) */
export const MODEL_FILES = Object.fromEntries(Object.entries(FOUND).map(([path, url]) => [path.split('/').pop().replace(/\.glb$/, ''), url]));

export const family = (slot) => slot.split('-')[0] + '-';
export const modelFamilies = (code) => [...new Set(Object.keys(MODEL_FILES).map(family))].filter(f => String(code || '').includes(`'${f}`) || String(code || '').includes(`"${f}`) || String(code || '').includes('`' + f));
