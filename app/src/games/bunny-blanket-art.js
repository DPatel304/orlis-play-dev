/* Bunny Blanket's own pieces, in the 2D kit (0038, 0041): the bunnies, the big bear and the picnic blanket the children hold between them.
   One base colour per thing with its shade by rule, a thin ink edge on the characters and on the blanket (a touchable), none on the scenery.
   The blanket is a thing, so it is cream and scarlet gingham (an object colour, 0111), never a player colour: whose hands hold it is told by the
   hand orbs at its two ends. The bear is Sleepy Bear's own head (bearHead) on a round body: reused, not redrawn. */
import { color, alpha } from './assets/palette.js';
import { drawLook } from './balloon-look.js';
import { bearHead } from './sleepy-bear/game.js';

const TAU = Math.PI * 2;
/* the bunnies' coats: white, peach and sand (never a player colour, never a touch colour) */
export const COATS = ['earth.snow', 'earth.peach', 'earth.sand'];
const INK = () => color('shade.ink');

/* a balloon on its string: (x, y) the balloon's middle, r its radius, (hx, hy) the paw holding the string */
export function balloonOn(c, x, y, r, look, hx, hy, H, sway = 0){
  c.save();
  c.strokeStyle = alpha('shade.ink', 0.55); c.lineWidth = Math.max(1, H * 0.0022); c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y + r * 1.2); c.quadraticCurveTo(x + sway * r * 0.6, (y + r * 1.2 + hy) / 2, hx, hy); c.stroke();
  c.translate(x, y); c.rotate(sway * 0.12);
  drawLook(c, r, look, H);
  c.restore();
}

/* A bunny, standing on (x, y) (the bottom of its feet), `s` its height in pixels.
   o: { coat (a palette name), pose: 'hang' (holding a string up, feet dangling) | 'sit' | 'hop', blink 0..1, joy 0..1 (a happy closed-eye smile),
        sx, sy (a squash: 1 is none), gold (the golden bunny), tilt (radians) } */
