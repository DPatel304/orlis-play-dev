/* Style B's toolkit: the playroom drawn SOFT. The same scene and objects as Tiny Dash's flat art (playroom-art.js: a rug, toys at the sides, the window, balls, treats, the arch bridge, the crayon box,
   the toy box, confetti) with the geometry shared (the same camera, the same measures in RH) and the painting different. This is the trial of relaxing the flat rule (decision 0041): inside an
   object there ARE gradients now.

   The soft look, as rules (the numbers are in one place, PASTEL and the soft() function):
     - rounded shapes: nothing has a sharp corner; a star's points are rounded, a cube's front is a rounded square
     - soft shading INSIDE each object: a linear gradient from a lighter tone (upper left, where the sun is) through the colour to a shade tone (lower right), a soft round highlight
       and a gentle rim light on the shaded edge; the tones come from the palette's own rule (lite / shade of the base)
     - soft contact shadows: a blurred pool under everything that stands on the floor, never a hard ellipse
     - pastel scenery: every scenery colour is its palette name mixed 22 percent toward cream (pas()); catchables and the runners keep the bright palette: they stay the boldest things
     - gentle depth fade: things far down the room melt into the room's haze (an alpha fade from 34 RH out), where the flat art keeps them crisp until 57
   Colours are palette names only (assets.color) and mixes of them. No Math.random, no images, no outside files.

   Cost: everything is baked. A room is two opaque 1920 x 1080 pictures (the rug room and the dash room), a toy is a sprite in the shared cache laid down with one drawImage, the ball is two
   sprites (a pattern that turns and a shading that does not), a runner is a sprite for each pose and phase, with the juice's squash done in the drawImage. Only the rug's stripes are live. */
import * as A from '../games/playroom-art.js';
import { color } from '../games/assets/palette.js';
import { sprite } from '../ui/draw-cache.js';
import { normalizeLook } from '../ui/look.js';
import { stompRig } from '../ui/avatar-art.js';
import { RUN_FX } from './slice.js';

const { RR, EL, PG, UN, STAR, sxP, syP, mix, ha, smooth, TAU } = A;

/* ---------- colours: palette names, mixed ---------- */
export const PASTEL = 0.22;
const memo = new Map();
const nm = (name) => color(name);
/* a palette colour made softer: mixed toward cream */
export const pas = (name, k = PASTEL) => { const key = name + '|' + k; let v = memo.get(key); if (!v){ v = mix(nm(name), nm('zone.cream'), k); memo.set(key, v); } return v; };
export const lite = (hex, k = 0.32) => mix(hex, nm('earth.snow'), k);
export const shade = (hex, k = 0.3) => mix(hex, nm('shade.shadow'), k);

