/* Paint Plane look stills (mock-up only, nothing here is in the app): see tools/paint-plane-mock.mjs and docs/paint-plane/README.md.
   A gentle vertical scroller: the children fly little toy planes up over a grey town (seen from above) and drop paint that brings back
   the town's real colours. Every colour is a palette name; the pilots are the real Cubo body seen from behind (avatar-art.js), the move
   cards are figure.js's drawCard, big words are the real lettering (results-stage.js). The grey is the coloured town drawn through a
   grey filter; paint is a hole cut in the grey layer, so what shows through is the same town in its real colours. */
import { color, alpha } from '../src/games/assets/palette.js';
import { lettering } from '../src/games/results-stage.js';
import { drawCard } from '../src/games/figure.js';
import { portrait, body } from '../src/toolbox/avatar-art.js';
import { lookOf, confetti, sparkle, rays, rr, INK, FONT, rnd } from './gifts-mock-art.js';

const W = 1920, H = 1080, cv = document.getElementById('c'), c = cv.getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'cover';
const SEATS = ['sky', 'green', 'yellow', 'pink'];
const fav = (s) => color('fav.' + s);
const PLANE_Y = H * 0.84;
const GREY = 'grayscale(1) brightness(1.1) contrast(0.72)';
const off = (w = W, h = H) => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; };

