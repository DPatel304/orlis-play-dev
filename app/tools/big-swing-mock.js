/* The canvas stills of the Big Swing mock-up (a baseball game, LABS idea): see tools/big-swing-mock.mjs. Mock-up only: nothing here is in the app.
   Seen from behind the batters: the children stand in a row at the bottom, each at their own home plate, a friendly toy pitching machine on the mound
   lobs a big soft ball to each child's hitting ring, and a swing sends it up over the field. Every colour is a palette name. */
import { color, alpha } from '../src/games/assets/palette.js';
import { body, portrait } from '../src/toolbox/avatar-art.js';
import { POSES, FRAMES, figureCard } from '../src/games/figure.js';
import { drawLook, OBJECT } from '../src/games/balloon-look.js';
import { lettering } from '../src/games/results-stage.js';
import '../src/toolbox/paper-cut.js';

/* three batting poses for the mock-up only (move-card format; the app's poses are untouched): ready (hands by the back shoulder), out (arms out to the side mid-swing), through (the follow-through) */
POSES.batUp = () => ({ arms: [[[0.05, 0.0], [0.35, -0.55]], [[0.55, 0.05], [0.4, -0.5]]] });
POSES.batOut = () => ({ lean: -0.15, arms: [[[-0.55, -0.15], [-1.0, -0.3]], [[0.0, -0.1], [-0.85, -0.3]]] });
POSES.batThru = () => ({ lean: 0.2, arms: [[[-0.2, -0.25], [0.2, -0.6]], [[0.55, -0.3], [0.3, -0.65]]] });
for (const k of ['batUp', 'batOut', 'batThru']) FRAMES[k] = [[0, 'grin']];

