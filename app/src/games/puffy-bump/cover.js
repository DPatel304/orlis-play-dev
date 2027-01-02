/* Puffy Bump's pictures: the bubbles (drawn once a colour, then only stretched) and the ice in the sea, all else from painted pieces. */
import { alpha, body, color, drawPic, drawTheme, genericLook, penguin, pic, PLAYER_COLORS, POP_FONT, sprite, swimRing } from '../../../kit/index.js';

const TAU = Math.PI * 2, INK = () => color('shade.ink');
/* a colour part of the way (k) to another by its palette name, over and over the same few: each worked out once */
const mixed = new Map();
function mix(hex, name, k){
  const key = hex + name + k, part = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  if (!mixed.has(key)) mixed.set(key, '#' + [0, 1, 2].map(i => Math.round(part(hex, i) * (1 - k) + part(color(name), i) * k).toString(16).padStart(2, '0')).join(''));
  return mixed.get(key);
}

/* a bubble in this colour, 400 across: behind its Cubo a see-through ball, in front of him its thick edge and its shines ('all': both in one, for the view from above) */
export const ballPic = (col, front) => sprite(`bump-bubble|${front}|${col}`, 440, 440, (g) => {
  const R = 200, ring = (r, w, style) => { g.strokeStyle = style; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }; g.translate(220, 220);
  if (front !== true){ g.globalAlpha = front ? 0.14 : 0.5; g.fillStyle = mix(col, 'earth.snow', front ? 0.8 : 0.45); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); }
  if (!front) return;
  g.globalAlpha = 0.35; ring(R - 30, 26, col); g.globalAlpha = 1; ring(R - 11, 18, col); ring(R, 9, INK());
  g.strokeStyle = alpha('earth.snow', 0.9); g.lineCap = 'round'; g.lineWidth = 20; g.beginPath(); g.arc(0, 0, 150, TAU * 0.53, TAU * 0.66); g.stroke(); g.beginPath(); g.arc(0, 0, 150, TAU * 0.7, TAU * 0.71); g.stroke();
  g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 152, TAU * 0.07, TAU * 0.15); g.stroke();
});
/* his arms (0 down, 1 straight up) in steps, so the paper cut keeps each drawing */
const posed = (arms) => ({ of: 'stand', aloft: true, arms: arms.map((a, k) => [(k ? 1 : -1) * Math.round(8 + a * 140 >> 4) * 16]) });
const faced = (look, face) => face ? { ...look, face: { ...look.face, ...face } } : look;