/* ---------- the town, from above, in its real colours ---------- */
const ROOFS = ['earth.brick', 'earth.clay', 'earth.plumRoof', 'sea.deep', 'thing.cocoa'];
const CARS = ['toy.red', 'toy.blue', 'toy.yellow', 'toy.green', 'earth.snow'];
function house(g, x, y, w, h, roof, r){
  g.fillStyle = color('meadow.grass'); rr(g, x - w * 0.75, y - h * 0.8, w * 1.5, h * 1.6, 14); g.fill();
  g.strokeStyle = color('earth.snow'); g.lineWidth = 4; g.setLineDash([10, 8]); rr(g, x - w * 0.75, y - h * 0.8, w * 1.5, h * 1.6, 14); g.stroke(); g.setLineDash([]);
  g.fillStyle = color('earth.path'); g.fillRect(x - 12, y + h * 0.45, 24, h * 0.4);
  g.fillStyle = alpha('shade.shadow', 0.22); rr(g, x - w / 2 + 10, y - h / 2 + 12, w, h, 8); g.fill();
  g.lineWidth = 4; g.strokeStyle = INK(); g.lineJoin = 'round';
  g.fillStyle = color(roof); rr(g, x - w / 2, y - h / 2, w, h / 2, 6); g.fill();
  g.fillStyle = color(roof, 'shade'); rr(g, x - w / 2, y, w, h / 2, 6); g.fill();
  rr(g, x - w / 2, y - h / 2, w, h, 8); g.stroke(); g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.stroke();
  g.fillStyle = color('earth.brick', 'shade'); g.fillRect(x + w * 0.22, y - h * 0.38, w * 0.14, h * 0.2); g.strokeRect(x + w * 0.22, y - h * 0.38, w * 0.14, h * 0.2);
  if (r() < 0.6){ g.fillStyle = color('toy.pink'); for (let k = 0; k < 5; k++){ g.beginPath(); g.arc(x - w * 0.62 + k * 9, y + h * 0.66, 6, 0, 7); g.fill(); } }
}
function tree(g, x, y, s, r){
  g.fillStyle = alpha('shade.shadow', 0.22); g.beginPath(); g.arc(x + s * 0.25, y + s * 0.3, s, 0, 7); g.fill();
  g.fillStyle = color(r() < 0.5 ? 'meadow.leaf' : 'meadow.fresh'); g.strokeStyle = INK(); g.lineWidth = 3.5;
  g.beginPath(); for (let k = 0; k < 7; k++){ const a = k * 0.9; g.arc(x + Math.cos(a) * s * 0.45, y + Math.sin(a) * s * 0.45, s * 0.6, 0, 7); } g.fill();
  g.fillStyle = color('meadow.soft'); g.beginPath(); g.arc(x - s * 0.3, y - s * 0.3, s * 0.32, 0, 7); g.fill();
  if (r() < 0.3){ g.fillStyle = color('thing.scarlet'); for (let k = 0; k < 4; k++){ g.beginPath(); g.arc(x + (r() - 0.5) * s, y + (r() - 0.5) * s, 6, 0, 7); g.fill(); } }
}
function car(g, x, y, col, rot = 0){
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = alpha('shade.shadow', 0.25); rr(g, -18, -30, 44, 70, 14); g.fill();
  g.fillStyle = color(col); g.strokeStyle = INK(); g.lineWidth = 3.5; rr(g, -22, -36, 44, 72, 14); g.fill(); g.stroke();
  g.fillStyle = color('toy.steel'); rr(g, -16, -22, 32, 16, 5); g.fill(); rr(g, -16, 12, 32, 12, 5); g.fill(); g.restore();
}
function pond(g, x, y, rx, ry){
  g.fillStyle = color('earth.sand'); g.beginPath(); g.ellipse(x, y, rx + 16, ry + 16, 0, 0, 7); g.fill();
  g.fillStyle = color('sea.far'); g.strokeStyle = INK(); g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = color('sea.sunlit'); g.beginPath(); g.ellipse(x - rx * 0.15, y - ry * 0.15, rx * 0.7, ry * 0.6, 0, 0, 7); g.fill();
  for (let k = 0; k < 3; k++){ const dx = x - rx * 0.4 + k * rx * 0.35, dy = y + (k % 2 ? 10 : -14); g.fillStyle = color('earth.snow'); g.beginPath(); g.ellipse(dx, dy, 14, 10, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = color('toy.orange'); g.beginPath(); g.arc(dx + 13, dy - 2, 4, 0, 7); g.fill(); }
}
function fountain(g, x, y, s){ /* the golden fountain (the 0:21 golden thing, worth more) */
  g.fillStyle = color('earth.path'); g.beginPath(); g.arc(x, y, s * 1.5, 0, 7); g.fill();
  g.strokeStyle = INK(); g.lineWidth = 4; g.fillStyle = color('ui.gold'); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.stroke();
  g.fillStyle = color('sea.sunlit'); g.beginPath(); g.arc(x, y, s * 0.72, 0, 7); g.fill(); g.fillStyle = color('ui.gold'); g.beginPath(); g.arc(x, y, s * 0.28, 0, 7); g.fill(); g.stroke();
}
function carousel(g, x, y, s){ /* a little fairground roundabout from above: a striped tent top */
  const cols = ['thing.scarlet', 'earth.snow', 'thing.teal', 'earth.snow', 'thing.orange', 'earth.snow', 'ui.gold', 'earth.snow'];
  g.fillStyle = alpha('shade.shadow', 0.22); g.beginPath(); g.arc(x + 14, y + 16, s, 0, 7); g.fill();
  cols.forEach((n, k) => { g.fillStyle = color(n); g.beginPath(); g.moveTo(x, y); g.arc(x, y, s, k * Math.PI / 4, (k + 1) * Math.PI / 4); g.closePath(); g.fill(); });
  g.strokeStyle = INK(); g.lineWidth = 4; g.beginPath(); g.arc(x, y, s, 0, 7); g.stroke(); g.fillStyle = color('ui.gold'); g.beginPath(); g.arc(x, y, s * 0.16, 0, 7); g.fill(); g.stroke();
}
/* one screen of town: a road up the middle and across, blocks of houses, trees, a pond or a park. seed picks the layout; park adds a pond and a fountain */
function town(g, { seed = 1, park = false, fair = false } = {}){
  const r = rnd(seed);
  g.fillStyle = color('meadow.lawn'); g.fillRect(0, 0, W, H);
  /* roads: real roads are grey, so they stay grey; their kerbs and lines are the colour */
  g.fillStyle = color('earth.path'); g.fillRect(W * 0.5 - 92, 0, 184, H); for (const y of [H * 0.18, H * 0.66]) g.fillRect(0, y - 80, W, 160);
  g.fillStyle = color('shade.mid', 'light'); g.fillRect(W * 0.5 - 72, 0, 144, H); for (const y of [H * 0.18, H * 0.66]) g.fillRect(0, y - 62, W, 124);
  g.strokeStyle = color('earth.snow'); g.lineWidth = 6; g.setLineDash([36, 30]); g.beginPath(); g.moveTo(W * 0.5, 0); g.lineTo(W * 0.5, H); for (const y of [H * 0.18, H * 0.66]){ g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); g.setLineDash([]);
  const spots = [];
  for (const [y0, y1] of [[H * 0.18 + 90, H * 0.66 - 90], [H * 0.66 + 90, H + 80], [-80, H * 0.18 - 90]]) for (let x = 140; x < W - 60; x += 250) if (Math.abs(x - W * 0.5) > 190) spots.push([x, (y0 + y1) / 2, y1 - y0]);
  const things = [];
  spots.forEach(([x, y, h], i) => {
    things.push([x, y]);
    if (park && i >= 2 && i <= 4){ if (i === 3) pond(g, x, y, 150, 80); else tree(g, x, y - 30, 56, r); return; }
    if (fair && (i === 9 || i === 10)){ if (i === 9) carousel(g, x, y, 90); else fountain(g, x, y, 54); return; }
    if (r() < 0.72) house(g, x, y, 130 + r() * 30, Math.min(h * 0.62, 120 + r() * 30), ROOFS[Math.floor(r() * ROOFS.length)], r);
    else { tree(g, x - 40, y - 20, 48, r); tree(g, x + 40, y + 24, 42, r); }
  });
  for (let k = 0; k < 6; k++){ const lane = r() < 0.5; if (lane) car(g, W * 0.5 + (r() < 0.5 ? -40 : 40), r() * H, CARS[k % CARS.length]); else car(g, r() * W, (r() < 0.5 ? H * 0.18 : H * 0.66) + (r() < 0.5 ? -32 : 32), CARS[k % CARS.length], Math.PI / 2); }
  return things;
}

/* ---------- paint: a splat is a blobby hole in the grey; fresh splats get a ring of the child's paint ---------- */
function blobPath(g, x, y, R, seed = 1){
  const r = rnd(seed * 97 + 13); g.moveTo(x + R, y); g.arc(x, y, R, 0, 7);
  for (let k = 0; k < 9; k++){ const a = k * 0.7 + r(), d = R * (0.85 + r() * 0.35), q = R * (0.18 + r() * 0.22); g.moveTo(x + Math.cos(a) * d + q, y + Math.sin(a) * d); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, q, 0, 7); }
  for (let k = 0; k < 5; k++){ const a = r() * 7, d = R * (1.35 + r() * 0.4), q = R * 0.08 + r() * 6; g.moveTo(x + Math.cos(a) * d + q, y + Math.sin(a) * d); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, q, 0, 7); }
}
/* the scene: the town drawn in colour, then the grey layer with the paint cut out of it. paint: [x, y, R, seat, fresh] blobs; below: everything under a wavy line is painted (Rainbow Burst); all: the whole town */
function paintedTown(opts, paint = [], { below = null, all = false } = {}){
  const A = off(), a = A.getContext('2d'), things = town(a, opts); c.drawImage(A, 0, 0);
  paint = paint.map(p => p.length === 4 ? [things[p[0]][0], things[p[0]][1], p[1], p[2], p[3]] : p);
  if (!all){
    const B = off(), b = B.getContext('2d'); b.filter = GREY; b.drawImage(A, 0, 0); b.filter = 'none';
    b.fillStyle = alpha('shade.light', 0.18); b.fillRect(0, 0, W, H);
    b.globalCompositeOperation = 'destination-out'; b.fillStyle = color('shade.ink'); b.beginPath();
    paint.forEach(([x, y, R], i) => blobPath(b, x, y, R, i + 1));
    if (below != null){ b.moveTo(0, H); for (let x = 0; x <= W; x += 40) b.lineTo(x, below + Math.sin(x / 90) * 26); b.lineTo(W, H); b.closePath(); }
    b.fill(); c.drawImage(B, 0, 0);
  }
  paint.forEach(([x, y, R, seat, fresh], i) => { if (!fresh) return;
    /* a ring of the child's paint round the fresh splat: the blob a little bigger in their colour, with the blob itself cut out */
    const O = off(), o = O.getContext('2d'); o.fillStyle = fav(SEATS[seat]); o.beginPath(); blobPath(o, x, y, R * 1.12 + 8, i + 1); o.fill();
    o.globalCompositeOperation = 'destination-out'; o.beginPath(); blobPath(o, x, y, R, i + 1); o.fill(); c.drawImage(O, 0, 0);
    for (let k = 0; k < 4; k++) sparkle(c, x + Math.cos(k * 1.7) * R * 1.3, y + Math.sin(k * 1.7) * R * 1.2, 16, k % 2 ? 'ui.gold' : 'earth.snow', k); });
}

