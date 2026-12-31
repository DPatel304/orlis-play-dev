/* Tiny Dash's playroom in the FLAT look (the owner chose it from the mockup, 2026-11-30; decisions 0038 to 0041; docs/tiny-dash.md has the colour plan of every zone). This file is the toolkit and the toys;
   the zones' scenes are in playroom-zones.js; the game (tiny-dash.js) lays the runners and the moments over them.

   THE RULES, as drawn here
     1. Flat fills. Every object is one palette colour, one shade tone as a hard crescent on its lower right, one soft highlight on its upper left (`obj`: `assets.color(name)`, `(name, 'shade')`, `(name, 'light')`).
        No gradient inside an object, no grain, no texture. Gradients only in the big background layers (a wall's wash, the floor's fade to the horizon). Haze only in the farthest layer, and lightly.
     2. Fewer, bigger, chunkier objects with simple silhouettes.
     3. A colour plan for each zone, in the `zone` group of assets/palette.js: two or three calm hues and neutrals, and ONE obstacle accent.
     4. Priority by colour: scenery is muted; the thing to deal with (a ball, a leaning tower, a fallen block, the sock, the bed's hem and slat, a gap) wears the zone's accent and nothing else does; catchables are
        the bright `touch` colours and nothing else is; the runners (their own paper cut) are the boldest things, on a calm mid-value floor. The accents are far from every player colour (the test keeps the distance).
     5. The thin ink edge only on catchables (the runners keep theirs). Never on scenery.
     6. Value structure: light wall / mid floor / dark under the bed, so runners and obstacles stand out in greyscale too (docs/tiny-dash/playroom/round/greyscale-round.jpg).

   BLOCKS. Every block-like thing (a tower, a fallen block, the toy box, the crayon box, a book, the bridge's pillars) is made of true boxes: a front face, a side face that turns away to the lower right in the
   shade, and a top face only where the eye can see it (the eye is EYE RH above the floor, so tops of things lower than that). A tower is a stack of separate cubes of one size, each a little turned and
   offset, with a seam between; letters stand upright on a few front faces. The light is upper left everywhere.

   How it stays cheap (the machine has no graphics chip: big gradients and scaled pictures cost by the pixel, flat shapes by the call): a room is painted ONCE into opaque pictures and copied 1:1; every toy is
   painted once into its own small picture (a "sprite", in the shared draw cache) and laid down scaled by its depth (put); only the moving things are drawn live (the rug's stripes, the track, the ball, the
   hem and the slats, the runners). No Math.random, no images, no outside files: shapes and palette names only.

   The world is measured in runner heights (RH): a runner is 1 RH tall and 0.235 of the screen at its own depth; X across (0 the middle), Y up, Z ahead, the camera 8 RH behind the runners (D0). Real perspective
   for the floor; toys are face-on sprites (decision 0039). */
import { color } from '../games/assets/palette.js';
import { sprite } from './draw-cache.js';
import { pic, chosen, drawPic } from './art-slots.js';
import { body } from './avatar-art.js';
import { LANE, lanesFor } from '../games/types/run-route.js';

export const SPEED = 9;
export const RHF = 0.235, FEET = 0.925, D0 = 8, TAU = Math.PI * 2;
export { LANE, lanesFor };
export const EYE = 1.8;                         /* the camera's height above the floor (RH): a top face shows only on a thing lower than this */

/* ---------- colours by name, mixes by arithmetic ---------- */
const memo = new Map();
export const c = (n, t) => { const k = t ? n + '/' + t : n; let v = memo.get(k); if (v === undefined){ v = color(n, t); memo.set(k, v); } return v; };
const hexRgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const p = hexRgb(a), q = hexRgb(b); return '#' + p.map((v, i) => Math.round(v * (1 - k) + q[i] * k).toString(16).padStart(2, '0')).join(''); };
export const ha = (hex, a) => hex + Math.round(255 * Math.max(0, Math.min(1, a))).toString(16).padStart(2, '0');       /* a colour with an alpha byte */
export const smooth = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
import { clamp, lerp } from '../math.js';
export { clamp, lerp };

/* ---------- shapes (RH units, y down, a toy's origin is the middle of its base) ---------- */
const bounds = (pts) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts){ x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };
export const RR = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return [p, { x, y, w, h }]; };
export const EL = (cx, cy, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, rot, 0, TAU); const e = Math.max(rx, ry); return [p, rot ? { x: cx - e, y: cy - e, w: 2 * e, h: 2 * e } : { x: cx - rx, y: cy - ry, w: 2 * rx, h: 2 * ry }]; };
export const PG = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => { if (i) p.lineTo(x, y); else p.moveTo(x, y); }); p.closePath(); return [p, bounds(pts)]; };
export const BZ = (start, segs) => { const p = new Path2D(); p.moveTo(start[0], start[1]); const pts = [start]; for (const s of segs){ p.bezierCurveTo(...s); for (let i = 0; i < s.length; i += 2) pts.push([s[i], s[i + 1]]); } p.closePath(); return [p, bounds(pts)]; };
/* a union of shapes (one object made of several pieces: a sock, a dust bunny) */
export const UN = (...shps) => { const p = new Path2D(); const pts = []; for (const [q, b] of shps){ p.addPath(q); pts.push([b.x, b.y], [b.x + b.w, b.y + b.h]); } return [p, bounds(pts)]; };
/* the rounded five-pointed star centred on (cx, cy) */
export const STAR = (cx, cy, R, r2 = 0.5) => PG(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? R * r2 : R; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; }));
export const addPoly = (g, pts) => { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); };

