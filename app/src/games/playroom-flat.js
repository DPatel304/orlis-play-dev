/* Tiny Dash's playroom in the FLAT look: three zones (rug race, block city, under the bed) drawn by the five style rules of decision 0041, for the owner to compare with the painted look before the
   whole round is converted (a mockup: the game, the route, the detectors and playroom-art.js / playroom-zones.js are untouched; docs/tiny-dash/playroom/flat/ has the stills and the comparison).

   THE RULES, as drawn here
     1. Flat fills. Every object is one palette colour, one shade tone on its lower right, one soft highlight on its upper left (`obj`: `assets.color(name)`, `(name, 'shade')`, `(name, 'light')`). No gradient inside
        an object, no grain, no texture. Gradients only in the big background layers (the wall wash, the floor's fade to the horizon). Haze only in the farthest layer (the far silhouettes of block city), and lightly.
     2. Fewer, bigger, chunkier. Three big toys a lap at the rug's sides (the painted look has seven), five towers in block city (not a wall of lettered blocks), one tunnel under the bed with two dust bunnies and a sock.
     3. A colour plan for each zone, in the `zone` group of assets/palette.js: two or three calm hues and neutrals, and ONE accent colour.
     4. Priority by colour: scenery is muted; the thing to deal with (a ball, a leaning tower, a fallen block, the sock, the bed's fringe and slat) is the zone's accent and nothing else is; catchables are the bright `touch`
        colours and nothing else is; the runners (their own paper cut, unchanged) are the boldest things; the floor under them is a calm mid-value.
     5. The thin ink edge only on catchables (the runners keep theirs). Never on scenery.
     6. Value structure: light wall / mid floor / dark under the bed, runners and obstacles standing out in greyscale too (docs/tiny-dash/playroom/flat/greyscale-check.jpg).

   HOW IT IS USED (the same shape as playroom-zones.js, so the round can be converted zone by zone): stageFlat(c, W, H, kind, S) paints a zone's world under the runners and hands back the stage
   { P, push(z, draw), after(fn), run(c) } exactly as the painted stages do; momentsFlat(st, c, P, game, kind) lays the zone's moments (the ball, the towers, the fringe, the treats) in it from the game's own
   obstacle list; the game or the look page adds the runners at z = 0. kind: 'rug' | 'city' | 'bed' (kindOf(zoneId) says which a zone is). S = { n (runners), z (how far the zone's world has gone, RH), t, tau, u }.

   Cost: rooms are opaque baked pictures copied 1:1; toys are sprites in the shared draw cache (no haze twins, no dim twins: a flat toy has nothing to blur); the rug's stripes, the bed's slats, the fringe and the ball are
   a few flat fills a frame. No Math.random, no images, no outside files: shapes and palette names only. */
import { sprite } from '../ui/draw-cache.js';
import * as A from './playroom-art.js';

const { c, ha, smooth, clamp, camera, sxP, syP, floorQuad, addPoly, TAU, RR, EL, PG, STAR, probe } = A;
export const kindOf = (zoneId) => ({ start: 'rug', rug: 'rug', bridge: 'rug', city: 'city', bed: 'bed' })[zoneId] || null;
/* four runners: the whole picture's middle moves right so Cubo's card stays clear of the leftmost runner (the same as playroom-zones.js) */
const dxFor = (n, W = 1920) => n >= 4 ? 70 * W / 1920 : 0;
const wallYOf = (P) => P.hz + P.cam * P.rp * P.k(70);
const CEIL = 5.0, TUNNEL = 10;                       /* under the bed: the ceiling's height (RH) and the half-width of the way */

