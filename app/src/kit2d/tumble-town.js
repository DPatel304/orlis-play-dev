/* Tumble Town's art (LABS; docs/tumble-town/README.md): a candy town on tumble day, seen from high behind the child. A long chocolate road runs from the crane at
   the bottom of the picture to a junction far away, where the candy town stands: gingerbread houses with icing and gumdrop windows, layer-cake towers with a cherry
   on top, candy-cane spires, chocolate blocks, mint and lemon sweet shops, wafer towers, lollipop trees and gumdrops along the road. Nobody is in the town. A small
   3D painter projects the buildings (boxes and roofs) with one camera that sits far back while the child powers up (rolling forward with the crane as they run)
   and swoops down over the junction for the tumble.
   2D kit rules: palette colours by name; never a player colour on a building (object colours, earth, room and zone tones, shade); a thin ink edge on the buildings
   (the touchables) and none on the scenery; the sun upper left (the left walls lit, the right walls shaded). Windows are batched into one path per wall so a town
   costs a few hundred fills a frame; the still town (nothing moving, the far camera) is baked once per layout. */
import { color, alpha } from '../games/assets/palette.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
export const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- the camera ---------- */
/* far: behind the crane, the whole long road and the city at its end; near: high over the junction, for the tumble. k blends them (0 far, 1 near). */
export const FAR = { x: 0, y: 75, z: -10, pitch: 0.2, f: 1050, cy: 0.5 };
export const NEAR = { x: 0, y: 130, z: 175, pitch: 0.5, f: 1050, cy: 0.42 };
export function camera(W, H, k = 0, dolly = 0){
  const e = k * k * (3 - 2 * k), s = H / 1080, o = {};
  for (const key of ['x', 'y', 'z', 'pitch', 'f', 'cy']) o[key] = lerp(FAR[key], NEAR[key], e);
  o.z += dolly * (1 - e);   /* (the crane rolling forward down the road: the far view goes with it) */
  return { ...o, f: o.f * s, cx: W / 2, cyPx: H * o.cy, cp: Math.cos(o.pitch), sp: Math.sin(o.pitch), k };
}
export function project(C, x, y, z){
  const dx = x - C.x, dy = y - C.y, dz = z - C.z, yc = dy * C.cp + dz * C.sp, zc = dz * C.cp - dy * C.sp;
  return [C.cx + C.f * dx / zc, C.cyPx - C.f * yc / zc, zc];
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp3 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const ID = (p) => p;

/* a path of quads (or triangles) in the world, projected; false if any corner is behind the camera */
function pathOf(c, C, pts){
  let first = true;
  for (const p of pts){ const s = project(C, p[0], p[1], p[2]); if (s[2] < 1) return false; if (first){ c.moveTo(s[0], s[1]); first = false; } else c.lineTo(s[0], s[1]); }
  c.closePath(); return true;
}
function fillPoly(c, C, pts, fill, edge){
  c.beginPath(); if (!pathOf(c, C, pts)) return;
  c.fillStyle = fill; c.fill();
  if (edge){ const z = project(C, pts[0][0], pts[0][1], pts[0][2])[2]; c.strokeStyle = alpha('shade.ink', 0.55); c.lineWidth = clamp(C.f * 0.18 / z, 0.6, 2.2); c.lineJoin = 'round'; c.stroke(); }
}

/* ---------- rotations: a building toppling about a base edge, a chunk tumbling ---------- */
export function rotX(q, a){ const C = Math.cos(a), S = Math.sin(a); return (p) => { const y = p[1] - q[1], z = p[2] - q[2]; return [p[0], q[1] + y * C - z * S, q[2] + y * S + z * C]; }; }
export function rotZ(q, a){ const C = Math.cos(a), S = Math.sin(a); return (p) => { const x = p[0] - q[0], y = p[1] - q[1]; return [q[0] + x * C - y * S, q[1] + x * S + y * C, p[2]]; }; }
export function rotY(q, a){ const C = Math.cos(a), S = Math.sin(a); return (p) => { const x = p[0] - q[0], z = p[2] - q[2]; return [q[0] + x * C + z * S, p[1], q[2] - x * S + z * C]; }; }

/* ---------- the looks: candy buildings in the bright palette (never a player colour) ---------- */
export const LOOKS = {
  ginger: { base: 'earth.clay', win: 'thing.teal', frame: 'earth.snow', floor: 5, bay: 4.5, icing: true },
  gingerRed: { base: 'earth.clay', win: 'thing.scarlet', frame: 'earth.snow', floor: 5, bay: 4.5, icing: true, ground: true, awning: 'thing.teal' },
  cake: { style: 'cake', base: 'zone.cream', jam: 'zone.bookRose', floor: 7, icing: true },
  cakeChoc: { style: 'cake', base: 'thing.cocoa', jam: 'zone.cream', floor: 7, icing: true },
  cane: { style: 'stripes', base: 'earth.snow', stripe: 'thing.scarlet', bay: 3 },
  mint: { style: 'stripes', base: 'thing.teal', stripe: 'earth.snow', bay: 3.5, icing: true },
  choc: { style: 'bar', base: 'thing.cocoa', floor: 5, bay: 5 },
  peach: { base: 'earth.peach', win: 'thing.orange', frame: 'earth.snow', floor: 4.5, bay: 4.5, ground: true, awning: 'thing.scarlet' },
  wafer: { style: 'wafer', base: 'earth.sand', floor: 3, bay: 3 },
  berry: { base: 'dusk.rose', win: 'earth.snow', floor: 5, bay: 4, icing: true },
  gold: { style: 'cake', base: 'ui.gold', jam: 'earth.snow', floor: 6, icing: true },
  plain: { base: 'earth.snow' }, wood: { base: 'room.wood' }, iron: { base: 'shade.mid' }, legs: { base: 'thing.cocoa' }, red: { base: 'thing.scarlet' }
};
const FACES = { front: [0, 1, 3, 2], right: [1, 5, 7, 3], left: [4, 0, 2, 6], back: [5, 4, 6, 7], top: [2, 3, 7, 6] };
/* one box: its walls shaded by the sun, windows painted on (batched) */
export function box(c, C, x0, y0, z0, x1, y1, z1, lk, T = ID, windows = true){
  const V = []; for (let k = 0; k < 8; k++) V.push(T([k & 1 ? x1 : x0, k & 2 ? y1 : y0, k & 4 ? z1 : z0]));
  const ctr = T([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]), cam = [C.x, C.y, C.z];
  for (const name in FACES){
    const q = FACES[name].map(i => V[i]), fc = lerp3(lerp3(q[0], q[1], 0.5), lerp3(q[3], q[2], 0.5), 0.5);
    let n = cross(sub(q[1], q[0]), sub(q[3], q[0])); if (dot(n, sub(fc, ctr)) < 0) n = n.map(v => -v);
    if (dot(n, sub(cam, fc)) <= 0) continue;
    const tone = name === 'top' ? 'light' : name === 'right' || name === 'back' ? 'shade' : null;
    fillPoly(c, C, q, tone ? color(lk.base, tone) : color(lk.base), true);
    if (windows && name !== 'top' && (lk.win || lk.style)) facade(c, C, q, name, lk, name === 'front' || name === 'back' ? Math.abs(x1 - x0) : Math.abs(z1 - z0), Math.abs(y1 - y0));
  }
}
/* the windows of one wall q = [bottom-left, bottom-right, top-right, top-left], each pattern one path */
function facade(c, C, q, name, lk, wide, wh){
  const at = (u, v) => lerp3(lerp3(q[0], q[1], u), lerp3(q[3], q[2], u), v);
  const quad = (u0, v0, u1, v1) => pathOf(c, C, [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]);
  const shade = name === 'right' || name === 'back', win = color(lk.win, shade ? 'shade' : null), light = color(lk.base, 'light');
  const floors = Math.max(1, Math.floor(wh / (lk.floor || 5))), cols = Math.max(1, Math.round(wide / (lk.bay || 4.5))), v0 = lk.ground ? 1 : 0;
  /* far away a wall is a few pixels: one tint is enough */
  const zc = project(C, q[0][0], q[0][1], q[0][2])[2], px = C.f * wide / zc;
  if (px < 18){ const tint = lk.win || lk.stripe || lk.jam; if (tint){ c.beginPath(); quad(0.1, 0.05, 0.9, 0.95); c.fillStyle = alpha(tint, 0.45); c.fill(); } if (lk.icing){ c.beginPath(); quad(0, 0.9, 1, 1); c.fillStyle = color('earth.snow'); c.fill(); } return; }
  /* the icing along the top of the wall: a white band with drips (every candy building that has it) */
  const icing = () => { if (!lk.icing) return; c.beginPath(); quad(0, 0.93, 1, 1); const n = Math.max(2, Math.round(wide / 3)); for (let j = 0; j < n; j++){ const u = (j + 0.5) / n, dv = (j % 3 === 0 ? 0.14 : j % 2 ? 0.08 : 0.11) * Math.min(1, 30 / wh); quad(u - 0.35 / n, 0.93 - dv, u + 0.35 / n, 0.94); } c.fillStyle = color('earth.snow', shade ? 'shade' : null); c.fill(); };
  if (lk.style === 'cake'){ c.beginPath(); for (let r = 1; r < floors; r += 1) quad(0, r / floors - 0.05 / floors * 2, 1, r / floors + 0.05 / floors * 2); c.fillStyle = color(lk.jam, shade ? 'shade' : null); c.fill(); icing(); return; }
  if (lk.style === 'stripes'){ c.beginPath(); for (let j = 0; j < cols; j++) quad((j + 0.5) / cols, 0, (j + 0.85) / cols, lk.icing ? 0.93 : 1); c.fillStyle = color(lk.stripe, shade ? 'shade' : null); c.fill(); icing(); return; }
  if (lk.style === 'bar'){ c.beginPath(); for (let r = 0; r < floors; r++) for (let j = 0; j < cols; j++) quad((j + 0.1) / cols, (r + 0.1) / floors, (j + 0.9) / cols, (r + 0.9) / floors); c.fillStyle = color(lk.base, shade ? null : 'light'); c.fill(); return; }
  if (lk.style === 'wafer'){ c.beginPath(); for (let r = 1; r < floors; r++) quad(0, r / floors - 0.012, 1, r / floors + 0.012); for (let j = 1; j < cols; j++) quad(j / cols - 0.01, 0, j / cols + 0.01, 1); c.fillStyle = color('room.woodLight', shade ? 'shade' : null); c.fill(); return; }
  if (lk.style === 'glass'){
    c.beginPath(); quad(0.04, 0.02, 0.96, 0.98); c.fillStyle = win; c.fill();
    c.beginPath(); for (let j = 1; j < cols; j++){ const u = j / cols; quad(u - 0.006, 0.02, u + 0.006, 0.98); } for (let r = 1; r < floors; r += 2){ const v = r / floors; quad(0.04, v - 0.004, 0.96, v + 0.004); } c.fillStyle = light; c.fill();
    if (!shade){ c.beginPath(); pathOf(c, C, [at(0.15, 0.55), at(0.3, 0.55), at(0.6, 0.98), at(0.45, 0.98)]); c.fillStyle = alpha('earth.snow', 0.28); c.fill(); }
    return;
  }
  if (lk.style === 'bands'){ c.beginPath(); for (let r = v0; r < floors; r++) quad(0.05, (r + 0.15) / floors, 0.95, (r + 0.62) / floors); c.fillStyle = win; c.fill(); return; }
  const top = lk.style === 'tall' ? 0.85 : 0.72;
  if (lk.frame){ c.beginPath(); for (let r = v0; r < floors; r++) for (let j = 0; j < cols; j++) quad((j + 0.24) / cols - 0.02, (r + 0.2) / floors - 0.012, (j + 0.76) / cols + 0.02, (r + top) / floors + 0.012); c.fillStyle = color(lk.frame); c.fill(); }
  c.beginPath(); for (let r = v0; r < floors; r++) for (let j = 0; j < cols; j++) quad((j + 0.24) / cols, (r + 0.2) / floors, (j + 0.76) / cols, (r + top) / floors); c.fillStyle = win; c.fill();
  if (lk.balcony){ c.beginPath(); for (let r = v0; r < floors; r++) for (let j = 0; j < cols; j++) quad((j + 0.2) / cols, (r + 0.18) / floors, (j + 0.8) / cols, (r + 0.38) / floors); c.fillStyle = color(lk.balcony, shade ? 'shade' : null); c.fill(); }
  if (lk.ground){
    c.beginPath(); quad(0.08, 0.02 / floors, 0.92, 0.7 / floors); c.fillStyle = color('sky.low', shade ? 'shade' : null); c.fill();
    c.beginPath(); quad(0.04, 0.72 / floors, 0.96, 0.95 / floors); c.fillStyle = color(lk.awning || 'thing.scarlet'); c.fill();
  }
  icing();
}
export function pyramid(c, C, x0, y0, z0, x1, z1, h, col, T = ID){
  const a = T([x0, y0, z0]), b = T([x1, y0, z0]), d = T([x1, y0, z1]), e = T([x0, y0, z1]), top = T([(x0 + x1) / 2, y0 + h, (z0 + z1) / 2]);
  const cam = [C.x, C.y, C.z], ctr = T([(x0 + x1) / 2, y0 + h / 3, (z0 + z1) / 2]);
  for (const [p, q, tone] of [[a, b, null], [b, d, 'shade'], [d, e, 'shade'], [e, a, 'light']]){
    const fc = lerp3(lerp3(p, q, 0.5), top, 0.33); let n = cross(sub(q, p), sub(top, p)); if (dot(n, sub(fc, ctr)) < 0) n = n.map(v => -v);
    if (dot(n, sub(cam, fc)) > 0) fillPoly(c, C, [p, q, top], color(col, tone), true);
  }
}
/* one building: a body, setback tiers, and something on the roof (a cherry on icing, a candy-cane spire, a lollipop, a gumdrop, an icing peak, a gold star);
   the Candy Castle (castle: true) has four candy-cane towers at its corners */
export function building(c, C, b, T = ID){
  const { x, z, w, d, h, look, tiers = [], roof = 'gumdrop' } = b, lk = LOOKS[look];
  const tower = (tx, tz) => { box(c, C, tx - 4, 0, tz - 4, tx + 4, h * 1.35, tz + 4, LOOKS.cane, T); caneSpire(c, C, tx - 4.6, h * 1.35, tz - 4.6, tx + 4.6, tz + 4.6, 16, T); };
  const corners = b.castle ? [[x, z + d], [x + w, z + d], [x, z], [x + w, z]] : [];
  /* (the far towers first, the near ones after the body: the painter's order) */
  for (const [tx, tz] of corners.slice(0, 2)) tower(tx, tz);
  box(c, C, x, 0, z, x + w, h, z + d, lk, T);
  let X0 = x, X1 = x + w, Z0 = z, Z1 = z + d, Y = h;
  for (const [inset, th, tl] of tiers){ X0 += inset; X1 -= inset; Z0 += inset; Z1 -= inset; box(c, C, X0, Y, Z0, X1, Y + th, Z1, LOOKS[tl || look], T); Y += th; }
  const mx = (X0 + X1) / 2, mz = (Z0 + Z1) / 2, rw = X1 - X0;
  if (roof === 'cherry'){ pyramid(c, C, X0 + rw * 0.2, Y, Z0 + rw * 0.2, X1 - rw * 0.2, Z1 - rw * 0.2, rw * 0.22, 'earth.snow', T); gumball(c, C, T([mx, Y + rw * 0.22 + 2, mz]), 2.6, 'thing.scarlet'); }
  else if (roof === 'cane') caneSpire(c, C, X0, Y, Z0, X1, Z1, rw * 1.3, T);
  else if (roof === 'lolly'){ box(c, C, mx - 0.35, Y, mz - 0.35, mx + 0.35, Y + 9, mz + 0.35, LOOKS.plain, T, false); lolly(c, C, T([mx, Y + 12, mz]), 4.2, b.k); }
  else if (roof === 'gumdrop') pyramid(c, C, X0 + 1, Y, Z0 + 1, X1 - 1, Z1 - 1, rw * 0.35, ['thing.orange', 'thing.teal', 'thing.scarlet'][b.k % 3], T);
  else if (roof === 'icing') pyramid(c, C, X0 - 0.5, Y, Z0 - 0.5, X1 + 0.5, Z1 + 0.5, rw * 0.45, 'earth.snow', T);
  else if (roof === 'star'){ const p = T([mx, Y + 6, mz]), s = project(C, p[0], p[1], p[2]); if (s[2] > 1) star(c, s[0], s[1], C.f * 4.5 / s[2], color('ui.gold')); }
  for (const [tx, tz] of corners.slice(2)) tower(tx, tz);
}
/* a candy-cane spire: striped rings tapering to a point */
function caneSpire(c, C, x0, y0, z0, x1, z1, h, T = ID){
  const n = 4, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, hw = (x1 - x0) / 2, hd = (z1 - z0) / 2;
  for (let j = 0; j < n; j++){ const u0 = j / (n + 1), u1 = (j + 1) / (n + 1), k0 = 1 - u0, k1 = 1 - u1;
    box(c, C, mx - hw * (k0 + k1) / 2, y0 + h * u0, mz - hd * (k0 + k1) / 2, mx + hw * (k0 + k1) / 2, y0 + h * u1, mz + hd * (k0 + k1) / 2, j % 2 ? LOOKS.plain : LOOKS.red, T, false); }
  const k = 1 - n / (n + 1); pyramid(c, C, mx - hw * k, y0 + h * n / (n + 1), mz - hd * k, mx + hw * k, mz + hd * k, h / (n + 1), 'thing.scarlet', T);
}
/* a round sweet at a world point (a cherry, a gumball) */
function gumball(c, C, p, r, col){ const s = project(C, p[0], p[1], p[2]); if (s[2] < 1) return; const R = C.f * r / s[2]; c.fillStyle = color(col); c.beginPath(); c.arc(s[0], s[1], R, 0, 7); c.fill(); c.strokeStyle = alpha('shade.ink', 0.55); c.lineWidth = clamp(R * 0.12, 0.6, 2); c.stroke(); c.fillStyle = alpha('earth.snow', 0.6); c.beginPath(); c.arc(s[0] - R * 0.35, s[1] - R * 0.35, R * 0.3, 0, 7); c.fill(); }
/* a lollipop disc, facing the camera, with a swirl */
function lolly(c, C, p, r, k = 0){
  const s = project(C, p[0], p[1], p[2]); if (s[2] < 1) return; const R = C.f * r / s[2], cols = ['thing.scarlet', 'thing.teal', 'thing.orange'];
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(s[0], s[1], R, 0, 7); c.fill();
  c.strokeStyle = color(cols[k % 3]); c.lineWidth = Math.max(1, R * 0.28); c.lineCap = 'round'; c.beginPath();
  for (let a = 0; a < 4 * Math.PI; a += 0.3){ const rr = R * 0.85 * a / (4 * Math.PI); c.lineTo(s[0] + Math.cos(a) * rr, s[1] + Math.sin(a) * rr); } c.stroke();
  if (R > 3){ c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = clamp(R * 0.08, 0.6, 2); c.beginPath(); c.arc(s[0], s[1], R, 0, 7); c.stroke(); }
}
export function star(c, x, y, r, fill){ c.fillStyle = fill; c.beginPath(); for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, R = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } c.closePath(); c.fill(); }