/* one Cubo (look) standing in a bubble of this colour, its middle at (x, y) and its radius r (pixels): turn (radians), sq squashed (stretched below 0), arms how high the left and the right one are held, face, tall how tall he is; bare: no bubble */
export function bubble(c, look, col, x, y, r, { turn = 0, sq = 0, arms = [0, 0], t = 0, face, bare = false, tall = r * 1.5 } = {}){
  sq = Math.min(sq, 0.25); const w = r * 2.2 * (1 + sq), h = r * 2.2 * (1 - sq);
  c.save(); c.translate(x, y); c.rotate(turn);
  if (!bare) c.drawImage(ballPic(col, false), -w / 2, -h / 2, w, h);
  body(c, 0, tall * 0.53, tall, faced(look, face), t, posed(arms));
  if (!bare) c.drawImage(ballPic(col, true), -w / 2, -h / 2, w, h);
  c.restore();
}
/* one swimming back at (x, y), h tall, a swimming ring round him */
export function swimmer(c, look, x, y, h, t){
  const by = y + Math.sin(t * 2.4) * h * 0.04, ring = (y0, tall) => { c.save(); c.beginPath(); c.rect(x - h, y0, h * 2, tall); c.clip(); c.translate(x, by); c.scale(1, 0.36); swimRing(c, 0, 0, h * 0.5, 0); c.restore(); };
  ring(by - h * 1.5, h * 1.5); c.save(); c.beginPath(); c.rect(x - h, by - h * 1.5, h * 2, h * 1.58); c.clip(); body(c, x, by + h * 0.3, h, look, t, posed([0.55, 0.55])); c.restore(); ring(by, h);
}
/* a penguin, its middle at (x, y), h tall: kept as a picture, one for each way it stands */
export function bird(c, x, y, h, { pose = 'stand', face = 'smile', dir = 1, turn = 0, sq = 0 } = {}){
  const im = sprite(`bump-penguin|${pose}|${face}`, 380, 330, (g) => penguin(g, 190, 312, 290, { pose, face, shadow: false })), k = h / 300; if (!im) return;
  c.save(); c.translate(x, y); c.rotate(turn); c.scale(dir * (1 + sq), 1 - sq); c.drawImage(im, -190 * k, -165 * k, 380 * k, 330 * k); c.restore();
}
/* a little floe to wait on, its top at (x, y) */
export const floe = (c, x, y, H, t) => drawPic(c, 'ice-floe-small', x, y + Math.sin(t * 1.7) * H * 0.003, H * 0.07, { w: H * 0.22 });
/* the star where two bump, size tall, u 0..1 through it: there at once, then gone */
export function pow(c, x, y, size, u){
  const im = sprite('bump-pow', 300, 300, (g) => { g.translate(150, 150); for (const [r, name] of [[146, 'ui.gold'], [108, 'earth.snow']]){ g.fillStyle = color(name); g.beginPath(); for (let n = 0; n < 20; n++){ const a = n * TAU / 20, q = n % 2 ? r * 0.58 : r * (n % 4 ? 0.84 : 1); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); } }); if (!im) return;
  const k = size * (0.6 + 0.6 * Math.min(1, u * 4)); c.save(); c.globalAlpha *= Math.min(1, (1 - u) * 2); c.translate(x, y); c.rotate(u * 0.3); c.drawImage(im, -k / 2, -k / 2, k, k); c.restore();
}
/* how long somebody lasted, in whole seconds, its middle at (x, y) and size tall; star: nobody has lasted longer */
export function seconds(c, x, y, size, secs, col, star){
  const n = Math.floor(secs), line = (w, style) => { c.lineWidth = size * w; c.strokeStyle = style; c.strokeText(n, x, y); };
  c.save(); c.font = `900 ${Math.round(size)}px ${POP_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  line(0.26, color('earth.snow')); line(0.13, INK()); c.fillStyle = col; c.fillText(n, x, y);
  if (star) drawPic(c, 'star', x - c.measureText(n).width / 2 - size * 0.6, y - size * 0.05, size * 0.95);
  c.restore();
}
/* stand further apart: the two who are too close (looks, the left one first), each taking a big step outwards, over a picture gone pale */
export function stepApart(c, W, H, t, looks){
  c.fillStyle = alpha('earth.snow', 0.55); c.fillRect(0, 0, W, H);
  const u = Math.min(1, (t % 1.6) / 0.9), out = 0.14 + 0.24 * u * u * (3 - 2 * u);
  looks.forEach((look, k) => { c.save(); c.translate(W / 2 + (k ? 1 : -1) * out * H, H * 0.72); if (!k) c.scale(-1, 1); body(c, 0, 0, H * 0.42, look, t, 'side', { arrows: true }); c.restore(); });
}
/* how you play, on a round sign, its middle at (x, y) and r its radius: a big Cubo makes the move ('lean' to the side `way`, or 'jump'), u seconds into it */
export function showsHow(c, x, y, r, look, move, way, u){
  const k = Math.min(1, u * 5); c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.lineWidth = r * 0.07; c.strokeStyle = INK(); c.stroke();
  const lean = move === 'lean'; c.translate(0, r * 0.72 - (lean ? 0 : Math.sin(Math.min(1, u / 0.7) * Math.PI) * r * 0.35)); if (lean) c.rotate(way * (0.34 + 0.06 * Math.sin(u * 9)) * Math.min(1, u * 3));
  body(c, 0, 0, r * 1.3, look, u, posed(lean ? [0.3, 0.3] : [1, 1])); c.restore();
}

const strip = (c, W, H, y, h, dx) => { const im = pic('sea-strip'); if (!im) return; const w = h * im.width / im.height; for (let x = -((dx % w) + w) % w; x < W; x += w - 1) c.drawImage(im, x, y, w, h); };
/* the sea behind the ice, with the pieces that broke off (s, way, t) floating away, and the nearer water everybody falls into */
export function back(c, W, H, t, pieces = []){
  drawTheme(c, W, H, 'winter', { t }); strip(c, W, H, H * 0.77, H * 0.26, W * 0.3 + Math.sin(t * 0.6) * H * 0.02);
  for (const p of pieces) drawPic(c, 'ice-floe-small', W / 2 + (p.s + p.way * (0.05 + p.t * 0.09)) * H, (0.86 + 0.01 * Math.sin(p.t * 3) + Math.max(0, p.t - 4) * 0.08) * H, H * 0.07, { rot: p.way * 0.25 * Math.exp(-p.t) * Math.cos(p.t * 5) });
}
export function front(c, W, H, t){ strip(c, W, H, H * 0.875, H * 0.15, -W * 0.1 - Math.sin(t * 0.8) * H * 0.03); }
/* the slab of ice, its top through (x, y), half as wide as `half` (pixels), tipped (radians) */
export function ice(c, x, y, half, tip, H){ c.save(); c.translate(x, y); c.rotate(tip); drawPic(c, 'ice-floe-big', 0, H * 0.035, H * 0.29, { w: half * 2.3 }); c.restore(); }

/* a crown of water where somebody went in, s tall, u 0..1 through it */
export function splash(c, x, y, s, u){
  const k = Math.sin(u * Math.PI);
  for (const [n, size, col] of [[7, 1, 'sky.clear'], [5, 0.78, 'earth.snow']]){
    c.fillStyle = color(col); c.beginPath(); c.moveTo(x - s * 0.5 * size, y);
    for (let i = 0; i < n; i++){
      const a = (i + 0.5) / n * 2 - 1, h = s * size * k * (0.62 - 0.34 * a * a), w = s * size * 0.5 / n;
      c.quadraticCurveTo(x + a * s * size * 0.5 - w * 0.5, y - h * 0.5, x + a * s * size * 0.62, y - h); c.quadraticCurveTo(x + a * s * size * 0.55 + w, y - h * 0.55, x + (a + 1 / n) * s * size * 0.5, y - h * 0.3);
    }
    c.lineTo(x + s * 0.5 * size, y); c.quadraticCurveTo(x, y + s * 0.26 * size, x - s * 0.5 * size, y); c.fill();
    for (let i = 0; i < n; i++){ const a = (i + 0.5) / n * 2 - 1; c.beginPath(); c.arc(x + a * s * 0.85 * size, y - s * size * k * (0.78 - 0.4 * a * a), s * (0.018 + 0.012 * (i % 3)), 0, TAU); c.fill(); }
  }
}

/* the picture on Home where there is no 3D (view3d.js has the real one) */
export function flatCover(c, W, H){
  const tip = 0.2, x = W / 2, y = H * 0.7, at = (s, h) => [x + (Math.cos(tip) * s + Math.sin(tip) * h) * H, y + (Math.sin(tip) * s - Math.cos(tip) * h) * H];
  const birds = [[-0.42, 0.17, -0.1, 'flap'], [-0.24, 0.15, 0.12, 'stand'], [0.45, 0.16, 0.5, 'flap']];
  back(c, W, H, 1); ice(c, x, y, H * 0.66, tip, H);
  for (const [s, h, turn, pose] of birds) bird(c, ...at(s, h), h * 2 * H, { pose, turn: tip + turn });
  bubble(c, genericLook(0), PLAYER_COLORS[0], ...at(0.1, 0.27), H * 0.25, { turn: tip + 0.12, arms: [1, 0.7], face: { eyes: 'wide', mouth: 'o' } });
  front(c, W, H, 1);
}
