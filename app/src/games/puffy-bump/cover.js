/* Puffy Bump's pictures: the bubbles (drawn once a colour, then only stretched) and the ice in the sea, all else from painted pieces. */
import { alpha, body, color, drawPic, drawTheme, genericLook, pic, PLAYER_COLORS, sprite, swimRing } from '../../../kit/index.js';

const TAU = Math.PI * 2, INK = () => color('shade.ink');
/* a colour part of the way (k) to another by its palette name, over and over the same few: each worked out once */
const mixed = new Map();
function mix(hex, name, k){
  const key = hex + name + k, part = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  if (!mixed.has(key)) mixed.set(key, '#' + [0, 1, 2].map(i => Math.round(part(hex, i) * (1 - k) + part(color(name), i) * k).toString(16).padStart(2, '0')).join(''));
  return mixed.get(key);
}

/* a bubble in this colour, 400 across: behind its Cubo a see-through ball, in front of him its thick edge and its shines */
const ballPic = (col, front) => sprite(`bump-bubble|${front}|${col}`, 440, 440, (g) => {
  const R = 200, ring = (r, w, style) => { g.strokeStyle = style; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }; g.translate(220, 220);
  if (!front){ g.globalAlpha = 0.5; g.fillStyle = mix(col, 'earth.snow', 0.45); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); return; }
  g.globalAlpha = 0.35; ring(R - 30, 26, col); g.globalAlpha = 1; ring(R - 11, 18, col); ring(R, 9, INK());
  g.strokeStyle = alpha('earth.snow', 0.9); g.lineCap = 'round'; g.lineWidth = 20; g.beginPath(); g.arc(0, 0, 150, TAU * 0.53, TAU * 0.66); g.stroke(); g.beginPath(); g.arc(0, 0, 150, TAU * 0.7, TAU * 0.71); g.stroke();
  g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 152, TAU * 0.07, TAU * 0.15); g.stroke();
});
/* his arms (0 down, 1 straight up) in steps, so the paper cut keeps each drawing */
const posed = (arms) => ({ of: 'stand', aloft: true, arms: arms.map((a, k) => [(k ? 1 : -1) * Math.round(8 + a * 140 >> 4) * 16]) });
const faced = (look, face) => face ? { ...look, face: { ...look.face, ...face } } : look;

/* one Cubo (look) standing in a bubble of this colour, its middle at (x, y) and its radius r (pixels): turn (radians), sq squashed (stretched below 0), arms how high the left and the right one are held, face; burst: no bubble */
export function bubble(c, look, col, x, y, r, { turn = 0, sq = 0, arms = [0, 0], t = 0, face, burst = false } = {}){
  sq = Math.min(sq, 0.25); const w = r * 2.2 * (1 + sq), h = r * 2.2 * (1 - sq), tall = Math.round(r * (burst ? 2.4 : 1.5) * Math.min(1, 1 - sq) / 8) * 8;      /* (he ducks as it squashes, and grows in steps, so each drawing of him is kept) */
  c.save(); c.translate(x, y); c.rotate(turn);
  if (!burst) c.drawImage(ballPic(col, false), -w / 2, -h / 2, w, h);
  body(c, 0, burst ? tall / 2 : r * 0.8 * (1 - sq), tall, faced(look, face), t, posed(arms));
  if (!burst) c.drawImage(ballPic(col, true), -w / 2, -h / 2, w, h);
  c.restore();
}
/* one waiting in the water at (x, y), h tall: a swimming ring round him, and over his head a ring that fills (u 0..1) until he may go back */
export function swimmer(c, look, col, x, y, h, t, u){
  const by = y + Math.sin(t * 2.4) * h * 0.04, R = h * 0.15, up = by - h * 0.98, top = [by - h * 1.5, h * 1.5], low = [by, h];
  const ring = (y0, tall) => { c.save(); c.beginPath(); c.rect(x - h, y0, h * 2, tall); c.clip(); c.translate(x, by); c.scale(1, 0.36); swimRing(c, 0, 0, h * 0.5, 0); c.restore(); };
  ring(...top); c.save(); c.beginPath(); c.rect(x - h, by - h * 1.5, h * 2, h * 1.58); c.clip(); body(c, x, by + h * 0.3, h, look, t, posed([0.55, 0.55])); c.restore(); ring(...low);
  c.lineWidth = R * 0.75; c.strokeStyle = INK(); c.beginPath(); c.arc(x, up, R, 0, TAU); c.stroke(); c.lineWidth = R * 0.5; c.strokeStyle = color('earth.snow'); c.stroke();
  c.strokeStyle = col; c.beginPath(); c.arc(x, up, R, -TAU / 4, -TAU / 4 + TAU * u); c.stroke();
}

/* stand further apart: the two who are too close (looks, the left one first), each taking a big step outwards, over a picture gone pale */
export function stepApart(c, W, H, t, looks){
  c.fillStyle = alpha('earth.snow', 0.55); c.fillRect(0, 0, W, H);
  const u = Math.min(1, (t % 1.6) / 0.9), out = 0.14 + 0.24 * u * u * (3 - 2 * u);
  looks.forEach((look, k) => { c.save(); c.translate(W / 2 + (k ? 1 : -1) * out * H, H * 0.72); if (!k) c.scale(-1, 1); body(c, 0, 0, H * 0.42, look, t, 'side', { arrows: true }); c.restore(); });
}

const strip = (c, W, H, y, h, dx) => { const im = pic('sea-strip'); if (!im) return; const w = h * im.width / im.height; for (let x = -((dx % w) + w) % w; x < W; x += w - 1) c.drawImage(im, x, y, w, h); };
/* the sea behind the ice, and the nearer water everybody falls into */
export function back(c, W, H, t){ drawTheme(c, W, H, 'winter', { t }); strip(c, W, H, H * 0.77, H * 0.26, W * 0.3 + Math.sin(t * 0.6) * H * 0.02); }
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
    c.lineTo(x + s * 0.5 * size, y); c.fill();
    for (let i = 0; i < n; i++){ const a = (i + 0.5) / n * 2 - 1; c.beginPath(); c.arc(x + a * s * 0.85 * size, y - s * size * k * (0.78 - 0.4 * a * a), s * (0.018 + 0.012 * (i % 3)), 0, TAU); c.fill(); }
  }
}

/* the picture on Home: node tools/cover-pictures.mjs puffy-bump */
export function cover(c, W, H){
  const tip = 0.2, x = W / 2, y = H * 0.7, at = (s, h) => [x + (Math.cos(tip) * s + Math.sin(tip) * h) * H, y + (Math.sin(tip) * s - Math.cos(tip) * h) * H];
  const one = (i, s, h, r, o) => bubble(c, genericLook(i), PLAYER_COLORS[i], ...at(s, h + r), r * H, { ...o, turn: tip + (o.turn || 0) });
  back(c, W, H, 1); ice(c, x, y, H * 0.66, tip, H);
  one(1, 0.3, 0, 0.26, { turn: 0.14, arms: [1, 0.7], face: { eyes: 'wide', mouth: 'o' } }); one(0, -0.18, 0.14, 0.19, { turn: -0.35, arms: [0.9, 1], face: { eyes: 'happy', mouth: 'open' } });
  front(c, W, H, 1);
}