/* ---------- flat shapes ---------- */
/* a union of shapes (one object made of several pieces: a sock, a dust bunny) */
const UN = (...shps) => { const p = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [q, b] of shps){ p.addPath(q); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); } return [p, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }]; };
/* the flat object: its palette colour, its shade tone as a hard crescent on the lower right, its highlight as one soft patch on the upper left. o.d: the shade's thickness (a share of the smaller side); o.hi false: no highlight */
export function obj(Q, shp, name, o = {}){
  const g = Q.g, b = shp[1], d = (o.d == null ? 0.11 : o.d) * Math.min(b.w, b.h);
  g.save(); g.clip(shp[0]);
  g.fillStyle = c(name, 'shade'); g.fillRect(b.x - 0.05, b.y - 0.05, b.w + 0.1, b.h + 0.1);
  g.translate(-d, -d * 0.8); g.fillStyle = c(name); g.fill(shp[0]); g.translate(d, d * 0.8);
  if (o.hi !== false){ g.fillStyle = c(name, 'light'); g.beginPath(); g.ellipse(b.x + b.w * 0.28, b.y + b.h * 0.26, b.w * (o.hw || 0.12), b.h * (o.hh || 0.07), -0.6, 0, TAU); g.fill(); }
  g.restore();
}
/* the thin ink edge (catchables only) */
const edge = (Q, shp, w = 0.05) => { const g = Q.g; g.strokeStyle = c('shade.ink'); g.lineWidth = w; g.lineJoin = 'round'; g.stroke(shp[0]); };
/* a flat contact shadow (one tone, one soft alpha; it falls to the right, the light is upper left) */
const shadow = (Q, cx, cy, rx, ry, a = 0.22) => { const g = Q.g; g.save(); g.globalAlpha = a; g.fillStyle = c('shade.shadow'); g.beginPath(); g.ellipse(cx + rx * 0.14, cy, rx, ry, 0, 0, TAU); g.fill(); g.restore(); };
/* a chunky block seen face-on with a little of its right side and its top: the face is the colour, the side the shade, the top the light; one soft highlight on the face; a letter if asked (in the light tone) */
function block(Q, cx, y0, s, name, ch, hi = true){
  const g = Q.g, e = s * 0.14, t = s * 0.1, x0 = cx - s / 2, x1 = cx + s / 2;
  const front = RR(x0, y0 - s, s, s, s * 0.04);
  g.fillStyle = c(name); g.fill(front[0]);
  g.fillStyle = c(name, 'shade'); g.beginPath(); g.moveTo(x1, y0); g.lineTo(x1 + e, y0 - t); g.lineTo(x1 + e, y0 - s - t); g.lineTo(x1, y0 - s); g.closePath(); g.fill();
  g.fillStyle = c(name, 'light'); g.beginPath(); g.moveTo(x0, y0 - s); g.lineTo(x1, y0 - s); g.lineTo(x1 + e, y0 - s - t); g.lineTo(x0 + e, y0 - s - t); g.closePath(); g.fill();
  if (hi){ g.fillStyle = c(name, 'light'); g.beginPath(); g.ellipse(x0 + s * 0.2, y0 - s * 0.8, s * 0.08, s * 0.045, -0.6, 0, TAU); g.fill(); }
  if (ch) A.text(Q, ch, cx, y0 - s * 0.5, s * 0.62, c(name, 'light'));
}

/* ---------- the toys: [width RH, height RH, pixels per RH, paint(Q), left extent] with the origin at the middle of the base; y up is negative ---------- */
const TOYS = {};
const def = (name, w, h, u, paint, l, px) => { TOYS[name] = { w, h, u, paint, l, px }; };
const PADX = 0.9, PADY = 0.3, BELOW = 0.9;                  /* room round a toy's picture: the sides and top, and under the base for its flat contact shadow */
function toySprite(name){
  const T = TOYS[name], u = T.u, px = T.px == null ? PADX : T.px, w = Math.ceil((T.w + 2 * px) * u), h = Math.ceil((T.h + PADY + BELOW) * u);
  const ox = Math.round(((T.l == null ? T.w / 2 : T.l) + px) * u), oy = Math.round((T.h + PADY) * u);
  const cv = sprite(`pf|${name}|${u}`, w, h, (g) => { g.save(); g.translate(ox, oy); g.scale(u, u); T.paint({ g, u }); g.restore(); });
  return cv && { cv, ox, oy, u, w, h };
}
export const FLAT_TOY_NAMES = () => Object.keys(TOYS);

/* -- rug race: a teddy, a stacking-ring tower, the dollhouse (teal, cream, warm wood; nothing coral) -- */
def('teddy', 10.4, 10.8, 56, (Q) => {
  const g = Q.g, T = 'toy.teddy';
  shadow(Q, 0.2, 0, 4.9, 0.7);
  obj(Q, EL(-2.35, -0.95, 1.6, 1.05), T, { hi: false }); obj(Q, EL(2.35, -0.95, 1.6, 1.05), T, { hi: false });
  obj(Q, EL(0, -3.4, 3.1, 3.2), T, { hi: false });
  obj(Q, EL(-3.2, -4.3, 1.0, 1.9, 0.4), T, { hi: false }); obj(Q, EL(3.2, -4.3, 1.0, 1.9, -0.4), T, { hi: false });
  obj(Q, EL(-2.05, -9.35, 1.05, 1.05), 'toy.teddyDeep', { hi: false }); obj(Q, EL(2.05, -9.35, 1.05, 1.05), 'toy.teddyDeep', { hi: false });
  obj(Q, EL(0, -7.3, 2.75, 2.45), T);
  obj(Q, EL(0, -6.6, 1.3, 0.98), 'toy.cream');
  g.fillStyle = c('fur.charcoal'); g.beginPath(); g.ellipse(0, -6.95, 0.5, 0.33, 0, 0, TAU); g.fill();
  for (const sx of [-1, 1]){ g.beginPath(); g.arc(sx * 1.0, -7.7, 0.26, 0, TAU); g.fill(); }
});
def('rings', 5.0, 8.8, 60, (Q) => {
  shadow(Q, 0.1, 0, 2.7, 0.45);
  obj(Q, RR(-2.5, -0.7, 5.0, 0.7, 0.3), 'zone.rugWood');
  obj(Q, RR(-0.3, -8.2, 0.6, 7.6, 0.25), 'zone.rugWood', { hi: false });
  const cols = ['zone.rugTealLight', 'zone.cream', 'zone.rugWoodFar', 'zone.rugTealLight', 'zone.cream'];
  for (let i = 0; i < 5; i++){ const w = 4.4 - i * 0.7; obj(Q, RR(-w / 2, -0.7 - 1.1 * (i + 1), w, 1.1, 0.5), cols[i]); }
  obj(Q, EL(0, -6.7, 0.55, 0.55), 'zone.rugWood');
});
def('dollhouse', 9.4, 9.8, 56, (Q) => {
  shadow(Q, 0.2, 0, 4.7, 0.6);
  obj(Q, RR(1.6, -9.8, 1.0, 2.6, 0.12), 'zone.rugWood', { hi: false });
  obj(Q, RR(-3.9, -5.6, 7.8, 5.6, 0.2), 'zone.cream');
  obj(Q, PG([[-4.7, -5.4], [0, -9.5], [4.7, -5.4]]), 'zone.rugRoof', { hw: 0.1, hh: 0.05 });
  obj(Q, RR(-0.85, -3.1, 1.7, 3.1, 0.25), 'zone.rugTealLight');
  obj(Q, RR(-3.1, -4.9, 1.7, 1.7, 0.15), 'zone.rugSky'); obj(Q, RR(1.4, -4.9, 1.7, 1.7, 0.15), 'zone.rugSky');
});