export function bunny(c, x, y, s, o = {}){
  const coat = o.coat || COATS[0], pose = o.pose || 'sit', joy = o.joy || 0;
  const fur = o.gold ? color('ui.gold') : color(coat), dark = o.gold ? color('ui.gold', 'shade') : color(coat, 'shade'), inner = color('earth.brick', 'light');
  const lw = Math.max(1.2, s * 0.035);
  c.save(); c.translate(x, y); c.rotate(o.tilt || 0); c.scale(o.sx || 1, o.sy || 1);
  c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK(); c.lineWidth = lw;
  const hang = pose === 'hang', hop = pose === 'hop';
  const bodyY = -s * 0.3, headY = -s * 0.66, headR = s * 0.22;
  /* the ears: long and soft, a little apart, one flopping when happy */
  for (const d of [-1, 1]){
    const flop = d > 0 ? joy * 0.5 : 0, ex = d * s * 0.09, ey = headY - headR * 0.75;
    c.save(); c.translate(ex, ey); c.rotate(d * 0.16 + flop);
    c.fillStyle = fur; c.beginPath(); c.ellipse(0, -s * 0.15, s * 0.065, s * 0.17, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = inner; c.beginPath(); c.ellipse(0, -s * 0.14, s * 0.032, s * 0.12, 0, 0, TAU); c.fill();
    c.restore();
  }
  /* the tail: a puff on the right */
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(s * 0.2, bodyY + s * 0.12, s * 0.07, 0, TAU); c.fill(); c.stroke();
  /* the feet */
  const fy = hang ? -s * 0.05 : hop ? -s * 0.03 : -s * 0.04, spread = hang ? s * 0.08 : s * 0.12;
  c.fillStyle = fur;
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * spread, fy, s * 0.09, s * 0.055, d * (hang ? 0.6 : 0), 0, TAU); c.fill(); c.stroke(); }
  /* the body: one round shape, its shade on the right (the sun is upper left) */
  const body = () => { c.beginPath(); c.ellipse(0, bodyY, s * 0.2, s * (hop ? 0.25 : 0.23), 0, 0, TAU); };
  c.fillStyle = fur; body(); c.fill();
  c.save(); body(); c.clip(); c.fillStyle = dark; c.globalAlpha = 0.55; c.beginPath(); c.ellipse(s * 0.12, bodyY + s * 0.08, s * 0.18, s * 0.24, 0, 0, TAU); c.fill(); c.restore();
  body(); c.stroke();
  c.fillStyle = color('earth.snow'); c.globalAlpha = 0.7; c.beginPath(); c.ellipse(-s * 0.02, bodyY + s * 0.04, s * 0.1, s * 0.13, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
  /* the arms: up holding the string, or tucked in front */
  c.fillStyle = fur;
  if (hang){ c.beginPath(); c.ellipse(-s * 0.04, headY - headR * 0.2, s * 0.05, s * 0.13, 0.15, 0, TAU); c.fill(); c.stroke(); }
  else for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * s * 0.1, bodyY - s * 0.02, s * 0.045, s * 0.07, d * -0.4, 0, TAU); c.fill(); c.stroke(); }
  /* the head */
  const head = () => { c.beginPath(); c.arc(0, headY, headR, 0, TAU); };
  c.fillStyle = fur; head(); c.fill();
  c.save(); head(); c.clip(); c.fillStyle = dark; c.globalAlpha = 0.45; c.beginPath(); c.arc(headR * 0.7, headY + headR * 0.6, headR * 0.95, 0, TAU); c.fill(); c.restore();
  head(); c.stroke();
  /* the face: eyes (closed and smiling when happy, or blinking), a pink nose, a little mouth */
  c.fillStyle = INK(); c.strokeStyle = INK();
  const eyeY = headY - headR * 0.08, open = joy > 0.5 ? 0 : 1 - (o.blink || 0);
  for (const d of [-1, 1]){
    const ex = d * headR * 0.42;
    if (open > 0.2){ c.beginPath(); c.ellipse(ex, eyeY, headR * 0.11, headR * 0.15 * open, 0, 0, TAU); c.fill();
      c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(ex - headR * 0.035, eyeY - headR * 0.06 * open, headR * 0.04, 0, TAU); c.fill(); c.fillStyle = INK(); }
    else { c.lineWidth = lw * 1.1; c.beginPath(); c.arc(ex, eyeY + headR * 0.05, headR * 0.1, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  }
  c.fillStyle = inner; c.beginPath(); c.moveTo(-headR * 0.1, headY + headR * 0.2); c.lineTo(headR * 0.1, headY + headR * 0.2); c.lineTo(0, headY + headR * 0.32); c.closePath(); c.fill();
  c.lineWidth = lw * 0.9; c.beginPath();
  c.moveTo(0, headY + headR * 0.32); c.quadraticCurveTo(-headR * 0.1, headY + headR * (0.5 + joy * 0.1), -headR * 0.2, headY + headR * 0.4);
  c.moveTo(0, headY + headR * 0.32); c.quadraticCurveTo(headR * 0.1, headY + headR * (0.5 + joy * 0.1), headR * 0.2, headY + headR * 0.4); c.stroke();
  c.restore();
  /* the golden bunny sparkles */
  if (o.gold){
    c.save(); c.fillStyle = alpha('earth.snow', 0.95);
    const t = o.t || 0;
    for (let i = 0; i < 4; i++){ const a = i * 1.6 + t * 1.3, d = s * (0.5 + 0.06 * Math.sin(t * 4 + i)); spark(c, x + Math.cos(a) * d, y - s * 0.45 + Math.sin(a) * d * 0.8, s * (0.06 + 0.02 * Math.sin(t * 6 + i))); }
    c.restore();
  }
}
function spark(c, x, y, r){
  c.beginPath();
  for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.3 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fill();
}

/* The big bear: Sleepy Bear's head on a round brown body, arms up holding three balloons' strings. (x, y) the bottom of the body, `w` its width in pixels.
   o: { joy 0..1 (wide awake and grinning), sx, sy (a squash), wobble (radians) } */
export function bigBear(c, x, y, w, o = {}){
  const fur = color('fur.brown'), dark = color('fur.brown', 'shade'), belly = color('earth.sand'), s = w / 300;
  c.save(); c.translate(x, y); c.rotate(o.wobble || 0); c.scale(o.sx || 1, o.sy || 1);
  c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, w * 0.01); c.lineJoin = 'round';
  /* arms up to the strings */
  c.fillStyle = fur;
  for (const d of [-1, 1]){ c.save(); c.translate(d * w * 0.3, -w * 0.42); c.rotate(d * 0.5); c.beginPath(); c.ellipse(0, -w * 0.1, w * 0.08, w * 0.16, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
  /* feet */
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * w * 0.2, -w * 0.05, w * 0.12, w * 0.07, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = color('earth.peach', 'shade'); c.beginPath(); c.ellipse(d * w * 0.2, -w * 0.05, w * 0.06, w * 0.035, 0, 0, TAU); c.fill(); c.fillStyle = fur; }
  /* the body */
  const body = () => { c.beginPath(); c.ellipse(0, -w * 0.3, w * 0.38, w * 0.3, 0, 0, TAU); };
  c.fillStyle = fur; body(); c.fill();
  c.save(); body(); c.clip(); c.fillStyle = dark; c.beginPath(); c.ellipse(w * 0.25, -w * 0.18, w * 0.34, w * 0.3, 0, 0, TAU); c.fill(); c.restore();
  body(); c.stroke();
  c.fillStyle = belly; c.beginPath(); c.ellipse(-w * 0.02, -w * 0.26, w * 0.22, w * 0.19, 0, 0, TAU); c.fill();
  c.restore();
  /* the head (Sleepy Bear's), awake */
  c.save(); c.translate(x, y); c.rotate(o.wobble || 0); c.scale(o.sx || 1, o.sy || 1);
  bearHead(c, 0, -w * 0.66, s * 0.62, { eye: 1, wake: 1, grumble: 0 }, 1);
  c.restore();
}

/* The picnic blanket along `pts` (its top edge, left to right, in pixels), `thick` pixels deep: cream with scarlet gingham and an ink edge.
   `glow` 0..1 brightens it while something lands on it. A blanket bunched up too short is drawn as a soft knot. */
export function blanket(c, pts, thick, H, glow = 0){
  const n = pts.length;
  if (n < 2) return;
  /* each point's normal (pointing down from the top edge) */
  const nrm = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    return { x: -dy / l, y: dx / l };
  });
  const bot = pts.map((p, i) => ({ x: p.x + nrm[i].x * thick, y: p.y + nrm[i].y * thick }));
  const path = () => { c.beginPath(); c.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < n; i++) c.lineTo(pts[i].x, pts[i].y); for (let i = n - 1; i >= 0; i--) c.lineTo(bot[i].x, bot[i].y); c.closePath(); };
  c.save();
  /* a soft shadow under it */
  c.fillStyle = alpha('shade.shadow', 0.16);
  c.beginPath(); c.moveTo(pts[0].x, pts[0].y + thick * 0.9); for (let i = 1; i < n; i++) c.lineTo(pts[i].x, pts[i].y + thick * 0.9); for (let i = n - 1; i >= 0; i--) c.lineTo(bot[i].x, bot[i].y + thick * 0.9); c.closePath(); c.fill();
  path(); c.fillStyle = color('shade.card'); c.fill();
  c.save(); path(); c.clip();
  /* the gingham: bands across, a band along the middle, darker where they cross */
  c.fillStyle = alpha('thing.scarlet', 0.5);
  let len = 0; const L = [0];
  for (let i = 1; i < n; i++){ len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); L.push(len); }
  const sq = thick / 2;
  for (let i = 0; i < n - 1; i++){
    const k0 = Math.floor(L[i] / sq), k1 = Math.floor(L[i + 1] / sq);
    for (let k = k0; k <= k1; k++){
      if (k % 2) continue;
      const u0 = Math.max(0, (k * sq - L[i]) / Math.max(1e-6, L[i + 1] - L[i])), u1 = Math.min(1, ((k + 1) * sq - L[i]) / Math.max(1e-6, L[i + 1] - L[i]));
      if (u1 <= u0) continue;
      const P = (u, q) => ({ x: q[i].x + (q[i + 1].x - q[i].x) * u, y: q[i].y + (q[i + 1].y - q[i].y) * u });
      const a = P(u0, pts), b = P(u1, pts), d = P(u1, bot), e = P(u0, bot);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.closePath(); c.fill();
    }
  }
  c.beginPath();
  for (let i = 0; i < n; i++){ const x = pts[i].x + nrm[i].x * thick * 0.25, y = pts[i].y + nrm[i].y * thick * 0.25; i ? c.lineTo(x, y) : c.moveTo(x, y); }
  for (let i = n - 1; i >= 0; i--){ const x = pts[i].x + nrm[i].x * thick * 0.75, y = pts[i].y + nrm[i].y * thick * 0.75; c.lineTo(x, y); }
  c.closePath(); c.fill();
  if (glow > 0){ c.fillStyle = alpha('earth.snow', 0.45 * glow); path(); c.fill(); }
  c.restore();
  path(); c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, H * 0.004); c.lineJoin = 'round'; c.stroke();
  c.restore();
}

/* a butterfly (scenery: no edge), wings beating with `flap` 0..1 */
export function butterfly(c, x, y, s, flap){
  c.save(); c.translate(x, y);
  const k = 0.35 + 0.65 * Math.abs(Math.sin(flap * Math.PI));
  for (const d of [-1, 1]){
    c.fillStyle = color('thing.orange'); c.beginPath(); c.ellipse(d * s * 0.45 * k, -s * 0.2, s * 0.45 * k, s * 0.38, d * 0.4, 0, TAU); c.fill();
    c.fillStyle = color('thing.orange', 'light'); c.beginPath(); c.ellipse(d * s * 0.32 * k, s * 0.22, s * 0.28 * k, s * 0.24, -d * 0.3, 0, TAU); c.fill();
  }
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.ellipse(0, 0, s * 0.07, s * 0.36, 0, 0, TAU); c.fill();
  c.restore();
}
