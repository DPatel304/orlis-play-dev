/* Art slots (2026-12-10, the owner: "can we make it easy to 'swap' out art for each asset?"). Started as the AI art pilot (the owner:
   "do the pilot"; plan: the Orlis Play shared art kit for AI).

   Every picture is a SLOT, named by its file in app/src/assets/pictures/: autumn-tree.webp is the slot 'autumn-tree'. Games ask for the slot,
   never a file. To swap a piece's art everywhere, put a new picture in that folder under the same name. Other tries sit beside it as
   <slot>~<n>.webp (autumn-tree~2.webp): they ship (but not in the Windows app: toolbox/art-files-tv.js), are never drawn unless picked, and the Art picker (?artpick, ui/art-picker/art-picker.js)
   shows every slot with its versions so the owner can choose one on that screen (saved in localStorage 'orlis.artpick',
   { slot: 'autumn-tree~2' | 'code' }); its "Copy for Claude" list is how a pick becomes the slot's file for everyone.
   The folder is read at build time (import.meta.glob), so a new file needs no code change.

   The pictures are ON by default (the owner, 2026-12-10: "switch it now please"; Apple Catch and Leaf Pile are the games that use them).
   The way back to the code art: ?art=code in the address, or localStorage 'orlis.art' = 'code' (the Art picker's switch sets it;
   window.__setArt('ai' | 'code') flips it live, for the tools). A slot with no picture, one picked as 'code', one not loaded
   yet, or no Image at all (the Node tests) falls back to the code art, so a swap can never leave a hole. Credits: app/art/CREDITS.md. */

import { setPaintedSun } from '../games/assets/props.js';
import { drawLog } from './draw-log.js';
import { newCanvas } from './draw-cache.js';
import FOUND from './art-files.js';   /* (Node, or a Store game bundled without Vite: no pictures, the code art) */

/* every file by its name: 'autumn-tree' and 'autumn-tree~2' alike */
export const FILES = Object.fromEntries(Object.entries(FOUND).map(([path, url]) => [path.split('/').pop().replace(/\.webp$/, ''), url]));
/* the slots, each with its versions (the slot's own file first) */
export const SLOTS = {};
for (const name of Object.keys(FILES).sort()){ const slot = name.split('~')[0]; (SLOTS[slot] ||= []).push(name); }
for (const v of Object.values(SLOTS)) v.sort((a, b) => (a.includes('~') - b.includes('~')) || a.localeCompare(b, undefined, { numeric: true }));

const hasDom = typeof window !== 'undefined' && typeof Image !== 'undefined';
let mode = 'ai', picks = {};
if (hasDom){
  try {
    const q = new URLSearchParams(window.location.search).get('art');
    mode = q === 'ai' || q === 'code' ? q : (window.localStorage?.getItem('orlis.art') === 'code' ? 'code' : 'ai');
    picks = JSON.parse(window.localStorage?.getItem('orlis.artpick') || '{}') || {};
  } catch { mode = 'ai'; picks = {}; }
  window.__setArt = (m) => { mode = m === 'ai' ? 'ai' : 'code'; if (mode === 'ai') loadArt(); return mode; };
}

/* ONE PICTURE, SEVERAL COLOURS (the owner, 2026-12-12: "combine the trees so it's the same asset"): a slot here has no file of its own; it is
   another slot's picture recoloured in code the first time a game asks for it. 'tree-green' (Spring's tree, Save the Harvest's, Apple Catch's, Big Swing's)
   is the one tree, autumn-tree.webp, its bright leaf colours turned green; trunk and branches as painted. Swap the tree once, both seasons follow.
   (A pick in the Art picker still wins: tree-green~2 and ~3 are the old green trees.)
   The gumdrop aliens are one picture too, gumdrop-green.webp; the numbers are its green turned into each colour (gumdropPixel). */
