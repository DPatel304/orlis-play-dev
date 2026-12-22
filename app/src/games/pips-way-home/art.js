/* Pip's Way Home's art (LABS; the game: pips-way-home.js, its brief: docs/pips-way-home/README.md). Every colour is a palette name.
   Pip (the lost baby penguin), Mum, the colony, Tumble the snow hare, Wally the walrus, the whale, the polar scenes, the trail's things and the igloos;
   Pip and Mum were first drawn in tools/treasure-trail-giants.js and brought here. The small shared pieces (sparkles, the move icons, the hint bubble)
   are Treasure Trail's (treasure-trail-art.js), whose story this one replaced.

   Everything draws in LOGICAL units: 1080 high, LW wide (the screen's width at that scale). The game calls begin(c, LW) once per frame, inside its
   own save/scale, and every function here draws on that context. */
import { color, alpha, drawTheme, themeOn, drawLayer, ridgeAt, aiOn, pic, clamp } from '../../../kit/index.js';
import * as TT from './treasure-trail-art.js';

let c = null, W = 1920;
export const H = 1080;
export function begin(ctx, lw){ c = ctx; W = lw; TT.begin(ctx, lw); }
export const INK = () => color('shade.ink');
const TAU = Math.PI * 2;
const GOLD = 'ui.gold';
export const { rnd, rr, glow, sparkle, twinkle, moveIcon, hopHint } = TT;
const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

export const FLOOR = H * 0.965;            /* the children's feet */
export const TRAIL_Y = H * 0.6;            /* the trail's path, behind the children */
export const CARD_Y = H * 0.43, CARD_R = 150;
const PIP_DY = CARD_R + 22, PIP_R = 32, MOVE_R = 62;

/* ======================= small pieces ======================= */
function shadow(x, y, rx){ c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(x, y, rx, rx * 0.14, 0, 0, TAU); c.fill(); }
/* a soft scalloped outline round an ellipse: fluff, snow, cloud */
export function fluffy(x, y, rx, ry, n, bump, seed = 1){
  const r = rnd(seed); c.beginPath();
  for (let i = 0; i <= n; i++){
    const a0 = (i - 1) / n * TAU, a1 = i / n * TAU, am = (a0 + a1) / 2, b = bump * (0.75 + r() * 0.5);
    const p1 = [x + Math.cos(a1) * rx, y + Math.sin(a1) * ry], pm = [x + Math.cos(am) * (rx + b), y + Math.sin(am) * (ry + b)];
    if (i === 0) c.moveTo(p1[0], p1[1]); else c.quadraticCurveTo(pm[0], pm[1], p1[0], p1[1]);
  }
  c.closePath();
}
function eyes(x, y, gap, r, happy = false){
  for (const d of [-1, 1]){
    if (happy){ c.strokeStyle = INK(); c.lineWidth = r * 0.55; c.lineCap = 'round'; c.beginPath(); c.arc(x + d * gap, y + r * 0.2, r, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); continue; }
    c.fillStyle = INK(); c.beginPath(); c.ellipse(x + d * gap, y, r, r * 1.15, 0, 0, TAU); c.fill();
    c.fillStyle = color('shade.card'); c.beginPath(); c.arc(x + d * gap + r * 0.3, y - r * 0.4, r * 0.36, 0, TAU); c.fill();
  }
}
function cheeks(x, y, gap, r){ c.fillStyle = alpha('ui.go', 0.35); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(x + d * gap, y, r, r * 0.62, 0, 0, TAU); c.fill(); } }
export function fish(x, y, s, rot = 0, col = 'thing.teal'){
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = 4; c.lineJoin = 'round';
  c.beginPath(); c.ellipse(0, 0, 26, 13, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-22, 0); c.lineTo(-40, -12); c.lineTo(-40, 12); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = INK(); c.beginPath(); c.arc(12, -3, 3, 0, TAU); c.fill(); c.restore();
}
/* Pip's little footprints, three toes each, along a line */
export function prints(x0, y0, x1, y1, n, a = 0.9){
  c.fillStyle = alpha('sky.mid', a);
  for (let k = 0; k < n; k++){ const u = n > 1 ? k / (n - 1) : 0, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + (k % 2 ? 9 : -9);
    c.save(); c.translate(x, y); c.rotate(Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2); for (const [dx, dy] of [[-8, -10], [0, -14], [8, -10]]){ c.beginPath(); c.ellipse(dx, dy, 4, 9, dx * 0.05, 0, TAU); c.fill(); } c.restore(); }
}

/* ======================= the characters ======================= */
/* Pip: (x, base) feet, s height. A round pale chick with a dark hood, a white face, an orange beak and feet, a red bobble hat.
   pose: 'stand' | 'wave' | 'flap' | 'slide' (on the tummy). face: 'smile' | 'happy' | 'oh'. bob: a little hop (0..1) */
