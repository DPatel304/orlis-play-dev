/* Tiny Dash in a playroom: the scene code for three look options (docs/tiny-dash/playroom/, the page tools/playroom-look.html). Not wired into the game.

   The setting is a kid's playroom seen from a toy's height; the runners are the size of toy figures. Two scenes, three styles each:
     scene 'rug'   "Rug race": two to four runners dash over a big patterned rug toward a block tower; a ball rolls at them, a toy train track crosses ahead, toys line the way.
     scene 'train' "Toy train ride" (the rest zone): the runners sit in the open wagon of a toy train, riding past the dollhouse and under the bed.
     style  'A'    Storybook painted: soft painted gradients, a little grain, warm window light, rounded toys with soft shading.
     style  'B'    Chunky toy 3D: clay and plastic look, strong form shading, rim lights and glossy highlights (faked in 2D with layered gradients).
     style  'C'    Bright flat with depth: crisp shapes, one flat shade and one flat highlight; depth from value layering (dark near, light far) and a warm haze.

   How it stays cheap (the machine has no graphics chip: big gradients and scaled pictures cost by the pixel, flat shapes by the call):
     - the room (wall, window, floor, rug, light, haze, vignette) is painted ONCE into a full-screen picture and copied 1:1 each frame;
     - every toy is painted once into its own small picture (a "sprite", in the shared draw cache) and laid down scaled by its depth; far toys use a hazed, softly blurred
       twin that is made once as well (style C also has a dark twin for the near ones: its value layering);
     - only the moving things are drawn live: the rug's pattern rows, the track, the ball, the runners (their own cut pictures), their shadows.
     No perspective-sliced baked textures (the grocery look's lesson). No Math.random, no images, no outside files: shapes and palette names only (decision 0040): the room's
     and the toys' colours are the `room` and `toy` groups of assets/palette.js. Everything is made up (letters on blocks, a generic bear, a generic train).

   Light as in every Orlis look (decision 0038): the sun is upper left, shadows fall to the right, highlights sit upper left. Shadows are purple-grey, never black.

   The world is measured in runner heights (RH) like tiny-dash-art.js: a runner is 1 RH tall and 0.235 of the screen at its own depth; X across (0 the middle), Y up, Z ahead,
   the camera 8 RH behind the runners. Real perspective for the floor; toys are face-on sprites (decision 0038: far things may stay painted pieces).

   Use:  const room = makePlayroom('A', 'rug');  room.draw(c, W, H, t, { looks: [lookA, lookB], n: 2 })   t is seconds; the world moves 9 RH a second. */
import { color, alpha, tone } from './assets/palette.js';
import { sprite } from '../ui/draw-cache.js';
import { body } from '../ui/avatar-art.js';

export const STYLE_IDS = ['A', 'B', 'C'];
export const STYLE_NAMES = { A: 'Storybook painted', B: 'Chunky toy 3D', C: 'Bright flat with depth' };
export const SPEED = 9;
const RHF = 0.235, FEET = 0.925, D0 = 8, TAU = Math.PI * 2;
const LANE = 2.6;                        /* one lane unit in RH (as tiny-dash-art.js) */
export const lanesFor = (n) => n <= 1 ? [0] : n === 2 ? [-0.3, 0.3] : n === 3 ? [-0.55, 0, 0.55] : [-0.75, -0.25, 0.25, 0.75];

/* ---------- colours by name, mixes by arithmetic ---------- */
const memo = new Map();
const c = (n, t) => { const k = t ? n + '/' + t : n; let v = memo.get(k); if (v === undefined){ v = color(n, t); memo.set(k, v); } return v; };
const hexRgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const p = hexRgb(a), q = hexRgb(b); return '#' + p.map((v, i) => Math.round(v * (1 - k) + q[i] * k).toString(16).padStart(2, '0')).join(''); };
const ha = (hex, a) => hex + Math.round(255 * Math.max(0, Math.min(1, a))).toString(16).padStart(2, '0');       /* a colour with an alpha byte */
const lighter = (hex) => mix(hex, c('earth.snow'), 0.4), shaded = (hex) => tone(hex, 'shade'), deeper = (hex) => mix(tone(hex, 'shade'), c('shade.shadow'), 0.45);
const smooth = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- the three styles ---------- */
const STY = {
  A: { id: 'A', haze: 0.42, hazeBlur: 1.3, near: 0, vig: 0.34, grain: true },
  B: { id: 'B', haze: 0.34, hazeBlur: 0.9, near: 0, vig: 0.5, grain: false },
  C: { id: 'C', haze: 0.7, hazeBlur: 0, near: 0.6, vig: 0, grain: false }
};

/* ---------- shapes (RH units, y down, a toy's origin is the middle of its base) ---------- */
const RR = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return [p, { x, y, w, h }]; };
const EL = (cx, cy, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, rot, 0, TAU); const e = Math.max(rx, ry); return [p, rot ? { x: cx - e, y: cy - e, w: 2 * e, h: 2 * e } : { x: cx - rx, y: cy - ry, w: 2 * rx, h: 2 * ry }]; };
const PG = (pts) => { const p = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; pts.forEach(([x, y], i) => { if (i) p.lineTo(x, y); else p.moveTo(x, y); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }); p.closePath(); return [p, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }]; };
const BZ = (start, segs) => { const p = new Path2D(); p.moveTo(start[0], start[1]); let x0 = start[0], y0 = start[1], x1 = x0, y1 = y0; for (const s of segs){ p.bezierCurveTo(...s); for (let i = 0; i < s.length; i += 2){ x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]); y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]); } } p.closePath(); return [p, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }]; };