/* ---------- the flat painter ---------- */
/* the flat object: its palette colour, its shade tone as a hard crescent on the lower right, its highlight as one soft patch on the upper left. o.d: the shade's thickness (a share of the smaller side); o.hi false: no highlight */
export function obj(Q, shp, name, o = {}){
  const g = Q.g, b = shp[1], d = (o.d == null ? 0.11 : o.d) * Math.min(b.w, b.h);
  g.save(); g.clip(shp[0]);
  g.fillStyle = c(name, 'shade'); g.fillRect(b.x - 0.05, b.y - 0.05, b.w + 0.1, b.h + 0.1);
  g.translate(-d, -d * 0.8); g.fillStyle = c(name); g.fill(shp[0]); g.translate(d, d * 0.8);
  if (o.hi !== false){ g.fillStyle = c(name, 'light'); g.beginPath(); g.ellipse(b.x + b.w * 0.28, b.y + b.h * 0.26, b.w * (o.hw || 0.12), b.h * (o.hh || 0.07), -0.6, 0, TAU); g.fill(); }
  g.restore();
}
/* a plain polygon in one tone of a colour (a face of a box: no crescent of its own) */
export const face = (Q, pts, name, tn) => { const g = Q.g; g.fillStyle = tn ? c(name, tn) : c(name); g.beginPath(); addPoly(g, pts); g.fill(); };
/* the thin ink edge (catchables only) */
export const edge = (Q, shp, w = 0.05) => { const g = Q.g; g.strokeStyle = c('shade.ink'); g.lineWidth = w; g.lineJoin = 'round'; g.stroke(shp[0]); };
/* a flat contact shadow (one tone, one soft alpha; it falls to the right, the light is upper left) */
export const shadow = (Q, cx, cy, rx, ry, a = 0.22) => { const g = Q.g; g.save(); g.globalAlpha = a; g.fillStyle = c('shade.shadow'); g.beginPath(); g.ellipse(cx + rx * 0.14, cy, rx, ry, 0, 0, TAU); g.fill(); g.restore(); };
export const text = (Q, s, x, y, size, hex, skew = 0, rot = 0) => { const g = Q.g; g.save(); g.transform(1, skew, 0, 1, x, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, Outfit, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hex; g.fillText(s, 0, size * 0.04); g.restore(); };

/* a cube standing on the floor, seen a little from the side: (cx, y0) the middle of its base, s its size. Its front face is the colour, its right side (it is turned by `yaw`, radians) the shade tone, its top the light tone
   but only when o.top (the thing is lower than the eye). o.roll tilts it a little about its base, o.rise how much its receding edges climb (above the eye they fall), o.seam draws the seam where it sits on
   another cube, o.ch a letter standing upright and centred on the front face (o.chc its colour). One soft highlight on the front's upper left, the light being there. */
export function cube(Q, cx, y0, s, name, o = {}){
  const g = Q.g, yaw = o.yaw == null ? 0.38 : o.yaw, fw = s * Math.cos(yaw), sw = s * Math.sin(yaw), sd = sw * (o.rise == null ? 0.18 : o.rise), left = -(fw + sw) / 2, xr = left + fw;
  g.save(); g.translate(cx, y0); if (o.roll) g.rotate(o.roll);
  face(Q, [[xr, 0], [xr + sw, -sd], [xr + sw, -s - sd], [xr, -s]], name, 'shade');                         /* the side, in the shade */
  if (o.top) face(Q, [[left, -s], [xr, -s], [xr + sw, -s - sd], [left + sw, -s - sd]], name, 'light');     /* the top, in the light */
  g.fillStyle = c(name); g.beginPath(); g.roundRect(left, -s, fw, s, s * 0.035); g.fill();               /* the front */
  g.fillStyle = c(name, 'light'); g.beginPath(); g.ellipse(left + fw * 0.22, -s * 0.8, fw * 0.09, s * 0.05, -0.6, 0, TAU); g.fill();
  if (o.seam){ g.fillStyle = c(name, 'shade'); g.fillRect(left, -s * 0.05, fw, s * 0.05); }
  if (o.ch) text(Q, o.ch, left + fw / 2, -s * 0.5, s * 0.58, o.chc || c('zone.cream'));
  g.restore();
}
/* a column of cubes of one size, each a little turned, offset and tilted, with a seam between: cols[i] the colour of cube i from the bottom, ch[i] its letter. o.eye: the eye's height (RH) above the floor, for tops and the lean of edges */
export function stackOf(Q, cx, y0, s, cols, ch = {}, o = {}){
  const yaws = [0.34, 0.5, 0.28, 0.46, 0.38, 0.52], rolls = [-0.025, 0.035, -0.02, 0.03, -0.035, 0.02], offs = [0, 0.06, -0.05, 0.04, -0.06, 0.03];
  for (let i = 0; i < cols.length; i++){
    const base = i * s, mid = base + s / 2, topH = base + s;
    cube(Q, cx + offs[(i + (o.v || 0)) % 6] * s, y0 - base, s, cols[i], { yaw: yaws[(i + (o.v || 0)) % 6], roll: rolls[(i + (o.v || 0)) % 6], seam: i > 0, top: topH < EYE, rise: clamp((EYE - mid) * 0.05, -0.2, 0.2), ch: ch[i], chc: o.chc });
  }
}

/* ---------- the toys ---------- */
/* [width RH, height RH, pixels per RH, paint(Q), left extent (default half the width), room round the picture] with the origin at the middle of the base; y up is negative. live: painted each frame
   (a big thing whose size changes a lot, or that is only a few fills) instead of from a sprite. */
export const TOYS = {};
const def = (name, w, h, u, paint, l, px, live, below) => { TOYS[name] = { w, h, u, paint, l, px, live: !!live, below }; };
const PADX = 0.6, PADY = 0.2, BELOW = 0.8;                  /* room round a toy's picture: the sides and top, and under the base for its flat contact shadow */
/* where a toy stands across the way: [x0, x1] for a toy at X, scaled by s, maybe flipped (the lane test uses this) */
export function footprint(name, X, o = {}){
  const T = TOYS[name], s = o.s || 1, l = (T.l == null ? T.w / 2 : T.l) * s, r = (T.w - (T.l == null ? T.w / 2 : T.l)) * s;
  return o.flip ? [X - r, X + l] : [X - l, X + r];
}
/* PAINTED TOYS (2026-12-13, art rule 0153: painted pictures for 2D): the scenery toys have a painted picture, an art slot each (app/src/assets/pictures/playroom-<slot>.webp,
   made on the art PC from these very shapes, so it fits the same space). When the picture is there it is drawn in the toy's box (its width and height in RH, the
   base on the floor line), over the same flat contact shadow the code draws; with no picture (?art=code, a slot picked as 'code', not loaded yet, the Node tests)
   the code's own drawing below. The obstacles, the treats and the live things stay the code's (they carry the play: 0146). [slot, the shadow's (x, y, rx, ry)] */
export const TOY_ART = {
  teddy: ['playroom-teddy', [0.2, 0, 4.9, 0.7]], rings: ['playroom-rings', [0.1, 0, 2.7, 0.45]], dollhouse: ['playroom-dollhouse', [0.5, 0, 5.2, 0.6]],
  toybox: ['playroom-toybox', [0.9, 0, 4.0, 0.55]], blocks: ['playroom-blocks', [0.2, 0, 1.9, 0.4]], train: ['playroom-train', [0.5, 0, 8.3, 0.7]],
  engineback: ['playroom-engineback', [0, 0, 3.0, 0.5]], crayonbox: ['playroom-crayonbox', [0.6, 0, 5.2, 0.7]], piggy: ['playroom-piggy', [0.2, 0, 2.6, 0.4]],
  globe: ['playroom-globe', [0.2, 0, 1.8, 0.35]], clock: ['playroom-clock', [0.2, 0, 1.5, 0.3]]
};
/* a toy's painted picture in its box: as big as fits (its shape kept), standing on the floor line, in the middle of the box */
function paintPicture(Q, T, im, sh){
  const l = T.l == null ? T.w / 2 : T.l, f = Math.min(T.w / im.width, T.h / im.height), w = im.width * f, h = im.height * f;
  shadow(Q, ...sh);
  Q.g.drawImage(im, -l + (T.w - w) / 2, -h, w, h);
}
export function toySprite(name){
  const T = TOYS[name]; if (!T || T.live) return null;
  const u = T.u, px = T.px == null ? PADX : T.px, py = Math.min(PADY, px), bl = T.below == null ? BELOW : T.below, w = Math.ceil((T.w + 2 * px) * u), h = Math.ceil((T.h + py + bl) * u);
  const ox = Math.round(((T.l == null ? T.w / 2 : T.l) + px) * u), oy = Math.round((T.h + py) * u);
  const art = TOY_ART[name], im = art && pic(art[0]);
  const paint = im ? (Q) => paintPicture(Q, T, im, art[1]) : T.paint;
  const cv = sprite(`pf|${name}|${u}${im ? '|' + chosen(art[0]) : ''}`, w, h, (g) => { g.save(); g.translate(ox, oy); g.scale(u, u); paint({ g, u }); g.restore(); });
  return cv && { cv, ox, oy, u, w, h };
}
/* the calm version of a picture (0161: busy scenes calm down; Tiny Dash's room first): its colours a little less strong and a thin pale wash over
   it, then the room's warm sunlight, flat (0208: calm, but never washed out), so the far scenery sits back and the track, the obstacles and the runners read first. g is the picture's own canvas (transparent kept). */
export function calmOver(g, w, h){
  g.save();
  g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.12; g.fillStyle = color('shade.paper'); g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.12; g.fillStyle = color('zone.rugWall'); g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.45; g.fillStyle = color('sky.sunGlow'); g.fillRect(0, 0, w, h);
  g.restore();
  /* (the saturation pass paints where the picture was empty too: keep only the picture's own pixels) */
}
/* a toy's calm sprite (made once from its sprite) */
export function calmToySprite(name){
  const sp = toySprite(name); if (!sp) return null;
  const cv = sprite(`pfcalm|${name}|${sp.u}|${sp.w}x${sp.h}`, sp.w, sp.h, (g) => { g.drawImage(sp.cv, 0, 0); calmOver(g, sp.w, sp.h); g.globalCompositeOperation = 'destination-in'; g.drawImage(sp.cv, 0, 0); });
  return cv && { ...sp, cv };
}
export const TOY_NAMES = () => Object.keys(TOYS);
export const warmToy = (name) => { const T = TOYS[name]; return !T || T.live ? true : !!toySprite(name); };

/* -- the floor world: a teddy, a stacking-ring tower, the dollhouse, a toy box, two big blocks, the toy train (muted: sage-teal, cream, warm wood, dusty blue, peach) -- */
def('teddy', 10.4, 10.8, 56, (Q) => {
  const g = Q.g, T = 'toy.teddy';
  shadow(Q, 0.2, 0, 4.9, 0.7);
  obj(Q, EL(-2.35, -0.95, 1.6, 1.05), T, { hi: false }); obj(Q, EL(2.35, -0.95, 1.6, 1.05), T, { hi: false });
  obj(Q, EL(0, -3.4, 3.1, 3.2), T, { hi: false });
  obj(Q, EL(-3.2, -4.3, 1.0, 1.9, 0.4), T, { hi: false }); obj(Q, EL(3.2, -4.3, 1.0, 1.9, -0.4), T, { hi: false });
  obj(Q, EL(-2.05, -9.35, 1.05, 1.05), 'toy.teddyDeep', { hi: false }); obj(Q, EL(2.05, -9.35, 1.05, 1.05), 'toy.teddyDeep', { hi: false });
  obj(Q, EL(0, -7.3, 2.75, 2.45), T);
  obj(Q, EL(0, -6.6, 1.3, 0.98), 'zone.cream');
  g.fillStyle = c('fur.charcoal'); g.beginPath(); g.ellipse(0, -6.95, 0.5, 0.33, 0, 0, TAU); g.fill();
  for (const sx of [-1, 1]){ g.beginPath(); g.arc(sx * 1.0, -7.7, 0.26, 0, TAU); g.fill(); }
});
def('rings', 5.0, 8.8, 60, (Q) => {
  shadow(Q, 0.1, 0, 2.7, 0.45);
  obj(Q, RR(-2.5, -0.7, 5.0, 0.7, 0.3), 'zone.rugRoof');
  obj(Q, RR(-0.3, -8.2, 0.6, 7.6, 0.25), 'zone.rugRoof', { hi: false });
  const cols = ['zone.rugTealLight', 'zone.cream', 'zone.curtain', 'zone.rugTealLight', 'zone.cream'];
  for (let i = 0; i < 5; i++){ const w = 4.4 - i * 0.7; obj(Q, RR(-w / 2, -0.7 - 1.1 * (i + 1), w, 1.1, 0.5), cols[i]); }
  obj(Q, EL(0, -6.7, 0.55, 0.55), 'zone.rugGold');
});
def('dollhouse', 11.0, 9.8, 56, (Q) => {
  shadow(Q, 0.5, 0, 5.2, 0.6);
  face(Q, [[3.9, 0], [5.5, -0.5], [5.5, -6.1], [3.9, -5.6]], 'zone.cream', 'shade');                            /* the side wall, in the shade */
  obj(Q, RR(1.6, -9.8, 1.0, 2.6, 0.12), 'zone.rugRoof', { hi: false });
  obj(Q, RR(-3.9, -5.6, 7.8, 5.6, 0.2), 'zone.cream');
  face(Q, [[0, -9.5], [4.7, -5.4], [6.3, -5.9], [1.6, -10.0]], 'zone.rugRoof', 'shade');                          /* the roof's side */
  obj(Q, PG([[-4.7, -5.4], [0, -9.5], [4.7, -5.4]]), 'zone.rugRoof', { hw: 0.1, hh: 0.05 });
  obj(Q, RR(-0.85, -3.1, 1.7, 3.1, 0.25), 'zone.rugTealLight');
  obj(Q, RR(-3.1, -4.9, 1.7, 1.7, 0.15), 'zone.rugSky'); obj(Q, RR(1.4, -4.9, 1.7, 1.7, 0.15), 'zone.rugSky');
}, 5.0);
def('toybox', 7.2, 6.0, 64, (Q) => {
  const g = Q.g, x0 = -3.6, fw = 6.0, fh = 3.4, sd = 1.2;
  shadow(Q, 0.9, 0, 4.0, 0.55);
  face(Q, [[x0 + fw, 0], [x0 + fw + sd, -0.35], [x0 + fw + sd, -fh - 0.35], [x0 + fw, -fh]], 'zone.rugSlate', 'shade');
  obj(Q, RR(x0, -fh, fw, fh, 0.1), 'zone.rugSlate');
  g.fillStyle = c('zone.cream'); for (let i = 0; i < 4; i++) g.fillRect(x0 + 0.5 + i * 1.65, -fh, 0.18, fh);
  face(Q, [[x0 + fw + 0.15, -fh - 0.7], [x0 + fw + sd + 0.2, -fh - 1.05], [x0 + fw + sd + 0.2, -fh - 0.25], [x0 + fw + 0.15, 0.1 - fh]], 'zone.rugRoof', 'shade');
  obj(Q, RR(x0 - 0.15, -fh - 0.7, fw + 0.3, 0.8, 0.15), 'zone.rugRoof');
  text(Q, 'TOYS', x0 + fw / 2, -1.75, 1.2, c('zone.cream'));
  obj(Q, EL(-1.3, -fh - 1.35, 0.75, 0.75), 'zone.rugGold'); cube(Q, 1.1, -fh - 0.7, 1.1, 'zone.curtain', { yaw: 0.34, roll: 0.12, ch: 'Z' });
}, 3.6, null);
def('blocks', 3.4, 4.3, 90, (Q) => {                         /* two big cubes, one on the other (a foreground giant) */
  shadow(Q, 0.2, 0, 1.9, 0.4);
  cube(Q, 0, 0, 2.1, 'zone.rugGold', { yaw: 0.4, roll: -0.03, ch: 'B' });
  cube(Q, -0.1, -2.1, 1.9, 'zone.rugTealLight', { yaw: 0.28, roll: 0.05, seam: true, ch: 'Q', rise: -0.1 });
});
/* the toy train, side on, facing right: the muted engine and one wagon with two cubes */
const wheel = (Q, x, y, r, name) => { obj(Q, EL(x, y, r, r), name, { hi: false }); obj(Q, EL(x, y, r * 0.45, r * 0.45), 'zone.cream', { hi: false }); };
def('train', 14.4, 7.6, 40, (Q) => {
  shadow(Q, 0.5, 0, 8.3, 0.7);
  obj(Q, RR(-8.6, -2.6, 4.4, 1.5, 0.25), 'zone.rugGold');                                                                  /* the wagon */
  obj(Q, RR(-8.8, -3.0, 4.8, 0.55, 0.2), 'zone.curtain', { hi: false });
  cube(Q, -7.4, -3.0, 1.2, 'zone.rugTealLight', { yaw: 0.4, roll: 0.04, ch: 'A' }); cube(Q, -5.6, -3.0, 1.2, 'zone.rugSlate', { yaw: 0.3, roll: -0.05, ch: 'B' });
  wheel(Q, -7.8, -0.78, 0.78, 'zone.rugRoof'); wheel(Q, -5.1, -0.78, 0.78, 'zone.rugRoof');
  obj(Q, RR(-4.2, -1.3, 1.0, 0.3, 0.1), 'toy.steel', { hi: false });                                                       /* the coupling */
  obj(Q, RR(-3.3, -2.4, 6.9, 1.15, 0.3), 'toy.steel', { hi: false });                                                      /* the engine: the frame */
  obj(Q, RR(-1.0, -4.55, 4.9, 2.4, 1.15), 'zone.rugSlate');                                                                /* the boiler */
  obj(Q, RR(-3.3, -5.6, 2.5, 3.5, 0.25), 'zone.curtain');                                                                  /* the cab */
  obj(Q, RR(-3.55, -6.05, 3.0, 0.6, 0.2), 'zone.rugGold', { hi: false });
  obj(Q, RR(-2.9, -5.1, 1.5, 1.3, 0.2), 'zone.rugSky', { hi: false });
  obj(Q, PG([[2.7, -4.4], [3.3, -4.4], [3.55, -6.6], [2.45, -6.6]]), 'zone.rugGold', { hi: false });                      /* the chimney */
  obj(Q, RR(2.2, -7.0, 1.9, 0.55, 0.25), 'zone.curtain', { hi: false });
  obj(Q, PG([[3.9, -2.2], [5.3, -0.5], [3.9, -0.5]]), 'zone.curtain', { hi: false });                                       /* the cowcatcher */
  wheel(Q, -1.8, -1.0, 1.0, 'zone.rugRoof'); wheel(Q, 0.9, -1.0, 1.0, 'zone.rugRoof'); wheel(Q, 3.0, -0.7, 0.7, 'zone.rugRoof');
}, 8.9);
/* the engine seen from behind, on the track ahead (the train ride): the cab's back, the boiler's round end, the chimney */
def('engineback', 4.0, 5.2, 90, (Q) => {
  shadow(Q, 0, 0, 3.0, 0.5);
  obj(Q, RR(-1.5, -3.4, 3.0, 2.9, 0.2), 'zone.rugSlate');
  obj(Q, RR(-1.8, -3.85, 3.6, 0.5, 0.18), 'zone.rugGold', { hi: false });
  obj(Q, RR(-0.8, -2.9, 1.6, 1.3, 0.2), 'zone.rugSky', { hi: false });
  obj(Q, PG([[-0.35, -3.9], [0.35, -3.9], [0.45, -4.9], [-0.45, -4.9]]), 'zone.rugGold', { hi: false });
  obj(Q, RR(-0.75, -5.2, 1.5, 0.4, 0.18), 'zone.curtain', { hi: false });
  wheel(Q, -1.5, -0.55, 0.55, 'zone.rugRoof'); wheel(Q, 1.5, -0.55, 0.55, 'zone.rugRoof');
});
/* the crayon box the runners tumble out of: tipped over, lying on its side, its open end toward the lanes (to the right), crayons spilling out onto the rug. The box's own sides: the long face, the open end turned toward us */
def('crayonbox', 8.8, 3.6, 64, (Q) => {
  const g = Q.g;
  shadow(Q, 0.6, 0, 5.2, 0.7);
  [[2.2, -0.28, 3.0, 0.07, 'zone.rugSlate'], [1.9, -0.6, 3.2, -0.1, 'zone.rugTealLight'], [2.7, -0.3, 2.5, 0.18, 'zone.curtain'], [1.7, -0.2, 2.3, -0.2, 'zone.rugGold']].forEach(([x0, y0, len, rot, nm]) => {
    g.save(); g.translate(x0, y0); g.rotate(rot);
    obj(Q, UN(RR(0, -0.24, len, 0.48, 0.1), PG([[len, -0.24], [len + 0.5, -0.06], [len + 0.5, 0.06], [len, 0.24]])), nm, { d: 0.2, hi: false }); g.restore();
  });
  face(Q, [[2.0, 0], [2.0, -3.1], [2.9, -2.85], [2.9, -0.25]], 'zone.rugRoof', 'shade');                                  /* the open end, dark inside */
  for (let i = 0; i < 4; i++){ const hex = ['zone.rugSlate', 'zone.curtain', 'zone.rugTealLight', 'zone.rugGold'][i]; Q.g.fillStyle = c(hex); Q.g.beginPath(); Q.g.ellipse(2.45, -2.4 + i * 0.62, 0.3, 0.26, 0, 0, TAU); Q.g.fill(); }
  obj(Q, RR(-4.4, -3.1, 6.4, 3.1, 0.15), 'zone.rugGold');                                                                  /* the box's long face */
  g.fillStyle = c('zone.rugTealLight'); g.fillRect(-4.4, -1.35, 6.4, 0.9);
  text(Q, 'CRAYONS', -1.2, -2.3, 0.78, c('zone.rugRoof'));
  for (let i = 0; i < 5; i++){ g.fillStyle = c(['zone.rugSlate', 'zone.curtain', 'zone.cream', 'zone.rugGold', 'zone.rugSlate'][i]); g.beginPath(); g.roundRect(-4.1 + i * 1.15, -1.18, 0.5, 0.55, 0.12); g.fill(); }
}, 4.4);
/* the things to jump and duck are bright toys in a mix of colours, never one: no runner is a mix, so none is taken for one (0234; the owner: no dark gray obstacles) */
const MIX = ['zone.rugRoof', 'zone.rugGold', 'zone.rugSlate'];
/* a deck of toy bricks, y0 its top */
const bricks = (Q, y0) => { for (let i = 0; i < 10; i++) obj(Q, RR(-9.5 + i * 1.9, y0, 1.86, 1.25, 0.12), MIX[i % 3]); };
/* the toy train's bridge over the way: two pillars of cubes, a deck on top, the arch's dark between; all toy bricks (the thing to duck) */
def('bridge', 19.0, 6.0, 40, (Q) => {
  const A = MIX[2];
  shadow(Q, 0.3, 0, 9.2, 0.7);
  for (const s of [-1, 1]) stackOf(Q, s * 8.0, 0, 1.1, [MIX[1], MIX[2]], {}, { v: s > 0 ? 1 : 3 });
  face(Q, [[-9.5, -2.15], [9.5, -2.15], [9.5, -1.8], [-9.5, -1.8]], A, 'shade');                                            /* the deck's underside (above the eye: it shows), the way through open under it */
  bricks(Q, -3.4);
}, 9.5);
/* the bridge in three cheap pieces (a 19 RH wide picture that is mostly clear costs by the pixel): the deck, and a leg each side (the whole `bridge` above is kept for its footprint, which the lane test reads) */
def('bridgedeck', 19.0, 1.6, 40, (Q) => {
  const A = MIX[2];
  face(Q, [[-9.5, -0.35], [9.5, -0.35], [9.5, 0], [-9.5, 0]], A, 'shade');
  bricks(Q, -1.6);
}, 9.5, null, false, 0.2);
for (const [nm, v] of [['bridgeleg0', 1], ['bridgeleg1', 3]]) def(nm, 1.7, 3.5, 40, (Q) => { stackOf(Q, 0, 0, 1.1, [MIX[1], MIX[2]], {}, { v }); });
/* the whole bridge at depth Z: a flat shadow, a leg each side, the deck over the way (Z: how far ahead; a: its alpha) */
export function bridge(c2, P, Z, a = 1){
  const k = P.k(Z); if (!(k > 0) || a < 0.02) return;
  const x = sxP(P, 0, k), y = syP(P, 0, k), rp = P.rp * k;
  c2.globalAlpha = 0.2 * a; c2.fillStyle = c('shade.shadow'); c2.beginPath(); c2.ellipse(x + 0.3 * rp, y, 9.2 * rp, 0.35 * rp, 0, 0, TAU); c2.fill(); c2.globalAlpha = 1;
  put(c2, P, 'bridgeleg0', -8.0, Z, { alpha: a }); put(c2, P, 'bridgeleg1', 8.0, Z, { alpha: a });
  put(c2, P, 'bridgedeck', 0, Z, { y: 1.8, alpha: a });
}

/* -- block city: five tall towers of big cubes, two cool hues and wood; a letter on only a few faces -- */
const TOWERS = [
  { cols: ['zone.cityBlue', 'zone.cityWood', 'zone.cityBlue', 'zone.cityBlue'], ch: { 1: 'A' } },
  { cols: ['zone.cityLilac', 'zone.cityLilac', 'zone.cityWood', 'zone.cityLilac', 'zone.cityLilac'], ch: {} },
  { cols: ['zone.cityWood', 'zone.cityBlue', 'zone.cityBlue'], ch: { 0: 'B' } },
  { cols: ['zone.cityBlue', 'zone.cityBlue', 'zone.cityLilac', 'zone.cityWood', 'zone.cityLilac'], ch: { 3: 'M' } },
  { cols: ['zone.cityLilac', 'zone.cityWood', 'zone.cityLilac', 'zone.cityLilac'], ch: { 2: 'C' } }
];
const TS = 2.8;
TOWERS.forEach((T, v) => def('tower' + v, TS * 1.4, T.cols.length * TS + 0.4, 56, (Q) => {
  shadow(Q, 0.2, 0, TS * 0.75, 0.45, 0.2);
  stackOf(Q, 0, 0, TS, T.cols, T.ch, { v, chc: c('zone.cream') });
}, TS * 0.7, 0.55));
/* the stack a runner leans round (the accent: three cubes) and the fallen blocks (the accent: two cubes tipped over, their tops showing) */
def('stack', 1.7, 3.5, 120, (Q) => { shadow(Q, 0.1, 0, 0.95, 0.2, 0.2); stackOf(Q, 0, 0, 1.05, ['zone.accentCity', 'zone.accentCity', 'zone.accentCity'], { 0: 'L', 2: 'K' }, { v: 2 }); }, 0.85, 0.35);
def('fallen', 2.5, 1.5, 120, (Q) => {
  shadow(Q, 0.1, 0, 1.4, 0.22, 0.2);
  cube(Q, 0.7, 0, 0.9, 'zone.accentCity', { yaw: 0.34, roll: 0.15, top: true, rise: 0.4, ch: 'G' });
  cube(Q, -0.55, 0, 1.0, 'zone.accentCity', { yaw: 0.42, roll: -0.2, top: true, rise: 0.4, ch: 'F' });
}, 1.25);
def('crayon', 4.0, 1.0, 120, (Q) => {                                                                                       /* ONE crayon lying across the way (a fallen crayon: jump it) */
  const g = Q.g; shadow(Q, 0.1, 0, 1.9, 0.2, 0.2);
  obj(Q, UN(RR(-1.9, -0.7, 3.0, 0.7, 0.14), PG([[1.0, -0.7], [1.9, -0.35], [1.0, 0]])), MIX[0], { d: 0.14 });
  g.fillStyle = c('zone.cream'); g.fillRect(-1.2, -0.7, 1.6, 0.7); g.fillStyle = c(MIX[2]); g.fillRect(-1.2, -0.5, 1.6, 0.07); g.fillRect(-1.2, -0.2, 1.6, 0.07);
  g.fillStyle = c(MIX[1]); g.beginPath(); g.moveTo(1.45, -0.525); g.lineTo(1.9, -0.35); g.lineTo(1.45, -0.175); g.fill();
}, 2.0);

/* -- under the bed: dust bunnies (muted), the sock (the accent, ivory with a lavender cuff) -- */
def('dust', 3.6, 2.2, 90, (Q) => {
  const g = Q.g; shadow(Q, 0.1, 0, 1.7, 0.3, 0.3);
  obj(Q, UN(EL(-0.95, -0.7, 0.75, 0.7), EL(0, -1.1, 1.0, 0.95), EL(1.0, -0.7, 0.7, 0.68), EL(0.1, -0.55, 1.45, 0.55)), 'zone.bedDust', { d: 0.1 });
  g.fillStyle = c('zone.bedDark'); for (const sx of [-0.35, 0.45]){ g.beginPath(); g.arc(sx, -0.85, 0.11, 0, TAU); g.fill(); }
});
def('sock', 4.2, 1.5, 110, (Q) => {
  const g = Q.g; shadow(Q, 0.1, 0, 2.0, 0.25, 0.35);
  const sk = UN(RR(-2.0, -1.2, 1.7, 1.2, 0.34), RR(-1.0, -0.85, 3.0, 0.85, 0.42));
  obj(Q, sk, 'zone.accentBed', { d: 0.12 });
  g.save(); g.clip(sk[0]); g.fillStyle = c('zone.bedDust'); g.fillRect(-2.1, -1.25, 0.5, 1.3); g.fillRect(1.15, -0.9, 0.3, 0.9); g.restore();
}, 2.2);
/* the bed's own things, drawn live (a few fills, and they change size a lot): the blanket's hem, the low slat */
def('fringe', 21.0, 3.0, 1, null, 10.5, 0, true);
def('slat', 21.0, 1.0, 1, null, 10.5, 0, true);
const CEIL = 5.0, TUNNEL = 10;                                            /* under the bed: the ceiling's height (RH) and the half-width of the way */
export { CEIL, TUNNEL };

/* -- the books and the shelf: a piggy bank, a globe and a clock on the shelf, chunky and muted -- */
def('piggy', 5.6, 4.4, 70, (Q) => {
  shadow(Q, 0.2, 0, 2.6, 0.4);
  obj(Q, RR(-1.6, -0.9, 0.9, 0.9, 0.2), 'zone.bookRose', { hi: false }); obj(Q, RR(0.9, -0.9, 0.9, 0.9, 0.2), 'zone.bookRose', { hi: false });
  obj(Q, EL(0, -2.2, 2.5, 1.9), 'zone.bookRose');
  obj(Q, EL(2.45, -2.3, 0.7, 0.55), 'zone.bookRose', { hi: false });
  obj(Q, PG([[0.9, -3.8], [1.5, -4.4], [1.9, -3.7]]), 'zone.bookRose', { hi: false });
  Q.g.fillStyle = c('zone.rugRoof'); Q.g.beginPath(); Q.g.arc(1.4, -2.7, 0.14, 0, TAU); Q.g.fill(); Q.g.fillRect(-0.6, -4.15, 1.0, 0.18);
});
def('globe', 3.8, 5.0, 70, (Q) => {
  shadow(Q, 0.2, 0, 1.8, 0.35);
  obj(Q, RR(-1.1, -0.5, 2.2, 0.5, 0.2), 'zone.rugRoof'); obj(Q, RR(-0.18, -1.9, 0.36, 1.5, 0.1), 'zone.rugRoof', { hi: false });
  obj(Q, EL(0, -3.4, 1.55, 1.55), 'zone.bookBlue');
  obj(Q, UN(EL(-0.5, -3.7, 0.55, 0.45), EL(0.5, -3.0, 0.5, 0.55)), 'zone.bookSage', { hi: false, d: 0.05 });
});
def('clock', 3.0, 4.4, 70, (Q) => {
  shadow(Q, 0.2, 0, 1.5, 0.3);
  obj(Q, RR(-1.3, -4.2, 2.6, 4.2, 0.4), 'zone.bookSand'); obj(Q, EL(0, -2.6, 0.95, 0.95), 'zone.cream', { hi: false });
  Q.g.strokeStyle = c('zone.rugRoof'); Q.g.lineWidth = 0.14; Q.g.lineCap = 'round'; Q.g.beginPath(); Q.g.moveTo(0, -2.6); Q.g.lineTo(0, -3.2); Q.g.moveTo(0, -2.6); Q.g.lineTo(0.45, -2.35); Q.g.stroke();
  obj(Q, EL(-0.7, -0.5, 0.4, 0.4), 'zone.rugRoof', { hi: false }); obj(Q, EL(0.7, -0.5, 0.4, 0.4), 'zone.rugRoof', { hi: false });
});
/* a star of the hanging mobile: the shelf's accent, a deep flat star on a cord (not a catchable: no ink edge, no touch colour) */
def('mstar', 1.2, 1.4, 120, (Q) => { obj(Q, STAR(0, -0.55, 0.52, 0.5), MIX[0], { hw: 0.1, hh: 0.06 }); Q.g.fillStyle = c('zone.cream'); Q.g.fill(STAR(0, -0.55, 0.27, 0.5)[0]); }, 0.6, 0.1, false, 0.1);
/* the bed seen from the foot of the room (the train ride's far side): a post, the blanket hanging in a wavy hem, the dark under it */
def('bed', 22.0, 6.6, 30, (Q) => {
  const g = Q.g, W = 20, top = -5.4, hem = -3.2;
  g.fillStyle = c('zone.bedWall'); g.fillRect(0, hem, W, -hem);
  obj(Q, RR(-0.3, top, W + 0.6, 1.0, 0.3), 'zone.cream');
  const pts = []; for (let i = 0; i <= 40; i++) pts.push([i * W / 40, hem + Math.sin(i * 0.95) * 0.2]);
  const P = new Path2D(); P.moveTo(-0.3, top + 0.7); P.lineTo(W + 0.3, top + 0.7); for (let i = pts.length - 1; i >= 0; i--) P.lineTo(pts[i][0], pts[i][1]); P.closePath();
  obj(Q, [P, { x: 0, y: top + 0.7, w: W, h: hem - top + 0.5 }], 'zone.bookBlue', { hw: 0.05 });
  obj(Q, RR(-1.0, -6.6, 1.3, 6.6, 0.35), 'zone.rugRoof'); obj(Q, RR(W - 0.3, -6.6, 1.3, 6.6, 0.35), 'zone.rugRoof');
}, 1.0);

/* -- the treats: the bright touch colours, the thin ink edge, nothing else wears them. In the dark under the bed they glow (decision 0040) -- */
const SWEETS = ['touch.bubblegum', 'touch.mint', 'touch.lagoon', 'touch.grape', 'touch.skyBlue'];
const starPaint = (glow) => (Q) => {
  const g = Q.g;
  if (glow){ g.fillStyle = c('touch.sunflower'); g.globalAlpha = 0.18; g.beginPath(); g.arc(0, -0.7, 1.15, 0, TAU); g.fill(); g.globalAlpha = 0.28; g.beginPath(); g.arc(0, -0.7, 0.86, 0, TAU); g.fill(); g.globalAlpha = 1; }
  const s = STAR(0, -0.7, 0.62, 0.52); obj(Q, s, 'touch.sunflower', { d: 0.1, hw: 0.1, hh: 0.06 }); edge(Q, s);
};
def('star', 1.6, 1.6, 200, starPaint(false), 0.8, 0.1, false, 0.1);
/* the same star drawn small (a quarter of the pixels), for the far lines of stars on the ride and the float: a scaled big picture costs by the pixel */
def('starsm', 1.6, 1.6, 100, starPaint(false), 0.8, 0.1, false, 0.1);
def('starglow', 2.6, 2.6, 130, starPaint(true), 1.3, 0.1, false, 0.5);
SWEETS.forEach((nm, i) => def('sweet' + i, 1.3, 1.0, 200, (Q) => {
  const body_ = EL(0, -0.5, 0.36, 0.36), w1 = PG([[-0.3, -0.5], [-0.66, -0.76], [-0.66, -0.24]]), w2 = PG([[0.3, -0.5], [0.66, -0.76], [0.66, -0.24]]);
  obj(Q, w1, nm, { hi: false }); obj(Q, w2, nm, { hi: false }); obj(Q, body_, nm, { d: 0.12, hw: 0.14, hh: 0.09 });
  edge(Q, w1, 0.04); edge(Q, w2, 0.04); edge(Q, body_, 0.04);
}, 0.65, 0.1, false, 0.1));

/* the toy box of the finish and the one beside the rug: painted live (a dozen flat fills; it grows a long way). part 'back' (the heap and the far side's inside, behind the runners) or 'front' (the front panel
   and rim, in front of them). Its front is wide enough for four runners; a box of true faces: the front, its right side in the shade, the rim; no top (it is higher than the eye). */
const BW = 5.6, BH = 3.7;
def('boxback', 2 * BW + 2.4, 7.2, 1, (Q) => {
  shadow(Q, 0.6, 0, 7.6, 0.95);
  obj(Q, RR(-BW, -BH - 1.9, 2 * BW, 2.2, 0.3), 'zone.rugSlate', { hi: false, d: 0.01 }); Q.g.fillStyle = ha(c('zone.bedDark'), 0.35); Q.g.fillRect(-BW, -BH - 1.9, 2 * BW, 2.2);
  obj(Q, RR(-BW - 0.1, -BH - 2.1, 2 * BW + 0.2, 0.5, 0.2), 'zone.rugRoof', { hi: false });
  [[-3.9, -4.7, 0.95, 'zone.rugGold'], [-2.7, -5.0, 0.8, 'zone.rugTealLight'], [3.6, -4.9, 0.95, 'zone.curtain'], [-0.4, -5.3, 0.8, 'zone.rugSlate']].forEach(([x, y, r, nm]) => obj(Q, EL(x, y, r, r), nm));
  cube(Q, -4.6, -4.0, 1.5, 'zone.curtain', { yaw: 0.35, roll: -0.1, ch: 'T' }); cube(Q, 2.2, -4.1, 1.5, 'zone.rugTealLight', { yaw: 0.3, roll: 0.08, ch: 'O' });
  obj(Q, EL(-1.6, -5.3, 0.55, 0.55), 'zone.curtain', { hi: false }); obj(Q, EL(-0.5, -5.25, 0.55, 0.55), 'zone.curtain', { hi: false });
}, BW + 1.2, 0, true);
def('boxfront', 2 * BW + 2.4, BH + 0.8, 1, (Q) => {
  const g = Q.g, sd = 1.1;
  face(Q, [[BW, 0], [BW + sd, -0.35], [BW + sd, -BH - 0.35], [BW, -BH]], 'zone.rugSlate', 'shade');                          /* the right side, in the shade */
  obj(Q, RR(-BW, -BH, 2 * BW, BH, 0.28), 'zone.rugSlate', { hw: 0.05 });
  g.fillStyle = c('zone.cream'); for (let i = 0; i < 6; i++) g.fillRect(-BW + 0.4 + i * 1.8, -BH, 0.2, BH);
  face(Q, [[BW + 0.2, -BH - 0.75], [BW + sd + 0.25, -BH - 1.1], [BW + sd + 0.25, -BH - 0.1], [BW + 0.2, 0.2 - BH]], 'zone.rugRoof', 'shade');
  obj(Q, RR(-BW - 0.2, -BH - 0.75, 2 * BW + 0.4, 0.95, 0.25), 'zone.rugRoof', { hw: 0.05 });
  text(Q, 'TOYS', 0, -1.85, 1.65, c('zone.cream')); obj(Q, EL(-3.9, -1.5, 0.55, 0.55), 'zone.rugGold'); obj(Q, EL(3.9, -1.5, 0.55, 0.55), 'zone.curtain');
}, BW + 1.2, 0, true);

/* ---------- the camera ---------- */
/* (tools/tiny-dash-bench.mjs --stages sets window.__probe to time each stage of a frame) */
export const probe = (name) => { if (typeof window !== 'undefined' && window.__probe) window.__probe(name); };
/* hz: where the horizon is (screen heights from the top), feet: where the runners' feet are, up: the camera is this much higher (RH), dx: the whole picture's middle is moved this many pixels
   to the right (four runners: so Cubo's card in the corner stays clear of the leftmost runner's legs) */
export function camera(W, H, { hz: hzF = 0.5, feet = FEET, up = 0, dx = 0 } = {}){
  const rp = RHF * H, hz = hzF * H;
  return { W, H, rp, hz, cx: W / 2 + dx, dx, cam: (feet * H - hz) / rp + up, k: (Z) => D0 / (D0 + Z) };
}
export const sxP = (P, X, k) => P.cx + X * P.rp * k, syP = (P, Y, k) => P.hz + (P.cam - Y) * P.rp * k;
export const floorQuad = (P, x0, x1, z0, z1, y = 0) => { const k0 = P.k(Math.max(z0, -3)), k1 = P.k(Math.max(z1, -3)); return [[sxP(P, x0, k0), syP(P, y, k0)], [sxP(P, x1, k0), syP(P, y, k0)], [sxP(P, x1, k1), syP(P, y, k1)], [sxP(P, x0, k1), syP(P, y, k1)]]; };
/* how far in front of the camera's picture plane the zones that fly a thing past the runners treat Z < 0: the thing zooms off the top of the picture (we run under it) */
export const passZ = (Z) => Z < 0 ? Z * 3.4 : Z;

/* laying a toy down: base middle at world (X, Z), height o.y above the floor; o.s scales, o.flip mirrors, o.alpha fades, o.calm draws its calm version (calmToySprite). Past 52 RH a toy fades in (no haze: only the far silhouettes are hazy). A live toy is painted
   directly (its shapes are in RH, so the canvas is scaled to the toy's size here). */
export function put(c2, P, name, X, Z, o = {}){
  const T = TOYS[name]; if (!T) return;
  const k = P.k(Z); if (!(k > 0)) return;
  const a = (o.alpha == null ? 1 : o.alpha) * (1 - smooth(Z, 57, 65));
  if (a < 0.02) return;
  if (T.live){ if (T.paint) liveToy(c2, P, T, X, Z, o, a); else if (name === 'fringe') hem(c2, P, Z, a); else slatBoard(c2, P, Z, a); probe('toy ' + name); return; }
  const sp = (o.calm && calmToySprite(name)) || toySprite(name); if (!sp) return;
  const f = P.rp * k * (o.s || 1) / sp.u, x = sxP(P, X, k), y = syP(P, o.y || 0, k), w = sp.w * f, h = sp.h * f;
  if (x + w < 0 || x - w > P.W || w > 9000) return;
  const dy = y - sp.oy * f; if (dy > P.H || dy + h < 0) return;
  c2.globalAlpha = a;
  if (o.flip){ c2.save(); c2.translate(x, 0); c2.scale(-1, 1); c2.drawImage(sp.cv, -sp.ox * f, dy, w, h); c2.restore(); }
  else c2.drawImage(sp.cv, x - sp.ox * f, dy, w, h);
  c2.globalAlpha = 1;
  probe('toy ' + name);
}
/* a toy laid straight onto the picture: its base middle at the pixel (x, y), px pixels to a runner height (the bookshelf's face: no perspective) */
export function putXY(c2, name, x, y, px){
  const sp = toySprite(name); if (!sp) return;
  const f = px / sp.u;
  /* (the canvas's width is in its own pixels, x is in the units of the transform it is drawn under: a pixel-ratio scale of 2 or a half-size backdrop would cull the wrong toys) */
  const k = (c2.getTransform && c2.getTransform().a) || 1;
  if (x + sp.w * f < 0 || x - sp.w * f > c2.canvas.width / k) return;
  c2.drawImage(sp.cv, x - sp.ox * f, y - sp.oy * f, sp.w * f, sp.h * f);
}
function liveToy(c2, P, T, X, Z, o, a){
  const k = P.k(Z), f = P.rp * k * (o.s || 1), x = sxP(P, X, k), y = syP(P, o.y || 0, k);
  if (x - T.w * f > P.W || x + T.w * f < 0 || y - (T.h + 1) * f > P.H) return;
  c2.save(); c2.globalAlpha = a; c2.translate(x, y); c2.scale(f, f); T.paint({ g: c2, u: f }); c2.restore();
}

/* ---------- the bed's hem and slat (live) ---------- */
/* the blanket's hem (a Duck moment, one across the whole way): the bed's own blanket hangs down over its front edge, a soft wavy hem with a simple fringe of strands, a sewn stripe above it; the accent (ivory), with
   gaps between the strands to see the daylight through. Z: how far ahead (depth), a: its alpha */
export function hem(c2, P, Z, a = 1){
  const k = P.k(Z); if (!(k > 0) || a < 0.02) return;
  const rp = P.rp * k, X = (x) => sxP(P, x, k), Y = (y) => syP(P, y, k), top = Y(CEIL + 0.6), yh = 3.7, amp = 0.2, base = c('zone.accentBed'), shd = c('zone.accentBed', 'shade');
  const edgeY = (x) => Y(yh + amp * Math.sin(x * 1.25));
  const xa = X(-TUNNEL), xb = X(TUNNEL); if (xb < 0 || xa > P.W) return;
  const cloth = (dx, dy) => { const p = new Path2D(); p.moveTo(xa + dx, top + dy); p.lineTo(xb + dx, top + dy); for (let x = TUNNEL; x >= -TUNNEL; x -= 0.5) p.lineTo(X(x) + dx, edgeY(x) + dy); p.closePath(); return p; };
  c2.globalAlpha = a;
  c2.fillStyle = shd; c2.fill(cloth(0, 0));
  const d = 0.13 * rp; c2.fillStyle = base; c2.fill(cloth(-d, -d * 0.8));
  c2.fillStyle = c('zone.bedDust'); c2.beginPath(); for (let x = TUNNEL; x >= -TUNNEL; x -= 0.5){ const y = edgeY(x) - 0.55 * rp; if (x === TUNNEL) c2.moveTo(X(x) - d, y); else c2.lineTo(X(x) - d, y); } for (let x = -TUNNEL; x <= TUNNEL; x += 0.5) c2.lineTo(X(x) - d, edgeY(x) - 0.38 * rp); c2.closePath(); c2.fill();   /* the sewn stripe */
  /* the fringe: simple strands hanging from the hem, with gaps */
  c2.strokeStyle = base; c2.lineWidth = Math.max(2, 0.11 * rp); c2.lineCap = 'round'; c2.beginPath();
  for (let x = -TUNNEL + 0.4; x < TUNNEL; x += 0.75){ const px = X(x); if (px < -20 || px > P.W + 20) continue; c2.moveTo(px - d, edgeY(x) - d * 0.5); c2.lineTo(px - d, edgeY(x) + 0.8 * rp); }
  c2.stroke();
  c2.globalAlpha = 1;
}
/* a low board across the way (a Duck moment): the accent, hanging at head height: its underside, its face and its shade edge */
export function slatBoard(c2, P, Z, a = 1){
  const k = P.k(Z); if (!(k > 0) || a < 0.02) return;
  c2.globalAlpha = a;
  const x0 = sxP(P, -TUNNEL, k), x1 = sxP(P, TUNNEL, k), ya = syP(P, 2.5, k), yb = syP(P, 1.5, k), kb = P.k(Z + 1.4), yt = syP(P, 2.5, kb);
  c2.fillStyle = c('zone.accentBed', 'light'); c2.beginPath(); addPoly(c2, [[x0, ya], [x1, ya], [sxP(P, TUNNEL, kb), yt], [sxP(P, -TUNNEL, kb), yt]]); c2.fill();
  c2.fillStyle = c('zone.accentBed'); c2.fillRect(x0, ya, x1 - x0, yb - ya);
  c2.fillStyle = c('zone.accentBed', 'shade'); c2.fillRect(x0, yb - (yb - ya) * 0.24, x1 - x0, (yb - ya) * 0.24);
  c2.globalAlpha = 1;
}

/* ---------- baked pictures ---------- */
/* an opaque picture, painted once and kept (a copy of an opaque picture is the cheapest thing a canvas does); the game bakes each a frame during the start */
const BAKED = new Map();
export function bake(key, W, H, paint){
  let cv = BAKED.get(key);
  if (!cv){
    if (typeof document === 'undefined') return null;
    cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext && cv.getContext('2d', { alpha: false }); if (!g) return null;   /* (no 2D canvas, as in the tests' bare document: nothing baked) */
    paint(g); BAKED.set(key, cv);
    while (BAKED.size > 18) BAKED.delete(BAKED.keys().next().value);
  }
  return cv;
}
export const isBaked = (key) => BAKED.has(key);
/* a transparent picture of the given size in the shared sprite cache (the train's wagon, a layer of furniture) */
export const spritePic = (key, W, H, paint) => sprite(key, W, H, paint);

/* ---------- the live pieces on the floor ---------- */
export const RUG_X = 5.6, RUG_END = 56, RUG_START = -3;
export const ROW = 6;                     /* the rug's faint stripes repeat every 6 RH */
/* calm: only faint flat bands across the rug, one every ROW, so the floor still shows speed */
export function rugStripes(c2, P, z){
  const phase = ((z % ROW) + ROW) % ROW, W2 = RUG_X - 0.9, D = 0.5;
  c2.fillStyle = c('zone.rugBand'); c2.beginPath();
  for (let j = Math.floor((-1.5 + phase) / ROW); j <= Math.ceil((RUG_END - 3 + phase) / ROW); j++){
    const Zc = j * ROW - phase; if (Zc + D < -1.5 || Zc > RUG_END - 3) continue;
    addPoly(c2, floorQuad(P, -W2, W2, Math.max(-3, Zc), Math.max(-3, Zc + D)));
  }
  c2.fill();
}
/* the toy train's track across the rug at depth Zt: a flat shadow, sleepers (a face and a top each), two rails */
export function track(c2, P, Zt, x0 = -26, x1 = 26){
  const wood = c('zone.rugRoof'), rail = c('toy.steel');
  const kk = P.k(Math.max(-3, Zt - 1.15)), k2 = P.k(Math.max(-3, Zt + 1.15));
  c2.fillStyle = ha(c('shade.shadow'), 0.2); c2.beginPath(); addPoly(c2, floorQuad(P, x0, x1, Zt - 1.25, Zt + 1.35)); c2.fill();
  const tops = new Path2D(), fronts = new Path2D(), step = 0.95, hgt = 0.2;
  for (let X = Math.ceil(x0 / step) * step; X < x1; X += step){
    const xs0 = sxP(P, X - 0.3, kk), xs1 = sxP(P, X + 0.3, kk); if (xs1 < -40 || xs0 > P.W + 40) continue;
    const ya = syP(P, hgt, kk), yb = syP(P, hgt, k2), yf = syP(P, 0, kk), xa = sxP(P, X - 0.3, k2), xb = sxP(P, X + 0.3, k2);
    tops.moveTo(xs0, ya); tops.lineTo(xs1, ya); tops.lineTo(xb, yb); tops.lineTo(xa, yb); tops.closePath();
    fronts.moveTo(xs0, ya); fronts.lineTo(xs1, ya); fronts.lineTo(xs1, yf); fronts.lineTo(xs0, yf); fronts.closePath();
  }
  c2.fillStyle = c('zone.rugRoof', 'shade'); c2.fill(fronts); c2.fillStyle = wood; c2.fill(tops);
  for (const dz of [-0.62, 0.62]){
    const za = Math.max(-3, Zt + dz - 0.12), zb = Math.max(-3, Zt + dz + 0.12), ka = P.k(za), kb = P.k(zb), yTa = syP(P, 0.5, ka), yTb = syP(P, 0.5, kb), yBa = syP(P, 0.2, ka);
    c2.fillStyle = c('toy.steel', 'shade'); c2.fillRect(sxP(P, x0, ka), yTa, sxP(P, x1, ka) - sxP(P, x0, ka), yBa - yTa);          /* the rail's face */
    c2.fillStyle = rail; c2.fillRect(sxP(P, x0, kb), yTb, sxP(P, x1, kb) - sxP(P, x0, kb), Math.max(1, yTa - yTb) + 0.5);        /* its top */
  }
}
/* a rolling ball (a Jump moment): a painted toy ball or kickball turning as it rolls at us (0234; without the pictures, the accent with a cream band), on a flat shadow. At world (X, Z), radius R, roll angle th */
export function ball(c2, P, X, Z, R, th){
  const k = P.k(Z), x = sxP(P, X, k), r = R * P.rp * k, y = syP(P, R, k), fy = syP(P, 0, k), d = r * 0.14;
  if (!(k > 0) || r < 1) return;
  c2.save(); c2.globalAlpha = 0.24; c2.fillStyle = c('shade.shadow'); c2.beginPath(); c2.ellipse(x + r * 0.28, fy, r * 1.02, r * 0.22, 0, 0, TAU); c2.fill(); c2.restore();
  if (drawPic(c2, Math.round(X) % 2 ? 'toy-ball' : 'kickball', x, y, r * 2, { rot: th })) return;
  c2.save(); c2.beginPath(); c2.arc(x, y, r, 0, TAU); c2.clip();
  c2.fillStyle = c('zone.accentRug', 'shade'); c2.fillRect(x - r, y - r, 2 * r, 2 * r);
  c2.beginPath(); c2.arc(x - d, y - d * 0.8, r, 0, TAU); c2.clip();                       /* (the lit part: the band stays inside it) */
  c2.fillStyle = c('zone.accentRug'); c2.fillRect(x - r, y - r, 2 * r, 2 * r);
  const dl = 0.2; c2.fillStyle = c('zone.cream');
  for (let b = 0; b < 3; b++){ const ph = th + b * TAU / 3; if (Math.cos(ph) > 0.1){ const ya = Math.sin(ph + dl), yb = Math.sin(ph - dl); c2.fillRect(x - r, y - r * ya, 2 * r, r * (ya - yb)); } }
  c2.restore();
  c2.fillStyle = c('zone.accentRug', 'light'); c2.beginPath(); c2.ellipse(x - r * 0.4, y - r * 0.45, r * 0.2, r * 0.12, -0.7, 0, TAU); c2.fill();
}
/* a puddle (a Step moment): a flat blob on the floor in the accent, w across, d deep (RH) */
export function puddle(c2, P, X, Z, w, d){
  const ka = P.k(Math.max(-3, Z - d / 2)), kb = P.k(Math.max(-3, Z + d / 2)), k = P.k(Z), y0 = syP(P, 0, ka), y1 = syP(P, 0, kb), x = sxP(P, X, k), y = (y0 + y1) / 2, rx = w / 2 * P.rp * k, ry = Math.abs(y0 - y1) / 2;
  if (!(k > 0) || ry < 0.5) return;
  c2.fillStyle = c('zone.accentRug', 'shade'); c2.beginPath(); c2.ellipse(x, y, rx, ry, 0, 0, TAU); c2.fill();
  c2.fillStyle = c('zone.accentRug'); c2.beginPath(); c2.ellipse(x - rx * 0.06, y - ry * 0.1, rx * 0.9, ry * 0.82, 0, 0, TAU); c2.fill();
  c2.fillStyle = c('zone.accentRug', 'light'); c2.beginPath(); c2.ellipse(x - rx * 0.38, y - ry * 0.3, rx * 0.2, ry * 0.12, -0.15, 0, TAU); c2.fill();
}

/* ---------- the runners ---------- */
/* a flat contact shadow under a runner: one tone, one soft alpha, a little bigger than the avatar's own so the runner sits on the floor */
export function groundShadow(c2, P, X, Z, a = 1, scale = 1){
  const k = P.k(Z), rp = P.rp * k * scale, x = sxP(P, X, k), fy = syP(P, 0, k);
  c2.globalAlpha = 0.3 * a; c2.fillStyle = c('shade.shadow'); c2.beginPath(); c2.ellipse(x + rp * 0.1, fy, rp * 0.5, rp * 0.1, 0, 0, TAU); c2.fill(); c2.globalAlpha = 1;
}
/* a runner: its shadow on the floor, then the avatar (toolbox/avatar-art.js: the stomp from behind, the same as the game). X across, Z ahead, air = how high off the floor (RH), scale */
export function runner(c2, P, X, Z, look, t, pose = 'run', air = 0, scale = 1){
  const k = P.k(Z), rp = P.rp * k, x = sxP(P, X, k), y = syP(P, air, k);
  groundShadow(c2, P, X, Z, 1, scale);
  body(c2, x, y, rp * scale / 0.875, look, t, pose === 'run' ? 'stomp' : pose, { back: true });
}
/* a runner turning over as they fly, or leaning over (the train): the avatar from behind is cut once into a small sprite (the paper cut keeps it) and the sprite is turned and scaled with a plain drawImage: turning
   the canvas under the figure itself would make every frame a new, slow cut (10 ms a runner). pivot: where it turns, as a share of its height up from the feet (0.45 mid-body, 0 the feet). */
export function tumbler(c2, P, X, Z, air, rot, look, t, { scale = 1, pose = 'hop', pivot = 0.45, rp = null, qrot = 0 } = {}){
  const k = P.k(Z), S0 = (rp || P.rp) * scale / 0.875, size = Math.ceil(S0 * (pivot > 0.2 ? 1.5 : 1.4)), x = sxP(P, X, k), y = syP(P, air, k);
  if (qrot){
    /* leaning about the feet (the train's riders): the lean is cut into the picture in steps of qrot radians (a few tilts, each made once), so laying it down is a plain copy; a turned copy costs 1 ms a runner */
    const rq = Math.round(rot / qrot) * qrot, w2 = Math.ceil(S0 * 1.7), h2 = Math.ceil(S0 * 1.5), by = Math.round(h2 * 0.92);
    const sp = sprite('td-tq|' + JSON.stringify(look) + '|' + pose + '|' + Math.round(t * 12) % 12 + '|' + Math.round(S0) + '|' + Math.round(rq * 1000), w2, h2, (g) => { g.translate(w2 / 2, by); g.rotate(rq); body(g, 0, 0, S0, look, t, pose, { back: true }); });
    if (sp){ c2.drawImage(sp, x - w2 / 2 * k, y - by * k, w2 * k, h2 * k); return; }
  }
  const spr = sprite('td-tumbler|' + JSON.stringify(look) + '|' + pose + '|' + Math.round(t * 12) % 12 + '|' + Math.round(S0), size, size, (g) => { body(g, size / 2, size * (pivot > 0.2 ? 0.82 : 0.9), S0, look, t, pose, { back: true }); });
  c2.save(); c2.translate(x, y - S0 * pivot * k); c2.rotate(rot); c2.translate(0, S0 * pivot * k);
  if (spr) c2.drawImage(spr, -size / 2 * k, -size * (pivot > 0.2 ? 0.82 : 0.9) * k, size * k, size * k);
  else body(c2, 0, 0, S0 * k, look, t, pose, { back: true });
  c2.restore();
}

/* Everything above as one object, for a game that draws the playroom with the whole toolkit (Tiny Dash: `Playroom as A`); the kit exports it (0140: a
   game's code in its own folder, the art shared). */
/* Everything above as one object, for a game that draws the playroom with the whole toolkit (Tiny Dash: `Playroom as A`); the kit exports it (0140: a
   game's code in its own folder, the art shared). */
export const Playroom = { BZ, CEIL, D0, EL, EYE, FEET, LANE, PG, RHF, ROW, RR, RUG_END, RUG_START, RUG_X, SPEED, STAR, TAU, TOYS, TOY_NAMES, TUNNEL, UN, addPoly, bake, ball, bridge, c, camera, clamp, cube, edge, face, floorQuad, footprint, groundShadow, ha, hem, isBaked, lanesFor, lerp, mix, obj, passZ, probe, puddle, put, putXY, rugStripes, runner, shadow, slatBoard, smooth, spritePic, stackOf, sxP, syP, text, toySprite, calmToySprite, calmOver, track, tumbler, warmToy };
