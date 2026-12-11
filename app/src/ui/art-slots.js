/* Art slots (2026-12-10, the owner: "can we make it easy to 'swap' out art for each asset?"). Started as the AI art pilot (the owner:
   "do the pilot"; plan: the Orlis Play shared art kit for AI).

   Every picture is a SLOT, named by its file in app/src/art/pilot/: autumn-tree.webp is the slot 'autumn-tree'. Games ask for the slot,
   never a file. To swap a piece's art everywhere, put a new picture in that folder under the same name. Other tries sit beside it as
   <slot>~<n>.webp (autumn-tree~2.webp): they ship, are never drawn unless picked, and the Art picker (?artpick, ui/art-picker.js)
   shows every slot with its versions so the owner can choose one on that screen (saved in localStorage 'orlis.artpick',
   { slot: 'autumn-tree~2' | 'code' }); its "Copy for Claude" list is how a pick becomes the slot's file for everyone.
   The folder is read at build time (import.meta.glob), so a new file needs no code change.

   The pictures are ON by default (the owner, 2026-12-10: "switch it now please"; Apple Catch and Leaf Pile are the games that use them).
   The way back to the code art: ?art=code in the address, or localStorage 'orlis.art' = 'code' (the Art picker's switch sets it;
   window.__setArt('ai' | 'code') flips it live, for the tools). A slot with no picture, one picked as 'code', one not loaded
   yet, or no Image at all (the Node tests) falls back to the code art, so a swap can never leave a hole. Credits: app/art/CREDITS.md. */

let FOUND = {};
try { FOUND = import.meta.glob('../art/pilot/*.webp', { eager: true, query: '?url', import: 'default' }); } catch { FOUND = {}; }   /* (Node, or a Store game bundled without Vite: no glob, no pictures, the code art) */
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
  window.__setArt = (m) => { mode = m === 'ai' ? 'ai' : 'code'; if (mode === 'ai') load(); return mode; };
}

/* which file a slot draws: the owner's pick on this screen if it still exists, else the slot's own file; null = the code art */
export function chosen(slot){
  const p = picks[slot];
  if (p === 'code') return null;
  if (p && FILES[p]) return p;
  return FILES[slot] ? slot : (SLOTS[slot]?.[0] || null);
}
export const picksNow = () => ({ ...picks });
export function setPick(slot, name){
  if (!name || name === chosenDefault(slot)) delete picks[slot]; else picks[slot] = name;
  try { window.localStorage?.setItem('orlis.artpick', JSON.stringify(picks)); } catch {}
  if (mode === 'ai'){ const f = chosen(slot); if (f) loadOne(f); }
}
const chosenDefault = (slot) => (FILES[slot] ? slot : SLOTS[slot]?.[0] || null);
/* (for the tools: app/tools/asset-scenes.mjs switches one slot at a time in a running game. Through every copy of this module the page has
   loaded: the dev server can hand a game a second copy, ?t=..., after a reload) */
if (hasDom){ const all = (window.__setPicks ||= []); all.push(setPick); window.__setPick = (slot, name) => all.forEach(f => f(slot, name)); }

const pics = {};
let loading = false;
function loadOne(name){
  if (!hasDom || pics[name] || !FILES[name]) return;
  const im = new Image(); im.decoding = 'async'; im.onload = () => { pics[name] = im; }; im.src = FILES[name];
}
function load(){
  if (loading || !hasDom) return; loading = true;
  for (const slot of Object.keys(SLOTS)){ const f = chosen(slot); if (f) loadOne(f); }
}
if (mode === 'ai') load();