/* ---------- paint drops: the shots, small, in the child's colour ---------- */
function drop(x, y, r, col){
  c.fillStyle = col; c.strokeStyle = INK(); c.lineWidth = 3.5; c.lineJoin = 'round';
  c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.bezierCurveTo(x + r, y + r * 0.9, x + r * 0.3, y + r * 1.6, x, y + r * 2.4); c.bezierCurveTo(x - r * 0.3, y + r * 1.6, x - r, y + r * 0.9, x - r, y); c.fill(); c.stroke();
  c.fillStyle = alpha('earth.snow', 0.85); c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.15, r * 0.2, r * 0.32, -0.3, 0, 7); c.fill();
}
function shots(x, y0, seat, { n = 4, gap = 120, spread = false } = {}){
  for (const dx of spread ? [-1, 0, 1] : [0]) for (let k = 0; k < n; k++) drop(x + dx * (k * 44 + 22), y0 - 210 - k * gap, 17, fav(SEATS[seat]));
}

/* ---------- the toy plane: seen from above and behind, nose up, the child's Cubo in the cockpit ---------- */
function plane(x, y, seat, { s = 1, pose = 'stand', tilt = 0, face = null, boing = 0, charge = 0, buddy = false, triple = false, glow = false } = {}){
  const col = fav(SEATS[seat]), k = 150 * s;
  /* its shadow on the town, down and to the right: it is flying high */
  c.save(); c.translate(x + 34 * s, y + 46 * s); c.rotate(tilt); c.fillStyle = alpha('shade.shadow', 0.13);
  rr(c, -k * 1.1, -k * 0.2, k * 2.2, k * 0.32, k * 0.14); c.fill(); c.beginPath(); c.ellipse(0, 0, k * 0.28, k * 0.7, 0, 0, 7); c.fill(); c.restore();
  if (glow){ const g = c.createRadialGradient(x, y, 30, x, y, k * 1.6); g.addColorStop(0, alpha('sky.sun', 0.85)); g.addColorStop(1, alpha('sky.sun', 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, k * 1.6, 0, 7); c.fill(); }
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(1 + boing * 0.18, 1 - boing * 0.16);
  c.lineJoin = 'round'; c.lineWidth = 6 * s; c.strokeStyle = INK();
  /* tail wing, then the main wing, in the child's colour, with cream tips */
  c.fillStyle = col; rr(c, -k * 0.45, k * 0.5, k * 0.9, k * 0.2, k * 0.09); c.fill(); c.stroke();
  rr(c, -k * 1.1, -k * 0.22, k * 2.2, k * 0.36, k * 0.16); c.fill(); c.stroke();
  c.fillStyle = color('toy.cream'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * k * 0.82, -k * 0.04, k * 0.09, 0, 7); c.fill(); c.stroke(); }
  /* paint pots under the wings, dripping */
  for (const d of [-1, 1]){ c.fillStyle = color('toy.steel'); rr(c, d * k * 0.5 - k * 0.08, -k * 0.34, k * 0.16, k * 0.2, k * 0.05); c.fill(); c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(d * k * 0.5, -k * 0.34, k * 0.07, Math.PI, 0); c.fill(); }
  /* the body: a chubby cream fuselage */
  c.fillStyle = color('toy.cream'); c.beginPath(); c.ellipse(0, 0, k * 0.3, k * 0.78, 0, 0, 7); c.fill(); c.stroke();
  /* nose and propeller: a spinning blur, a gold charge ring round the hub (the Rainbow Burst filling up) */
  c.fillStyle = alpha('earth.snow', 0.55); c.beginPath(); c.ellipse(0, -k * 0.8, k * 0.5, k * 0.09, 0, 0, 7); c.fill();
  c.strokeStyle = alpha('shade.ink', 0.35); c.lineWidth = 3 * s; c.beginPath(); c.moveTo(-k * 0.46, -k * 0.82); c.lineTo(k * 0.46, -k * 0.78); c.stroke();
  c.strokeStyle = INK(); c.lineWidth = 5 * s; c.fillStyle = col; c.beginPath(); c.arc(0, -k * 0.8, k * 0.1, 0, 7); c.fill(); c.stroke();
  if (charge){ c.strokeStyle = color('ui.gold'); c.lineWidth = 9 * s; c.lineCap = 'round'; c.beginPath(); c.arc(0, -k * 0.8, k * 0.19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge); c.stroke(); }
  /* the pilot: Cubo from behind, in the cockpit */
  c.save(); c.beginPath(); c.rect(-k, -k * 2.6, k * 2, k * 2.6 + k * 0.1); c.clip();
  const bh = k * 1.1, bb = k * 0.45;
  if (pose === 'reach') armsUp(0, bb - bh * 0.52, bh, col);
  body(c, 0, bb, bh, lookOf(SEATS[seat], face || 'smile'), 0.45, 'stand', { back: true, still: true });
  c.restore();
  c.fillStyle = col; c.strokeStyle = INK(); c.lineWidth = 6 * s; c.beginPath(); c.ellipse(0, k * 0.1, k * 0.29, k * 0.12, 0, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
  c.restore();
  if (buddy){ const bx = x + 150 * s, by = y - 90 * s; buddyPlane(bx, by, 0.32 * s, col); }
  if (triple) for (const d of [-1, 1]) sparkle(c, x + d * k * 1.15, y - k * 0.05, 20 * s, 'ui.gold', 0.3);
}
function buddyPlane(x, y, s, col){ const k = 150 * s; c.save(); c.translate(x, y); c.lineWidth = 4; c.strokeStyle = INK(); c.fillStyle = col;
  rr(c, -k * 1.1, -k * 0.2, k * 2.2, k * 0.36, k * 0.16); c.fill(); c.stroke(); c.fillStyle = color('ui.gold'); c.beginPath(); c.ellipse(0, 0, k * 0.34, k * 0.8, 0, 0, 7); c.fill(); c.stroke(); smileOn(0, -k * 0.1, k * 0.16); c.restore(); }
function armsUp(x, sy, h, col){
  c.save(); c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = h * 0.03;
  for (const d of [-1, 1]){ const x0 = x + d * h * 0.2, x1 = x + d * h * 0.4, y1 = sy - h * 0.62, a = Math.atan2(y1 - sy, x1 - x0), L = Math.hypot(x1 - x0, y1 - sy), w = h * 0.11;
    c.save(); c.translate(x0, sy); c.rotate(a); c.fillStyle = col; rr(c, 0, -w / 2, L, w, w * 0.35); c.fill(); c.stroke(); c.restore(); }
  c.restore();
}
function smileOn(x, y, r){ c.fillStyle = INK(); c.beginPath(); c.arc(x - r * 0.8, y - r * 0.4, r * 0.28, 0, 7); c.arc(x + r * 0.8, y - r * 0.4, r * 0.28, 0, 7); c.fill(); c.lineWidth = Math.max(2, r * 0.25); c.strokeStyle = INK(); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r * 0.6, 0.2, Math.PI - 0.2); c.stroke(); }