/* -- block city: five tall towers of big chunky blocks, two cool hues and wood; a letter on only a few faces -- */
const TOWERS = [
  { n: 4, cols: ['zone.cityBlue', 'zone.cityWood', 'zone.cityBlue', 'zone.cityBlue'], ch: { 1: 'A' } },
  { n: 5, cols: ['zone.cityLilac', 'zone.cityLilac', 'zone.cityWood', 'zone.cityLilac', 'zone.cityLilac'], ch: {} },
  { n: 3, cols: ['zone.cityWood', 'zone.cityBlue', 'zone.cityBlue'], ch: { 0: 'B' } },
  { n: 5, cols: ['zone.cityBlue', 'zone.cityBlue', 'zone.cityLilac', 'zone.cityWood', 'zone.cityLilac'], ch: {} },
  { n: 4, cols: ['zone.cityLilac', 'zone.cityWood', 'zone.cityLilac', 'zone.cityLilac'], ch: { 2: 'C' } }
];
const TS = 2.8;
TOWERS.forEach((T, v) => def('tower' + v, TS * 1.3, T.n * TS + 0.4, 56, (Q) => {
  shadow(Q, 0.2, 0, TS * 0.7, 0.45, 0.2);
  const off = [0, 0.07, -0.06, 0.05, -0.04];
  for (let i = 0; i < T.n; i++) block(Q, off[i % 5] * TS, -i * TS, TS, T.cols[i], T.ch[i], i === T.n - 1);
}, TS * 0.65, 0.55));
/* the stack a runner leans round (the accent) and the fallen block (the accent) */
def('stack', 1.4, 3.4, 120, (Q) => { shadow(Q, 0.1, 0, 0.9, 0.2, 0.2); for (let i = 0; i < 3; i++) block(Q, (i % 2 ? 0.03 : -0.02), -i * 1.05, 1.05, 'zone.accentCity', null, i === 2); }, 0.7, 0.35);
def('fallen', 2.6, 1.3, 120, (Q) => { shadow(Q, 0.1, 0, 1.5, 0.22, 0.2); obj(Q, RR(-1.1, -1.0, 2.2, 1.0, 0.16), 'zone.accentCity', { d: 0.12 }); }, 1.3);
def('crayon', 4.0, 0.9, 120, (Q) => { shadow(Q, 0.1, 0, 1.9, 0.2, 0.2); obj(Q, UN(RR(-1.9, -0.7, 3.0, 0.7, 0.14), PG([[1.0, -0.7], [1.9, -0.35], [1.0, 0]])), 'zone.accentRug', { d: 0.14 }); }, 2.0);

/* -- under the bed: dust bunnies (muted), the sock (the accent) -- */
def('dust', 3.6, 2.2, 90, (Q) => {
  const g = Q.g; shadow(Q, 0.1, 0, 1.7, 0.3, 0.22);
  obj(Q, UN(EL(-0.95, -0.7, 0.75, 0.7), EL(0, -1.1, 1.0, 0.95), EL(1.0, -0.7, 0.7, 0.68), EL(0.1, -0.55, 1.45, 0.55)), 'zone.bedDust', { d: 0.1 });
  g.fillStyle = c('zone.bedDark'); for (const sx of [-0.35, 0.45]){ g.beginPath(); g.arc(sx, -0.85, 0.11, 0, TAU); g.fill(); }
});
def('sock', 4.2, 1.4, 110, (Q) => { shadow(Q, 0.1, 0, 2.0, 0.25, 0.25); obj(Q, UN(RR(-2.0, -1.2, 1.7, 1.2, 0.34), RR(-1.0, -0.85, 3.0, 0.85, 0.42)), 'zone.accentBed', { d: 0.12 }); }, 2.2);