const W = 1920, H = 1080, c = document.getElementById('c').getContext('2d');
const FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif';
const INK = () => color('shade.ink');
const SEATS = ['sky', 'green', 'yellow', 'pink'];
const PC = (i) => color('fav.' + SEATS[i]);
const look = (colour, eyes = 'dot', mouth = 'smile') => ({ colour, face: { eyes, mouth }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none' });
const rr = (x, y, w, h, q) => { c.beginPath(); c.roundRect(x, y, w, h, q); };
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const HOR = H * 0.40;                     /* the foot of the outfield fence */

/* ---------- the ballpark ---------- */
function cloud(x, y, s){
  c.fillStyle = color('earth.snow');
  for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.15, 0.75], [-0.85, 0.2, 0.7], [0.35, -0.45, 0.7]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); }
  rr(x - 1.3 * s, y + 0.05 * s, 2.9 * s, 0.85 * s, 0.42 * s); c.fill();
}
function sky(dusk = false){
  const g = c.createLinearGradient(0, 0, 0, HOR);
  g.addColorStop(0, color(dusk ? 'dusk.high' : 'sky.high')); g.addColorStop(0.7, color(dusk ? 'dusk.rose' : 'sky.mid')); g.addColorStop(1, color('sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, HOR + 2);
  const sun = c.createRadialGradient(W * 0.12, H * 0.1, 0, W * 0.12, H * 0.1, H * 0.35);
  sun.addColorStop(0, alpha('sky.sunGlow', 0.9)); sun.addColorStop(0.25, alpha('sky.sun', 0.6)); sun.addColorStop(1, alpha('sky.sun', 0));
  c.fillStyle = sun; c.fillRect(0, 0, W, HOR);
  c.fillStyle = color('sky.sun'); c.beginPath(); c.arc(W * 0.12, H * 0.1, H * 0.06, 0, 7); c.fill();
  cloud(W * 0.34, H * 0.12, H * 0.035); cloud(W * 0.72, H * 0.08, H * 0.03); cloud(W * 0.9, H * 0.2, H * 0.025);
  /* far hills and trees over the fence */
  c.fillStyle = color('meadow.far'); c.beginPath(); c.moveTo(0, HOR - H * 0.06);
  c.bezierCurveTo(W * 0.25, HOR - H * 0.13, W * 0.45, HOR - H * 0.04, W * 0.62, HOR - H * 0.1); c.bezierCurveTo(W * 0.8, HOR - H * 0.15, W * 0.92, HOR - H * 0.07, W, HOR - H * 0.09); c.lineTo(W, HOR); c.lineTo(0, HOR); c.fill();
  const r = rnd(7); c.fillStyle = color('meadow.soft');
  for (let i = 0; i < 16; i++){ const x = r() * W, s = H * (0.025 + r() * 0.02); c.beginPath(); c.arc(x, HOR - H * 0.085 - r() * H * 0.02, s, 0, 7); c.arc(x + s * 0.8, HOR - H * 0.075, s * 0.8, 0, 7); c.fill(); }
}
function fence(){
  const top = HOR - H * 0.07;
  c.fillStyle = color('room.wood'); c.fillRect(0, top, W, HOR - top);
  c.fillStyle = color('room.woodLight'); for (let x = 0; x < W; x += 44) c.fillRect(x + 4, top + 3, 36, HOR - top - 6);
  c.fillStyle = color('room.woodDark'); c.fillRect(0, top - 6, W, 10); c.fillRect(0, HOR - 8, W, 8);
  /* a string of bunting along the top (object colours) */
  c.strokeStyle = color('shade.inkSoft'); c.lineWidth = 2; c.beginPath();
  for (let x = 0; x <= W; x += 20) c.lineTo(x, top - 30 + Math.sin(x / W * Math.PI * 6) * 8 + 8); c.stroke();
  for (let k = 0, x = 20; x < W; x += 70, k++){
    const y = top - 22 + Math.sin(x / W * Math.PI * 6) * 8 + 8;
    c.fillStyle = color(OBJECT[k % 4 === 2 ? 0 : k % 4]); c.beginPath(); c.moveTo(x - 16, y - 6); c.lineTo(x + 16, y - 6); c.lineTo(x, y + 22); c.fill();
  }
  /* the "far!" marker boards: plain stars, no words */
  for (const fx of [0.2, 0.5, 0.8]){ c.fillStyle = color('earth.snow'); rr(W * fx - 30, top + 12, 60, 34, 8); c.fill(); star(W * fx, top + 29, 12, color('ui.gold')); }
}
function star(x, y, r, col){ c.fillStyle = col; c.beginPath(); for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, R = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } c.closePath(); c.fill(); }
function field(){
  c.fillStyle = color('meadow.fresh'); c.fillRect(0, HOR, W, H - HOR);
  /* mowing stripes fanning out from the plates */
  c.save(); c.beginPath(); c.rect(0, HOR, W, H - HOR); c.clip();
  c.fillStyle = color('meadow.grass');
  for (let k = -8; k < 8; k += 2){ c.beginPath(); c.moveTo(W / 2 + k * W * 0.12, HOR); c.lineTo(W / 2 + (k + 1) * W * 0.12, HOR); c.lineTo(W / 2 + (k + 1) * W * 0.6, H * 1.4); c.lineTo(W / 2 + k * W * 0.6, H * 1.4); c.fill(); }
  c.restore();
  /* the infield: a sandy diamond, second base far off, first and third to the sides */
  const B2 = [W / 2, H * 0.47], B1 = [W * 0.86, H * 0.66], B3 = [W * 0.14, H * 0.66], HM = [W / 2, H * 1.05];
  c.fillStyle = color('earth.sand'); c.beginPath(); c.moveTo(B2[0], B2[1] - H * 0.03);
  c.quadraticCurveTo(W * 0.78, H * 0.5, B1[0] + W * 0.06, B1[1]); c.lineTo(HM[0], HM[1] + H * 0.1); c.lineTo(B3[0] - W * 0.06, B3[1]); c.quadraticCurveTo(W * 0.22, H * 0.5, B2[0], B2[1] - H * 0.03); c.fill();
  c.fillStyle = color('meadow.fresh'); c.beginPath(); c.moveTo(B2[0], B2[1] + H * 0.035); c.lineTo(B1[0] - W * 0.1, B1[1] - H * 0.005); c.lineTo(HM[0], H * 0.9); c.lineTo(B3[0] + W * 0.1, B3[1] - H * 0.005); c.closePath(); c.fill();
  c.strokeStyle = alpha('earth.snow', 0.85); c.lineWidth = 5; c.beginPath(); c.moveTo(B3[0] - W * 0.2, B3[1] - H * 0.1); c.lineTo(HM[0], H * 1.0); c.lineTo(B1[0] + W * 0.2, B1[1] - H * 0.1); c.stroke();
  for (const [x, y, s] of [[...B2, 22], [...B1, 34], [...B3, 34]]){ c.fillStyle = color('earth.snow'); c.save(); c.translate(x, y); c.scale(1, 0.45); c.rotate(Math.PI / 4); c.fillRect(-s / 2, -s / 2, s, s); c.restore(); }
  /* the mound */
  c.fillStyle = color('earth.clay', 'light'); c.beginPath(); c.ellipse(W / 2, H * 0.585, W * 0.07, H * 0.025, 0, 0, 7); c.fill();
}
/* Pitchy: a friendly toy pitching machine (teal), a round body with a wide tube facing the plates, two eyes, on a little cart */
function pitchy(x, y, s, { puff = false, wink = false } = {}){
  c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(x, y + s * 0.95, s * 1.1, s * 0.18, 0, 0, 7); c.fill();
  c.lineWidth = s * 0.06; c.strokeStyle = INK();
  /* cart and wheels */
  c.fillStyle = color('thing.cocoa'); rr(x - s * 0.8, y + s * 0.45, s * 1.6, s * 0.3, s * 0.1); c.fill(); c.stroke();
  for (const d of [-1, 1]){ c.fillStyle = color('shade.ink'); c.beginPath(); c.arc(x + d * s * 0.6, y + s * 0.8, s * 0.2, 0, 7); c.fill(); c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + d * s * 0.6, y + s * 0.8, s * 0.07, 0, 7); c.fill(); }
  /* the round body */
  c.fillStyle = color('thing.teal'); c.beginPath(); c.arc(x, y, s * 0.75, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('thing.teal', 'light'); c.beginPath(); c.ellipse(x - s * 0.3, y - s * 0.4, s * 0.25, s * 0.12, -0.5, 0, 7); c.fill();
  /* the tube's mouth, facing us */
  c.fillStyle = color('thing.teal', 'shade'); c.beginPath(); c.ellipse(x, y + s * 0.12, s * 0.42, s * 0.36, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('shade.ink'); c.beginPath(); c.ellipse(x, y + s * 0.15, s * 0.28, s * 0.23, 0, 0, 7); c.fill();
  /* eyes on top */
  for (const d of [-1, 1]){
    c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(x + d * s * 0.28, y - s * 0.58, s * 0.17, s * 0.2, 0, 0, 7); c.fill(); c.stroke();
    if (wink && d > 0){ c.beginPath(); c.arc(x + d * s * 0.28, y - s * 0.52, s * 0.09, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); continue; }
    c.fillStyle = INK(); c.beginPath(); c.ellipse(x + d * s * 0.26, y - s * 0.55, s * 0.07, s * 0.1, 0, 0, 7); c.fill();
  }
  if (puff){ c.fillStyle = alpha('earth.snow', 0.85); for (const [dx, dy, r] of [[-0.5, 0.55, 0.2], [0.55, 0.5, 0.17], [0, 0.75, 0.22]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); } }
}

/* ---------- balls, bats, rings ---------- */
/* a soft ball in an object colour with the white stitched seams */
function ball(x, y, r, k = 0, spin = 0){
  c.save(); c.translate(x, y); c.rotate(spin);
  c.fillStyle = alpha('shade.shadow', 0.12); c.beginPath(); c.arc(r * 0.08, r * 0.1, r, 0, 7); c.fill();
  c.fillStyle = color(OBJECT[k]); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.fillStyle = color(OBJECT[k], 'light'); c.beginPath(); c.ellipse(-r * 0.35, -r * 0.4, r * 0.32, r * 0.18, -0.6, 0, 7); c.fill();
  c.strokeStyle = color('earth.snow'); c.lineWidth = Math.max(2, r * 0.1); c.lineCap = 'round';
  for (const d of [-1, 1]){ c.beginPath(); c.arc(d * r * 1.25, 0, r * 0.85, d > 0 ? Math.PI * 0.72 : -Math.PI * 0.28, d > 0 ? Math.PI * 1.28 : Math.PI * 0.28); c.stroke(); }
  c.lineWidth = Math.max(1.5, r * 0.06); for (const d of [-1, 1]) for (let j = -2; j <= 2; j++){ const a = j * 0.28, cx = d * r * 1.25 - d * Math.cos(a) * r * 0.85, cy = Math.sin(a) * r * 0.85; c.beginPath(); c.moveTo(cx - d * r * 0.08, cy - r * 0.05); c.lineTo(cx + d * r * 0.08, cy + r * 0.05); c.stroke(); }
  c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.07); c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke();
  c.restore();
}
/* a chunky foam bat: from the grip (x, y) along angle a, length L */
function bat(x, y, a, L, col = 'thing.orange'){
  c.save(); c.translate(x, y); c.rotate(a);
  c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = L * 0.03;
  c.fillStyle = color(col); c.beginPath(); c.moveTo(-L * 0.05, -L * 0.045); c.lineTo(L * 0.35, -L * 0.05); c.quadraticCurveTo(L * 0.7, -L * 0.13, L, -L * 0.12); c.arc(L, 0, L * 0.12, -Math.PI / 2, Math.PI / 2); c.quadraticCurveTo(L * 0.7, L * 0.13, L * 0.35, L * 0.05); c.lineTo(-L * 0.05, L * 0.045); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color(col, 'light'); c.beginPath(); c.ellipse(L * 0.72, -L * 0.06, L * 0.2, L * 0.025, -0.05, 0, 7); c.fill();
  c.fillStyle = color('shade.ink', 'light'); rr(-L * 0.08, -L * 0.05, L * 0.22, L * 0.1, L * 0.03); c.fill(); c.stroke();
  c.restore();
}
/* the child at their plate from behind, with the bat; pose 'ready' | 'swing' | 'through' | 'run' | 'reach' | 'cheer' */
function batter(i, x, base, h, pose = 'ready', t = 0){
  c.fillStyle = color('earth.snow'); c.beginPath(); c.moveTo(x - h * 0.2, base - h * 0.03); c.lineTo(x + h * 0.2, base - h * 0.03); c.lineTo(x + h * 0.2, base + h * 0.01); c.lineTo(x, base + h * 0.05); c.lineTo(x - h * 0.2, base + h * 0.01); c.closePath(); c.fill();
  const L = h * 0.72, lk = look(SEATS[i]);
  if (pose === 'ready'){ body(c, x, base, h, lk, t, 'batUp', { back: true }); bat(x + h * 0.2, base - h * 0.5, -1.05, L); }
  else if (pose === 'swing'){ body(c, x, base, h, lk, t, 'batOut', { back: true }); bat(x - h * 0.36, base - h * 0.4, Math.PI + 0.15, L); swoosh(x, base - h * 0.45, h, i); }
  else if (pose === 'through'){ bat(x - h * 0.05, base - h * 0.62, -2.05, L); body(c, x, base, h, lk, t, 'batThru', { back: true }); }
  else if (pose === 'run') body(c, x, base, h, lk, t, 'stomp', { back: true });
  else body(c, x, base, h, lk, t, pose, { back: true });
}
function swoosh(x, y, h, i){
  c.save(); c.lineCap = 'round';
  for (let k = 0; k < 3; k++){ c.strokeStyle = alpha('fav.' + SEATS[i], 0.55 - k * 0.15); c.lineWidth = h * (0.05 - k * 0.012); c.beginPath(); c.ellipse(x, y + k * h * 0.06, h * (0.95 - k * 0.08), h * 0.22, 0, Math.PI * 0.95, Math.PI * 1.75); c.stroke(); }
  c.restore();
}
/* the child's hitting ring: where their ball will arrive (dashed, in their colour, a soft glow inside) */
function ring(i, x, y, r, lit = 0.5){
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, alpha('fav.' + SEATS[i], 0.35 * lit)); g.addColorStop(1, alpha('fav.' + SEATS[i], 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.save(); c.setLineDash([r * 0.22, r * 0.16]); c.lineCap = 'round'; c.strokeStyle = color('earth.snow'); c.lineWidth = r * 0.12; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  c.strokeStyle = PC(i); c.lineWidth = r * 0.07; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.restore();
}
/* a lob from the mound to (x, y): dotted path and the ball part way (f 0..1) */
function pitch(x0, y0, x1, y1, f, k, rFar = 10, rNear = 46){
  const P = (u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * H * 0.12];
  c.fillStyle = alpha('earth.snow', 0.75);
  for (let u = 0.08; u < f - 0.04; u += 0.07){ const [x, y] = P(u); c.beginPath(); c.arc(x, y, 3 + u * 6, 0, 7); c.fill(); }
  const [x, y] = P(f); ball(x, y, rFar + (rNear - rFar) * f * f, k, f * 3);
}
/* a hit: the ball high up over the field, a rainbow of trail behind it, sparkles */
function flyball(x, y, r, k, i, fromX, fromY){
  c.save(); c.lineCap = 'round';
  c.strokeStyle = alpha('fav.' + SEATS[i], 0.5); c.lineWidth = r * 0.9; c.beginPath(); c.moveTo(fromX, fromY); c.quadraticCurveTo((fromX + x) / 2 - 60, y - 40, x, y); c.stroke();
  c.strokeStyle = alpha('earth.snow', 0.8); c.lineWidth = r * 0.35; c.stroke();
  c.restore();
  ball(x, y, r, k, 0.8);
  for (const [dx, dy, s] of [[-1.8, -0.6, 0.5], [1.6, -1.2, 0.4], [1.9, 0.9, 0.45], [-1.2, 1.5, 0.35]]) sparkle(x + dx * r, y + dy * r, r * s, color('earth.snow'));
}
function sparkle(x, y, s, col){ c.fillStyle = col; c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill(); }
/* the "crack!" burst at the bat */
function burst(x, y, s, i){
  c.save(); c.translate(x, y);
  c.fillStyle = color('ui.gold'); c.beginPath(); for (let k = 0; k < 16; k++){ const a = k * Math.PI / 8, R = k % 2 ? s * 0.5 : s; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, s * 0.35, 0, 7); c.fill();
  c.strokeStyle = PC(i); c.lineWidth = s * 0.08; c.lineCap = 'round';
  for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4 + 0.2; c.beginPath(); c.moveTo(Math.cos(a) * s * 1.15, Math.sin(a) * s * 1.15); c.lineTo(Math.cos(a) * s * 1.5, Math.sin(a) * s * 1.5); c.stroke(); }
  c.restore();
}
/* the scoring pop-up (0092): one number, the player's colour, white with an outline */
function pop(x, y, text, i, size = 70){
  c.save(); c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = color('earth.snow'); c.lineWidth = size * 0.28; c.strokeText(text, x, y);
  c.fillStyle = i == null ? color('ui.gold') : PC(i); c.fillText(text, x, y);
  c.strokeStyle = INK(); c.lineWidth = size * 0.05; c.strokeText(text, x, y); c.restore();
}
function balloon(x, y, r, k, p = 'plain'){
  c.strokeStyle = alpha('shade.inkSoft', 0.8); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + r * 1.1); c.quadraticCurveTo(x + r * 0.3, y + r * 1.7, x - r * 0.1, y + r * 2.4); c.stroke();
  c.save(); c.translate(x, y); drawLook(c, r, { c: k, p, c2: (k + 1) % 4 }, H); c.restore();
}
function popped(x, y, r, k){
  for (let j = 0; j < 9; j++){ const a = j * 0.7, d = r * (1 + (j % 3) * 0.3); c.fillStyle = color(OBJECT[k]); c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); c.rotate(a); c.fillRect(-r * 0.12, -r * 0.05, r * 0.24, r * 0.1); c.restore(); }
  sparkle(x, y, r * 0.6, color('earth.snow'));
}
/* the soft "boing": a squiggle and little stars (a miss costs nothing) */
function boing(x, y, s){
  c.save(); c.strokeStyle = INK(); c.lineWidth = s * 0.08; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); for (let k = 0; k <= 12; k++) c.lineTo(x + s * 0.9 + k * s * 0.09, y - s * 0.5 + (k % 2 ? -1 : 1) * s * 0.18 - k * s * 0.05); c.stroke();
  for (const [dx, dy] of [[-0.9, -0.9], [0.1, -1.3], [1.0, -0.8]]) star(x + dx * s, y + dy * s, s * 0.22, color('ui.gold'));
  c.restore();
}

