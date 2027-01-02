/* The look of Pop Party's balloons, and of the covers' balloons (decision 0111): the game's own glossy balloon in the four object colours (orange, teal, cocoa, scarlet), with white patterns
   for variety - stripes, polka dots, stars, hearts, a band - or a two-tone cap in a second object colour. No `touch` colour and no player colour is ever used for a balloon.

   A balloon's look is a small record, { c, p, c2 }: c the body colour (an index into OBJECT), p the pattern (one of PATTERNS) and c2 the cap's colour (for the cap only).
   `big` is for a balloon that fills the screen (Pop Party's giant): broad even stripes, a thin rim and a tied knot, as what is plain on a small balloon looks crude that large.
   Patterns scale down on small balloons so they are not fussy: fewer, larger marks (the `small` flag).

   Drawing a pattern path by path costs more than a flat balloon, so a balloon is painted once into a small canvas (a sprite, one per colour, pattern, size bucket and pixel ratio) and stamped; the
   rainbow balloon, which moves, is painted directly. */
import { color, alpha } from './assets/palette.js';
import { newCanvas } from '../toolbox/draw-cache.js';

/* the four object colours (0078, 0111): what a balloon, a block or a prop may wear */
export const OBJECT = ['thing.orange', 'thing.teal', 'thing.cocoa', 'thing.scarlet'];
/* ...and the three of them a balloon wears: no cocoa, which looked dull in the sky (the owner, 2026-12-21, 0203) */
const COLS = [0, 1, 3];
export const PATTERNS = ['plain', 'stripes', 'dots', 'stars', 'hearts', 'band', 'cap'];
const TAU = 6.2832;

/* a look for a number (any whole number: the same number always gives the same look) */
export function lookFor(n){
  n = Math.abs(Math.floor(n));
  return { c: COLS[n % 3], p: PATTERNS[Math.floor(n / 3) % PATTERNS.length], c2: COLS[(n + 1 + Math.floor(n / 21) % 2) % 3] };
}
/* a random look; `rand` gives numbers in [0, 1) */
export function randomLook(rand = Math.random){
  const i = (rand() * 3) | 0;
  return { c: COLS[i], p: PATTERNS[(rand() * PATTERNS.length) | 0], c2: COLS[(i + 1 + ((rand() * 2) | 0)) % 3] };
}
/* the look for one of the object colours by its palette name ('thing.teal'), plain by default */
export function lookOfColour(name, p = 'plain'){
  const c = Math.max(0, OBJECT.indexOf(name));
  return { c, p, c2: (c + 1) % 4 };
}
/* the palette names a look is made of: the body first, then the cap if it has one */
export const lookColours = (look) => look.p === 'cap' ? [OBJECT[look.c], OBJECT[look.c2]] : [OBJECT[look.c]];
/* the colour of the bits that fly out when it pops (the body) */
export const lookBit = (look) => color(OBJECT[look.c]);
/* the balloons' three colours as codes, in order (confetti, the rainbow's bands) */
export const objectColours = () => COLS.map(i => color(OBJECT[i]));

function star(c, x, y, r, n = 5, inner = 0.45){
  c.beginPath();
  for (let i = 0; i < n * 2; i++){ const a = -1.5708 + i * Math.PI / n, d = i % 2 ? r * inner : r; i ? c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) : c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  c.closePath(); c.fill();
}