/* ---------- the city: footprints round the junction, each shot's buildings drawn from them ---------- */
/* The footprints (world units: a walking pace is about a metre... the road is 24 wide): a row facing the road's end (where the ball arrives), a block on each side
   before the junction, taller towers behind. `row` says which: 'front' | 'left' | 'right' | 'back'. */
export const FOOTPRINTS = [
  { x: -64, z: 334, w: 20, d: 18, row: 'front' }, { x: -42, z: 332, w: 16, d: 16, row: 'front' }, { x: -24, z: 334, w: 22, d: 18, row: 'front' },
  { x: 0, z: 333, w: 18, d: 18, row: 'front' }, { x: 20, z: 334, w: 20, d: 18, row: 'front' }, { x: 42, z: 333, w: 18, d: 18, row: 'front' }, { x: 62, z: 335, w: 22, d: 18, row: 'front' },
  { x: -40, z: 262, w: 22, d: 30, row: 'left' }, { x: -42, z: 226, w: 24, d: 30, row: 'left' }, { x: -70, z: 250, w: 24, d: 40, row: 'left' },
  { x: 18, z: 262, w: 20, d: 30, row: 'right' }, { x: 18, z: 228, w: 24, d: 30, row: 'right' }, { x: 44, z: 240, w: 26, d: 48, row: 'right' },
  { x: -100, z: 380, w: 26, d: 26, row: 'back' }, { x: -58, z: 375, w: 24, d: 24, row: 'back' }, { x: -20, z: 385, w: 28, d: 28, row: 'back' }, { x: 24, z: 380, w: 24, d: 24, row: 'back' },
  { x: 62, z: 378, w: 26, d: 26, row: 'back' }, { x: 104, z: 372, w: 24, d: 24, row: 'back' }, { x: -140, z: 340, w: 26, d: 30, row: 'front' }, { x: 100, z: 336, w: 26, d: 26, row: 'front' },
  { x: -112, z: 300, w: 22, d: 26, row: 'left' }, { x: 92, z: 286, w: 24, d: 26, row: 'right' }
];
const KINDS = {
  low: [['gingerRed', 'icing'], ['ginger', 'gumdrop'], ['peach', 'lolly'], ['choc', 'gumdrop'], ['ginger', 'cherry'], ['peach', 'icing'], ['berry', 'lolly']],
  mid: [['cake', 'cherry', [[3, 10, 'cake']]], ['cakeChoc', 'cherry', [[3, 10, 'cakeChoc']]], ['mint', 'gumdrop', [[3, 10]]], ['wafer', 'icing'], ['cane', 'cane'], ['berry', 'cherry', [[3, 8]]], ['choc', 'lolly']],
  tall: [['cake', 'cherry', [[4, 20, 'berry'], [4, 14, 'cake']]], ['cane', 'cane', [[3, 18]]], ['wafer', 'icing', [[3, 16, 'choc']]], ['mint', 'cane', [[3, 14, 'cane']]], ['cakeChoc', 'cherry', [[4, 18, 'cake'], [3, 12, 'berry']]], ['cane', 'cane']]
};
/* a town for one shot: every footprint gets a building (its look, height and roof from the seed); `gold` puts one golden cupcake in the front row or a side block;
   `tower` puts the finale's Candy Castle in the middle of the front row */