/* ---------- the HUD (shell look: faces top left, clock top right, the move card bottom left) ---------- */
function pills(n, scores = null){
  for (let i = 0; i < n; i++){
    const x = 60 + i * 108, y = 42;
    c.fillStyle = alpha('shade.shadow', 0.2); rr(x + 3, y + 5, 92, 92, 24); c.fill();
    c.fillStyle = color('shade.card'); rr(x, y, 92, 92, 24); c.fill();
    c.strokeStyle = PC(i); c.lineWidth = 6; rr(x + 3, y + 3, 86, 86, 21); c.stroke();
    portrait(c, x + 46, y + 46, 70, look(SEATS[i]), 0);
  }
  if (scores){ c.font = `800 56px ${FONT}`; c.textBaseline = 'middle'; c.fillStyle = INK(); c.fillText(scores, 172, 90); }
}
function clock(text){
  c.save(); c.font = `800 64px ${FONT}`; c.textAlign = 'right'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = color('earth.snow'); c.lineWidth = 12; c.strokeText(text, W - 64, 90); c.fillStyle = INK(); c.fillText(text, W - 64, 90);
  c.strokeStyle = color('ui.gold'); c.lineWidth = 9; c.beginPath(); c.arc(W - 64 - 175, 90, 24, -Math.PI / 2, Math.PI * 1.1); c.stroke(); c.restore();
}
function hint(text){
  c.save(); c.font = `800 46px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + 70; c.fillStyle = alpha('shade.card', 0.95); rr(W / 2 - w / 2, 140, w, 76, 38); c.fill();
  c.fillStyle = INK(); c.fillText(text, W / 2, 180); c.restore();
}
const card = (pose) => figureCard(c, W, H, pose, 0.4, { age: 2 });
const moment = (text, y = H * 0.22, k = 0.6) => lettering(c, W, H, 2, text, y, k);
function confetti(seed, n = 80, y1 = H * 0.6){
  const r = rnd(seed), cols = [...SEATS.map(s => 'fav.' + s), 'ui.gold', 'earth.snow'];
  for (let k = 0; k < n; k++){ c.save(); c.translate(r() * W, r() * y1); c.rotate(r() * 6); c.fillStyle = color(cols[k % cols.length]); c.fillRect(-9, -4, 18, 8); c.restore(); }
}
function firework(x, y, s, col){
  c.save(); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = s * 0.05;
  for (let k = 0; k < 14; k++){ const a = k * Math.PI / 7; c.beginPath(); c.moveTo(x + Math.cos(a) * s * 0.35, y + Math.sin(a) * s * 0.35); c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); c.stroke(); }
  c.fillStyle = col; for (let k = 0; k < 14; k++){ const a = k * Math.PI / 7 + 0.22; c.beginPath(); c.arc(x + Math.cos(a) * s * 1.15, y + Math.sin(a) * s * 1.15, s * 0.04, 0, 7); c.fill(); }
  c.restore();
}
function park({ dusk = false, balloons = true } = {}){
  sky(dusk); fence(); field();
  if (balloons){
    for (const [x, y, r, k, p] of [[0.27, 0.2, 38, 0, 'stripes'], [0.38, 0.13, 32, 1, 'dots'], [0.62, 0.17, 36, 3, 'stars'], [0.74, 0.25, 30, 2, 'band'], [0.86, 0.12, 34, 1, 'hearts'], [0.15, 0.27, 28, 3, 'plain']]) balloon(W * x, H * y, r, k, p);
  }
}
const MOUND = [W / 2, H * 0.53];
/* where the seats stand: one big child alone; two to four across the bottom */
const lanes = (n) => n === 1 ? [{ x: W * 0.6, h: H * 0.5 }] : Array.from({ length: n }, (_, i) => ({ x: W * (i + 0.5) / n, h: H * (n === 2 ? 0.44 : 0.36) }));
const BASE = H * 0.97;

/* ---------- the frames ---------- */
const frames = {
  /* the cover: one big swing, the ball flying off over the balloons */
  cover(){
    park();
    pitchy(...MOUND, 52, { wink: true });
    const x = W * 0.42, h = H * 0.56;
    flyball(W * 0.74, H * 0.2, 44, 0, 1, x - h * 0.9, BASE - h * 0.5);
    popped(W * 0.62, H * 0.17, 36, 3);
    burst(x - h * 1.0, BASE - h * 0.5, 70, 1);
    batter(1, x, BASE, h, 'swing');
    for (const [dx, i] of [[-0.3, 0], [0.75, 2], [0.95, 3]]) body(c, W * (0.5 + dx * 0.4) + (i === 0 ? -260 : 0), BASE, H * 0.28, look(SEATS[i], 'happy', 'grin'), 0.1, 'cheer', { back: true });
    lettering(c, W, H, 2, 'Big Swing', H * 0.13, 0.9);
    confetti(3, 40, H * 0.35);
  },
  /* one child alone: big, their own number, the first swings (0:09) */
  solo(){
    park();
    pitchy(...MOUND, 48, { puff: true });
    const L = lanes(1)[0];
    const rx = L.x - L.h * 0.62, ry = BASE - L.h * 0.45;
    ring(0, rx, ry, L.h * 0.16, 1);
    pitch(MOUND[0], MOUND[1] + 10, rx, ry, 0.82, 0, 10, L.h * 0.1);
    batter(0, L.x, BASE, L.h, 'ready');
    pills(1, '5'); clock('1:21'); hint('Swing the bat!');
    card('sweep');
  },
  /* four together: everyone has their own ball at once (0:44). Blue just hit one into a balloon, green swings, yellow missed (boing), pink waits */
  four(){
    park();
    pitchy(...MOUND, 40, { puff: true });
    const Ls = lanes(4), rr0 = (L) => [L.x - L.h * 0.62, BASE - L.h * 0.45];
    /* blue: a hit, the balloon pops */
    flyball(W * 0.3, H * 0.21, 26, 1, 0, Ls[0].x - Ls[0].h * 0.4, BASE - Ls[0].h * 0.75);
    popped(W * 0.27, H * 0.2, 38, 0); pop(W * 0.33, H * 0.12, '+2', 0, 64);
    /* green: the ball arriving in the ring */
    const g = rr0(Ls[1]); ring(1, ...g, Ls[1].h * 0.17, 1); pitch(MOUND[0] - 8, MOUND[1] + 10, g[0], g[1], 0.93, 2, 9, Ls[1].h * 0.1);
    /* yellow: a miss rolls off with a boing */
    const y = rr0(Ls[2]); ball(y[0] - 40, BASE - 50, 34, 3, 0.4); boing(y[0] - 40, BASE - 60, 70);
    /* pink: her ball still on its way */
    const p = rr0(Ls[3]); ring(3, ...p, Ls[3].h * 0.17, 0.5); pitch(MOUND[0] + 8, MOUND[1] + 10, p[0], p[1], 0.45, 1, 9, Ls[3].h * 0.1);
    batter(0, Ls[0].x, BASE, Ls[0].h, 'through');
    batter(1, Ls[1].x, BASE, Ls[1].h, 'swing');
    body(c, Ls[2].x, BASE, Ls[2].h, look('yellow', 'happy', 'grin'), 0, 'batUp', { back: true }); bat(Ls[2].x + Ls[2].h * 0.2, BASE - Ls[2].h * 0.5, -1.05, Ls[2].h * 0.72);
    batter(3, Ls[3].x, BASE, Ls[3].h, 'ready');
    pills(4); clock('0:46');
  },
  /* the other way (not recommended): turns at bat; one child up, the others on the bench with a "Next" tag */
  turns(){
    park();
    pitchy(...MOUND, 48, { puff: true });
    const x = W * 0.5, h = H * 0.5;
    c.fillStyle = alpha('sky.sun', 0.35); c.beginPath(); c.moveTo(x - 120, 0); c.lineTo(x + 120, 0); c.lineTo(x + 380, H); c.lineTo(x - 380, H); c.fill();
    const rx = x - h * 0.7, ry = BASE - h * 0.45; ring(2, rx, ry, h * 0.16, 1); pitch(MOUND[0], MOUND[1] + 10, rx, ry, 0.7, 3, 10, h * 0.1);
    batter(2, x, BASE, h, 'ready');
    /* the bench */
    c.fillStyle = color('room.woodDark'); rr(W * 0.71, BASE - 120, W * 0.27, 26, 8); c.fill(); rr(W * 0.73, BASE - 100, 18, 100, 6); c.fill(); rr(W * 0.95, BASE - 100, 18, 100, 6); c.fill();
    for (const [k, i] of [[0, 0], [1, 1], [2, 3]]) body(c, W * 0.76 + k * 160, BASE - 30, H * 0.24, look(SEATS[i], k === 2 ? 'wide' : 'dot', 'smile'), 0, k === 2 ? 'wave' : 'stand', { back: true });
    c.save(); c.font = `800 34px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.card'); rr(W * 0.76 + 2 * 160 - 55, BASE - 345, 110, 50, 25); c.fill(); c.strokeStyle = PC(3); c.lineWidth = 5; c.stroke(); c.fillStyle = INK(); c.fillText('Next', W * 0.76 + 320, BASE - 320); c.restore();
    pills(4); clock('0:38'); card('sweep');
  },
  /* the first new move (0:27): after a big hit, everyone runs on the spot and their little runners go round the bases */
  bases(){
    park({ balloons: false });
    pitchy(...MOUND, 40, { wink: true });
    /* the runners: small, round the diamond */
    for (const [i, x, y] of [[0, 0.73, 0.6], [1, 0.62, 0.51], [2, 0.4, 0.51], [3, 0.24, 0.6]]){
      c.fillStyle = alpha('earth.snow', 0.7); for (let k = 1; k < 4; k++){ c.beginPath(); c.arc(W * x + (x > 0.5 ? 24 : -24) * k, H * y + (x > 0.5 ? 14 : 14) * k * (i % 3 ? -0.4 : 1), 8 - k, 0, 7); c.fill(); }
      body(c, W * x, H * y + 10, H * 0.13, look(SEATS[i], 'happy', 'grin'), 0.3 + i * 0.1, 'run', {});
    }
    flyball(W * 0.5, H * 0.08, 22, 0, 1, W * 0.45, H * 0.3);
    const Ls = lanes(4); Ls.forEach((L, i) => batter(i, L.x, BASE, L.h, 'run', 0.1 + i * 0.07));
    pills(4); clock('1:00'); card('run');
    moment('Run the bases!', H * 0.2);
  },
  /* the second new move (1:01): a pop fly drops toward each child; reach up and catch it */
  popfly(){
    park();
    pitchy(...MOUND, 40, { wink: true });
    const Ls = lanes(4);
    Ls.forEach((L, i) => {
      const x = L.x, y = BASE - L.h * (i === 1 ? 1.12 : 1.45 + (i % 2) * 0.12);
      c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(x, BASE + 4, 60 - i * 6, 12, 0, 0, 7); c.fill();
      c.save(); c.setLineDash([10, 14]); c.strokeStyle = alpha('earth.snow', 0.85); c.lineWidth = 5; c.beginPath(); c.moveTo(x, y - 140); c.lineTo(x, y - 30); c.stroke(); c.restore();
      ball(x, y, 30, i, i);
      body(c, x, BASE, L.h, look(SEATS[i], i === 1 ? 'happy' : 'wide', i === 1 ? 'grin' : 'o'), 0, 'reach', { back: true });
      if (i === 1){ pop(x + 90, y - 60, '+3', 1, 60); for (const [dx, dy] of [[-70, -20], [70, -40], [0, -90]]) sparkle(x + dx, y + dy, 18, color('ui.gold')); }
    });
    pills(4); clock('0:29'); card('reach');
    moment('Catch it!', H * 0.2);
  },
  /* the finale (1:15): one giant ball for everybody at once, fireworks over the fence */
  finale(){
    park({ dusk: true, balloons: false });
    firework(W * 0.2, H * 0.15, 90, color('fav.pink')); firework(W * 0.8, H * 0.12, 110, color('ui.gold')); firework(W * 0.63, H * 0.26, 70, color('fav.sky'));
    pitchy(...MOUND, 46, { puff: true });
    const Ls = lanes(4);
    pitch(MOUND[0], MOUND[1] + 10, W * 0.5, H * 0.56, 0.75, 0, 16, 130);
    c.save(); c.setLineDash([40, 30]); c.strokeStyle = color('ui.gold'); c.lineWidth = 12; c.beginPath(); c.ellipse(W * 0.5, H * 0.56, 330, 150, 0, 0, 7); c.stroke(); c.restore();
    Ls.forEach((L, i) => batter(i, L.x, BASE, L.h, 'ready'));
    pills(4); clock('0:09');
    moment('Everybody swing!', H * 0.22);
    confetti(11, 50, H * 0.35);
  },
  /* all of them small on one sheet, with labels */
  sheet(im){
    c.fillStyle = color('shade.ink'); c.fillRect(0, 0, W, H);
    const order = [['cover', 'Cover'], ['solo', 'One child'], ['four', 'Four together (recommended)'], ['turns', 'Or: turns at bat'], ['bases', 'Run the bases'], ['popfly', 'Catch the pop fly'], ['finale', 'Finale: everybody swing']];
    const cw = 450, ch = 253, gx = 24;
    c.font = `800 44px ${FONT}`; c.fillStyle = color('shade.card'); c.textBaseline = 'top'; c.fillText('Big Swing: mock-up stills (a baseball game for LABS)', 30, 90);
    order.forEach(([k, label], n) => {
      const col = n % 4, row = Math.floor(n / 4), x = gx + col * (cw + gx), y = 230 + row * (ch + 110);
      if (im[k]) c.drawImage(im[k], x, y, cw, ch);
      c.font = `700 28px ${FONT}`; c.fillStyle = color('shade.card'); c.textBaseline = 'top'; c.fillText(label, x + 6, y + ch + 10);
    });
  }
};

window.__draw = async (name, im) => { c.clearRect(0, 0, W, H); c.save(); await frames[name](im || {}); c.restore(); };
await document.fonts.load(`800 40px ${FONT}`); await document.fonts.ready;
window.__ready = true;
