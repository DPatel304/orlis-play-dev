/* The canvas stills of the Wrecking Ball City mock-up (a chain-reaction game, LABS idea): see tools/wrecking-ball-mock.mjs. Mock-up only: nothing here is in the app.
   Seen from high behind the child: a toy crane's boom at the bottom whirls a big friendly ball as the child cranks their arms; a jump lets it go and it races
   down a long road to a busy junction far away, where real-looking buildings (glass towers, brick, offices, water towers, spires) topple into each other.
   Nobody is in the city. A small 3D painter projects the buildings. Every colour is a palette name. */
import { color, alpha } from '../src/games/assets/palette.js';
import { body, portrait } from '../src/toolbox/avatar-art.js';
import { POSES, FRAMES, figureCard } from '../src/games/figure.js';
import { lettering } from '../src/games/results-stage.js';
import '../src/toolbox/paper-cut.js';

/* swaying poses for the mock-up only (move-card format; the app's poses are untouched): both hands together, held out to one side at chest height */
//POSES.swayL = () => ({ lean: -0.18, arms: [[[-0.55, -0.15], [-0.75, -0.42]], [[0.05, -0.2], [-0.62, -0.45]]] });
//POSES.swayR = () => ({ lean: 0.18, arms: [[[-0.05, -0.2], [0.62, -0.45]], [[0.55, -0.15], [0.75, -0.42]]] });
POSES.letGo = () => ({ arms: [[[-0.35, -0.75], [-0.3, -1.25]], [[0.35, -0.75], [0.3, -1.25]]] });
for (const k of ['swayL', 'swayR', 'letGo']) FRAMES[k] = [[0, 'grin']];

const W = 1920, H = 1080, c = document.getElementById('c').getContext('2d');
const FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif';
const INK = () => color('shade.ink');
const SEATS = ['sky', 'green', 'yellow', 'pink'];
const PC = (i) => color('fav.' + SEATS[i]);
const OBJ = ['thing.orange', 'thing.teal', 'thing.cocoa', 'thing.scarlet'];
const look = (colour, eyes = 'dot', mouth = 'smile') => ({ colour, face: { eyes, mouth }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none' });
const rr = (x, y, w, h, q) => { c.beginPath(); c.roundRect(x, y, w, h, q); };
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const BASE = H * 0.97;
function starAt(x, y, r, fill){ c.fillStyle = fill; c.beginPath(); for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, R = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } c.closePath(); c.fill(); }
function puff(x, y, s, a = 0.9){ c.fillStyle = alpha('earth.snow', a); for (const [dx, dy, r] of [[0, 0, 1], [0.8, 0.2, 0.7], [-0.8, 0.25, 0.75], [0.3, -0.5, 0.65], [-0.4, -0.4, 0.55]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); } }
function sparkle(x, y, s, col){ c.fillStyle = col; c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill(); }
function confetti(seed, n, x0, y0, x1, y1){
  const r = rnd(seed), cols = ['ui.gold', 'earth.snow', ...OBJ];
  for (let k = 0; k < n; k++){ c.save(); c.translate(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)); c.rotate(r() * 6); c.fillStyle = color(cols[k % cols.length]); c.fillRect(-9, -4, 18, 8); c.restore(); }
}
/* the golden party block bursting: a gold star burst, a ring of confetti, a big soft puff */
function partyBurst(x, y, s){
  puff(x, y, s * 0.9, 0.85);
  c.save(); c.translate(x, y); c.fillStyle = alpha('ui.gold', 0.9); c.beginPath(); for (let k = 0; k < 20; k++){ const a = k * Math.PI / 10, R = k % 2 ? s * 0.6 : s * 1.25; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); c.fill(); c.restore();
  starAt(x, y, s * 0.45, color('earth.snow'));
  const r = rnd(5), cols = ['ui.gold', 'earth.snow', ...OBJ];
  for (let k = 0; k < 36; k++){ const a = r() * 7, d = s * (1.3 + r() * 1.4); c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8); c.rotate(r() * 6); c.fillStyle = color(cols[k % cols.length]); c.fillRect(-s * 0.09, -s * 0.04, s * 0.18, s * 0.08); c.restore(); }
}