export function makeCity(seed, { gold = false, tower = false } = {}){
  const r = rng(seed * 7919 + 13), pick = (a) => a[Math.floor(r() * a.length) % a.length];
  const city = FOOTPRINTS.map((f, k) => {
    const band = f.row === 'back' ? 'tall' : f.row === 'front' ? (r() < 0.45 ? 'mid' : 'low') : (r() < 0.5 ? 'mid' : 'low');
    const [look, roof, tiers] = pick(KINDS[band]);
    const h = band === 'tall' ? 80 + r() * 50 : band === 'mid' ? 36 + r() * 30 : 20 + r() * 18;
    return { k, ...f, look, roof, tiers: tiers || [], h: Math.round(h), tough: band === 'tall' ? 0.45 : band === 'mid' ? 0.3 : 0.2 };
  });
  if (gold){
    const cand = city.filter(b => b.row === 'front' && Math.abs(b.x + b.w / 2) < 45);
    const g = cand[Math.floor(r() * cand.length) % cand.length]; g.look = 'gold'; g.roof = 'cherry'; g.tiers = [[2, 8, 'plain']]; g.h = 28 + Math.round(r() * 8); g.gold = true;
  }
  if (tower){ const m = city.find(b => b.x === 0 && b.row === 'front'); Object.assign(m, { x: -20, z: 336, w: 40, d: 34, h: 70, look: 'cake', tiers: [[6, 34, 'berry'], [5, 26, 'gold']], roof: 'star', tower: true, castle: true, tough: 0.2 });
    for (const b of city) if (b !== m && b.row === 'front' && b.x + b.w > -24 && b.x < 24) b.gone = true; }
  return city.filter(b => !b.gone);
}
export const centreOf = (b) => [b.x + b.w / 2, b.z + b.d / 2];
/* the topple of a building: about its far edge (falling away, +z), its near edge (-z), or a side edge (falling left or right); a = how far over (0..~1.5) */
export function toppleT(b, dir, a){
  if (!a) return ID;
  if (dir === 'z+') return rotX([0, 0, b.z + b.d], a);
  if (dir === 'z-') return rotX([0, 0, b.z], -a);
  if (dir === 'x-') return rotZ([b.x, 0, 0], a);
  return rotZ([b.x + b.w, 0, 0], -a);
}
const grow = (u) => (u >= 1 ? 1 : u <= 0 ? 0.001 : 1 + Math.sin(u * Math.PI * 1.5) * (1 - u) * 0.25 - (1 - u) * (1 - u) * (1 - u));
/* the whole city, far to near: state(b) gives { dir, a, rise } for each building (rise 0..1 while a new block springs up) */
export function drawCity(c, C, city, state = () => null){
  const list = city.map(b => ({ b, s: state(b) || {} })).filter(o => o.s.rise !== 0);
  const dist = (b) => Math.hypot(b.x + b.w / 2 - C.x, b.z + b.d / 2 - C.z);
  list.sort((p, q) => dist(q.b) - dist(p.b));
  for (const { b, s } of list){
    let T = toppleT(b, s.dir, s.a || 0);
    if (s.rise != null && s.rise < 1){ const g = grow(s.rise), T0 = T; T = (p) => T0([p[0], p[1] * g, p[2]]); }
    if (s.wobble){ const T1 = T, a = s.wobble; T = (p) => rotZ([b.x + b.w / 2, 0, 0], a)(T1(p)); }
    building(c, C, b, T);
  }
}

