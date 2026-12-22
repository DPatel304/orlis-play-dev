/* Pip's Way Home's art (its brief: docs/pips-way-home/README.md). Every colour is a palette name. Pip (the lost baby penguin), Mum, the colony, Tumble the
   snow hare, Wally the walrus, the whale, the polar places and the things in the show; stage.js turns them into paper puppets and puts them on the stage.
   Rounded boxes, glows and the seeded random are Treasure Trail's (treasure-trail-art.js).

   Everything draws in LOGICAL units: 1080 high, W wide. begin(c, W) says which context and how wide; every function here draws on that context. */
import { color, alpha, drawTheme, themeOn, winterLand, aiOn, pic, clamp } from '../../../kit/index.js';
import * as TT from './treasure-trail-art.js';

let c = null, W = 1920;
export const H = 1080;
export function begin(ctx, lw){ c = ctx; W = lw; TT.begin(ctx, lw); }
export const INK = () => color('shade.ink');
const TAU = Math.PI * 2;
const GOLD = 'ui.gold';
export const { rnd, rr, glow } = TT;
const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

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
/* the polar sky: day (pale blue) or night (the northern lights, 0..1 bright) */
export function polarSky(t = 0, { night = false, lights = 1 } = {}){
  if (!night && drawTheme(c, W, H, 'winter', { t, strips: false })) return;   /* Winter's painted sky and clouds when its pictures are here */
  const g = c.createLinearGradient(0, 0, 0, H * 0.55);
  if (night){ g.addColorStop(0, color('space.deep')); g.addColorStop(1, color('sea.shade')); }
  else { g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.horizon')); }
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (night){ aurora(t, lights); const r = rnd(4); c.fillStyle = color('night.star'); for (let i = 0; i < 40; i++){ c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 0.8 + i)); c.beginPath(); c.arc(r() * W, r() * H * 0.45, 1.5 + r() * 2, 0, TAU); c.fill(); } c.globalAlpha = 1; }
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
export function raft(x0, x1, y){ if (iceOn()) floe('ice-floe-big', x0, x1, y); else iceSheet(x0, x1, y); }
function floe(id, x0, x1, y){ const im = pic(id), w = (x1 - x0) * 1.12, h = w * im.height / im.width; c.drawImage(im, (x0 + x1) / 2 - w / 2, y - h * 0.22, w, h); }
export function farIce(y = H * 0.5, { sea = true, night = false } = {}){
  winterLand(c, W, H, y, { night });
  if (themeOn('winter')){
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
export function water(y, t = 0, a = 0.92){
  if (iceOn()){ c.save(); c.globalAlpha *= a; tiled('sea-strip', 0, y - 6, H - y + 6, t * 20); c.restore(); return; }
  c.fillStyle = alpha('sea.sunlit', a); c.beginPath(); c.moveTo(0, H); c.lineTo(0, y);
  for (let i = 0; i <= 24; i++){ const x = W * i / 24; c.quadraticCurveTo(x - W / 48, y + (i % 2 ? -12 : 12) + Math.sin(t * 2 + i) * 3, x, y); }
  c.lineTo(W, H); c.closePath(); c.fill();
  c.strokeStyle = alpha('shade.card', 0.8); c.lineWidth = 5; c.lineCap = 'round'; const r = rnd(5);
  for (let i = 0; i < 14; i++){ const x = (r() * W + t * 20) % W, yy = y + 30 + r() * (H - y - 40); c.beginPath(); c.arc(x, yy, 18, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
}
export function snowGround(y = H * 0.52){
  c.fillStyle = color('shade.card'); c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * 0.3, y - 30, W * 0.7, y + 30, W, y - 10); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.fillStyle = alpha('sky.low', 0.7); const r = rnd(9); for (let i = 0; i < 30; i++){ c.beginPath(); c.ellipse(r() * W, y + 40 + r() * (H - y), 30 + r() * 40, 6, 0, 0, TAU); c.fill(); }
}
export function snowHill(x, base, w, h){
  const g = c.createLinearGradient(x - w * 0.2, base - h, x + w * 0.25, base); g.addColorStop(0, color('earth.snow')); g.addColorStop(1, color('sky.low'));
  c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, base); c.quadraticCurveTo(x, base - h * 2, x + w / 2, base); c.closePath(); c.fill();
}
/* a mound of blown snow: flat on the ground, steeper on one side, blue in its shade */
export function drift(x, base, w, h){
  shadow(x + w * 0.05, base + 2, w * 0.46);
  const g = c.createLinearGradient(x - w * 0.2, base - h, x + w * 0.2, base); g.addColorStop(0.3, color('earth.snow')); g.addColorStop(1, color('sky.mid'));
  c.fillStyle = g; c.strokeStyle = alpha('sky.high', 0.9); c.lineWidth = 5; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - w / 2, base); c.bezierCurveTo(x - w * 0.34, base - h * 0.1, x - w * 0.3, base - h * 0.75, x - w * 0.16, base - h * 0.8); c.bezierCurveTo(x - w * 0.08, base - h * 0.84, x - w * 0.04, base - h, x + w * 0.08, base - h);
  c.bezierCurveTo(x + w * 0.24, base - h, x + w * 0.26, base - h * 0.2, x + w / 2, base); c.closePath(); c.fill(); c.stroke();
}
export function igloo(x, base, s, { open = 0, glow: gl = 0 } = {}){
  c.save(); c.translate(x, base); c.scale(s / 300, s / 300); c.lineJoin = 'round';
  if (gl > 0) glow(0, -120, 300, GOLD, 0.35 * gl);
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(-200, 0); c.bezierCurveTo(-200, -260, 200, -260, 200, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = alpha('sky.mid', 0.9); c.lineWidth = 5; for (const y of [-60, -120, -170]){ const hw = Math.sqrt(Math.max(0, 1 - Math.pow((y + 0) / -200, 2))) * 196; c.beginPath(); c.moveTo(-hw, y); c.lineTo(hw, y); c.stroke(); }
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(-80, 0); c.lineTo(-80, -70); c.bezierCurveTo(-80, -140, 80, -140, 80, -70); c.lineTo(80, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color(open > 0 ? 'room.glow' : 'sea.shade'); c.beginPath(); c.moveTo(-54, 0); c.lineTo(-54, -64); c.bezierCurveTo(-54, -110, 54, -110, 54, -64); c.lineTo(54, 0); c.closePath(); c.fill();
  c.restore();
}

/* ---------- the show's things ---------- */
export function sled(x, base, s, { tilt = 0 } = {}){
  c.save(); c.translate(x, base); c.rotate(tilt); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = INK(); c.lineWidth = 16; c.beginPath(); c.moveTo(-130, 0); c.lineTo(110, 0); c.quadraticCurveTo(160, 0, 150, -40); c.stroke(); c.strokeStyle = color('thing.scarlet'); c.lineWidth = 8; c.stroke();
  c.fillStyle = color('earth.clay'); c.strokeStyle = INK(); c.lineWidth = 6; rr(-130, -58, 240, 34, 10); c.fill(); c.stroke();
  for (const sx of [-90, 70]){ c.beginPath(); c.moveTo(sx, -24); c.lineTo(sx, 0); c.stroke(); }
  c.restore();
}
/* an arch of icicles to duck under: `part` 'back' (its two posts) or 'front' (the top and the icicles) */
export function arch(x, base, s, part){
  c.save(); c.translate(x, base); c.scale(s, s); c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = 6;
  if (part === 'back'){ c.fillStyle = color('sky.low'); for (const d of [-1, 1]){ rr(d * 150 - 30, -290, 60, 310, 20); c.fill(); c.stroke(); } }
  else {
    c.fillStyle = color('shade.card'); rr(-190, -320, 380, 70, 30); c.fill(); c.stroke();
    c.fillStyle = color('sea.sunlit'); for (let k = -3; k <= 3; k++){ const x0 = k * 46, len = k % 2 ? 60 : 42; c.beginPath(); c.moveTo(x0 - 14, -252); c.lineTo(x0, -252 + len); c.lineTo(x0 + 14, -252); c.closePath(); c.fill(); c.stroke(); }
  }
  c.restore();
}