export function pip(x, base, s, { pose = 'stand', face = 'smile', dir = 1, bob = 0, tilt = 0 } = {}){
  c.save(); c.translate(x, base - bob * s * 0.1); c.rotate(tilt); c.scale(dir * s / 300, s / 300); c.lineJoin = 'round'; c.lineCap = 'round';
  if (pose === 'slide'){ c.translate(0, -60); c.rotate(-Math.PI / 2 + 0.15); c.translate(0, 150); }
  else shadow(0, bob * 30, 100);
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 7;
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 40, -10, 36, 16, d * 0.15, 0, TAU); c.fill(); c.stroke(); }
  const flip = (d, up) => { c.save(); c.translate(d * 92, -130); c.rotate(d * (up ? -2.3 : 0.35)); c.fillStyle = color('sky.mid'); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.ellipse(0, 50, 24, 62, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); };
  c.fillStyle = color('sky.low'); c.strokeStyle = INK(); c.lineWidth = 8; fluffy(0, -120, 105, 110, 22, 12, 5); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); c.beginPath(); c.ellipse(0, -100, 64, 74, 0, 0, TAU); c.fill();
  const up = pose === 'flap' || pose === 'slide';
  flip(-1, up); flip(1, up || pose === 'wave');
  c.save(); c.translate(0, -250);
  c.fillStyle = color('fur.charcoal'); c.strokeStyle = INK(); c.lineWidth = 8; fluffy(0, 0, 88, 80, 18, 10, 9); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); c.beginPath(); c.moveTo(0, -18); c.bezierCurveTo(-30, -50, -76, -20, -64, 18); c.bezierCurveTo(-54, 56, -20, 66, 0, 66); c.bezierCurveTo(20, 66, 54, 56, 64, 18); c.bezierCurveTo(76, -20, 30, -50, 0, -18); c.fill();
  eyes(0, 6, 28, 12, face === 'happy'); cheeks(0, 32, 48, 12);
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.moveTo(-18, 26); c.quadraticCurveTo(0, face === 'oh' ? 64 : 52, 18, 26); c.quadraticCurveTo(0, 18, -18, 26); c.fill(); c.stroke();
  c.fillStyle = color('thing.scarlet'); c.beginPath(); c.moveTo(-70, -36); c.quadraticCurveTo(-60, -110, 0, -112); c.quadraticCurveTo(60, -110, 70, -36); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); rr(-78, -50, 156, 28, 14); c.fill(); c.stroke();
  c.strokeStyle = alpha('shade.ink', 0.25); c.lineWidth = 5; for (const k of [-36, 0, 36]){ c.beginPath(); c.moveTo(k, -56); c.lineTo(k * 0.8, -100); c.stroke(); }
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 6; fluffy(4, -122, 24, 22, 10, 6, 2); c.fill(); c.stroke();
  c.restore(); c.restore();
}
/* a grown-up penguin (Mum, and the colony): taller, a dark back, a white front, gold cheeks. pose 'stand' | 'flap' | 'hug' */
export function penguin(x, base, s, { pose = 'stand', dir = 1, face = 'smile', bob = 0 } = {}){
  c.save(); c.translate(x, base - bob * s * 0.06); c.scale(dir * s / 300, s / 300); c.lineJoin = 'round'; c.lineCap = 'round'; shadow(0, 0, 80);
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 6; for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 30, -8, 30, 12, 0, 0, TAU); c.fill(); c.stroke(); }
  c.fillStyle = color('fur.charcoal'); c.lineWidth = 7; c.beginPath(); c.ellipse(0, -150, 74, 150, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); c.beginPath(); c.ellipse(4, -120, 52, 112, 0, 0, TAU); c.fill();
  const ang = pose === 'flap' ? -2.2 : pose === 'hug' ? -0.9 : 0.25;
  for (const d of [-1, 1]){ c.save(); c.translate(d * 66, -190); c.rotate(d * ang); c.fillStyle = color('fur.charcoal'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.ellipse(0, 50, 18, 60, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
  c.fillStyle = alpha(GOLD, 0.9); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 44, -236, 16, 22, d * 0.3, 0, TAU); c.fill(); }
  eyes(0, -250, 22, 9, face === 'happy');
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.moveTo(-12, -232); c.lineTo(0, -196); c.lineTo(12, -232); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
/* Tumble the snow hare: round and white, long ears with blue insides. pose 'stand' | 'hop' (ears back) | 'cheer' */
export function hare(x, base, s, { dir = 1, pose = 'stand', face = 'smile', bob = 0, squash = 0 } = {}){
  c.save(); c.translate(x, base - bob * s * 0.12); c.scale(dir * s / 300 * (1 + squash * 0.25), s / 300 * (1 - squash * 0.4)); c.lineJoin = 'round'; c.lineCap = 'round';
  shadow(0, bob * 40, 90);
  c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 7;
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 40, -14, 40, 18, 0, 0, TAU); c.fill(); c.stroke(); }
  fluffy(-86, -80, 26, 24, 10, 6, 3); c.fill(); c.stroke();
  fluffy(0, -100, 92, 90, 20, 9, 4); c.fill(); c.stroke();
  const back = pose === 'hop' ? 0.5 : 0;
  for (const d of [-1, 1]){ c.save(); c.translate(d * 34, -250); c.rotate(d * 0.18 - back); c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.ellipse(0, -60, 26, 72, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = color('sky.low'); c.beginPath(); c.ellipse(0, -60, 12, 52, 0, 0, TAU); c.fill(); c.restore(); }
  c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.ellipse(0, -220, 74, 66, 0, 0, TAU); c.fill(); c.stroke();
  eyes(0, -230, 28, 11, face === 'happy'); cheeks(0, -200, 46, 12);
  c.fillStyle = color('ui.go'); c.beginPath(); c.ellipse(0, -206, 10, 7, 0, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.moveTo(0, -198); c.lineTo(0, -188); c.arc(-7, -188, 7, 0, Math.PI * 0.8); c.moveTo(0, -188); c.arc(7, -188, 7, Math.PI, Math.PI * 0.2, true); c.stroke();
  if (pose === 'cheer'){ for (const d of [-1, 1]){ c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.ellipse(d * 90, -190, 18, 30, d * -0.6, 0, TAU); c.fill(); c.stroke(); } }
  c.restore();
}
/* Wally the walrus: a big brown friendly walrus, white tusks, a whiskery moustache. (x, base) the bottom of his body (in water, the sea is drawn over him) */
export function walrus(x, base, s, { dir = 1, face = 'smile', bob = 0, fish: hasFish = false, tilt = 0 } = {}){
  c.save(); c.translate(x, base - bob * s * 0.08); c.rotate(tilt); c.scale(dir * s / 300, s / 300); c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = color('earth.clay'); c.strokeStyle = INK(); c.lineWidth = 8;
  c.beginPath(); c.moveTo(-190, 0); c.bezierCurveTo(-200, -150, -120, -250, 0, -250); c.bezierCurveTo(130, -250, 200, -150, 190, 0); c.closePath(); c.fill(); c.stroke();
  for (const d of [-1, 1]){ c.save(); c.translate(d * 150, -60); c.rotate(d * 0.5); c.beginPath(); c.ellipse(0, 20, 34, 60, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
  eyes(0, -180, 46, 12, face === 'happy');
  c.fillStyle = color('earth.peach'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 30, -120, 40, 0, TAU); c.fill(); c.stroke(); }
  c.fillStyle = color('fur.brown'); c.beginPath(); c.ellipse(0, -146, 20, 14, 0, 0, TAU); c.fill();
  c.fillStyle = color('earth.snow'); for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * 18, -92); c.quadraticCurveTo(d * 30, -30, d * 22, -14); c.quadraticCurveTo(d * 10, -40, d * 6, -92); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = INK(); for (const d of [-1, 1]) for (const [dx, dy] of [[14, -126], [34, -116], [26, -136], [46, -130]]){ c.beginPath(); c.arc(d * dx, dy, 3.4, 0, TAU); c.fill(); }
  if (hasFish) fish(70, -110, 1.3, 0.4);
  c.restore();
}
/* the friendly whale: a big round back above the water, a happy eye, a spout. (x, sea) the water line at its middle */
export function whale(x, sea, s, { dir = 1, spout = 0, t = 0 } = {}){
  c.save(); c.translate(x, sea); c.scale(dir * s / 300, s / 300); c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = color('sea.far'); c.strokeStyle = INK(); c.lineWidth = 8;
  c.beginPath(); c.moveTo(-300, 20); c.bezierCurveTo(-300, -170, 260, -200, 300, 20); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-290, -10); c.quadraticCurveTo(-380, -60, -400, -120); c.quadraticCurveTo(-350, -70, -330, -110); c.quadraticCurveTo(-320, -40, -280, 0); c.closePath(); c.fill(); c.stroke();
  eyes(200, -70, 0, 13, true); cheeks(220, -40, 0, 16);
  c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.arc(220, -10, 40, 0.15 * Math.PI, 0.6 * Math.PI); c.stroke();
  if (spout > 0){ const h = 200 * spout; c.fillStyle = alpha('sea.sunlit', 0.95); c.strokeStyle = INK(); c.lineWidth = 6;
    c.beginPath(); c.moveTo(80, -140); c.quadraticCurveTo(70, -140 - h * 0.6, 40, -140 - h); c.quadraticCurveTo(80, -140 - h * 0.8, 120, -140 - h); c.quadraticCurveTo(90, -140 - h * 0.6, 100, -140); c.closePath(); c.fill(); c.stroke();
    for (let k = 0; k < 5; k++){ const a = k / 4 * Math.PI, r = 16 + 6 * Math.sin(t * 6 + k); c.fillStyle = color('sea.sunlit'); c.beginPath(); c.arc(80 + Math.cos(a) * 70, -140 - h + Math.sin(a) * -30, r, 0, TAU); c.fill(); c.stroke(); } }
  c.restore();
}
/* a snowman (the snowmen igloo, and things to steer round). tip: 0..1 he topples over */
export function snowman(x, base, s, { tip = 0, hat = 'thing.teal', t = 0, dir = 1 } = {}){
  c.save(); c.translate(x, base); c.rotate(dir * smooth(tip) * 1.5); c.scale(s / 300, s / 300); c.lineJoin = 'round';
  c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 7;
  c.beginPath(); c.arc(0, -80, 80, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(0, -200, 58, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 20, -212, 7, 0, TAU); c.fill(); } for (const k of [-1, 0, 1]){ c.beginPath(); c.arc(0, -100 + k * 30, 7, 0, TAU); c.fill(); }
  c.fillStyle = color('thing.orange'); c.beginPath(); c.moveTo(0, -200); c.lineTo(50, -192); c.lineTo(0, -186); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(0, -196, 26, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  const hy = -250 - smooth(clamp((tip - 0.2) / 0.5, 0, 1)) * 80;
  c.fillStyle = color(hat); c.strokeStyle = INK(); c.lineWidth = 6; rr(-56, hy, 112, 16, 6); c.fill(); c.stroke(); rr(-36, hy - 60, 72, 64, 8); c.fill(); c.stroke();
  c.restore();
}
/* a seal: round, grey-blue, whiskers; sneeze 0..1 (a puff of snow) */
export function seal(x, base, s, { sneeze = 0, dir = 1 } = {}){
  c.save(); c.translate(x, base); c.scale(dir * s / 300, s / 300); c.lineJoin = 'round'; c.lineCap = 'round'; shadow(0, 0, 120);
  c.fillStyle = color('sky.mid'); c.strokeStyle = INK(); c.lineWidth = 7;
  c.beginPath(); c.moveTo(-160, 0); c.bezierCurveTo(-160, -120, -40, -170, 40, -170); c.bezierCurveTo(130, -170, 150, -80, 130, 0); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-150, -10); c.lineTo(-210, -40); c.lineTo(-200, 10); c.closePath(); c.fill(); c.stroke();
  const shut = sneeze > 0.2 && sneeze < 0.6; eyes(50, -120, 34, 10, shut);
  c.fillStyle = INK(); c.beginPath(); c.ellipse(100, -96, 12, 9, 0, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 3; for (const k of [-1, 1]){ c.beginPath(); c.moveTo(100, -88 + k * 6); c.lineTo(150, -84 + k * 16); c.stroke(); }
  if (sneeze > 0.4){ const u = smooth((sneeze - 0.4) / 0.6); c.fillStyle = alpha('earth.snow', 1 - u * 0.4); c.strokeStyle = alpha('sky.mid', 0.9); c.lineWidth = 5; fluffy(150 + u * 260, -100 - u * 80, 40 + u * 140, 30 + u * 100, 16, 18, 7); c.fill(); c.stroke(); }
  c.restore();
}

/* ======================= the places ======================= */
/* the polar sky: day (pale blue) or night (the northern lights) */
export function polarSky(t = 0, { night = false } = {}){
  if (!night && drawTheme(c, W, H, 'winter', { t, strips: false })) return;   /* Winter's painted sky and clouds when its pictures are here */
  const g = c.createLinearGradient(0, 0, 0, H * 0.55);
  if (night){ g.addColorStop(0, color('space.deep')); g.addColorStop(1, color('sea.shade')); }
  else { g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.horizon')); }
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (night){ aurora(t); const r = rnd(4); c.fillStyle = color('night.star'); for (let i = 0; i < 40; i++){ c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 0.8 + i)); c.beginPath(); c.arc(r() * W, r() * H * 0.45, 1.5 + r() * 2, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  else { c.fillStyle = alpha('shade.card', 0.8); c.beginPath(); for (const [x, y, s] of [[W * 0.15, H * 0.1, 1], [W * 0.6, H * 0.07, 0.8], [W * 0.85, H * 0.18, 0.7]]) for (const [dx, dy, r] of [[0, 0, 50], [50, -18, 60], [104, 0, 46], [52, 14, 52]]){ c.moveTo(x + (dx + r) * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); } c.fill(); }
}
/* the northern lights: soft green and teal ribbons that sway */
export function aurora(t = 0, a = 1){
  for (const [col, y0, k] of [['meadow.fresh', H * 0.16, 0], ['thing.teal', H * 0.24, 1], ['sea.sunlit', H * 0.1, 2]]){
    const g = c.createLinearGradient(0, y0 - 80, 0, y0 + 120); g.addColorStop(0, alpha(col, 0)); g.addColorStop(0.5, alpha(col, 0.45 * a)); g.addColorStop(1, alpha(col, 0));
    c.fillStyle = g; c.beginPath(); c.moveTo(0, y0 + 120);
    for (let i = 0; i <= 12; i++){ const x = W * i / 12; c.lineTo(x, y0 - 60 + Math.sin(i * 0.9 + t * 0.6 + k) * 50); }
    c.lineTo(W, y0 + 140); for (let i = 12; i >= 0; i--){ const x = W * i / 12; c.lineTo(x, y0 + 100 + Math.sin(i * 0.9 + t * 0.6 + k) * 50); } c.closePath(); c.fill();
  }
}
/* far icy mountains and the sea along the horizon */
/* the painted ice and sea (the owner, 2026-12-12: "Paint ice, sea and floes"): the sea is one painted strip, repeated and drifting; small sheets of ice
   are painted floes; the far shore has a painted ice shelf along the water; the little iceberg that cracks off the colony's ice is the right half of a cracked floe */
export const ICE_PICS = ['ice-shelf', 'sea-strip', 'ice-floe-big', 'ice-floe-small', 'ice-floe-half-right'];
export const iceOn = () => ICE_PICS.every(id => aiOn(id));
function tiled(id, x0, y, h, off = 0){ const im = pic(id), w = h * im.width / im.height, o = ((off % w) + w) % w; for (let x = x0 - o; x < W; x += w) c.drawImage(im, x, y, w + 1, h); }
/* a painted floe: its top surface from x0 to x1 at y (the picture's flat top sits about a fifth of the way down) */
function floe(id, x0, x1, y){ const im = pic(id), w = (x1 - x0) * 1.12, h = w * im.height / im.width; c.drawImage(im, (x0 + x1) / 2 - w / 2, y - h * 0.22, w, h); }
/* a far snowy mountain: a rounded peak, sunlit on its left, blue shade folding down its right, fading into the haze at its foot */
function mountain(x, base, w, h, night){
  const [lit, dim, haze] = night ? ['dusk.high', 'dusk.deep', 'sea.shade'] : ['earth.snow', 'sky.bright', 'sky.low'];
  const body = c.createLinearGradient(x - w * 0.3, base - h, x + w * 0.35, base); body.addColorStop(0, color(lit)); body.addColorStop(1, color(dim));
  c.fillStyle = body; c.beginPath(); c.moveTo(x - w / 2, base); c.bezierCurveTo(x - w * 0.2, base - h * 0.42, x - w * 0.13, base - h * 0.98, x, base - h); c.bezierCurveTo(x + w * 0.13, base - h * 0.98, x + w * 0.2, base - h * 0.42, x + w / 2, base); c.closePath(); c.fill();
  c.fillStyle = alpha(night ? 'night.hills' : 'sky.mid', 0.4);
  c.beginPath(); c.moveTo(x, base - h); c.bezierCurveTo(x + w * 0.02, base - h * 0.7, x - w * 0.07, base - h * 0.6, x + w * 0.02, base - h * 0.4); c.quadraticCurveTo(x + w * 0.08, base - h * 0.2, x, base); c.lineTo(x + w / 2, base); c.bezierCurveTo(x + w * 0.2, base - h * 0.42, x + w * 0.13, base - h * 0.98, x, base - h); c.fill();
  const foot = c.createLinearGradient(0, base - h * 0.55, 0, base); foot.addColorStop(0, alpha(haze, 0)); foot.addColorStop(1, alpha(haze, 0.9)); c.fillStyle = foot;
  c.fillRect(x - w / 2, base - h * 0.55, w, h * 0.55);
}
const PEAKS = [[0.09, 520, 190], [0.25, 700, 270], [0.58, 560, 200], [0.7, 760, 290], [0.94, 620, 220]];
export function farIce(y = H * 0.5, { sea = true, night = false } = {}){
  c.save(); c.beginPath(); c.rect(0, 0, W, y); c.clip(); for (const [mx, mw, mh] of PEAKS) mountain(W * mx, y, mw, mh, night); c.restore();
  if (themeOn('winter')){   /* Winter's painted snowy hills along the horizon, dusky blue at night */
    const [tint, amt] = night ? ['dusk.deep', 0.75] : ['sky.clear', 0.3];
    drawLayer(c, W, H, 'layer-far@winter', y / H, 0.2, { shift: 0.1, wide: 1.5, tint: color(tint), amt });
    if (!night) for (const [x, h] of [[0.07, 0.4], [0.2, 0.3], [0.74, 0.36], [0.9, 0.46]]) pine(x * W, ridgeAt('layer-mid@winter', W, H, x * W, y / H + 0.01, 0.16, { shift: 0.55, wide: 1.5 }) + H * 0.02, h);
    drawLayer(c, W, H, 'layer-mid@winter', y / H + 0.01, 0.16, { shift: 0.55, wide: 1.5, ...night && { tint: color('dusk.high'), amt: 0.6 } });
    if (sea && iceOn() && !night){ const sh = 70; tiled('sea-strip', 0, y - 4, H - y + 4); c.fillStyle = color('sky.low'); c.fillRect(0, y - sh * 0.75, W, sh * 0.75); tiled('ice-shelf', 0, y - sh, sh); return; }
  }
  if (sea){ c.fillStyle = color(night ? 'sea.shade' : 'sea.far'); c.fillRect(0, y, W, H - y); }
}
/* a sheet of ice: a flat top at y, a blue edge below */
export function iceSheet(x0, x1, y, depth = 60){
  if (x1 - x0 < 700 && iceOn()) return floe(x1 - x0 < 300 ? 'ice-floe-small' : 'ice-floe-big', x0, x1, y);
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.moveTo(x0, y + depth); c.lineTo(x0 + 20, y); c.lineTo(x1 - 20, y); c.lineTo(x1, y + depth); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('sky.low'); c.beginPath(); c.moveTo(x0 + 6, y + depth - 4); c.lineTo(x0 + 22, y + 18); c.lineTo(x1 - 22, y + 18); c.lineTo(x1 - 6, y + depth - 4); c.closePath(); c.fill();
}
function water(y, t = 0, a = 0.92){
  if (iceOn()){ c.save(); c.globalAlpha *= a; tiled('sea-strip', 0, y - 6, H - y + 6, t * 20); c.restore(); return; }
  c.fillStyle = alpha('sea.sunlit', a); c.beginPath(); c.moveTo(0, H); c.lineTo(0, y);
  for (let i = 0; i <= 24; i++){ const x = W * i / 24; c.quadraticCurveTo(x - W / 48, y + (i % 2 ? -12 : 12) + Math.sin(t * 2 + i) * 3, x, y); }
  c.lineTo(W, H); c.closePath(); c.fill();
  c.strokeStyle = alpha('shade.card', 0.8); c.lineWidth = 5; c.lineCap = 'round'; const r = rnd(5);
  for (let i = 0; i < 14; i++){ const x = (r() * W + t * 20) % W, yy = y + 30 + r() * (H - y - 40); c.beginPath(); c.arc(x, yy, 18, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
}
function snowGround(y = H * 0.52){
  c.fillStyle = color('shade.card'); c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * 0.3, y - 30, W * 0.7, y + 30, W, y - 10); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.fillStyle = alpha('sky.low', 0.7); const r = rnd(9); for (let i = 0; i < 30; i++){ c.beginPath(); c.ellipse(r() * W, y + 40 + r() * (H - y), 30 + r() * 40, 6, 0, 0, TAU); c.fill(); }
}
function snowHill(x, base, w, h){
  const g = c.createLinearGradient(x - w * 0.2, base - h, x + w * 0.25, base); g.addColorStop(0, color('earth.snow')); g.addColorStop(1, color('sky.low'));
  c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, base); c.quadraticCurveTo(x, base - h * 2, x + w / 2, base); c.closePath(); c.fill();
}
/* a mound of blown snow: flat on the ground, steeper on one side, blue in its shade */
function drift(x, base, w, h){
  shadow(x + w * 0.05, base + 2, w * 0.46);
  const g = c.createLinearGradient(x - w * 0.2, base - h, x + w * 0.2, base); g.addColorStop(0.3, color('earth.snow')); g.addColorStop(1, color('sky.mid'));
  c.fillStyle = g; c.strokeStyle = alpha('sky.high', 0.9); c.lineWidth = 5; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - w / 2, base); c.bezierCurveTo(x - w * 0.34, base - h * 0.1, x - w * 0.3, base - h * 0.75, x - w * 0.16, base - h * 0.8); c.bezierCurveTo(x - w * 0.08, base - h * 0.84, x - w * 0.04, base - h, x + w * 0.08, base - h);
  c.bezierCurveTo(x + w * 0.24, base - h, x + w * 0.26, base - h * 0.2, x + w / 2, base); c.closePath(); c.fill(); c.stroke();
}
/* the one snowy pine, near and far: three soft rounded tiers, lit from the left, snow lying on each */
function pine(x, base, s){
  c.save(); c.translate(x, base); c.scale(s, s); c.fillStyle = color('earth.bark'); c.fillRect(-13, -46, 26, 46);
  const tier = (w, y, h, wave) => { c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(-w * 0.35, y - h * 0.45, -10, y - h); c.quadraticCurveTo(0, y - h - 10, 10, y - h); c.quadraticCurveTo(w * 0.35, y - h * 0.45, w, y);
    for (let k = 0; k < 4; k++) c.quadraticCurveTo(w - w * (k + 0.5) / 2, y + wave, w - w * (k + 1) / 2, y); c.closePath(); };
  for (const [w, y, h] of [[108, -36, 130], [84, -112, 120], [58, -184, 106]]){
    const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, color('meadow.leaf')); g.addColorStop(1, color('meadow.shade')); c.fillStyle = g; tier(w, y, h, 22); c.fill();
    c.fillStyle = color('earth.snow'); tier(w * 0.62, y - h * 0.42, h * 0.58, 16); c.fill();
  }
  c.restore();
}
export function igloo(x, base, s, { open = 0, glow: gl = 0, prints: pr = false } = {}){
  c.save(); c.translate(x, base); c.scale(s / 300, s / 300); c.lineJoin = 'round';
  if (gl > 0) glow(0, -120, 300, GOLD, 0.35 * gl);
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(-200, 0); c.bezierCurveTo(-200, -260, 200, -260, 200, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = alpha('sky.mid', 0.9); c.lineWidth = 5; for (const y of [-60, -120, -170]){ const hw = Math.sqrt(Math.max(0, 1 - Math.pow((y + 0) / -200, 2))) * 196; c.beginPath(); c.moveTo(-hw, y); c.lineTo(hw, y); c.stroke(); }
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(-80, 0); c.lineTo(-80, -70); c.bezierCurveTo(-80, -140, 80, -140, 80, -70); c.lineTo(80, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color(open > 0 ? 'room.glow' : 'sea.shade'); c.beginPath(); c.moveTo(-54, 0); c.lineTo(-54, -64); c.bezierCurveTo(-54, -110, 54, -110, 54, -64); c.lineTo(54, 0); c.closePath(); c.fill();
  if (pr) prints(-20, 30, -120, 140, 3, 0.8);
  c.restore();
}

/* ---------- the scenes (each: t the clock, k seconds into the scene) ---------- */
export const CRACK_AT = 3.2, DRIFT_AT = 4.0;
/* the colony: Pip slides on the ice, the ice cracks, Pip drifts off on a little iceberg waving; Mum flaps. done: the party at the end (Pip home) */
export function colony(t, k, { home = false } = {}){
  polarSky(t); farIce(H * 0.48);
  water(H * 0.62, t);
  const edge = W * 0.55;
  iceSheet(-40, edge, H * 0.6, 520);
  for (const [mx, sc, d] of [[0.06, 0.55, 1], [0.13, 0.62, 1], [0.2, 0.52, -1], [0.27, 0.58, 1]]) penguin(W * mx, H * 0.7, 300 * sc, { dir: d, pose: home && Math.floor(t * 2 + mx * 10) % 2 ? 'flap' : 'stand', bob: home ? Math.abs(Math.sin(t * 5 + mx * 9)) : 0 });
  if (home) return;
  /* Pip slides back and forth, then the ice cracks under the little iceberg and it drifts off */
  const drift = smooth((k - DRIFT_AT) / 3), bx = edge - 40 + drift * W * 0.25, by = H * 0.62 + drift * 10;
  if (k >= CRACK_AT){ c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.moveTo(edge - 240, H * 0.6); c.lineTo(edge - 220, H * 0.64); c.lineTo(edge - 250, H * 0.68); c.lineTo(edge - 230, H * 0.75); c.stroke(); }
  if (k >= CRACK_AT){ c.save(); c.translate(bx - (edge - 40), 0); c.fillStyle = color('sea.far'); if (iceOn()) floe('ice-floe-half-right', edge - 240, edge + 20, by); else iceSheet(edge - 240, edge + 20, by, 60); c.restore(); }
  const slide = k < CRACK_AT, sx = slide ? W * 0.38 + Math.sin(k * 1.6) * W * 0.08 : bx - 130 + (k >= CRACK_AT ? 0 : 0);
  if (slide) pip(sx, H * 0.6 + 4, 180, { pose: 'slide', face: 'happy', dir: Math.cos(k * 1.6) > 0 ? 1 : -1 });
  else pip(bx - 130, by + 4, 180, { pose: k > DRIFT_AT ? 'wave' : 'stand', face: 'oh', bob: k > DRIFT_AT ? Math.abs(Math.sin(t * 3)) * 0.3 : 0 });
  penguin(W * 0.34, H * 0.7, 300, { pose: k >= CRACK_AT ? 'flap' : 'stand', face: 'smile', bob: k >= CRACK_AT ? Math.abs(Math.sin(t * 8)) * 0.4 : 0 });
}
/* the meeting with a friend: Tumble pops up out of a snowdrift (hills), Wally pops up out of the sea with Pip's fish (shore) */
export function meetHare(t, k){
  polarSky(t); farIce(H * 0.5, { sea: false }); snowHill(W * 0.2, H * 0.6, 900, 160); snowHill(W * 0.75, H * 0.6, 1100, 200); snowGround(H * 0.56);
  pine(W * 0.08, H * 0.62, 0.9); pine(W * 0.92, H * 0.6, 1.1);
  const up = smooth((k - 0.5) / 0.7), hop = k > 1.4 ? Math.abs(Math.sin(t * 5)) : 0;
  c.save(); c.beginPath(); c.rect(0, 0, W, H * 0.74); c.clip(); hare(W * 0.5, H * 0.74 + (1 - up) * 300, 300, { pose: k > 1.4 ? 'cheer' : 'stand', face: k > 1.4 ? 'happy' : 'smile', bob: hop }); c.restore();
  drift(W * 0.5, H * 0.79, 520, 100);
  prints(W * 0.6, H * 0.85, W * 0.95, H * 0.8, 6);
}
export function meetWalrus(t, k){
  polarSky(t); farIce(H * 0.46); water(H * 0.52, t, 1);
  iceSheet(W * 0.05, W * 0.3, H * 0.66, 60); iceSheet(W * 0.72, W * 0.98, H * 0.7, 60);
  prints(W * 0.75, H * 0.71, W * 0.95, H * 0.69, 4);
  const up = smooth((k - 0.4) / 0.8);
  walrus(W * 0.5, H * 0.76 + (1 - up) * 280, 300, { fish: true, face: k > 1.4 ? 'happy' : 'smile', bob: k > 1.4 ? Math.abs(Math.sin(t * 3)) * 0.5 : 0 });
  water(H * 0.76, t + 3, 0.85);
}
/* the bay under the northern lights: Pip's footprints go two ways */
export function bay(t, k = 0){
  polarSky(t, { night: true }); farIce(H * 0.5, { night: true });
  water(H * 0.56, t, 0.7);
  iceSheet(-40, W + 40, H * 0.64, 500);
  prints(W * 0.5, H * 0.95, W * 0.34, H * 0.7, 6, 0.8); prints(W * 0.5, H * 0.95, W * 0.66, H * 0.7, 6, 0.8);
}
/* the found scene's ending: home again (the colony, everyone cheering, Mum hugging Pip, fish confetti) */
export const HUG_AT = 1.0;
export function party(t, k, { friend = 'hare' } = {}){
  colony(t, k, { home: true });
  const fall = (seed) => { const r = rnd(seed); for (let i = 0; i < 18; i++){ const x = r() * W, sp = 120 + r() * 160, y = ((k * sp + r() * H) % (H * 0.9)) - 60; fish(x, y, 0.8, t * 2 + i, i % 3 ? 'thing.teal' : i % 2 ? 'thing.orange' : GOLD); } };
  const hug = smooth((k - HUG_AT) / 0.6);
  penguin(W * 0.44, H * 0.7, 300, { pose: hug > 0.5 ? 'hug' : 'flap', face: 'happy' });
  pip(W * 0.44 + 130 - hug * 60, H * 0.71, 170, { pose: hug > 0.5 ? 'stand' : 'flap', face: 'happy', bob: hug > 0.5 ? 0 : Math.abs(Math.sin(t * 6)), dir: -1 });
  if (friend === 'hare') hare(W * 0.7, H * 0.71, 210, { pose: 'cheer', face: 'happy', bob: Math.abs(Math.sin(t * 5)) });
  else { walrus(W * 0.74, H * 0.74, 230, { face: 'happy', bob: Math.abs(Math.sin(t * 3)) * 0.6, dir: -1 }); }
  if (k > 0.4) fall(11);
}

/* ---------- the choice places (each draws its two or three ways; the cards go over them) ---------- */
export const WAY2 = [0.3, 0.72], WAY3 = [0.29, 0.55, 0.81];
export function crossroads(t, { lit = [0, 0] } = {}){
  polarSky(t); farIce(H * 0.5, { sea: false });
  /* left: the snowy hills and pines; right: the icy shore and the sea */
  snowHill(W * 0.2, H * 0.62, 1000, 230); pine(W * 0.045, H * 0.64, 0.8); pine(W * 0.43, H * 0.64, 0.6);
  c.fillStyle = color('sea.far'); c.beginPath(); c.moveTo(W * 0.55, H * 0.56); c.lineTo(W, H * 0.52); c.lineTo(W, H * 0.7); c.lineTo(W * 0.62, H * 0.68); c.closePath(); c.fill();
  snowGround(H * 0.62);
  iceSheet(W * 0.7, W * 0.86, H * 0.58, 40); iceSheet(W * 0.86, W * 0.99, H * 0.55, 34);
  prints(W * 0.5, H * 0.95, W * 0.28, H * 0.72, 6); prints(W * 0.5, H * 0.95, W * 0.72, H * 0.72, 6);
  for (const k of [0, 1]) if (lit[k] > 0) glow(W * WAY2[k], H * 0.7, 300, GOLD, 0.4 * lit[k]);
}
export function hilltop(t, { lit = [0, 0] } = {}){
  polarSky(t); farIce(H * 0.58, { sea: false }); snowGround(H * 0.6);
  pine(W * 0.05, H * 0.66, 1); pine(W * 0.95, H * 0.66, 1.1);
  sled(W * WAY2[0], H * 0.68, 0.9, { lit: lit[0] }); snowball(W * WAY2[1], H * 0.73, 62, { lit: lit[1] });
  hare(W * 0.5, H * 0.68, 200, { pose: 'stand', bob: Math.abs(Math.sin(t * 3)) * 0.3 });
}
export function floes(t, { lit = [0, 0] } = {}){
  polarSky(t); farIce(H * 0.46); water(H * 0.52, t, 1);
  iceSheet(W * 0.36, W * 0.64, H * 0.7, 60);
  walrus(W * WAY2[0], H * 0.74, 220, { face: 'happy', bob: Math.abs(Math.sin(t * 2)) * 0.4 });
  whale(W * WAY2[1], H * 0.7, 220, { dir: -1, spout: 0.6 + 0.4 * Math.abs(Math.sin(t * 1.5)), t });
  water(H * 0.73, t + 2, 0.8);
  for (const k of [0, 1]) if (lit[k] > 0) glow(W * WAY2[k], H * 0.66, 300, GOLD, 0.4 * lit[k]);
}
export function lightsFork(t, { lit = [0, 0] } = {}){
  bay(t);
  /* left: the ice cave's mouth, glowing blue; right: the stepping stones under the lights */
  c.fillStyle = color('sky.low'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(W * 0.06, H * 0.66); c.bezierCurveTo(W * 0.06, H * 0.42, W * 0.5, H * 0.42, W * 0.5, H * 0.66); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('sea.shade'); c.beginPath(); c.moveTo(W * 0.18, H * 0.66); c.bezierCurveTo(W * 0.18, H * 0.5, W * 0.38, H * 0.5, W * 0.38, H * 0.66); c.closePath(); c.fill();
  glow(W * 0.28, H * 0.6, 160, 'sea.sunlit', 0.5 + 0.2 * Math.sin(t * 2));
  for (let k = 0; k < 5; k++){ const x = W * (0.6 + k * 0.08), y = H * (0.7 - k * 0.03); c.fillStyle = color('sky.low'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.ellipse(x, y, 60 - k * 6, 18 - k, 0, 0, TAU); c.fill(); c.stroke(); glow(x, y, 70, 'meadow.fresh', 0.3 + 0.2 * Math.sin(t * 3 + k)); }
  for (const k of [0, 1]) if (lit[k] > 0) glow(W * WAY2[k], H * 0.7, 300, GOLD, 0.4 * lit[k]);
}
/* the three igloos in the snow; state[i]: { open 0..1, what: 'pip' | 'seal' | 'snowmen' | null, k: seconds since it opened }; clue: the igloo Pip's footprints lead to */
export function igloos(t, { state = [{}, {}, {}], clue = -1, reveal = 1 } = {}){
  polarSky(t); farIce(H * 0.5, { sea: false }); snowGround(H * 0.56);
  c.fillStyle = alpha('shade.card', 0.4); c.fillRect(0, 0, W, H * 0.6);   /* (the mist) */
  for (let i = 0; i < 3; i++){
    const st = state[i] || {}, x = W * WAY3[i], base = H * 0.7;
    igloo(x, base, 240, { open: st.open || 0, glow: st.what === 'pip' ? smooth(st.k || 0) : 0 });
    if (st.what === 'seal'){ const u = smooth((st.k || 0) / 0.6); seal(x + 20, base + 10 - u * 10, 150 + 50 * u, { sneeze: clamp(((st.k || 0) - 0.6) / 1.4, 0, 1) }); }
    if (st.what === 'snowmen'){ const u = smooth((st.k || 0) / 0.6); for (const [dx, d] of [[-70, -1], [70, 1]]) snowman(x + dx * 1.2 * u, base + 10, 230, { tip: clamp(((st.k || 0) - 1.2) / 0.8, 0, 1), dir: d, hat: dx < 0 ? 'thing.teal' : 'thing.scarlet', t }); }
    if (st.what === 'pip'){ const u = smooth((st.k || 0) / 0.6); pip(x, base + 10, 120 + 60 * u, { pose: (st.k || 0) > 0.6 ? 'flap' : 'stand', face: 'happy', bob: (st.k || 0) > 0.6 ? Math.abs(Math.sin(t * 6)) : 0 }); }
  }
  if (clue >= 0 && reveal > 0){ c.save(); c.globalAlpha *= reveal; prints(W * 0.5, H * 0.92, W * WAY3[clue] + (clue - 1) * -40, H * 0.74, 6, 0.7); c.restore(); }
}

/* ---------- the rides' things ---------- */
export function sled(x, base, s, { lit = 0, tilt = 0 } = {}){
  c.save(); c.translate(x, base); c.rotate(tilt); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
  if (lit > 0) glow(0, -40, 220, GOLD, 0.4 * lit);
  c.strokeStyle = INK(); c.lineWidth = 16; c.beginPath(); c.moveTo(-130, 0); c.lineTo(110, 0); c.quadraticCurveTo(160, 0, 150, -40); c.stroke(); c.strokeStyle = color('thing.scarlet'); c.lineWidth = 8; c.stroke();
  c.fillStyle = color('earth.clay'); c.strokeStyle = INK(); c.lineWidth = 6; rr(-130, -58, 240, 34, 10); c.fill(); c.stroke();
  for (const sx of [-90, 70]){ c.beginPath(); c.moveTo(sx, -24); c.lineTo(sx, 0); c.stroke(); }
  c.restore();
}
export function snowball(x, base, r, { lit = 0, rot = 0 } = {}){
  if (lit > 0) glow(x, base - r, r * 1.8, GOLD, 0.4 * lit);
  shadow(x, base, r * 0.9);
  c.save(); c.translate(x, base - r); c.lineCap = 'round';
  const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05); g.addColorStop(0.35, color('earth.snow')); g.addColorStop(1, color('sky.mid'));
  c.rotate(rot); c.beginPath(); for (let k = 0; k <= 120; k++){ const a = k / 120 * TAU, q = r * (1 + 0.012 * Math.sin(a * 5) + 0.008 * Math.sin(a * 9 + 1)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.rotate(-rot);
  c.fillStyle = g; c.fill(); c.strokeStyle = INK(); c.lineWidth = 7; c.lineJoin = 'round'; c.stroke();
  c.rotate(rot); c.strokeStyle = alpha('sky.high', 0.55); c.lineWidth = r * 0.07;      /* the packed layers it has rolled up */
  for (const [q, a, len] of [[0.72, 0.2, 1.1], [0.72, 2.6, 0.8], [0.72, 4.3, 0.6], [0.42, 1.2, 1.5], [0.42, 4, 1.1]]){ c.beginPath(); c.arc(0, 0, r * q, a, a + len); c.stroke(); }
  c.restore();
}

/* ---------- the cards ---------- */
const PIC = {
  hills: (x, y, r) => { c.fillStyle = color('sky.low'); c.fillRect(x - r, y - r, r * 2, r * 2); snowHill(x - 30, y + r * 0.7, 300, 90); pine(x + 50, y + r * 0.62, 0.45); c.fillStyle = color('shade.card'); c.fillRect(x - r, y + r * 0.6, r * 2, r); },
  shore: (x, y, r) => { c.fillStyle = color('sky.low'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('sea.far'); c.fillRect(x - r, y, r * 2, r); iceSheet(x - 90, x + 10, y + 30, 26); iceSheet(x + 20, x + 120, y + 60, 26); fish(x - 20, y - 30, 1.4, -0.3); },
  sled: (x, y, r) => { c.fillStyle = color('sky.low'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('shade.card'); c.beginPath(); c.moveTo(x - r, y + 10); c.lineTo(x + r, y + 80); c.lineTo(x + r, y + r); c.lineTo(x - r, y + r); c.fill(); sled(x, y + 40, 0.6, { tilt: 0.12 }); },
  snowball: (x, y, r) => { c.fillStyle = color('sky.low'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('shade.card'); c.fillRect(x - r, y + 50, r * 2, r); snowball(x, y + 70, 80); },
  wally: (x, y, r) => { c.fillStyle = color('sea.far'); c.fillRect(x - r, y - r, r * 2, r * 2); walrus(x, y + 80, 150, { face: 'happy' }); c.fillStyle = alpha('sea.sunlit', 0.9); c.fillRect(x - r, y + 70, r * 2, r); },
  whale: (x, y, r) => { c.fillStyle = color('sky.low'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('sea.sunlit'); c.fillRect(x - r, y + 40, r * 2, r); whale(x + 10, y + 50, 130, { dir: -1, spout: 0.9 }); },
  cave: (x, y, r) => { c.fillStyle = color('sea.shade'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('sky.low'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.moveTo(x - 110, y + r); c.bezierCurveTo(x - 110, y - 90, x + 110, y - 90, x + 110, y + r); c.closePath(); c.fill(); c.stroke(); c.fillStyle = color('sea.shade'); c.beginPath(); c.moveTo(x - 55, y + r); c.bezierCurveTo(x - 55, y - 10, x + 55, y - 10, x + 55, y + r); c.closePath(); c.fill(); glow(x, y + 60, 80, 'sea.sunlit', 0.6); },
  aurora: (x, y, r) => { c.fillStyle = color('space.deep'); c.fillRect(x - r, y - r, r * 2, r * 2); c.save(); c.translate(x - W / 2, y - H * 0.28); aurora(0, 1.4); c.restore(); for (let k = 0; k < 3; k++){ c.fillStyle = color('sky.low'); c.beginPath(); c.ellipse(x - 50 + k * 50, y + 90 - k * 30, 34, 12, 0, 0, TAU); c.fill(); } },
  igloo: (x, y, r) => { c.fillStyle = color('sky.low'); c.fillRect(x - r, y - r, r * 2, r * 2); igloo(x, y + 80, 120); }
};
/* a choice card: (x, y) its middle, r its radius. pic: PIC's key. votes: the colours of the children choosing it. fill 0..1: the gold ring. move: the move icon in its corner */
export function card(x, y, r, pic, { votes = [], fill = 0, move = null, dim = false, pop = 0, bounce = 0, t = 0 } = {}){
  c.save(); if (dim) c.globalAlpha *= 0.72;
  const s = 1 + pop * 0.18; c.translate(x, y); c.scale(s, s); c.translate(-x, -y);
  if (fill > 0 || pop > 0) glow(x, y, r * 2.1, GOLD, 0.3 + Math.max(fill, pop) * 0.3);
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
  c.save(); c.beginPath(); c.arc(x, y, r - 10, 0, TAU); c.clip(); (PIC[pic] || PIC.igloo)(x, y, r - 10); c.restore();
  c.strokeStyle = alpha('sky.mid', 0.9); c.lineWidth = 14; c.beginPath(); c.arc(x, y, r + 16, 0, TAU); c.stroke();
  const f = Math.max(fill, pop);
  if (f > 0){ c.strokeStyle = color(GOLD); c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r + 16, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, f)); c.stroke(); }
  votes.forEach((col, i) => { const px = x + (i - (votes.length - 1) / 2) * 76, py = y + PIP_DY; c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.arc(px, py, PIP_R, 0, TAU); c.fill(); c.stroke(); c.fillStyle = col; rr(px - 24, py - 24, 48, 48, 13); c.fill(); c.stroke();
    c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(px + d * 9, py - 4, 4.2, 0, TAU); c.fill(); } c.lineWidth = 4; c.beginPath(); c.arc(px, py + 3, 9, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); });
  if (move){ const hop = Math.abs(Math.sin(t * 7)) * 24 * bounce, mx = x + r * 0.95, my = y - r * 0.8 - hop; c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.arc(mx, my, MOVE_R, 0, TAU); c.fill(); c.stroke(); moveIcon(move, mx, my + 3, MOVE_R / 60); }
  c.restore();
}

/* ======================= the trail (between the places: side-on, the ground scrolling by) ======================= */
/* theme: 'ice' (the ice by the sea), 'snow' (the hills), 'sea' (open water: the friend swims), 'cave' (inside the ice cave), 'night' (under the lights) */
export function trail(t, k, { d = 1, speed = 520, theme = 'ice' } = {}){
  const off = (f) => -d * k * speed * f, wrap = (x, span) => ((x % span) + span) % span;
  const night = theme === 'night';
  if (theme === 'cave'){
    c.fillStyle = color('sea.shade'); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++){ const x = wrap(off(0.4) + i * 360, 2880) - 200; c.fillStyle = color('sea.far'); c.beginPath(); c.moveTo(x - 140, 0); c.lineTo(x, 260 + (i % 3) * 60); c.lineTo(x + 140, 0); c.fill(); glow(x, 200, 140, 'sea.sunlit', 0.25 + 0.15 * Math.sin(t * 2 + i)); }
    c.fillStyle = color('sky.low'); c.fillRect(0, TRAIL_Y - 30, W, H);
    c.fillStyle = color('sea.far'); for (let i = 0; i < 10; i++){ const x = wrap(off(1.3) + i * 330, 3300) - 300; c.beginPath(); c.moveTo(x - 60, H); c.lineTo(x, H * 0.82 - (i % 2) * 40); c.lineTo(x + 60, H); c.fill(); }
    return;
  }
  polarSky(t, { night });
  if (theme === 'sea'){ farIce(H * 0.44); water(H * 0.5, t + k, 1); return; }
  farIce(H * 0.48, { sea: theme === 'ice', night });
  for (let i = 0; i < 6; i++){ const x = wrap(off(0.5) + i * 480, 2880) - 300; if (theme === 'snow') { snowHill(x, H * 0.56, 520, 80); if (i % 2) pine(x + 120, H * 0.58, 0.6); } else if (i % 3 === 0) iceSheet(x - 120, x + 120, H * 0.53, 30); }
  /* the snow: warm in the sun far off, cool blue toward us */
  const snow = c.createLinearGradient(0, H * 0.6, W * 0.12, H * 1.5); snow.addColorStop(0, color(night ? 'sky.low' : 'earth.snow')); snow.addColorStop(1, color(night ? 'sky.mid' : 'sky.bright'));
  c.fillStyle = snow; c.fillRect(0, H * 0.56, W, H * 0.44);
  const path = c.createLinearGradient(0, TRAIL_Y - 30, 0, TRAIL_Y + 60); for (const [u, a] of [[0, 0], [0.4, 0.55], [0.7, 0.45], [1, 0]]) path.addColorStop(u, alpha('sky.mid', a)); c.fillStyle = path; c.fillRect(0, TRAIL_Y - 30, W, 90);
  for (let i = 0; i < 12; i++){ const x = wrap(off(1.3) + i * 300, 3600) - 300, y = H * 0.76 + (i % 4) * 50; c.fillStyle = alpha('sky.low', 0.8); c.beginPath(); c.ellipse(x, y, 36, 8, 0, 0, TAU); c.fill(); }
}
/* the things at the beats. act 'hop': a crack, a snowdrift, a gap of water, a little wave, a glowing stone; 'duck': an icicle arch (back and front parts);
   'reach': a fish leaping up, a spout's splash, a glowing crystal, a falling star; 'lean': something to steer round (side -1 left, 1 right); 'run': a fish on the path */
export const ARCH_LOW = 170, HIGH = 380;
export function thing(act, theme, x, base, t, { part = 'all', side = 1, got = false, seed = 0 } = {}){
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  if (act === 'hop'){
    if (theme === 'snow'){ drift(x, base + 14, 260, 84); }
    else if (theme === 'sea'){ c.fillStyle = color('sea.sunlit'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.moveTo(x - 100, base); c.quadraticCurveTo(x - 20, base - 130, x + 60, base - 60); c.quadraticCurveTo(x + 20, base - 40, x + 100, base); c.closePath(); c.fill(); c.stroke(); }
    else if (theme === 'night'){ glow(x, base - 10, 140, 'meadow.fresh', 0.4); c.fillStyle = color('sky.low'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.ellipse(x, base - 10, 100, 26, 0, 0, TAU); c.fill(); c.stroke(); }
    else if (theme === 'cave'){ c.fillStyle = color('sea.sunlit'); c.strokeStyle = INK(); c.lineWidth = 6; rr(x - 70, base - 90, 140, 90, 14); c.fill(); c.stroke(); }
    else { c.fillStyle = color('sea.far'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.moveTo(x - 110, base + 8); c.lineTo(x - 50, base - 8); c.lineTo(x - 10, base + 10); c.lineTo(x + 40, base - 10); c.lineTo(x + 110, base + 6); c.lineTo(x + 100, base + 26); c.lineTo(x - 100, base + 28); c.closePath(); c.fill(); c.stroke(); }
  } else if (act === 'duck'){
    const top = base - ARCH_LOW - 120;
    if (part !== 'front'){ c.fillStyle = color('sky.low'); c.strokeStyle = INK(); c.lineWidth = 7; for (const d of [-1, 1]){ rr(x + d * 150 - 30, top, 60, ARCH_LOW + 120 + 20, 20); c.fill(); c.stroke(); } }
    if (part !== 'back'){ c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 7; rr(x - 190, top - 30, 380, 70, 30); c.fill(); c.stroke();
      c.fillStyle = color('sea.sunlit'); for (let k = -3; k <= 3; k++){ const ix = x + k * 46, len = 50 + (k % 2 ? 20 : 0); c.beginPath(); c.moveTo(ix - 14, top + 38); c.lineTo(ix, top + 38 + len); c.lineTo(ix + 14, top + 38); c.closePath(); c.fill(); c.stroke(); } }
  } else if (act === 'reach'){
    const y = base - HIGH;
    if (theme === 'sea'){ if (!got){ for (let k = 0; k < 4; k++){ c.fillStyle = color('sea.sunlit'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(x + Math.cos(k * 1.6) * 40, y + Math.sin(k * 1.6) * 30, 20, 0, TAU); c.fill(); c.stroke(); } } }
    else if (theme === 'cave'){ glow(x, y, 120, 'sea.sunlit', got ? 0.2 : 0.6); c.fillStyle = color(got ? 'sky.low' : 'sea.sunlit'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.moveTo(x, y - 60); c.lineTo(x + 30, y); c.lineTo(x, y + 60); c.lineTo(x - 30, y); c.closePath(); c.fill(); c.stroke(); }
    else if (theme === 'night'){ if (!got){ glow(x, y, 110, GOLD, 0.6); sparkle(x, y, 40, GOLD, t * 2); } }
    else if (!got){ fish(x, y + Math.sin(t * 6 + seed) * 10, 1.6, -0.6 + Math.sin(t * 4) * 0.2, seed % 2 ? 'thing.orange' : 'thing.teal'); }
  } else if (act === 'lean'){
    const sx = x, sy = base;
    if (theme === 'sea'){ c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.moveTo(sx - 90, sy); c.lineTo(sx - 40, sy - 150); c.lineTo(sx + 20, sy - 120); c.lineTo(sx + 90, sy); c.closePath(); c.fill(); c.stroke(); }
    else snowman(sx, sy, 210, { t, hat: seed % 2 ? 'thing.teal' : 'thing.scarlet' });
  } else if (act === 'run'){
    if (!got) fish(x, base - 14, 1.2, 0, seed % 2 ? 'thing.orange' : 'thing.teal');
  }
  c.restore();
}
/* the friend on the trail, doing the move with the children (the leader): 'mum' (Pip's Mum, until a friend is met), 'prints' (nobody: Pip's footprints only), 'hare', 'walrus', 'whale', 'sled' (Tumble on the sled), 'snowball' (Tumble rolls it), 'pip' (going home: Pip rides along with the friend) */
export function leader(kind, x, base, t, { lift = 0, squash = 0, reach = false, lean = 0, d = 1, beam = false, grow = 1, friend = 'hare' } = {}){
  const face = beam ? 'happy' : 'smile', bob = lift || squash ? 0 : Math.abs(Math.sin(t * 9));
  if (kind === 'prints') return;
  if (kind === 'mum'){ if (squash > 0 && c){ c.save(); c.translate(x, base); c.scale(1 + 0.25 * squash, 1 - 0.45 * squash); penguin(0, 0, 230, { dir: d, face: 'happy' }); c.restore(); } else penguin(x, base - lift, 230, { dir: d, pose: reach ? 'flap' : 'stand', face, bob: bob * 0.4 }); return; }
  if (kind === 'hare') hare(x, base - lift, 200, { dir: d, pose: reach ? 'cheer' : lift ? 'hop' : 'stand', face, bob: bob * 0.5, squash });
  else if (kind === 'walrus') walrus(x, base - lift + 40, 200, { dir: d, face, bob: bob * 0.3, tilt: lean * 0.3 });
  else if (kind === 'whale') whale(x, base + 40 - lift * 0.5, 200, { dir: d, spout: reach ? 1 : 0.3, t });
  else if (kind === 'sled'){ c.save(); c.translate(x, base - lift); c.rotate(lean * 0.25); sled(0, 0, 0.9, { tilt: 0 }); hare(0, -40, 170, { dir: d, pose: squash > 0.3 ? 'hop' : 'cheer', face, squash }); c.restore(); }
  else if (kind === 'snowball'){ snowball(x + d * 120, base - lift, 90 * grow, { rot: t * d * 3 }); hare(x - d * 40, base - lift, 180, { dir: d, pose: 'stand', face, bob: bob * 0.5, squash }); }
  else if (kind === 'pip'){ if (friend === 'walrus'){ walrus(x, base + 40, 200, { dir: d, face: 'happy', bob: bob * 0.3 }); pip(x, base - 160, 110, { pose: 'flap', face: 'happy', dir: d }); } else { hare(x, base - lift, 200, { dir: d, pose: 'stand', face: 'happy', bob: bob * 0.5 }); pip(x, base - 220 - lift, 100, { pose: 'flap', face: 'happy', dir: d }); } }
}
