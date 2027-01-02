/* Game covers, like a games console's: one big picture of the game, and its
   name on it in a bold title.

   The built-in games each have their own cover art - a poster moment drawn
   from the game's own pieces (its balloons, its bear, its whale): the game's
   `cover(c, W, H)`. tools/cover-pictures.mjs draws it once into small pictures
   in the game's folder, so Home shows a picture and needs none of the games'
   code to start. Any other game gets a picture of itself instead, zoomed in
   below the words a game shows while it plays. The title goes on top in one of
   five styles: all cream with a dark outline (one family), each with its own
   tilt, layout and a touch of the game's colour. */
import { GAMES, LABS, SOURCES, about, byId, loadGame } from '../games/index.js';
import { artIsDefault, loadArt } from './art-slots.js';
import { still as stillOf } from './trailer.js';

const TAU = Math.PI * 2;

/* ---------- the built-in games' cover pictures (tools/cover-pictures.mjs): games/<id>/cover.webp, cover-wide.webp and cover-big.webp ---------- */
let FILES = {};
try { FILES = import.meta.glob('../games/*/cover*.webp', { eager: true, query: '?url', import: 'default' }); } catch { FILES = {}; }
const file = (id, which = '') => FILES[`../games/${id}/cover${which}.webp`] || null;
/* cover pictures of a game newer than this app, downloaded with the list (services/game-files.js): name is 'leaf-pile', 'leaf-pile-wide' or 'leaf-pile-big' */
export const COVERS = Object.keys(FILES).map(f => f.replace(/^.*games\/(.*)\/cover(.*)\.webp$/, '$1$2'));
export const giveCover = (name, url) => { const [, id, which = ''] = name.match(/^(.*?)(-wide|-big)?$/); FILES[`../games/${id}/cover${which}.webp`] = url; };
/* an app whose games are downloaded (kit/download-build.mjs) carries only the covers Home's tiles show: a game's wide scene and moving preview come the first time they are wanted, and stay.
   wanted('cover/leaf-pile-wide'): a promise, is it here now? services/own-games.js puts in the way to get one */
let get = async () => false;
export const coversFrom = (way) => { get = way; };
export const wanted = (name) => get(name);
/* does the game have cover art of its own (every game of ours on Home and in LABS; never a Store game, nor one made in Create)? */
export const hasArt = (id) => !!file(id) || (id in SOURCES && [...GAMES, ...LABS].some(g => g.id === id));
/* its pictures: { square (the tile's close-up, 0174), big (the same close-up at the box's big spot's shape, 916 x 1104, or null: only BIG_GAMES have one), wide (the whole scene, 16:9, or null: not here yet) }, or null when
   there are none to use (in Node, or the Art picker is showing other versions than the pictures were drawn with): the cover is then drawn here (liveArt, drawCover) */
export const coverPics = (id) => (hasArt(id) && file(id) && artIsDefault() ? { square: file(id), big: file(id, '-big'), wide: file(id, '-wide') } : null);
/* a game's moving preview (ui/menu/tile-clip.js plays it), in the app or downloaded like the covers */
let CLIP_FILES = {};
try { CLIP_FILES = import.meta.glob('../games/*/clip.webm', { eager: true, query: '?url', import: 'default' }); } catch { CLIP_FILES = {}; }
const clipAt = (id) => `../games/${id}/clip.webm`;
export const CLIPS = Object.keys(CLIP_FILES).map(f => f.split('/')[2]);
export const giveClip = (id, url) => { CLIP_FILES[clipAt(id)] = url; };
export const clipOf = (id) => (coverPics(id) && CLIP_FILES[clipAt(id)]) || null;
/* a cover drawn here needs its game's code and the painted art: liveArt(id) loads them, liveNow(id) says they have come */
const live = new Map();
export const liveArt = (id) => { if (!live.has(id)) live.set(id, Promise.all([loadGame(byId(id)), loadArt()]).then(() => { live.set(id, true); })); return live.get(id); };
export const liveNow = (id) => live.get(id) === true;
/* a built-in game's cover, drawn now: { art, cover } or null. `close`: cut to the game's own close-up (its `coverClose`, 0174: [x, y, size], the square of the square cover that Home's and
   All games' tiles show, so the tiles don't look alike). A game with no `cover` of its own gets a picture of it playing */