/* ---------- drizzle clouds: grey puffs low over the town that drip slow grey drops (a drop is a soft boing). Paint one twice and it turns into a white, smiling cloud ---------- */
function puff(x, y, s, fill, a = 1){ c.globalAlpha = a; c.fillStyle = fill; for (const [dx, dy, q] of [[-0.9, 0.15, 0.55], [-0.35, -0.2, 0.75], [0.35, -0.1, 0.7], [0.95, 0.15, 0.5], [0, 0.25, 0.6]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, q * s, 0, 7); c.fill(); } c.globalAlpha = 1; }
function drizzle(x, y, s, { happy = false, drops = 0, tint = null } = {}){
  puff(x + 40, y + 70, s, alpha('shade.shadow', 0.16));
  puff(x, y, s, happy ? color('earth.snow') : color('shade.light'));
  if (tint != null){ c.save(); c.globalAlpha = 0.85; c.beginPath(); blobPath(c, x - s * 0.3, y, s * 0.42, 7); c.fillStyle = fav(SEATS[tint]); c.fill(); c.restore(); }
  if (happy){ smileOn(x, y + s * 0.05, s * 0.3); c.fillStyle = alpha('toy.pink', 0.6); c.beginPath(); c.arc(x - s * 0.55, y + s * 0.12, s * 0.12, 0, 7); c.arc(x + s * 0.55, y + s * 0.12, s * 0.12, 0, 7); c.fill(); }
  else { const e = s * 0.3, ey = y - s * 0.02; c.fillStyle = INK(); c.beginPath(); c.arc(x - e, ey, s * 0.09, 0, 7); c.arc(x + e, ey, s * 0.09, 0, 7); c.fill();
    c.strokeStyle = INK(); c.lineWidth = s * 0.05; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - s * 0.13, y + s * 0.28); c.quadraticCurveTo(x, y + s * 0.2, x + s * 0.13, y + s * 0.28); c.stroke(); }
  for (let k = 0; k < drops; k++) greyDrop(x - s * 0.4 + k * s * 0.5, y + s * (1.1 + (k % 2) * 0.6), s * 0.17);
}
function greyDrop(x, y, r){
  c.fillStyle = color('space.dust'); c.strokeStyle = INK(); c.lineWidth = 4;
  c.beginPath(); c.moveTo(x, y - r * 1.6); c.bezierCurveTo(x + r * 0.2, y - r * 0.9, x + r, y - r * 0.4, x + r, y + r * 0.2); c.arc(x, y + r * 0.2, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * 0.4, x - r * 0.2, y - r * 0.9, x, y - r * 1.6); c.fill(); c.stroke();
  c.fillStyle = alpha('earth.snow', 0.8); c.beginPath(); c.ellipse(x - r * 0.35, y, r * 0.18, r * 0.3, -0.4, 0, 7); c.fill();
}
/* a gift: a paint pot in a ring; triple (three drops at once) or buddy (a little paint plane flies with you) */
function gift(x, y, kind){
  const g = c.createRadialGradient(x, y, 10, x, y, 110); g.addColorStop(0, alpha('earth.snow', 0.9)); g.addColorStop(1, alpha('earth.snow', 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, 110, 0, 7); c.fill();
  c.lineWidth = 8; c.strokeStyle = color('ui.gold'); c.beginPath(); c.arc(x, y, 62, 0, 7); c.stroke(); c.lineWidth = 3; c.strokeStyle = INK(); c.beginPath(); c.arc(x, y, 67, 0, 7); c.stroke();
  if (kind === 'buddy'){ buddyPlane(x, y, 0.3, color('ui.gold')); return; }
  c.fillStyle = color('toy.steel'); c.lineWidth = 4; rr(c, x - 30, y - 18, 60, 48, 10); c.fill(); c.stroke();
  ['thing.orange', 'thing.teal', 'ui.gold'].forEach((n, i) => drop(x - 22 + i * 22, y - 50 + (i === 1 ? -10 : 0), 10, color(n)));
}

/* ---------- the Big Balloon: a giant grey hot-air balloon, sleepy, that everyone paints stripe by stripe ---------- */
const GORES = ['thing.scarlet', 'ui.gold', 'thing.teal', 'thing.orange', 'thing.scarlet', 'ui.gold', 'thing.teal', 'thing.orange'];
function bigBalloon(x, y, s, painted, mood = 0){
  /* painted: how many of the eight stripes have their colour back (from the middle out) */
  const order = [3, 4, 2, 5, 1, 6, 0, 7], on = new Set(order.slice(0, painted));
  c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.ellipse(x + 120, y + s * 1.9, s * 0.7, s * 0.4, 0, 0, 7); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 5;
  /* ropes and basket */
  c.beginPath(); c.moveTo(x - s * 0.5, y + s * 0.8); c.lineTo(x - s * 0.18, y + s * 1.25); c.moveTo(x + s * 0.5, y + s * 0.8); c.lineTo(x + s * 0.18, y + s * 1.25); c.stroke();
  c.fillStyle = on.size >= 8 ? color('room.wood') : color('shade.light'); rr(c, x - s * 0.2, y + s * 1.2, s * 0.4, s * 0.28, 12); c.fill(); c.stroke();
  /* the envelope: eight stripes, each grey until painted */
  const env = () => { c.beginPath(); c.moveTo(x, y + s * 0.95); c.bezierCurveTo(x - s * 0.55, y + s * 0.6, x - s * 1.05, y + s * 0.1, x - s * 1.0, y - s * 0.45); c.bezierCurveTo(x - s * 0.95, y - s * 1.25, x + s * 0.95, y - s * 1.25, x + s * 1.0, y - s * 0.45); c.bezierCurveTo(x + s * 1.05, y + s * 0.1, x + s * 0.55, y + s * 0.6, x, y + s * 0.95); c.closePath(); };
  c.save(); env(); c.clip();
  GORES.forEach((n, k) => { const x0 = x - s * 1.05 + k * s * 0.2625; if (!on.has(k)) c.filter = GREY; c.fillStyle = color(n); c.fillRect(x0, y - s * 1.2, s * 0.2625 + 1, s * 2.3); c.filter = 'none'; });
  c.fillStyle = alpha('earth.snow', 0.25); c.beginPath(); c.ellipse(x - s * 0.45, y - s * 0.5, s * 0.2, s * 0.35, -0.4, 0, 7); c.fill();
  c.restore(); env(); c.lineWidth = 6; c.strokeStyle = INK(); c.stroke();
  c.strokeStyle = alpha('shade.ink', 0.35); c.lineWidth = 3; for (let k = 1; k < 8; k++){ const xx = x - s * 1.05 + k * s * 0.2625; c.beginPath(); c.moveTo(xx, y - s * 0.95); c.quadraticCurveTo(xx + (xx - x) * 0.05, y, x + (xx - x) * 0.3, y + s * 0.85); c.stroke(); }
  /* the face: sleepy and droopy, waking to a big grin as the colour comes back */
  const e = s * 0.3, ey = y - s * 0.12; c.strokeStyle = INK(); c.fillStyle = INK(); c.lineCap = 'round'; c.lineWidth = s * 0.05;
  if (mood < 0.5){ for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * e, ey, s * 0.1, 0.2, Math.PI - 0.2); c.stroke(); } c.beginPath(); c.ellipse(x, y + s * 0.2, s * 0.08, s * 0.06, 0, 0, 7); c.fill(); }
  else { for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * e, ey, s * 0.1, 0, 7); c.fill(); c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + d * e + s * 0.03, ey - s * 0.035, s * 0.035, 0, 7); c.fill(); c.fillStyle = INK(); }
    c.beginPath(); c.moveTo(x - s * 0.3, y + s * 0.1); c.quadraticCurveTo(x, y + s * (mood >= 1 ? 0.55 : 0.4), x + s * 0.3, y + s * 0.1); c.closePath(); c.fill(); }
  c.fillStyle = alpha('toy.pink', 0.5); c.beginPath(); c.arc(x - s * 0.55, y + s * 0.08, s * 0.11, 0, 7); c.arc(x + s * 0.55, y + s * 0.08, s * 0.11, 0, 7); c.fill();
  if (mood < 0.5){ c.font = `800 ${Math.round(s * 0.22)}px ${FONT}`; c.fillStyle = alpha('shade.ink', 0.6); c.textAlign = 'center'; c.fillText('z', x + s * 0.9, y - s * 0.85); c.fillText('z', x + s * 1.1, y - s * 1.05); }
}
/* the shared paint bar (one bar for everyone, no per-child numbers): grey to a rainbow */
function paintBar(x, y, w, v){
  c.fillStyle = color('shade.card'); rr(c, x - w / 2 - 30, y - 36, w + 60, 72, 36); c.fill();
  c.fillStyle = color('shade.line'); rr(c, x - w / 2, y - 16, w, 32, 16); c.fill();
  c.save(); rr(c, x - w / 2, y - 16, Math.max(32, w * v), 32, 16); c.clip();
  GORES.slice(0, 4).forEach((n, k) => { c.fillStyle = color(n); c.fillRect(x - w / 2 + k * w / 4, y - 16, w / 4 + 1, 32); }); c.restore();
  c.lineWidth = 4; c.strokeStyle = INK(); rr(c, x - w / 2, y - 16, w, 32, 16); c.stroke();
}