/* -- the treats: the bright touch colours, the thin ink edge, nothing else wears them. In the dark under the bed they glow (decision 0040) -- */
const SWEETS = ['touch.bubblegum', 'touch.mint', 'touch.lagoon', 'touch.grape', 'touch.skyBlue'];
const starPaint = (glow) => (Q) => {
  const g = Q.g;
  if (glow){ g.fillStyle = c('touch.sunflower'); g.globalAlpha = 0.18; g.beginPath(); g.arc(0, -0.7, 1.15, 0, TAU); g.fill(); g.globalAlpha = 0.28; g.beginPath(); g.arc(0, -0.7, 0.86, 0, TAU); g.fill(); g.globalAlpha = 1; }
  const s = STAR(0, -0.7, 0.62, 0.52); obj(Q, s, 'touch.sunflower', { d: 0.1, hw: 0.1, hh: 0.06 }); edge(Q, s);
};
def('star', 1.6, 1.6, 200, starPaint(false), 0.8);
def('starglow', 2.6, 2.6, 130, starPaint(true), 1.3);
SWEETS.forEach((nm, i) => def('sweet' + i, 1.3, 1.0, 200, (Q) => {
  const body = EL(0, -0.5, 0.36, 0.36), w1 = PG([[-0.3, -0.5], [-0.66, -0.76], [-0.66, -0.24]]), w2 = PG([[0.3, -0.5], [0.66, -0.76], [0.66, -0.24]]);
  obj(Q, w1, nm, { hi: false }); obj(Q, w2, nm, { hi: false }); obj(Q, body, nm, { d: 0.12, hw: 0.14, hh: 0.09 });
  edge(Q, w1, 0.04); edge(Q, w2, 0.04); edge(Q, body, 0.04);
}, 0.65));

/* a toy laid down at world (X, Z), its base o.y RH above the floor; o.s scales, o.alpha fades. Past 52 RH a toy fades in (no haze: only the far silhouettes are hazy). */
export function put(c2, P, name, X, Z, o = {}){
  const sp = toySprite(name); if (!sp) return;
  const k = P.k(Z); if (!(k > 0)) return;
  const f = P.rp * k * (o.s || 1) / sp.u, x = sxP(P, X, k), y = syP(P, o.y || 0, k), w = sp.w * f, h = sp.h * f;
  if (x + w < 0 || x - w > P.W || w > 9000) return;
  const dy = y - sp.oy * f; if (dy > P.H || dy + h < 0) return;
  const a = (o.alpha == null ? 1 : o.alpha) * (1 - smooth(Z, 57, 65));
  if (a < 0.02) return;
  c2.globalAlpha = a; c2.drawImage(sp.cv, x - sp.ox * f, dy, w, h); c2.globalAlpha = 1;
  probe('toy ' + name);
}