/* ---------- the ground: lawn, the long road (the run-up), the junction and its crossing, pavements, a far skyline, trees and cones ---------- */
export function ground(c, C, W, H, dusk = 0){
  const hz = project(C, 0, 0, 5000)[1];
  const g = c.createLinearGradient(0, 0, 0, Math.max(1, hz));
  g.addColorStop(0, dusk > 0.5 ? color('dusk.deep') : color('sky.high')); g.addColorStop(0.7, dusk > 0.5 ? color('dusk.rose') : color('sky.mid')); g.addColorStop(1, dusk > 0.5 ? color('sky.sunGlow') : color('sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, hz + 2);
  if (dusk <= 0.5){ const sun = c.createRadialGradient(W * 0.1, H * 0.08, 0, W * 0.1, H * 0.08, H * 0.3); sun.addColorStop(0, alpha('sky.sunGlow', 0.9)); sun.addColorStop(1, alpha('sky.sun', 0)); c.fillStyle = sun; c.fillRect(0, 0, W, Math.max(1, hz)); }
  /* far away: soft candy hills (round humps, ice-cream colours) */
  const r = rng(9);
  for (const [col, k] of [[dusk > 0.5 ? 'dusk.high' : 'zone.bookRose', 1], [dusk > 0.5 ? 'dusk.rose' : 'zone.bookSage', 0.6]]){
    c.fillStyle = alpha(col, 0.95); c.beginPath(); c.moveTo(0, hz + 2);
    for (let x = -W * 0.05; x < W * 1.1;){ const w = H * (0.12 + r() * 0.16), h = H * (0.03 + r() * 0.05) * k; c.quadraticCurveTo(x + w / 2, hz - h * 2, x + w, hz); x += w; }
    c.lineTo(W, hz + 2); c.closePath(); c.fill();
  }
  c.fillStyle = color(dusk > 0.5 ? 'meadow.fresh' : 'zone.rugTeal'); c.fillRect(0, hz, W, H - hz);
  fillPoly(c, C, [[-400, 0, 200], [400, 0, 200], [400, 0, 900], [-400, 0, 900]], color('zone.cream'), false);
  const z0 = C.z + 4, road = color('thing.cocoa');
  fillPoly(c, C, [[-12, 0, z0], [12, 0, z0], [12, 0, 322], [-12, 0, 322]], road, false);
  fillPoly(c, C, [[-400, 0, 300], [400, 0, 300], [400, 0, 324], [-400, 0, 324]], road, false);
  c.beginPath(); for (let z = Math.ceil((C.z + 6) / 16) * 16; z < 290; z += 16) pathOf(c, C, [[-0.6, 0.01, z], [0.6, 0.01, z], [0.6, 0.01, z + 8], [-0.6, 0.01, z + 8]]);
  for (let x = -10; x <= 10; x += 3.2) pathOf(c, C, [[x, 0.01, 290], [x + 1.6, 0.01, 290], [x + 1.6, 0.01, 298], [x, 0.01, 298]]);
  c.fillStyle = color('earth.snow'); c.fill();
  c.beginPath(); for (const s of [-1, 1]) pathOf(c, C, [[s * 12, 0.01, z0], [s * 14, 0.01, z0], [s * 14, 0.01, 300], [s * 12, 0.01, 300]]); c.fillStyle = color('earth.path'); c.fill();
  const items = [];
  for (let z = 40; z < 220; z += 30) items.push([z, 'tree', -30 - (z % 60) * 0.2], [z + 15, 'tree', 32 + (z % 45) * 0.2]);
  for (let z = 10; z < 280; z += 22) items.push([z, 'cone', -13], [z + 11, 'cone', 13]);
  items.filter(([z]) => z > C.z + 12).sort((a, b) => b[0] - a[0]).forEach(([z, k, x], j) => (k === 'tree' ? tree(c, C, x, z, j) : coneAt(c, C, x, z, j)));
}
/* a lollipop tree: a striped stick and a big swirled disc */
function tree(c, C, x, z, j = 0){
  const b = project(C, x, 0, z), t = project(C, x, 10, z), s = C.f / b[2];
  c.fillStyle = color('earth.snow'); c.fillRect(b[0] - s * 0.45, t[1], s * 0.9, b[1] - t[1]);
  lolly(c, C, [x, 13, z], 4.4, j);
}
/* a gumdrop beside the road (in place of a cone): a soft dome with sugar dots */
function coneAt(c, C, x, z, j = 0){
  const b = project(C, x, 0, z), s = C.f * 2.0 / b[2], X = b[0], Y = b[1], col = ['thing.orange', 'thing.teal', 'thing.scarlet'][j % 3];
  c.fillStyle = color(col); c.beginPath(); c.moveTo(X - s * 0.45, Y); c.quadraticCurveTo(X - s * 0.45, Y - s * 0.9, X, Y - s * 0.9); c.quadraticCurveTo(X + s * 0.45, Y - s * 0.9, X + s * 0.45, Y); c.closePath(); c.fill();
  c.fillStyle = alpha('earth.snow', 0.7); c.beginPath(); c.arc(X - s * 0.15, Y - s * 0.55, s * 0.08, 0, 7); c.arc(X + s * 0.12, Y - s * 0.35, s * 0.07, 0, 7); c.fill();
}

/* ---------- the crane, the chain and the ball (screen space, at the bottom of the picture) ---------- */
/* the crane: a chunky orange boom rising from the bottom right to the winch hub */
export function boom(c, W, H, hx, hy, k = 1){
  const s = H / 1080, bx = W * 0.86, by = H + 20 * s, w0 = 70 * k * s, w1 = 30 * k * s, a = Math.atan2(hy - by, hx - bx), nx = -Math.sin(a), ny = Math.cos(a);
  c.save(); c.lineJoin = 'round'; c.fillStyle = color('thing.orange'); c.strokeStyle = color('shade.ink'); c.lineWidth = 4 * s;
  c.beginPath(); c.moveTo(bx + nx * w0, by + ny * w0); c.lineTo(hx + nx * w1, hy + ny * w1); c.lineTo(hx - nx * w1, hy - ny * w1); c.lineTo(bx - nx * w0, by - ny * w0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = color('thing.orange', 'shade'); c.lineWidth = 7 * k * s; const L = Math.hypot(hx - bx, hy - by), n = Math.max(1, Math.floor(L / (70 * k * s)));
  c.beginPath();
  for (let j = 0; j < n; j++){ const pt = (u, sg) => { const ww = w0 + (w1 - w0) * u; return [bx + (hx - bx) * u + nx * ww * sg * 0.7, by + (hy - by) * u + ny * ww * sg * 0.7]; };
    c.moveTo(...pt(j / n, 1)); c.lineTo(...pt((j + 0.5) / n, -1)); c.lineTo(...pt((j + 1) / n, 1)); }
  c.stroke(); c.restore();
}
export function chain(c, H, x0, y0, x1, y1, k = 1){
  const s = H / 1080 * k, n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / (26 * s))), a = Math.atan2(y1 - y0, x1 - x0);
  for (let j = 0; j < n; j++){
    const u = (j + 0.5) / n;
    c.save(); c.translate(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u); c.rotate(a + (j % 2 ? Math.PI / 2 : 0));
    c.strokeStyle = color('shade.ink'); c.lineWidth = 9 * s; c.beginPath(); c.ellipse(0, 0, 15 * s, 8 * s, 0, 0, 7); c.stroke();
    c.strokeStyle = color('shade.mid'); c.lineWidth = 5 * s; c.stroke(); c.restore();
  }
}
/* the jawbreaker: big, round and friendly, a peppermint swirl, a band in the child's colour (gold for everyone's giant one) and a happy face */
export function ball(c, x, y, r, band, { face = 'grin', spin = 0 } = {}){
  c.save(); c.translate(x, y);
  c.fillStyle = alpha('shade.shadow', 0.15); c.beginPath(); c.arc(r * 0.06, r * 0.1, r, 0, 7); c.fill();
  c.rotate(spin);
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip();
  c.fillStyle = color('thing.scarlet'); c.beginPath(); for (let k = 0; k < 8; k += 2){ const a0 = k * Math.PI / 4, a1 = a0 + Math.PI / 4; c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a0 + 0.5) * r * 0.6, Math.sin(a0 + 0.5) * r * 0.6, Math.cos(a1) * r * 1.1, Math.sin(a1) * r * 1.1); c.lineTo(Math.cos(a1 + Math.PI / 4) * r * 1.1, Math.sin(a1 + Math.PI / 4) * r * 1.1); c.closePath(); } c.fill();
  c.fillStyle = band || color('ui.gold'); c.fillRect(-r, r * 0.38, r * 2, r * 0.22); c.restore();
  c.fillStyle = alpha('earth.snow', 0.35); c.beginPath(); c.ellipse(-r * 0.38, -r * 0.42, r * 0.3, r * 0.16, -0.6, 0, 7); c.fill();
  c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1.5, r * 0.06); c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke();
  c.fillStyle = color('zone.cream'); c.beginPath(); c.ellipse(0, r * 0.02, r * 0.58, r * 0.42, 0, 0, 7); c.fill();
  c.fillStyle = color('earth.snow'); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * r * 0.28, -r * 0.08, r * 0.15, r * 0.19, 0, 0, 7); c.fill(); }
  c.fillStyle = color('shade.ink'); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * r * 0.28 + r * 0.03, -r * 0.05, r * 0.07, r * 0.1, 0, 0, 7); c.fill(); }
  c.strokeStyle = color('shade.ink'); c.fillStyle = color('shade.ink'); c.lineWidth = Math.max(1.5, r * 0.07); c.lineCap = 'round';
  if (face === 'o'){ c.beginPath(); c.ellipse(0, r * 0.22, r * 0.1, r * 0.13, 0, 0, 7); c.fill(); }
  else { c.beginPath(); c.arc(0, r * 0.1, r * 0.22, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
  c.restore();
}
export function sparkle(c, x, y, s, col){ c.fillStyle = col; c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill(); }
/* the winch hub on the boom's end, the ball whirling round it (a = its angle, 0 straight down), the loop filling in the child's colour with the energy (0..1);
   no ball when `empty` (it has been let go) */
export function whirl(c, W, H, hx, hy, R, r, a, band, energy, { k = 1, spinning = 0, empty = false, t = 0, ready = false } = {}){
  const s = H / 1080;
  boom(c, W, H, hx, hy, k);
  c.save(); c.lineCap = 'round';
  c.setLineDash([18 * s, 16 * s]); c.strokeStyle = alpha('earth.snow', 0.8); c.lineWidth = 8 * k * s; c.beginPath(); c.arc(hx, hy, R, 0, 7); c.stroke(); c.setLineDash([]);
  if (ready){ c.strokeStyle = alpha('ui.gold', 0.35 + 0.25 * Math.sin(t * 10)); c.lineWidth = 34 * k * s; c.beginPath(); c.arc(hx, hy, R, 0, 7); c.stroke(); }
  if (energy > 0){ c.strokeStyle = color('ui.gold'); c.globalAlpha *= 0.88; c.lineWidth = 16 * k * s; c.beginPath(); c.arc(hx, hy, R, Math.PI / 2, Math.PI / 2 + Math.min(1, energy) * Math.PI * 2); c.stroke(); }
  c.restore();
  const Pt = (u) => [hx - Math.sin(u) * R, hy + Math.cos(u) * R];
  if (!empty){
    if (spinning > 0.05){
      c.save(); c.lineCap = 'round';
      for (let j = 1; j <= 3; j++){ c.strokeStyle = alpha('earth.snow', (0.75 - j * 0.18) * Math.min(1, spinning)); c.lineWidth = r * (0.5 - j * 0.1); c.beginPath(); c.arc(hx, hy, R + (j - 2) * r * 0.5, Math.PI / 2 + a - 0.15 - 0.35 * j * (0.4 + energy), Math.PI / 2 + a - 0.15); c.stroke(); }
      c.restore();
      for (let g = 3; g >= 1; g--){ const [x, y] = Pt(a - g * 0.32 * (0.5 + energy)); c.save(); c.globalAlpha *= (0.16 + 0.08 * (3 - g)) * Math.min(1, spinning); c.fillStyle = color('thing.scarlet'); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); }
    }
    const [x, y] = Pt(a);
    chain(c, H, hx, hy, x + Math.sin(a) * r, y - Math.cos(a) * r, k * 0.8);
    hub(c, hx, hy, k * s, a * 2);
    c.save(); c.translate(x, y); c.rotate(a); ball(c, 0, 0, r, band, { face: energy > 0.8 ? 'o' : 'grin' }); c.restore();
    if (energy >= 1) for (const [dx, dy] of [[-1, -1], [1, -1.1], [1.1, 0.9], [-1.05, 1]]) sparkle(c, hx + dx * R * 0.8, hy + dy * R * 0.8, r * (0.24 + 0.08 * Math.sin(t * 8 + dx)), color('ui.gold'));
  } else {
    /* the empty hook swinging */
    const sw = Math.sin(t * 4) * 0.4; chain(c, H, hx, hy, hx - Math.sin(sw) * R * 0.6, hy + Math.cos(sw) * R * 0.6, k * 0.8); hub(c, hx, hy, k * s, sw);
  }
}
function hub(c, hx, hy, k, rot){
  c.save(); c.translate(hx, hy); c.rotate(rot);
  c.fillStyle = color('thing.teal'); c.strokeStyle = color('shade.ink'); c.lineWidth = 4 * k; c.beginPath(); c.arc(0, 0, 40 * k, 0, 7); c.fill(); c.stroke();
  c.strokeStyle = color('thing.teal', 'light'); c.lineWidth = 7 * k; c.beginPath(); for (let s2 = 0; s2 < 4; s2++){ const a = Math.PI / 4 * (s2 + 1); c.moveTo(Math.cos(a) * -30 * k, Math.sin(a) * -30 * k); c.lineTo(Math.cos(a) * 30 * k, Math.sin(a) * 30 * k); } c.stroke();
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.arc(0, 0, 11 * k, 0, 7); c.fill(); c.restore();
}
/* the crane's caterpillar tracks along the bottom right (under the boom's foot): the cleats roll with `phase`; `running` adds speed lines and puffs */
export function tracks(c, W, H, phase, k = 1, running = 0){
  const s = H / 1080 * k, x0 = W * 0.72, x1 = W + 40 * s, y0 = H - 92 * s, y1 = H + 8 * s, rr = (y1 - y0) / 2;
  c.save(); c.lineJoin = 'round';
  c.fillStyle = color('fur.charcoal'); c.strokeStyle = color('shade.ink'); c.lineWidth = 4 * s; c.beginPath(); c.roundRect(x0, y0, x1 - x0, y1 - y0, rr); c.fill(); c.stroke();
  c.save(); c.beginPath(); c.roundRect(x0, y0, x1 - x0, y1 - y0, rr); c.clip();
  const gap = 34 * s, off = ((phase * 120 * s) % gap + gap) % gap; c.fillStyle = color('shade.mid');
  for (let x = x0 - gap + off; x < x1; x += gap){ c.fillRect(x, y0, gap * 0.45, 12 * s); c.fillRect(x, y1 - 12 * s, gap * 0.45, 12 * s); }
  c.restore();
  for (let j = 0; j < 4; j++){ const cx = x0 + rr + j * ((x1 - x0 - 2 * rr) / 3); c.save(); c.translate(cx, (y0 + y1) / 2); c.rotate(-phase * 6); c.fillStyle = color('thing.orange'); c.beginPath(); c.arc(0, 0, rr * 0.55, 0, 7); c.fill(); c.stroke(); c.strokeStyle = color('thing.orange', 'shade'); c.lineWidth = 5 * s; c.beginPath(); c.moveTo(-rr * 0.4, 0); c.lineTo(rr * 0.4, 0); c.moveTo(0, -rr * 0.4); c.lineTo(0, rr * 0.4); c.stroke(); c.restore(); }
  if (running > 0){ c.strokeStyle = alpha('earth.snow', 0.8 * running); c.lineCap = 'round'; c.lineWidth = 6 * s; c.beginPath(); for (let j = 0; j < 4; j++){ const y = y0 - 18 * s - j * 22 * s, l = (60 + (j % 2) * 40) * s, x = x0 + 40 * s + ((phase * 300 * s + j * 90 * s) % (x1 - x0)); c.moveTo(x, y); c.lineTo(x + l, y); } c.stroke(); puff(c, x0 + 10 * s, y1 - 14 * s, 24 * s * (0.8 + 0.2 * Math.sin(phase * 20)), 0.7 * running); }
  c.restore();
}
/* a sprinkle: a little rounded stick tumbling through the air (world point) */
export function sprinkles(c, C, x, y, z, s, col, a){
  const p = project(C, x, y, z); if (p[2] < 2) return; const L = Math.max(1.5, C.f * s / p[2]);
  c.save(); c.translate(p[0], p[1]); c.rotate(a); c.strokeStyle = color(col); c.lineCap = 'round'; c.lineWidth = L * 0.45; c.beginPath(); c.moveTo(-L, 0); c.lineTo(L, 0); c.stroke(); c.restore();
}
/* the ball rolling down the road (world x, z, radius r), a streak in the child's colour behind it */
export function rollingBall(c, C, x, z, r, band, spin, trailFrom){
  const p = project(C, x, r, z); if (p[2] < 2) return;
  const s = C.f * r / p[2];
  if (trailFrom != null){
    const b = project(C, x, r, Math.max(C.z + 25, trailFrom));
    if (b[2] > 2){ const g = c.createLinearGradient(b[0], b[1], p[0], p[1]); g.addColorStop(0, alpha('earth.snow', 0)); g.addColorStop(1, band); c.save(); c.globalAlpha *= 0.55; c.strokeStyle = g; c.lineCap = 'round'; c.lineWidth = s * 1.6; c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(p[0], p[1]); c.stroke(); c.restore(); }
  }
  const gnd = project(C, x, 0, z);
  c.fillStyle = alpha('shade.shadow', 0.25); c.beginPath(); c.ellipse(gnd[0], gnd[1], s * 1.1, s * 0.3, 0, 0, 7); c.fill();
  ball(c, p[0], p[1], s, band, { face: 'grin', spin });
}
/* a ball in the air over the city (world point) */
export function ballAt(c, C, x, y, z, r, band, spin, face = 'o'){ const p = project(C, x, y, z); if (p[2] < 2) return; ball(c, p[0], p[1], C.f * r / p[2], band, { spin, face }); }

