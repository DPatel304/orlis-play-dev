/* The canvas stills of the Wrecking Ball City mock-up (a chain-reaction game, LABS idea): see tools/wrecking-ball-mock.mjs. Mock-up only: nothing here is in the app.
   Seen from behind the child: a friendly toy crane's arm crosses the top of the picture and its big soft ball hangs on a chain over a toy-block street.
   The child sways side to side with their hands together (the ball swings with them, bigger each sway), raises both arms to let go, and the ball
   bowls down the street into towers of toy blocks that topple into each other. No people anywhere: the city is toy blocks. Every colour is a palette name. */
import { color, alpha } from '../src/games/assets/palette.js';
import { body, portrait } from '../src/ui/avatar-art.js';
import { POSES, FRAMES, figureCard } from '../src/games/figure.js';
import { lettering } from '../src/games/results-stage.js';
import '../src/ui/paper-cut.js';

/* swaying poses for the mock-up only (move-card format; the app's poses are untouched): both hands together, held out to one side at chest height */
POSES.swayL = () => ({ lean: -0.18, arms: [[[-0.55, -0.15], [-0.75, -0.42]], [[0.05, -0.2], [-0.62, -0.45]]] });
POSES.swayR = () => ({ lean: 0.18, arms: [[[-0.05, -0.2], [0.62, -0.45]], [[0.55, -0.15], [0.75, -0.42]]] });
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
const HOR = H * 0.36, BASE = H * 0.97;
const depth = (y) => (y - HOR) / (H - HOR);                       /* 0 at the horizon, 1 at the bottom edge */
const halfRoad = (y) => W * 0.025 + W * 0.25 * depth(y);