/* ---------- the baked rooms ---------- */
const keyOf = (kind, W, H, dx) => `flat|${kind}|${W}x${H}|${dx}`;
/* the floor shared by the rug race and block city: warm wood fading toward the horizon (the floor's one gradient), the rug (a cream edge, a calm teal field), one lighter shape of window light */
function paintFloor(g, W, H, P, wallY, light){
  const fl = g.createLinearGradient(0, wallY, 0, H); fl.addColorStop(0, c('zone.rugWoodFar')); fl.addColorStop(0.45, c('zone.rugWood')); fl.addColorStop(1, c('zone.rugWood'));
  g.fillStyle = fl; g.fillRect(0, wallY, W, H - wallY);
  g.fillStyle = c('zone.cream'); g.beginPath(); addPoly(g, floorQuad(P, -A.RUG_X, A.RUG_X, A.RUG_START, A.RUG_END)); g.fill();
  g.fillStyle = c('zone.rugTeal'); g.beginPath(); addPoly(g, floorQuad(P, -A.RUG_X + 0.5, A.RUG_X - 0.5, A.RUG_START, A.RUG_END)); g.fill();
  if (light){ g.globalAlpha = 0.26; g.fillStyle = c('zone.rugLight'); g.beginPath(); addPoly(g, [[sxP(P, -11, P.k(4)), syP(P, 0, P.k(4))], [sxP(P, -3.2, P.k(4)), syP(P, 0, P.k(4))], [sxP(P, 3.6, P.k(34)), syP(P, 0, P.k(34))], [sxP(P, -4.8, P.k(34)), syP(P, 0, P.k(34))]]); g.fill(); g.globalAlpha = 1; }
}
/* the one band of haze (the farthest layer): the wall's foot melts into the floor's far edge, lightly */
function paintHaze(g, W, wallY, hex){ const hz = g.createLinearGradient(0, wallY - 70, 0, wallY + 130); hz.addColorStop(0, ha(hex, 0)); hz.addColorStop(0.4, ha(hex, 0.55)); hz.addColorStop(1, ha(hex, 0)); g.fillStyle = hz; g.fillRect(0, wallY - 70, W, 200); }
function paintRugRoom(g, W, H, P){
  const wallY = wallYOf(P);
  { const gr = g.createLinearGradient(0, 0, 0, wallY); gr.addColorStop(0, c('zone.rugWall')); gr.addColorStop(1, c('zone.rugWallLow')); g.fillStyle = gr; g.fillRect(0, 0, W, wallY); }
  /* the window: a flat pale pane, a cream cross, a sill (the light on the floor is its flat lighter shape) */
  const wx = 130, wy = 170, ww = 440, wh = 300, fr = c('zone.cream');
  g.fillStyle = c('zone.rugSky'); g.fillRect(wx, wy, ww, wh);
  g.fillStyle = fr; g.fillRect(wx - 14, wy - 14, ww + 28, 14); g.fillRect(wx - 14, wy + wh, ww + 28, 16); g.fillRect(wx - 14, wy - 14, 14, wh + 30); g.fillRect(wx + ww, wy - 14, 14, wh + 30); g.fillRect(wx + ww / 2 - 7, wy, 14, wh); g.fillRect(wx, wy + wh / 2 - 7, ww, 14);
  g.fillStyle = c('zone.rugBoard'); g.fillRect(0, wallY - 24, W, 24);
  paintFloor(g, W, H, P, wallY, true);
  paintHaze(g, W, wallY, c('zone.rugWallLow'));
}
function paintCityRoom(g, W, H, P){
  const wallY = wallYOf(P);
  { const gr = g.createLinearGradient(0, 0, 0, wallY); gr.addColorStop(0, c('zone.citySky')); gr.addColorStop(1, c('zone.cityCream')); g.fillStyle = gr; g.fillRect(0, 0, W, wallY); }
  /* the far skyline: eight flat silhouettes, the farthest layer (hazy by being pale) */
  g.fillStyle = c('zone.cityFar');
  [[60, 110, 170], [290, 90, 240], [500, 120, 140], [750, 100, 270], [1010, 130, 190], [1270, 95, 230], [1490, 115, 150], [1750, 110, 205]].forEach(([x, w, h]) => { g.beginPath(); g.roundRect(x, wallY - 20 - h, w, h + 20, 6); g.fill(); });
  g.fillStyle = c('zone.rugBoard'); g.fillRect(0, wallY - 24, W, 24);
  paintFloor(g, W, H, P, wallY, false);
  paintHaze(g, W, wallY, c('zone.cityCream'));
}
function paintBedRoom(g, W, H, P){
  const wallY = wallYOf(P), k0 = P.k(-3), k1 = P.k(68), X = (x, k) => sxP(P, x, k), Y = (y, k) => syP(P, y, k);
  g.fillStyle = c('zone.bedDark'); g.fillRect(0, 0, W, H);
  /* the bed's two skirts hanging down at the sides: the tunnel's walls */
  g.fillStyle = c('zone.bedWall');
  for (const sx of [-1, 1]){ g.beginPath(); addPoly(g, [[X(sx * TUNNEL, k0), Y(CEIL, k0)], [X(sx * TUNNEL, k1), Y(CEIL, k1)], [X(sx * TUNNEL, k1), Y(0, k1)], [X(sx * TUNNEL, k0), Y(0, k0)]]); g.fill(); }
  /* the floor: one gradient, a calm mid blue-violet that warms toward the daylight */
  { const fl = g.createLinearGradient(0, Y(0, k1), 0, H); fl.addColorStop(0, c('zone.bedFloorFar')); fl.addColorStop(0.35, c('zone.bedFloor')); fl.addColorStop(1, c('zone.bedFloor')); g.fillStyle = fl; g.beginPath(); addPoly(g, floorQuad(P, -TUNNEL, TUNNEL, -3, 68)); g.fill(); }
  /* the doorway of daylight at the far end, and its flat pool on the floor */
  { const xa = X(-TUNNEL, k1), xb = X(TUNNEL, k1), ya = Y(CEIL, k1), yb = Y(0, k1);
    g.fillStyle = c('zone.bedGlow'); g.fillRect(xa, ya, xb - xa, (yb - ya) * 0.72); g.fillStyle = c('zone.bedSpill'); g.fillRect(xa, ya + (yb - ya) * 0.72, xb - xa, (yb - ya) * 0.28);
    g.globalAlpha = 0.42; g.fillStyle = c('zone.bedSpill'); g.beginPath(); addPoly(g, [[xa, yb], [xb, yb], [X(5, P.k(22)), Y(0, P.k(22))], [X(-5, P.k(22)), Y(0, P.k(22))]]); g.fill(); g.globalAlpha = 1; }
  /* the bed's frame: two long rails along the ceiling's edges (their underside and inner face), leading the eye to the light */
  for (const sx of [-1, 1]){
    g.fillStyle = c('zone.bedFrame'); g.beginPath(); addPoly(g, floorQuad(P, sx * TUNNEL, sx * (TUNNEL - 1.3), -3, 68, CEIL)); g.fill();
    g.fillStyle = c('zone.bedFrame', 'shade'); g.beginPath(); const xi = sx * (TUNNEL - 1.3); addPoly(g, [[X(xi, k0), Y(CEIL, k0)], [X(xi, k1), Y(CEIL, k1)], [X(xi, k1), Y(CEIL - 0.9, k1)], [X(xi, k0), Y(CEIL - 0.9, k0)]]); g.fill();
  }
}
function roomPic(kind, W, H, dx){
  return A.bake(keyOf(kind, W, H, dx), W, H, (g) => { const P = camera(W, H, { dx }); (kind === 'rug' ? paintRugRoom : kind === 'city' ? paintCityRoom : paintBedRoom)(g, W, H, P); });
}