/* ---------- the tumble's effects ---------- */
export function puff(c, x, y, s, a = 0.9){ c.fillStyle = alpha('earth.snow', a); c.beginPath(); for (const [dx, dy, r] of [[0, 0, 1], [0.8, 0.2, 0.7], [-0.8, 0.25, 0.75], [0.3, -0.5, 0.65], [-0.4, -0.4, 0.55]]){ c.moveTo(x + dx * s + r * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); } c.fill(); }
export function puffAt(c, C, x, y, z, s, a){ const p = project(C, x, y, z); if (p[2] > 2) puff(c, p[0], p[1], C.f * s / p[2], a); }
/* a tumbling chunk of a building (a little box with windows) */
export function chunk(c, C, x, y, z, s, look, a1, a2){ const T = (p) => rotY([x, y, z], a2)(rotX([x, y, z], a1)(p)); box(c, C, x - s, y - s * 0.7, z - s * 0.6, x + s, y + s * 0.7, z + s * 0.6, LOOKS[look] || LOOKS.ginger, T, s > 1.6); }
export const CONFETTI = ['ui.gold', 'earth.snow', 'thing.orange', 'thing.teal', 'thing.scarlet'];
/* the gold building's burst: a gold star burst, a ring of confetti flying out (u 0..1 through it) */
export function goldBurst(c, x, y, s, u){
  const e = 1 - Math.pow(1 - clamp(u, 0, 1), 3), fade = clamp(1.4 - u * 1.4, 0, 1);
  c.save(); c.globalAlpha *= fade;
  puff(c, x, y, s * (0.6 + e * 0.6), 0.85);
  c.translate(x, y); c.fillStyle = alpha('ui.gold', 0.9); c.beginPath(); for (let k = 0; k < 20; k++){ const a = k * Math.PI / 10, R = (k % 2 ? 0.6 : 1.25) * s * (0.5 + e); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); c.fill();
  star(c, 0, 0, s * 0.45 * (0.6 + e * 0.5), color('earth.snow'));
  const r = rng(5);
  for (let k = 0; k < 36; k++){ const a = r() * 7, d = s * (0.5 + e * (1.3 + r() * 1.6)); c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d * 0.8 + e * e * s * 0.6); c.rotate(r() * 6 + u * 8); c.fillStyle = color(CONFETTI[k % CONFETTI.length]); c.fillRect(-s * 0.09, -s * 0.04, s * 0.18, s * 0.08); c.restore(); }
  c.restore();
}
/* the chain count: the game's own count (like Keep It Up's), a gold badge with tumbling chunks round it */
export function chainBadge(c, x, y, n, H, pop = 0){
  const s = H / 1080 * (1 + pop * 0.25);
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.arc(4, 6, 78, 0, 7); c.fill();
  c.fillStyle = color('ui.gold'); c.beginPath(); for (let k = 0; k < 24; k++){ const a = k * Math.PI / 12, R = k % 2 ? 70 : 82; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); c.fill();
  c.strokeStyle = color('shade.ink'); c.lineWidth = 4; c.stroke();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, 58, 0, 7); c.fill();
  c.font = `900 ${n >= 100 ? 46 : 64}px Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.ink'); c.fillText(String(n), 0, 3);
  for (const [a, col] of [[-2.4, 'thing.orange'], [-0.7, 'thing.teal'], [2.5, 'thing.scarlet']]){ c.save(); c.translate(Math.cos(a) * 100, Math.sin(a) * 100); c.rotate(a); c.fillStyle = color(col); c.strokeStyle = color('shade.ink'); c.lineWidth = 3; c.fillRect(-14, -12, 28, 24); c.strokeRect(-14, -12, 28, 24); c.fillStyle = color('sky.low'); c.fillRect(-8, -6, 6, 6); c.fillRect(2, -6, 6, 6); c.restore(); }
  c.restore();
}

/* ---------- visitors (surprises: nothing to do) ---------- */
export function pigeons(c, C, u, H){
  /* a flock lifting off a roof and flapping away over the city */
  for (let k = 0; k < 9; k++){
    const p = project(C, -40 + k * 9 + u * 60, 60 + u * 70 + (k % 3) * 6, 340 - k * 3); if (p[2] < 2) continue;
    const s = Math.max(H * 0.006, C.f * 1.6 / p[2]), f = Math.sin(u * 40 + k) * 0.6;
    c.strokeStyle = color('shade.mid'); c.lineWidth = Math.max(1.5, s * 0.35); c.lineCap = 'round';
    c.beginPath(); c.moveTo(p[0] - s, p[1] - s * f); c.quadraticCurveTo(p[0] - s * 0.4, p[1] - s * 0.5, p[0], p[1]); c.quadraticCurveTo(p[0] + s * 0.4, p[1] - s * 0.5, p[0] + s, p[1] - s * f); c.stroke();
  }
}
export function balloon(c, W, H, u){
  /* a hot-air balloon drifting across the sky (object colours, striped) */
  const x = W * (-0.1 + 1.2 * u), y = H * (0.16 + Math.sin(u * 6) * 0.015), r = H * 0.05;
  c.save(); c.translate(x, y);
  c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1, H * 0.002);
  c.beginPath(); c.moveTo(-r * 0.45, r * 0.95); c.lineTo(-r * 0.25, r * 1.5); c.moveTo(r * 0.45, r * 0.95); c.lineTo(r * 0.25, r * 1.5); c.stroke();
  c.fillStyle = color('room.wood'); c.fillRect(-r * 0.3, r * 1.45, r * 0.6, r * 0.35); c.strokeRect(-r * 0.3, r * 1.45, r * 0.6, r * 0.35);
  c.beginPath(); c.moveTo(0, r * 1.1); c.bezierCurveTo(-r * 1.4, r * 0.3, -r * 1.1, -r * 1.2, 0, -r * 1.2); c.bezierCurveTo(r * 1.1, -r * 1.2, r * 1.4, r * 0.3, 0, r * 1.1); c.closePath();
  c.save(); c.clip(); const cols = ['thing.orange', 'earth.snow', 'thing.teal', 'earth.snow', 'thing.scarlet']; for (let k = 0; k < 5; k++){ c.fillStyle = color(cols[k]); c.fillRect(-r * 1.5 + k * r * 0.6, -r * 1.3, r * 0.6, r * 2.6); } c.restore();
  c.stroke(); c.restore();
}
export function train(c, C, u){
  /* a little cartoon train crossing the far road, left to right (an engine and two carriages) */
  const x0 = -260 + u * 520;
  const parts = [['thing.scarlet', 0, 7], ['thing.teal', -12, 6], ['thing.orange', -23, 6]];
  for (const [col, dx, h] of parts){ const x = x0 + dx; box(c, C, x - 5, 0.5, 307, x + 5, 0.5 + h, 317, { base: col, win: 'sky.low', floor: 4, bay: 3 }, ID, true); }
  box(c, C, x0 + 1, 7.5, 309, x0 + 3.5, 10, 311.5, { base: 'fur.charcoal' }, ID, false);
  if (u > 0 && u < 1) puffAt(c, C, x0 + 2, 13 + (u * 50 % 3), 310, 2.2, 0.8);
}
export function firework(c, x, y, s, k, col){
  c.save(); c.globalAlpha *= clamp(1.4 - k * 1.4, 0, 1); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = Math.max(1.5, s * 0.05);
  const R = s * (0.3 + 0.7 * Math.sqrt(k)); c.beginPath();
  for (let n = 0; n < 14; n++){ const a = n * Math.PI / 7; c.moveTo(x + Math.cos(a) * R * 0.45, y + Math.sin(a) * R * 0.45 + k * s * 0.2); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R + k * s * 0.2); }
  c.stroke(); c.restore();
}

/* ---------- the cover ---------- */
/* the junction mid-tumble seen from the near camera: buildings toppling into each other, the gold building bursting, the ball in the middle of it */
export function coverScene(c, W, H, band){
  const C = camera(W, H, 1), city = makeCity(4, { gold: true });
  const fall = new Map(); let n = 0;
  for (const b of city){ if (b.row === 'front' && Math.abs(b.x + b.w / 2) < 60){ fall.set(b.k, { dir: n % 3 === 0 ? 'z+' : n % 2 ? 'x-' : 'x+', a: 0.35 + (n % 3) * 0.15 }); n++; } }
  ground(c, C, W, H, 0);
  drawCity(c, C, city, (b) => fall.get(b.k) || null);
  const r = rng(4);
  for (let k = 0; k < 14; k++) chunk(c, C, -50 + r() * 100, 14 + r() * 46, 316 + r() * 24, 1.6 + r() * 2, ['gingerRed', 'mint', 'peach', 'cake', 'cane', 'gold'][k % 6], r() * 3, r() * 3);
  for (const [x, z, s] of [[-30, 326, 5], [12, 330, 6], [38, 328, 5]]) puffAt(c, C, x, 2, z, s, 0.85);
  const g = city.find(b => b.gold); if (g){ const p = project(C, g.x + g.w / 2, g.h * 0.8, g.z + g.d / 2); goldBurst(c, p[0], p[1], C.f * 9 / p[2], 0.35); }
  ballAt(c, C, -2, 12, 318, 7, band, -0.3, 'o');
}