/* ---- the patterns, drawn clipped to the body, in white (or the cap's colour) ---- */
export const PATTERN = {
  stripes(c, r, small){
    const n = small ? 2 : 3;
    c.fillStyle = color('earth.snow');
    for (let k = 0; k < n; k++){
      const a = r * (0.18 + k * 0.5 / n), b2 = a + r * 0.5 / n * 0.8;
      for (const d of [-1, 1]){
        c.beginPath(); c.ellipse(0, 0, d > 0 ? b2 : a, r * 1.1, 0, -1.5708, 1.5708, d < 0);
        c.ellipse(0, 0, d > 0 ? a : b2, r * 1.1, 0, 1.5708, -1.5708, d > 0);
        c.fill();
      }
    }
  },
  /* (the big balloon's: broad stripes, every other one white, each narrower toward the edge as on a round thing) */
  gores(c, r){
    const edge = (k) => r * 0.86 * Math.sin(k * Math.PI / 9);
    c.fillStyle = color('earth.snow'); c.beginPath();
    for (const d of [-1, 1]) for (const k of [0.5, 2.5]){
      c.moveTo(0, -r); c.bezierCurveTo(d * edge(k) * 1.3, -r, d * edge(k) * 1.3, r * 0.45, 0, r);
      c.bezierCurveTo(d * edge(k + 1) * 1.3, r * 0.45, d * edge(k + 1) * 1.3, -r, 0, -r);
    }
    c.fill();
  },
  dots(c, r, small){
    c.fillStyle = color('earth.snow');
    const lats = small ? [-0.45, 0.2] : [-0.62, -0.2, 0.22, 0.62], lons = small ? [-0.8, 0, 0.8] : [-1.05, -0.35, 0.35, 1.05], dot = small ? 0.17 : 0.115;
    lats.forEach((la, i) => lons.forEach((lo, j) => {
      const lon = lo + (i % 2 ? 0.35 : 0), x = Math.sin(lon) * Math.cos(la) * r * 0.96, y = Math.sin(la) * r * 0.98, sx = Math.max(0.35, Math.cos(lon));
      c.beginPath(); c.ellipse(x, y, r * dot * sx, r * dot, 0, 0, TAU); c.fill();
    }));
  },
  stars(c, r, small){
    c.fillStyle = color('earth.snow');
    (small ? [[-0.3, -0.15, 0.3], [0.32, 0.3, 0.26]] : [[-0.5, -0.25, 0.2], [0.1, 0.05, 0.24], [-0.1, -0.62, 0.14], [0.42, -0.4, 0.15], [-0.45, 0.4, 0.15], [0.35, 0.5, 0.13]])
      .forEach(([x, y, s]) => star(c, x * r, y * r, s * r));
  },
  hearts(c, r, small){
    c.fillStyle = color('earth.snow');
    for (const [x, y, s] of small ? [[-0.1, 0.05, 0.34]] : [[-0.35, -0.1, 0.2], [0.3, 0.2, 0.17], [0, -0.55, 0.13]]){
      c.save(); c.translate(x * r, y * r); c.scale(s * r / 10, s * r / 10);
      c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-10, -3, -4, -10, 0, -4); c.bezierCurveTo(4, -10, 10, -3, 0, 4); c.fill(); c.restore();
    }
  },
  band(c, r){
    c.fillStyle = color('earth.snow');
    c.beginPath(); c.moveTo(-r * 1.2, r * 0.12); c.bezierCurveTo(-r * 0.4, r * 0.34, r * 0.4, -r * 0.06, r * 1.2, r * 0.16);
    c.lineTo(r * 1.2, r * 0.42); c.bezierCurveTo(r * 0.4, r * 0.2, -r * 0.4, r * 0.6, -r * 1.2, r * 0.38); c.closePath(); c.fill();
  },
  cap(c, r, small, look){
    c.fillStyle = color(OBJECT[look.c2]);
    c.beginPath(); c.moveTo(-r * 1.2, -r * 1.2); c.lineTo(r * 1.2, -r * 1.2); c.lineTo(r * 1.2, -r * 0.05);
    c.bezierCurveTo(r * 0.6, r * 0.25, -r * 0.6, -r * 0.35, -r * 1.2, -r * 0.05); c.closePath(); c.fill();
  }
};

/* the body's outline (the game's balloon shape: pop-party-scene.js balloonPath, repeated here so this file stands alone) */
function bodyPath(c, r){
  c.beginPath();
  c.moveTo(0, -r);
  c.bezierCurveTo(r * 1.1, -r, r * 1.1, r * 0.45, 0, r);
  c.bezierCurveTo(-r * 1.1, r * 0.45, -r * 1.1, -r, 0, -r);
  c.closePath();
}