/* ---------- the stage ---------- */
function newStage(c2, P, W, H){
  const items = [], after = [];
  return { P, W, H, items, push(z, draw){ items.push({ z, draw }); }, after(fn){ after.push(fn); },
    run(c3 = c2){ probe('world'); items.sort((a, b) => b.z - a.z); for (const it of items) it.draw(); probe('items and runners'); for (const fn of after) fn(c3); probe('overlays'); } };
}
/* a lap of toys: [toy, X, S, options] repeating every LAP RH of the world, with the variant number of the lap (so towers differ), the ones that are 58 RH ahead to just behind the camera */
function lap(st, c2, P, list, LAP, z, vary){
  for (let i = 0; i < list.length; i++){
    const [name, X, S0, o] = list[i];
    for (let k = Math.ceil((z - 3 - S0) / LAP); S0 + k * LAP - z <= 62; k++){
      const rel = S0 + k * LAP - z, nm = vary ? vary(name, i, k) : name;
      st.push(rel, () => put(c2, P, nm, X, rel, o));
    }
  }
}
/* rug stripes: faint flat bands across the rug, one every 6 RH, to show the speed */
function stripes(c2, P, z){
  const row = A.ROW, ph = ((z % row) + row) % row, W2 = A.RUG_X - 0.9;
  c2.fillStyle = c('zone.rugBand'); c2.beginPath();
  for (let j = Math.floor((-1.5 + ph) / row); j <= Math.ceil((A.RUG_END - 3 + ph) / row); j++){ const Zc = j * row - ph; if (Zc + 0.5 < -1.5 || Zc > A.RUG_END - 3) continue; addPoly(c2, floorQuad(P, -W2, W2, Math.max(-3, Zc), Math.max(-3, Zc + 0.5))); }
  c2.fill();
}
/* the bed's slats overhead: flat boards across the ceiling between the rails, a face toward us and an underside, going over us */
function slats(c2, P, z){
  const per = 7, ph = ((z % per) + per) % per, hw = TUNNEL - 1.3, face = c('zone.bedSlat', 'shade'), under = c('zone.bedSlat');
  for (let Zs = 64 - ph; Zs > 1.2; Zs -= per){
    const k = P.k(Zs), ya = syP(P, CEIL, k), yb = syP(P, CEIL - 0.7, k);
    c2.fillStyle = under; c2.beginPath(); addPoly(c2, floorQuad(P, -hw, hw, Zs, Zs + 1.3, CEIL)); c2.fill();
    c2.fillStyle = face; c2.fillRect(sxP(P, -hw, k), ya, sxP(P, hw, k) - sxP(P, -hw, k), Math.max(1, yb - ya));
  }
}

/* stageFlat(c, W, H, kind, S): the zone's world, flat, under the runners */
export function stageFlat(c2, W, H, kind, S){
  const dx = dxFor(S.n, W), P = camera(W, H, { dx }), z = S.z, st = newStage(c2, P, W, H);
  const pic = roomPic(kind, W, H, dx); if (pic) c2.drawImage(pic, 0, 0);
  probe('room copy');
  if (kind === 'rug'){
    stripes(c2, P, z); probe('rug stripes');
    lap(st, c2, P, [['teddy', -11.5, 33], ['dollhouse', 12.8, 30], ['rings', -6.9, 52]], 60, z);
  } else if (kind === 'city'){
    stripes(c2, P, z); probe('rug stripes');
    /* five towers on show at a time, alternating sides, in a different mix each time round */
    lap(st, c2, P, [['tower', -9.2, 6], ['tower', 9.6, 19], ['tower', -7.6, 32], ['tower', 8.4, 45], ['tower', -10.6, 58]], 65, z, (_, i, k) => 'tower' + ((((i * 2 + k * 3) % 5) + 5) % 5));
  } else {
    slats(c2, P, z); probe('slats');
    lap(st, c2, P, [['dust', -7.4, 12, { s: 1.3 }], ['dust', 7.0, 36, { s: 1.5 }]], 54, z);
  }
  return st;
}