export function drawCover(g, { close = false, ...o } = {}){
  const game = byId(g.id); if (!game || !game.create) return null;
  return makeCover(g, game.cover ? { ...o, paint: game.cover, close: close && about(g).coverClose } : { ...o, still: stillOf(game) });
}
/* a built-in game's whole art (no title), w x h, as something to draw: its wide picture once loaded, else drawn here */
export async function artImage(id, w = 960, h = 540){
  let p = coverPics(id);
  if (p && !p.wide && await wanted(`cover/${id}-wide`)) p = coverPics(id);
  if (p) return new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = p.wide || p.square; });
  await liveArt(id); const made = drawCover({ id, name: '' }, { w, h });
  return made && made.art;
}

/* ---------- the titles: five styles, one family ---------- */
const INK = '#16161d';
const FONT = '"Segoe UI Black", "Arial Black", "Segoe UI", Inter, system-ui, sans-serif';
const lines = (name, max) => {
  const words = name.toUpperCase().split(/\s+/);
  if (name.length <= max || words.length < 2) return [words.join(' ')];
  let best = null;
  for (let k = 1; k < words.length; k++){ const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '); const m = Math.max(a.length, b.length); if (!best || m < best.m) best = { m, ls: [a, b] }; }
  return best.ls;
};
const cream = (c, y, size) => { const g = c.createLinearGradient(0, y - size * 0.8, 0, y); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#fff1c2'); return g; };
/* the words, outlined, with a solid shadow of `drop` below them */
function word(c, t, x, y, size, drop, dx = 0, dy = size * 0.07){
  c.lineJoin = 'round';
  if (drop){ c.lineWidth = size * 0.16; c.strokeStyle = INK; c.strokeText(t, x + dx, y + dy); c.fillStyle = drop; c.fillText(t, x + dx, y + dy); }
  c.lineWidth = size * 0.11; c.strokeStyle = INK; c.strokeText(t, x, y);
  c.fillStyle = cream(c, y, size); c.fillText(t, x, y);
}
/* fit: the size that keeps the longest line inside `width` */
function fit(c, ls, size, width, style = ''){
  c.font = `${style} 900 ${size}px ${FONT}`;
  const w = Math.max(...ls.map(l => c.measureText(l).width));
  return w > width ? size * width / w : size;
}
const shade = (c, W, H, from = 0.45) => { const g = c.createLinearGradient(0, H * from, 0, H); g.addColorStop(0, 'rgba(12,10,30,0)'); g.addColorStop(1, 'rgba(12,10,30,.6)'); c.fillStyle = g; c.fillRect(0, 0, W, H); };

/* The titles (the owner, 2026-12-14: five styles, "it doesn't have to be all at the bottom left"; one lettering): five styles, each placed in
   one of four spots, all in the same cream letters with an ink edge and a drop in the game's colour, about the same size on every cover
   (a name of more than about 14 letters goes on two lines). No ribbons. `where`: 'bl' bottom left, 'bc' bottom centre, 'br' bottom right,
   'tl' top left (kept short of the top right, where the Get pill goes). */
const shadeTop = (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H * 0.5); g.addColorStop(0, 'rgba(12,10,30,.5)'); g.addColorStop(1, 'rgba(12,10,30,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); };
/* lay the title's lines (each [text, size, italic, tilt]) as a block in its spot; paint(line, x, y) draws one line at its left baseline */
function lay(c, W, H, where, rows, paint, extra = 0){
  const top = where === 'tl';
  if (top) shadeTop(c, W, H); else shade(c, W, H);
  const widths = rows.map(([t, size, it]) => { c.font = `${it ? 'italic ' : ''}900 ${size}px ${FONT}`; return c.measureText(t).width; });
  const bw = Math.max(...widths) + extra, gap = (i) => rows[i][1] * 0.92;
  const total = rows.reduce((a, r, i) => a + (i ? gap(i) : 0), 0);
  const x0 = where === 'bc' ? (W - bw) / 2 : where === 'br' ? W * 0.95 - bw : W * 0.055;
  let y = top ? H * 0.08 + rows[0][1] * 0.85 : H * 0.9 - total;
  rows.forEach((r, i) => { if (i) y += gap(i); const x = where === 'bc' ? (W - widths[i] - (i === rows.length - 1 ? extra : 0)) / 2 : where === 'br' ? W * 0.95 - widths[i] - (i === rows.length - 1 ? extra : 0) : x0; paint(r, x, y, i); });
}
const lineRows = (c, W, H, name, k, italic, max = 14) => { const ls = lines(name, max), size = fit(c, ls, H * k, W * 0.84, italic ? 'italic' : ''); return ls.map(l => [l, size, italic]); };
export const TITLES = {
  /* 1: straight */
  straight(c, W, H, name, col, where = 'bl'){
    lay(c, W, H, where, lineRows(c, W, H, name, 0.16, false), ([t, size], x, y) => { c.font = `900 ${size}px ${FONT}`; c.textBaseline = 'alphabetic'; word(c, t, x, y, size, col); });
  },
  /* 2: tilted, italic */
  tilt(c, W, H, name, col, where = 'bl'){
    lay(c, W, H, where, lineRows(c, W, H, name, 0.16, true), ([t, size], x, y) => { c.save(); c.translate(x, y); c.rotate(-0.045); c.font = `italic 900 ${size}px ${FONT}`; c.textBaseline = 'alphabetic'; word(c, t, 0, 0, size, col); c.restore(); });
  },
  /* 3: stacked, the last word biggest */
  stack(c, W, H, name, col, where = 'bl'){
    const ws = name.toUpperCase().split(/\s+/), last = ws.pop(), first = ws.join(' ');
    const big = fit(c, [last], H * 0.2, W * 0.8), small = first ? fit(c, [first], big * 0.55, W * 0.8) : 0;
    const rows = first ? [[first, small, false], [last, big, false]] : [[last, big, false]];
    lay(c, W, H, where, rows, ([t, size], x, y) => { c.font = `900 ${size}px ${FONT}`; c.textBaseline = 'alphabetic'; word(c, t, x, y, size, col, size * 0.06, size * 0.06); });
  },
  /* 4: a deep stepped 3D drop in the game's colour */
  deep(c, W, H, name, col, where = 'bc'){
    lay(c, W, H, where, lineRows(c, W, H, name, 0.16, false), ([t, size], x, y) => {
      c.font = `900 ${size}px ${FONT}`; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
      for (let k = 5; k >= 1; k--){ c.lineWidth = size * 0.12; c.strokeStyle = INK; c.strokeText(t, x, y + k * size * 0.025); c.fillStyle = col; c.fillText(t, x, y + k * size * 0.025); }
      word(c, t, x, y, size, null);
    });
  },
  /* 5: tipped the other way, with a sparkle after the last line */
  sparkle(c, W, H, name, col, where = 'br'){
    const rows = lineRows(c, W, H, name, 0.15, true, 12), size = rows[0][1];
    lay(c, W, H, where, rows, ([t, sz], x, y, i) => {
      c.save(); c.translate(x, y); c.rotate(0.035); c.font = `italic 900 ${sz}px ${FONT}`; c.textBaseline = 'alphabetic'; word(c, t, 0, 0, sz, col);
      if (i === rows.length - 1){
        const w = c.measureText(t).width, sx = w + sz * 0.4, sy = -sz * 0.62, r = sz * 0.32;
        c.fillStyle = '#fff1c2'; c.strokeStyle = INK; c.lineWidth = sz * 0.06;
        c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.38 : r; c.lineTo(sx + Math.cos(a) * q, sy + Math.sin(a) * q); } c.closePath(); c.stroke(); c.fill();
      }
      c.restore();
    }, size * 0.75);
  }
};
/* a game's `coverTitle` (style, spot, and the title's colour: the game's own, a little deeper); any other game by its id (always the same pair) */
const ORDER = [['straight', 'bl'], ['tilt', 'bl'], ['stack', 'bl'], ['deep', 'bc'], ['sparkle', 'br'], ['straight', 'br'], ['tilt', 'tl']];
const pairOf = (id) => about({ id }).coverTitle || ORDER[[...String(id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % ORDER.length];
export const styleOf = (id) => pairOf(id)[0];
export const spotOf = (id) => pairOf(id)[1];

/* The art for a game that has no cover of its own (a creator's first versions): its look's two colours, soft
   circles, and a big sparkle - the title then goes on in one of the cover styles, like every other cover. */
export function generatedArt(cols = ['#8b7cff', '#4cc3e8'], w = 960, h = 600){
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext && cv.getContext('2d'); if (!c) return null;
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1] || cols[0]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,.16)';
  for (const [x, y, r] of [[0.15, 0.25, 0.22], [0.82, 0.18, 0.16], [0.7, 0.78, 0.28], [0.3, 0.9, 0.12]]){ c.beginPath(); c.arc(w * x, h * y, h * r, 0, TAU); c.fill(); }
  /* the sparkle */
  c.save(); c.translate(w * 0.7, h * 0.36); c.fillStyle = 'rgba(255,255,255,.55)';
  const R = h * 0.3, r = R * 0.22; c.beginPath();
  for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4 - Math.PI / 2, d = i % 2 ? r : R; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
  c.closePath(); c.fill(); c.restore();
  return cv;
}

/* A creator's cover (an SVG picture, no words) as an image to draw. Loaded
   as a picture, so nothing in it can run; checked first all the same. */
const UNSAFE_COVER = /<\s*script|\bon\w+\s*=|javascript:|<\s*foreign|href|<\s*image|<\s*style|<\s*text|<\s*tspan|<\s*use\b|url\(\s*['"]?(?!#)/i;
export const coverSvgOk = (svg) => typeof svg === 'string' && svg.length > 20 && svg.length <= 12000 && /^\s*<svg[\s>]/i.test(svg) && !UNSAFE_COVER.test(svg);
export function svgImage(svg){
  return new Promise((ok) => {
    if (typeof Image === 'undefined' || !coverSvgOk(svg)) return ok(null);
    const im = new Image();
    im.onload = () => ok(im); im.onerror = () => ok(null);
    const s = /xmlns\s*=/.test(svg) ? svg : svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  });
}
/* `paint(c, w, h)` draws the art (a game's `cover`); `close` (0174): [x, y, size], cut it to that square of it: drawn bigger first
   (up to 3072 px), so the close-up stays sharp. `art`: a picture to cut to fill instead; `still`: a picture of the game playing, zoomed in below its words */
export function makeCover(g, { paint = null, still = null, art: own = null, accent = '#6d5efc', w = 960, h = 600, close = null } = {}){
  if (typeof document === 'undefined') return null;
  const art = document.createElement('canvas'); art.width = w; art.height = h;
  const c = art.getContext && art.getContext('2d'); if (!c) return null;
  if (paint && close){
    try {
      const [x, y, s] = close, bw = Math.min(3072, Math.round(w / s)), bh = Math.min(3072, Math.round(h / s));
      const big = document.createElement('canvas'); big.width = bw; big.height = bh;
      paint(big.getContext('2d'), bw, bh);
      c.drawImage(big, x * bw, y * bh, s * bw, s * bh, 0, 0, w, h);
    } catch (e){ return null; }
  }
  else if (paint){ try { paint(c, w, h); } catch (e){ return null; } }
  else if (own){
    try {
      /* (cut to fill, never stretched: a 16:10 picture on a 16:9 screen loses a little off its top and bottom) */
      const iw = own.naturalWidth || own.width || w, ih = own.naturalHeight || own.height || h, k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k;
      c.drawImage(own, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, w, h);
    } catch (e){ return null; }
  }
  else if (still){
    const sy = still.height * 0.26, sh = still.height - sy, sw = Math.min(still.width, sh * w / h), sx = (still.width - sw) / 2;
    c.drawImage(still, sx, sy, sw, sh * sw / (sh * w / h), 0, 0, w, h);
  } else return null;
  const cover = document.createElement('canvas'); cover.width = w; cover.height = h;
  const cc = cover.getContext('2d');
  cc.drawImage(art, 0, 0);
  try { TITLES[styleOf(g.id)](cc, w, h, g.name || '', pairOf(g.id)[2] || accent, spotOf(g.id)); } catch (e){}
  return { art, cover };
}