function chain(x0, y0, x1, y1, k = 1){
  const n = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0) / (26 * k))), a = Math.atan2(y1 - y0, x1 - x0);
  for (let j = 0; j < n; j++){
    const u = (j + 0.5) / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u;
    c.save(); c.translate(x, y); c.rotate(a + (j % 2 ? Math.PI / 2 : 0)); c.strokeStyle = INK(); c.lineWidth = 9 * k; c.beginPath(); c.ellipse(0, 0, 15 * k, 8 * k, 0, 0, 7); c.stroke();
    c.strokeStyle = color('shade.mid'); c.lineWidth = 5 * k; c.stroke(); c.restore();
  }
}
/* the ball: a big, round, friendly charcoal ball with a shine, a band in the swinging child's colour and a happy face; i null = no child's colour (gold) */
function ball(x, y, r, i, { face = 'grin', spin = 0, hook = true } = {}){
  c.save(); c.translate(x, y);
  c.fillStyle = alpha('shade.shadow', 0.15); c.beginPath(); c.arc(r * 0.06, r * 0.1, r, 0, 7); c.fill();
  c.rotate(spin);
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.fillStyle = i == null ? color('ui.gold') : PC(i); c.fillRect(-r, r * 0.38, r * 2, r * 0.22); c.restore();
  c.fillStyle = alpha('earth.snow', 0.35); c.beginPath(); c.ellipse(-r * 0.38, -r * 0.42, r * 0.3, r * 0.16, -0.6, 0, 7); c.fill();
  c.fillStyle = alpha('earth.snow', 0.7); c.beginPath(); c.arc(-r * 0.5, -r * 0.55, r * 0.07, 0, 7); c.fill();
  c.strokeStyle = INK(); c.lineWidth = Math.max(2.5, r * 0.06); c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke();
  /* the face */
  c.fillStyle = color('earth.snow');
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * r * 0.28, -r * 0.08, r * 0.15, r * 0.19, 0, 0, 7); c.fill(); }
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * r * 0.28 + r * 0.03, -r * 0.05, r * 0.07, r * 0.1, 0, 0, 7); c.fill(); }
  c.strokeStyle = color('earth.snow'); c.lineWidth = Math.max(2, r * 0.07); c.lineCap = 'round';
  if (face === 'o'){ c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(0, r * 0.22, r * 0.1, r * 0.13, 0, 0, 7); c.fill(); }
  else { c.beginPath(); c.arc(0, r * 0.1, r * 0.22, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
  if (hook){ c.fillStyle = color('shade.mid'); c.strokeStyle = INK(); c.lineWidth = 3; rr(-r * 0.16, -r * 1.12, r * 0.32, r * 0.2, r * 0.05); c.fill(); c.stroke(); }
  c.restore();
}
/* the ball on its chain at angle a (radians from straight down), with the swing's arc and a power ring around it */
/* ---------- the HUD (shell look: faces top left, clock top right, the move card bottom left) ---------- */
function pills(n, score = null, dim = []){
  for (let i = 0; i < n; i++){
    const x = 60 + i * 108, y = 42;
    c.save(); if (dim.includes(i)) c.globalAlpha = 0.55;
    c.fillStyle = alpha('shade.shadow', 0.2); rr(x + 3, y + 5, 92, 92, 24); c.fill();
    c.fillStyle = color('shade.card'); rr(x, y, 92, 92, 24); c.fill();
    c.strokeStyle = PC(i); c.lineWidth = 6; rr(x + 3, y + 3, 86, 86, 21); c.stroke();
    portrait(c, x + 46, y + 46, 70, look(SEATS[i]), 0); c.restore();
  }
  if (score){ c.font = `800 56px ${FONT}`; c.textBaseline = 'middle'; c.fillStyle = INK(); c.fillText(score, 172, 90); }
}
function clock(text){
  c.save(); c.font = `800 64px ${FONT}`; c.textAlign = 'right'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = color('earth.snow'); c.lineWidth = 12; c.strokeText(text, W - 64, 90); c.fillStyle = INK(); c.fillText(text, W - 64, 90);
  c.strokeStyle = color('ui.gold'); c.lineWidth = 9; c.beginPath(); c.arc(W - 64 - 175, 90, 24, -Math.PI / 2, Math.PI * 1.1); c.stroke(); c.restore();
}
function hint(text, y = 180){
  c.save(); c.font = `800 46px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + 70; c.fillStyle = alpha('shade.card', 0.95); rr(W / 2 - w / 2, y - 38, w, 76, 38); c.fill();
  c.fillStyle = INK(); c.fillText(text, W / 2, y); c.restore();
}
/* the scoring pop-up (0092): one number, the player's colour, white with an outline */
function pop(x, y, text, i, size = 64){
  c.save(); c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = color('earth.snow'); c.lineWidth = size * 0.28; c.strokeText(text, x, y);
  c.fillStyle = i == null ? color('ui.gold') : PC(i); c.fillText(text, x, y);
  c.strokeStyle = INK(); c.lineWidth = size * 0.05; c.strokeText(text, x, y); c.restore();
}
/* the chain count: the game's own count (like Keep It Up's), a round badge that grows with the chain */
function chainCount(x, y, n, s = 1){
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.arc(4, 6, 78, 0, 7); c.fill();
  c.fillStyle = color('ui.gold'); c.beginPath(); for (let k = 0; k < 24; k++){ const a = k * Math.PI / 12, R = k % 2 ? 70 : 82; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 4; c.stroke();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, 58, 0, 7); c.fill();
  c.font = `900 64px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK(); c.fillText(String(n), 0, 2);
  /* little tumbling blocks round it instead of a word */
  for (const [a, col] of [[-2.4, 0], [-0.7, 1], [2.5, 3]]){ c.save(); c.translate(Math.cos(a) * 100, Math.sin(a) * 100); c.rotate(a); c.fillStyle = color(OBJ[col]); c.strokeStyle = INK(); c.lineWidth = 3; c.fillRect(-14, -12, 28, 24); c.strokeRect(-14, -12, 28, 24); c.fillStyle = color('sky.low'); c.fillRect(-8, -6, 6, 6); c.fillRect(2, -6, 6, 6); c.restore(); }
  c.restore();
}
const card = (pose) => figureCard(c, W, H, pose, 0.4, { age: 2 });
const moment = (text, y = H * 0.24, k = 0.6) => lettering(c, W, H, 2, text, y, k);
const kid = (i, x, h, pose, opts = {}) => body(c, x, BASE, h, look(SEATS[i], opts.eyes || 'dot', opts.mouth || 'smile'), opts.t || 0, pose, { back: true });
/* the cranking child's arm-roll marks: little round arrows in their colour beside the hands */
function rolling(x, y, h, i){
  c.save(); c.lineCap = 'round'; c.strokeStyle = alpha('fav.' + SEATS[i], 0.8); c.fillStyle = alpha('fav.' + SEATS[i], 0.8); c.lineWidth = h * 0.03;
  for (const d of [-1, 1]){ const cx = x + d * h * 0.42, r = h * 0.12; c.beginPath(); c.arc(cx, y, r, -0.3 * Math.PI, 1.1 * Math.PI); c.stroke();
    const a = 1.1 * Math.PI, ax = cx + Math.cos(a) * r, ay = y + Math.sin(a) * r; c.beginPath(); c.moveTo(ax - h * 0.04, ay - h * 0.035); c.lineTo(ax + h * 0.035, ay - h * 0.01); c.lineTo(ax - h * 0.005, ay + h * 0.045); c.closePath(); c.fill(); }
  c.restore();
}
/* the swaying child's own little swoosh in their colour, showing which way they swing */
function sway(x, y, h, i, dir){
  c.save(); c.lineCap = 'round';
  for (let k = 0; k < 3; k++){ c.strokeStyle = alpha('fav.' + SEATS[i], 0.6 - k * 0.17); c.lineWidth = h * (0.045 - k * 0.01); c.beginPath(); c.ellipse(x, y + k * h * 0.05, h * (0.7 - k * 0.07), h * 0.16, 0, dir < 0 ? Math.PI * 1.05 : Math.PI * 1.6, dir < 0 ? Math.PI * 1.4 : Math.PI * 1.95); c.stroke(); }
  c.restore();
}

/* ---------- a tiny 3D painter for the city (mock-up only): world x right, y up, z away from the child; boxes and roofs projected by one camera ---------- */
let CAM = null;
const camera = (o) => ({ x: 0, y: 75, z: -10, pitch: 0.2, f: 1050, cx: W / 2, cy: H / 2, ...o });
function P3([x, y, z]){
  const dx = x - CAM.x, dy = y - CAM.y, dz = z - CAM.z, cp = Math.cos(CAM.pitch), sp = Math.sin(CAM.pitch);
  const yc = dy * cp + dz * sp, zc = dz * cp - dy * sp;
  return [CAM.cx + CAM.f * dx / zc, CAM.cy - CAM.f * yc / zc, zc];
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp3 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
function poly(pts, fill, edge = true){
  const s = pts.map(P3); if (s.some(p => p[2] < 1)) return;
  c.beginPath(); s.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = fill; c.fill();
  if (edge){ c.strokeStyle = alpha('shade.ink', 0.55); c.lineWidth = Math.max(0.6, Math.min(2.2, CAM.f * 0.18 / s[0][2])); c.lineJoin = 'round'; c.stroke(); }
}
/* rotations for toppling: about a line through pivot q along x (fall forward/back) or along z (fall sideways) */
function rotX(q, a){ const C = Math.cos(a), S = Math.sin(a); return (p) => { const y = p[1] - q[1], z = p[2] - q[2]; return [p[0], q[1] + y * C - z * S, q[2] + y * S + z * C]; }; }
function rotZ(q, a){ const C = Math.cos(a), S = Math.sin(a); return (p) => { const x = p[0] - q[0], y = p[1] - q[1]; return [q[0] + x * C - y * S, q[1] + x * S + y * C, p[2]]; }; }
function rotY(q, a){ const C = Math.cos(a), S = Math.sin(a); return (p) => { const x = p[0] - q[0], z = p[2] - q[2]; return [q[0] + x * C + z * S, p[1], q[2] - x * S + z * C]; }; }
const ID = (p) => p;
/* one box with the building's look: faces shaded by the sun (upper left), windows painted onto its walls */
const FACES = { front: [0, 1, 3, 2], right: [1, 5, 7, 3], left: [4, 0, 2, 6], back: [5, 4, 6, 7], top: [2, 3, 7, 6] };
function box(x0, y0, z0, x1, y1, z1, lk, T = ID, { windows = true } = {}){
  const V = []; for (let k = 0; k < 8; k++) V.push(T([k & 1 ? x1 : x0, k & 2 ? y1 : y0, k & 4 ? z1 : z0]));
  const ctr = T([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]), cam = [CAM.x, CAM.y, CAM.z];
  for (const [name, f] of Object.entries(FACES)){
    const q = f.map(i => V[i]), fc = lerp3(lerp3(q[0], q[1], 0.5), lerp3(q[3], q[2], 0.5), 0.5);
    let n = cross(sub(q[1], q[0]), sub(q[3], q[0])); if (dot(n, sub(fc, ctr)) < 0) n = n.map(v => -v);
    if (dot(n, sub(cam, fc)) <= 0) continue;
    const tone = name === 'top' ? 'light' : name === 'right' || name === 'back' ? 'shade' : null;
    poly(q, tone ? color(lk.base, tone) : color(lk.base));
    if (windows && name !== 'top' && lk.win) facade(q, name, lk, Math.abs(x1 - x0), Math.abs(z1 - z0), Math.abs(y1 - y0));
  }
}
/* windows on one wall q = [bottom-left, bottom-right, top-right, top-left]; the pattern by style */
function facade(q, name, lk, wx, wz, wh){
  const wide = name === 'front' || name === 'back' ? wx : wz, at = (u, v) => lerp3(lerp3(q[0], q[1], u), lerp3(q[3], q[2], u), v);
  const shade = name === 'right' || name === 'back', win = color(lk.win, shade ? 'shade' : null);
  const floors = Math.max(1, Math.floor(wh / (lk.floor || 5))), cols = Math.max(1, Math.round(wide / (lk.bay || 4.5)));
  const v0 = lk.ground ? 1 : 0;
  if (lk.style === 'glass'){
    /* a glass tower: thin light mullions over a sky-reflecting wall, a diagonal glint */
    poly([at(0.04, 0.02), at(0.96, 0.02), at(0.96, 0.98), at(0.04, 0.98)], win, false);
    for (let j = 1; j < cols; j++){ const u = j / cols; poly([at(u - 0.006, 0.02), at(u + 0.006, 0.02), at(u + 0.006, 0.98), at(u - 0.006, 0.98)], color(lk.base, 'light'), false); }
    for (let r = 1; r < floors; r += 2){ const v = r / floors; poly([at(0.04, v - 0.004), at(0.96, v - 0.004), at(0.96, v + 0.004), at(0.04, v + 0.004)], color(lk.base, 'light'), false); }
    if (!shade) poly([at(0.15, 0.55), at(0.3, 0.55), at(0.6, 0.98), at(0.45, 0.98)], alpha('earth.snow', 0.28), false);
    return;
  }
  if (lk.style === 'bands'){
    for (let r = v0; r < floors; r++){ const a = r / floors, b = (r + 0.62) / floors; poly([at(0.05, a + 0.15 / floors), at(0.95, a + 0.15 / floors), at(0.95, b), at(0.05, b)], win, false); }
    return;
  }
  for (let r = v0; r < floors; r++) for (let j = 0; j < cols; j++){
    const u0 = (j + 0.24) / cols, u1 = (j + 0.76) / cols, a = (r + 0.2) / floors, b = (r + (lk.style === 'tall' ? 0.85 : 0.72)) / floors;
    if (lk.frame) poly([at(u0 - 0.02, a - 0.012), at(u1 + 0.02, a - 0.012), at(u1 + 0.02, b + 0.012), at(u0 - 0.02, b + 0.012)], color(lk.frame), false);
    poly([at(u0, a), at(u1, a), at(u1, b), at(u0, b)], win, false);
    if (lk.balcony && r % 1 === 0) poly([at(u0 - 0.04, a - 0.01), at(u1 + 0.04, a - 0.01), at(u1 + 0.04, a + 0.22 / floors), at(u0 - 0.04, a + 0.22 / floors)], color(lk.balcony, shade ? 'shade' : null), false);
  }
  if (lk.ground){ /* a shopfront: big window and an awning */
    poly([at(0.08, 0.02 / floors), at(0.92, 0.02 / floors), at(0.92, 0.7 / floors), at(0.08, 0.7 / floors)], color('sky.low', shade ? 'shade' : null), false);
    poly([at(0.04, 0.72 / floors), at(0.96, 0.72 / floors), at(0.96, 0.95 / floors), at(0.04, 0.95 / floors)], color(lk.awning || 'thing.scarlet'), false);
  }
}
function pyramid(x0, y0, z0, x1, z1, h, col, T = ID){
  const a = T([x0, y0, z0]), b = T([x1, y0, z0]), d = T([x1, y0, z1]), e = T([x0, y0, z1]), top = T([(x0 + x1) / 2, y0 + h, (z0 + z1) / 2]);
  const cam = [CAM.x, CAM.y, CAM.z], ctr = T([(x0 + x1) / 2, y0 + h / 3, (z0 + z1) / 2]);
  for (const [p, q, tone] of [[a, b, null], [b, d, 'shade'], [d, e, 'shade'], [e, a, 'light']]){
    const fc = lerp3(lerp3(p, q, 0.5), top, 0.33); let n = cross(sub(q, p), sub(top, p)); if (dot(n, sub(fc, ctr)) < 0) n = n.map(v => -v);
    if (dot(n, sub(cam, fc)) > 0) poly([p, q, top], color(col, tone));
  }
}
/* the looks: real-looking buildings in the bright palette (never a player colour) */
const LOOKS = {
  glassBlue: { style: 'glass', base: 'sea.far', win: 'sea.sunlit' },
  glassTeal: { style: 'glass', base: 'thing.teal', win: 'sea.sunlit' },
  office: { style: 'bands', base: 'shade.paper', win: 'sea.far', floor: 4.5 },
  brick: { base: 'earth.brick', win: 'sky.low', frame: 'earth.snow', floor: 5, bay: 4 },
  brickShop: { base: 'earth.brick', win: 'sky.low', frame: 'earth.snow', floor: 5, bay: 4, ground: true, awning: 'thing.teal' },
  peach: { base: 'earth.peach', win: 'sea.far', balcony: 'earth.snow', floor: 4.5, bay: 5 },
  sand: { style: 'tall', base: 'earth.sand', win: 'shade.mid', frame: 'shade.paper', floor: 6, bay: 3.5 },
  orange: { base: 'thing.orange', win: 'sky.low', floor: 5, bay: 4.5, ground: true, awning: 'thing.cocoa' },
  cocoa: { base: 'thing.cocoa', win: 'room.glow', frame: 'earth.sand', floor: 5, bay: 4 },
  scarlet: { style: 'bands', base: 'thing.scarlet', win: 'sky.low', floor: 5 },
  gold: { base: 'ui.gold', win: 'room.glow', frame: 'earth.snow', floor: 5, bay: 4 },
  plain: { base: 'shade.line' }
};
/* one building: a body, maybe setback tiers, and something on the roof (a water tower, an antenna, a spire, roof boxes, a dome-ish hat) */
function building(b, T = ID){
  const { x, z, w, d, h, look, tiers = [], roof = 'boxes' } = b, lk = LOOKS[look];
  box(x, 0, z, x + w, h, z + d, lk, T);
  let X0 = x, X1 = x + w, Z0 = z, Z1 = z + d, Y = h;
  for (const [inset, th, tl] of tiers){ X0 += inset; X1 -= inset; Z0 += inset; Z1 -= inset; box(X0, Y, Z0, X1, Y + th, Z1, LOOKS[tl || look], T); Y += th; }
  const mx = (X0 + X1) / 2, mz = (Z0 + Z1) / 2, rw = X1 - X0;
  c.save();
  if (roof === 'water'){ for (const [lx, lz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(mx + lx * 1.6 - 0.25, Y, mz + lz * 1.6 - 0.25, mx + lx * 1.6 + 0.25, Y + 3, mz + lz * 1.6 + 0.25, LOOKS.cocoa, T, { windows: false });
    box(mx - 2.2, Y + 3, mz - 2.2, mx + 2.2, Y + 7, mz + 2.2, { base: 'room.wood' }, T, { windows: false }); pyramid(mx - 2.4, Y + 7, mz - 2.4, mx + 2.4, mz + 2.4, 2, 'room.woodDark', T); }
  else if (roof === 'spire'){ pyramid(X0, Y, Z0, X1, Z1, rw * 1.2, 'shade.light', T); }
  else if (roof === 'antenna'){ box(mx - 0.4, Y, mz - 0.4, mx + 0.4, Y + rw * 0.9, mz + 0.4, { base: 'shade.mid' }, T, { windows: false }); box(mx - 1.5, Y, mz - 1.5, mx + 1.5, Y + 2, mz + 1.5, { base: 'shade.light' }, T, { windows: false }); }
  else if (roof === 'boxes'){ box(X0 + rw * 0.15, Y, Z0 + 1, X0 + rw * 0.45, Y + 1.8, Z0 + 3.5, { base: 'shade.light' }, T, { windows: false }); box(X1 - rw * 0.35, Y, Z1 - 4, X1 - rw * 0.1, Y + 2.5, Z1 - 1, { base: 'shade.light' }, T, { windows: false }); }
  else if (roof === 'pyramid'){ pyramid(X0 - 0.5, Y, Z0 - 0.5, X1 + 0.5, Z1 + 0.5, rw * 0.45, 'thing.teal', T); }
  else if (roof === 'star'){ const p = P3(T([mx, Y + 6, mz])); starAt(p[0], p[1], CAM.f * 4.5 / p[2], color('ui.gold')); }
  c.restore();
}
/* the city around a T-junction far down the road: a row straight ahead (where the ball arrives) and blocks on both sides, taller towers behind */
const CITY3 = [
  /* the row facing the road's end */
  { x: -64, z: 334, w: 20, d: 18, h: 30, look: 'brickShop', roof: 'water' },
  { x: -42, z: 332, w: 16, d: 16, h: 58, look: 'glassTeal', roof: 'antenna' },
  { x: -24, z: 334, w: 22, d: 18, h: 38, look: 'peach', tiers: [[3, 8]], roof: 'boxes' },
  { x: 0, z: 333, w: 18, d: 18, h: 44, look: 'gold', roof: 'star' },
  { x: 20, z: 334, w: 20, d: 18, h: 72, look: 'glassBlue', tiers: [[3, 14], [3, 10]], roof: 'spire' },
  { x: 42, z: 333, w: 18, d: 18, h: 34, look: 'orange', roof: 'water' },
  { x: 62, z: 335, w: 22, d: 18, h: 50, look: 'office', roof: 'boxes' },
  /* left block, by the road, before the junction */
  { x: -40, z: 262, w: 22, d: 30, h: 26, look: 'orange', roof: 'boxes' },
  { x: -42, z: 226, w: 24, d: 30, h: 46, look: 'sand', tiers: [[3, 10]], roof: 'pyramid' },
  { x: -70, z: 250, w: 24, d: 40, h: 64, look: 'glassBlue', roof: 'antenna' },
  /* right block */
  { x: 18, z: 262, w: 20, d: 30, h: 34, look: 'brick', roof: 'water' },
  { x: 18, z: 228, w: 24, d: 30, h: 22, look: 'cocoa', roof: 'boxes' },
  { x: 44, z: 240, w: 26, d: 48, h: 56, look: 'scarlet', tiers: [[3, 12]], roof: 'boxes' },
  /* behind: tall towers that make it a city */
  { x: -100, z: 380, w: 26, d: 26, h: 110, look: 'glassBlue', tiers: [[4, 20]], roof: 'antenna' },
  { x: -58, z: 375, w: 24, d: 24, h: 84, look: 'office', roof: 'boxes' },
  { x: -20, z: 385, w: 28, d: 28, h: 128, look: 'glassTeal', tiers: [[4, 18], [4, 12]], roof: 'spire' },
  { x: 24, z: 380, w: 24, d: 24, h: 94, look: 'sand', tiers: [[3, 14]], roof: 'pyramid' },
  { x: 62, z: 378, w: 26, d: 26, h: 116, look: 'glassBlue', roof: 'antenna' },
  { x: 104, z: 372, w: 24, d: 24, h: 70, look: 'peach', roof: 'water' },
  { x: -140, z: 340, w: 26, d: 30, h: 48, look: 'brick', roof: 'water' },
  { x: 100, z: 336, w: 26, d: 26, h: 40, look: 'scarlet', roof: 'boxes' },
  { x: -112, z: 300, w: 22, d: 26, h: 30, look: 'cocoa', roof: 'boxes' },
  { x: 92, z: 286, w: 24, d: 26, h: 36, look: 'orange', roof: 'water' }
];
/* the ground: lawn, the long road (the run-up), the junction with its crossing, pavements, far skyline, trees and cones along the run-up */
function world({ dusk = false, tall = false } = {}){
  const hz = P3([0, 0, 5000])[1];
  const g = c.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, color(dusk ? 'dusk.deep' : 'sky.high')); g.addColorStop(0.7, color(dusk ? 'dusk.rose' : 'sky.mid')); g.addColorStop(1, color(dusk ? 'sky.sunGlow' : 'sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, hz + 2);
  if (!dusk){ const sun = c.createRadialGradient(W * 0.1, H * 0.08, 0, W * 0.1, H * 0.08, H * 0.3); sun.addColorStop(0, alpha('sky.sunGlow', 0.9)); sun.addColorStop(1, alpha('sky.sun', 0)); c.fillStyle = sun; c.fillRect(0, 0, W, hz); }
  /* a far skyline, hazy */
  const r = rnd(9); c.fillStyle = alpha(dusk ? 'dusk.high' : 'sky.low', 0.95);
  for (let x = -40; x < W + 40;){ const w = 40 + r() * 70, h = 20 + r() * 90; c.fillRect(x, hz - h, w - 6, h + 2); x += w; }
  c.fillStyle = color(dusk ? 'meadow.leaf' : 'meadow.grass'); c.fillRect(0, hz, W, H - hz);
  poly([[-400, 0, 200], [400, 0, 200], [400, 0, 900], [-400, 0, 900]], color('shade.line'), false);
  const road = color('shade.inkSoft');
  const z0 = CAM.z + 4; poly([[-12, 0, z0], [12, 0, z0], [12, 0, 322], [-12, 0, 322]], road, false);
  poly([[-400, 0, 300], [400, 0, 300], [400, 0, 324], [-400, 0, 324]], road, false);
  for (let z = Math.ceil((CAM.z + 6) / 16) * 16; z < 290; z += 16) poly([[-0.5, 0.01, z], [0.5, 0.01, z], [0.5, 0.01, z + 8], [-0.5, 0.01, z + 8]], color('earth.snow'), false);
  for (let x = -10; x <= 10; x += 3.2) poly([[x, 0.01, 290], [x + 1.6, 0.01, 290], [x + 1.6, 0.01, 298], [x, 0.01, 298]], color('earth.snow'), false);
  for (const s of [-1, 1]) poly([[s * 12, 0.01, z0], [s * 14, 0.01, z0], [s * 14, 0.01, 300], [s * 12, 0.01, 300]], color('shade.paper'), false);
  /* trees and cones along the run-up */
  const tree = (x, z) => { const b = P3([x, 0, z]), t = P3([x, 9, z]), s = CAM.f / b[2]; c.fillStyle = color('room.woodDark'); c.fillRect(b[0] - s * 0.5, t[1], s, b[1] - t[1]); c.fillStyle = color('meadow.deep'); c.beginPath(); c.arc(t[0], t[1], s * 4.2, 0, 7); c.fill(); c.fillStyle = color('meadow.leaf'); c.beginPath(); c.arc(t[0] - s * 1.2, t[1] - s * 1.3, s * 2.6, 0, 7); c.fill(); };
  const cone3 = (x, z) => { const b = P3([x, 0, z]), s = CAM.f * 2.2 / b[2]; cone(b[0], b[1], s); };
  const items = [];
  for (let z = 40; z < 220; z += 30){ items.push([z, () => tree(-30 - (z % 60) * 0.2, z)], [z + 15, () => tree(32 + (z % 45) * 0.2, z + 15)]); }
  for (let z = 10; z < 280; z += 22){ items.push([z, () => cone3(-13, z)], [z + 11, () => cone3(13, z + 11)]); }
  items.filter(([z]) => z > CAM.z + 12).sort((a, b) => b[0] - a[0]).forEach(([, f]) => f());
}
function cone(x, y, s){
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = Math.max(1, s * 0.06);
  c.beginPath(); c.moveTo(x - s * 0.35, y); c.lineTo(x - s * 0.08, y - s); c.lineTo(x + s * 0.08, y - s); c.lineTo(x + s * 0.35, y); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('earth.snow'); c.fillRect(x - s * 0.22, y - s * 0.55, s * 0.44, s * 0.14);
}
/* the city, drawn far to near; `fall` maps a building index to a topple { ax: 'x'|'z', a } (about its far or side base edge) */
function city3({ fall = {}, gone = [], extra = [] } = {}){
  const list = CITY3.map((b, k) => ({ b, k })).filter(o => !gone.includes(o.k)).concat(extra.map((b, k) => ({ b, k: 'e' + k })));
  const dist = (b) => { const p = [b.x + b.w / 2, 0, b.z + b.d / 2]; return Math.hypot(p[0] - CAM.x, p[2] - CAM.z); };
  list.sort((a, b) => dist(b.b) - dist(a.b));
  for (const { b, k } of list){
    const f = fall[k]; let T = ID;
    if (f) T = f.ax === 'x' ? rotX([0, 0, f.a > 0 ? b.z + b.d : b.z], f.a) : rotZ([f.a > 0 ? b.x : b.x + b.w, 0, 0], f.a);
    building(b, T);
  }
}
/* a tumbling chunk of building (with windows) at a world point */
function chunk(x, y, z, s, look, a1, a2){ const T = (p) => rotY([x, y, z], a2)(rotX([x, y, z], a1)(p)); box(x - s, y - s * 0.7, z - s * 0.6, x + s, y + s * 0.7, z + s * 0.6, LOOKS[look], T); }
function puff3(x, y, z, s, a = 0.9){ const p = P3([x, y, z]); puff(p[0], p[1], CAM.f * s / p[2], a); }


/* the crane: a chunky orange boom rising from the bottom right to the winch hub, which the cranking spins */
function boom(hx, hy, k = 1){
  c.save(); c.lineJoin = 'round';
  const bx = W * 0.86, by = H + 20, w0 = 70 * k, w1 = 30 * k, a = Math.atan2(hy - by, hx - bx), nx = -Math.sin(a), ny = Math.cos(a);
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 4;
  c.beginPath(); c.moveTo(bx + nx * w0, by + ny * w0); c.lineTo(hx + nx * w1, hy + ny * w1); c.lineTo(hx - nx * w1, hy - ny * w1); c.lineTo(bx - nx * w0, by - ny * w0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = color('thing.orange', 'shade'); c.lineWidth = 7 * k; const L = Math.hypot(hx - bx, hy - by), n = Math.floor(L / (70 * k));
  for (let j = 0; j < n; j++){ const u0 = j / n, u1 = (j + 0.5) / n, u2 = (j + 1) / n, wa = w0 + (w1 - w0) * u0, wb = w0 + (w1 - w0) * u1, wc = w0 + (w1 - w0) * u2;
    const pt = (u, s, ww) => [bx + (hx - bx) * u + nx * ww * s * 0.7, by + (hy - by) * u + ny * ww * s * 0.7];
    c.beginPath(); c.moveTo(...pt(u0, 1, wa)); c.lineTo(...pt(u1, -1, wb)); c.lineTo(...pt(u2, 1, wc)); c.stroke(); }
  c.restore();
}
/* the winch hub on the boom's end: cranking your arms spins it, and the ball whirls round it, faster as the energy fills; the loop fills in the child's colour */
function whirl(hx, hy, R, r, a, i, energy, { k = 1, ghosts = 3 } = {}){
  boom(hx, hy, k);
  c.save(); c.lineCap = 'round';
  c.setLineDash([18, 16]); c.strokeStyle = alpha('earth.snow', 0.8); c.lineWidth = 8 * k; c.beginPath(); c.arc(hx, hy, R, 0, 7); c.stroke(); c.setLineDash([]);
  c.strokeStyle = i == null ? alpha('ui.gold', 0.9) : alpha('fav.' + SEATS[i], 0.85); c.lineWidth = 16 * k; c.beginPath(); c.arc(hx, hy, R, Math.PI / 2, Math.PI / 2 + energy * Math.PI * 2); c.stroke();
  c.restore();
  const Pt = (u) => [hx - Math.sin(u) * R, hy + Math.cos(u) * R];
  c.save(); c.lineCap = 'round';
  for (let j = 1; j <= 3; j++){ c.strokeStyle = alpha('earth.snow', 0.75 - j * 0.18); c.lineWidth = r * (0.5 - j * 0.1); c.beginPath(); c.arc(hx, hy, R + (j - 2) * r * 0.5, Math.PI / 2 + a - 0.15 - 0.35 * j * (0.4 + energy), Math.PI / 2 + a - 0.15); c.stroke(); }
  c.restore();
  for (let g = ghosts; g >= 1; g--){ const [x, y] = Pt(a - g * 0.32 * (0.5 + energy)); c.save(); c.globalAlpha = 0.16 + 0.08 * (ghosts - g); c.fillStyle = color('fur.charcoal'); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); }
  const [x, y] = Pt(a);
  chain(hx, hy, x + Math.sin(a) * r, y - Math.cos(a) * r, k * 0.8);
  c.save(); c.translate(hx, hy); c.rotate(a * 2);
  c.fillStyle = color('thing.teal'); c.strokeStyle = INK(); c.lineWidth = 4 * k; c.beginPath(); c.arc(0, 0, 40 * k, 0, 7); c.fill(); c.stroke();
  c.strokeStyle = color('thing.teal', 'light'); c.lineWidth = 7 * k; for (let s2 = 0; s2 < 4; s2++){ c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(-30 * k, 0); c.lineTo(30 * k, 0); c.stroke(); }
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.arc(0, 0, 11 * k, 0, 7); c.fill(); c.restore();
  c.save(); c.translate(x, y); c.rotate(a); ball(0, 0, r, i, { face: energy > 0.8 ? 'o' : 'grin', hook: false }); c.restore();
  if (energy >= 0.95) for (const [dx, dy] of [[-1, -1], [1, -1.1], [1.1, 0.9], [-1.05, 1]]) sparkle(hx + dx * R * 0.8, hy + dy * R * 0.8, r * 0.3, color('ui.gold'));
}
/* the ball rolling down the road at world z, with a trail in the child's colour back toward the crane */
function rolling3(z, i, r = 7){
  const p = P3([0, r, z]), s = CAM.f * r / p[2];
  c.save(); c.lineCap = 'round';
  const back = P3([0, r, Math.max(CAM.z + 25, z - 90)]);
  const g = c.createLinearGradient(back[0], back[1], p[0], p[1]); g.addColorStop(0, alpha('fav.' + SEATS[i], 0)); g.addColorStop(1, alpha('fav.' + SEATS[i], 0.6));
  c.strokeStyle = g; c.lineWidth = s * 1.6; c.beginPath(); c.moveTo(back[0], back[1]); c.lineTo(p[0], p[1]); c.stroke();
  c.restore();
  c.fillStyle = alpha('shade.shadow', 0.25); c.beginPath(); c.ellipse(p[0], p[1] + s * 0.95, s * 1.1, s * 0.3, 0, 0, 7); c.fill();
  ball(p[0], p[1], s, i, { face: 'grin', spin: 0.4, hook: false });
}
const FAR = () => camera({});
const NEAR = () => camera({ x: 0, y: 130, z: 175, pitch: 0.5, f: 1050, cy: H * 0.42 });
/* the falling picture used by the cover and the chain frame */
const CHAIN_FALL = { 3: { ax: 'x', a: 0.55 }, 2: { ax: 'z', a: 0.5 }, 4: { ax: 'z', a: -0.35 }, 1: { ax: 'z', a: 0.28 }, 5: { ax: 'z', a: -0.62 }, 15: { ax: 'x', a: 0.12 } };
function aftermath(){
  /* chunks, puffs and the gold building's confetti burst */
  const r = rnd(4), looks = ['brickShop', 'glassTeal', 'peach', 'orange', 'glassBlue', 'gold'];
  for (let k = 0; k < 18; k++) chunk(-50 + r() * 100, 12 + r() * 50, 315 + r() * 25, 1.6 + r() * 2.2, looks[k % looks.length], r() * 3, r() * 3);
  for (const [x, z, s] of [[-30, 326, 5], [12, 330, 6], [38, 328, 5], [-56, 330, 4], [62, 332, 4]]) puff3(x, 2, z, s, 0.85);
  const g = P3([9, 40, 340]); partyBurst(g[0], g[1], CAM.f * 9 / g[2]);
}

/* ---------- the frames ---------- */
const frames = {
  cover(){
    CAM = NEAR(); world(); city3({ fall: CHAIN_FALL }); aftermath();
    const b = P3([-2, 12, 318]); ball(b[0], b[1], CAM.f * 7 / b[2], 1, { face: 'o', spin: -0.3, hook: false });
    lettering(c, W, H, 2, 'Wrecking Ball City', H * 0.2, 0.72);
    kid(1, W * 0.12, H * 0.36, 'jump', { eyes: 'happy', mouth: 'grin', t: 0.5 });
    confetti(3, 40, W * 0.3, H * 0.1, W * 0.9, H * 0.55);
  },
  /* 1. crank your arms (0:06): the crane far back, the long road, the city waiting at the junction */
  solo(){
    CAM = FAR(); world(); city3();
    whirl(W * 0.6, H * 0.74, H * 0.13, 56, 2.2, 0, 0.65);
    kid(0, W * 0.34, H * 0.38, 'scrub', { mouth: 'grin', t: 0.3 }); rolling(W * 0.34, BASE - H * 0.38 * 0.62, H * 0.38, 0);
    pills(1, '0'); clock('1:24'); hint('Crank your arms!');
    card('scrub');
  },
  /* 2. jump to let go (0:27): the ball races down the long road toward the junction */
  letgo(){
    CAM = FAR(); world(); city3();
    rolling3(150, 0, 7);
    boom(W * 0.6, H * 0.74);
    c.save(); c.translate(W * 0.6, H * 0.74); c.fillStyle = color('thing.teal'); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); c.stroke(); c.fillStyle = color('fur.charcoal'); c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.restore();
    chain(W * 0.6, H * 0.74, W * 0.57, H * 0.86, 0.8);
    const x = W * 0.34, h = H * 0.38;
    c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(x, BASE + 6, h * 0.22, 14, 0, 0, 7); c.fill();
    kid(0, x, h, 'jump', { eyes: 'happy', mouth: 'grin', t: 0.5 });
    for (const [dx, dy] of [[-0.3, -0.2], [0.3, -0.2], [-0.38, -0.5], [0.38, -0.5]]) sparkle(x + dx * h, BASE + dy * h, 20, color('ui.gold'));
    pills(1, '640'); clock('1:03');
    moment('Jump!', H * 0.22);
    card('jump');
  },
  /* 3. the chain reaction (0:52): the view flies down to the junction; buildings topple into their neighbours, the gold building bursts, the count climbs */
  chain(){
    CAM = NEAR(); world(); city3({ fall: CHAIN_FALL }); aftermath();
    const b = P3([-2, 7, 316]); ball(b[0], b[1], CAM.f * 7 / b[2], 0, { face: 'grin', spin: -0.3, hook: false });
    const q = (x, y, z) => P3([x, y, z]);
    pop(...q(9, 62, 340).slice(0, 2), '+500', 0, 80); pop(...q(-40, 50, 330).slice(0, 2), '+120', 0, 56); pop(...q(48, 46, 330).slice(0, 2), '+90', 0, 52);
    chainCount(W * 0.88, H * 0.3, 14);
    pills(1, '2,180'); clock('0:38');
  },
  /* four children taking turns (0:40): the one up cranks in a soft spotlight, the others on the bench */
  turns(){
    CAM = FAR(); world(); city3();
    const x = W * 0.3, h = H * 0.4;
    c.fillStyle = alpha('sky.sun', 0.3); c.beginPath(); c.moveTo(x - 90, H * 0.42); c.lineTo(x + 90, H * 0.42); c.lineTo(x + 300, H); c.lineTo(x - 300, H); c.fill();
    whirl(W * 0.55, H * 0.7, H * 0.12, 52, 4.1, 2, 0.4, { ghosts: 2 });
    kid(2, x, h, 'scrub', { mouth: 'grin', t: 0.6 }); rolling(x, BASE - h * 0.62, h, 2);
    pills(4, null, [0, 1, 3]); clock('0:50');
    /* the bench on the right */
    c.fillStyle = color('room.woodDark'); rr(W * 0.7, BASE - 110, W * 0.28, 24, 8); c.fill(); rr(W * 0.72, BASE - 92, 16, 92, 6); c.fill(); rr(W * 0.95, BASE - 92, 16, 92, 6); c.fill();
    for (const [k, i] of [[0, 3], [1, 0], [2, 1]]) body(c, W * 0.75 + k * 150, BASE - 26, H * 0.22, look(SEATS[i], k === 0 ? 'wide' : 'happy', 'smile'), 0, k === 0 ? 'wave' : 'cheer', { back: true });
    c.save(); c.font = `800 34px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.card'); rr(W * 0.75 - 55, BASE - H * 0.22 - 116, 110, 50, 25); c.fill(); c.strokeStyle = PC(3); c.lineWidth = 5; c.stroke(); c.fillStyle = INK(); c.fillText('Next', W * 0.75, BASE - H * 0.22 - 91); c.restore();
    card('scrub');
  },
  /* the finale (1:15): dusk, the giant Tall Tower at the road's end, one giant ball, everyone cranks together */
  finale(){
    CAM = FAR(); world({ dusk: true });
    city3({ gone: [3], extra: [{ x: -20, z: 336, w: 40, d: 34, h: 170, look: 'gold', tiers: [[5, 40, 'glassTeal'], [5, 26, 'gold']], roof: 'star' }] });
    for (const [x, y, col] of [[0.2, 0.12, 'fav.pink'], [0.82, 0.1, 'ui.gold'], [0.66, 0.2, 'fav.sky']]){ c.save(); c.strokeStyle = color(col); c.lineCap = 'round'; c.lineWidth = 5; for (let k = 0; k < 14; k++){ const a = k * Math.PI / 7; c.beginPath(); c.moveTo(W * x + Math.cos(a) * 30, H * y + Math.sin(a) * 30); c.lineTo(W * x + Math.cos(a) * 85, H * y + Math.sin(a) * 85); c.stroke(); } c.restore(); }
    whirl(W * 0.62, H * 0.56, H * 0.13, 84, 1.2, null, 0.85, { k: 1.25 });
    for (let i = 0; i < 4; i++){ const x = W * (0.3 + i * 0.205), h = H * 0.27; kid(i, x, h, 'scrub', { mouth: 'grin', t: 0.2 + i * 0.15 }); rolling(x, BASE - h * 0.62, h, i); }
    pills(4); clock('0:12');
    card('scrub');
  },
  sheet(im){
    c.fillStyle = color('shade.ink'); c.fillRect(0, 0, W, H);
    const order = [['cover', 'Cover'], ['solo', '1. Crank your arms: power up'], ['letgo', '2. Jump: let go, down the long road'], ['chain', '3. The chain reaction at the junction'], ['turns', 'Four children: take turns'], ['finale', 'Finale: everybody crank']];
    const cw = 590, ch = 332, gx = 40;
    c.font = `800 44px ${FONT}`; c.fillStyle = color('shade.card'); c.textBaseline = 'top'; c.fillText('Wrecking Ball City: mock-up stills, round 2', 40, 60);
    order.forEach(([k, label], n) => { const col = n % 3, row = Math.floor(n / 3), x = gx + col * (cw + gx), y = 170 + row * (ch + 90); if (im[k]) c.drawImage(im[k], x, y, cw, ch); c.font = `700 30px ${FONT}`; c.fillStyle = color('shade.card'); c.textBaseline = 'top'; c.fillText(label, x + 6, y + ch + 12); });
  }
};


window.__draw = async (name, im) => { c.clearRect(0, 0, W, H); c.save(); await frames[name](im || {}); c.restore(); };
await document.fonts.load(`800 40px ${FONT}`); await document.fonts.ready;
window.__ready = true;