/* ---------- the sky, the play-mat ground and the street ---------- */
function cloud(x, y, s, col = 'earth.snow'){
  c.fillStyle = color(col);
  for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.15, 0.75], [-0.85, 0.2, 0.7], [0.35, -0.45, 0.7]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); }
  rr(x - 1.3 * s, y + 0.05 * s, 2.9 * s, 0.85 * s, 0.42 * s); c.fill();
}
function sky(dusk){
  const g = c.createLinearGradient(0, 0, 0, HOR);
  g.addColorStop(0, color(dusk ? 'dusk.deep' : 'sky.high')); g.addColorStop(0.65, color(dusk ? 'dusk.rose' : 'sky.mid')); g.addColorStop(1, color(dusk ? 'sky.sunGlow' : 'sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, HOR + 2);
  const sun = c.createRadialGradient(W * 0.1, H * 0.1, 0, W * 0.1, H * 0.1, H * 0.35);
  sun.addColorStop(0, alpha('sky.sunGlow', 0.9)); sun.addColorStop(0.25, alpha('sky.sun', 0.55)); sun.addColorStop(1, alpha('sky.sun', 0));
  c.fillStyle = sun; c.fillRect(0, 0, W, HOR);
  if (!dusk){ c.fillStyle = color('sky.sun'); c.beginPath(); c.arc(W * 0.1, H * 0.1, H * 0.055, 0, 7); c.fill(); }
  cloud(W * 0.3, H * 0.2, H * 0.03); cloud(W * 0.78, H * 0.24, H * 0.026); cloud(W * 0.92, H * 0.12, H * 0.02);
  /* far hills over the toy city */
  c.fillStyle = color(dusk ? 'dusk.high' : 'meadow.far'); c.beginPath(); c.moveTo(0, HOR - H * 0.05);
  c.bezierCurveTo(W * 0.25, HOR - H * 0.11, W * 0.45, HOR - H * 0.03, W * 0.6, HOR - H * 0.08); c.bezierCurveTo(W * 0.8, HOR - H * 0.13, W * 0.92, HOR - H * 0.05, W, HOR - H * 0.07); c.lineTo(W, HOR); c.lineTo(0, HOR); c.fill();
}
function ground(){
  c.fillStyle = color('meadow.lawn'); c.fillRect(0, HOR, W, H - HOR);
  /* the play-mat's soft squares, fanning out */
  c.save(); c.beginPath(); c.rect(0, HOR, W, H - HOR); c.clip(); c.strokeStyle = alpha('meadow.haze', 0.45); c.lineWidth = 3;
  for (let k = -12; k <= 12; k++){ c.beginPath(); c.moveTo(W / 2 + k * W * 0.04, HOR); c.lineTo(W / 2 + k * W * 0.45, H); c.stroke(); }
  for (let y = HOR + 8, s = 10; y < H; s *= 1.35, y += s){ c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.restore();
  /* the street: a soft grey-violet road with white dashes and cream kerbs */
  const yb = H * 1.02;
  c.fillStyle = color('shade.light'); c.beginPath(); c.moveTo(W / 2 - halfRoad(HOR), HOR); c.lineTo(W / 2 + halfRoad(HOR), HOR); c.lineTo(W / 2 + halfRoad(yb), yb); c.lineTo(W / 2 - halfRoad(yb), yb); c.fill();
  c.strokeStyle = color('shade.paper'); c.lineWidth = 10;
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(W / 2 + d * halfRoad(HOR), HOR); c.lineTo(W / 2 + d * halfRoad(yb), yb); c.stroke(); }
  c.fillStyle = color('earth.snow');
  for (let y = HOR + 6, s = 8; y < H; s *= 1.28, y += s * 2){ const k = depth(y); c.beginPath(); c.moveTo(W / 2 - 2 - 6 * k, y); c.lineTo(W / 2 + 2 + 6 * k, y); c.lineTo(W / 2 + 2 + 6 * k, y + s); c.lineTo(W / 2 - 2 - 6 * k, y + s); c.fill(); }
}
/* a traffic-cone-style marker (orange and white), size by depth */
function cone(x, y, s){
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, s * 0.06);
  c.beginPath(); c.moveTo(x - s * 0.35, y); c.lineTo(x - s * 0.08, y - s); c.lineTo(x + s * 0.08, y - s); c.lineTo(x + s * 0.35, y); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('earth.snow'); c.fillRect(x - s * 0.22, y - s * 0.55, s * 0.44, s * 0.14);
  c.fillStyle = color('thing.orange', 'shade'); rr(x - s * 0.5, y - s * 0.06, s, s * 0.12, s * 0.04); c.fill();
}

/* ---------- toy blocks and towers ---------- */
/* one toy block, bottom centre at (0, 0) of the current transform: a front face, a top sliver and a painted mark (stars, dots, a window square, an arch) */
function block(w, h, col, deco = 'none', top = true){
  c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, w * 0.035);
  if (top){ c.fillStyle = color(col, 'light'); c.beginPath(); c.moveTo(-w / 2, -h); c.lineTo(-w / 2 + w * 0.12, -h - w * 0.14); c.lineTo(w / 2 + w * 0.12, -h - w * 0.14); c.lineTo(w / 2, -h); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = color(col, 'shade'); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, -h); c.lineTo(w / 2 + w * 0.12, -h - w * 0.14); c.lineTo(w / 2 + w * 0.12, -w * 0.14); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = color(col); rr(-w / 2, -h, w, h, w * 0.06); c.fill(); c.stroke();
  const m = Math.min(w, h);
  c.fillStyle = alpha('earth.snow', 0.92);
  if (deco === 'star') starAt(0, -h / 2, m * 0.3, alpha('earth.snow', 0.92));
  else if (deco === 'dots'){ for (const [dx, dy] of [[-0.22, -0.3], [0.22, -0.3], [-0.22, -0.7], [0.22, -0.7], [0, -0.5]]){ c.beginPath(); c.arc(dx * w, dy * h, m * 0.08, 0, 7); c.fill(); } }
  else if (deco === 'window'){ for (const dx of [-0.22, 0.22]) for (const dy of [-0.3, -0.7]){ rr(dx * w - m * 0.12, dy * h - m * 0.12, m * 0.24, m * 0.24, m * 0.05); c.fill(); } }
  else if (deco === 'arch'){ c.fillStyle = alpha('shade.shadow', 0.35); c.beginPath(); c.moveTo(-w * 0.25, 0); c.lineTo(-w * 0.25, -h * 0.4); c.arc(0, -h * 0.4, w * 0.25, Math.PI, 0); c.lineTo(w * 0.25, 0); c.fill(); }
  else if (deco === 'stripe'){ c.fillRect(-w / 2 + 2, -h * 0.58, w - 4, h * 0.16); }
}
function roof(w, col){
  c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, w * 0.035);
  c.beginPath(); c.moveTo(-w * 0.55, 0); c.lineTo(0, -w * 0.55); c.lineTo(w * 0.55, 0); c.closePath(); c.fill(); c.stroke();
}
function starAt(x, y, r, fill){ c.fillStyle = fill; c.beginPath(); for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, R = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } c.closePath(); c.fill(); }
/* a tower: a list of blocks [w, h, colour index, deco] (sizes in units of s) and an optional roof; tilt in radians about its bottom corner on the tilting side */
const SPECS = [
  [[1, 0.8, 1, 'window'], [0.85, 0.8, 0, 'window'], [0.85, 0.8, 1, 'window'], [0.7, 0.55, 3, 'star'], 'roof2'],
  [[1.1, 0.9, 2, 'arch'], [1.1, 0.6, 0, 'dots'], [0.75, 0.75, 1, 'window'], [0.75, 0.75, 3, 'window']],
  [[0.9, 0.7, 0, 'window'], [0.9, 0.7, 3, 'stripe'], [0.9, 0.7, 1, 'window'], [0.9, 0.7, 0, 'window'], [0.6, 0.5, 2, 'star'], 'roof1'],
  [[1.2, 0.7, 1, 'arch'], [0.9, 0.9, 3, 'window'], 'roof0'],
  [[0.8, 0.8, 3, 'window'], [0.8, 0.8, 2, 'dots'], [0.8, 0.8, 0, 'window'], [0.8, 0.8, 1, 'window'], [0.8, 0.8, 3, 'window'], [0.55, 0.45, 0, 'star']]
];
function tower(x, base, s, spec, tilt = 0, gold = -1){
  c.save(); c.translate(x, base);
  if (tilt){ const w0 = spec[0][0] * s; c.translate(Math.sign(tilt) * w0 / 2, 0); c.rotate(tilt); c.translate(-Math.sign(tilt) * w0 / 2, 0); }
  c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.ellipse(0, 0, spec[0][0] * s * 0.75, s * 0.12, 0, 0, 7); c.fill();
  let y = 0, wTop = s;
  spec.forEach((b, k) => {
    c.save(); c.translate(0, y);
    if (typeof b === 'string') roof(wTop, OBJ[+b.slice(4)]);
    else { const col = k === gold ? 'ui.gold' : OBJ[b[2]]; block(b[0] * s, b[1] * s, col, k === gold ? 'star' : b[3], k === spec.length - 1 || typeof spec[k + 1] === 'string'); y -= b[1] * s; wTop = b[0] * s; }
    c.restore();
  });
  c.restore();
}
/* a loose block flying through the air */
function flyer(x, y, s, col, a, deco = 'none'){ c.save(); c.translate(x, y + s * 0.4); c.rotate(a); block(s, s * 0.8, col, deco); c.restore(); }
/* a soft white puff of dust (snow-white, never smoke) */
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