const spring = (from) => ({ from, make: (im) => repaint(im, (p, i) => p.set(springPixel(p[i], p[i + 1], p[i + 2], p[i + 3]), i)) });
const gumdrop = (...rows) => ({ from: 'gumdrop-green', make: (im) => repaint(im, (p, i) => gumdropPixel(rows, p, i)) });
export const DERIVED = {
  'tree-green': spring('autumn-tree'),
  'tree-green-wide': spring('autumn-tree-wide'),
  'gumdrop-pink': gumdrop([-0.71, 0.85, 0.79, 17, 109], [0.07, 0.23, 0.95, -62, -7], [0.18, 0.42, 0.3, 25, -7]),
  'gumdrop-purple': gumdrop([0.09, 0.56, 0.42, -17, 67], [0.18, 0.26, 0.73, -43, -14], [-0.35, 0.82, 0.33, 49, 28]),
  'gumdrop-yellow': gumdrop([-0.85, 0.63, 1, 55, 105], [-0.31, 0.75, 0.73, -44, 22], [-0.32, -0.95, 2.56, -75, 17])
};
const derivedKey = (slot) => '=' + slot;
/* which file a slot draws: the owner's pick on this screen if it still exists, else the slot's own file (or its recolour); null = the code art */
export function chosen(slot){
  const p = picks[slot];
  if (p === 'code') return null;
  if (p && FILES[p]) return p;
  if (DERIVED[slot]) return chosen(DERIVED[slot].from) ? derivedKey(slot) : null;
  return FILES[slot] ? slot : (SLOTS[slot]?.[0] || null);
}
export const picksNow = () => ({ ...picks });
export function setPick(slot, name){
  if (!name || name === chosenDefault(slot)) delete picks[slot]; else picks[slot] = name;
  try { window.localStorage?.setItem('orlis.artpick', JSON.stringify(picks)); } catch {}
  if (mode === 'ai'){ const f = chosen(slot); if (f) loadOne(f); }
}
const chosenDefault = (slot) => (DERIVED[slot] ? derivedKey(slot) : FILES[slot] ? slot : SLOTS[slot]?.[0] || null);
/* is every slot drawing its own picture (painted art on, no other version picked)? Home's cover pictures (tools/cover-pictures.mjs) were drawn so */
export const artIsDefault = () => mode === 'ai' && Object.keys(picks).every(s => chosen(s) === chosenDefault(s));
/* (for the tools: app/tools/asset-scenes.mjs switches one slot at a time in a running game. Through every copy of this module the page has
   loaded: the dev server can hand a game a second copy, ?t=..., after a reload) */
if (hasDom){ const all = (window.__setPicks ||= []); all.push(setPick); window.__setPick = (slot, name) => all.forEach(f => f(slot, name)); }

const pics = {};
/* A downloaded game, in its sealed frame (services/sandbox.js), has no files to load: the app hands it the pictures' bytes (givePictureFiles) and
   each is opened the first time the game asks for it (lazy), so a game holds only the pictures it draws. */
let lazy = false;
const opening = new Map();      /* name -> the promise of it opened (or loaded) */
const asCanvas = (im) => { const cv = newCanvas(im.width, im.height); if (!cv) return im; cv.getContext('2d').drawImage(im, 0, 0); if (im.close) im.close(); return cv; };
function loadOne(name){
  if (name[0] === '='){ const f = chosen(DERIVED[name.slice(1)].from); return f && loadOne(f); }
  if (pics[name] || !FILES[name]) return;
  if (opening.has(name)) return opening.get(name);
  if (lazy){
    if (typeof createImageBitmap !== 'function') return;
    /* (kept as a canvas, not the decoded bitmap itself: a 3D game turns pictures into textures, and WebGL does not flip a bitmap the way
       it flips a canvas or a page picture, so a bitmap texture would come out upside down) */
    opening.set(name, createImageBitmap(FILES[name]).then((im) => { pics[name] = asCanvas(im); }, () => {}));
    return;
  }
  if (!hasDom) return;
  opening.set(name, new Promise((ok) => {
    const im = new Image(); im.decoding = 'async'; im.onload = () => { pics[name] = im; ok(); }; im.onerror = ok; im.src = FILES[name];
  }));
  return opening.get(name);
}
/* The app's side: every slot's picture as it is drawn on this screen (the owner's picks kept), as bytes to hand a sealed game. Fetched once
   and kept; {} when the code art is on or there is nothing to fetch. */