/* ---------- the soft painter (used inside sprites and baked pictures, so it never costs a frame) ---------- */
/* fill a shape [Path2D, bounds] soft: gradient, highlight, rim light. o.hi / o.rim false to leave one out, o.lite / o.shade the tones' strength */
export function soft(g, shp, hex, o = {}){
  const [p, b] = shp, m = Math.min(b.w, b.h);
  g.save();
  const gr = g.createLinearGradient(b.x + b.w * 0.1, b.y + b.h * 0.04, b.x + b.w * 0.9, b.y + b.h * 0.98);
  gr.addColorStop(0, lite(hex, o.lite == null ? 0.3 : o.lite)); gr.addColorStop(0.48, hex); gr.addColorStop(1, shade(hex, o.shade == null ? 0.26 : o.shade));
  g.fillStyle = gr; g.fill(p);
  g.clip(p);
  if (o.hi !== false){
    const hx = b.x + b.w * 0.3, hy = b.y + b.h * 0.27, r = Math.max(b.w, b.h) * (o.hr || 0.36), rg = g.createRadialGradient(hx, hy, 0, hx, hy, r);
    rg.addColorStop(0, ha(nm('earth.snow'), o.ha == null ? 0.5 : o.ha)); rg.addColorStop(1, ha(nm('earth.snow'), 0));
    g.fillStyle = rg; g.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
  }
  if (o.rim !== false){
    const d = m * 0.05;
    g.translate(-d, -d); g.lineWidth = m * 0.1; g.lineJoin = 'round'; g.strokeStyle = ha(lite(hex, 0.75), 0.4); g.stroke(p);
  }
  g.restore();
}
/* a polygon face (the side of a block) in a tone, soft */
export const sideOf = (g, pts, hex, o = {}) => soft(g, PG(pts), hex, { hi: false, rim: false, ...o });
/* a blurred contact shadow: a pool on the floor (cx, cy its middle, rx, ry its size) */
export function blob(g, cx, cy, rx, ry, a = 0.3){
  g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  rg.addColorStop(0, ha(nm('shade.shadow'), a)); rg.addColorStop(0.6, ha(nm('shade.shadow'), a * 0.5)); rg.addColorStop(1, ha(nm('shade.shadow'), 0));
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore();
}
const letter = (g, s, x, y, size, hex) => { g.save(); g.font = `700 ${size}px Fredoka, Outfit, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hex; g.fillText(s, x, y + size * 0.04); g.restore(); };
/* a cube standing on the floor, seen a little from the side: a rounded front, a shaded side, a top when it is lower than the eye */
export function cube(g, cx, y0, s, hex, o = {}){
  const yaw = o.yaw == null ? 0.38 : o.yaw, fw = s * Math.cos(yaw), sw = s * Math.sin(yaw), sd = sw * (o.rise == null ? 0.18 : o.rise), left = -(fw + sw) / 2, xr = left + fw;
  g.save(); g.translate(cx, y0); if (o.roll) g.rotate(o.roll);
  sideOf(g, [[xr - s * 0.1, 0], [xr + sw, -sd], [xr + sw, -s - sd], [xr - s * 0.1, -s]], shade(hex, 0.14));
  if (o.top) sideOf(g, [[left, -s], [xr, -s], [xr + sw, -s - sd], [left + sw, -s - sd]], lite(hex, 0.3), { lite: 0.1, shade: 0.06 });
  soft(g, RR(left, -s, fw, s, s * 0.17), hex);
  if (o.ch) letter(g, o.ch, left + fw / 2, -s * 0.5, s * 0.55, o.chc || pas('zone.cream', 0));
  g.restore();
}

/* ---------- the toys: [width RH, height RH, pixels per RH, paint(g) in RH with the origin at the base's middle (up is negative), left extent, room round] ---------- */
export const TOYS = {};
const def = (name, w, h, u, paint, l, px, below) => { TOYS[name] = { w, h, u, paint, l, px, below }; };

def('teddy', 10.4, 10.8, 64, (g) => {
  const T = pas('toy.teddy', 0.12), D = pas('toy.teddyDeep', 0.12);
  blob(g, 0.2, 0, 5.2, 0.8, 0.28);
  soft(g, EL(-2.35, -0.95, 1.6, 1.05), T); soft(g, EL(2.35, -0.95, 1.6, 1.05), T);
  soft(g, EL(0, -3.4, 3.1, 3.2), T);
  soft(g, EL(-3.2, -4.3, 1.0, 1.9, 0.4), T); soft(g, EL(3.2, -4.3, 1.0, 1.9, -0.4), T);
  soft(g, EL(-2.05, -9.35, 1.05, 1.05), D); soft(g, EL(2.05, -9.35, 1.05, 1.05), D);
  g.fillStyle = ha(lite(T, 0.5), 0.9); for (const s of [-1, 1]){ g.beginPath(); g.ellipse(s * 2.05, -9.3, 0.55, 0.55, 0, 0, TAU); g.fill(); }
  soft(g, EL(0, -7.3, 2.75, 2.45), T);
  soft(g, EL(0, -6.6, 1.3, 0.98), pas('zone.cream', 0), { rim: false });
  g.fillStyle = nm('fur.charcoal'); g.beginPath(); g.ellipse(0, -6.95, 0.5, 0.33, 0, 0, TAU); g.fill();
  for (const s of [-1, 1]){ g.beginPath(); g.arc(s * 1.0, -7.7, 0.27, 0, TAU); g.fill(); }
  g.fillStyle = ha(nm('earth.snow'), 0.85); for (const s of [-1, 1]){ g.beginPath(); g.arc(s * 1.0 - 0.08, -7.8, 0.09, 0, TAU); g.fill(); }
});
def('rings', 5.0, 8.8, 78, (g) => {
  blob(g, 0.1, 0, 2.9, 0.5, 0.26);
  const R = pas('zone.rugRoof');
  soft(g, RR(-2.5, -0.7, 5.0, 0.7, 0.35), R);
  soft(g, RR(-0.3, -8.2, 0.6, 7.6, 0.3), R, { hi: false });
  const cols = ['zone.rugTealLight', 'zone.cream', 'zone.curtain', 'zone.rugTealLight', 'zone.cream'];
  for (let i = 0; i < 5; i++){ const w = 4.4 - i * 0.7; soft(g, RR(-w / 2, -0.7 - 1.1 * (i + 1), w, 1.1, 0.55), pas(cols[i], cols[i] === 'zone.cream' ? 0 : PASTEL)); }
  soft(g, EL(0, -6.7, 0.55, 0.55), pas('zone.rugGold', 0.1));
});
def('dollhouse', 11.0, 9.8, 64, (g) => {
  blob(g, 0.5, 0, 5.6, 0.8, 0.28);
  const cr = pas('zone.cream', 0), roof = pas('zone.rugRoof');
  sideOf(g, [[3.7, 0], [5.5, -0.5], [5.5, -6.1], [3.7, -5.6]], shade(cr, 0.16));
  soft(g, RR(1.6, -9.8, 1.0, 2.6, 0.3), roof, { hi: false });
  soft(g, RR(-3.9, -5.6, 7.8, 5.6, 0.45), cr, { lite: 0.1 });
  sideOf(g, [[0, -9.5], [4.7, -5.4], [6.3, -5.9], [1.6, -10.0]], shade(roof, 0.16));
  g.lineJoin = 'round'; g.lineWidth = 0.7;
  const rp = PG([[-4.4, -5.6], [0, -9.3], [4.4, -5.6]]); g.strokeStyle = roof; g.stroke(rp[0]); soft(g, rp, roof, { hr: 0.5 });
  soft(g, RR(-0.85, -3.1, 1.7, 3.1, 0.7), pas('zone.rugTealLight', 0.1));
  for (const x of [-3.1, 1.4]){ soft(g, RR(x, -4.9, 1.7, 1.7, 0.4), pas('zone.rugSky')); g.fillStyle = ha(cr, 0.9); g.fillRect(x + 0.78, -4.9, 0.14, 1.7); }
}, 5.0);
def('toybox', 7.2, 6.0, 72, (g) => {
  const x0 = -3.6, fw = 6.0, fh = 3.4, sd = 1.2, sl = pas('zone.rugSlate'), rf = pas('zone.rugRoof');
  blob(g, 0.9, 0, 4.4, 0.7, 0.28);
  sideOf(g, [[x0 + fw - 0.2, 0], [x0 + fw + sd, -0.35], [x0 + fw + sd, -fh - 0.35], [x0 + fw - 0.2, -fh]], shade(sl, 0.16));
  soft(g, RR(x0, -fh, fw, fh, 0.28), sl);
  g.fillStyle = ha(nm('zone.cream'), 0.75); for (let i = 0; i < 4; i++){ g.beginPath(); g.roundRect(x0 + 0.5 + i * 1.65, -fh + 0.2, 0.2, fh - 0.4, 0.1); g.fill(); }
  soft(g, RR(x0 - 0.15, -fh - 0.75, fw + 0.3, 0.95, 0.4), rf);
  sideOf(g, [[x0 + fw + 0.15, -fh - 0.7], [x0 + fw + sd + 0.2, -fh - 1.05], [x0 + fw + sd + 0.2, -fh - 0.25], [x0 + fw + 0.15, 0.1 - fh]], shade(rf, 0.16));
  letter(g, 'TOYS', x0 + fw / 2, -1.75, 1.2, pas('zone.cream', 0));
  soft(g, EL(-1.3, -fh - 1.4, 0.75, 0.75), pas('zone.rugGold', 0.1)); cube(g, 1.1, -fh - 0.75, 1.1, pas('zone.curtain'), { yaw: 0.34, roll: 0.12, ch: 'Z' });
}, 3.6);
def('blocks', 3.4, 4.3, 96, (g) => {
  blob(g, 0.2, 0, 2.0, 0.45, 0.28);
  cube(g, 0, 0, 2.1, pas('zone.rugGold', 0.1), { yaw: 0.4, roll: -0.03, ch: 'B' });
  cube(g, -0.1, -2.1, 1.9, pas('zone.rugTealLight', 0.1), { yaw: 0.28, roll: 0.05, ch: 'Q', rise: -0.1 });
});
const wheel = (g, x, y, r, hex) => { soft(g, EL(x, y, r, r), hex, { rim: false }); soft(g, EL(x, y, r * 0.45, r * 0.45), pas('zone.cream', 0), { rim: false, hi: false }); };
def('train', 14.4, 7.6, 46, (g) => {
  blob(g, 0.5, 0, 8.6, 0.8, 0.26);
  const roof = pas('zone.rugRoof'), gold = pas('zone.rugGold', 0.1), red = pas('zone.curtain'), slate = pas('zone.rugSlate'), steel = pas('toy.steel', 0.1);
  soft(g, RR(-8.6, -2.6, 4.4, 1.5, 0.45), gold); soft(g, RR(-8.8, -3.0, 4.8, 0.55, 0.27), red, { hi: false });
  cube(g, -7.4, -3.0, 1.2, pas('zone.rugTealLight', 0.1), { yaw: 0.4, roll: 0.04, ch: 'A' }); cube(g, -5.6, -3.0, 1.2, slate, { yaw: 0.3, roll: -0.05, ch: 'B' });
  wheel(g, -7.8, -0.78, 0.78, roof); wheel(g, -5.1, -0.78, 0.78, roof);
  soft(g, RR(-4.2, -1.3, 1.0, 0.3, 0.15), steel, { hi: false });
  soft(g, RR(-3.3, -2.4, 6.9, 1.15, 0.5), steel, { hi: false });
  soft(g, RR(-1.0, -4.55, 4.9, 2.4, 1.15), slate);
  soft(g, RR(-3.3, -5.6, 2.5, 3.5, 0.5), red);
  soft(g, RR(-3.55, -6.05, 3.0, 0.6, 0.3), gold, { hi: false });
  soft(g, RR(-2.9, -5.1, 1.5, 1.3, 0.35), pas('zone.rugSky'), { hi: false });
  soft(g, PG([[2.7, -4.4], [3.3, -4.4], [3.55, -6.6], [2.45, -6.6]]), gold, { hi: false });
  soft(g, RR(2.2, -7.0, 1.9, 0.55, 0.27), red, { hi: false });
  soft(g, PG([[3.9, -2.2], [5.3, -0.5], [3.9, -0.5]]), red, { hi: false });
  wheel(g, -1.8, -1.0, 1.0, roof); wheel(g, 0.9, -1.0, 1.0, roof); wheel(g, 3.0, -0.7, 0.7, roof);
}, 8.9);
def('crayonbox', 8.8, 3.6, 72, (g) => {
  const gold = pas('zone.rugGold', 0.1), cols = ['zone.rugSlate', 'zone.curtain', 'zone.rugTealLight', 'zone.rugGold'];
  blob(g, 0.6, 0, 5.4, 0.8, 0.28);
  [[2.2, -0.28, 3.0, 0.07, 0], [1.9, -0.6, 3.2, -0.1, 1], [2.7, -0.3, 2.5, 0.18, 2], [1.7, -0.2, 2.3, -0.2, 3]].forEach(([x0, y0, len, rot, k]) => {
    g.save(); g.translate(x0, y0); g.rotate(rot); soft(g, UN(RR(0, -0.26, len, 0.52, 0.26), PG([[len - 0.1, -0.26], [len + 0.55, -0.06], [len + 0.55, 0.06], [len - 0.1, 0.26]])), pas(cols[k], 0.1), { hi: false }); g.restore();
  });
  sideOf(g, [[1.9, 0], [1.9, -3.1], [2.9, -2.85], [2.9, -0.25]], shade(pas('zone.rugRoof'), 0.3));
  for (let i = 0; i < 4; i++) soft(g, EL(2.45, -2.4 + i * 0.62, 0.3, 0.26), pas(cols[i], 0.1), { rim: false, hi: false });
  soft(g, RR(-4.4, -3.1, 6.4, 3.1, 0.4), gold);
  g.fillStyle = ha(pas('zone.rugTealLight', 0.1), 0.95); g.beginPath(); g.roundRect(-4.4, -1.35, 6.4, 0.9, 0.2); g.fill();
  letter(g, 'CRAYONS', -1.2, -2.3, 0.78, shade(pas('zone.rugRoof'), 0.2));
  for (let i = 0; i < 5; i++){ g.fillStyle = pas(['zone.rugSlate', 'zone.curtain', 'zone.cream', 'zone.rugGold', 'zone.rugSlate'][i], 0.1); g.beginPath(); g.roundRect(-4.1 + i * 1.15, -1.18, 0.5, 0.55, 0.18); g.fill(); }
}, 4.4);
/* the treats: bright, never pastel (the touchables are the brightest things), with a soft glow */
/* a polygon with its corners rounded (each corner is a quadratic curve through the vertex): [Path2D, bounds] */
export function roundPoly(pts, r = 0.3){
  const p = new Path2D(), n = pts.length;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++){
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ka = Math.min(0.5, r / la), kc = Math.min(0.5, r / lc), pa = [b[0] + (a[0] - b[0]) * ka, b[1] + (a[1] - b[1]) * ka], pc = [b[0] + (c[0] - b[0]) * kc, b[1] + (c[1] - b[1]) * kc];
    if (i) p.lineTo(pa[0], pa[1]); else p.moveTo(pa[0], pa[1]);
    p.quadraticCurveTo(b[0], b[1], pc[0], pc[1]);
    x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[0]); y1 = Math.max(y1, b[1]);
  }
  p.closePath();
  return [p, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }];
}
const roundStar = (g, cx, cy, R, hex, glow) => {
  if (glow){ const rg = g.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 2.0); rg.addColorStop(0, ha(hex, 0.3)); rg.addColorStop(1, ha(hex, 0)); g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, R * 2.0, 0, TAU); g.fill(); }
  const pts = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? R * 0.58 : R * 1.12; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; });
  soft(g, roundPoly(pts, R * 0.42), hex, { lite: 0.1, hr: 0.26, ha: 0.5, shade: 0.34 });
};
def('star', 1.6, 1.6, 170, (g) => roundStar(g, 0, -0.7, 0.5, nm('touch.sunflower'), true), 0.8, 0.1, 0.1);
const SWEETS = ['touch.bubblegum', 'touch.mint', 'touch.lagoon', 'touch.grape', 'touch.skyBlue'];
SWEETS.forEach((name, i) => def('sweet' + i, 1.3, 1.0, 170, (g) => {
  const hex = nm(name);
  soft(g, PG([[-0.28, -0.5], [-0.62, -0.76], [-0.62, -0.24]]), hex, { hi: false, rim: false }); soft(g, PG([[0.28, -0.5], [0.62, -0.76], [0.62, -0.24]]), hex, { hi: false, rim: false });
  g.lineJoin = 'round'; g.lineWidth = 0.1; g.strokeStyle = hex; for (const s of [-1, 1]){ g.beginPath(); g.moveTo(s * 0.3, -0.5); g.lineTo(s * 0.6, -0.74); g.lineTo(s * 0.6, -0.26); g.closePath(); g.stroke(); }
  soft(g, EL(0, -0.5, 0.37, 0.37), hex, { hr: 0.5, ha: 0.62 });
  g.fillStyle = ha(nm('earth.snow'), 0.55); g.beginPath(); g.ellipse(-0.1, -0.62, 0.1, 0.06, -0.6, 0, TAU); g.fill();
}, 0.65, 0.1, 0.1));
/* the bridge: two pillars of rounded blocks and a deck with an arch under it (the thing to duck: the zone's accent, a calm slate) */
const BR = () => pas('zone.accentRug', 0.12);
def('bridgeleg', 1.7, 3.5, 90, (g) => { blob(g, 0.1, 0, 1.3, 0.3, 0.26); cube(g, 0, 0, 1.15, BR(), { yaw: 0.34, roll: 0.02 }); cube(g, 0.04, -1.15, 1.15, BR(), { yaw: 0.46, roll: -0.03 }); });
def('bridgedeck', 19.0, 1.8, 40, (g) => {
  const b = BR();
  const arch = PG([[-9.4, -0.2], [-6, -0.2], [-4.6, -0.55], [-2, -0.85], [0, -0.9], [2, -0.85], [4.6, -0.55], [6, -0.2], [9.4, -0.2]]);
  sideOf(g, [[-9.5, -0.2], [9.5, -0.2], [9.5, 0.1], [-9.5, 0.1]], shade(b, 0.3));
  soft(g, RR(-9.5, -1.7, 19.0, 1.5, 0.7), b);
  /* five soft arches on the deck's face: the arch bridge */
  for (let i = 0; i < 5; i++){
    const x = -7.6 + i * 3.8, ar = new Path2D(); ar.moveTo(x - 1.0, -0.38); ar.lineTo(x - 1.0, -0.95); ar.quadraticCurveTo(x - 1.0, -1.45, x, -1.45); ar.quadraticCurveTo(x + 1.0, -1.45, x + 1.0, -0.95); ar.lineTo(x + 1.0, -0.38); ar.closePath();
    const ag = g.createLinearGradient(0, -1.45, 0, -0.38); ag.addColorStop(0, ha(shade(b, 0.5), 0.55)); ag.addColorStop(1, ha(shade(b, 0.4), 0.22)); g.fillStyle = ag; g.fill(ar);
    g.lineWidth = 0.09; g.strokeStyle = ha(lite(b, 0.6), 0.45); g.stroke(ar);
  }
  void arch;
}, 9.5, null, 0.3);
/* the toy box of the finish */
const BW = 5.6, BH = 3.7;
def('boxback', 2 * BW + 2.4, 7.2, 46, (g) => {
  const sl = pas('zone.rugSlate'), rf = pas('zone.rugRoof');
  blob(g, 0.6, 0, 7.8, 1.0, 0.28);
  soft(g, RR(-BW, -BH - 1.9, 2 * BW, 2.2, 0.5), shade(sl, 0.35), { hi: false, rim: false });
  [[-3.9, -4.7, 0.95, 'zone.rugGold'], [-2.7, -5.0, 0.8, 'zone.rugTealLight'], [3.6, -4.9, 0.95, 'zone.curtain'], [-0.4, -5.3, 0.8, 'zone.rugSlate']].forEach(([x, y, r, name]) => soft(g, EL(x, y, r, r), pas(name, 0.1)));
  cube(g, -4.6, -4.0, 1.5, pas('zone.curtain'), { yaw: 0.35, roll: -0.1, ch: 'T' }); cube(g, 2.2, -4.1, 1.5, pas('zone.rugTealLight', 0.1), { yaw: 0.3, roll: 0.08, ch: 'O' });
  soft(g, RR(-BW - 0.1, -BH - 2.1, 2 * BW + 0.2, 0.55, 0.27), rf, { hi: false });
}, BW + 1.2, 0);
def('boxfront', 2 * BW + 2.4, BH + 0.8, 46, (g) => {
  const sl = pas('zone.rugSlate'), rf = pas('zone.rugRoof'), sd = 1.1;
  sideOf(g, [[BW - 0.2, 0], [BW + sd, -0.35], [BW + sd, -BH - 0.35], [BW - 0.2, -BH]], shade(sl, 0.2));
  soft(g, RR(-BW, -BH, 2 * BW, BH, 0.45), sl);
  g.fillStyle = ha(nm('zone.cream'), 0.75); for (let i = 0; i < 6; i++){ g.beginPath(); g.roundRect(-BW + 0.4 + i * 1.8, -BH + 0.3, 0.2, BH - 0.6, 0.1); g.fill(); }
  sideOf(g, [[BW + 0.2, -BH - 0.75], [BW + sd + 0.25, -BH - 1.1], [BW + sd + 0.25, -BH - 0.1], [BW + 0.2, 0.2 - BH]], shade(rf, 0.2));
  soft(g, RR(-BW - 0.2, -BH - 0.75, 2 * BW + 0.4, 0.95, 0.45), rf);
  letter(g, 'TOYS', 0, -1.85, 1.65, pas('zone.cream', 0));
  soft(g, EL(-3.9, -1.5, 0.55, 0.55), pas('zone.rugGold', 0.1)); soft(g, EL(3.9, -1.5, 0.55, 0.55), pas('zone.curtain'));
}, BW + 1.2, 0);

const PX = 0.6, PY = 0.25, BELOW = 0.9;
export function toySprite(name){
  const T = TOYS[name]; if (!T) return null;
  const u = T.u, px = T.px == null ? PX : T.px, bl = T.below == null ? BELOW : T.below, w = Math.ceil((T.w + 2 * px) * u), h = Math.ceil((T.h + PY + bl) * u);
  const ox = Math.round(((T.l == null ? T.w / 2 : T.l) + px) * u), oy = Math.round((T.h + PY) * u);
  const cv = sprite(`soft|${name}|${u}`, w, h, (g) => { g.save(); g.translate(ox, oy); g.scale(u, u); T.paint(g); g.restore(); });
  return cv && { cv, ox, oy, u, w, h };
}
export const warmToy = (name) => !TOYS[name] || !!toySprite(name);
/* a soft toy laid down: X across, Z ahead, o.y its height, o.s its size, o.flip, o.alpha. It melts into the room's haze from 34 RH out. */
export function put(c, P, name, X, Z, o = {}){
  const k = P.k(Z); if (!(k > 0)) return;
  const a = (o.alpha == null ? 1 : o.alpha) * (1 - 0.55 * smooth(Z, 36, 62)); if (a < 0.02) return;
  const sp = toySprite(name); if (!sp) return;
  const f = P.rp * k * (o.s || 1) / sp.u, x = sxP(P, X, k), y = syP(P, o.y || 0, k), w = sp.w * f, h = sp.h * f;
  if (x + w < 0 || x - w > P.W || w > 9000) return;
  const ga = c.globalAlpha; c.globalAlpha = ga * a;
  if (o.flip){ c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(sp.cv, -sp.ox * f, -sp.oy * f, w, h); c.restore(); }
  else c.drawImage(sp.cv, x - sp.ox * f, y - sp.oy * f, w, h);
  c.globalAlpha = ga;
}

/* ---------- the ball: a pattern that turns under a shading that does not ---------- */
const BALL = 320;
function ballPattern(R){
  return sprite('soft|ballpat|' + R, R, R, (g) => {
    const r = R / 2, red = pas('zone.curtain', 0.05), cream = pas('zone.cream', 0), gold = pas('zone.rugGold', 0.05);
    g.translate(r, r); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip();
    g.fillStyle = red; g.fillRect(-r, -r, R, R);
    g.fillStyle = cream; g.fillRect(-r, -r * 0.2, R, r * 0.4);
    g.fillStyle = gold; for (const [x, y] of [[-0.5, -0.5], [0.45, -0.45], [-0.45, 0.5], [0.5, 0.45]]){ g.beginPath(); g.arc(x * r, y * r, r * 0.17, 0, TAU); g.fill(); }
    g.fillStyle = cream; g.fillRect(-r * 0.1, -r, r * 0.2, R);
  });
}
function ballShade(R){
  return sprite('soft|ballshade|' + R, R, R, (g) => {
    const r = R / 2;
    const rg = g.createRadialGradient(r * 0.62, r * 0.55, r * 0.15, r, r, r * 1.02);
    rg.addColorStop(0, ha(nm('earth.snow'), 0.62)); rg.addColorStop(0.35, ha(nm('earth.snow'), 0)); rg.addColorStop(0.62, ha(nm('shade.shadow'), 0)); rg.addColorStop(1, ha(nm('shade.shadow'), 0.5));
    g.fillStyle = rg; g.beginPath(); g.arc(r, r, r, 0, TAU); g.fill();
    g.lineWidth = r * 0.07; g.strokeStyle = ha(lite(pas('zone.curtain'), 0.6), 0.5); g.beginPath(); g.arc(r, r, r * 0.97, 0.15 * Math.PI, 0.7 * Math.PI); g.stroke();
  });
}
const SHADOW = 256;
const shadowPic = () => sprite('soft|blob|' + SHADOW, SHADOW, SHADOW / 2, (g) => blob(g, SHADOW / 2, SHADOW / 4, SHADOW / 2 - 2, SHADOW / 4 - 2, 0.34));
/* a soft ball of radius R (RH) rolling toward us at depth Z, its pattern turned by th */
export function ball(c, P, X, Z, R, th){
  const k = P.k(Z); if (!(k > 0) || R <= 0) return;
  const rp = P.rp * k, x = sxP(P, X, k), fy = syP(P, 0, k), d = 2 * R * rp, y = fy - R * rp, pat = ballPattern(BALL), shd = ballShade(BALL), sh = shadowPic();
  if (sh) c.drawImage(sh, x - R * rp * 1.35 + R * rp * 0.1, fy - R * rp * 0.28, R * rp * 2.7, R * rp * 0.7);
  if (!pat || !shd) return;
  c.save(); c.translate(x, y); c.rotate(th); c.drawImage(pat, -d / 2, -d / 2, d, d); c.restore();
  c.drawImage(shd, x - d / 2, y - d / 2, d, d);
}
export const warmBall = () => !!(ballPattern(BALL) && ballShade(BALL) && shadowPic());
export const groundShadow = (c, P, X, Z, a = 1, scale = 1) => {
  const k = P.k(Z), rp = P.rp * k * scale, x = sxP(P, X, k), fy = syP(P, 0, k), sh = shadowPic();
  if (!sh) return;
  const ga = c.globalAlpha; c.globalAlpha = ga * a; c.drawImage(sh, x - rp * 0.62 + rp * 0.06, fy - rp * 0.1, rp * 1.24, rp * 0.3); c.globalAlpha = ga;
};

/* ---------- the runner: the cube character from behind, soft ---------- */
/* in S units (S = height / 0.875; feet at y 0, y down), as avatar-art.js BODY */
const BODY = { bw: 0.37, bh: 0.28, legLen: 0.19, legW: 0.17, legGap: 0.03, armLen: 0.255, armW: 0.11, armGap: 0.025, hw: 0.46, hh: 0.42 };
const DEG = Math.PI / 180;
const LG = (a1 = 0, s = 1) => ({ a1, s });
const AR = (a1 = 0, fs = 1) => ({ a1, fs });
const rigOf = (pose, t) => {
  const i = Math.floor(Math.max(0, t) * 5) % 4;
  if (pose === 'stomp' || pose === 'run'){ const r = stompRig(t); return { k: r.k, yo: r.yo || 0, squash: r.squash || 0, legs: r.legs.map(l => LG(l.a1, l.s)), arms: r.arms.map(a => AR(a.a1, a.fs == null ? 1 : a.fs)), rot: 0 }; }
  if (pose === 'hop'){
    if (i === 0) return { k: 0.85, yo: 0, squash: 0.09, legs: [LG(-12), LG(12)], arms: [AR(-38), AR(38)], rot: 0 };
    if (i === 1) return { k: 1, yo: -0.2, squash: 0, legs: [LG(-2), LG(2)], arms: [AR(-150), AR(150)], rot: 0 };
    if (i === 2) return { k: 1, yo: -0.32, squash: 0, legs: [LG(-8), LG(8)], arms: [AR(-148), AR(148)], rot: 0 };
    return { k: 1, yo: -0.17, squash: 0, legs: [LG(-5), LG(5)], arms: [AR(-128), AR(128)], rot: 0 };
  }
  if (pose === 'crouch') return { k: 0.62, yo: 0, squash: 0.05, legs: [LG(-16), LG(16)], arms: [AR(-24, 0.75), AR(24, 0.75)], rot: 0 };
  if (pose === 'side') return { k: 1, yo: 0, squash: 0, legs: [LG(-10), LG(10)], arms: [AR(-34), AR(8)], rot: 0.12 };
  if (pose === 'cheer') return { k: 1, yo: i % 2 ? -0.02 : 0, squash: 0, legs: [LG(-4), LG(4)], arms: [AR(-142), AR(142)], rot: 0 };
  return { k: 1, yo: 0, squash: 0, legs: [LG(), LG()], arms: [AR(-4), AR(4)], rot: 0 };
};
const isStomp = (pose) => pose === 'stomp' || pose === 'run';
/* the phase of a pose at time t: a stomp is eight stills (two steps of four, 12 stills a second), the others four a fifth of a second apart; the sprite is painted at the phase's middle */
const phaseOf = (pose, t) => isStomp(pose) ? Math.floor(Math.max(0, t) * 12) % 8 : pose === 'hop' || pose === 'cheer' ? Math.floor(Math.max(0, t) * 5) % 4 : 0;
const phaseT = (pose, ph) => isStomp(pose) ? (ph + 0.5) / 12 : (ph + 0.5) / 5;
/* a limb: a rounded block from its joint in direction a (degrees from straight down), length L, width w */
function limb(g, x, y, a, L, w, hex, o = {}){
  g.save(); g.translate(x, y); g.rotate(-a * DEG);
  soft(g, RR(-w / 2, 0, w, L, w * (o.r == null ? 0.5 : o.r)), hex, { hr: 0.5, rim: false, ...o });
  g.restore();
}
function paintRunner(g, look, pose, t, S){
  const L = normalizeLook(look), base = nm('fav.' + L.colour), sh = shade(base, 0.22), outfit = nm(L.outfitColour), t2 = L.outfitColour === 'shade.card' ? nm('ui.go') : outfit;
  const rg = rigOf(pose, t), B = BODY;
  g.save(); g.scale(S, S); g.lineJoin = 'round';
  g.translate(0, 0);
  if (rg.rot){ g.translate(0, -B.legLen); g.rotate(rg.rot); g.translate(0, B.legLen); }
  const sq = rg.squash; if (sq) g.scale(1 + sq * 0.7, 1 - sq);
  const hipY = -B.legLen * rg.k + rg.yo, torsoTop = hipY - B.bh, headTop = torsoTop + 0.015 - B.hh;
  const lx = (B.legGap + B.legW) / 2, ax = B.bw / 2 + B.armGap + B.armW / 2, ay = torsoTop + B.armW / 2;
  /* legs (a shade darker than the body), then the arms, the torso, the head */
  [-1, 1].forEach((d, i) => { const l = rg.legs[i]; limb(g, d * lx, hipY - 0.01, l.a1, (B.legLen * rg.k + 0.01) * l.s, B.legW, sh, { hr: 0.4, r: 0.3 }); });
  [-1, 1].forEach((d, i) => { const a = rg.arms[i]; limb(g, d * ax, ay, a.a1, (B.armLen - B.armW / 2) * a.fs + B.armW / 2, B.armW, d < 0 ? sh : base); });
  soft(g, RR(-B.bw / 2, torsoTop, B.bw, B.bh, 0.085), base, { hr: 0.42 });
  /* a soft band across the back, in the second colour (the bands the players wear) */
  g.save(); g.beginPath(); g.roundRect(-B.bw / 2, torsoTop, B.bw, B.bh, 0.085); g.clip();
  g.fillStyle = (() => { const x = g.createLinearGradient(0, torsoTop + B.bh * 0.62, 0, torsoTop + B.bh * 0.9); x.addColorStop(0, lite(t2, 0.12)); x.addColorStop(1, shade(t2, 0.18)); return x; })();
  g.globalAlpha = 0.9; g.beginPath(); g.roundRect(-B.bw / 2 - 0.01, torsoTop + B.bh * 0.66, B.bw + 0.02, B.bh * 0.2, 0.03); g.fill(); g.restore();
  /* the head: a rounded cube with the soft light on its top-left and the rim on its shaded side; the topper */
  const hw = B.hw, hh = B.hh, hx = -hw / 2;
  soft(g, RR(hx, headTop, hw, hh, hw * 0.24), base, { lite: 0.34, hr: 0.5, ha: 0.55 });
  g.save(); g.beginPath(); g.roundRect(hx, headTop, hw, hh, hw * 0.24); g.clip();
  const sg = g.createLinearGradient(hx + hw * 0.55, 0, hx + hw, 0); sg.addColorStop(0, ha(shade(base, 0.3), 0)); sg.addColorStop(1, ha(shade(base, 0.3), 0.55)); g.fillStyle = sg; g.fillRect(hx, headTop, hw, hh);
  g.restore();
  const hy = headTop;
  if (L.top === 'cap'){ soft(g, RR(hx - 0.012, hy - 0.05, hw + 0.024, 0.11, 0.055), t2, { hr: 0.5 }); soft(g, RR(hx + hw * 0.1, hy + 0.04, hw * 0.8, 0.04, 0.02), shade(t2, 0.2), { hi: false, rim: false }); }
  if (L.top === 'beanie'){ soft(g, RR(hx - 0.012, hy - 0.075, hw + 0.024, 0.14, 0.07), t2, { hr: 0.5 }); soft(g, EL(0, hy - 0.085, 0.04, 0.04), lite(t2, 0.35)); g.fillStyle = shade(t2, 0.22); g.beginPath(); g.roundRect(hx - 0.012, hy + 0.035, hw + 0.024, 0.03, 0.015); g.fill(); }
  if (L.top === 'bow'){ soft(g, PG([[hw * 0.25, hy - 0.01], [hw * 0.04, hy - 0.08], [hw * 0.04, hy + 0.05]]), t2, { hi: false, rim: false }); soft(g, PG([[hw * 0.25, hy - 0.01], [hw * 0.46, hy - 0.08], [hw * 0.46, hy + 0.05]]), t2, { hi: false, rim: false }); soft(g, EL(hw * 0.25, hy - 0.01, 0.028, 0.028), shade(t2, 0.2)); }
  g.restore();
}
/* the runner's sprite: size S0 = the character's height / 0.875 in pixels; it is 1.2 S0 wide and 1.45 S0 tall with the feet at 1.38 S0 */
const RW = 1.2, RHT = 1.45, RFEET = 1.38;
export const RQ = 0.75;                  /* (the sprites are painted at three quarters of the size and drawn a third bigger: the soft look hides it, and 100 sprites take half the memory) */
export const stills = (pose) => Array.from({ length: isStomp(pose) ? 8 : pose === 'hop' || pose === 'cheer' ? 4 : 1 }, (_, k) => phaseT(pose, k));
export function runnerSprite(look, pose, t, S0){
  const l = normalizeLook(look), s = Math.round(S0 * RQ), w = Math.ceil(RW * s), h = Math.ceil(RHT * s);
  const key = 'soft|run|' + l.colour + '|' + l.top + '|' + l.outfitColour + '|' + pose + '|' + phaseOf(pose, t) + '|' + s;
  const cv = sprite(key, w, h, (g) => { g.translate(w / 2, RFEET * s); paintRunner(g, look, pose, phaseT(pose, phaseOf(pose, t)), s); });
  return cv && { cv, w, h, ox: w / 2, oy: RFEET * s, s, q: 1 / RQ };
}
/* a runner at depth Z: its soft shadow, then its sprite, squashed about the feet by the juice (RUN_FX) */
export function runner(c, P, X, Z, look, t, pose, air, scale){
  const k = P.k(Z), x = sxP(P, X, k), y = syP(P, air, k), S0 = P.rp * scale / 0.875;
  groundShadow(c, P, X, Z, 1, scale);
  const sp = runnerSprite(look, pose === 'run' ? 'stomp' : pose, t, S0); if (!sp) return;
  const sx = RUN_FX.sx * k * sp.q, sy = RUN_FX.sy * k * sp.q;
  c.save(); c.translate(x, y); c.scale(sx, sy); c.drawImage(sp.cv, -sp.ox, -sp.oy); c.restore();
}
/* a runner turning over in the air (the tumble out of the crayon box) or cheering in the toy box: the same sprite, turned about the body's middle */
export function tumbler(c, P, X, Z, air, rot, look, t, { scale = 1, pose = 'hop', pivot = 0.45 } = {}){
  const k = P.k(Z), x = sxP(P, X, k), y = syP(P, air, k), S0 = P.rp * scale / 0.875, sp = runnerSprite(look, pose, t, S0); if (!sp) return;
  const py = S0 * 0.875 * pivot;
  c.save(); c.translate(x, y - py * k); c.rotate(rot); c.scale(k * sp.q, k * sp.q); c.drawImage(sp.cv, -sp.ox, -sp.oy + py / sp.q); c.restore();
}