/* the shading every balloon shares, over the pattern, in the balloon's own deeper colour (so white patterns turn warm or cool with it, never grey): round toward the lower right, a crisp
   shade along that edge, the light coming through low on the shaded side, and a thin sky-bright rim */
function shading(c, r, name = 'thing.scarlet', rim = 0.05){
  const deep = color(name, 'shade');
  c.save(); c.globalCompositeOperation = 'multiply';
  const g = c.createRadialGradient(-r * 0.34, -r * 0.42, r * 0.25, -r * 0.12, -r * 0.1, r * 1.35);
  g.addColorStop(0, alpha('earth.snow', 0)); g.addColorStop(0.45, alphaOf(deep, 0.1)); g.addColorStop(1, alphaOf(deep, 0.8));
  c.fillStyle = g; c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.5);
  c.fillStyle = alphaOf(deep, 0.32);
  c.beginPath(); c.rect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.7); c.ellipse(-r * 0.2, -r * 0.16, r * 0.94, r * 1.12, -0.35, 0, TAU, true); c.fill();
  c.restore();
  const bl = c.createRadialGradient(r * 0.36, r * 0.5, 0, r * 0.36, r * 0.5, r * 0.62);
  bl.addColorStop(0, alpha('sky.sunGlow', 0.42)); bl.addColorStop(1, alpha('sky.sunGlow', 0));
  c.fillStyle = bl; c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.5);
  bodyPath(c, r); c.lineWidth = r * rim; c.strokeStyle = alpha('sky.bright', 0.35); c.stroke();
}
const alphaOf = (h, a) => h + Math.round(a * 255).toString(16).padStart(2, '0');
function shine(c, r){
  c.fillStyle = alpha('earth.snow', 0.95);
  c.beginPath(); c.ellipse(-r * 0.4, -r * 0.42, r * 0.13, r * 0.29, 0.55, 0, TAU); c.fill();
  c.beginPath(); c.arc(-r * 0.17, -r * 0.74, r * 0.06, 0, TAU); c.fill();
  c.strokeStyle = alpha('earth.snow', 0.55); c.lineWidth = r * 0.05; c.lineCap = 'round';
  c.beginPath(); c.ellipse(0, -r * 0.1, r * 0.66, r * 0.8, 0, 0.35, 0.95); c.stroke();
}
function knot(c, r, fill){
  c.fillStyle = fill;
  c.beginPath(); c.moveTo(r * 0.12, r * 1.18); c.lineTo(-r * 0.12, r * 1.18); c.lineTo(0, r * 0.96); c.closePath(); c.fill();
}

/* the big balloon's knot: a gathered neck and a rolled lip, in the balloon's own shade */
function bigKnot(c, r, name){
  c.fillStyle = color(name, 'shade');
  c.beginPath(); c.moveTo(-r * 0.05, r * 0.95); c.quadraticCurveTo(-r * 0.03, r * 1.05, -r * 0.1, r * 1.11); c.lineTo(r * 0.1, r * 1.11); c.quadraticCurveTo(r * 0.03, r * 1.05, r * 0.05, r * 0.95); c.closePath(); c.fill();
  c.fillStyle = color(name); c.beginPath(); c.ellipse(0, r * 1.115, r * 0.11, r * 0.03, 0, 0, TAU); c.fill();
}

