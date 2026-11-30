/* Tiny Dash's playroom: the toolkit and the toys (style A, "Storybook painted", chosen by the owner 2026-11-30; the pictures docs/tiny-dash/playroom/A-*.png).
   The zones' scenes are in playroom-zones.js; the game (tiny-dash.js) lays the runners and the moments over them.

   The setting is a kid's playroom seen from a toy's height; the runners are the size of toy figures. Soft painted gradients, a little grain, warm window light from the
   upper left (decision 0038: shadows fall to the right, highlights sit upper left, shadows are purple-grey, never black), rounded toys with a light side, a shade side and a
   contact shadow, a gentle haze and softness in the distance, a calm floor. Everything is made up (letters on blocks, a generic bear and train); no brands or known characters.

   How it stays cheap (the machine has no graphics chip: big gradients and scaled pictures cost by the pixel, flat shapes by the call):
     - a room (wall, window, floor, rug, light, haze, vignette) is painted ONCE into an opaque full-screen picture (bake) and copied 1:1 each frame;
     - every toy is painted once into its own small picture (a "sprite", in the shared draw cache) and laid down scaled by its depth (put); far toys use a hazed, softly blurred
       twin made once as well; toys in the dark (under the bed) use a dim twin;
     - only the moving things are drawn live: the rug's stripes, the track, the ball, the runners (their own cut pictures), their shadows.
     No perspective-sliced baked textures (the grocery look's lesson). No Math.random, no images, no outside files: shapes and palette names only (decision 0040): the room's and
     the toys' colours are the `room` and `toy` groups of assets/palette.js.

   The world is measured in runner heights (RH): a runner is 1 RH tall and 0.235 of the screen at its own depth; X across (0 the middle), Y up, Z ahead, the camera 8 RH behind the
   runners (D0). Real perspective for the floor; toys are face-on sprites (decision 0038: far things may stay painted pieces). */
import { color, alpha, tone } from './assets/palette.js';
import { sprite } from '../ui/draw-cache.js';
import { body } from '../ui/avatar-art.js';

export const SPEED = 9;
export const RHF = 0.235, FEET = 0.925, D0 = 8, TAU = Math.PI * 2;
export const LANE = 2.6;                        /* one lane unit in RH */
export const lanesFor = (n) => n <= 1 ? [0] : n === 2 ? [-0.3, 0.3] : n === 3 ? [-0.55, 0, 0.55] : [-0.75, -0.25, 0.25, 0.75];
export const HAZE = 0.42, HAZE_BLUR = 1.3;

/* ---------- colours by name, mixes by arithmetic ---------- */
const memo = new Map();
export const c = (n, t) => { const k = t ? n + '/' + t : n; let v = memo.get(k); if (v === undefined){ v = color(n, t); memo.set(k, v); } return v; };
const hexRgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const p = hexRgb(a), q = hexRgb(b); return '#' + p.map((v, i) => Math.round(v * (1 - k) + q[i] * k).toString(16).padStart(2, '0')).join(''); };
export const ha = (hex, a) => hex + Math.round(255 * Math.max(0, Math.min(1, a))).toString(16).padStart(2, '0');       /* a colour with an alpha byte */
export const lighter = (hex) => mix(hex, c('earth.snow'), 0.4), shaded = (hex) => tone(hex, 'shade'), deeper = (hex) => mix(tone(hex, 'shade'), c('shade.shadow'), 0.45);
export const smooth = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- shapes (RH units, y down, a toy's origin is the middle of its base) ---------- */
export const RR = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return [p, { x, y, w, h }]; };
export const EL = (cx, cy, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, rot, 0, TAU); const e = Math.max(rx, ry); return [p, rot ? { x: cx - e, y: cy - e, w: 2 * e, h: 2 * e } : { x: cx - rx, y: cy - ry, w: 2 * rx, h: 2 * ry }]; };
export const PG = (pts) => { const p = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; pts.forEach(([x, y], i) => { if (i) p.lineTo(x, y); else p.moveTo(x, y); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }); p.closePath(); return [p, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }]; };
export const BZ = (start, segs) => { const p = new Path2D(); p.moveTo(start[0], start[1]); let x0 = start[0], y0 = start[1], x1 = x0, y1 = y0; for (const s of segs){ p.bezierCurveTo(...s); for (let i = 0; i < s.length; i += 2){ x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]); y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]); } } p.closePath(); return [p, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }]; };
/* the star: a rounded five-pointed star centred on (cx, cy) */
export const STAR = (cx, cy, R, r2 = 0.5) => PG(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? R * r2 : R; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; }));