/* ---------- the HUD (the shell's: faces, clock, the move card, a hint) ---------- */
function hud(n, { clock = '0:40', count = null, seat0 = 0 } = {}){
  const s = 78, y = 108; for (let i = 0; i < n; i++){ const x = 70 + i * (s + 18); c.fillStyle = color('shade.card'); rr(c, x - s / 2 - 8, y - s / 2 - 8, s + 16, s + 16, 26); c.fill(); portrait(c, x, y, s, lookOf(SEATS[n === 1 ? seat0 : i], 'smile')); }
  c.font = `800 58px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.card'); rr(c, W / 2 - 100, 70, 200, 80, 40); c.fill(); c.fillStyle = INK(); c.fillText(clock, W / 2, 112);
  if (count != null){ c.font = `800 46px ${FONT}`; c.textAlign = 'left'; c.fillText(String(count), 126, 112); }
}
function card(pose, t = 0.4){ const K = 170, x = W - 130, y = 150; c.fillStyle = alpha('shade.ink', 0.15); rr(c, x - K / 2 - 4, y - K / 2 + 6, K + 8, K + 8, 30); c.fill(); drawCard(c, pose, K, x, y, t); }
function hint(text, x, y){
  c.font = `700 40px ${FONT}`; const w = c.measureText(text).width + 60;
  c.fillStyle = color('shade.card'); rr(c, x - w / 2, y - 34, w, 68, 34); c.fill(); c.lineWidth = 4; c.strokeStyle = alpha('shade.ink', 0.25); c.stroke();
  c.fillStyle = INK(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 2);
}
function score(x, y, text, seat){ c.font = `900 54px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = INK(); c.strokeText(text, x, y); c.fillStyle = seat == null ? color('ui.gold') : fav(SEATS[seat]); c.fillText(text, x, y); }