/* ---------- the moments (from the game's own obstacle list) ---------- */
/* a rolling ball: the accent, a cream band turning over it as it rolls at us, a flat shadow */
export function ball(c2, P, X, Z, R, th){
  const k = P.k(Z), x = sxP(P, X, k), r = R * P.rp * k, y = syP(P, R, k), fy = syP(P, 0, k), d = r * 0.14;
  c2.save(); c2.globalAlpha = 0.24; c2.fillStyle = c('shade.shadow'); c2.beginPath(); c2.ellipse(x + r * 0.28, fy, r * 1.02, r * 0.22, 0, 0, TAU); c2.fill(); c2.restore();
  c2.save(); c2.beginPath(); c2.arc(x, y, r, 0, TAU); c2.clip();
  c2.fillStyle = c('zone.accentRug', 'shade'); c2.fillRect(x - r, y - r, 2 * r, 2 * r);
  c2.beginPath(); c2.arc(x - d, y - d * 0.8, r, 0, TAU); c2.clip();                       /* (the lit part: the band and the base stay inside it) */
  c2.fillStyle = c('zone.accentRug'); c2.fillRect(x - r, y - r, 2 * r, 2 * r);
  const dl = 0.2; c2.fillStyle = c('zone.cream');
  for (let b = 0; b < 3; b++){ const ph = th + b * TAU / 3; if (Math.cos(ph) > 0.1){ const ya = Math.sin(ph + dl), yb = Math.sin(ph - dl); c2.fillRect(x - r, y - r * ya, 2 * r, r * (ya - yb)); } }
  c2.restore();
  c2.fillStyle = c('zone.accentRug', 'light'); c2.beginPath(); c2.ellipse(x - r * 0.4, y - r * 0.45, r * 0.2, r * 0.12, -0.7, 0, TAU); c2.fill();
}
/* a puddle (a Step moment): a flat blob on the floor in the accent */
function puddle(c2, P, X, Z, w, d){
  const ka = P.k(Math.max(-3, Z - d / 2)), kb = P.k(Math.max(-3, Z + d / 2)), k = P.k(Z), y0 = syP(P, 0, ka), y1 = syP(P, 0, kb), x = sxP(P, X, k), y = (y0 + y1) / 2, rx = w / 2 * P.rp * k, ry = Math.abs(y0 - y1) / 2;
  if (!(k > 0) || ry < 0.5) return;
  c2.fillStyle = c('zone.accentRug', 'shade'); c2.beginPath(); c2.ellipse(x, y, rx, ry, 0, 0, TAU); c2.fill();
  c2.fillStyle = c('zone.accentRug'); c2.beginPath(); c2.ellipse(x - rx * 0.06, y - ry * 0.1, rx * 0.9, ry * 0.82, 0, 0, TAU); c2.fill();
  c2.fillStyle = c('zone.accentRug', 'light'); c2.beginPath(); c2.ellipse(x - rx * 0.38, y - ry * 0.3, rx * 0.2, ry * 0.12, -0.15, 0, TAU); c2.fill();
}
/* the bed's blanket fringe (a Duck moment, one across the whole way): the blanket's hem hanging from the ceiling, and cords with a round bobble each, with big gaps to see the daylight through; all the accent */
function fringe(c2, P, Z, a = 1){
  const k = P.k(Z); if (!(k > 0) || a < 0.02) return;
  const hemTop = syP(P, CEIL, k), hemBot = syP(P, 4.3, k), base = c('zone.accentBed'), shd = c('zone.accentBed', 'shade'), lit = c('zone.accentBed', 'light'), rp = P.rp * k;
  const xa = sxP(P, -TUNNEL, k), xb = sxP(P, TUNNEL, k), r = 0.5 * rp, cw = 0.24 * rp, yb = syP(P, 1.8, k);
  c2.globalAlpha = a;
  c2.fillStyle = base; c2.fillRect(xa, hemTop, xb - xa, hemBot - hemTop);
  c2.fillStyle = shd; c2.fillRect(xa, hemBot - (hemBot - hemTop) * 0.16, xb - xa, (hemBot - hemTop) * 0.16);
  for (let i = -5; i <= 5; i++){
    const x = sxP(P, i * 2.1, k); if (x + r < 0 || x - r > P.W) continue;
    c2.fillStyle = base; c2.fillRect(x - cw / 2, hemBot, cw, yb - hemBot);
    c2.fillStyle = shd; c2.beginPath(); c2.arc(x, yb, r, 0, TAU); c2.fill();
    c2.fillStyle = base; c2.beginPath(); c2.arc(x - r * 0.1, yb - r * 0.08, r * 0.9, 0, TAU); c2.fill();
    c2.fillStyle = lit; c2.beginPath(); c2.ellipse(x - r * 0.38, yb - r * 0.4, r * 0.2, r * 0.12, -0.6, 0, TAU); c2.fill();
  }
  c2.globalAlpha = 1;
}
/* a low board across the way (a Duck moment): the accent, hanging at head height */
function slatMoment(c2, P, Z, a = 1){
  const k = P.k(Z); if (!(k > 0) || a < 0.02) return;
  c2.globalAlpha = a;
  const x0 = sxP(P, -TUNNEL, k), x1 = sxP(P, TUNNEL, k), ya = syP(P, 2.5, k), yb = syP(P, 1.5, k), yt = syP(P, 2.5, P.k(Z + 1.4));
  c2.fillStyle = c('zone.accentBed', 'light'); c2.beginPath(); addPoly(c2, [[x0, ya], [x1, ya], [sxP(P, TUNNEL, P.k(Z + 1.4)), yt], [sxP(P, -TUNNEL, P.k(Z + 1.4)), yt]]); c2.fill();
  c2.fillStyle = c('zone.accentBed'); c2.fillRect(x0, ya, x1 - x0, yb - ya);
  c2.fillStyle = c('zone.accentBed', 'shade'); c2.fillRect(x0, yb - (yb - ya) * 0.22, x1 - x0, (yb - ya) * 0.22);
  c2.globalAlpha = 1;
}