/* the city: towers on both sides of the street and a few across its far end; `hit` maps a tower index to a tilt (toppling) */
const CITY = [
  /* [side, ground y (fraction of H), spec, gold block index or -1] */
  [-1, 0.70, 0, -1], [1, 0.71, 1, -1], [-1, 0.60, 2, -1], [1, 0.61, 4, 2], [-1, 0.52, 1, -1], [1, 0.53, 3, -1], [-1, 0.46, 4, -1], [1, 0.465, 0, -1], [0, 0.43, 2, -1], [0, 0.425, 3, 0]
];
function city({ hit = {}, gone = [], scale = 1, extra = null } = {}){
  const order = CITY.map((t, k) => [t, k]).sort((a, b) => a[0][1] - b[0][1]);
  for (const [[side, fy, spec, gold], k] of order){
    if (gone.includes(k)) continue;
    const y = H * fy, s = H * 0.26 * depth(y) * scale;
    const x = side === 0 ? W / 2 + (k === 8 ? -1 : 1) * s * 0.6 : W / 2 + side * (halfRoad(y) + s * 0.75);
    tower(x, y, s, SPECS[spec], hit[k] || 0, gold);
    if (extra) extra(k, x, y, s);
  }
}

/* ---------- the crane, the chain and the ball ---------- */
const PIVOT = [W * 0.5, H * 0.075];
/* the crane's arm: a lattice jib in orange coming in from the top left, a pulley over the pivot */
function crane(big = false){
  const y0 = PIVOT[1], th = big ? 46 : 36;
  c.save(); c.lineJoin = 'round';
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 4;
  c.beginPath(); c.moveTo(-40, y0 - th - 30); c.lineTo(PIVOT[0] + 70, y0 - th / 2); c.lineTo(PIVOT[0] + 70, y0 + th / 2); c.lineTo(-40, y0 + th - 10); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = color('thing.orange', 'shade'); c.lineWidth = 6;
  for (let x = 0; x < PIVOT[0] + 40; x += 70){ const yt = y0 - th / 2 - (1 - x / (PIVOT[0] + 70)) * 26, yb = y0 + th / 2 - (1 - x / (PIVOT[0] + 70)) * 4; c.beginPath(); c.moveTo(x, yt + 6); c.lineTo(x + 35, yb - 6); c.lineTo(x + 70, yt + 6); c.stroke(); }
  /* the pulley */
  c.fillStyle = color('fur.charcoal'); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.arc(PIVOT[0], PIVOT[1] + 6, 26, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('shade.light'); c.beginPath(); c.arc(PIVOT[0], PIVOT[1] + 6, 9, 0, 7); c.fill();
  c.restore();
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
function swingBall(a, L, r, i, { arc = true, power = 0, k = 1 } = {}){
  const x = PIVOT[0] + Math.sin(a) * L, y = PIVOT[1] + Math.cos(a) * L;
  if (arc){
    c.save(); c.setLineDash([16, 18]); c.lineCap = 'round'; c.strokeStyle = alpha('earth.snow', 0.85); c.lineWidth = 7;
    c.beginPath(); c.arc(PIVOT[0], PIVOT[1], L, Math.PI / 2 - 0.62, Math.PI / 2 + 0.62); c.stroke(); c.restore();
    /* motion lines behind the ball */
    c.save(); c.strokeStyle = alpha('fav.' + SEATS[i ?? 0], 0.5); c.lineCap = 'round';
    for (let j = 1; j <= 3; j++){ c.lineWidth = r * (0.35 - j * 0.07); c.beginPath(); c.arc(PIVOT[0], PIVOT[1], L + (j - 2) * r * 0.45, Math.PI / 2 - a + Math.sign(a) * 0.08, Math.PI / 2 - a + Math.sign(a) * (0.08 + 0.14 * j), a < 0); c.stroke(); }
    c.restore();
  }
  chain(PIVOT[0], PIVOT[1] + 6, x - Math.sin(a) * r * 1.05, y - Math.cos(a) * r * 1.05, k);
  if (power){
    c.save(); c.lineCap = 'round'; c.strokeStyle = alpha('earth.snow', 0.85); c.lineWidth = r * 0.16; c.beginPath(); c.arc(x, y, r * 1.35, 0, 7); c.stroke();
    c.strokeStyle = i == null ? color('ui.gold') : PC(i); c.lineWidth = r * 0.12; c.beginPath(); c.arc(x, y, r * 1.35, -Math.PI / 2, -Math.PI / 2 + power * Math.PI * 2); c.stroke(); c.restore();
    if (power >= 1) for (const [dx, dy] of [[-1.6, -0.8], [1.6, -0.9], [1.7, 0.7], [-1.5, 1.0]]) sparkle(x + dx * r, y + dy * r, r * 0.22, color('ui.gold'));
  }
  c.save(); c.translate(x, y); c.rotate(-a); ball(0, 0, r, i); c.restore();
  return [x, y];
}


/* the winch hub hanging from the crane: cranking your arms spins it, and the ball whirls round it in a big loop, faster as the energy fills.
   hub (x, y), loop radius R, the ball at angle a (0 = straight down, going round clockwise), energy 0..1 fills the loop's ring in the child's colour */
function whirl(hx, hy, R, r, a, i, energy, { k = 1, ghosts = 3 } = {}){
  chain(PIVOT[0], PIVOT[1] + 6, hx, hy - 34 * k, k);
  /* the loop: a white dashed track, filled round in the child's colour as the energy builds */
  c.save(); c.lineCap = 'round';
  c.setLineDash([18, 16]); c.strokeStyle = alpha('earth.snow', 0.8); c.lineWidth = 8 * k; c.beginPath(); c.arc(hx, hy, R, 0, 7); c.stroke(); c.setLineDash([]);
  c.strokeStyle = i == null ? alpha('ui.gold', 0.85) : alpha('fav.' + SEATS[i], 0.8); c.lineWidth = 16 * k; c.beginPath(); c.arc(hx, hy, R, Math.PI / 2, Math.PI / 2 + energy * Math.PI * 2); c.stroke();
  c.restore();
  const P = (u) => [hx - Math.sin(u) * R, hy + Math.cos(u) * R];
  /* speed: ghost balls and swoosh lines behind it */
  c.save(); c.lineCap = 'round';
  for (let j = 1; j <= 3; j++){ c.strokeStyle = alpha('earth.snow', 0.75 - j * 0.18); c.lineWidth = r * (0.5 - j * 0.1); c.beginPath(); c.arc(hx, hy, R + (j - 2) * r * 0.5, Math.PI / 2 + a - 0.15 - 0.35 * j * (0.4 + energy), Math.PI / 2 + a - 0.15); c.stroke(); }
  c.restore();
  for (let g = ghosts; g >= 1; g--){ const [x, y] = P(a - g * 0.32 * (0.5 + energy)); c.save(); c.globalAlpha = 0.18 + 0.08 * (ghosts - g); c.fillStyle = color('fur.charcoal'); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); }
  const [x, y] = P(a);
  c.strokeStyle = INK(); c.lineWidth = 9 * k; c.beginPath(); c.moveTo(hx, hy); c.lineTo(x, y); c.stroke(); c.strokeStyle = color('shade.mid'); c.lineWidth = 5 * k; c.stroke();
  /* the hub: a teal wheel with spokes, blurred round */
  c.save(); c.translate(hx, hy); c.rotate(a * 2);
  c.fillStyle = color('thing.teal'); c.strokeStyle = INK(); c.lineWidth = 4 * k; c.beginPath(); c.arc(0, 0, 40 * k, 0, 7); c.fill(); c.stroke();
  c.strokeStyle = color('thing.teal', 'light'); c.lineWidth = 7 * k; for (let s2 = 0; s2 < 4; s2++){ c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(-30 * k, 0); c.lineTo(30 * k, 0); c.stroke(); }
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.arc(0, 0, 11 * k, 0, 7); c.fill(); c.restore();
  c.save(); c.translate(x, y); c.rotate(a); ball(0, 0, r, i, { face: energy > 0.8 ? 'o' : 'grin', hook: false }); c.restore();
  if (energy >= 0.95) for (const [dx, dy] of [[-1, -1], [1, -1.1], [1.1, 0.9], [-1.05, 1]]) sparkle(hx + dx * R * 0.8, hy + dy * R * 0.8, r * 0.3, color('ui.gold'));
  return [x, y];
}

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
  for (const [a, col] of [[-2.4, 0], [-0.7, 1], [2.5, 3]]){ c.save(); c.translate(Math.cos(a) * 100, Math.sin(a) * 100); c.rotate(a); block(28, 24, OBJ[col], 'none', false); c.restore(); }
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
function scene({ dusk = false, hit, gone, extra, cones = true } = {}){
  sky(dusk); ground();
  if (cones) for (const [d, y] of [[-1, 0.86], [1, 0.88], [-1, 0.78], [1, 0.79]]){ const yy = H * y; cone(W / 2 + d * (halfRoad(yy) - 40 * depth(yy)), yy, 60 * depth(yy)); }
  city({ hit, gone, extra });
}

/* ---------- the frames ---------- */
const frames = {
  /* the cover: the ball bonks a tower, blocks fly, a golden party block bursts */
  cover(){
    scene({ hit: { 3: 0.5, 5: 0.25, 1: 0.15 }, gone: [7] });
    partyBurst(W * 0.74, H * 0.38, 70);
    for (const [x, y, s, k, a, d] of [[0.82, 0.28, 70, 1, 0.6, 'window'], [0.9, 0.42, 56, 3, -0.4, 'star'], [0.66, 0.2, 52, 0, 1.2, 'window'], [0.95, 0.2, 46, 2, 2.1, 'dots'], [0.71, 0.5, 40, 3, 0.3, 'none']]) flyer(W * x, H * y, s, OBJ[k], a, d);
    puff(W * 0.68, H * 0.55, 60); puff(W * 0.83, H * 0.62, 50);
    crane();
    chain(PIVOT[0], PIVOT[1] + 6, W * 0.62, H * 0.42);
    c.save(); c.translate(W * 0.655, H * 0.47); c.rotate(-0.8); ball(0, 0, 105, 1, { face: 'grin' }); c.restore();
    kid(1, W * 0.33, H * 0.42, 'jump', { eyes: 'happy', mouth: 'grin', t: 0.5 });
    lettering(c, W, H, 2, 'Wrecking Ball City', H * 0.25, 0.72);
    confetti(3, 30, W * 0.55, H * 0.15, W, H * 0.6);
  },
  /* one child alone, the first move (0:06): sway side to side, the ball swings with you, bigger each sway; the ring fills */
  solo(){
    scene();
    crane();
    const h = H * 0.4, x = W * 0.5;
    whirl(W * 0.5, H * 0.36, H * 0.17, 62, 2.2, 0, 0.65);
    kid(0, x, h, 'scrub', { mouth: 'grin', t: 0.3 }); rolling(x, BASE - h * 0.62, h, 0);
    pills(1, '0'); clock('1:24'); hint('Crank your arms!');
    card('scrub');
  },
  /* the second move (0:27): the ring is full, both arms up and the ball lets go and flies down the street */
  letgo(){
    scene();
    crane();
    /* the empty hook swinging back, the ball flying off down the street, shrinking as it goes, a trail in the child's colour */
    chain(PIVOT[0], PIVOT[1] + 6, W * 0.5, H * 0.36 - 34);
    c.save(); c.translate(W * 0.5, H * 0.36); c.fillStyle = color('thing.teal'); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); c.stroke(); c.fillStyle = color('fur.charcoal'); c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.restore();
    c.strokeStyle = INK(); c.lineWidth = 9; c.beginPath(); c.moveTo(W * 0.5, H * 0.36); c.lineTo(W * 0.56, H * 0.5); c.stroke(); c.strokeStyle = color('shade.mid'); c.lineWidth = 5; c.stroke();
    c.save(); c.lineCap = 'round'; c.strokeStyle = alpha('fav.' + SEATS[0], 0.55); c.lineWidth = 60; c.beginPath(); c.moveTo(W * 0.6, H * 0.54); c.quadraticCurveTo(W * 0.6, H * 0.5, W * 0.565, H * 0.44); c.stroke();
    c.strokeStyle = alpha('earth.snow', 0.85); c.lineWidth = 20; c.stroke(); c.restore();
    c.save(); c.setLineDash([10, 16]); c.strokeStyle = alpha('earth.snow', 0.9); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(W * 0.565, H * 0.44); c.quadraticCurveTo(W * 0.56, H * 0.42, W * 0.58, H * 0.46); c.stroke(); c.restore();
    ball(W * 0.56, H * 0.43, 46, 0, { face: 'o', spin: 0.3, hook: false });
    const h = H * 0.44, x = W * 0.42;
    kid(0, x, h, 'jump', { eyes: 'happy', mouth: 'grin', t: 0.5 });
    c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(x, BASE + 6, h * 0.22, 14, 0, 0, 7); c.fill();
    for (const [dx, dy] of [[-0.3, -0.2], [0.3, -0.2], [-0.38, -0.5], [0.38, -0.5]]) sparkle(x + dx * h, BASE + dy * h, 20, color('ui.gold'));
    pills(1, '640'); clock('1:03');
    moment('Jump!', H * 0.24);
    card('jump');
  },
  /* the chain reaction (0:52, one child): towers topple into each other, a golden party block bursts, the chain count climbs, the score with it */
  chain(){
    scene({ hit: { 0: -0.2, 2: 0.38, 4: 0.55, 3: -0.45, 5: -0.3, 6: 0.2 }, gone: [1] , extra: (k, x, y, s) => { if (k === 2 || k === 4) puff(x + s * 0.6, y - s * 0.1, s * 0.35, 0.8); } });
    partyBurst(W * 0.68, H * 0.37, 62);
    for (const [x, y, s, k, a, d] of [[0.36, 0.33, 50, 1, 0.8, 'window'], [0.3, 0.45, 44, 0, -0.5, 'star'], [0.44, 0.28, 36, 3, 1.4, 'dots'], [0.75, 0.25, 48, 2, 0.4, 'window'], [0.82, 0.4, 40, 3, -1.1, 'none'], [0.6, 0.22, 30, 0, 2.2, 'window']]) flyer(W * x, H * y, s, OBJ[k], a, d);
    ball(W * 0.47, H * 0.5, 50, 0, { face: 'grin', spin: -0.4, hook: false });
    puff(W * 0.5, H * 0.56, 40, 0.85);
    crane();
    chain(PIVOT[0], PIVOT[1] + 6, W * 0.5, H * 0.3);
    pop(W * 0.68, H * 0.24, '+500', 0, 80); pop(W * 0.33, H * 0.25, '+60', 0, 54); pop(W * 0.82, H * 0.5, '+40', 0, 46);
    chainCount(W * 0.86, H * 0.2, 14);
    const h = H * 0.42; kid(0, W * 0.5, h, 'cheer', { eyes: 'happy', mouth: 'grin' });
    pills(1, '2,180'); clock('0:38');
  },
  /* turns with four children (0:40): one child up in the spotlight swaying, the others on the bench, a "Next" tag; nobody's numbers */
  turns(){
    scene({ cones: false });
    crane();
    const x = W * 0.42, h = H * 0.46;
    c.fillStyle = alpha('sky.sun', 0.3); c.beginPath(); c.moveTo(x - 110, H * 0.3); c.lineTo(x + 110, H * 0.3); c.lineTo(x + 360, H); c.lineTo(x - 360, H); c.fill();
    whirl(x, H * 0.34, H * 0.15, 56, 4.1, 2, 0.4, { ghosts: 2 });
    kid(2, x, h, 'scrub', { mouth: 'grin', t: 0.6 }); rolling(x, BASE - h * 0.62, h, 2);
    /* the bench on the right */
    c.fillStyle = color('room.woodDark'); rr(W * 0.7, BASE - 120, W * 0.28, 26, 8); c.fill(); rr(W * 0.72, BASE - 100, 18, 100, 6); c.fill(); rr(W * 0.95, BASE - 100, 18, 100, 6); c.fill();
    for (const [k, i] of [[0, 3], [1, 0], [2, 1]]) body(c, W * 0.75 + k * 165, BASE - 30, H * 0.24, look(SEATS[i], k === 0 ? 'wide' : 'happy', 'smile'), 0, k === 0 ? 'wave' : 'cheer', { back: true });
    c.save(); c.font = `800 34px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.card'); rr(W * 0.75 - 55, BASE - 345, 110, 50, 25); c.fill(); c.strokeStyle = PC(3); c.lineWidth = 5; c.stroke(); c.fillStyle = INK(); c.fillText('Next', W * 0.75, BASE - 320); c.restore();
    pills(4, null, [0, 1, 3]); clock('0:50'); card('scrub');
  },
  /* the finale (1:15): the Tall Tower at the end of the street, one giant ball, all four sway together and let go together */
  finale(){
    sky(true); ground();
    for (const [d, y] of [[-1, 0.86], [1, 0.88]]){ const yy = H * y; cone(W / 2 + d * (halfRoad(yy) - 40 * depth(yy)), yy, 60 * depth(yy)); }
    city({ gone: [8, 9] });
    /* the Tall Tower: a giant stack of blocks with a golden star on top */
    const s = H * 0.11; tower(W * 0.5, H * 0.43, s, [[1.6, 0.9, 1, 'arch'], [1.4, 0.8, 0, 'window'], [1.4, 0.8, 3, 'window'], [1.2, 0.8, 1, 'window'], [1.2, 0.8, 2, 'dots'], [1.0, 0.8, 0, 'window'], [0.8, 0.7, 3, 'star'], 'roof1']);
    starAt(W * 0.5, H * 0.43 - s * 6.5, 30, color('ui.gold'));
    for (const [x, y, col] of [[0.2, 0.14, 'fav.pink'], [0.82, 0.1, 'ui.gold'], [0.68, 0.22, 'fav.sky']]){ c.save(); c.strokeStyle = color(col); c.lineCap = 'round'; c.lineWidth = 5; for (let k = 0; k < 14; k++){ const a = k * Math.PI / 7; c.beginPath(); c.moveTo(W * x + Math.cos(a) * 30, H * y + Math.sin(a) * 30); c.lineTo(W * x + Math.cos(a) * 85, H * y + Math.sin(a) * 85); c.stroke(); } c.restore(); }
    crane(true);
    whirl(W * 0.5, H * 0.33, H * 0.19, 105, 1.2, null, 0.85, { k: 1.4 });
    for (let i = 0; i < 4; i++){ const x = W * (0.3 + i * 0.205), h = H * 0.32; kid(i, x, h, 'scrub', { mouth: 'grin', t: 0.2 + i * 0.15 }); rolling(x, BASE - h * 0.62, h, i); }
    pills(4); clock('0:12');
    moment('Everybody crank!', H * 0.6);
    card('scrub');
  },
  /* all of them small on one sheet, with labels */
  sheet(im){
    c.fillStyle = color('shade.ink'); c.fillRect(0, 0, W, H);
    const order = [['cover', 'Cover'], ['solo', '1. Crank your arms: power up'], ['letgo', '2. Jump: let go'], ['chain', '3. The chain reaction'], ['turns', 'Four children: take turns'], ['finale', 'Finale: everybody crank']];
    const cw = 590, ch = 332, gx = 40;
    c.font = `800 44px ${FONT}`; c.fillStyle = color('shade.card'); c.textBaseline = 'top'; c.fillText('Wrecking Ball City: mock-up stills (a chain-reaction game for LABS)', 40, 60);
    order.forEach(([k, label], n) => {
      const col = n % 3, row = Math.floor(n / 3), x = gx + col * (cw + gx), y = 170 + row * (ch + 90);
      if (im[k]) c.drawImage(im[k], x, y, cw, ch);
      c.font = `700 30px ${FONT}`; c.fillStyle = color('shade.card'); c.textBaseline = 'top'; c.fillText(label, x + 6, y + ch + 12);
    });
  }
};

window.__draw = async (name, im) => { c.clearRect(0, 0, W, H); c.save(); await frames[name](im || {}); c.restore(); };
await document.fonts.load(`800 40px ${FONT}`); await document.fonts.ready;
window.__ready = true;
