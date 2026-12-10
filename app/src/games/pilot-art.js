/* The AI art pilot (2026-12-10, the owner: "do the pilot"; plan: the Orlis Play shared art kit for AI). Pictures made with an image
   model (ComfyUI, Juggernaut XL, on the owner's PC), cleaned up (trimmed, the backdrop's greens remapped to palette autumn colours for
   Leaf Pile) and kept in app/src/art/pilot/. Apple Catch and Leaf Pile draw them in place of their code art ONLY when the switch is on:

     ?art=ai in the address, or localStorage 'orlis.art' = 'ai' (window.__setArt('ai' | 'code') flips it live, for the tools).

   Off (the default) nothing changes: every game draws exactly as before. A picture that has not loaded yet (or no Image at all, as in
   the Node tests) falls back to the code art, so this can never leave a hole. Credits: app/art/CREDITS.md. */

const FILES = {
  'apple@red': new URL('../art/pilot/apple@red.webp', import.meta.url).href,
  'apple@golden': new URL('../art/pilot/apple@golden.webp', import.meta.url).href,
  'apple@orange': new URL('../art/pilot/apple@orange.webp', import.meta.url).href,
  'basket-back': new URL('../art/pilot/basket-back.webp', import.meta.url).href,
  'basket-front': new URL('../art/pilot/basket-front.webp', import.meta.url).href,
  'squirrel-run': new URL('../art/pilot/squirrel-run.webp', import.meta.url).href,
  'squirrel-sit': new URL('../art/pilot/squirrel-sit.webp', import.meta.url).href,
  'bluebird-up': new URL('../art/pilot/bluebird-up.webp', import.meta.url).href,
  'bluebird-down': new URL('../art/pilot/bluebird-down.webp', import.meta.url).href,
  'autumn-tree': new URL('../art/pilot/autumn-tree.webp', import.meta.url).href,
  'butterfly': new URL('../art/pilot/butterfly.webp', import.meta.url).href,
  'cloud-1': new URL('../art/pilot/cloud-1.webp', import.meta.url).href,
  'cloud-2': new URL('../art/pilot/cloud-2.webp', import.meta.url).href,
  'leaf': new URL('../art/pilot/leaf.webp', import.meta.url).href,
  'leaf-pile': new URL('../art/pilot/leaf-pile.webp', import.meta.url).href,
  'orchard-backdrop': new URL('../art/pilot/orchard-backdrop.webp', import.meta.url).href,
  'orchard-backdrop@autumn': new URL('../art/pilot/orchard-backdrop@autumn.webp', import.meta.url).href,
  'canopy-and-trunks': new URL('../art/pilot/canopy-and-trunks.webp', import.meta.url).href,
};

const hasDom = typeof window !== 'undefined' && typeof Image !== 'undefined';
let mode = 'code';
if (hasDom){
  try {
    const q = new URLSearchParams(window.location.search).get('art');
    mode = q === 'ai' || q === 'code' ? q : (window.localStorage?.getItem('orlis.art') === 'ai' ? 'ai' : 'code');
  } catch { mode = 'code'; }
  window.__setArt = (m) => { mode = m === 'ai' ? 'ai' : 'code'; if (mode === 'ai') load(); return mode; };
}

const pics = {};
let loading = false;
function load(){
  if (loading || !hasDom) return; loading = true;
  for (const [id, src] of Object.entries(FILES)){ const im = new Image(); im.decoding = 'async'; im.onload = () => { pics[id] = im; }; im.src = src; }
}
if (mode === 'ai') load();

/* is the pilot art on, and (when id is given) is that picture ready to draw? */
export const aiOn = (id) => mode === 'ai' && (!id || !!pics[id]);
export const pic = (id) => (mode === 'ai' ? pics[id] || null : null);

/* draw a picture with its middle at (x, y), h pixels tall; o: { rot, flip (mirror left-right), sx, sy, alpha, w (a width: stretch to it) } */
export function drawPic(c, id, x, y, h, o = {}){
  const im = pic(id); if (!im) return false;
  const w = o.w || h * im.width / im.height;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
  if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.drawImage(im, -w / 2, -h / 2, w, h);
  c.restore();
  return true;
}

/* a grey picture filled with one colour (a CSS colour from the palette), made once and kept: the light, mid and shade greys become
   light, mid and shade of that colour (multiply), the picture's own shape kept (destination-in) */
const tints = new Map();
export function tinted(id, col){
  const im = pic(id); if (!im) return null;
  const key = id + '|' + col; let cv = tints.get(key);
  if (!cv){
    cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
    const t = cv.getContext('2d');
    t.drawImage(im, 0, 0);
    t.globalCompositeOperation = 'multiply'; t.fillStyle = col; t.fillRect(0, 0, cv.width, cv.height);
    t.globalCompositeOperation = 'lighter'; t.globalAlpha = 0.25; t.fillStyle = col; t.fillRect(0, 0, cv.width, cv.height);
    t.globalAlpha = 1; t.globalCompositeOperation = 'destination-in'; t.drawImage(im, 0, 0);
    tints.set(key, cv);
  }
  return cv;
}
export function drawTinted(c, id, col, x, y, h, o = {}){
  const cv = tinted(id, col); if (!cv) return false;
  const w = h * cv.width / cv.height;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.sx || 1, o.sy || 1);
  c.drawImage(cv, -w / 2, -h / 2, w, h);
  c.restore();
  return true;
}