let filesOnce = null;
export function pictureFiles(){
  if (!hasDom || mode !== 'ai' || typeof fetch !== 'function') return Promise.resolve({});
  return (filesOnce ||= (async () => {
    const out = {};
    await Promise.all(Object.keys(SLOTS).map(async (slot) => {
      const f = chosen(slot); if (!f || f[0] === '=' || !FILES[f]) return;
      try { const r = await fetch(FILES[f]); if (r.ok) out[slot] = await r.blob(); } catch { /* (that one stays code art) */ }
    }));
    filesGot = out;
    return out;
  })().catch(() => { filesOnce = null; return {}; }));
}
/* the same, when it can be had at once: {} with nothing to give, the pictures once fetched, else null (pictureFiles() then) */
let filesGot = null;
export function picturesNow(){
  if (!hasDom || mode !== 'ai' || typeof fetch !== 'function') return {};
  if (!filesOnce) pictureFiles();
  return filesGot;
}
/* The sealed game's side: the pictures the app handed over, by slot ({ slot: Blob }). From then on the game draws the painted pieces, as
   built-in games do. Names only ever arrive here from the app. */
/* open: the slots the game's code names (the app reads them from it: services/sandbox.js), opened at once, so a game that bakes its scene once as it
   starts (a 3D game) has them then; answers the promise of those opened */
export function givePictureFiles(files, open = []){
  if (!files || typeof files !== 'object') return 0;
  let n = 0;
  for (const [slot, blob] of Object.entries(files)){
    if (typeof slot !== 'string' || !blob || typeof blob !== 'object' || typeof blob.size !== 'number') continue;
    FILES[slot] = blob; SLOTS[slot] = [slot]; n++;
  }
  if (n){ lazy = true; mode = 'ai'; }
  const now = (Array.isArray(open) ? open : []).filter(s => typeof s === 'string' && FILES[s]).slice(0, 64);
  now.forEach(loadOne);
  /* (a number at once when nothing is to open first, so a 2D or made game starts exactly as before; a promise only when the code names slots) */
  if (!now.length) return n;
  return Promise.all(now.map(s => opening.get(s))).then(() => n);
}
/* (the app's side: the slots of `files` a game's code names, itself or by a recolour of it, to open at once) */
export const slotsNamed = (code, files) => {
  const named = (s) => String(code).includes(`'${s}'`) || String(code).includes(`"${s}"`);
  return Object.keys(files || {}).filter(s => named(s) || Object.keys(DERIVED).some(d => DERIVED[d].from === s && named(d))).slice(0, 64);
};
/* (in a downloaded game's worker: where the runtime, kit/runtime/main.js, hands over the pictures the app sends) */
if (!hasDom && typeof self !== 'undefined' && typeof self.postMessage === 'function' && typeof importScripts === 'function'){
  try { Object.defineProperty(self, '__orlisGivePictures', { value: givePictureFiles, writable: false, configurable: false }); } catch {}
}
/* the picture under this name, if it has loaded; a recoloured slot is made from its picture the first time it is asked for (again if that
   picture was swapped), so a game that never draws it spends no time or memory on it */
const madeFrom = {};
function ready(name){
  if (name?.[0] === '='){
    const d = DERIVED[name.slice(1)], f = chosen(d.from);
    if (pics[f] && madeFrom[name] !== f){ madeFrom[name] = f; try { pics[name] = d.make(pics[f]); } catch { /* (no canvas: the code art) */ } }
  }
  return pics[name];
}
/* Load these slots' pictures (every slot's, with no list); a promise of them all. The app's page (index.html, data-art="later") starts with
   only the sun, which every scene draws, and its season's (home-season.js), and loads the rest when a game opens (main.js toGame); any other
   page (the tools) loads them all at once. */
export function loadArt(slots = [...Object.keys(SLOTS), ...Object.keys(DERIVED)]){
  if (mode !== 'ai' || !hasDom) return Promise.resolve();
  return Promise.all(slots.map((slot) => { const f = chosen(slot); return f && loadOne(f); }));
}
loadArt(hasDom && document.documentElement?.dataset?.art === 'later' ? ['sun'] : undefined);

/* a picture this app does not carry, downloaded with the game that draws it (services/game-files.js); a promise of it open */
export function givePicture(slot, url){
  FILES[slot] = url; SLOTS[slot] ||= [slot];
  delete pics[slot]; opening.delete(slot);
  return loadArt([slot, ...Object.keys(DERIVED).filter(d => DERIVED[d].from === slot)]);
}