/* ---------- the painter: how a shape gets its form (style A: a soft gradient from the light side to the shade side, a soft highlight, a little grain) ---------- */
/* Q = { g, u, grain }: g a canvas context already scaled to RH units. */
export function flat(Q, shp, hex){ Q.g.fillStyle = hex; Q.g.fill(shp[0]); }
/* the light on a shape that already has its base colour: o.dir 'v' (light from above, a cylinder lying down), 'h' (a cylinder standing), default the diagonal; o.gloss 0..1 */
export function lit(Q, shp, hex, o = {}){
  const g = Q.g, { x, y, w, h } = shp[1], lt = lighter(hex), sh = shaded(hex), gl = o.gloss == null ? 1 : o.gloss, M = Math.max(w, h), snow = c('earth.snow');
  g.save(); g.clip(shp[0]);
  const d = o.dir, gr = d === 'v' ? g.createLinearGradient(0, y, 0, y + h) : d === 'h' ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(x, y, x + w, y + h);
  gr.addColorStop(0, ha(lt, 0.6)); gr.addColorStop(0.4, ha(hex, 0)); gr.addColorStop(1, ha(sh, 0.8));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  const rg = g.createRadialGradient(x + w * 0.3, y + h * 0.24, 0, x + w * 0.3, y + h * 0.24, M * 0.55);
  rg.addColorStop(0, ha(snow, 0.3 * gl)); rg.addColorStop(1, ha(snow, 0)); g.fillStyle = rg; g.fillRect(x, y, w, h);
  if (Q.grain){ g.fillStyle = Q.grain; g.fillRect(x, y, w, h); }
  g.restore();
}
export function fill(Q, shp, hex, o){ flat(Q, shp, hex); lit(Q, shp, hex, o); }
export const F = (Q, shp, name, o) => fill(Q, shp, typeof name === 'string' && name[0] === '#' ? name : c(name), o);
/* a soft contact shadow on the floor (lit from the upper left: it falls to the right) */
export function shadow(Q, cx, cy, rx, ry, a = 1){
  const g = Q.g, sh = c('shade.shadow');
  g.save(); g.translate(cx + rx * 0.14, cy); g.scale(1, ry / rx);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  gr.addColorStop(0, ha(sh, 0.5 * a)); gr.addColorStop(0.6, ha(sh, 0.24 * a)); gr.addColorStop(1, ha(sh, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill();
  g.restore();
}
export const text = (Q, s, x, y, size, hex, skew = 0, rot = 0) => { const g = Q.g; g.save(); g.transform(1, skew, 0, 1, x, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, Outfit, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hex; g.fillText(s, 0, size * 0.04); g.restore(); };
export const stroke = (Q, path, hex, w, cap = 'round') => { const g = Q.g; g.strokeStyle = hex; g.lineWidth = w; g.lineCap = cap; g.lineJoin = 'round'; g.stroke(path); };
const line = (...pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); return p; };

/* ---------- the toys ---------- */
export const COLS = ['toy.red', 'toy.yellow', 'toy.blue', 'toy.green', 'toy.orange', 'toy.purple', 'toy.pink'];
const LETTERS = 'ABCDEFGHJKLMNPRSTW';
/* a lettered wooden block seen at a corner: a lit left face, a shaded right face, a top; (cx, y0) the nearest bottom corner's middle, s its size */
export function block(Q, cx, y0, s, name, ch, rot = 0, top = true){
  const g = Q.g, hex = c(name), s1 = 0.07 * s, s2 = 0.045 * s;
  g.save(); g.translate(cx, y0); g.rotate(rot);
  const L = PG([[-0.5 * s, -s1], [0.1 * s, 0], [0.1 * s, -s], [-0.5 * s, -s - s1]]);
  const R = PG([[0.1 * s, 0], [0.5 * s, -s2], [0.5 * s, -s - s2], [0.1 * s, -s]]);
  const T = PG([[0.1 * s, -s], [0.5 * s, -s - s2], [-0.1 * s, -s - s1 - s2], [-0.5 * s, -s - s1]]);
  F(Q, L, hex, { gloss: 0.7 }); F(Q, R, shaded(hex), { gloss: 0.3 }); if (top) F(Q, T, mix(hex, c('earth.snow'), 0.28), { gloss: 0.6 });
  /* the letter on the front, a round pip on the side */
  const cream = c('toy.cream');
  g.fillStyle = ha(shaded(hex), 0.35); g.beginPath(); g.arc(-0.2 * s + s * 0.015, -0.5 * s - s1 * 0.5 + s * 0.015, s * 0.27, 0, TAU); g.fill();
  g.fillStyle = cream; g.beginPath(); g.arc(-0.2 * s, -0.5 * s - s1 * 0.5, s * 0.27, 0, TAU); g.fill();
  text(Q, ch, -0.2 * s, -0.5 * s - s1 * 0.5, s * 0.4, hex, 0.117);
  g.fillStyle = ha(cream, 0.9); g.beginPath(); g.ellipse(0.3 * s, -0.5 * s - s2 * 0.5, s * 0.1, s * 0.12, 0, 0, TAU); g.fill();
  g.restore();
}
/* a column of n blocks, bottom at (cx, y0), each of size s, the colours and letters going on from `seed` */
function column(Q, cx, y0, n, s, seed, flag = false){
  const off = [0, 0.05, -0.07, 0.04, -0.03, 0.06, -0.05, 0.03];
  for (let i = 0; i < n; i++) block(Q, cx + off[i % 8] * s, y0 - i * s * 0.995, s, COLS[(seed + i * 3) % 7], LETTERS[(seed * 5 + i * 7) % LETTERS.length], off[(i + 3) % 8] * 0.3, i === n - 1 || i === 0);
  if (flag){ const ty = y0 - n * s * 0.995 - s * 0.12 - 0.1; stroke(Q, line([cx - 0.1, ty], [cx - 0.1, ty - 1.3]), c('earth.bark'), 0.1); F(Q, PG([[cx - 0.1, ty - 1.3], [cx + 1.0, ty - 1.0], [cx - 0.1, ty - 0.7]]), 'toy.red', { gloss: 0.3 }); }
}
const TOWER = { n: 9, s: 1.8 };
function paintTower(Q){
  const { n, s } = TOWER, off = [0, 0.09, -0.12, 0.06, -0.05, 0.14, -0.1, 0.05, 0], rot = [0, 0.02, -0.025, 0.015, -0.01, 0.03, -0.02, 0.01, -0.015];
  shadow(Q, 0.3, 0, 2.4, 0.5);
  for (let i = 0; i < n; i++) block(Q, off[i] * s * 2, -i * s * 0.995, s, COLS[(i * 3) % 7], LETTERS[i], rot[i], i === n - 1 || i < 1);
  const ty = -n * s * 0.995 - s * 0.12 - 0.1;
  stroke(Q, line([-0.1, ty], [-0.1, ty - 1.3]), c('earth.bark'), 0.1);
  F(Q, PG([[-0.1, ty - 1.3], [1.0, ty - 1.0], [-0.1, ty - 0.7]]), 'toy.red', { gloss: 0.3 });
}
function paintBlocks(Q){        /* two blocks, one on the other (a foreground giant) */
  shadow(Q, 0.2, 0, 1.9, 0.4);
  block(Q, 0, 0, 2.1, 'toy.blue', 'B', -0.03, false); block(Q, -0.1, -2.1, 1.9, 'toy.yellow', 'Q', 0.05, false);
}
/* block city: a skyscraper is a column of n letter blocks (a tight picture each, so a wall of them costs only what shows) */
const paintCol = (n, seed) => (Q) => { shadow(Q, 0.1, 0, 1.6, 0.4); column(Q, 0, 0, n, 1.9, seed, n >= 9); };
function paintStack(Q){        /* the tower a runner leans round: two blocks and a ball on top */
  shadow(Q, 0.1, 0, 1.0, 0.25);
  column(Q, 0, 0, 2, 1.05, 4); F(Q, EL(0.02, -2.4, 0.42, 0.42), 'toy.yellow', { gloss: 1 });
}
function paintFallen(Q){        /* a block that has fallen over: a long block lying down, a pip on its end */
  const g = Q.g; shadow(Q, 0.1, 0, 1.8, 0.3);
  F(Q, RR(-1.0, -0.95, 2.0, 0.95, 0.12), 'toy.orange', { dir: 'v', gloss: 0.8 });
  F(Q, RR(0.55, -0.95, 0.45, 0.95, 0.1), shaded(c('toy.orange')), { dir: 'v', gloss: 0.2 });
  g.fillStyle = c('toy.cream'); g.beginPath(); g.arc(-0.35, -0.48, 0.3, 0, TAU); g.fill(); text(Q, 'F', -0.35, -0.48, 0.42, c('toy.orange'));
}
function paintTeddy(Q){
  const brown = c('toy.teddy'), deep = c('toy.teddyDeep'), cream = c('toy.cream'), ink = c('fur.charcoal'), g = Q.g, o = { gloss: 0.35 };
  shadow(Q, 0.5, 0, 4.6, 0.75);
  F(Q, EL(-2.35, -1.0, 1.6, 1.05, -0.15), brown, o); F(Q, EL(2.35, -1.0, 1.6, 1.05, 0.15), brown, o);                 /* feet */
  F(Q, EL(-2.55, -0.95, 0.85, 0.6, -0.15), cream, { gloss: 0 }); F(Q, EL(2.55, -0.95, 0.85, 0.6, 0.15), cream, { gloss: 0 });
  F(Q, EL(0, -3.3, 3.05, 3.1), brown, o);                                                                                 /* body */
  F(Q, EL(0, -3.0, 1.85, 2.15), c('toy.teddy', 'light'), { gloss: 0.2 });                                                 /* belly */
  F(Q, EL(-3.05, -4.1, 1.0, 2.0, 0.4), brown, o); F(Q, EL(3.05, -4.1, 1.0, 2.0, -0.4), brown, o);                        /* arms */
  F(Q, EL(-1.95, -8.75, 1.0, 1.0), deep, o); F(Q, EL(1.95, -8.75, 1.0, 1.0), deep, o);                                    /* ears */
  F(Q, EL(-1.95, -8.7, 0.55, 0.55), 'toy.pink', { gloss: 0 }); F(Q, EL(1.95, -8.7, 0.55, 0.55), 'toy.pink', { gloss: 0 });
  F(Q, EL(0, -7.1, 2.55, 2.25), brown, o);                                                                                /* head */
  F(Q, EL(0, -6.5, 1.15, 0.88), cream, { gloss: 0.3 });
  flat(Q, EL(0, -6.95, 0.46, 0.3), ink); g.fillStyle = ha(c('earth.snow'), 0.7); g.beginPath(); g.ellipse(-0.14, -7.05, 0.12, 0.07, -0.4, 0, TAU); g.fill();
  const m = new Path2D(); m.moveTo(0, -6.65); m.lineTo(0, -6.3); m.moveTo(-0.55, -6.05); m.quadraticCurveTo(0, -5.7, 0.55, -6.05); stroke(Q, m, ink, 0.1);
  for (const sx of [-1, 1]){ flat(Q, EL(sx * 0.95, -7.5, 0.24, 0.27), ink); g.fillStyle = c('earth.snow'); g.beginPath(); g.arc(sx * 0.95 - 0.07, -7.58, 0.08, 0, TAU); g.fill(); }
  F(Q, PG([[0, -5.6], [-1.3, -6.1], [-1.3, -5.05]]), 'toy.red', { gloss: 0.4 }); F(Q, PG([[0, -5.6], [1.3, -6.1], [1.3, -5.05]]), 'toy.red', { gloss: 0.4 }); F(Q, EL(0, -5.58, 0.32, 0.32), 'toy.red', { gloss: 0.5 });   /* bow tie */
}
function paintDollhouse(Q){
  const wall = c('toy.cream'), pink = c('toy.pink'), red = c('toy.red'), blue = c('toy.blue'), glow = c('room.glow'), o = { gloss: 0.4 };
  shadow(Q, 1.0, 0, 5.8, 0.8);
  F(Q, PG([[4.5, 0], [6.4, -0.6], [6.4, -6.8], [4.5, -6.2]]), shaded(pink), { gloss: 0.1 });                               /* the side wall, in shade */
  F(Q, RR(-4.5, -6.2, 9, 6.2, 0.12), pink, { gloss: 0.4 });                                                               /* the front */
  F(Q, RR(2.3, -9.9, 1.1, 2.6, 0.1), 'toy.orange', { gloss: 0.2 });                                                       /* the chimney */
  F(Q, PG([[-4.9, -6.2], [4.9, -6.2], [0, -10.2]]), wall, { gloss: 0.3 });                                                /* the gable */
  F(Q, PG([[0, -10.2], [4.9, -6.2], [6.8, -6.85], [1.9, -10.8]]), red, o);                                                /* the roof's side */
  stroke(Q, line([-5.0, -6.1], [0, -10.35], [5.0, -6.1]), red, 0.55);
  F(Q, EL(0, -7.9, 0.85, 0.85), glow, { gloss: 0.5 }); stroke(Q, line([-0.85, -7.9], [0.85, -7.9]), wall, 0.14); stroke(Q, line([0, -8.75], [0, -7.05]), wall, 0.14);
  /* windows (warm light inside), curtains, flower boxes, a door */
  for (const [wx, wy] of [[-2.6, -1.9], [2.6, -1.9], [-2.6, -5.0], [2.6, -5.0]]){
    F(Q, RR(wx - 1.05, wy - 1.05, 2.1, 2.1, 0.15), wall, { gloss: 0.3 });
    flat(Q, RR(wx - 0.85, wy - 0.85, 1.7, 1.7, 0.08), glow); Q.g.fillStyle = ha(c('toy.orange'), 0.35); Q.g.fillRect(wx - 0.85, wy + 0.1, 1.7, 0.75);
    flat(Q, PG([[wx - 0.85, wy - 0.85], [wx - 0.25, wy - 0.85], [wx - 0.85, wy + 0.1]]), blue); flat(Q, PG([[wx + 0.85, wy - 0.85], [wx + 0.25, wy - 0.85], [wx + 0.85, wy + 0.1]]), blue);
    stroke(Q, line([wx, wy - 0.85], [wx, wy + 0.85]), wall, 0.12); stroke(Q, line([wx - 0.85, wy], [wx + 0.85, wy]), wall, 0.12);
    F(Q, RR(wx - 1.2, wy + 1.0, 2.4, 0.4, 0.12), 'toy.green', { gloss: 0.3 });
    for (const fx of [-0.7, 0, 0.7]) flat(Q, EL(wx + fx, wy + 0.88, 0.2, 0.2), c(['toy.red', 'toy.yellow', 'toy.pink'][(fx + 0.7) * 1.43 | 0]));
  }
  F(Q, BZ([-1.0, 0], [[-1.0, -1.8, -0.5, -2.7, 0, -2.7], [0.5, -2.7, 1.0, -1.8, 1.0, 0]]), blue, o); flat(Q, EL(0.55, -1.2, 0.12, 0.12), c('toy.yellow'));
  F(Q, RR(-4.7, -3.45, 9.4, 0.3, 0.08), 'toy.cream', { gloss: 0.3 });                                                     /* the floor between the storeys */
}
function paintCrayons(Q){
  const g = Q.g;
  shadow(Q, 0.5, 0, 5.6, 0.55);
  [[-5.2, -0.52, 9.6, 'toy.red'], [-4.3, -1.58, 9.4, 'toy.yellow'], [-5.0, -2.64, 9.8, 'toy.blue']].forEach(([x0, yc, len, name]) => {
    const hex = c(name), r = 0.52;
    F(Q, RR(x0, yc - r, len, 2 * r, 0.12), hex, { dir: 'v', gloss: 1 });
    F(Q, PG([[x0 + len, yc - r], [x0 + len + 1.5, yc - 0.14], [x0 + len + 1.5, yc + 0.14], [x0 + len, yc + r]]), hex, { dir: 'v', gloss: 0.5 });   /* the tip */
    g.save(); g.fillStyle = c('toy.cream'); g.fillRect(x0 + len * 0.18, yc - r, len * 0.5, 2 * r); g.restore();             /* the paper wrapper */
    lit(Q, RR(x0 + len * 0.18, yc - r, len * 0.5, 2 * r, 0), c('toy.cream'), { dir: 'v', gloss: 0.4 });
    g.fillStyle = hex; g.fillRect(x0 + len * 0.18, yc - r * 0.55, len * 0.5, r * 0.3); g.fillRect(x0 + len * 0.18, yc + r * 0.25, len * 0.5, r * 0.3);
    text(Q, 'CRAYON', x0 + len * 0.43, yc, 0.32, shaded(hex));
  });
}
/* ONE crayon lying across the way (a fallen crayon: jump it) */
function paintCrayon1(Q){
  const g = Q.g, hex = c('toy.red'), r = 0.5, x0 = -1.8, len = 3.0;
  shadow(Q, 0.2, 0, 2.2, 0.32);
  F(Q, RR(x0, -2 * r, len, 2 * r, 0.12), hex, { dir: 'v', gloss: 1 });
  F(Q, PG([[x0 + len, -2 * r], [x0 + len + 0.55, -r - 0.13], [x0 + len + 0.55, -r + 0.13], [x0 + len, 0]]), hex, { dir: 'v', gloss: 0.5 });
  g.fillStyle = c('toy.cream'); g.fillRect(x0 + len * 0.18, -2 * r, len * 0.5, 2 * r); lit(Q, RR(x0 + len * 0.18, -2 * r, len * 0.5, 2 * r, 0), c('toy.cream'), { dir: 'v', gloss: 0.4 });
  g.fillStyle = hex; g.fillRect(x0 + len * 0.18, -1.55 * r - 0.1, len * 0.5, 0.15); g.fillRect(x0 + len * 0.18, -0.55 * r - 0.1, len * 0.5, 0.15);
  text(Q, 'CRAYON', x0 + len * 0.43, -r, 0.3, shaded(hex));
}
/* the crayon box the runners tumble out of: tipped over, lying on its side, its open end toward the lanes (to the right), crayons spilling out onto the rug */
function paintCrayonBox(Q){
  const g = Q.g, yel = c('toy.yellow'), grn = c('toy.green');
  shadow(Q, 0.6, 0, 5.4, 0.8);
  /* the spilled crayons, in front of the mouth */
  [[2.4, -0.28, 3.1, 0.08, 'toy.blue'], [2.0, -0.62, 3.3, -0.1, 'toy.green'], [2.9, -0.34, 2.6, 0.2, 'toy.purple'], [1.7, -0.22, 2.4, -0.2, 'toy.orange']].forEach(([x0, y0, len, rot, nm]) => {
    g.save(); g.translate(x0, y0); g.rotate(rot); F(Q, RR(0, -0.24, len, 0.48, 0.1), nm, { dir: 'v', gloss: 0.9 }); F(Q, PG([[len, -0.24], [len + 0.5, -0.06], [len + 0.5, 0.06], [len, 0.24]]), nm, { dir: 'v', gloss: 0.4 }); g.restore();
  });
  /* the box: a long carton on its side */
  F(Q, RR(-4.4, -3.1, 6.4, 3.1, 0.25), yel, { dir: 'v', gloss: 0.7 });
  F(Q, RR(-4.4, -1.35, 6.4, 0.9, 0), grn, { dir: 'v', gloss: 0.4 });
  text(Q, 'CRAYONS', -1.2, -2.35, 0.78, shaded(grn));
  for (let i = 0; i < 5; i++) flat(Q, RR(-4.1 + i * 1.15, -0.95, 0.5, 0.35, 0.1), mix(c(COLS[i]), yel, 0.1));
  /* the open end: dark inside, the crayons' wax ends in a heap, the flap folded out below */
  F(Q, EL(2.0, -1.55, 0.55, 1.55), c('room.under'), { gloss: 0 });
  for (let i = 0; i < 4; i++) flat(Q, EL(1.95, -2.5 + i * 0.7, 0.28, 0.28), c(COLS[(i * 2 + 1) % 7]));
  F(Q, PG([[1.8, -0.2], [3.7, 0.1], [3.4, 0.4], [1.9, 0.2]]), shaded(yel), { gloss: 0 });
}
function paintRings(Q){
  shadow(Q, 0.3, 0, 2.8, 0.5);
  F(Q, RR(-2.7, -0.55, 5.4, 0.55, 0.25), 'toy.cream', { dir: 'v' });
  const w = [4.8, 4.1, 3.4, 2.7, 2.0];
  w.forEach((ww, i) => F(Q, RR(-ww / 2, -0.55 - (i + 1) * 0.78, ww, 0.82, 0.4), COLS[[0, 4, 1, 3, 2][i]], { dir: 'v', gloss: 1 }));
  F(Q, EL(0, -0.55 - 5 * 0.78 - 0.5, 0.62, 0.62), 'toy.purple', { gloss: 1 });
}
function paintTop(Q){
  shadow(Q, 0.25, 0, 1.9, 0.38);
  const body_ = BZ([0, -0.05], [[-0.4, -0.5, -1.7, -1.0, -1.7, -1.9], [-1.7, -2.9, -0.7, -3.1, 0, -3.1], [0.7, -3.1, 1.7, -2.9, 1.7, -1.9], [1.7, -1.0, 0.4, -0.5, 0, -0.05]]);
  flat(Q, body_, c('toy.blue')); const g = Q.g; g.save(); g.clip(body_[0]);
  [[-3.2, -2.55, 'toy.red'], [-2.55, -1.95, 'toy.yellow'], [-1.95, -1.35, 'toy.green'], [-1.35, -0.7, 'toy.purple']].forEach(([a, b, n]) => { g.fillStyle = c(n); g.fillRect(-2, a, 4, b - a); });
  g.restore(); lit(Q, body_, c('toy.blue'), { gloss: 1 });
  F(Q, RR(-0.22, -3.75, 0.44, 0.7, 0.1), 'toy.cream', { dir: 'h' }); F(Q, EL(0, -3.8, 0.7, 0.2), 'toy.red', { gloss: 0.5 });
}
function paintToybox(Q){
  const g = Q.g;
  shadow(Q, 0.4, 0, 4.2, 0.6);
  F(Q, RR(-3.0, -3.3, 6.0, 3.3, 0.18), 'toy.blue', { gloss: 0.6 });
  F(Q, RR(-3.15, -3.9, 6.3, 0.8, 0.2), 'toy.red', { gloss: 0.8 });
  for (let i = 0; i < 4; i++){ g.fillStyle = c('toy.cream'); g.fillRect(-2.75 + i * 1.5, -3.3, 0.18, 3.3); }
  text(Q, 'TOYS', 0, -1.7, 1.2, c('toy.cream'));
  F(Q, EL(-0.9, -4.55, 0.7, 0.7), 'toy.yellow', { gloss: 1 }); block(Q, 1.0, -3.9, 1.0, 'toy.green', 'Z', 0.1, false);       /* things sticking out */
  F(Q, EL(-0.6, -4.75, 0.28, 0.28), 'toy.red', { gloss: 0.5 });
}
/* the toy box of the finish: bigger, open, a heap of toys showing over its rim. part 'back' (the heap and the inside of the far side, behind the runners) or 'front' (the front panel and rim, in front of them) */
const paintBigBox = (part) => (Q) => {
  const g = Q.g, W2 = 5.6, H2 = 3.7;
  if (part === 'back'){
    shadow(Q, 0.6, 0, 7.6, 0.95);
    F(Q, RR(-W2, -H2 - 1.9, 2 * W2, 2.2, 0.3), mix(c('toy.blue'), c('room.under'), 0.35), { dir: 'v', gloss: 0.1 });             /* the inside of the box: the far wall, deeper */
    F(Q, RR(-W2 - 0.1, -H2 - 2.1, 2 * W2 + 0.2, 0.45, 0.2), 'toy.red', { dir: 'v', gloss: 0.8 });                                  /* the far rim */
    /* the heap of toys: balls, blocks, a bear's ears, a rocket's nose */
    [[-4.0, -4.6, 0.9, 'toy.yellow'], [-2.8, -4.9, 0.8, 'toy.pink'], [3.6, -4.8, 0.95, 'toy.green'], [4.4, -4.5, 0.7, 'toy.orange'], [-0.4, -5.2, 0.8, 'toy.purple']].forEach(([x, y, r, nm]) => F(Q, EL(x, y, r, r), nm, { gloss: 1 }));
    block(Q, -4.6, -4.0, 1.5, 'toy.red', 'T', -0.1, false); block(Q, 2.2, -4.1, 1.5, 'toy.blue', 'O', 0.08, false);
    F(Q, EL(-1.6, -5.2, 0.55, 0.55), 'toy.teddyDeep', { gloss: 0.3 }); F(Q, EL(-0.5, -5.15, 0.55, 0.55), 'toy.teddyDeep', { gloss: 0.3 });
  } else {
    F(Q, RR(-W2, -H2, 2 * W2, H2, 0.28), 'toy.blue', { gloss: 0.6 });
    for (let i = 0; i < 6; i++){ g.fillStyle = ha(c('toy.cream'), 0.9); g.fillRect(-W2 + 0.4 + i * 1.8, -H2, 0.2, H2); }
    F(Q, RR(-W2 - 0.2, -H2 - 0.75, 2 * W2 + 0.4, 0.95, 0.25), 'toy.red', { gloss: 0.8 });
    g.fillStyle = ha(c('shade.shadow'), 0.16); g.fillRect(-W2, -H2 + 0.2, 2 * W2, 0.28);
    text(Q, 'TOYS', 0, -1.85, 1.65, c('toy.cream')); F(Q, EL(-3.9, -1.5, 0.55, 0.55), 'toy.yellow', { gloss: 1 }); F(Q, EL(3.9, -1.5, 0.55, 0.55), 'toy.pink', { gloss: 1 });
  }
};
function paintBallpit(Q){
  const g = Q.g;
  shadow(Q, 0.4, 0, 4.8, 0.7);
  F(Q, RR(-3.8, -2.6, 7.6, 2.6, 0.6), 'toy.purple', { gloss: 0.7 });
  const bx = [[-3.0, -3.0], [-1.9, -3.4], [-0.6, -3.1], [0.7, -3.5], [1.9, -3.1], [3.0, -2.95], [-2.4, -3.9], [-1.1, -4.2], [0.2, -4.0], [1.5, -4.2], [2.5, -3.8], [-0.3, -4.9], [1.0, -4.9], [-1.5, -4.95]];
  bx.forEach(([x, y], i) => F(Q, EL(x, y, 0.62, 0.62), COLS[(i * 2) % 7], { gloss: 1 }));
  g.fillStyle = ha(c('toy.cream'), 0.25); g.fillRect(-3.6, -2.4, 7.2, 0.3);
}
function paintHorse(Q){
  const brown = c('toy.orange'), o = { gloss: 0.6 };
  shadow(Q, 0.3, 0, 4.4, 0.55);
  stroke(Q, (() => { const p = new Path2D(); p.moveTo(-3.6, -0.5); p.quadraticCurveTo(0, 0.6, 3.6, -0.5); return p; })(), c('room.wood'), 0.62);          /* the rocker */
  for (const lx of [-1.7, 1.5]) F(Q, PG([[lx - 0.3, -0.5], [lx + 0.3, -0.5], [lx + 0.35, -2.8], [lx - 0.35, -2.8]]), 'room.woodDark', { dir: 'h', gloss: 0.4 });
  F(Q, EL(0, -3.5, 2.9, 1.35, -0.05), brown, o);                                                                           /* body */
  F(Q, BZ([1.4, -4.1], [[2.3, -4.6, 2.7, -5.4, 2.7, -6.0], [2.7, -6.9, 3.5, -7.0, 4.1, -6.5], [4.9, -6.0, 4.9, -5.2, 4.5, -4.9], [4.1, -4.7, 3.8, -4.8, 3.6, -4.9], [3.4, -4.3, 3.0, -3.5, 2.5, -3.0]]), brown, o);   /* neck and head */
  F(Q, EL(4.2, -6.15, 0.5, 0.18, 0.3), 'toy.cream', { gloss: 0 }); flat(Q, EL(3.65, -6.55, 0.13, 0.13), c('fur.charcoal'));
  F(Q, PG([[3.0, -6.8], [2.6, -7.5], [3.5, -7.0]]), 'toy.orange', {});
  F(Q, BZ([-0.9, -4.8], [[-0.2, -5.3, 1.0, -5.2, 1.4, -4.4], [0.9, -3.9, -0.3, -3.9, -0.9, -4.8]]), 'toy.red', { gloss: 0.7 });  /* the saddle */
  F(Q, BZ([2.2, -6.7], [[1.3, -6.9, 1.0, -5.9, 1.3, -4.9], [1.8, -5.3, 2.2, -5.9, 2.5, -6.4]]), 'toy.purple', { gloss: 0.5 });     /* the mane */
  F(Q, BZ([-2.7, -3.9], [[-3.8, -4.0, -4.2, -3.2, -4.0, -2.4], [-3.4, -2.8, -2.9, -3.3, -2.6, -3.5]]), 'toy.purple', { gloss: 0.5 });  /* the tail */
}
/* a toy train engine and wagon, side on, facing right */
function wheel(Q, x, y, r, name){ F(Q, EL(x, y, r, r), name, { gloss: 0.9 }); flat(Q, EL(x, y, r * 0.5, r * 0.5), c('toy.cream')); flat(Q, EL(x, y, r * 0.16, r * 0.16), c('shade.mid')); }
function paintTrain(Q){
  const g = Q.g;
  shadow(Q, 0.5, 0, 8.5, 0.7);
  /* wagon (left) */
  F(Q, RR(-8.6, -2.6, 4.4, 1.4, 0.2), 'toy.yellow', { dir: 'v', gloss: 1 });
  for (let i = 0; i < 4; i++){ g.fillStyle = c('room.woodDeep'); g.fillRect(-8.3 + i * 1.05, -1.7, 0.22, 1.25); }
  F(Q, RR(-8.8, -3.0, 4.8, 0.55, 0.2), 'toy.red', { dir: 'v', gloss: 1 });
  block(Q, -7.7, -3.0, 1.3, 'toy.blue', 'A', 0.04, false); block(Q, -6.0, -3.0, 1.3, 'toy.green', 'B', -0.05, false); F(Q, EL(-4.9, -3.65, 0.65, 0.65), 'toy.pink', { gloss: 1 });
  wheel(Q, -7.8, -0.78, 0.78, 'toy.red'); wheel(Q, -5.1, -0.78, 0.78, 'toy.red');
  F(Q, RR(-4.2, -1.1, 1.0, 0.25, 0.1), 'toy.steel', { dir: 'v' });                                                      /* the coupling */
  /* engine (right) */
  F(Q, RR(-3.3, -2.4, 6.9, 1.15, 0.3), 'toy.steel', { dir: 'v', gloss: 0.7 });                                           /* the frame */
  F(Q, RR(-1.0, -4.55, 4.9, 2.4, 1.15), 'toy.blue', { dir: 'v', gloss: 1 });                                              /* the boiler */
  F(Q, RR(-0.3, -4.55, 0.5, 2.4, 0.1), 'toy.yellow', { dir: 'h', gloss: 0.6 }); F(Q, RR(1.9, -4.55, 0.5, 2.4, 0.1), 'toy.yellow', { dir: 'h', gloss: 0.6 });   /* the bands */
  F(Q, RR(-3.3, -5.6, 2.5, 3.5, 0.25), 'toy.red', { gloss: 0.8 });                                                        /* the cab */
  F(Q, RR(-3.55, -6.05, 3.0, 0.6, 0.2), 'toy.yellow', { dir: 'v', gloss: 1 });
  flat(Q, RR(-2.9, -5.1, 1.5, 1.3, 0.2), c('room.glow'));
  F(Q, PG([[2.7, -4.4], [3.3, -4.4], [3.55, -6.6], [2.45, -6.6]]), 'toy.yellow', { dir: 'h', gloss: 0.8 });              /* the chimney */
  F(Q, RR(2.2, -7.0, 1.9, 0.55, 0.25), 'toy.red', { dir: 'v', gloss: 1 });
  F(Q, EL(0.9, -4.7, 0.65, 0.4), 'toy.yellow', { gloss: 0.9 });                                                           /* the dome */
  F(Q, PG([[3.9, -2.2], [5.3, -0.5], [3.9, -0.5]]), 'toy.red', { gloss: 0.4 });                                          /* the cowcatcher */
  F(Q, EL(3.75, -3.4, 0.5, 0.5), 'toy.cream', { gloss: 1 });
  wheel(Q, -1.8, -1.0, 1.0, 'toy.red'); wheel(Q, 0.9, -1.0, 1.0, 'toy.red'); wheel(Q, 3.0, -0.7, 0.7, 'toy.red');
}
/* the engine seen from behind, on the track ahead (the train ride): the cab's back, the boiler's round end, the chimney */
function paintEngineBack(Q){
  const g = Q.g;
  shadow(Q, 0, 0, 3.4, 0.5);
  F(Q, RR(-1.5, -3.4, 3.0, 2.9, 0.2), 'toy.blue', { gloss: 0.8 });                                                       /* the cab's back */
  F(Q, RR(-1.8, -3.85, 3.6, 0.5, 0.18), 'toy.yellow', { dir: 'v', gloss: 1 });                                            /* its roof */
  flat(Q, RR(-0.8, -2.9, 1.6, 1.3, 0.2), c('room.glow'));
  F(Q, EL(0, -2.1, 1.1, 1.1), 'toy.blue', { gloss: 1 }); void g;
  F(Q, PG([[-0.35, -2.9], [0.35, -2.9], [0.45, -4.6], [-0.45, -4.6]]), 'toy.yellow', { dir: 'h', gloss: 0.9 });          /* the chimney */
  F(Q, RR(-0.75, -5.0, 1.5, 0.4, 0.18), 'toy.red', { dir: 'v', gloss: 1 });
  wheel(Q, -1.5, -0.55, 0.55, 'toy.red'); wheel(Q, 1.5, -0.55, 0.55, 'toy.red');
}
/* the toy train's engine and its coal wagon are the same sprite 'train'; below: the little things */
const paintCandy = (nm, nm2) => (Q) => {
  const g = Q.g, hex = c(nm), tw = c(nm2);
  shadow(Q, 0.05, 0, 0.8, 0.14, 0.7);
  F(Q, PG([[-0.45, -0.42], [-0.95, -0.7], [-0.95, -0.14]]), tw, { gloss: 0.5 }); F(Q, PG([[0.45, -0.42], [0.95, -0.7], [0.95, -0.14]]), tw, { gloss: 0.5 });
  F(Q, EL(0, -0.42, 0.52, 0.34), hex, { gloss: 1 });
  g.save(); g.clip(EL(0, -0.42, 0.52, 0.34)[0]); g.strokeStyle = ha(c('toy.cream'), 0.85); g.lineWidth = 0.1; g.beginPath(); g.moveTo(-0.3, -0.8); g.lineTo(-0.1, -0.05); g.moveTo(0.1, -0.8); g.lineTo(0.3, -0.05); g.stroke(); g.restore();
};
function paintLolly(Q){
  shadow(Q, 0.05, 0, 0.5, 0.12, 0.7);
  stroke(Q, line([0, 0], [0, -0.85]), c('toy.cream'), 0.13);
  F(Q, EL(0, -1.15, 0.46, 0.46), 'toy.pink', { gloss: 1 });
  const g = Q.g; g.save(); g.clip(EL(0, -1.15, 0.46, 0.46)[0]); g.strokeStyle = c('toy.cream'); g.lineWidth = 0.1; g.beginPath(); g.arc(0, -1.15, 0.26, 0, TAU * 1.2); g.moveTo(0.12, -1.15); g.arc(0, -1.15, 0.12, 0, TAU); g.stroke(); g.restore();
}
function paintGumdrop(Q){
  const g = Q.g; shadow(Q, 0.05, 0, 0.6, 0.13, 0.7);
  F(Q, BZ([-0.5, 0], [[-0.5, -0.65, -0.3, -0.95, 0, -0.95], [0.3, -0.95, 0.5, -0.65, 0.5, 0]]), 'toy.green', { gloss: 1 });
  g.fillStyle = ha(c('earth.snow'), 0.5); for (const [x, y] of [[-0.2, -0.5], [0.12, -0.7], [0.15, -0.3], [-0.25, -0.2], [0.0, -0.45]]){ g.beginPath(); g.arc(x, y, 0.035, 0, TAU); g.fill(); }
}
/* a star to catch: gold, a soft highlight and a shade side; the base-middle is the star's bottom */
function paintStar(Q){
  const g = Q.g, hex = c('touch.sunflower');
  const halo = g.createRadialGradient(0, -0.75, 0, 0, -0.75, 0.9); halo.addColorStop(0, ha(c('sky.sun'), 0.6)); halo.addColorStop(1, ha(c('sky.sun'), 0)); g.fillStyle = halo; g.fillRect(-0.95, -1.65, 1.9, 1.8);
  F(Q, STAR(0, -0.75, 0.74, 0.5), hex, { gloss: 1 });
  stroke(Q, STAR(0, -0.75, 0.74, 0.5)[0], ha(shaded(hex), 0.6), 0.04);
}
/* a star of the hanging mobile (smaller, in the toys' own colours) */
const paintMStar = (nm) => (Q) => { F(Q, STAR(0, -0.45, 0.46, 0.5), nm, { gloss: 0.9 }); };
/* the dust bunny: a soft grey puff with two small dark eyes */
function paintDust(Q){
  const g = Q.g, d = c('room.dust'); shadow(Q, 0.1, 0, 1.2, 0.22, 0.6);
  for (const [x, y, r] of [[-0.5, -0.5, 0.5], [0.5, -0.55, 0.52], [0, -0.85, 0.55], [0, -0.45, 0.62], [-0.85, -0.3, 0.32], [0.85, -0.3, 0.34]]) F(Q, EL(x, y, r, r), d, { gloss: 0.3 });
  for (const sx of [-1, 1]){ flat(Q, EL(sx * 0.22, -0.58, 0.07, 0.09), c('fur.charcoal')); g.fillStyle = c('earth.snow'); g.beginPath(); g.arc(sx * 0.22 - 0.02, -0.61, 0.025, 0, TAU); g.fill(); }
}
/* the lost sock: a long stripy sock lying across the floor, the cuff at the left, the toe round at the right with a patch of a different colour */
function paintSock(Q){
  const g = Q.g, base = c('toy.cream'); shadow(Q, 0.1, 0, 2.0, 0.28);
  const sh = BZ([-1.6, -0.95], [[-0.9, -1.0, 0.3, -1.0, 0.9, -1.0], [1.7, -1.0, 2.0, -0.7, 2.0, -0.45], [2.0, -0.1, 1.5, 0, 0.9, 0], [0.2, 0, -0.9, 0, -1.6, 0]]);
  flat(Q, sh, base); g.save(); g.clip(sh[0]);
  for (let i = 0; i < 5; i++){ g.fillStyle = c(i % 2 ? 'toy.pink' : 'toy.purple'); g.fillRect(-1.6 + i * 0.6, -1.0, 0.3, 1.0); }
  g.fillStyle = c('toy.blue'); g.beginPath(); g.ellipse(1.75, -0.45, 0.4, 0.5, 0, 0, TAU); g.fill();
  g.restore(); lit(Q, sh, base, { dir: 'v', gloss: 0.5 });
  F(Q, RR(-1.9, -1.1, 0.5, 1.2, 0.15), 'toy.cream', { dir: 'h', gloss: 0.3 });
}
/* the blanket's fringe hanging from the edge of the bed: a band and tassels (the base is the tassels' tips) */
function paintFringe(Q){
  const g = Q.g, W2 = 13;
  F(Q, RR(-W2, -3.2, 2 * W2, 0.8, 0.1), 'toy.blue', { dir: 'v', gloss: 0.5 });
  for (let i = 0; i < 26; i++){
    const x = -W2 + 0.5 + i * 1.0, len = 2.0 + 0.3 * Math.sin(i * 1.9), nm = i % 3 === 0 ? 'toy.yellow' : i % 3 === 1 ? 'toy.cream' : 'toy.red';
    F(Q, RR(x - 0.2, -2.4, 0.4, len, 0.2), nm, { dir: 'h', gloss: 0.5 });
  }
  g.fillStyle = ha(c('shade.shadow'), 0.12); g.fillRect(-W2, -2.4, 2 * W2, 0.3);
}
/* a beam of the bed's frame: a slat of wood across the way, hung low */
function paintSlat(Q){
  const g = Q.g, W2 = 13; F(Q, RR(-W2, -1.0, 2 * W2, 1.0, 0.1), 'room.slat', { dir: 'v', gloss: 0.4 });
  g.fillStyle = ha(c('room.slatDeep'), 0.5); for (let i = 0; i < 14; i++) g.fillRect(-W2 + 0.5 + i * 1.9, -0.8, 1.1, 0.07);
  g.fillStyle = c('room.slatDeep'); g.fillRect(-W2, -0.1, 2 * W2, 0.1);
}
/* the light at the far end of the bed: a bright opening, warm at the edges (soft, so it can be scaled up as we reach it) */
function paintExit(Q){
  const g = Q.g, W2 = 16, H2 = 5;
  const gl = g.createRadialGradient(0, -H2 * 0.5, 0, 0, -H2 * 0.5, W2); gl.addColorStop(0, ha(c('room.daylight'), 0.9)); gl.addColorStop(0.5, ha(c('room.glow'), 0.55)); gl.addColorStop(1, ha(c('room.glow'), 0));
  g.fillStyle = gl; g.fillRect(-W2, -H2 * 1.6, 2 * W2, H2 * 1.8);
  g.filter = `blur(${(0.7 * Q.u).toFixed(1)}px)`; g.fillStyle = c('room.daylight'); g.beginPath(); g.roundRect(-W2 * 0.62, -H2 * 0.95, W2 * 1.24, H2 * 0.9, 0.8); g.fill(); g.filter = 'none';
}
/* shelf-top things: a piggy bank, a globe, an alarm clock (made up and generic) */
function paintPiggy(Q){
  const g = Q.g, pk = c('toy.pink'); shadow(Q, 0.2, 0, 2.3, 0.4);
  for (const x of [-1.0, 1.0]) F(Q, RR(x - 0.28, -0.8, 0.56, 0.8, 0.15), 'toy.pink', { gloss: 0.3 });
  F(Q, EL(0, -1.9, 1.9, 1.2), pk, { gloss: 1 }); F(Q, EL(1.8, -1.95, 0.75, 0.6), 'toy.pink', { gloss: 0.8 }); F(Q, PG([[1.0, -2.8], [1.35, -3.5], [1.8, -2.75]]), 'toy.pink', { gloss: 0.3 });
  flat(Q, EL(2.1, -2.0, 0.1, 0.15), c('fur.charcoal')); flat(Q, EL(1.45, -2.4, 0.09, 0.11), c('fur.charcoal'));
  flat(Q, RR(-0.5, -3.08, 1.0, 0.14, 0.06), shaded(pk)); stroke(Q, line([-1.9, -2.0], [-2.25, -2.3], [-2.0, -2.5]), pk, 0.14); void g;
}
function paintGlobe(Q){
  const g = Q.g; shadow(Q, 0.1, 0, 1.8, 0.3);
  F(Q, RR(-0.9, -0.4, 1.8, 0.4, 0.15), 'room.woodDark', { dir: 'v', gloss: 0.5 }); F(Q, RR(-0.15, -1.3, 0.3, 1.0, 0.05), 'room.woodDark', { dir: 'h', gloss: 0.3 });
  F(Q, EL(0, -2.5, 1.35, 1.35), 'toy.blue', { gloss: 1 });
  g.save(); g.clip(EL(0, -2.5, 1.35, 1.35)[0]); g.fillStyle = c('toy.green'); g.beginPath(); g.ellipse(-0.45, -2.8, 0.5, 0.6, 0.3, 0, TAU); g.ellipse(0.5, -2.1, 0.45, 0.35, -0.3, 0, TAU); g.fill(); g.restore(); lit(Q, EL(0, -2.5, 1.35, 1.35), c('toy.blue'), { gloss: 1 });
}
function paintClock(Q){
  const g = Q.g; shadow(Q, 0.1, 0, 1.6, 0.28);
  for (const x of [-0.8, 0.8]) F(Q, RR(x - 0.15, -0.5, 0.3, 0.5, 0.1), 'toy.steel', { dir: 'h' });
  F(Q, EL(-0.8, -2.6, 0.55, 0.45), 'toy.red', { gloss: 1 }); F(Q, EL(0.8, -2.6, 0.55, 0.45), 'toy.red', { gloss: 1 });
  F(Q, EL(0, -1.45, 1.25, 1.25), 'toy.red', { gloss: 1 }); flat(Q, EL(0, -1.45, 0.95, 0.95), c('toy.cream'));
  stroke(Q, line([0, -1.45], [0, -2.1]), c('fur.charcoal'), 0.1); stroke(Q, line([0, -1.45], [0.5, -1.2]), c('fur.charcoal'), 0.1);
  for (let i = 0; i < 12; i++){ const a = i * TAU / 12; g.fillStyle = c('fur.charcoal'); g.beginPath(); g.arc(Math.sin(a) * 0.82, -1.45 - Math.cos(a) * 0.82, 0.05, 0, TAU); g.fill(); }
}
/* the arch bridge the toy train crosses: block pillars, an arch of wedges, a deck with railings and the track on it; ramps run down each side. Seen from the front. */
function paintBridge(Q){
  const g = Q.g, ex = 5.3, ey = 2.5, ox = 6.0, oy = 3.2, N = 11;
  shadow(Q, 0.3, 0, 14.5, 0.8);
  /* the ramps of track down to the floor, left and right (a wooden wedge each) */
  for (const s of [-1, 1]) F(Q, PG([[s * 8.8, -3.4], [s * 15.5, 0], [s * 15.5, 0], [s * 8.8, 0]]), 'room.wood', { dir: 'v', gloss: 0.3 });
  /* pillars: two stacks of blocks each side */
  for (const s of [-1, 1]){ column(Q, s * 7.3, 0, 3, 1.55, s > 0 ? 2 : 5); column(Q, s * 8.0, 0, 2, 1.1, s > 0 ? 6 : 1); }
  /* the opening is dark and deep: seen through the arch the underside of the deck */
  flat(Q, EL(0, 0, ex, ey), mix(c('room.slatDeep'), c('room.under'), 0.3)); { const gr = g.createLinearGradient(0, -ey, 0, 0); gr.addColorStop(0, ha(c('room.under'), 0.5)); gr.addColorStop(1, ha(c('room.under'), 0)); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, ex, ey, 0, Math.PI, 0); g.fill(); }
  /* the arch's ring: wedges between the inner and outer ellipse (the half above the floor) */
  for (let i = 0; i < N; i++){
    const a0 = Math.PI + i * Math.PI / N, a1 = Math.PI + (i + 1) * Math.PI / N, p = (a, rx, ry) => [Math.cos(a) * rx, Math.sin(a) * ry];
    F(Q, PG([p(a0, ex, ey), p(a0, ox, oy), p(a1, ox, oy), p(a1, ex, ey)]), COLS[(i * 3 + 1) % 7], { gloss: 0.6 });
    g.strokeStyle = ha(c('shade.shadow'), 0.2); g.lineWidth = 0.05; g.beginPath(); const q0 = p(a0, ex, ey), q1 = p(a0, ox, oy); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.stroke();
  }
  /* the deck: a wooden board along the top, the railing posts, the track (two rails and sleepers) */
  F(Q, RR(-9.4, -3.4 - 0.7, 18.8, 0.7, 0.1), 'room.wood', { dir: 'v', gloss: 0.6 });
  for (let i = 0; i < 38; i++){ g.fillStyle = c('room.woodDeep'); g.fillRect(-9.2 + i * 0.5, -3.4 - 0.45, 0.2, 0.3); }
  for (const x of [-9.0, -6.0, -3.0, 0, 3.0, 6.0, 9.0]) F(Q, RR(x - 0.18, -3.4 - 1.5, 0.36, 0.8, 0.1), 'toy.red', { dir: 'h', gloss: 0.6 });
  F(Q, RR(-9.4, -3.4 - 1.6, 18.8, 0.26, 0.12), 'toy.red', { dir: 'v', gloss: 0.9 });
  g.fillStyle = ha(c('shade.shadow'), 0.2); g.fillRect(-9.4, -3.4 - 0.7, 18.8, 0.14);
}

/* the bed seen from the foot of the room: a frame post, the mattress edge with its blanket hanging down in folds, the dark under it (the train ride's far side) */
function paintBed(Q){
  const g = Q.g, W = 30, top = -5.4, hem = -3.2, dk = c('room.under');
  { const gr = g.createLinearGradient(0, hem, 0, 0); gr.addColorStop(0, ha(dk, 0.95)); gr.addColorStop(1, ha(dk, 0.7)); g.fillStyle = gr; g.fillRect(0, hem, W, -hem); }
  F(Q, EL(5.2, -0.65, 0.65, 0.65), 'toy.red', { gloss: 0.8 }); F(Q, EL(19.5, -0.45, 1.0, 0.45, 0.3), 'toy.green', { gloss: 0.4 });
  F(Q, RR(-0.3, top, W + 0.3, 1.0, 0.3), 'toy.cream', { dir: 'v', gloss: 0.4 });
  const pts = []; for (let i = 0; i <= 30; i++) pts.push([i, hem + (i % 2 ? 0.36 : -0.1) + Math.sin(i * 0.9) * 0.14]);
  const P = new Path2D(); P.moveTo(-0.3, top + 0.7); P.lineTo(W, top + 0.7); for (let i = pts.length - 1; i >= 0; i--) P.quadraticCurveTo(pts[i][0] + 0.5, pts[i][1] + 0.75, pts[i][0], pts[i][1]); P.closePath();
  flat(Q, [P, { x: 0, y: top + 0.7, w: W, h: hem - top + 0.5 }], c('toy.blue'));
  g.save(); g.clip(P);
  for (let i = 0; i < 16; i++){ g.fillStyle = ha(i % 2 ? c('toy.cream') : c('toy.yellow'), 0.9); g.fillRect(i * 2, top + 0.7, 1.0, hem - top + 1); }
  for (let i = 0; i < 15; i++) flat(Q, EL(1 + i * 2, top + 2.1 + (i % 2) * 0.1, 0.32, 0.32), c(COLS[i % 7]));
  for (let i = 0; i < 10; i++){ const x = 1.5 + i * 3.1, gr = g.createLinearGradient(x - 0.7, 0, x + 0.9, 0); gr.addColorStop(0, ha(c('shade.shadow'), 0)); gr.addColorStop(0.55, ha(c('shade.shadow'), 0.28)); gr.addColorStop(1, ha(c('earth.snow'), 0.16)); g.fillStyle = gr; g.fillRect(x - 0.7, top + 0.7, 1.6, hem - top + 1); }
  const sg = g.createLinearGradient(0, top + 0.7, 0, hem + 0.4); sg.addColorStop(0, ha(c('earth.snow'), 0.28)); sg.addColorStop(0.18, ha(c('earth.snow'), 0)); sg.addColorStop(0.8, ha(c('shade.shadow'), 0)); sg.addColorStop(1, ha(c('shade.shadow'), 0.4)); g.fillStyle = sg; g.fillRect(0, top + 0.7, W, hem - top + 1);
  g.restore();
  F(Q, RR(-1.0, -7.0, 1.3, 7.0, 0.35), 'room.woodDark', { dir: 'h', gloss: 0.6 }); F(Q, EL(-0.35, -7.15, 0.85, 0.5), 'room.wood', { gloss: 0.8 });
  F(Q, RR(-1.0, -3.6, 31, 0.5, 0.15), 'room.wood', { dir: 'v', gloss: 0.4 });
}
/* w: width in RH, l: how far the picture reaches left of the base-middle (default half), h: height, u: pixels per RH when painted. in: set for toys that stand in the way as scenery (checked by the lane test). */
export const TOYS = {
  tower: { w: 6, h: 18.8, u: 40, paint: paintTower, haze: 0.3 },
  blocks: { w: 4.6, h: 4.3, u: 100, paint: paintBlocks },
  teddy: { w: 9, h: 10.0, u: 62, paint: paintTeddy },
  dollhouse: { w: 12.4, l: 5.4, h: 11.4, u: 52, paint: paintDollhouse },
  crayons: { w: 12.4, l: 5.5, h: 3.6, u: 70, paint: paintCrayons },
  rings: { w: 5.6, h: 5.4, u: 78, paint: paintRings },
  top: { w: 4.0, h: 4.2, u: 90, paint: paintTop },
  toybox: { w: 8, h: 5.6, u: 58, paint: paintToybox },
  ballpit: { w: 9, h: 6, u: 50, paint: paintBallpit },
  horse: { w: 10, l: 4.6, h: 8.2, u: 48, paint: paintHorse },
  train: { w: 14.6, l: 9.0, h: 8.4, u: 64, paint: paintTrain },
  bed: { w: 31.5, l: 1.2, h: 8.6, u: 34, paint: paintBed },
  crayonbox: { w: 9.6, l: 4.6, h: 3.4, u: 60, paint: paintCrayonBox },
  crayon1: { w: 4.0, l: 2.0, h: 1.2, u: 100, paint: paintCrayon1 },
  stack: { w: 1.4, h: 2.9, u: 90, paint: paintStack },
  fallen: { w: 2.4, h: 1.2, u: 110, paint: paintFallen },
  candy0: { w: 2.0, h: 0.95, u: 110, paint: paintCandy('toy.pink', 'toy.cream') },
  candy1: { w: 2.0, h: 0.95, u: 110, paint: paintCandy('toy.orange', 'toy.yellow') },
  candy2: { w: 2.0, h: 0.95, u: 110, paint: paintCandy('toy.blue', 'toy.cream') },
  lolly: { w: 1.2, h: 1.7, u: 110, paint: paintLolly },
  gumdrop: { w: 1.4, h: 1.1, u: 110, paint: paintGumdrop },
  star: { w: 1.9, h: 1.5, u: 96, paint: paintStar, haze: 0.2 },
  mstar0: { w: 1.2, h: 1.1, u: 110, paint: paintMStar('toy.yellow') },
  mstar1: { w: 1.2, h: 1.1, u: 110, paint: paintMStar('toy.pink') },
  mstar2: { w: 1.2, h: 1.1, u: 110, paint: paintMStar('toy.blue') },
  dust: { w: 3.0, h: 1.5, u: 110, paint: paintDust },
  sock: { w: 4.0, l: 2.0, h: 1.2, u: 100, paint: paintSock },
  fringe: { w: 26, h: 3.2, u: 36, paint: paintFringe },
  slat: { w: 26, h: 1.0, u: 36, paint: paintSlat },
  exit: { w: 32, h: 7.5, u: 22, paint: paintExit, dark: false },
  piggy: { w: 5.4, l: 2.7, h: 3.3, u: 80, paint: paintPiggy },
  globe: { w: 3.2, h: 3.9, u: 80, paint: paintGlobe },
  clock: { w: 3.2, h: 2.9, u: 80, paint: paintClock },
  bridge: { w: 31.2, h: 5.4, u: 28, paint: paintBridge },
  engineback: { w: 4.0, h: 5.2, u: 80, paint: paintEngineBack },
  boxback: { w: 13.4, h: 8.4, u: 36, paint: paintBigBox('back') },
  boxfront: { w: 12.4, h: 4.8, u: 36, paint: paintBigBox('front') }
};
export const COLS_N = [4, 5, 6, 7, 8, 9, 10, 11, 12];
for (const n of COLS_N) TOYS['col' + n] = { w: 2.4, h: n * 1.89 + 1.7, u: 44, paint: paintCol(n, n * 3 % 7), haze: 0.9 };
const PAD = 0.3;
/* where a toy stands across the way: [x0, x1] for a toy at X, scaled by s, maybe flipped (the lane test uses this) */
export function footprint(name, X, o = {}){
  const T = TOYS[name], s = o.s || 1, l = (T.l == null ? T.w / 2 : T.l) * s, r = (T.w - (T.l == null ? T.w / 2 : T.l)) * s;
  return o.flip ? [X - r, X + l] : [X - l, X + r];
}

/* the grain a painted style lays over its shapes (made once: a small tile of specks, no random numbers) */
function grainOf(g0){
  if (typeof document === 'undefined') return null;
  const t = document.createElement('canvas'); t.width = t.height = 96; const g = t.getContext('2d'), im = g.createImageData(96, 96), dk = hexRgb(c('shade.shadow')), lt = hexRgb(c('earth.snow'));
  let s = 12345;
  for (let i = 0; i < 96 * 96; i++){ s = (s * 1664525 + 1013904223) >>> 0; const v = (s >>> 8) / 16777216, d = v < 0.5, a = d ? (0.5 - v) * 2 : (v - 0.5) * 2, col = d ? dk : lt; im.data[i * 4] = col[0]; im.data[i * 4 + 1] = col[1]; im.data[i * 4 + 2] = col[2]; im.data[i * 4 + 3] = Math.round(a * a * 34); }
  g.putImageData(im, 0, 0); return g0.createPattern(t, 'repeat');
}

/* a toy's sprite: { cv, ox, oy, u } with the toy's base-middle at (ox, oy) pixels; the twins (hazed far, dim) are made once from it */
export function toySprite(name){
  const T = TOYS[name], u = T.u, w = Math.ceil((T.w + 2 * PAD) * u), h = Math.ceil((T.h + PAD * 1.2) * u);
  const ox = Math.round(((T.l == null ? T.w / 2 : T.l) + PAD) * u), oy = Math.round((T.h + PAD * 0.3) * u);
  const cv = sprite(`pr|${name}|${u}`, w, h, (g) => {
    g.save(); g.translate(ox, oy); g.scale(u, u);
    const Q = { g, u, grain: grainOf(g) }; if (Q.grain) Q.grain.setTransform(new DOMMatrix([1 / u, 0, 0, 1 / u, 0, 0]));
    T.paint(Q); g.restore();
  });
  return cv && { cv, ox, oy, u, w, h, name };
}
/* a twin of a picture: 'far' mixed toward the haze, a little blurred and greyer, at half size; 'dim' mixed toward the dark under the bed */
function twin(sp, kind, amt = 0.5){
  const far = kind === 'far', half = far ? 0.5 : 1, a = Math.round(Math.min(0.9, amt) * 10) / 10, key = `pr|${sp.name}|${sp.u}|${kind}|${a}`, w = Math.ceil(sp.w * half), h = Math.ceil(sp.h * half);
  return sprite(key, w, h, (g) => {
    if (far){ const bl = HAZE_BLUR * sp.u * half / 60; g.filter = bl > 0.2 ? `blur(${bl.toFixed(2)}px) saturate(0.78)` : 'saturate(0.78)'; g.drawImage(sp.cv, 0, 0, w, h); g.filter = 'none'; g.globalCompositeOperation = 'source-atop'; g.fillStyle = ha(c('room.haze'), a); g.fillRect(0, 0, w, h); }
    else { g.drawImage(sp.cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = ha(c('room.under'), a); g.fillRect(0, 0, w, h); }
  });
}
/* make every toy's picture (and its twins) now: the game does it a few a frame during the start, so nothing is painted in the middle of play */
export const TOY_NAMES = Object.keys(TOYS);
const DARK_TOYS = new Set(['dust', 'sock', 'fringe', 'slat', 'star']);          /* (the toys that are ever seen in the dark under the bed) */
export function warmToy(name){ const sp = toySprite(name); if (sp){ twin(sp, 'far', 0.4); if (DARK_TOYS.has(name)) twin(sp, 'dim', 0.5); } return !!sp; }

/* (tools/tiny-dash-bench.mjs --stages sets window.__probe to time each stage of a frame) */
export const probe = (name) => { if (typeof window !== 'undefined' && window.__probe) window.__probe(name); };

/* ---------- the camera ---------- */
/* hz: where the horizon is (screen heights from the top), feet: where the runners' feet are, up: the camera is this much higher (RH), dx: the whole picture's middle is moved this many pixels
   to the right (four runners: so Cubo's card in the corner stays clear of the leftmost runner's legs) */
export function camera(W, H, { hz: hzF = 0.5, feet = FEET, up = 0, dx = 0 } = {}){
  const rp = RHF * H, hz = hzF * H;
  return { W, H, rp, hz, cx: W / 2 + dx, dx, cam: (feet * H - hz) / rp + up, k: (Z) => D0 / (D0 + Z) };
}
export const sxP = (P, X, k) => P.cx + X * P.rp * k, syP = (P, Y, k) => P.hz + (P.cam - Y) * P.rp * k;
export const floorQuad = (P, x0, x1, z0, z1, y = 0) => { const k0 = P.k(Math.max(z0, -3)), k1 = P.k(Math.max(z1, -3)); return [[sxP(P, x0, k0), syP(P, y, k0)], [sxP(P, x1, k0), syP(P, y, k0)], [sxP(P, x1, k1), syP(P, y, k1)], [sxP(P, x0, k1), syP(P, y, k1)]]; };
export const addPoly = (g, pts) => { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); };
/* how far in front of the camera's picture plane the zones that fly a thing past the runners treat Z < 0: the thing zooms off the top of the picture (we run under it) */
export const passZ = (Z) => Z < 0 ? Z * 3.4 : Z;

/* laying a toy sprite down: base middle at world (X, Z), height o.y above the floor; far toys fade into haze (past Z 44 only the hazed, softly blurred twin is laid down; between 20 and 50 the sharp one with the
   twin fading in over it); o.dim (0..1) mixes toward the dark under the bed; o.s scales, o.flip mirrors, o.alpha fades, o.haze scales the haze */
export function put(c2, P, name, X, Z, o = {}){
  const sp = toySprite(name); if (!sp) return;
  const k = P.k(Z), ppr = P.rp * k, f = ppr * (o.s || 1) / sp.u, x = sxP(P, X, k), y = syP(P, o.y || 0, k), w = sp.w * f, h = sp.h * f;
  if (x + w < 0 || x - w > P.W || !(k > 0) || w > 9000) return;
  const dy = y - sp.oy * f, T = TOYS[name], g = c2, a0 = o.alpha == null ? 1 : o.alpha;
  if (dy > P.H || dy + h < 0) return;
  const fw = smooth(Z, 22, 40), amt = HAZE * (T.haze == null ? 1 : T.haze) * (o.haze == null ? 1 : o.haze) * 1.15;
  g.save(); g.translate(x, 0); if (o.flip) g.scale(-1, 1);
  const dx = -sp.ox * f;
  const tw = fw > 0.02 && amt > 0.04 ? twin(sp, 'far', amt) : null;
  if (!(tw && fw > 0.98)){ g.globalAlpha = a0; g.drawImage(sp.cv, dx, dy, w, h); }
  if (tw){ g.globalAlpha = a0 * (fw > 0.98 ? 1 : fw); g.drawImage(tw, dx, dy, w, h); }
  if (o.dim > 0.03 && T.dark !== false){ const td = twin(sp, 'dim', Math.max(0.2, Math.round(o.dim * 3) / 3)); if (td){ g.globalAlpha = a0; g.drawImage(td, dx, dy, w, h); } }
  g.restore(); g.globalAlpha = 1;
  probe('toy ' + name);
}

/* ---------- baked pictures ---------- */
/* an opaque full-size picture, painted once and kept (a copy of an opaque picture is the cheapest thing a canvas does); the game bakes each a frame during the start */
const BAKED = new Map();
export function bake(key, W, H, paint){
  let cv = BAKED.get(key);
  if (!cv){
    if (typeof document === 'undefined') return null;
    cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { alpha: false }); if (!g) return null;
    paint(g); BAKED.set(key, cv);
    while (BAKED.size > 16) BAKED.delete(BAKED.keys().next().value);
  }
  return cv;
}
export const isBaked = (key) => BAKED.has(key);
/* a transparent picture of the given size in the shared sprite cache (the train's wagon is two of them) */
export const spritePic = (key, W, H, paint) => sprite(key, W, H, paint);
/* the warm pool of light under the bed that keeps the runners readable: a soft round gradient, laid down stretched and added to the dark */
export function glowSprite(){
  return sprite('pr|glow|256', 256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, ha(c('room.glow'), 0.62)); gr.addColorStop(0.4, ha(c('toy.orange'), 0.26)); gr.addColorStop(1, ha(c('toy.orange'), 0)); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
}

