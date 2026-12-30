/* Lost Alien Ship look stills (mock-up only, nothing here is in the app): see tools/lost-alien-ship-mock.mjs and docs/lost-alien-ship/README.md.
   Every colour is a palette name; the players are the real Cubo body (avatar-art.js), big words are the real lettering (results-stage.js).
   Zib (the alien) and the ship are new art, drawn here for the first time. */
import { color, alpha } from '../src/games/assets/palette.js';
import { lettering } from '../src/games/results-stage.js';
import { portrait } from '../src/toolbox/avatar-art.js';
import { cubo, lookOf, confetti, sparkle, rr, INK, FONT, rnd } from './gifts-mock-art.js';

const W = 1920, H = 1080, cv = document.getElementById('c'), c = cv.getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'cover';
const SEATS = ['sky', 'green', 'yellow', 'pink'];
const fav = (s) => color('fav.' + s);
const FLOOR = H * 0.95, WALL_BASE = H * 0.66;
const WIRE = 'thing.teal';   /* the wires and plugs; the fuel is teal too (one object colour per room keeps it simple) */
const ZIB = 'thing.orange';  /* Zib's body */

/* ---------- the inside of the ship ---------- */
function room({ lamps = 0, of = 3, door = true, porthole = true } = {}){
  /* the ceiling: a soft dome with little lights */
  const g = c.createLinearGradient(0, 0, 0, WALL_BASE); g.addColorStop(0, color('space.glow')); g.addColorStop(0.28, color('shade.mid')); g.addColorStop(0.3, color('shade.light')); g.addColorStop(1, color('shade.paper'));
  c.fillStyle = g; c.fillRect(0, 0, W, WALL_BASE);
  c.fillStyle = color('night.star'); for (let x = 60; x < W; x += 120){ c.globalAlpha = 0.55; c.beginPath(); c.arc(x, H * 0.07 + Math.sin(x) * 10, 6, 0, 7); c.fill(); } c.globalAlpha = 1;
  /* the rib arches of the hull */
  c.strokeStyle = alpha('shade.mid', 0.5); c.lineWidth = 22;
  for (const x of [W * 0.08, W * 0.92]){ c.beginPath(); c.moveTo(x, WALL_BASE); c.quadraticCurveTo(x + (x < W / 2 ? 60 : -60), H * 0.25, W / 2 + (x < W / 2 ? -300 : 300), H * 0.15); c.stroke(); }
  /* wall panels */
  c.fillStyle = alpha('shade.card', 0.55); c.strokeStyle = alpha('shade.mid', 0.35); c.lineWidth = 4;
  for (let i = 0; i < 6; i++){ const x = 30 + i * 320; rr(c, x, H * 0.36, 280, H * 0.26, 26); c.fill(); c.stroke(); }
  if (porthole){ for (const x of [W * 0.13, W * 0.87]) window_(x, H * 0.36, 90); }
  if (door) shipDoor(W / 2, WALL_BASE, lamps, of);
  /* the floor: a calm lilac deck with a light stripe */
  const f = c.createLinearGradient(0, WALL_BASE, 0, H); f.addColorStop(0, color('shade.mid')); f.addColorStop(1, color('shade.light'));
  c.fillStyle = f; c.fillRect(0, WALL_BASE, W, H - WALL_BASE);
  c.strokeStyle = alpha('shade.card', 0.35); c.lineWidth = 3; for (let k = 1; k < 5; k++){ const y = WALL_BASE + (H - WALL_BASE) * (k / 5) ** 1.4; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.fillStyle = alpha('shade.shadow', 0.25); c.fillRect(0, WALL_BASE, W, 10);
}
function window_(x, y, r, { planet = true } = {}){
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
  c.fillStyle = color('space.deep'); c.fillRect(x - r, y - r, r * 2, r * 2);
  const s = rnd(x | 0); c.fillStyle = color('space.star'); for (let i = 0; i < 14; i++){ c.beginPath(); c.arc(x - r + s() * r * 2, y - r + s() * r * 2, 1.5 + s() * 2, 0, 7); c.fill(); }
  if (planet){ c.fillStyle = color('space.planet'); c.beginPath(); c.arc(x + r * 0.35, y + r * 0.3, r * 0.35, 0, 7); c.fill(); }
  c.restore();
  c.lineWidth = 14; c.strokeStyle = color('toy.steel'); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.lineWidth = 4; c.strokeStyle = INK(); c.beginPath(); c.arc(x, y, r + 7, 0, 7); c.stroke();
}
/* the room's way out: a round-topped door with its lamps; every lamp lit = it slides open */
function shipDoor(x, base, lamps, of, open = 0){
  const w = 300, h = 380;
  c.save(); c.lineJoin = 'round';
  c.fillStyle = color('shade.mid'); rr(c, x - w / 2 - 24, base - h - 24, w + 48, h + 24, 70); c.fill();
  c.fillStyle = color('space.deep'); rr(c, x - w / 2, base - h, w, h, 56); c.fill();
  const half = (w / 2) * (1 - open);
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 5;
  rr(c, x - w / 2, base - h, half, h, 20); c.fill(); c.stroke(); rr(c, x + w / 2 - half, base - h, half, h, 20); c.fill(); c.stroke();
  /* the lamps over it */
  for (let i = 0; i < of; i++){ const lx = x + (i - (of - 1) / 2) * 76, ly = base - h - 70, on = i < lamps;
    if (on){ const rg = c.createRadialGradient(lx, ly, 4, lx, ly, 60); rg.addColorStop(0, alpha('ui.gold', 0.8)); rg.addColorStop(1, alpha('ui.gold', 0)); c.fillStyle = rg; c.beginPath(); c.arc(lx, ly, 60, 0, 7); c.fill(); }
    c.fillStyle = on ? color('ui.gold') : color('shade.shadow'); c.beginPath(); c.arc(lx, ly, 22, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = INK(); c.stroke(); }
  c.restore();
}

/* ---------- Zib, the lost alien: round and orange, one big eye, two bobbly feelers, floats on a little hover ring ---------- */
function zib(x, y, s, { face = 'smile', arm = 'down', arm2 = 'down', look = 0, tilt = 0, glow = true } = {}){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s / 100, s / 100); c.lineJoin = 'round'; c.lineCap = 'round';
  /* the hover ring and its glow */
  if (glow){ const rg = c.createRadialGradient(0, 70, 4, 0, 70, 90); rg.addColorStop(0, alpha('ui.gold', 0.55)); rg.addColorStop(1, alpha('ui.gold', 0)); c.fillStyle = rg; c.beginPath(); c.ellipse(0, 78, 90, 34, 0, 0, 7); c.fill(); }
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.ellipse(0, 62, 52, 14, 0, 0, 7); c.fill(); c.stroke();
  /* feelers */
  for (const d of [-1, 1]){ c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.moveTo(d * 22, -48); c.quadraticCurveTo(d * 30, -90, d * 46, -100); c.stroke();
    c.fillStyle = color('ui.gold'); c.beginPath(); c.arc(d * 48, -102, 12, 0, 7); c.fill(); c.lineWidth = 5; c.stroke(); }
  /* arms */
  const armTo = (d, a) => { const ends = { down: [d * 62, 34], up: [d * 70, -60], point: [d * 92, -8], wave: [d * 66, -70] };
    const [ex, ey] = ends[a]; c.strokeStyle = INK(); c.lineWidth = 22; c.beginPath(); c.moveTo(d * 40, 8); c.quadraticCurveTo(d * 60, 0, ex, ey); c.stroke();
    c.strokeStyle = color(ZIB); c.lineWidth = 13; c.stroke(); c.fillStyle = color(ZIB); c.beginPath(); c.arc(ex, ey, 11, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = INK(); c.stroke(); };
  armTo(-1, arm); armTo(1, arm2);
  /* body: a soft round bean */
  c.fillStyle = color(ZIB); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.ellipse(0, 4, 54, 60, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('earth.peach'); c.beginPath(); c.ellipse(0, 26, 32, 28, 0, 0, 7); c.fill();
  /* the big eye */
  c.fillStyle = color('shade.card'); c.beginPath(); c.ellipse(0, -16, 26, 28, 0, 0, 7); c.fill(); c.lineWidth = 5; c.stroke();
  if (face === 'happy'){ c.lineWidth = 7; c.beginPath(); c.arc(look * 8, -10, 14, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  else { c.fillStyle = INK(); c.beginPath(); c.arc(look * 9, -14, 13, 0, 7); c.fill(); c.fillStyle = color('shade.card'); c.beginPath(); c.arc(look * 9 + 5, -19, 4.5, 0, 7); c.fill(); }
  /* mouth and cheeks */
  c.strokeStyle = INK(); c.lineWidth = 5;
  if (face === 'oh'){ c.fillStyle = INK(); c.beginPath(); c.ellipse(0, 22, 8, 10, 0, 0, 7); c.fill(); }
  else { c.beginPath(); c.arc(0, 14, face === 'smile' ? 12 : 16, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
  c.fillStyle = alpha('ui.go', 0.35); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 32, 12, 9, 6, 0, 0, 7); c.fill(); }
  c.restore();
}

/* ---------- puzzle pieces ---------- */
/* a plug socket floating where a hand can reach it. state: 'off' (dim), 'lit' (waiting: glows and pulses), 'hint' (lit plus a ghost hand going to it), 'done' (plugged: sparks) */
function plug(x, y, state = 'off', col = WIRE){
  const R = 44;
  if (state !== 'off'){ const rg = c.createRadialGradient(x, y, 10, x, y, 120); rg.addColorStop(0, alpha('ui.gold', state === 'done' ? 0.7 : 0.55)); rg.addColorStop(1, alpha('ui.gold', 0)); c.fillStyle = rg; c.beginPath(); c.arc(x, y, 120, 0, 7); c.fill(); }
  c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.stroke();
  c.fillStyle = state === 'off' ? color('shade.shadow') : color('ui.gold'); c.beginPath(); c.arc(x, y, R * 0.55, 0, 7); c.fill(); c.lineWidth = 4; c.stroke();
  c.fillStyle = INK(); for (const d of [-1, 1]){ rr(c, x + d * 9 - 4, y - 12, 8, 24, 3); c.fill(); }
  if (state === 'lit' || state === 'hint'){ c.lineWidth = 7; c.strokeStyle = color('shade.card'); c.beginPath(); c.arc(x, y, R + 22, 0, 7); c.stroke(); }
  if (state === 'done') for (let k = 0; k < 5; k++) sparkle(c, x + Math.cos(k * 1.3) * 70, y + Math.sin(k * 1.3) * 60, 14, k % 2 ? 'ui.gold' : 'earth.snow', k);
}
/* the ghost hand that drifts toward a plug when nobody has touched it for a few seconds (the automatic hint: no words) */
function ghostHand(x, y, dir = 1){
  c.save(); c.translate(x, y); c.scale(dir, 1); c.globalAlpha = 0.75;
  c.fillStyle = color('shade.card'); c.strokeStyle = color('shade.mid'); c.lineWidth = 5; c.setLineDash([12, 9]);
  c.beginPath(); c.ellipse(0, 0, 34, 40, 0, 0, 7); c.fill(); c.stroke();
  for (let k = 0; k < 4; k++){ rr(c, -30 + k * 17, -78, 14, 46, 7); c.fill(); c.stroke(); }
  rr(c, -58, -20, 40, 15, 7); c.fill(); c.stroke();
  c.setLineDash([]); c.restore();
  /* motion dashes behind it */
  c.strokeStyle = alpha('shade.card', 0.8); c.lineWidth = 6; c.lineCap = 'round'; for (let k = 0; k < 3; k++){ c.beginPath(); c.moveTo(x - dir * (60 + k * 8), y - 30 + k * 26); c.lineTo(x - dir * (110 + k * 8), y - 30 + k * 26); c.stroke(); }
}
/* a wire from a to b with a droop; how far along it is lit (0..1) from each end */
function wire(ax, ay, bx, by, litA = 0, litB = 0){
  const mx = (ax + bx) / 2, my = Math.max(ay, by) + 90, pt = (u) => [(1 - u) ** 2 * ax + 2 * (1 - u) * u * mx + u * u * bx, (1 - u) ** 2 * ay + 2 * (1 - u) * u * my + u * u * by];
  c.lineCap = 'round'; c.strokeStyle = INK(); c.lineWidth = 20; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, bx, by); c.stroke();
  c.strokeStyle = color(WIRE, 'shade'); c.lineWidth = 11; c.stroke();
  const seg = (u0, u1) => { c.strokeStyle = color('ui.gold'); c.lineWidth = 12; c.beginPath(); for (let k = 0; k <= 20; k++){ const [x, y] = pt(u0 + (u1 - u0) * k / 20); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); };
  if (litA) seg(0, litA); if (litB) seg(1 - litB, 1);
  if (litA + litB >= 1){ const [x, y] = pt(0.5); for (let k = 0; k < 6; k++) sparkle(c, x + Math.cos(k) * 46, y - 20 + Math.sin(k * 2) * 30, 16, k % 2 ? 'ui.gold' : 'earth.snow', k); }
  else if (litA){ const [x, y] = pt(litA); sparkle(c, x, y, 20, 'earth.snow'); }
}
/* the broken panel on the back wall that the wires mend */
function panel(x, y, fixed = 0.4){
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 6; rr(c, x - 170, y - 110, 340, 220, 30); c.fill(); c.stroke();
  for (let i = 0; i < 6; i++){ const on = i / 6 < fixed; c.fillStyle = on ? color('ui.gold') : color('shade.shadow'); c.beginPath(); c.arc(x - 120 + i * 48, y - 60, 15, 0, 7); c.fill(); c.lineWidth = 4; c.stroke(); }
  c.fillStyle = color('space.deep'); rr(c, x - 130, y - 25, 260, 105, 18); c.fill();
  c.strokeStyle = color('ui.gold'); c.lineWidth = 6; c.beginPath(); for (let k = 0; k <= 40; k++){ const xx = x - 115 + k * 5.75, yy = y + 28 + Math.sin(k * 0.6) * 26 * fixed; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
}
/* a springy pump under a child: a mushroom-shaped plunger on a spring; pressed 0..1 */
function pump(x, base, pressed = 0, col = WIRE){
  const h = 120 - pressed * 55;
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 5; rr(c, x - 70, base - 26, 140, 30, 12); c.fill(); c.stroke();
  c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); for (let k = 0; k <= 8; k++){ const yy = base - 26 - (h - 30) * k / 8; c.lineTo(x + (k % 2 ? 22 : -22), yy); } c.stroke();
  c.fillStyle = color(col); c.lineWidth = 6; c.beginPath(); c.ellipse(x, base - h, 76, 26, 0, Math.PI, 0); c.lineTo(x + 76, base - h + 8); c.lineTo(x - 76, base - h + 8); c.closePath(); c.fill(); c.stroke();
  if (pressed > 0.5){ c.strokeStyle = alpha('shade.card', 0.9); c.lineWidth = 6; c.lineCap = 'round'; for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * 90, base - h); c.lineTo(x + d * 130, base - h - 18); c.stroke(); c.beginPath(); c.moveTo(x + d * 92, base - h + 22); c.lineTo(x + d * 135, base - h + 22); c.stroke(); } }
}
function blob(x, y, r, col = WIRE){ c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = alpha('shade.card', 0.6); c.beginPath(); c.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, 7); c.fill(); }
function bubble(x, y, r){ c.strokeStyle = alpha('shade.card', 0.9); c.lineWidth = 4; c.fillStyle = alpha('shade.card', 0.18); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = alpha('shade.card', 0.8); c.beginPath(); c.arc(x - r * 0.4, y - r * 0.4, r * 0.18, 0, 7); c.fill(); }
/* the big fuel tank: a glass capsule, filled to `fill` */
function tank(x, y, w, h, fill){
  c.save(); rr(c, x - w / 2, y - h / 2, w, h, w / 2); c.clip();
  c.fillStyle = alpha('shade.card', 0.45); c.fillRect(x - w / 2, y - h / 2, w, h);
  const top = y + h / 2 - h * fill; c.fillStyle = color(WIRE); c.beginPath(); c.moveTo(x - w / 2, top); for (let k = 0; k <= 10; k++) c.lineTo(x - w / 2 + w * k / 10, top + Math.sin(k * 1.4) * 8); c.lineTo(x + w / 2, y + h / 2); c.lineTo(x - w / 2, y + h / 2); c.fill();
  for (let k = 0; k < 7; k++) bubble(x - w * 0.3 + (k * 37) % (w * 0.6), top + 30 + (k * 53) % (h * fill - 40), 8 + (k % 3) * 4);
  c.restore();
  c.strokeStyle = INK(); c.lineWidth = 7; rr(c, x - w / 2, y - h / 2, w, h, w / 2); c.stroke();
  c.strokeStyle = alpha('shade.card', 0.8); c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - w * 0.3, y - h * 0.3); c.lineTo(x - w * 0.3, y + h * 0.1); c.stroke();
  /* fill marks */
  for (let k = 1; k < 4; k++){ c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.moveTo(x + w / 2 - 30, y + h / 2 - h * k / 4); c.lineTo(x + w / 2 - 6, y + h / 2 - h * k / 4); c.stroke(); }
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 6; rr(c, x - w / 2 - 20, y - h / 2 - 34, w + 40, 44, 18); c.fill(); c.stroke(); rr(c, x - w / 2 - 20, y + h / 2 - 10, w + 40, 44, 18); c.fill(); c.stroke();
}
/* a pipe along a path of points */
function pipe(pts, lit = []){
  c.lineCap = 'round'; c.lineJoin = 'round';
  const path = () => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
  path(); c.strokeStyle = INK(); c.lineWidth = 36; c.stroke(); path(); c.strokeStyle = color('toy.steel'); c.lineWidth = 24; c.stroke();
  for (const u of lit){ /* a fuel blob riding the pipe at u (0..1 along it) */
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++){ const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let at = u * L; for (let i = 0; i < seg.length; i++){ if (at <= seg[i]){ const f = at / seg[i]; blob(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, 15); break; } at -= seg[i]; } }
}