/* ---------- the painter: the style decides how a shape gets its form ---------- */
/* Q = { g, st, u, grain }: g a canvas context already scaled to RH units. */
function flat(Q, shp, hex){ Q.g.fillStyle = hex; Q.g.fill(shp[0]); }
/* the light on a shape that already has its base colour: o.dir 'v' (light from above, a cylinder lying down), 'h' (a cylinder standing), default the diagonal; o.gloss 0..1 */
function lit(Q, shp, hex, o = {}){
  const { g, st } = Q, { x, y, w, h } = shp[1], lt = lighter(hex), sh = shaded(hex), dp = deeper(hex), gl = o.gloss == null ? 1 : o.gloss, M = Math.max(w, h), snow = c('earth.snow');
  g.save(); g.clip(shp[0]);
  if (st.id === 'C'){
    /* one flat shade: the shape minus itself moved up-left, and one crisp highlight */
    const p2 = new Path2D(); p2.addPath(shp[0]); p2.addPath(shp[0], new DOMMatrix([1, 0, 0, 1, -w * (o.sd == null ? 0.15 : o.sd), -h * (o.sd == null ? 0.11 : o.sd) * 0.8]));
    g.fillStyle = sh; g.fill(p2, 'evenodd');
    if (gl > 0){ g.fillStyle = ha(snow, 0.4 * gl); g.beginPath(); g.ellipse(x + w * 0.3, y + h * 0.22, w * 0.14, Math.min(h * 0.07, w * 0.07), -0.45, 0, TAU); g.fill(); }
  } else if (st.id === 'A'){
    const d = o.dir, gr = d === 'v' ? g.createLinearGradient(0, y, 0, y + h) : d === 'h' ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(x, y, x + w, y + h);
    gr.addColorStop(0, ha(lt, 0.6)); gr.addColorStop(0.4, ha(hex, 0)); gr.addColorStop(1, ha(sh, 0.8));
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    const rg = g.createRadialGradient(x + w * 0.3, y + h * 0.24, 0, x + w * 0.3, y + h * 0.24, M * 0.55);
    rg.addColorStop(0, ha(snow, 0.3 * gl)); rg.addColorStop(1, ha(snow, 0)); g.fillStyle = rg; g.fillRect(x, y, w, h);
    if (Q.grain){ g.fillStyle = Q.grain; g.fillRect(x, y, w, h); }
  } else {
    /* B: a round, clay-and-plastic form: a hot spot, a core shade, a bounce-light rim on the shade side, a glossy glint */
    const cx = x + w * (o.dir === 'v' ? 0.5 : 0.34), cy = y + h * (o.dir === 'v' ? 0.18 : 0.28);
    const rg = g.createRadialGradient(cx, cy, 0, cx, cy, M * (o.dir === 'v' ? 0.95 : 0.9));
    rg.addColorStop(0, ha(lt, 0.95)); rg.addColorStop(0.28, ha(lt, 0.3)); rg.addColorStop(0.52, ha(hex, 0)); rg.addColorStop(0.82, ha(sh, 0.82)); rg.addColorStop(1, ha(dp, 0.95));
    g.fillStyle = rg; g.fillRect(x, y, w, h);
    const rim = g.createLinearGradient(x, y, x + w, y + h); rim.addColorStop(0, ha(snow, 0)); rim.addColorStop(0.55, ha(snow, 0)); rim.addColorStop(1, ha(lt, 0.8));
    g.strokeStyle = rim; g.lineWidth = Math.min(w, h) * 0.2; g.stroke(shp[0]);
    if (gl > 0){
      g.fillStyle = ha(snow, 0.85 * gl); g.beginPath();
      if (o.dir === 'v'){ g.roundRect(x + w * 0.05, y + h * 0.14, w * 0.9, Math.max(0.05, h * 0.1), h * 0.05); } else g.ellipse(x + w * 0.3, y + h * 0.2, w * 0.15, Math.min(h * 0.075, w * 0.1), -0.6, 0, TAU);
      g.fill();
      if (o.dir !== 'v'){ g.fillStyle = ha(snow, 0.55 * gl); g.beginPath(); g.ellipse(x + w * 0.46, y + h * 0.12, w * 0.04, Math.min(w, h) * 0.035, 0, 0, TAU); g.fill(); }
    }
  }
  g.restore();
}
function fill(Q, shp, hex, o){ flat(Q, shp, hex); lit(Q, shp, hex, o); }
const F = (Q, shp, name, o) => fill(Q, shp, typeof name === 'string' && name[0] === '#' ? name : c(name), o);
/* a soft or hard contact shadow on the floor (lit from the upper left: it falls to the right) */
function shadow(Q, cx, cy, rx, ry, a = 1){
  const { g, st } = Q, sh = c('shade.shadow');
  g.save(); g.translate(cx + rx * 0.14, cy); g.scale(1, ry / rx);
  if (st.id === 'C'){ g.fillStyle = ha(sh, 0.2 * a); g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); }
  else {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    if (st.id === 'B'){ gr.addColorStop(0, ha(sh, 0.8 * a)); gr.addColorStop(0.45, ha(sh, 0.45 * a)); gr.addColorStop(1, ha(sh, 0)); } else { gr.addColorStop(0, ha(sh, 0.5 * a)); gr.addColorStop(0.6, ha(sh, 0.24 * a)); gr.addColorStop(1, ha(sh, 0)); }
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill();
  }
  g.restore();
}
const text = (Q, s, x, y, size, hex, skew = 0, rot = 0) => { const g = Q.g; g.save(); g.transform(1, skew, 0, 1, x, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, Outfit, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hex; g.fillText(s, 0, size * 0.04); g.restore(); };
const stroke = (Q, path, hex, w, cap = 'round') => { const g = Q.g; g.strokeStyle = hex; g.lineWidth = w; g.lineCap = cap; g.lineJoin = 'round'; g.stroke(path); };

/* ---------- the toys ---------- */
const COLS = ['toy.red', 'toy.yellow', 'toy.blue', 'toy.green', 'toy.orange', 'toy.purple', 'toy.pink'];
const LETTERS = 'ABCDEFGHJKLM';
/* a lettered wooden block seen at a corner: a lit left face, a shaded right face, a top; (cx, y0) the nearest bottom corner's middle, s its size */
function block(Q, cx, y0, s, name, ch, rot = 0, top = true){
  const g = Q.g, hex = c(name), s1 = 0.07 * s, s2 = 0.045 * s;
  g.save(); g.translate(cx, y0); g.rotate(rot);
  const L = PG([[-0.5 * s, -s1], [0.1 * s, 0], [0.1 * s, -s], [-0.5 * s, -s - s1]]);
  const R = PG([[0.1 * s, 0], [0.5 * s, -s2], [0.5 * s, -s - s2], [0.1 * s, -s]]);
  const T = PG([[0.1 * s, -s], [0.5 * s, -s - s2], [-0.1 * s, -s - s1 - s2], [-0.5 * s, -s - s1]]);
  F(Q, L, hex, { gloss: 0.7 }); F(Q, R, shaded(hex), { gloss: 0.3 }); if (top) F(Q, T, mix(hex, c('earth.snow'), 0.28), { gloss: 0.6 });
  /* the letter on the front, a round pip on the side */
  const cream = c('toy.cream');
  Q.g.fillStyle = ha(shaded(hex), 0.35); g.beginPath(); g.arc(-0.2 * s + s * 0.015, -0.5 * s - s1 * 0.5 + s * 0.015, s * 0.27, 0, TAU); g.fill();
  g.fillStyle = cream; g.beginPath(); g.arc(-0.2 * s, -0.5 * s - s1 * 0.5, s * 0.27, 0, TAU); g.fill();
  text(Q, ch, -0.2 * s, -0.5 * s - s1 * 0.5, s * 0.4, hex, 0.117);
  g.fillStyle = ha(cream, 0.9); g.beginPath(); g.ellipse(0.3 * s, -0.5 * s - s2 * 0.5, s * 0.1, s * 0.12, 0, 0, TAU); g.fill();
  g.restore();
}
const TOWER = { n: 9, s: 1.8 };
function paintTower(Q){
  const { n, s } = TOWER, off = [0, 0.09, -0.12, 0.06, -0.05, 0.14, -0.1, 0.05, 0], rot = [0, 0.02, -0.025, 0.015, -0.01, 0.03, -0.02, 0.01, -0.015];
  shadow(Q, 0.3, 0, 2.4, 0.5);
  for (let i = 0; i < n; i++) block(Q, off[i] * s * 2, -i * s * 0.995, s, COLS[(i * 3) % 7], LETTERS[i], rot[i], i === n - 1 || i < 1);
  /* a little flag on the top */
  const g = Q.g, ty = -n * s * 0.995 - s * 0.12 - 0.1;
  stroke(Q, (() => { const p = new Path2D(); p.moveTo(-0.1, ty); p.lineTo(-0.1, ty - 1.3); return p; })(), c('earth.bark'), 0.1);
  F(Q, PG([[-0.1, ty - 1.3], [1.0, ty - 1.0], [-0.1, ty - 0.7]]), 'toy.red', { gloss: 0.3 }); void g;
}
function paintBlocks(Q){        /* two blocks, one on the other (a foreground giant) */
  shadow(Q, 0.2, 0, 1.9, 0.4);
  block(Q, 0, 0, 2.1, 'toy.blue', 'B', -0.03, false); block(Q, -0.1, -2.1, 1.9, 'toy.yellow', 'Q', 0.05, false);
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
  { const p = new Path2D(); p.moveTo(-5.0, -6.1); p.lineTo(0, -10.35); p.lineTo(5.0, -6.1); stroke(Q, p, red, 0.55); }
  F(Q, EL(0, -7.9, 0.85, 0.85), glow, { gloss: 0.5 }); { const p = new Path2D(); p.moveTo(-0.85, -7.9); p.lineTo(0.85, -7.9); p.moveTo(0, -8.75); p.lineTo(0, -7.05); stroke(Q, p, wall, 0.14); }
  /* windows (warm light inside), curtains, flower boxes, a door */
  for (const [wx, wy] of [[-2.6, -1.9], [2.6, -1.9], [-2.6, -5.0], [2.6, -5.0]]){
    F(Q, RR(wx - 1.05, wy - 1.05, 2.1, 2.1, 0.15), wall, { gloss: 0.3 });
    flat(Q, RR(wx - 0.85, wy - 0.85, 1.7, 1.7, 0.08), glow); { const g = Q.g; g.fillStyle = ha(c('toy.orange'), 0.35); g.fillRect(wx - 0.85, wy + 0.1, 1.7, 0.75); }
    flat(Q, PG([[wx - 0.85, wy - 0.85], [wx - 0.25, wy - 0.85], [wx - 0.85, wy + 0.1]]), 'toy.blue' && c('toy.blue')); flat(Q, PG([[wx + 0.85, wy - 0.85], [wx + 0.25, wy - 0.85], [wx + 0.85, wy + 0.1]]), c('toy.blue'));
    { const p = new Path2D(); p.moveTo(wx, wy - 0.85); p.lineTo(wx, wy + 0.85); p.moveTo(wx - 0.85, wy); p.lineTo(wx + 0.85, wy); stroke(Q, p, wall, 0.12); }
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
  { const p = new Path2D(); p.moveTo(-3.6, -0.5); p.quadraticCurveTo(0, 0.6, 3.6, -0.5); stroke(Q, p, c('room.wood'), 0.62); }          /* the rocker */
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
/* the bed seen from the foot of the room: a frame post, the mattress edge with its blanket hanging down in folds, the dark under it */
function paintBed(Q, o = {}){
  const g = Q.g, W = 30, top = -5.4, hem = -3.2;
  const dk = c('room.under');
  /* the dark under the bed: a deep purple-brown that fades toward the wall */
  { const gr = g.createLinearGradient(0, hem, 0, 0); gr.addColorStop(0, ha(dk, 0.95)); gr.addColorStop(1, ha(dk, 0.7)); g.fillStyle = gr; g.fillRect(0, hem, W, -hem); }
  /* two eyes of a night-light and a lost sock: a little magic under there */
  flat(Q, EL(11.5, -0.9, 1.3, 0.28), ha(c('room.fairy'), 0.28)); F(Q, EL(11.5, -1.6, 0.55, 0.55), c('room.fairy'), { gloss: 0.2 });
  F(Q, EL(5.2, -0.65, 0.65, 0.65), 'toy.red', { gloss: 0.8 }); F(Q, EL(19.5, -0.45, 1.0, 0.45, 0.3), 'toy.green', { gloss: 0.4 });
  /* the mattress's side and the blanket hanging from it */
  F(Q, RR(-0.3, top, W + 0.3, 1.0, 0.3), 'toy.cream', { dir: 'v', gloss: 0.4 });
  const pts = []; for (let i = 0; i <= 30; i++) pts.push([i, hem + (i % 2 ? 0.36 : -0.1) + Math.sin(i * 0.9) * 0.14]);
  const P = new Path2D(); P.moveTo(-0.3, top + 0.7); P.lineTo(W, top + 0.7); for (let i = pts.length - 1; i >= 0; i--) P.quadraticCurveTo(pts[i][0] + 0.5, pts[i][1] + 0.75, pts[i][0], pts[i][1]); P.closePath();
  const bp = [P, { x: 0, y: top, w: W, h: top < hem ? hem - top + 1 : 4 }]; bp[1] = { x: 0, y: top + 0.7, w: W, h: hem - top + 0.5 };
  flat(Q, bp, c('toy.blue'));
  g.save(); g.clip(P);
  for (let i = 0; i < 16; i++){ g.fillStyle = ha(i % 2 ? c('toy.cream') : c('toy.yellow'), 0.9); g.fillRect(i * 2, top + 0.7, 1.0, hem - top + 1); }          /* the quilt's stripes */
  for (let i = 0; i < 15; i++){ const x = 1 + i * 2; flat(Q, EL(x, top + 2.1 + (i % 2) * 0.1, 0.32, 0.32), c(COLS[i % 7])); }
  /* folds: soft vertical shade bands */
  for (let i = 0; i < 10; i++){ const x = 1.5 + i * 3.1, gr = g.createLinearGradient(x - 0.7, 0, x + 0.9, 0); gr.addColorStop(0, ha(c('shade.shadow'), 0)); gr.addColorStop(0.55, ha(c('shade.shadow'), o.fold == null ? 0.28 : o.fold)); gr.addColorStop(1, ha(c('earth.snow'), 0.16)); g.fillStyle = gr; g.fillRect(x - 0.7, top + 0.7, 1.6, hem - top + 1); }
  const sg = g.createLinearGradient(0, top + 0.7, 0, hem + 0.4); sg.addColorStop(0, ha(c('earth.snow'), 0.28)); sg.addColorStop(0.18, ha(c('earth.snow'), 0)); sg.addColorStop(0.8, ha(c('shade.shadow'), 0)); sg.addColorStop(1, ha(c('shade.shadow'), 0.4)); g.fillStyle = sg; g.fillRect(0, top + 0.7, W, hem - top + 1);
  g.restore();
  /* the frame post at the near end */
  F(Q, RR(-1.0, -7.0, 1.3, 7.0, 0.35), 'room.woodDark', { dir: 'h', gloss: 0.6 }); F(Q, EL(-0.35, -7.15, 0.85, 0.5), 'room.wood', { gloss: 0.8 });
  F(Q, RR(-1.0, -3.6, 31, 0.5, 0.15), 'room.wood', { dir: 'v', gloss: 0.4 });
}
const TOYS = {                 /* w: width in RH, l: how far the picture reaches left of the base-middle (default half), h: height, u: pixels per RH when painted */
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
  bed: { w: 31.5, l: 1.2, h: 8.6, u: 34, paint: paintBed }
};
const PAD = 0.45;

/* the grain a painted style lays over its shapes (made once: a small tile of specks, no random numbers) */
function grainOf(g0){
  if (typeof document === 'undefined') return null;
  const t = document.createElement('canvas'); t.width = t.height = 96; const g = t.getContext('2d'), im = g.createImageData(96, 96), dk = hexRgb(c('shade.shadow')), lt = hexRgb(c('earth.snow'));
  let s = 12345;
  for (let i = 0; i < 96 * 96; i++){ s = (s * 1664525 + 1013904223) >>> 0; const v = (s >>> 8) / 16777216, d = v < 0.5, a = d ? (0.5 - v) * 2 : (v - 0.5) * 2, col = d ? dk : lt; im.data[i * 4] = col[0]; im.data[i * 4 + 1] = col[1]; im.data[i * 4 + 2] = col[2]; im.data[i * 4 + 3] = Math.round(a * a * 34); }
  g.putImageData(im, 0, 0); return g0.createPattern(t, 'repeat');
}

/* a toy's sprite: { cv, ox, oy, u } with the toy's base-middle at (ox, oy) pixels; variants (hazed far twin, dark near twin) are made once from it */
function toySprite(st, name){
  const T = TOYS[name], u = T.u, w = Math.ceil((T.w + 2 * PAD) * u), h = Math.ceil((T.h + PAD * 1.2) * u);
  const ox = Math.round(((T.l == null ? T.w / 2 : T.l) + PAD) * u), oy = Math.round((T.h + PAD * 0.3) * u);
  const key = `pr|${st.id}|${name}|${u}`;
  const cv = sprite(key, w, h, (g) => {
    g.save(); g.translate(ox, oy); g.scale(u, u);
    const Q = { g, st, u, grain: st.grain ? grainOf(g) : null }; if (Q.grain) Q.grain.setTransform(new DOMMatrix([1 / u, 0, 0, 1 / u, 0, 0]));
    T.paint(Q); g.restore();
  });
  return cv && { cv, ox, oy, u, w, h, name };
}
/* a twin of a picture: mixed toward a colour, maybe blurred and a little greyer (made once) */
function twin(sp, st, kind, amt = 0.5){
  const half = kind === 'far' ? 0.5 : 1, a = Math.round(Math.min(0.9, amt) * 10) / 10, key = `pr|${st.id}|${sp.name}|${sp.u}|${kind}|${a}`, w = Math.ceil(sp.w * half), h = Math.ceil(sp.h * half);
  return sprite(key, w, h, (g) => {
    if (kind === 'far'){ const bl = st.hazeBlur * sp.u * half / 60; g.filter = bl > 0.2 ? `blur(${bl.toFixed(2)}px) saturate(0.78)` : 'saturate(0.78)'; g.drawImage(sp.cv, 0, 0, w, h); g.filter = 'none'; g.globalCompositeOperation = 'source-atop'; g.fillStyle = ha(c('room.haze'), a); g.fillRect(0, 0, w, h); }
    else { g.drawImage(sp.cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = ha(c('room.under'), 0.7); g.fillRect(0, 0, w, h); }
  });
}

/* (tools/playroom-bench.mjs --stages sets window.__probe to time each stage of a frame) */
const probe = (name) => { if (typeof window !== 'undefined' && window.__probe) window.__probe(name); };

/* ---------- the camera ---------- */
function camera(W, H, hzF, feetF, up = 0){
  const rp = RHF * H, hz = hzF * H;
  return { W, H, rp, hz, cx: W / 2, cam: (feetF * H - hz) / rp + up, k: (Z) => D0 / (D0 + Z) };
}
const sxP = (P, X, k) => P.cx + X * P.rp * k, syP = (P, Y, k) => P.hz + (P.cam - Y) * P.rp * k;
const floorQuad = (P, x0, x1, z0, z1, y = 0) => { const k0 = P.k(Math.max(z0, -3)), k1 = P.k(Math.max(z1, -3)); return [[sxP(P, x0, k0), syP(P, y, k0)], [sxP(P, x1, k0), syP(P, y, k0)], [sxP(P, x1, k1), syP(P, y, k1)], [sxP(P, x0, k1), syP(P, y, k1)]]; };
const addPoly = (g, pts) => { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); };

/* ---------- the room, painted once ---------- */
function paintRoom(g, st, scene, W, H){
  const rug = scene === 'rug', P = rug ? camera(W, H, 0.5, FEET) : camera(W, H, 0.45, 0.83, 0.6), wallY = P.hz + P.cam * P.rp * P.k(70), A = st.id === 'A', B = st.id === 'B', Cc = st.id === 'C';
  const wl = c('room.wall'), wlL = c('room.wallLight'), wlS = c('room.wallShade'), snow = c('earth.snow');
  /* the wall: warm, brighter up by the window; C is two flat steps */
  if (Cc){ g.fillStyle = mix(wl, wlL, 0.5); g.fillRect(0, 0, W, wallY); g.fillStyle = wl; g.fillRect(0, wallY * 0.55, W, wallY); }
  else { const gr = g.createLinearGradient(0, 0, 0, wallY); gr.addColorStop(0, B ? mix(wl, wlS, 0.3) : wlL); gr.addColorStop(0.55, wl); gr.addColorStop(1, B ? wlS : mix(wl, wlS, 0.7)); g.fillStyle = gr; g.fillRect(0, 0, W, wallY); }
  /* the wallpaper: A little stars, B bold stripes, C a big pale arch and sun */
  if (A){ g.fillStyle = ha(wlS, 0.22); for (let x = 0; x < W; x += 96) g.fillRect(x, 0, 36, wallY); for (let y = 40; y < wallY - 40; y += 90) for (let x = 48; x < W; x += 192){ const sx = x + (Math.floor(y / 90) % 2) * 96; g.fillStyle = ha(c('toy.yellow'), 0.35); g.beginPath(); for (let i = 0; i < 10; i++){ const r = i % 2 ? 6 : 14, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(sx + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); } }
  if (B){ for (let x = 0; x < W; x += 140){ g.fillStyle = ha(c('toy.orange'), 0.16); g.fillRect(x, 0, 70, wallY); } g.fillStyle = ha(c('toy.blue'), 0.18); for (let y = 30; y < wallY; y += 62) for (let x = 35; x < W; x += 140){ g.beginPath(); g.arc(x + 35, y, 9, 0, TAU); g.fill(); } }
  if (Cc){ for (let x = 0; x < W; x += 240){ g.fillStyle = ha(c('room.rugGold'), 0.16); g.fillRect(x, 0, 120, wallY); } g.fillStyle = ha(c('toy.blue'), 0.1); g.fillRect(0, wallY * 0.72, W, wallY * 0.28); }
  /* the window: upper left, a sky, a sun glare, a cross of frame, curtains and a sill */
  const wx = 130, wy = 56, ww = 520, wh = 360;
  { const sk = g.createLinearGradient(0, wy, 0, wy + wh); sk.addColorStop(0, c('sky.high')); sk.addColorStop(1, c('sky.horizon')); g.fillStyle = Cc ? c('sky.mid') : sk; g.fillRect(wx, wy, ww, wh); }
  g.fillStyle = ha(snow, 0.85); for (const [cx, cy, r] of [[250, 330, 60], [320, 320, 78], [400, 335, 54], [560, 160, 46], [610, 150, 34]]){ g.beginPath(); g.ellipse(wx + cx - 100, cy - 100 + wy - 56, r * 1.5, r * 0.62, 0, 0, TAU); g.fill(); }
  if (!Cc){ const sg = g.createRadialGradient(wx + 110, wy + 80, 0, wx + 110, wy + 80, 300); sg.addColorStop(0, ha(c('sky.sun'), 0.95)); sg.addColorStop(1, ha(c('sky.sunGlow'), 0)); g.fillStyle = sg; g.fillRect(wx, wy, ww, wh); }
  else { g.fillStyle = c('sky.sun'); g.beginPath(); g.arc(wx + 120, wy + 90, 56, 0, TAU); g.fill(); }
  g.fillStyle = c('earth.snow'); g.fillRect(wx - 16, wy - 16, ww + 32, 18); g.fillRect(wx - 16, wy + wh - 2, ww + 32, 16); g.fillRect(wx - 16, wy - 16, 18, wh + 32); g.fillRect(wx + ww - 2, wy - 16, 18, wh + 32); g.fillRect(wx + ww / 2 - 8, wy, 16, wh); g.fillRect(wx, wy + wh / 2 - 8, ww, 16);
  g.fillStyle = ha(wlS, 0.5); g.fillRect(wx - 16, wy + wh + 14, ww + 32, 10);
  for (const [x0, dir] of [[wx - 70, 1], [wx + ww + 60, -1]]){          /* curtains: swags of toy colour */
    const cu = c(dir > 0 ? 'toy.red' : 'toy.red'), cw = 86; g.fillStyle = cu; g.beginPath(); g.moveTo(x0, wy - 40); g.lineTo(x0 + cw * dir, wy - 40); g.quadraticCurveTo(x0 + cw * dir * 0.5, wy + wh * 0.5, x0 + cw * dir * 0.1, wy + wh + 40); g.lineTo(x0 - cw * dir * 0.2, wy + wh + 40); g.closePath(); g.fill();
    if (!Cc){ const sh2 = g.createLinearGradient(x0, 0, x0 + cw * dir, 0); sh2.addColorStop(0, ha(c('shade.shadow'), 0.3)); sh2.addColorStop(0.5, ha(snow, 0.15)); sh2.addColorStop(1, ha(c('shade.shadow'), 0.35)); g.fillStyle = sh2; g.fill(); }
    else { g.fillStyle = ha(c('shade.shadow'), 0.22); g.fillRect(Math.min(x0, x0 + cw * dir * 0.5), wy - 40, cw * 0.5, wh + 80); }
  }
  /* bunting across the wall (rug) or fairy lights (train) */
  const line = (x) => 118 + Math.sin((x / W) * Math.PI) * 74 + 0;
  if (rug){
    g.strokeStyle = c('room.woodDeep'); g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W; x += 20){ const y = line(x) + 190; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    for (let i = 0; i < 28; i++){ const x = 710 + i * 42; if (x > W - 30) break; const y = line(x) + 190; g.fillStyle = c(COLS[i % 7]); g.beginPath(); g.moveTo(x - 17, y); g.lineTo(x + 17, y + 1); g.lineTo(x, y + 44); g.closePath(); g.fill(); if (!Cc){ g.fillStyle = ha(c('shade.shadow'), 0.22); g.beginPath(); g.moveTo(x + 17, y + 1); g.lineTo(x, y + 44); g.lineTo(x + 3, y + 8); g.closePath(); g.fill(); } }
  } else {
    g.strokeStyle = ha(c('room.woodDeep'), 0.8); g.lineWidth = 3; g.beginPath(); for (let x = 700; x <= W; x += 20){ const y = line(x) + 110 + Math.sin(x / 70) * 14; if (x > 700) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    for (let i = 0; i < 22; i++){ const x = 720 + i * 56, y = line(x) + 110 + Math.sin(x / 70) * 14 + 16, nm = c(COLS[i % 7]); if (!Cc){ const gl = g.createRadialGradient(x, y, 0, x, y, 28); gl.addColorStop(0, ha(c('room.fairy'), B ? 0.95 : 0.75)); gl.addColorStop(0.3, ha(nm, 0.35)); gl.addColorStop(1, ha(nm, 0)); g.fillStyle = gl; g.fillRect(x - 30, y - 30, 60, 60); } g.fillStyle = Cc ? nm : c('room.fairy'); g.beginPath(); g.arc(x, y, Cc ? 8 : 6, 0, TAU); g.fill(); }
  }
  /* the baseboard and the floor */
  g.fillStyle = c('room.wood'); g.fillRect(0, wallY - 26, W, 26); g.fillStyle = ha(snow, 0.25); g.fillRect(0, wallY - 26, W, 5);
  const fl = g.createLinearGradient(0, wallY, 0, H);
  if (Cc){ fl.addColorStop(0, c('room.woodLight')); fl.addColorStop(1, c('room.wood')); } else { fl.addColorStop(0, mix(c('room.woodLight'), wl, 0.4)); fl.addColorStop(0.35, c('room.woodLight')); fl.addColorStop(1, B ? c('room.woodDark') : c('room.wood')); }
  g.fillStyle = fl; g.fillRect(0, wallY, W, H - wallY);
  /* boards: bands across the room (they do not converge), a few seams, fainter far away */
  for (let i = 0; i < 40; i++){
    const Z = 70 * Math.pow(0.84, i) - 3, k = P.k(Z), y = syP(P, 0, k); if (y > H + 40 || y < wallY) continue;
    const fade = Cc ? 0.5 : 1 - smooth(y, wallY, wallY + 260) * 0.55, y2 = syP(P, 0, P.k(Z - Z * 0.16));
    g.fillStyle = ha(c('room.woodDeep'), (i % 2 ? 0.1 : 0.04) * fade * (Cc ? 1.6 : 1)); g.fillRect(0, y, W, Math.max(1, y2 - y));
    g.fillStyle = ha(c('room.woodDeep'), 0.18 * fade); g.fillRect(0, y, W, Math.max(1.5, 0.045 * P.rp * k));
  }
  if (rug) paintRug(g, st, P);
  else {
    /* the train room has a bare floor and a pool of light */
  }
  /* the far toys never move: they are part of the picture (tower, bed, horse, ball pit; in the train room the same far side) */
  for (const [name, X, Z, o] of rug ? FAR_RUG : FAR_TRAIN) put(g, P, st, name, X, Z, o);
  /* the atmospheric haze: the floor and wall base go pale warm toward the far wall */
  { const hz = g.createLinearGradient(0, wallY - 30, 0, wallY + (Cc ? 330 : 280)); const hc = c('room.haze'); hz.addColorStop(0, ha(hc, Cc ? 0.95 : 0.9)); hz.addColorStop(0.35, ha(hc, st.haze * 0.7)); hz.addColorStop(1, ha(hc, 0)); g.fillStyle = hz; g.fillRect(0, wallY - 30, W, (Cc ? 330 : 280) + 30); }
  /* the window's light: shafts across the wall and a bright shape on the floor (no light for C but a flat pale shape) */
  const lp = lightPoly(P, rug);
  if (Cc){ g.fillStyle = ha(c('sky.sun'), 0.14); g.beginPath(); addPoly(g, lp); g.fill(); }
  else {
    g.save(); g.filter = 'blur(24px)'; g.fillStyle = ha(c('sky.sun'), B ? 0.36 : 0.32); g.beginPath(); addPoly(g, lp); g.fill(); g.restore();
    g.fillStyle = ha(c('sky.sunGlow'), A ? 0.1 : 0.13); for (const [a, b] of [[0.0, 0.16], [0.3, 0.42], [0.62, 0.74]]){ g.beginPath(); g.moveTo(wx + ww * a, wy + wh); g.lineTo(wx + ww * b, wy + wh); g.lineTo(wx + ww * b + 560, wallY - 26); g.lineTo(wx + ww * a + 560, wallY - 26); g.closePath(); g.fill(); }
  }
  /* the corner darkness (A and B): the room's edge pulls in */
  if (st.vig){ const vg = g.createRadialGradient(W * 0.5, H * 0.46, H * 0.45, W * 0.5, H * 0.46, H * 1.05); vg.addColorStop(0, ha(c('shade.shadow'), 0)); vg.addColorStop(1, ha(c('shade.shadow'), st.vig)); g.fillStyle = vg; g.fillRect(0, 0, W, H); }
  return wallY;
}
/* where the window's light falls on the floor (a slanted shape, right of the window's foot, over the rug) */
function lightPoly(P, rug){ const k0 = P.k(rug ? 3 : 4), k1 = P.k(rug ? 30 : 30); return [[sxP(P, -1, k0), syP(P, 0, k0)], [sxP(P, 11, k0), syP(P, 0, k0)], [sxP(P, 9.5, k1), syP(P, 0, k1)], [sxP(P, 1.5, k1), syP(P, 0, k1)]]; }
const RUG_X = 5.6, RUG_END = 56, RUG_START = -3;
function paintRug(g, st, P){
  const Cc = st.id === 'C', A = st.id === 'A', rd = c('room.rugDeep'), rg = c('room.rug'), cr = c('room.rugCream'), ru = c('room.rugRust'), go = c('room.rugGold'), edge = (x0, x1) => floorQuad(P, x0, x1, RUG_START, RUG_END);
  /* a soft shadow under the rug's edge, then the rug: border bands, then the field */
  g.fillStyle = ha(c('shade.shadow'), Cc ? 0.2 : 0.3); g.beginPath(); addPoly(g, floorQuad(P, -RUG_X - 0.25, RUG_X + 0.45, RUG_START, RUG_END + 0.4)); g.fill();
  const bands = [[RUG_X, cr], [RUG_X - 0.55, ru], [RUG_X - 1.05, cr], [RUG_X - 1.3, rg], [RUG_X - 2.0, rd]];
  for (const [r, hex] of bands){ g.fillStyle = hex; g.beginPath(); addPoly(g, floorQuad(P, -r, r, RUG_START, RUG_END - (RUG_X - r) * 0.0)); g.fill(); }
  /* the thick front end: a little rug thickness at the far end */
  if (!Cc){ const gr = g.createLinearGradient(0, syP(P, 0, P.k(RUG_START)), 0, syP(P, 0, P.k(RUG_END))); gr.addColorStop(0, ha(c('earth.snow'), 0)); gr.addColorStop(0.7, ha(c('earth.snow'), 0)); gr.addColorStop(1, ha(c('earth.snow'), 0.1)); }
  /* the far end's border and tassels */
  { const k = P.k(RUG_END), y = syP(P, 0, k), x0 = sxP(P, -RUG_X, k), x1 = sxP(P, RUG_X, k); g.fillStyle = cr; for (let x = x0; x < x1; x += 7){ g.fillRect(x, y - 3, 3, 6); } }
  void A;
}
/* the room is an opaque picture (a copy of an opaque picture is the cheapest thing a canvas does); a few are kept */
const ROOMS = new Map();
function roomPic(st, scene, W, H){
  const key = `${st.id}|${scene}|${W}x${H}`; let cv = ROOMS.get(key);
  if (!cv){
    if (typeof document === 'undefined') return null;
    cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { alpha: false }); if (!g) return null;
    paintRoom(g, st, scene, W, H); ROOMS.set(key, cv);
    while (ROOMS.size > 3) ROOMS.delete(ROOMS.keys().next().value);
  }
  return cv;
}

/* ---------- live pieces ---------- */
const ROW = 6;                     /* the rug's pattern repeats every 6 RH */
function rugPattern(c2, P, st, z){
  const Cc = st.id === 'C', go = c('room.rugGold'), cr = c('room.rugCream'), ru = c('room.rugRust'), rd = c('room.rugDeep'), tl = c('room.rug');
  const bands = [[-1.5, 16, 1], [16, 32, 0.78], [32, RUG_END - 3, 0.5]];
  const phase = ((z % ROW) + ROW) % ROW;
  for (const [a, b, al] of bands){
    const j0 = Math.floor((a + phase) / ROW), j1 = Math.ceil((b + phase) / ROW);
    c2.globalAlpha = al;
    const sets = [[cr, 2.7, 2.6], [ru, 2.15, 2.05], [tl, 1.6, 1.5], [go, 0.85, 0.8]];
    for (const [hex, rx, rz] of sets){
      c2.fillStyle = hex; c2.beginPath();
      for (let j = j0; j <= j1; j++){
        const Zc = j * ROW - phase + 0; if (Zc + rz < a || Zc - rz > b) continue;
        const k0 = P.k(Math.max(-3, Zc - rz)), k1 = P.k(Math.max(-3, Zc)), k2 = P.k(Math.max(-3, Zc + rz)), y0 = syP(P, 0, k0), y1 = syP(P, 0, k1), y2 = syP(P, 0, k2);
        c2.moveTo(sxP(P, 0, k1) - rx * P.rp * k1, y1); c2.lineTo(sxP(P, 0, k0), y0); c2.lineTo(sxP(P, 0, k1) + rx * P.rp * k1, y1); c2.lineTo(sxP(P, 0, k2), y2); c2.closePath();
      }
      c2.fill();
    }
    /* small side flowers and a row of dots between the big diamonds */
    c2.fillStyle = ru; c2.beginPath();
    for (let j = j0; j <= j1; j++){
      const Zc = j * ROW - phase; if (Zc < a || Zc > b) continue;
      for (const X of [-3.05, 3.05]){ const k = P.k(Math.max(-3, Zc)), r = 0.5 * P.rp * k, x = sxP(P, X, k), y = syP(P, 0, k); c2.moveTo(x - r, y); c2.lineTo(x, y - r * 0.5); c2.lineTo(x + r, y); c2.lineTo(x, y + r * 0.5); c2.closePath(); }
    }
    c2.fill(); c2.fillStyle = go; c2.beginPath();
    for (let j = j0; j <= j1; j++){
      const Zc = j * ROW - phase + ROW / 2; if (Zc < a || Zc > b) continue;
      const k = P.k(Math.max(-3, Zc)), y = syP(P, 0, k), r = 0.2 * P.rp * k;
      for (let X = -3.0; X <= 3.1; X += 1.5){ const x = sxP(P, X, k); c2.moveTo(x + r, y); c2.ellipse(x, y, r, r * 0.45, 0, 0, TAU); }
    }
    c2.fill();
  }
  c2.globalAlpha = 1; void rd;
}
/* the toy train's track across the rug at depth Zt: bed, sleepers, two rails */
function track(c2, P, st, Zt, x0 = -26, x1 = 26){
  const Cc = st.id === 'C', B = st.id === 'B', wood = c('room.woodDark'), rail = c('toy.steel'), bedc = c('room.woodDeep');
  const kk = P.k(Math.max(-3, Zt - 1.15)), k2 = P.k(Math.max(-3, Zt + 1.15));
  c2.fillStyle = ha(c('shade.shadow'), 0.28); c2.beginPath(); addPoly(c2, floorQuad(P, x0, x1, Zt - 1.25, Zt + 1.35)); c2.fill();                       /* its shadow */
  c2.fillStyle = wood; c2.beginPath();
  const tops = new Path2D(), fronts = new Path2D(), step = 0.95, hgt = 0.2;
  for (let X = Math.ceil(x0 / step) * step; X < x1; X += step){
    const xs0 = sxP(P, X - 0.3, kk), xs1 = sxP(P, X + 0.3, kk); if (xs1 < -40 || xs0 > P.W + 40) continue;
    const ya = syP(P, hgt, kk), yb = syP(P, hgt, k2), yf = syP(P, 0, kk), xa = sxP(P, X - 0.3, k2), xb = sxP(P, X + 0.3, k2);
    tops.moveTo(xs0, ya); tops.lineTo(xs1, ya); tops.lineTo(xb, yb); tops.lineTo(xa, yb); tops.closePath();
    fronts.moveTo(xs0, ya); fronts.lineTo(xs1, ya); fronts.lineTo(xs1, yf); fronts.lineTo(xs0, yf); fronts.closePath();
  }
  c2.fillStyle = shaded(wood); c2.fill(fronts); c2.fillStyle = wood; c2.fill(tops);
  if (!Cc){ c2.fillStyle = ha(c('earth.snow'), 0.14); c2.fill(tops); }
  /* the rails */
  for (const dz of [-0.62, 0.62]){
    const za = Math.max(-3, Zt + dz - 0.12), zb = Math.max(-3, Zt + dz + 0.12), ka = P.k(za), kb = P.k(zb), yTa = syP(P, 0.5, ka), yTb = syP(P, 0.5, kb), yBa = syP(P, 0.2, ka);
    c2.fillStyle = shaded(rail); c2.fillRect(sxP(P, x0, ka), yTa, sxP(P, x1, ka) - sxP(P, x0, ka), yBa - yTa);          /* the rail's face */
    c2.fillStyle = rail; c2.fillRect(sxP(P, x0, kb), yTb, sxP(P, x1, kb) - sxP(P, x0, kb), Math.max(1, yTa - yTb) + 0.5);  /* its top */
    if (B || st.id === 'A'){ c2.fillStyle = ha(c('earth.snow'), B ? 0.8 : 0.4); c2.fillRect(sxP(P, x0, kb), yTb, sxP(P, x1, kb) - sxP(P, x0, kb), Math.max(1, (yTa - yTb) * 0.5)); }
  }
  void bedc;
}
/* a rolling ball (a Jump moment) at world (X, Z), roll angle th */
function ball(c2, P, st, X, Z, R, th){
  const k = P.k(Z), x = sxP(P, X, k), r = R * P.rp * k, y = syP(P, R, k), A = st.id === 'A', B = st.id === 'B', Cc = st.id === 'C';
  /* its shadow (on the floor, to the right) */
  c2.save(); c2.translate(x + r * 0.22, syP(P, 0, k)); c2.scale(1, 0.22); c2.fillStyle = ha(c('shade.shadow'), Cc ? 0.3 : 0.4); c2.beginPath(); c2.arc(0, 0, r * 1.05, 0, TAU); c2.fill(); c2.restore();
  c2.save(); c2.beginPath(); c2.arc(x, y, r, 0, TAU); c2.clip();
  const pal = ['toy.red', 'toy.cream', 'toy.blue', 'toy.cream', 'toy.yellow', 'toy.cream'];
  for (let i = 0; i < 6; i++) pal[i] = c(pal[i]);
  /* the beach-ball panels: meridians of a ball rolling toward us, seen from its end */
  const N = 18; const pols = pal.map(() => new Path2D());
  for (let s = 0; s < N; s++){
    const p0 = (s / N) * Math.PI, p1 = ((s + 1) / N) * Math.PI, ph = (p0 + p1) / 2, idx = ((Math.floor(((ph + th) / (Math.PI / 3)) % 6) + 6) % 6), P2 = pols[idx];
    const cs0 = Math.cos(p0 + th), cs1 = Math.cos(p1 + th);
    if (Math.sin(p0 + th) < -0.0001 && Math.sin(p1 + th) < -0.0001) continue;
    const a = cs0, b = cs1; P2.moveTo(x + r, y);
    for (let i = 0; i <= 10; i++){ const t = i / 10 * Math.PI; P2.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r * a); }
    for (let i = 10; i >= 0; i--){ const t = i / 10 * Math.PI; P2.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r * b); }
    P2.closePath();
  }
  c2.fillStyle = pal[1]; c2.fillRect(x - r, y - r, 2 * r, 2 * r);
  for (let i = 0; i < 6; i++){ if (i % 2 === 0 || true){ c2.fillStyle = pal[i]; c2.fill(pols[i], 'evenodd'); } }
  /* the form: light upper left, shade lower right */
  if (Cc){ c2.fillStyle = ha(c('shade.shadow'), 0.3); c2.beginPath(); c2.arc(x, y, r, 0, TAU); c2.arc(x - r * 0.16, y - r * 0.12, r, 0, TAU, true); c2.fill('evenodd'); c2.fillStyle = ha(c('earth.snow'), 0.45); c2.beginPath(); c2.ellipse(x - r * 0.38, y - r * 0.45, r * 0.16, r * 0.09, -0.6, 0, TAU); c2.fill(); }
  else {
    const gr = c2.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x - r * 0.35, y - r * 0.4, r * 1.45);
    gr.addColorStop(0, ha(c('earth.snow'), B ? 0.7 : 0.45)); gr.addColorStop(0.35, ha(c('earth.snow'), 0)); gr.addColorStop(0.8, ha(c('shade.shadow'), B ? 0.55 : 0.4)); gr.addColorStop(1, ha(c('shade.shadow'), B ? 0.8 : 0.5)); c2.fillStyle = gr; c2.fillRect(x - r, y - r, 2 * r, 2 * r);
    if (B){ c2.strokeStyle = ha(c('earth.snow'), 0.5); c2.lineWidth = r * 0.16; c2.beginPath(); c2.arc(x, y, r, 0.05 * TAU, 0.3 * TAU); c2.stroke(); c2.fillStyle = ha(c('earth.snow'), 0.9); c2.beginPath(); c2.ellipse(x - r * 0.4, y - r * 0.5, r * 0.18, r * 0.1, -0.7, 0, TAU); c2.fill(); }
  }
  c2.restore();
  /* speed streaks behind it (up the picture, away) for the rolling feel */
  c2.strokeStyle = ha(c('earth.snow'), Cc ? 0.7 : 0.5); c2.lineWidth = Math.max(2, r * 0.05); c2.lineCap = 'round';
  for (const dx of [-0.7, 0, 0.7]){ c2.beginPath(); c2.moveTo(x + dx * r, y - r * 1.15 - r * 0.2); c2.lineTo(x + dx * r, y - r * 1.15 - r * (0.6 + 0.2 * Math.abs(dx))); c2.stroke(); }
  void A;
}
/* a runner: its shadow on the rug, then the avatar (ui/avatar-art.js: the stomp from behind, the same as the game) */
function runner(c2, P, st, X, Z, look, t, pose = 'run', air = 0){
  const k = P.k(Z), rp = P.rp * k, x = sxP(P, X, k), y = syP(P, air, k), fy = syP(P, 0, k);
  /* a soft shadow: bigger and darker than the avatar's own, so the runner sits on the rug */
  c2.save(); c2.translate(x + rp * 0.1, fy); c2.scale(1, 0.2);
  if (st.id === 'C'){ c2.fillStyle = ha(c('shade.shadow'), 0.42); c2.beginPath(); c2.arc(0, 0, rp * 0.52, 0, TAU); c2.fill(); }
  else { const gr = c2.createRadialGradient(0, 0, 0, 0, 0, rp * 0.62); gr.addColorStop(0, ha(c('shade.shadow'), st.id === 'B' ? 0.7 : 0.55)); gr.addColorStop(0.6, ha(c('shade.shadow'), 0.3)); gr.addColorStop(1, ha(c('shade.shadow'), 0)); c2.fillStyle = gr; c2.beginPath(); c2.arc(0, 0, rp * 0.62, 0, TAU); c2.fill(); }
  c2.restore();
  body(c2, x, y, rp / 0.875, look, t, pose === 'run' ? 'stomp' : pose, { back: true });
}

/* ---------- the rug race ---------- */
const LAP = 64;
const BEND = (Z) => 0.0075 * Math.max(0, Z) * Math.max(0, Z);      /* the train's track curves to the right, toward the bed */
const FAR_RUG = [['bed', 6, 64], ['horse', 21, 49], ['ballpit', -17, 46], ['tower', 0, 54]];
const FAR_TRAIN = [['ballpit', -17, 44], ['horse', 12, 52], ['toybox', 17, 40, { haze: 1 }]];
const RUG_ITEMS = [        /* [toy, X, Z at t = 0, scrolls?, options]: the picture at t = 0 is the still. Nothing stands nearer the middle than 3.6 RH (the lanes stay clear) */
  ['toybox', -19, 42, true], ['dollhouse', 12.5, 36, true], ['teddy', -12.5, 34, true], ['top', 5.8, 27, true], ['rings', -6.5, 23, true],
  ['crayons', -11.6, 10, true], ['blocks', 5.9, 5.4, true, { s: 0.85 }]
];
export function makePlayroom(styleId = 'A', scene = 'rug'){
  const st = STY[styleId] || STY.A;
  return {
    style: st.id, scene,
    draw(c2, W, H, t, o = {}){ return scene === 'train' ? drawTrain(c2, W, H, t, st, o) : drawRug(c2, W, H, t, st, o); }
  };
}
/* laying a toy sprite down: base middle at world (X, Z); far toys fade into haze, C's near toys go dark */
function put(c2, P, st, name, X, Z, o = {}){
  const sp = toySprite(st, name); if (!sp) return;
  const k = P.k(Z), ppr = P.rp * k, f = ppr * (o.s || 1) / sp.u, x = sxP(P, X, k), y = syP(P, 0, k), w = sp.w * f, h = sp.h * f;
  if (x + w < 0 || x - w > P.W) return;
  const dy = y - sp.oy * f, T = TOYS[name], g = c2, a0 = o.alpha == null ? 1 : o.alpha;
  /* far toys: past Z 44 only the hazed, softly blurred twin is laid down (one picture); between 14 and 44 the sharp one with the twin fading in over it */
  const fw = smooth(Z, 20, 50), amt = st.haze * (T.haze == null ? 1 : T.haze) * (o.haze == null ? 1 : o.haze) * 1.15, near = st.near * (1 - smooth(Z, 4, 26)) * (o.near == null ? 1 : o.near);
  g.save(); g.translate(x, 0); if (o.flip) g.scale(-1, 1);
  const dx = -sp.ox * f;
  const tw = fw > 0.02 && amt > 0.04 ? twin(sp, st, 'far', amt) : null;
  if (!(tw && fw > 0.98)){ g.globalAlpha = a0; g.drawImage(sp.cv, dx, dy, w, h); }
  if (tw){ g.globalAlpha = a0 * (fw > 0.98 ? 1 : fw); g.drawImage(tw, dx, dy, w, h); }
  if (near > 0.03 && T.dark !== false){ const tn = twin(sp, st, 'near'); if (tn){ g.globalAlpha = a0 * near; g.drawImage(tn, dx, dy, w, h); } }
  g.restore();
}
function drawRug(c2, W, H, t, st, o){
  const P = camera(W, H, 0.5, FEET), z = t * SPEED, n = o.n || (o.looks ? o.looks.length : 2), looks = o.looks || [], lanes = lanesFor(n);
  const room = roomPic(st, 'rug', W, H); if (room) c2.drawImage(room, 0, 0);
  probe('room copy'); rugPattern(c2, P, st, z); probe('rug pattern');
  /* the world: items sorted far to near, the runners at depth 0 */
  const items = [];
  const bedFar = (o.bed !== false);
  for (const it of RUG_ITEMS){
    const [name, X, Z0, scroll, opt] = it; if (name === 'bed' && !bedFar) continue;
    let Z = Z0;
    if (scroll){ Z = ((Z0 - z + 2) % LAP + LAP) % LAP - 2; if (Z > 58) continue; }
    const fade = scroll ? 1 - smooth(Z, 50, 58) : 1;
    items.push({ Z, draw: () => { put(c2, P, st, name, X, Z, { alpha: fade, ...opt }); probe('toy ' + name); } });
  }
  const Zt = (((17 - z + 2) % LAP) + LAP) % LAP - 2;
  if (Zt < 58) items.push({ Z: Zt + 0.01, draw: () => { track(c2, P, st, Zt); probe('track'); } }, { Z: Zt - 0.4, draw: () => { put(c2, P, st, 'train', 8.3, Zt - 0.3, { alpha: 1, s: 0.8, flip: true }); probe('toy train'); } });
  const bZ = o.ballZ == null ? 9.2 : o.ballZ; items.push({ Z: bZ, draw: () => { ball(c2, P, st, lanes[0], bZ, 0.95, o.ballTurn == null ? z * 0.9 : o.ballTurn); probe('ball'); } });
  lanes.forEach((ln, i) => items.push({ Z: 0, draw: () => { runner(c2, P, st, ln * LANE, 0, looks[i], t + i * 0.11, o.pose || 'run'); probe('runners'); } }));
  items.sort((a, b) => b.Z - a.Z);
  /* the window's light across the rug sits under the toys but over the pattern: drawn from the baked room, so here only a gentle warm lift */
  for (const it of items) it.draw();
}
const bedZ = (z) => 17;

/* ---------- the train ride ---------- */
function drawTrain(c2, W, H, t, st, o){
  const P = camera(W, H, 0.45, 0.83, 0.6), z = t * SPEED * 0.5, n = o.n || (o.looks ? o.looks.length : 2), looks = o.looks || [];
  const room = roomPic(st, 'train', W, H); if (room) c2.drawImage(room, 0, 0);
  const Cc = st.id === 'C';
  /* the track ahead, curving gently right toward the bed: sleepers every 1.2 RH, scrolling toward us */
  const bendX = BEND;
  { const sleepers = new Path2D(), fronts = new Path2D(), wood = c('room.woodDark'), per = 1.2, ph = ((z % per) + per) % per;
    c2.fillStyle = ha(c('shade.shadow'), 0.25); c2.beginPath(); for (let Zz = 60; Zz > -2; Zz -= 2){ const k = P.k(Zz), x = sxP(P, bendX(Zz), k); if (Zz === 60) c2.moveTo(x - 1.9 * P.rp * k, syP(P, 0, k)); else c2.lineTo(x - 1.9 * P.rp * k, syP(P, 0, k)); } for (let Zz = -2; Zz <= 60; Zz += 2){ const k = P.k(Zz); c2.lineTo(sxP(P, bendX(Zz), k) + 2.1 * P.rp * k, syP(P, 0, k)); } c2.closePath(); c2.fill();
    for (let Zz = -1.5 - ph; Zz < 60; Zz += per){ const za = Zz - 0.27, zb = Zz + 0.27, ka = P.k(za), kb = P.k(zb), xc = bendX(Zz), hw = 1.55;
      const ya = syP(P, 0.18, ka), yb = syP(P, 0.18, kb), yf = syP(P, 0, ka);
      sleepers.moveTo(sxP(P, xc - hw, ka), ya); sleepers.lineTo(sxP(P, xc + hw, ka), ya); sleepers.lineTo(sxP(P, xc + hw, kb), yb); sleepers.lineTo(sxP(P, xc - hw, kb), yb); sleepers.closePath();
      fronts.moveTo(sxP(P, xc - hw, ka), ya); fronts.lineTo(sxP(P, xc + hw, ka), ya); fronts.lineTo(sxP(P, xc + hw, ka), yf); fronts.lineTo(sxP(P, xc - hw, ka), yf); fronts.closePath(); }
    c2.fillStyle = shaded(wood); c2.fill(fronts); c2.fillStyle = wood; c2.fill(sleepers); if (!Cc){ c2.fillStyle = ha(c('earth.snow'), 0.12); c2.fill(sleepers); }
    /* the rails: two ribbons following the bend */
    for (const side of [-1, 1]){ const ribbon = (hgt, wdt, hex) => { c2.fillStyle = hex; c2.beginPath(); for (let Zz = 60; Zz >= -2; Zz -= 1.5){ const k = P.k(Zz); c2.lineTo(sxP(P, bendX(Zz) + side * 1.0 - wdt, k), syP(P, hgt, k)); } for (let Zz = -2; Zz <= 60; Zz += 1.5){ const k = P.k(Zz); c2.lineTo(sxP(P, bendX(Zz) + side * 1.0 + wdt, k), syP(P, hgt, k)); } c2.closePath(); c2.fill(); };
      ribbon(0.3, 0.1, c('toy.steel')); if (st.id !== 'C') ribbon(0.3, 0.035, ha(c('earth.snow'), st.id === 'B' ? 0.85 : 0.45)); } }
  /* the world beside the track, far to near: scrolls toward us; the bed's dark under it, the dollhouse on the left */
  const items = [];
  const LAPT = 48, Zd = (((32 - z + 4) % LAPT) + LAPT) % LAPT - 4, Zb = 18, Zh = (((58 - z + 4) % LAPT) + LAPT) % LAPT - 4;
  items.push({ Z: Zd, draw: () => put(c2, P, st, 'dollhouse', -10.5, Zd, { alpha: 1 - smooth(Zd, 40, 46) }) });
    void Zh;
  /* the bed: its sprite is 34 RH wide, its post on the left at X = 3.4; the floor under it is dark */
  items.push({ Z: Zb, draw: () => {
    const k = P.k(Zb), x0 = sxP(P, 3.4, k), y0 = syP(P, 0, k), ppr = P.rp * k, hem = syP(P, 3.2, k);
    c2.fillStyle = ha(c('room.under'), 0.32); c2.beginPath(); addPoly(c2, floorQuad(P, 7.2, 40, Zb - 5.5, Zb)); c2.fill();
    put(c2, P, st, 'bed', 7.2, Zb, { haze: 0.5 }); void x0; void y0; void ppr; void hem;
  } });
  /* the wagon and the engine ahead are the camera's own: baked once, back and front of the runners */
  items.sort((a, b) => b.Z - a.Z); for (const it of items) it.draw();
  const wag = wagonPics(st, W, H);
  if (wag.back) c2.drawImage(wag.back, 0, 0);
  const lanes = lanesFor(n), sway = Math.sin(t * 2.2) * 0.04;
  lanes.forEach((ln, i) => { const k = P.k(0.2), x = sxP(P, ln * LANE * 0.85, k), y = syP(P, 0.6, k); body(c2, x, y + Math.sin(t * 2.2 + i) * 2, P.rp * k / 0.875, looks[i], t + i * 0.3, o.pose || 'stand', { back: true }); void sway; });
  if (wag.front) c2.drawImage(wag.front, 0, 0);
}
/* the wagon: baked once as two pictures (what is behind the runners, what is in front), exactly the size of the screen */
function wagonPics(st, W, H){
  const P = camera(W, H, 0.45, 0.83, 0.6), key = `pr|${st.id}|wagon|${W}x${H}`;
  const mk = (part) => sprite(key + '|' + part, W, H, (g) => paintWagon(g, st, P, part));
  return { back: mk('back'), front: mk('front') };
}
function paintWagon(g, st, P, part){
  const Q = { g, st, u: 1, grain: null }, A = st.id === 'A', B = st.id === 'B', Cc = st.id === 'C', hw = 2.35, zr = -1.5, zf = 3.2, yFloor = 0.6, hWall = 1.15, hRear = 0.95;
  const wood = c('toy.yellow'), red = c('toy.red'), kr = P.k(zr), kf = P.k(zf);
  const q = (pts, hex, o) => { const p = new Path2D(); addPoly(p, pts); fill(Q, [p, bbox(pts)], hex, o); }; const bbox = (pts) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };
  const X = (x, k) => sxP(P, x, k), Y = (y, k) => syP(P, y, k);
  if (part === 'back'){
    /* the engine ahead on the curve: its cab's back, its boiler, its chimney with a puff of smoke, smaller and farther */
    const ze = 12.5, ke = P.k(ze), kb = P.k(ze + 3.2), ce = BEND(ze), cb = BEND(ze + 3.2), cx = X(ce, ke);
    shadow2(g, st, cx, Y(0.2, ke), 2.6 * P.rp * ke, 0.4 * P.rp * ke);
    q([[X(ce - 1.45, ke), Y(0.5, ke)], [X(ce + 1.45, ke), Y(0.5, ke)], [X(ce + 1.45, ke), Y(3.4, ke)], [X(ce - 1.45, ke), Y(3.4, ke)]], c('toy.blue'), { gloss: 0.8 });            /* cab back */
    q([[X(ce - 1.75, ke), Y(3.4, ke)], [X(ce + 1.75, ke), Y(3.4, ke)], [X(ce + 1.75, ke), Y(3.85, ke)], [X(ce - 1.75, ke), Y(3.85, ke)]], c('toy.yellow'), { gloss: 1 });
    q([[X(ce - 0.8, ke), Y(1.6, ke)], [X(ce + 0.8, ke), Y(1.6, ke)], [X(ce + 0.8, ke), Y(2.9, ke)], [X(ce - 0.8, ke), Y(2.9, ke)]], c('room.glow'), { gloss: 0.2 });                 /* the window, lit */
    { const rx = 1.05 * P.rp * kb, cy = Y(2.1, kb), bx = X(cb, kb), p = new Path2D(); p.ellipse(bx, cy, rx, rx, 0, 0, TAU); fill(Q, [p, { x: bx - rx, y: cy - rx, w: 2 * rx, h: 2 * rx }], c('toy.blue'), { gloss: 1 }); }
    q([[X(cb - 0.32, kb), Y(2.9, kb)], [X(cb + 0.32, kb), Y(2.9, kb)], [X(cb + 0.42, kb), Y(4.6, kb)], [X(cb - 0.42, kb), Y(4.6, kb)]], c('toy.yellow'), { dir: 'h', gloss: 0.9 });
    q([[X(cb - 0.7, kb), Y(4.6, kb)], [X(cb + 0.7, kb), Y(4.6, kb)], [X(cb + 0.7, kb), Y(5.0, kb)], [X(cb - 0.7, kb), Y(5.0, kb)]], c('toy.red'), { gloss: 1 });
    for (const [dx, dy, r, a] of [[0.25, 5.6, 0.4, 0.7], [0.7, 6.2, 0.55, 0.55], [1.3, 7.0, 0.75, 0.4]]){ const bx = X(cb + dx, kb), by = Y(dy, kb), rr = r * P.rp * kb, sg = g.createRadialGradient(bx, by, 0, bx, by, rr); sg.addColorStop(0, ha(c('earth.snow'), st.id === 'C' ? 0.95 : a)); sg.addColorStop(st.id === 'C' ? 0.97 : 0.6, ha(c('earth.snow'), st.id === 'C' ? 0.95 : a * 0.6)); sg.addColorStop(1, ha(c('earth.snow'), 0)); g.fillStyle = sg; g.beginPath(); g.arc(bx, by, rr, 0, TAU); g.fill(); }
    /* the wagon's floor (planks) and the two side walls' insides, the far wall's inside, its top rim */
    q([[X(-hw, kr), Y(yFloor, kr)], [X(hw, kr), Y(yFloor, kr)], [X(hw, kf), Y(yFloor, kf)], [X(-hw, kf), Y(yFloor, kf)]], c('room.woodLight'), { dir: 'v', gloss: 0.3 });
    g.save(); g.beginPath(); addPoly(g, [[X(-hw, kr), Y(yFloor, kr)], [X(hw, kr), Y(yFloor, kr)], [X(hw, kf), Y(yFloor, kf)], [X(-hw, kf), Y(yFloor, kf)]]); g.clip();
    for (let i = -5; i <= 5; i++){ g.fillStyle = ha(c('room.woodDeep'), 0.28); g.beginPath(); g.moveTo(X(i * 0.55, kr), Y(yFloor, kr)); g.lineTo(X(i * 0.55 + 0.04, kr), Y(yFloor, kr)); g.lineTo(X(i * 0.55 * 0.9 + 0.03, kf), Y(yFloor, kf)); g.lineTo(X(i * 0.55 * 0.9, kf), Y(yFloor, kf)); g.fill(); }
    g.restore();
    q([[X(hw, kf), Y(yFloor, kf)], [X(hw, kf), Y(hWall, kf)], [X(hw, kr), Y(hWall, kr)], [X(hw, kr), Y(yFloor, kr)]], shaded(wood), { gloss: 0.2 });                           /* right wall's inside, in shade */
    q([[X(-hw, kf), Y(yFloor, kf)], [X(-hw, kf), Y(hWall, kf)], [X(-hw, kr), Y(hWall, kr)], [X(-hw, kr), Y(yFloor, kr)]], wood, { gloss: 0.5 });
    q([[X(-hw, kf), Y(yFloor, kf)], [X(hw, kf), Y(yFloor, kf)], [X(hw, kf), Y(hWall, kf)], [X(-hw, kf), Y(hWall, kf)]], mix(wood, c('earth.snow'), 0.12), { gloss: 0.5 });             /* far wall */
    for (const sx of [-1, 1]) q([[X(sx * hw, kr), Y(hWall, kr)], [X(sx * (hw + 0.45), kr), Y(hWall, kr)], [X(sx * (hw + 0.45), kf), Y(hWall, kf)], [X(sx * hw, kf), Y(hWall, kf)]], red, { gloss: 1 });   /* the rims */
    q([[X(-hw - 0.45, kf), Y(hWall, kf)], [X(hw + 0.45, kf), Y(hWall, kf)], [X(hw + 0.45, kf), Y(hWall + 0.4, kf)], [X(-hw - 0.45, kf), Y(hWall + 0.4, kf)]], red, { gloss: 1 });
  } else {
    /* the rear wall, near us: its face, a rim along its top, and a bumper below */
    q([[X(-hw - 0.45, kr), Y(hRear, kr)], [X(hw + 0.45, kr), Y(hRear, kr)], [X(hw + 0.45, kr), Y(-1, kr)], [X(-hw - 0.45, kr), Y(-1, kr)]], wood, { dir: 'v', gloss: 0 });
    g.save(); g.beginPath(); addPoly(g, [[X(-hw - 0.45, kr), Y(hRear, kr)], [X(hw + 0.45, kr), Y(hRear, kr)], [X(hw + 0.45, kr), Y(-1, kr)], [X(-hw - 0.45, kr), Y(-1, kr)]]); g.clip();
    for (let i = -4; i <= 4; i++){ g.fillStyle = ha(c('room.woodDeep'), 0.3); g.fillRect(X(i * 0.7 - 0.02, kr), Y(hRear, kr), 0.04 * P.rp * kr * 2, 3 * P.rp * kr); }
    text2(g, 'TINY EXPRESS', X(0, kr), Y(0.45, kr), 0.2 * P.rp * kr, c('toy.cream'));
    g.restore();
    q([[X(-hw - 0.45, kr), Y(hRear + 0.02, kr)], [X(hw + 0.45, kr), Y(hRear + 0.02, kr)], [X(hw + 0.45, kr), Y(hRear - 0.2, kr)], [X(-hw - 0.45, kr), Y(hRear - 0.2, kr)]], red, { gloss: 1 });
    /* a little smoke puff from the chimney rising over the top: a few soft circles (in the back picture's space) */
  }
}
function shadow2(g, st, cx, cy, rx, ry){ const Q = { g, st }; g.save(); g.translate(cx, cy); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); const sh = c('shade.shadow'); gr.addColorStop(0, ha(sh, 0.45)); gr.addColorStop(1, ha(sh, 0)); g.scale(1, ry / rx); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore(); void Q; }
function text2(g, s, x, y, size, hex){ g.save(); g.font = `700 ${Math.round(size)}px Fredoka, Outfit, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hex; g.fillText(s, x, y); g.restore(); }