/* is the pilot art on, and (when id is given) is that picture ready to draw? */
export const aiOn = (id) => mode === 'ai' && (!id || !!ready(chosen(id)) || (lazy && opens(id)));
export const pic = (id) => (mode === 'ai' ? ready(chosen(id)) || (lazy && opens(id)) || null : null);
/* (a sealed game: asked for a picture not open yet, it starts opening it; the code art draws until it is) */
function opens(id){ const f = chosen(id); if (f) loadOne(f); return false; }

/* the i-th tree of a row: every other one is the tree's low, wide sister ('autumn-tree-wide', 'tree-green-wide'), so a row does not repeat itself */
export const treeAt = (id, i) => (i % 2 && aiOn(id + '-wide') ? id + '-wide' : id);

/* draw a picture with its middle at (x, y), h pixels tall; o: { rot, flip (mirror left-right), sx, sy, alpha, w (a width: stretch to it), as (a relit copy to paint in its place, toolbox/sunlight.js) } */
export function drawPic(c, id, x, y, h, o = {}){
  const im = pic(id); if (!im) return false;
  const w = o.w || h * im.width / im.height;
  if (drawLog.on) drawLog.piece(c, id, x, y, w, h, o);
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
  if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.drawImage(o.as || im, -w / 2, -h / 2, w, h);
  c.restore();
  return true;
}

/* the autumn tree turned spring: its bright, strong leaf colours (reds, oranges, yellows) become yellow-greens, a little less strong and a
   little darker; the dark and dull parts (the trunk, the branches) stay as painted. The same sum as the one that made the first green tree
   by hand (2026-12-12), so the two seasons are one picture. */