/* ======================= the frames ======================= */
const xs4 = [W * 0.2, W * 0.4, W * 0.6, W * 0.8];

function cover(){
  paintedTown({ seed: 4, park: true }, [], { below: H * 0.5 });
  xs4.forEach((x, i) => { const y = PLANE_Y - 70 - (i % 2) * 50; shots(x, y, i, { n: 3, gap: 120 }); plane(x, y, i, { s: 0.85, tilt: (i - 1.5) * 0.06 }); });
  lettering(c, W, H, 1, 'Paint Plane', H * 0.2, 0.62);
}

/* one child alone: step side to side to steer, paint drops fall by themselves; each roof it hits gets its real colour back; their own count stays (0088) */
function solo(){
  paintedTown({ seed: 6 }, [[3, 105, 1, true], [13, 110, 1, false], [4, 95, 1, false], [2, 90, 1, false]]);
  score(1390, 330, '+1', 1);
  gift(760, 640, 'triple');
  shots(1390, PLANE_Y, 1, { n: 3, gap: 130 });
  plane(1390, PLANE_Y, 1, { s: 1.1, tilt: 0.08, charge: 0.35 });
  c.strokeStyle = alpha('earth.snow', 0.9); c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(1130, PLANE_Y + 60); c.lineTo(1230, PLANE_Y + 60); c.moveTo(1110, PLANE_Y + 60); c.lineTo(1080, PLANE_Y + 60); c.stroke();
  hint('Step to steer!', 860, PLANE_Y - 10);
  card('side', 0.6);
  hud(1, { clock: '0:08', count: 14, seat0: 1 });
}