/* ---------- people and HUD ---------- */
function spot(x, w, col, a = 0.3){
  c.lineWidth = 8; c.strokeStyle = alpha(col, 0.9); c.beginPath(); c.ellipse(x, FLOOR, w * 0.42, 26, 0, 0, 7); c.stroke();
  const g = c.createRadialGradient(x, FLOOR, 10, x, FLOOR, w * 0.42); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.beginPath(); c.ellipse(x, FLOOR, w * 0.42, 26, 0, 0, 7); c.fill();
}
function kid(seat, x, h, pose, t, face = 'smile', base = FLOOR){ cubo(c, x, base, h, { colour: SEATS[seat], face, pose, t }); }
/* a hand orb (0062): the glow ring in the player's colour */
function orb(x, y, seat, r = 30){ const col = fav(SEATS[seat]); const g = c.createRadialGradient(x, y, 4, x, y, r * 2); g.addColorStop(0, alpha(col, 0.6)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2, 0, 7); c.fill(); c.lineWidth = 8; c.strokeStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.lineWidth = 3; c.strokeStyle = color('shade.card'); c.beginPath(); c.arc(x, y, r - 7, 0, 7); c.stroke(); }
function hud(n, { clock = '0:40', count = null, solo = false } = {}){
  const s = 78, y = 108; for (let i = 0; i < n; i++){ const x = 70 + i * (s + 18); c.fillStyle = color('shade.card'); rr(c, x - s / 2 - 8, y - s / 2 - 8, s + 16, s + 16, 26); c.fill(); portrait(c, x, y, s, lookOf(SEATS[solo ? 1 : i], 'smile')); }
  c.font = `800 58px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.card'); rr(c, W / 2 - 100, 70, 200, 80, 40); c.fill(); c.fillStyle = INK(); c.fillText(clock, W / 2, 112);
  if (count != null){ c.font = `800 46px ${FONT}`; c.textAlign = 'left'; c.fillText(String(count), 126, 112); }
}
const xs4 = [W * 0.17, W * 0.39, W * 0.61, W * 0.83];
const KH = 330;  /* a child's height on screen in the four-player view */
/* hands of a child with both arms out and up (the 'cheer' arms) */
const handsOut = (x, h, base = FLOOR) => [[x - h * 0.4, base - h * 0.56], [x + h * 0.4, base - h * 0.56]];

/* ======================= the frames ======================= */

/* the cover: the ship has come down crooked in a back garden at dusk, a puff of smoke, Zib peeking out and waving */
function outside({ lift = 0 } = {}){
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('night.sky')); g.addColorStop(0.55, color('dusk.deep')); g.addColorStop(0.8, color('dusk.rose')); g.addColorStop(1, color('dusk.rose'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = rnd(11); c.fillStyle = color('night.star'); for (let i = 0; i < 60; i++){ c.globalAlpha = 0.3 + r() * 0.6; c.beginPath(); c.arc(r() * W, r() * H * 0.5, 1.5 + r() * 2.5, 0, 7); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = color('night.moon'); c.beginPath(); c.arc(W * 0.83, H * 0.17, 60, 0, 7); c.fill();
  c.fillStyle = color('night.farHills'); c.beginPath(); c.moveTo(0, H * 0.7); c.bezierCurveTo(W * 0.3, H * 0.6, W * 0.6, H * 0.72, W, H * 0.62); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  /* a fence and a tree: someone's back garden */
  c.fillStyle = color('earth.sand'); for (let x = 0; x < W; x += 70){ rr(c, x, H * 0.66, 46, 120, 14); c.fill(); } c.fillRect(0, H * 0.7, W, 18);
  c.fillStyle = color('earth.bark'); rr(c, W * 0.08, H * 0.4, 46, 300, 12); c.fill();
  c.fillStyle = color('meadow.deep'); for (const [dx, dy, rr2] of [[0, 0, 130], [-90, 50, 100], [90, 40, 110], [0, -80, 100]]){ c.beginPath(); c.arc(W * 0.08 + 23 + dx, H * 0.38 + dy, rr2, 0, 7); c.fill(); }
  c.fillStyle = color('meadow.leaf'); c.beginPath(); c.moveTo(0, H * 0.78); c.bezierCurveTo(W * 0.4, H * 0.74, W * 0.7, H * 0.8, W, H * 0.76); c.lineTo(W, H); c.lineTo(0, H); c.fill();
}
/* the ship: a round friendly saucer with a glass dome and portholes; (x, y) is the middle of its body */
function ship(x, y, s, { tilt = 0, flame = 0, smoke = false, zibAt = null, lightsOn = true } = {}){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s); c.lineJoin = 'round';
  if (flame){ for (const [d, k] of [[-1, 1], [0, 1.25], [1, 1]]){ const fx = d * 130, fy = 80; c.fillStyle = color('ui.gold'); c.beginPath(); c.moveTo(fx - 34, fy); c.quadraticCurveTo(fx, fy + 260 * flame * k, fx + 34, fy); c.fill(); c.fillStyle = color('earth.snow'); c.beginPath(); c.moveTo(fx - 16, fy); c.quadraticCurveTo(fx, fy + 140 * flame * k, fx + 16, fy); c.fill(); } }
  /* legs */
  c.strokeStyle = INK(); c.lineWidth = 12; c.lineCap = 'round'; for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * 150, 40); c.lineTo(d * 220, 130); c.stroke(); c.fillStyle = color('toy.steel'); rr(c, d * 220 - 34, 122, 68, 20, 8); c.fill(); c.lineWidth = 6; c.stroke(); c.lineWidth = 12; }
  /* the dome, with Zib inside if asked */
  c.fillStyle = alpha('sky.low', 0.85); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.ellipse(0, -40, 150, 140, 0, Math.PI, 0); c.closePath(); c.fill();
  if (zibAt === 'dome'){ c.save(); c.beginPath(); c.ellipse(0, -40, 150, 140, 0, Math.PI, 0); c.closePath(); c.clip(); zib(0, -100, 95, { face: 'happy', arm: 'down', arm2: 'wave', glow: false }); c.restore(); }
  c.beginPath(); c.ellipse(0, -40, 150, 140, 0, Math.PI, 0); c.closePath(); c.stroke();
  c.strokeStyle = alpha('shade.card', 0.9); c.lineWidth = 12; c.beginPath(); c.arc(-40, -60, 90, Math.PI * 1.15, Math.PI * 1.45); c.stroke();
  /* the saucer */
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, 330, 90, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('shade.light'); c.beginPath(); c.ellipse(0, 20, 300, 56, 0, 0, Math.PI); c.fill();
  c.fillStyle = color(ZIB); rr(c, -330, -14, 660, 26, 13); c.fill(); c.lineWidth = 5; c.stroke();
  /* round lights all along the rim */
  for (let k = -4; k <= 4; k++){ const lx = k * 66, ly = 46 - Math.abs(k) * 4; c.fillStyle = lightsOn ? (k % 2 ? color('ui.gold') : color('earth.snow')) : color('shade.shadow'); c.beginPath(); c.arc(lx, ly, 14, 0, 7); c.fill(); c.lineWidth = 4; c.stroke(); }
  c.restore();
  if (smoke){ c.fillStyle = alpha('shade.light', 0.85); for (const [dx, dy, r] of [[180, -170, 46], [230, -240, 62], [300, -320, 76]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); } }
}
function cover(){
  outside();
  ship(W * 0.53, H * 0.6, 1.05, { tilt: -0.12, smoke: true });
  /* Zib peeks round the dome, waving */
  zib(W * 0.36, H * 0.42, 150, { face: 'grin', arm: 'down', arm2: 'wave', look: -0.6, tilt: -0.15 });
  /* a loose wire and a spark: something needs mending */
  c.strokeStyle = INK(); c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.moveTo(W * 0.66, H * 0.66); c.quadraticCurveTo(W * 0.72, H * 0.8, W * 0.77, H * 0.74); c.stroke(); c.strokeStyle = color(WIRE); c.lineWidth = 10; c.stroke(); plug(W * 0.775, H * 0.735, 'lit');
  xs4.forEach((x, i) => kid(i, x + (i < 2 ? -40 : 40), 250, ['cheer', 'wave', 'reach', 'cheer'][i], 0.4, 'joy'));
  lettering(c, W, H, 1, 'Lost Alien Ship', H * 0.14, 0.52);
}

/* room 1, one child: a plug lights at each side; stretch wide and touch both. The left is plugged (the wire glows halfway), the right has been
   waiting 3 s, so the ghost hand drifts to it (the automatic hint, no words). Zib floats by the broken panel and points. */
function wiresSolo(){
  room({ lamps: 1 });
  panel(W * 0.78, H * 0.3, 0.35);
  zib(W * 0.6, H * 0.27, 140, { face: 'smile', arm: 'down', arm2: 'point', look: 0.6 });
  const x = W * 0.43, h = 380, [[lx, ly], [rx, ry]] = handsOut(x, h);
  spot(x, 480, fav('green'), 0.35);
  wire(lx - 50, ly - 40, rx + 70, ry - 40, 0.45, 0);
  plug(lx - 50, ly - 40, 'done'); plug(rx + 70, ry - 40, 'hint');
  kid(1, x, h, 'cheer', 0, 'joy');
  orb(lx - 44, ly - 34, 1); orb(rx + 4, ry - 4, 1);
  ghostHand(rx + 70, ry - 30, 1);
  hud(1, { clock: '0:12', count: 5, solo: true });
}

/* room 1, four children: the wires hang between neighbours, so every wire needs two children (both ends touched, in any order: a touched end
   stays lit until the other is touched). Left: done. Middle: blue-green's end lit, waiting for yellow. Right: just lit. A surprise: Zib's pet,
   a little round fluff, pops out of a vent. */
function wiresFour(){
  room({ lamps: 2 });
  panel(W * 0.75, H * 0.36, 0.66);
  zib(W * 0.33, H * 0.3, 120, { face: 'grin', arm: 'up', arm2: 'down', look: 0.6 });
  /* the vent and the pet */
  c.fillStyle = color('shade.mid'); rr(c, W * 0.06, H * 0.3, 140, 70, 16); c.fill(); c.strokeStyle = INK(); c.lineWidth = 5; c.stroke();
  c.fillStyle = color('earth.peach'); c.beginPath(); c.arc(W * 0.06 + 70, H * 0.3 + 10, 40, Math.PI, 0); c.fill(); c.stroke();
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(W * 0.06 + 70 + d * 14, H * 0.3 - 2, 6, 0, 7); c.fill(); }
  for (let k = 0; k < 3; k++) sparkle(c, W * 0.06 + 20 + k * 50, H * 0.3 - 50 - (k % 2) * 20, 12, 'earth.snow', k);
  const hs = xs4.map(x => handsOut(x, KH));
  const pts = [[hs[0][0][0] - 30, hs[0][0][1] - 40]]; for (let i = 0; i < 3; i++) pts.push([(hs[i][1][0] + hs[i + 1][0][0]) / 2, hs[i][1][1] - 40]); pts.push([hs[3][1][0] + 30, hs[3][1][1] - 40]);
  /* wires between the plugs above the children's hands: 0-1 done, 1-2 half, 2-3 just lit */
  wire(pts[0][0], pts[0][1], pts[1][0], pts[1][1], 1, 0);
  wire(pts[1][0], pts[1][1], pts[2][0], pts[2][1], 1, 0);
  wire(pts[2][0], pts[2][1], pts[3][0], pts[3][1], 0.5, 0);
  wire(pts[3][0], pts[3][1], pts[4][0], pts[4][1], 0, 0);
  ['done', 'done', 'done', 'lit', 'off'].forEach((s, i) => plug(pts[i][0], pts[i][1], s));
  xs4.forEach((x, i) => spot(x, 360, fav(SEATS[i]), 0.22));
  xs4.forEach((x, i) => kid(i, x, KH, i === 3 ? 'stand' : 'cheer', 0, i < 2 ? 'joy' : 'smile'));
  orb(pts[0][0] + 10, pts[0][1] + 18, 0); orb(pts[1][0] - 30, pts[1][1] + 22, 0); orb(pts[1][0] + 30, pts[1][1] + 22, 1); orb(pts[2][0] - 30, pts[2][1] + 22, 1); orb(hs[2][0][0] + 10, hs[2][0][1] - 10, 2);
  hud(4, { clock: '0:19' });
}

/* room 2: each child has a springy pump; every jump squashes it and pushes a blob of fuel up the pipe into the big shared tank. The tank is
   most of the way full. A surprise: a big bubble bursts at the top and little bubbles float round the room. */
function fuel(){
  room({ lamps: 2, door: false });
  shipDoor(W * 0.88, WALL_BASE, 2, 3);
  const tx = W * 0.5, ty = H * 0.33; tank(tx, ty, 300, 380, 0.68);
  zib(tx - 260, ty - 40, 120, { face: 'grin', arm: 'up', arm2: 'up', look: 0.6, tilt: -0.1 });
  const bases = xs4.map(x => [x, FLOOR - 6]);
  /* pipes from each pump up the wall into the tank's bottom */
  bases.forEach(([x], i) => pipe([[x + 90, FLOOR - 40], [x + 90, WALL_BASE - 20], [tx + (i - 1.5) * 60, WALL_BASE - 20], [tx + (i - 1.5) * 60, ty + 210]], i % 2 ? [0.3, 0.75] : [0.55]));
  tank(tx, ty, 300, 380, 0.68);
  for (let k = 0; k < 12; k++) bubble(W * 0.25 + (k * 157) % (W * 0.5), H * 0.08 + (k * 71) % (H * 0.2), 10 + (k % 4) * 6);
  const air = [true, false, true, true];
  bases.forEach(([x, b], i) => pump(x, b + 6, air[i] ? 0 : 0.9));
  xs4.forEach((x, i) => kid(i, x, 300, 'jump', air[i] ? 0.45 : 0.05, air[i] ? 'joy' : 'smile', FLOOR - (air[i] ? 170 : 60)));
  hud(4, { clock: '0:41' });
}

/* room 3, two children: the big screen shows space with home (a little ringed planet). Everyone leans the same way together and the dish on the
   console swings; its beam creeps toward the ring around home. The curved arrow is the automatic hint when nobody has leaned for a few seconds. */
function antenna(){
  room({ lamps: 1, door: false, porthole: false });
  /* the big screen */
  const sx = W * 0.5, sy = H * 0.33, sw = 1100, sh = 470;
  c.fillStyle = color('shade.mid'); rr(c, sx - sw / 2 - 26, sy - sh / 2 - 26, sw + 52, sh + 52, 60); c.fill(); c.strokeStyle = INK(); c.lineWidth = 6; c.stroke();
  c.save(); rr(c, sx - sw / 2, sy - sh / 2, sw, sh, 40); c.clip();
  c.fillStyle = color('space.deep'); c.fillRect(sx - sw / 2, sy - sh / 2, sw, sh);
  const r = rnd(21); c.fillStyle = color('space.star'); for (let i = 0; i < 70; i++){ c.globalAlpha = 0.4 + r() * 0.6; c.beginPath(); c.arc(sx - sw / 2 + r() * sw, sy - sh / 2 + r() * sh, 1.5 + r() * 2.5, 0, 7); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = alpha('space.nebula', 0.18); c.beginPath(); c.ellipse(sx - 330, sy - 60, 170, 80, 0.3, 0, 7); c.fill();
  /* home: a ringed planet with a little wave, and the target ring round it, a third filled */
  const hx = sx + 330, hy = sy - 60;
  c.strokeStyle = alpha('earth.snow', 0.9); c.lineWidth = 10; c.setLineDash([22, 16]); c.beginPath(); c.arc(hx, hy, 120, 0, 7); c.stroke(); c.setLineDash([]);
  c.strokeStyle = color('ui.gold'); c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.arc(hx, hy, 120, -Math.PI / 2, -Math.PI / 2 + Math.PI * 0.7); c.stroke();
  c.fillStyle = color('space.planet'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(hx, hy, 66, 0, 7); c.fill(); c.stroke();
  c.strokeStyle = color('earth.peach'); c.lineWidth = 12; c.beginPath(); c.ellipse(hx, hy, 110, 26, -0.25, 0.1, Math.PI - 0.1); c.stroke();
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(hx + d * 20, hy - 10, 7, 0, 7); c.fill(); } c.lineWidth = 5; c.strokeStyle = INK(); c.beginPath(); c.arc(hx, hy + 4, 18, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.restore();
  /* the dish on its console, tilted right toward home; Zib floating beside it */
  const dx = sx - 120, dy = WALL_BASE + 30, tilt = 0.5;
  const tipX = dx + Math.sin(tilt) * 110, tipY = dy - 70 - Math.cos(tilt) * 110;
  /* the beam from the dish's tip, swung right toward home */
  c.strokeStyle = alpha('ui.gold', 0.95); c.lineWidth = 12; c.setLineDash([4, 30]); c.lineCap = 'round'; c.beginPath(); c.moveTo(tipX, tipY); c.lineTo(hx - 90, hy + 70); c.stroke(); c.setLineDash([]);
  for (let k = 1; k < 4; k++){ c.strokeStyle = alpha('ui.gold', 0.6 / k); c.lineWidth = 5; c.beginPath(); c.arc(tipX + (hx - 90 - tipX) * 0.82, tipY + (hy + 70 - tipY) * 0.82, 20 + k * 22, -2.4, -0.5); c.stroke(); }
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 6; rr(c, dx - 100, dy - 40, 200, 90, 26); c.fill(); c.stroke();
  c.fillStyle = color('toy.steel'); rr(c, dx - 16, dy - 80, 32, 46, 8); c.fill(); c.stroke();
  c.save(); c.translate(dx, dy - 70); c.rotate(tilt);
  c.fillStyle = color('shade.card'); c.beginPath(); c.ellipse(0, -30, 130, 52, 0, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -104); c.stroke(); c.fillStyle = color('ui.gold'); c.beginPath(); c.arc(0, -110, 16, 0, 7); c.fill(); c.lineWidth = 5; c.stroke();
  c.restore();
  zib(dx + 260, dy - 150, 110, { face: 'grin', arm: 'up', arm2: 'point', look: 0.8, tilt: 0.15 });
  /* two children leaning right together, with the curved arrow hint over them */
  const ks = [W * 0.3, W * 0.7];
  ks.forEach((x, i) => spot(x, 440, fav(SEATS[i]), 0.3));
  ks.forEach((x, i) => kid(i, x, 380, 'lean', 0.95, 'joy'));
  const ax = W * 0.5, ay = H * 0.82;
  c.strokeStyle = alpha('shade.card', 0.9); c.lineWidth = 22; c.lineCap = 'round'; c.beginPath(); c.arc(ax, ay + 220, 260, -Math.PI * 0.72, -Math.PI * 0.3); c.stroke();
  const ex = ax + 260 * Math.cos(-Math.PI * 0.3), ey = ay + 220 + 260 * Math.sin(-Math.PI * 0.3);
  c.fillStyle = alpha('shade.card', 0.9); c.beginPath(); c.moveTo(ex + 36, ey + 10); c.lineTo(ex - 22, ey - 30); c.lineTo(ex - 6, ey + 42); c.closePath(); c.fill();
  hud(2, { clock: '1:04' });
}

/* the finale: everyone jumps, the engines light, the ship lifts off out of the garden, and Zib waves goodbye from the dome */
function blastOff(){
  outside();
  /* a trail of sparkles from where it was */
  for (let k = 0; k < 14; k++) sparkle(c, W * 0.5 + Math.sin(k * 1.7) * 90, H * 0.78 - k * 26, 14 + (k % 3) * 4, k % 2 ? 'ui.gold' : 'earth.snow', k);
  ship(W * 0.5, H * 0.32, 0.95, { flame: 0.9, zibAt: 'dome' });
  confetti(c, 40, { x: 0, y: 60, w: W, h: 320 }, 5);
  xs4.forEach((x, i) => kid(i, x, 300, i % 2 ? 'wave' : 'jump', 0.45, 'joy'));
  hud(4, { clock: '1:27' });
}

const FRAMES = { cover, 'wires-solo': wiresSolo, 'wires-four': wiresFour, fuel, antenna, 'blast-off': blastOff };
function sheet(){
  c.fillStyle = color('shade.ink'); c.fillRect(0, 0, W, H);
  const list = Object.keys(FRAMES), gw = (W - 60) / 3, gh = gw * 9 / 16;
  const names = { cover: 'Cover', 'wires-solo': 'Room 1: wires (one child, hint)', 'wires-four': 'Room 1: wires (four, shared)', fuel: 'Room 2: fuel pumps', antenna: 'Room 3: aim the antenna', 'blast-off': 'Finale: blast off' };
  list.forEach((f, i) => { const x = 15 + (i % 3) * (gw + 15), y = 60 + Math.floor(i / 3) * (gh + 80);
    c.save(); c.translate(x, y); c.scale(gw / W, gh / H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); FRAMES[f](); c.restore();
    c.font = `700 30px ${FONT}`; c.fillStyle = color('earth.snow'); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(names[f], x + 6, y + gh + 40); });
}
await document.fonts.load(`900 40px ${FONT}`); await document.fonts.load(`700 40px ${FONT}`);
(frame === 'sheet' ? sheet : FRAMES[frame])();
window.__ready = true;