/* momentsFlat(st, c, P, G, kind): what is on the way in this zone, from the game's obstacle list (G: the game, or anything with obs, zone, t, players, _dtA(o, i), _ghost(i)). */
export function momentsFlat(st, c2, P, G, kind){
  const z = G.zone, n = G.players, t = G.t, v = z.dist / (z.t1 - z.t0), dark = kind === 'bed';
  for (const o of G.obs){
    if (o.zone !== z.id) continue;
    if (o.handle === 'duck'){
      const rel = G._dtA(o, o.who[0]) * v; if (rel > 80 || rel < -3.2) continue;
      const Zp = A.passZ(rel);
      const fa = 1 - smooth(rel, 24, 44);
      st.push(rel, () => (o.k === 'fringe' ? fringe(c2, P, Zp, fa) : slatMoment(c2, P, Zp, fa)));
      continue;
    }
    for (const i of o.who){
      if (i >= n) continue;
      const s = o.s[i]; if (s === 2 || s === 5 || s === 4) continue;
      const d = G._dtA(o, i), rel = d * v; if (rel > 90 || rel < -3) continue;
      const a = G._ghost(i) ? 0.45 : 1, X = o.x;
      st.push(rel, () => {
        if (o.k === 'ball') ball(c2, P, X, rel, o.width / 2, -rel * 1.3 / (o.width / 2));
        else if (o.k === 'crayon') put(c2, P, 'crayon', X, rel, { s: Math.max(o.width, 2.2) / 3.2, alpha: a });
        else if (o.k === 'fallen') put(c2, P, 'fallen', X, rel, { s: Math.max(o.width, 1.8) / 2.2, alpha: a });
        else if (o.k === 'sock') put(c2, P, 'sock', X, rel, { s: Math.max(o.width, 2.2) / 3.6, alpha: a });
        else if (o.k === 'paint') puddle(c2, P, X, rel, o.width, 1.7);
        else if (o.k === 'tower') put(c2, P, 'stack', X, rel, { alpha: a, s: 1 });
        else if ((o.k === 'sweet' || o.k === 'star') && rel > -1){
          const f = clamp(d / 1.4, 0, 1.4), up = Math.min(1.0 + (z.id === 'city' ? 5.2 : 3.0) * f * f, kind === 'city' ? 6.2 : 4.4) + 0.07 * Math.sin(t * 4 + i);
          if (o.k === 'star') put(c2, P, dark ? 'starglow' : 'star', X, rel, { y: up - 0.8, alpha: a, s: dark ? 1.2 : 1.5 });
          else put(c2, P, 'sweet' + (Math.round(o.at * 7) + i) % 5, X, rel, { y: up - 0.5, alpha: a, s: 1.6 });
        }
      });
    }
  }
}

/* make a zone's room and toys ready now (the game would do it a piece a frame during the start) */
export function warmFlat(kind, W, H, n){
  const dx = dxFor(n, W), names = kind === 'rug' ? ['teddy', 'rings', 'dollhouse', 'crayon', 'star', 'sweet0', 'sweet1', 'sweet2', 'sweet3', 'sweet4']
    : kind === 'city' ? ['tower0', 'tower1', 'tower2', 'tower3', 'tower4', 'stack', 'fallen', 'star', 'sweet0', 'sweet1', 'sweet2', 'sweet3', 'sweet4'] : ['dust', 'sock', 'starglow'];
  return [() => roomPic(kind, W, H, dx), ...names.map(nm => () => toySprite(nm))];
}