/* four children: each plane sits above where its child stands; the park and pond scroll past, patches of real colour where paint landed, rings in each child's colour on the fresh ones */
function four(){
  paintedTown({ seed: 9, park: true }, [[1, 105, 0, true], [11, 100, 0, false], [2, 100, 1, true], [12, 95, 1, false], [3, 125, 2, true], [4, 105, 3, true], [14, 100, 3, false]]);
  drizzle(1350, 230, 70, { tint: 2 });
  gift(620, 620, 'buddy');
  xs4.forEach((x, i) => { shots(x, PLANE_Y, i, { n: 3, gap: 140, spread: i === 2 }); plane(x, PLANE_Y, i, { s: 0.85, tilt: [0.06, -0.04, 0, 0.05][i], buddy: i === 0, triple: i === 2, charge: [0.6, 0.3, 0.8, 0.5][i] }); });
  hud(4, { clock: '0:41' });
}

/* both arms up: a Rainbow Burst. A wave of every colour rolls up from the planes and paints the whole screen at once */
function burst(){
  const wave = H * 0.28;
  paintedTown({ seed: 12, fair: true }, [], { below: wave });
  ['thing.scarlet', 'thing.orange', 'ui.gold', 'thing.teal', 'sea.far'].forEach((n, k) => { c.strokeStyle = alpha(n, 0.85); c.lineWidth = 30; c.beginPath(); for (let x = 0; x <= W; x += 40) c.lineTo(x, wave + 20 + k * 28 + Math.sin(x / 90) * 26); c.stroke(); });
  confetti(c, 40, { x: 0, y: wave - 120, w: W, h: 300 }, 4);
  xs4.forEach((x, i) => plane(x, PLANE_Y, i, { s: 0.85, pose: i === 1 ? 'reach' : 'stand', face: 'joy', glow: i === 1 }));
  lettering(c, W, H, 1, 'Rainbow Burst!', H * 0.5, 0.42);
  card('reach', 0.7);
  hud(4, { clock: '0:34' });
}