/* paint a balloon at the origin, `r` its radius, straight onto `c` (the knot is just under the body) */
export function paintLook(c, r, look, small = false){
  const name = OBJECT[look.c];
  if (look.big) bigKnot(c, r, name); else knot(c, r, color(name));
  bodyPath(c, r);
  const g = c.createRadialGradient(-r * 0.32, -r * 0.38, r * 0.1, -r * 0.1, -r * 0.1, r * 1.35);
  g.addColorStop(0, color(name, 'light')); g.addColorStop(0.45, color(name)); g.addColorStop(1, color(name, 'shade'));
  c.fillStyle = g; c.fill();
  c.save(); bodyPath(c, r); c.clip();
  if (PATTERN[look.p]) PATTERN[look.p](c, r, small, look);
  shading(c, r, name, look.big ? 0.012 : undefined);
  c.restore();
  shine(c, r);
}

/* the rainbow balloon: bands of the balloons' three colours sweeping across it (hard edges, so it never passes through a colour in between), with sparkles around it */
export function paintRainbow(c, r, t){
  const cols = objectColours(), k = Math.floor((t * 0.9) % 3);
  knot(c, r, cols[k]);
  bodyPath(c, r); c.fillStyle = cols[k]; c.fill();
  c.save(); bodyPath(c, r); c.clip();
  const n = 8, w = r * 3 / n, span = r * 3.2 + n * w;
  c.save(); c.rotate(-0.6);
  for (let i = -n; i < n * 2; i++){
    let x = -r * 1.6 + ((i * w + t * r * 1.2) % span);
    if (x < -r * 3) x += span;
    c.fillStyle = cols[((i % 3) + 3) % 3]; c.fillRect(x, -r * 2, w + 1, r * 4);
  }
  c.restore();
  shading(c, r, OBJECT[COLS[k]]);
  c.restore();
  shine(c, r);
  c.fillStyle = alpha('earth.snow', 0.95);
  for (let i = 0; i < 4; i++){ const a = i * 1.7 + t * 0.8, d = r * (1.25 + 0.1 * Math.sin(t * 3 + i)); star(c, Math.cos(a) * d, Math.sin(a) * d * 0.9 - r * 0.1, r * (0.12 + 0.05 * Math.sin(t * 5 + i * 2)), 4, 0.28); }
}

/* ---- the sprites ---- */
const BUCKETS = [10, 13, 17, 22, 28, 36, 46, 58, 74, 94, 120, 150, 190, 240, 300], BIG = 560;       /* radii in device pixels */
const cache = new Map();
let bytes = 0;
const LIMIT = 96e6;
function sprite(look, R, small){
  const key = `${look.c}|${look.p}|${look.p === 'cap' ? look.c2 : 0}|${R}|${small ? 1 : 0}|${look.big ? 1 : 0}`;
  let s = cache.get(key);
  if (s !== undefined) return s;
  s = null;
  try {
    const w = Math.ceil(R * 1.9) + 6, h = Math.ceil(R * 2.3) + 6, cv = newCanvas(w, h);
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    if (g){
      const ox = w / 2, oy = Math.ceil(R * 1.04) + 3;
      g.translate(ox, oy); paintLook(g, R, look, small);
      if (bytes + w * h * 4 > LIMIT){ cache.clear(); bytes = 0; }
      bytes += w * h * 4;
      s = { cv, w, h, ox, oy, R };
    }
  } catch (e){ s = null; }
  cache.set(key, s);
  return s;
}

/* draw a balloon at the origin, the caller having moved there: `r` its radius in the current units, `H` the picture's height (so a balloon is "small" when it is a small part of it). It is stamped from a
   sprite when it can be, and painted directly when it is huge or no canvas is to be had. */
export function drawLook(c, r, look, H = 1080){
  const small = r < H * 0.05;
  const m = typeof c.getTransform === 'function' ? c.getTransform() : null, sc = m ? Math.hypot(m.a, m.b) || 1 : 1, dev = r * sc;
  const R = look.big ? BIG : BUCKETS.find(b => b >= dev);
  const s = R && typeof document !== 'undefined' ? sprite(look, R, small) : null;
  if (!s){ paintLook(c, r, look, small); return; }
  const k = dev / s.R / sc;
  c.drawImage(s.cv, -s.ox * k, -s.oy * k, s.w * k, s.h * k);
}