/* is the pilot art on, and (when id is given) is that picture ready to draw? */
export const aiOn = (id) => mode === 'ai' && (!id || !!pics[chosen(id)]);
export const pic = (id) => (mode === 'ai' ? pics[chosen(id)] || null : null);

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
  const key = chosen(id) + '|' + col; let cv = tints.get(key);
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
/* a grey picture recoloured (the owner, 2026-12-11: "could these be one asset in several colours?"): only its grey parts (low colour, the
   body) take the colour, keeping their light and shade; the ink, the eyes, a green leaf and a brown stem stay as painted. Made once per
   colour and kept. col: a #rrggbb. */
const recols = new Map();
export function recoloured(id, col){
  const im = pic(id); if (!im) return null;
  const key = chosen(id) + '|' + col; let cv = recols.get(key);
  if (!cv){
    cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
    const t = cv.getContext('2d'); t.drawImage(im, 0, 0);
    try {
      const d = t.getImageData(0, 0, cv.width, cv.height), p = d.data;
      const to = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16));
      /* the body's middle grey maps to the colour itself; darker greys to its shade, lighter ones toward white */
      const MID = 0.74;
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
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.sx || 1, o.sy || 1);
  if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.drawImage(cv, -w / 2, -h / 2, w, h);
  c.restore();
  return true;
}
export function drawTinted(c, id, col, x, y, h, o = {}){
  const cv = tinted(id, col); if (!cv) return false;
  const w = h * cv.width / cv.height;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.sx || 1, o.sy || 1);
  c.drawImage(cv, -w / 2, -h / 2, w, h);
  c.restore();
  return true;
}

/* a picture pushed back into the distance (the owner, 2026-12-11: "make that same asset look more muted, so it feels like it's in the
   background"): the picture with a veil of one colour (usually the sky's horizon) over it, amt 0..1, its shape kept. Made once per colour
   and amount, and kept. col: a CSS colour from the palette. */
const hazes = new Map();
export function hazed(id, col, amt){
  const im = pic(id); if (!im) return null;
  if (!(amt > 0)) return im;
  const key = chosen(id) + '|' + col + '|' + Math.round(amt * 100); let cv = hazes.get(key);
  if (!cv){
    cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
    const t = cv.getContext('2d'); t.drawImage(im, 0, 0);
    t.globalCompositeOperation = 'source-atop'; t.globalAlpha = Math.min(1, amt); t.fillStyle = col; t.fillRect(0, 0, cv.width, cv.height);
    hazes.set(key, cv);
  }
  return cv;
}
/* drawPic, hazed: o as drawPic's, plus o.haze (0..1) and o.col (the haze colour) */
export function drawHazed(c, id, x, y, h, o = {}){
  const cv = hazed(id, o.col, o.haze || 0); if (!cv) return false;
  const w = o.w || h * cv.width / cv.height;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
  if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.drawImage(cv, -w / 2, -h / 2, w, h);
  c.restore();
  return true;
}
/* a picture's top edge (for standing things on a stamped hill): topEdge(id)(u) = how far down from the picture's top its first solid pixel
   is in the column at u (0..1 across), as a share of its height. Read once from the picture and kept; 0 where it can't be read. */
const edges = new Map();
export function topEdge(id){
  const im = pic(id); if (!im) return () => 0;
  const key = chosen(id); let e = edges.get(key);
  if (!e){
    const N = 96; e = new Float32Array(N + 1);
    try {
      const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
      const t = cv.getContext('2d'); t.drawImage(im, 0, 0);
      const d = t.getImageData(0, 0, cv.width, cv.height).data;
      for (let k = 0; k <= N; k++){
        const x = Math.min(cv.width - 1, Math.round(k / N * (cv.width - 1)));
        let y = 0; while (y < cv.height && d[(y * cv.width + x) * 4 + 3] < 128) y++;
        e[k] = y / cv.height;
      }
    } catch { /* (unreadable: flat at the top) */ }
    edges.set(key, e);
  }
  return (u) => { const v = Math.max(0, Math.min(1, u)) * (e.length - 1), k = Math.min(e.length - 2, Math.floor(v)); return e[k] + (e[k + 1] - e[k]) * (v - k); };
}