export function springPixel(r, g, b, a = 255){
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx / 255, s = mx ? (mx - mn) / mx : 0;
  /* (the soft edge of the leaves, half see-through, is paler: it turns too, so no orange rim is left) */
  const edge = a < 230 ? 0.15 : 0;
  const fol = Math.min(1, Math.max(0, (v - 0.5 + edge) / 0.15)) * Math.min(1, Math.max(0, (s - 0.45 + edge) / 0.15));
  if (!fol) return [r, g, b];
  const d = Math.max(mx - mn, 1e-6);
  let h = (mx === r ? (((g - b) / d) % 6 + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6;
  if (h > 0.8) h -= 1;
  const t = Math.min(1, Math.max(0, h / 0.15)), nh = 0.235 + 0.05 * t, nv = v * (0.62 + 0.18 * t), ns = s * 0.66;
  const i = Math.floor(nh * 6) % 6, f = nh * 6 - Math.floor(nh * 6), P = nv * (1 - ns), Q = nv * (1 - f * ns), T = nv * (1 - (1 - f) * ns);
  const [R, G, B] = [[nv, T, P], [Q, nv, P], [P, nv, T], [P, Q, nv], [T, P, nv], [nv, P, Q]][i];
  return [r + (R * 255 - r) * fol, g + (G * 255 - g) * fol, b + (B * 255 - b) * fol].map(Math.round);
}
/* the green gumdrop in another colour: only its green parts turn (each row is a new red, green or blue: so much of the old three, plus a bit),
   and the cheeks, blush over green, get the row's last number on top. Ink, eyes, mouth and the yellow feelers stay as drawn. */
export function gumdropPixel(rows, p, i = 0){
  const r = p[i], g = p[i + 1], b = p[i + 2], blush = r - g < 60 && g > 120 && g < 212 && b > 120 && b < Math.max(r, g);
  const k = blush ? 1 : Math.min(1, (g - r) / 12) * Math.min(1, (g - 50) / 80), q = blush ? Math.min(1, Math.max(0, (r - g + 105) / 138)) : 0;
  if (blush || (g > r && g > 50)) for (let j = 0; j < 3; j++){ const m = rows[j]; p[i + j] += (m[0] * r + m[1] * g + m[2] * b + m[3] + m[4] * q - p[i + j]) * k; }
  return p;
}
/* a copy of a picture with every pixel put through `pixel`, which changes it in place */
function repaint(im, pixel){
  const cv = newCanvas(im.width, im.height), t = cv.getContext('2d'); t.drawImage(im, 0, 0);
  const d = t.getImageData(0, 0, cv.width, cv.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) if (p[i + 3]) pixel(p, i);
  t.putImageData(d, 0, 0);
  return cv;
}

/* a grey picture filled with one colour (a CSS colour from the palette), made once and kept: the light, mid and shade greys become
   light, mid and shade of that colour (multiply), the picture's own shape kept (destination-in) */
const tints = new Map();
export function tinted(id, col){
  const im = pic(id); if (!im) return null;
  const key = chosen(id) + '|' + col; let cv = tints.get(key);
  if (!cv){
    cv = newCanvas(im.width, im.height); if (!cv) return null;
    const t = cv.getContext('2d');
    t.drawImage(im, 0, 0);
    t.globalCompositeOperation = 'multiply'; t.fillStyle = col; t.fillRect(0, 0, cv.width, cv.height);
    t.globalCompositeOperation = 'lighter'; t.globalAlpha = 0.25; t.fillStyle = col; t.fillRect(0, 0, cv.width, cv.height);
    t.globalAlpha = 1; t.globalCompositeOperation = 'destination-in'; t.drawImage(im, 0, 0);
    tints.set(key, cv);
  }
  return cv;
}
/* a grey picture recoloured (the owner, 2026-12-11: "could these be one asset in several colours?"): only its grey parts (low colour, the
   body) take the colour, keeping their light and shade; the ink, the eyes, a green leaf and a brown stem stay as painted. Made once per
   colour and kept. col: a #rrggbb. */
const recols = new Map();
export function recoloured(id, col){
  const im = pic(id); if (!im) return null;
  const key = chosen(id) + '|' + col; let cv = recols.get(key);
  if (!cv){
    cv = newCanvas(im.width, im.height); if (!cv) return null;
    const t = cv.getContext('2d'); t.drawImage(im, 0, 0);
    try {
      const d = t.getImageData(0, 0, cv.width, cv.height), p = d.data;
      const to = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16));
      /* the body's middle grey maps to the colour itself (the apple is painted paler than the rest); darker greys to its shade, lighter ones toward white */
      const MID = id === 'apple-grey' ? 0.86 : 0.74;
      for (let i = 0; i < p.length; i += 4){
        if (!p[i + 3]) continue;
        const r = p[i], g = p[i + 1], b = p[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510;
        if (mx - mn > 46 || l < 0.3) continue;              /* (coloured or dark: the leaf, the stem, the ink, the eyes) */
        const k = l / MID;
        for (let j = 0; j < 3; j++) p[i + j] = k <= 1 ? to[j] * k : to[j] + (255 - to[j]) * Math.min(1, (k - 1) / (1 / MID - 1));
      }
      t.putImageData(d, 0, 0);
    } catch { /* (a picture the canvas can't read back: it stays grey) */ }
    recols.set(key, cv);
  }
  return cv;
}
export function drawRecoloured(c, id, col, x, y, h, o = {}){
  const cv = recoloured(id, col); if (!cv) return false;
  const w = h * cv.width / cv.height;
  if (drawLog.on) drawLog.piece(c, id, x, y, w, h, o);
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.sx || 1, o.sy || 1);
  if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.drawImage(cv, -w / 2, -h / 2, w, h);
  c.restore();
  return true;
}
export function drawTinted(c, id, col, x, y, h, o = {}){
  const cv = tinted(id, col); if (!cv) return false;
  const w = h * cv.width / cv.height;
  if (drawLog.on) drawLog.piece(c, id, x, y, w, h, o);
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.sx || 1, o.sy || 1);
  c.drawImage(cv, -w / 2, -h / 2, w, h);
  c.restore();
  return true;
}

/* the shared sun (games/assets/props.js drawSun) is the painted one when its picture is here: drawn upright, rocking by `rot`, warmed
   toward `col` (a #rrggbb, Pop Party's afternoon) when given */
setPaintedSun((c, h, rot, col) => {
  if (!drawPic(c, 'sun', 0, 0, h, { rot })) return false;
  if (col){ const a = c.globalAlpha; c.globalAlpha = a * 0.45; drawTinted(c, 'sun', col, 0, 0, h, { rot }); c.globalAlpha = a; }
  return true;
}, () => aiOn('sun'));