/* ---------- the room (wall, window, floor): the pieces every backdrop is made of ---------- */
/* the wall down to the baseboard: warm, brighter up by the window, a pale starry wallpaper; x0..x1 the width to cover (a wider one for a picture that is panned) */
export function paintWall(g, W, H, wallY, { x0 = 0, x1 = W, deco = 'bunting', window: win = true } = {}){
  const wl = c('room.wall'), wlL = c('room.wallLight'), wlS = c('room.wallShade'), snow = c('earth.snow');
  { const gr = g.createLinearGradient(0, 0, 0, wallY); gr.addColorStop(0, wlL); gr.addColorStop(0.55, wl); gr.addColorStop(1, mix(wl, wlS, 0.7)); g.fillStyle = gr; g.fillRect(x0, 0, x1 - x0, wallY); }
  g.fillStyle = ha(wlS, 0.22); for (let x = Math.floor(x0 / 96) * 96; x < x1; x += 96) g.fillRect(x, 0, 36, wallY);
  for (let y = 40; y < wallY - 40; y += 90) for (let x = Math.floor(x0 / 192) * 192 + 48; x < x1; x += 192){
    const sx = x + (Math.floor(y / 90) % 2) * 96; g.fillStyle = ha(c('toy.yellow'), 0.35); g.beginPath();
    for (let i = 0; i < 10; i++){ const r = i % 2 ? 6 : 14, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(sx + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill();
  }
  if (win){
    /* the window: upper left, a sky, a sun glare, a cross of frame, curtains and a sill */
    const wx = 130, wy = 56, ww = 520, wh = 360;
    { const sk = g.createLinearGradient(0, wy, 0, wy + wh); sk.addColorStop(0, c('sky.high')); sk.addColorStop(1, c('sky.horizon')); g.fillStyle = sk; g.fillRect(wx, wy, ww, wh); }
    g.fillStyle = ha(snow, 0.85); for (const [cx, cy, r] of [[250, 330, 60], [320, 320, 78], [400, 335, 54], [560, 160, 46], [610, 150, 34]]){ g.beginPath(); g.ellipse(wx + cx - 100, cy - 100 + wy - 56, r * 1.5, r * 0.62, 0, 0, TAU); g.fill(); }
    { const sg = g.createRadialGradient(wx + 110, wy + 80, 0, wx + 110, wy + 80, 300); sg.addColorStop(0, ha(c('sky.sun'), 0.95)); sg.addColorStop(1, ha(c('sky.sunGlow'), 0)); g.fillStyle = sg; g.fillRect(wx, wy, ww, wh); }
    g.fillStyle = snow; g.fillRect(wx - 16, wy - 16, ww + 32, 18); g.fillRect(wx - 16, wy + wh - 2, ww + 32, 16); g.fillRect(wx - 16, wy - 16, 18, wh + 32); g.fillRect(wx + ww - 2, wy - 16, 18, wh + 32); g.fillRect(wx + ww / 2 - 8, wy, 16, wh); g.fillRect(wx, wy + wh / 2 - 8, ww, 16);
    g.fillStyle = ha(wlS, 0.5); g.fillRect(wx - 16, wy + wh + 14, ww + 32, 10);
    for (const [cx0, dir] of [[wx - 70, 1], [wx + ww + 60, -1]]){          /* curtains: swags of toy colour */
      const cw = 86; g.fillStyle = c('toy.red'); g.beginPath(); g.moveTo(cx0, wy - 40); g.lineTo(cx0 + cw * dir, wy - 40); g.quadraticCurveTo(cx0 + cw * dir * 0.5, wy + wh * 0.5, cx0 + cw * dir * 0.1, wy + wh + 40); g.lineTo(cx0 - cw * dir * 0.2, wy + wh + 40); g.closePath(); g.fill();
      const sh2 = g.createLinearGradient(cx0, 0, cx0 + cw * dir, 0); sh2.addColorStop(0, ha(c('shade.shadow'), 0.3)); sh2.addColorStop(0.5, ha(snow, 0.15)); sh2.addColorStop(1, ha(c('shade.shadow'), 0.35)); g.fillStyle = sh2; g.fill();
    }
  }
  const line_ = (x) => 118 + Math.sin((x / W) * Math.PI) * 74;
  if (deco === 'bunting'){
    g.strokeStyle = c('room.woodDeep'); g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W; x += 20){ const y = line_(x) + 190; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    for (let i = 0; i < 28; i++){ const x = 710 + i * 42; if (x > W - 30) break; const y = line_(x) + 190; g.fillStyle = c(COLS[i % 7]); g.beginPath(); g.moveTo(x - 17, y); g.lineTo(x + 17, y + 1); g.lineTo(x, y + 44); g.closePath(); g.fill(); g.fillStyle = ha(c('shade.shadow'), 0.22); g.beginPath(); g.moveTo(x + 17, y + 1); g.lineTo(x, y + 44); g.lineTo(x + 3, y + 8); g.closePath(); g.fill(); }
  } else if (deco === 'fairy'){
    g.strokeStyle = ha(c('room.woodDeep'), 0.8); g.lineWidth = 3; g.beginPath(); for (let x = Math.min(700, x0); x <= x1; x += 20){ const y = line_(x) + 110 + Math.sin(x / 70) * 14; if (x > Math.min(700, x0)) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    for (let i = 0; i < 22; i++){ const x = 720 + i * 56, y = line_(x) + 110 + Math.sin(x / 70) * 14 + 16, nm = c(COLS[i % 7]); const gl = g.createRadialGradient(x, y, 0, x, y, 28); gl.addColorStop(0, ha(c('room.fairy'), 0.75)); gl.addColorStop(0.3, ha(nm, 0.35)); gl.addColorStop(1, ha(nm, 0)); g.fillStyle = gl; g.fillRect(x - 30, y - 30, 60, 60); g.fillStyle = c('room.fairy'); g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
  }
  g.fillStyle = c('room.wood'); g.fillRect(x0, wallY - 26, x1 - x0, 26); g.fillStyle = ha(snow, 0.25); g.fillRect(x0, wallY - 26, x1 - x0, 5);          /* the baseboard */
}
/* the floor from the wall to the bottom of the picture: boards that run across (they do not converge), a few seams, fainter far away */
export function paintFloor(g, W, H, P, wallY, { x0 = 0, x1 = W } = {}){
  const fl = g.createLinearGradient(0, wallY, 0, H); fl.addColorStop(0, mix(c('room.woodLight'), c('room.wall'), 0.4)); fl.addColorStop(0.35, c('room.woodLight')); fl.addColorStop(1, c('room.wood'));
  g.fillStyle = fl; g.fillRect(x0, wallY, x1 - x0, H - wallY);
  for (let i = 0; i < 40; i++){
    const Z = 70 * Math.pow(0.84, i) - 3, k = P.k(Z), y = syP(P, 0, k); if (y > H + 40 || y < wallY) continue;
    const fade = 1 - smooth(y, wallY, wallY + 260) * 0.55, y2 = syP(P, 0, P.k(Z - Z * 0.16));
    g.fillStyle = ha(c('room.woodDeep'), (i % 2 ? 0.1 : 0.04) * fade); g.fillRect(x0, y, x1 - x0, Math.max(1, y2 - y));
    g.fillStyle = ha(c('room.woodDeep'), 0.18 * fade); g.fillRect(x0, y, x1 - x0, Math.max(1.5, 0.045 * P.rp * k));
  }
}
/* the atmospheric haze, the window's light across the floor and the walls' darkening corners */
export function paintAir(g, W, H, P, wallY, { x0 = 0, x1 = W, light = true, vig = 0.34 } = {}){
  { const hz = g.createLinearGradient(0, wallY - 30, 0, wallY + 280), hc = c('room.haze'); hz.addColorStop(0, ha(hc, 0.9)); hz.addColorStop(0.35, ha(hc, HAZE * 0.7)); hz.addColorStop(1, ha(hc, 0)); g.fillStyle = hz; g.fillRect(x0, wallY - 30, x1 - x0, 310); }
  if (light){
    const k0 = P.k(3), k1 = P.k(30), lp = [[sxP(P, -1, k0), syP(P, 0, k0)], [sxP(P, 11, k0), syP(P, 0, k0)], [sxP(P, 9.5, k1), syP(P, 0, k1)], [sxP(P, 1.5, k1), syP(P, 0, k1)]];
    g.save(); g.filter = 'blur(24px)'; g.fillStyle = ha(c('sky.sun'), 0.32); g.beginPath(); addPoly(g, lp); g.fill(); g.restore();
    const wx = 130, ww = 520, wy = 56, wh = 360; g.fillStyle = ha(c('sky.sunGlow'), 0.1);
    for (const [a, b] of [[0.0, 0.16], [0.3, 0.42], [0.62, 0.74]]){ g.beginPath(); g.moveTo(wx + ww * a, wy + wh); g.lineTo(wx + ww * b, wy + wh); g.lineTo(wx + ww * b + 560, wallY - 26); g.lineTo(wx + ww * a + 560, wallY - 26); g.closePath(); g.fill(); }
  }
  if (vig){ const vg = g.createRadialGradient(W * 0.5, H * 0.46, H * 0.45, W * 0.5, H * 0.46, H * 1.05); vg.addColorStop(0, ha(c('shade.shadow'), 0)); vg.addColorStop(1, ha(c('shade.shadow'), vig)); g.fillStyle = vg; g.fillRect(x0, 0, x1 - x0, H); }
}
/* the calm rug (owner, 2026-11-30: the old rug was far too busy): a cream edge, one thin rust line, then a plain field */
export const RUG_X = 5.6, RUG_END = 56, RUG_START = -3;
export function paintRug(g, P){
  const rg = c('room.rug'), cr = c('room.rugCream'), ru = c('room.rugRust');
  g.fillStyle = ha(c('shade.shadow'), 0.3); g.beginPath(); addPoly(g, floorQuad(P, -RUG_X - 0.25, RUG_X + 0.45, RUG_START, RUG_END + 0.4)); g.fill();
  for (const [r, hex] of [[RUG_X, cr], [RUG_X - 0.4, ru], [RUG_X - 0.55, rg]]){ g.fillStyle = hex; g.beginPath(); addPoly(g, floorQuad(P, -r, r, RUG_START, RUG_END)); g.fill(); }
  { const k = P.k(RUG_END), y = syP(P, 0, k), xa = sxP(P, -RUG_X, k), xb = sxP(P, RUG_X, k); g.fillStyle = cr; for (let x = xa; x < xb; x += 7) g.fillRect(x, y - 3, 3, 6); }
}

/* ---------- the live pieces ---------- */
export const ROW = 6;                     /* the rug's faint stripes repeat every 6 RH */
/* calm: only faint cream stripes across the rug, one every ROW, so the floor still shows speed - no diamonds, flowers or dots */
export function rugStripes(c2, P, z){
  const cr = c('room.rugCream'), phase = ((z % ROW) + ROW) % ROW, W2 = RUG_X - 0.7, D = 0.35;
  c2.fillStyle = cr; c2.globalAlpha = 0.16; c2.beginPath();
  for (let j = Math.floor((-1.5 + phase) / ROW); j <= Math.ceil((RUG_END - 3 + phase) / ROW); j++){
    const Zc = j * ROW - phase; if (Zc + D < -1.5 || Zc > RUG_END - 3) continue;
    addPoly(c2, floorQuad(P, -W2, W2, Math.max(-3, Zc), Math.max(-3, Zc + D)));
  }
  c2.fill(); c2.globalAlpha = 1;
}
/* the toy train's track across the rug at depth Zt: bed, sleepers, two rails */
export function track(c2, P, Zt, x0 = -26, x1 = 26){
  const wood = c('room.woodDark'), rail = c('toy.steel');
  const kk = P.k(Math.max(-3, Zt - 1.15)), k2 = P.k(Math.max(-3, Zt + 1.15));
  c2.fillStyle = ha(c('shade.shadow'), 0.28); c2.beginPath(); addPoly(c2, floorQuad(P, x0, x1, Zt - 1.25, Zt + 1.35)); c2.fill();                       /* its shadow */
  const tops = new Path2D(), fronts = new Path2D(), step = 0.95, hgt = 0.2;
  for (let X = Math.ceil(x0 / step) * step; X < x1; X += step){
    const xs0 = sxP(P, X - 0.3, kk), xs1 = sxP(P, X + 0.3, kk); if (xs1 < -40 || xs0 > P.W + 40) continue;
    const ya = syP(P, hgt, kk), yb = syP(P, hgt, k2), yf = syP(P, 0, kk), xa = sxP(P, X - 0.3, k2), xb = sxP(P, X + 0.3, k2);
    tops.moveTo(xs0, ya); tops.lineTo(xs1, ya); tops.lineTo(xb, yb); tops.lineTo(xa, yb); tops.closePath();
    fronts.moveTo(xs0, ya); fronts.lineTo(xs1, ya); fronts.lineTo(xs1, yf); fronts.lineTo(xs0, yf); fronts.closePath();
  }
  c2.fillStyle = shaded(wood); c2.fill(fronts); c2.fillStyle = wood; c2.fill(tops);
  c2.fillStyle = ha(c('earth.snow'), 0.14); c2.fill(tops);
  for (const dz of [-0.62, 0.62]){
    const za = Math.max(-3, Zt + dz - 0.12), zb = Math.max(-3, Zt + dz + 0.12), ka = P.k(za), kb = P.k(zb), yTa = syP(P, 0.5, ka), yTb = syP(P, 0.5, kb), yBa = syP(P, 0.2, ka);
    c2.fillStyle = shaded(rail); c2.fillRect(sxP(P, x0, ka), yTa, sxP(P, x1, ka) - sxP(P, x0, ka), yBa - yTa);          /* the rail's face */
    c2.fillStyle = rail; c2.fillRect(sxP(P, x0, kb), yTb, sxP(P, x1, kb) - sxP(P, x0, kb), Math.max(1, yTa - yTb) + 0.5);  /* its top */
    c2.fillStyle = ha(c('earth.snow'), 0.4); c2.fillRect(sxP(P, x0, kb), yTb, sxP(P, x1, kb) - sxP(P, x0, kb), Math.max(1, (yTa - yTb) * 0.5));
  }
}
/* a rolling ball (a Jump moment): its beach-ball panels turn as it rolls toward us. Each of its 24 turns is painted once (a small round picture) and laid down scaled; the ball's shadow and the
   streaks behind it are live. */
const BALL_PHASES = 24, BALL_PX = 200;
function ballSprite(ph){
  return sprite('pr|ball|' + ph, BALL_PX, BALL_PX, (g) => {
    const th = ph / BALL_PHASES * TAU, x = BALL_PX / 2, y = BALL_PX / 2, r = BALL_PX / 2 - 1;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
    const pal = ['toy.red', 'toy.cream', 'toy.blue', 'toy.cream', 'toy.yellow', 'toy.cream'].map(n => c(n));
    const N = 18, pols = pal.map(() => new Path2D());
    for (let s = 0; s < N; s++){
      const p0 = (s / N) * Math.PI, p1 = ((s + 1) / N) * Math.PI, pm = (p0 + p1) / 2, idx = ((Math.floor(((pm + th) / (Math.PI / 3)) % 6) + 6) % 6), P2 = pols[idx];
      if (Math.sin(p0 + th) < -0.0001 && Math.sin(p1 + th) < -0.0001) continue;
      const a = Math.cos(p0 + th), b = Math.cos(p1 + th); P2.moveTo(x + r, y);
      for (let i = 0; i <= 10; i++){ const t = i / 10 * Math.PI; P2.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r * a); }
      for (let i = 10; i >= 0; i--){ const t = i / 10 * Math.PI; P2.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r * b); }
      P2.closePath();
    }
    g.fillStyle = pal[1]; g.fillRect(0, 0, BALL_PX, BALL_PX);
    for (let i = 0; i < 6; i++){ g.fillStyle = pal[i]; g.fill(pols[i], 'evenodd'); }
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x - r * 0.35, y - r * 0.4, r * 1.45);
    gr.addColorStop(0, ha(c('earth.snow'), 0.45)); gr.addColorStop(0.35, ha(c('earth.snow'), 0)); gr.addColorStop(0.8, ha(c('shade.shadow'), 0.4)); gr.addColorStop(1, ha(c('shade.shadow'), 0.5)); g.fillStyle = gr; g.fillRect(0, 0, BALL_PX, BALL_PX);
  });
}
export const warmBall = () => { for (let i = 0; i < BALL_PHASES; i++) ballSprite(i); return true; };
/* at world (X, Z), radius R, roll angle th */
export function ball(c2, P, X, Z, R, th){
  const k = P.k(Z), x = sxP(P, X, k), r = R * P.rp * k, y = syP(P, R, k);
  c2.save(); c2.translate(x + r * 0.22, syP(P, 0, k)); c2.scale(1, 0.22); c2.fillStyle = ha(c('shade.shadow'), 0.4); c2.beginPath(); c2.arc(0, 0, r * 1.05, 0, TAU); c2.fill(); c2.restore();   /* its shadow */
  const ph = ((Math.round(th / TAU * BALL_PHASES) % BALL_PHASES) + BALL_PHASES) % BALL_PHASES, sp = ballSprite(ph);
  if (sp) c2.drawImage(sp, x - r, y - r, 2 * r, 2 * r);
  /* speed streaks behind it (up the picture, away) for the rolling feel */
  c2.strokeStyle = ha(c('earth.snow'), 0.5); c2.lineWidth = Math.max(2, r * 0.05); c2.lineCap = 'round';
  for (const dx of [-0.7, 0, 0.7]){ c2.beginPath(); c2.moveTo(x + dx * r, y - r * 1.15 - r * 0.2); c2.lineTo(x + dx * r, y - r * 1.15 - r * (0.6 + 0.2 * Math.abs(dx))); c2.stroke(); }
}
/* a spilled puddle of paint on the floor (a Step moment): a flat blob in true perspective, a shine, a darker rim; w across, d deep (RH) */
const PUDDLE = Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU; return [Math.cos(a) * (1 + 0.13 * Math.sin(a * 3 + 1) + 0.07 * Math.cos(a * 5)), Math.sin(a) * (1 + 0.1 * Math.cos(a * 2))]; });
export function puddle(c2, P, X, Z, w, d, name = 'toy.blue'){
  const ka = P.k(Math.max(-3, Z - d / 2)), kb = P.k(Math.max(-3, Z + d / 2)), k = P.k(Z), y0 = syP(P, 0, ka), y1 = syP(P, 0, kb);
  const x = sxP(P, X, k), y = (y0 + y1) / 2, rx = w / 2 * P.rp * k, ry = Math.abs(y0 - y1) / 2, hex = c(name);
  if (!(k > 0) || ry < 0.5) return;
  const path = () => { c2.beginPath(); PUDDLE.forEach(([px, py], i) => i ? c2.lineTo(px * rx, py * ry) : c2.moveTo(px * rx, py * ry)); c2.closePath(); };
  c2.save(); c2.translate(x, y); path(); c2.fillStyle = shaded(hex); c2.fill();
  c2.save(); c2.scale(0.9, 0.82); c2.translate(-rx * 0.02, -ry * 0.05); path(); c2.fillStyle = hex; c2.fill(); c2.restore();
  c2.fillStyle = ha(c('earth.snow'), 0.55); c2.beginPath(); c2.ellipse(-rx * 0.35, -ry * 0.3, rx * 0.22, ry * 0.12, -0.15, 0, TAU); c2.fill();
  c2.restore();
}
/* a runner: its shadow on the floor, then the avatar (ui/avatar-art.js: the stomp from behind, the same as the game). X across, Z ahead, air = how high off the floor (RH), scale */
export function runner(c2, P, X, Z, look, t, pose = 'run', air = 0, scale = 1){
  const k = P.k(Z), rp = P.rp * k, x = sxP(P, X, k), y = syP(P, air, k), fy = syP(P, 0, k);
  /* a soft shadow: bigger and darker than the avatar's own, so the runner sits on the floor */
  c2.save(); c2.translate(x + rp * 0.1, fy); c2.scale(1, 0.2);
  const gr = c2.createRadialGradient(0, 0, 0, 0, 0, rp * 0.62 * scale); gr.addColorStop(0, ha(c('shade.shadow'), 0.55)); gr.addColorStop(0.6, ha(c('shade.shadow'), 0.3)); gr.addColorStop(1, ha(c('shade.shadow'), 0)); c2.fillStyle = gr; c2.beginPath(); c2.arc(0, 0, rp * 0.62 * scale, 0, TAU); c2.fill();
  c2.restore();
  body(c2, x, y, rp * scale / 0.875, look, t, pose === 'run' ? 'stomp' : pose, { back: true });
}
/* the shadow alone (a runner who is drawn some other way: tumbling, seated) */
export function groundShadow(c2, P, X, Z, a = 1, scale = 1){
  const k = P.k(Z), rp = P.rp * k * scale, x = sxP(P, X, k), fy = syP(P, 0, k);
  c2.save(); c2.translate(x + rp * 0.1, fy); c2.scale(1, 0.2);
  const gr = c2.createRadialGradient(0, 0, 0, 0, 0, rp * 0.62); gr.addColorStop(0, ha(c('shade.shadow'), 0.55 * a)); gr.addColorStop(0.6, ha(c('shade.shadow'), 0.3 * a)); gr.addColorStop(1, ha(c('shade.shadow'), 0)); c2.fillStyle = gr; c2.beginPath(); c2.arc(0, 0, rp * 0.62, 0, TAU); c2.fill();
  c2.restore();
}
/* a runner turning over as they fly, or leaning over (the train): the avatar from behind is cut once into a small sprite (the paper cut keeps it) and the sprite is turned and scaled with a plain drawImage: turning
   the canvas under the figure itself would make every frame a new, slow cut (10 ms a runner). pivot: where it turns, as a share of its height up from the feet (0.45 mid-body, 0 the feet). */
export function tumbler(c2, P, X, Z, air, rot, look, t, { scale = 1, pose = 'hop', pivot = 0.45, rp = null } = {}){
  const k = P.k(Z), S0 = (rp || P.rp) * scale / 0.875, size = Math.ceil(S0 * (pivot > 0.2 ? 1.5 : 1.4)), x = sxP(P, X, k), y = syP(P, air, k);
  const spr = sprite('td-tumbler|' + JSON.stringify(look) + '|' + pose + '|' + Math.round(t * 12) % 12 + '|' + Math.round(S0), size, size, (g) => { body(g, size / 2, size * (pivot > 0.2 ? 0.82 : 0.9), S0, look, t, pose, { back: true }); });
  c2.save(); c2.translate(x, y - S0 * pivot * k); c2.rotate(rot); c2.translate(0, S0 * pivot * k);
  if (spr) c2.drawImage(spr, -size / 2 * k, -size * (pivot > 0.2 ? 0.82 : 0.9) * k, size * k, size * k);
  else body(c2, 0, 0, S0 * k, look, t, pose, { back: true });
  c2.restore();
}