/* a bump: green flew into a grey drop. A squash, a boing, three little stars; nothing is lost and the plane keeps flying and painting */
function bump(){
  paintedTown({ seed: 15 }, [[1, 105, 0, false], [4, 105, 3, false], [3, 100, 2, true], [13, 100, 2, false]]);
  drizzle(800, 260, 80, { drops: 2 }); drizzle(1500, 200, 70, { drops: 1 }); drizzle(300, 160, 64, { happy: true });
  const gx = xs4[1];
  for (let k = 0; k < 6; k++){ const a = -Math.PI + k * Math.PI / 5; c.fillStyle = color('space.dust'); c.strokeStyle = INK(); c.lineWidth = 3; c.beginPath(); c.arc(gx + Math.cos(a) * 130, PLANE_Y - 150 + Math.sin(a) * 60, 12, 0, 7); c.fill(); c.stroke(); }
  for (let k = 0; k < 3; k++){ c.save(); c.translate(gx - 60 + k * 60, PLANE_Y - 250 - (k % 2) * 24); c.rotate(k); c.fillStyle = color('ui.gold'); c.strokeStyle = INK(); c.lineWidth = 3; c.beginPath(); for (let j = 0; j < 10; j++){ const a = -Math.PI / 2 + j * Math.PI / 5, q = j % 2 ? 9 : 18; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); c.restore(); }
  c.font = `900 66px ${FONT}`; c.textAlign = 'center'; c.lineWidth = 10; c.strokeStyle = INK(); c.strokeText('boing!', gx + 210, PLANE_Y - 250); c.fillStyle = color('earth.snow'); c.fillText('boing!', gx + 210, PLANE_Y - 250);
  xs4.forEach((x, i) => { if (i !== 1) shots(x, PLANE_Y, i, { n: 3, gap: 140 }); plane(x, PLANE_Y + (i === 1 ? 20 : 0), i, { s: 0.85, tilt: i === 1 ? -0.22 : 0, boing: i === 1 ? 0.6 : 0, face: i === 1 ? 'wow' : 'smile' }); });
  hint('Dodge the grey drops!', W / 2, H * 0.45);
  hud(4, { clock: '0:29' });
}

/* the boss: the Big Balloon drifts in, grey and sleepy. Every drop that lands fills one shared bar and brings back a stripe of colour; it always finishes by 1:16 */
function boss(){
  paintedTown({ seed: 18, fair: true }, [[0, 110, 0, false], [4, 110, 3, false], [1, 100, 1, false], [3, 100, 2, false], [11, 100, 1, false]]);
  bigBalloon(W / 2, H * 0.43, 190, 4, 0.6);
  paintBar(W / 2, 64 + 120, 620, 0.55);
  xs4.forEach((x, i) => { const tx = W / 2 + (x - W / 2) * 0.35; for (let k = 0; k < 3; k++){ const u = 0.25 + k * 0.25; drop(x + (tx - x) * u, PLANE_Y - 150 - (PLANE_Y - 150 - H * 0.5) * u, 17, fav(SEATS[i])); }
    plane(x, PLANE_Y, i, { s: 0.85, tilt: (1.5 - i) * 0.05, charge: [0.9, 0.5, 0.7, 1][i], glow: i === 3 }); });
  hud(4, { clock: '1:01' });
}

/* the finale: the camera rises and the whole town shows in its real colours, the Big Balloon beaming in every stripe */
function finale(){
  c.fillStyle = color('meadow.lawn'); c.fillRect(0, 0, W, H);
  for (let ix = -1; ix <= 1; ix++) for (let iy = -1; iy <= 1; iy++){ const A = off(), a = A.getContext('2d'); town(a, { seed: 21 + ix * 3 + iy * 7, park: (ix + iy) % 2 === 0, fair: ix === 0 && iy === 1 });
    c.drawImage(A, W * 0.5 + (ix - 0.5) * W * 0.5, H * 0.5 + (iy - 0.5) * H * 0.5, W * 0.5, H * 0.5); }
  rays(c, W / 2, H * 0.4, 1400, 18, 0.1, 0.12);
  bigBalloon(W / 2, H * 0.38, 190, 8, 1);
  confetti(c, 50, { x: 0, y: 60, w: W, h: 560 }, 12);
  xs4.forEach((x, i) => plane(x, PLANE_Y + 20, i, { s: 0.6, pose: 'reach', face: 'joy' }));
  lettering(c, W, H, 1, 'Hooray!', H * 0.68, 0.42);
  hud(4, { clock: '1:27' });
}

const FRAMES = { cover, solo, four, burst, bump, boss, finale };
function sheet(){
  c.fillStyle = color('shade.ink'); c.fillRect(0, 0, W, H);
  const list = Object.keys(FRAMES), cols = 3, gw = (W - 60) / cols, gh = gw * 9 / 16, sc = 0.78, gw2 = gw * sc, gh2 = gh * sc;
  list.forEach((f, i) => { const col = i % cols, row = Math.floor(i / cols), x = 15 + col * (gw + 15) + (gw - gw2) / 2, y = 20 + row * (gh2 + 60);
    c.save(); c.translate(x, y); c.scale(gw2 / W, gh2 / H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); FRAMES[f](); c.restore();
    c.font = `700 28px ${FONT}`; c.fillStyle = color('earth.snow'); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(f, x + 6, y + gh2 + 34); });
}
await document.fonts.load(`900 40px ${FONT}`); await document.fonts.load(`700 40px ${FONT}`);
(frame === 'sheet' ? sheet : FRAMES[frame])();
window.__ready = true;
