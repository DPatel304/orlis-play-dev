/* Puffy Bump's pictures: the puffy suit (drawn once a colour, then only stretched) and the ice in the sea, all else from painted pieces. */
import { alpha, color, drawPic, drawTheme, genericLook, head, pic, PLAYER_COLORS, sprite } from '../../../kit/index.js';

const TAU = Math.PI * 2, INK = () => color('shade.ink'), INSIDE = color('toy.cream');
/* a colour part of the way (k) to another by its palette name, over and over the same few: each worked out once */
const mixed = new Map();
function mix(hex, name, k){
  const key = hex + name + k, part = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  if (!mixed.has(key)) mixed.set(key, '#' + [0, 1, 2].map(i => Math.round(part(hex, i) * (1 - k) + part(color(name), i) * k).toString(16).padStart(2, '0')).join(''));
  return mixed.get(key);
}

/* the suit, 400 across, middle at the picture's middle: blown-up panels like a hot-air balloon, a white belt, a star, a stopper, a shine */
const suitPic = (col) => sprite('puffy-suit|' + col, 440, 440, (g) => {
  const R = 200, path = () => { g.beginPath(); g.ellipse(0, 0, R, R * 0.97, 0, 0, TAU); }; g.translate(220, 220);
  path(); g.fillStyle = col; g.fill(); g.save(); g.clip();
  g.fillStyle = mix(col, 'earth.snow', 0.34); for (const [a, b] of [[-0.98, -0.66], [-0.24, 0.24], [0.66, 0.98]]){ g.beginPath(); g.ellipse(0, 0, Math.abs(b) * R, R, 0, -TAU / 4, TAU / 4, b < 0); g.ellipse(0, 0, Math.abs(a) * R, R, 0, TAU / 4, -TAU / 4, a >= 0); g.fill(); }
  g.fillStyle = mix(col, 'shade.ink', 0.3); g.globalAlpha = 0.55; g.beginPath(); g.ellipse(0, 0, R * 1.02, R * 1.02, 0, 0, TAU); g.ellipse(-22, -34, R * 0.98, R * 0.97, 0, 0, TAU, true); g.fill('evenodd'); g.globalAlpha = 1;
  g.strokeStyle = mix(col, 'shade.ink', 0.35); g.lineWidth = 5; for (const a of [0.24, 0.66]){ g.beginPath(); g.ellipse(0, 0, a * R, R, 0, 0, TAU); g.stroke(); }
  g.fillStyle = INSIDE; g.strokeStyle = INK(); g.lineWidth = 6; g.beginPath(); g.moveTo(-R - 9, 26); g.quadraticCurveTo(0, 104, R + 9, 26); g.lineTo(R + 9, 62); g.quadraticCurveTo(0, 144, -R - 9, 62); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = alpha('earth.snow', 0.75); g.beginPath(); g.ellipse(-98, -96, 46, 24, -0.75, 0, TAU); g.fill(); g.beginPath(); g.arc(-142, -40, 11, 0, TAU); g.fill(); g.restore();
  g.fillStyle = color('ui.gold'); g.strokeStyle = INK(); g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 10; i++){ const r = i % 2 ? 21 : 44, a = -TAU / 4 + i * TAU / 10; g.lineTo(Math.cos(a) * r, 84 + Math.sin(a) * r); } g.closePath(); g.stroke(); g.fill();
  g.lineWidth = 11; path(); g.stroke();
});
/* a puffy sleeve, 100 long, from its shoulder at (20, 40) to the mitt */
const armPic = (col) => sprite('puffy-arm|' + col, 150, 80, (g) => {
  g.strokeStyle = INK(); g.lineWidth = 7; for (const [x, r, f] of [[38, 27, col], [74, 25, mix(col, 'earth.snow', 0.34)], [110, 27, INSIDE]]){ g.fillStyle = f; g.beginPath(); g.arc(x, 40, r, 0, TAU); g.fill(); g.stroke(); }
});

/* one Cubo (look) in a suit of this colour, its middle at (x, y): r its radius and hr the head's (pixels), turn (radians), sq squashed (stretched below 0), arms how high the left and the right one are held (0 down, 1 straight up), face */
export function puffy(c, look, col, x, y, r, hr, { turn = 0, sq = 0, arms = [0, 0], t = 0, face } = {}){
  const sx = 1 + sq, sy = 1 - sq, a = hr * 0.021;
  c.save(); c.translate(x, y); c.rotate(turn);
  c.strokeStyle = INK(); c.lineWidth = hr * 0.11; c.fillStyle = mix(col, 'shade.ink', 0.45);
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * r * 0.4 * sx, r * sy * 0.97, hr * 0.55, hr * 0.34, 0, 0, TAU); c.fill(); c.stroke(); }
  for (const d of [-1, 1]){ c.save(); c.translate(d * r * 0.8 * sx, -r * 0.3 * sy); c.scale(d, 1); c.rotate(0.75 - arms[d > 0 ? 1 : 0] * 1.9); c.drawImage(armPic(col), -20 * a, -40 * a, 150 * a, 80 * a); c.restore(); }
  c.drawImage(suitPic(col), -r * 1.1 * sx, -r * 1.1 * sy, r * 2.2 * sx, r * 2.2 * sy);
  /* a soft collar, and the head in it */
  const top = -r * sy; c.fillStyle = INSIDE; c.lineWidth = hr * 0.12; c.beginPath(); c.ellipse(0, top + hr * 0.1, hr * 0.98, hr * 0.34, 0, 0, TAU); c.fill(); c.stroke();
  head(c, 0, top - hr * 0.72, hr, look, t, { face }); c.restore();
}

const strip = (c, W, H, y, h, dx) => { const im = pic('sea-strip'); if (!im) return; const w = h * im.width / im.height; for (let x = -((dx % w) + w) % w; x < W; x += w - 1) c.drawImage(im, x, y, w, h); };
/* the sea behind the ice, and the nearer water everybody falls into */
export function back(c, W, H, t){ drawTheme(c, W, H, 'winter', { t }); strip(c, W, H, H * 0.77, H * 0.26, W * 0.3 + Math.sin(t * 0.6) * H * 0.02); }
export function front(c, W, H, t){ strip(c, W, H, H * 0.875, H * 0.15, -W * 0.1 - Math.sin(t * 0.8) * H * 0.03); }
/* the slab of ice, its top through (x, y), half as wide as `half` (pixels), tipped (radians) */
export function ice(c, x, y, half, tip, H){ c.save(); c.translate(x, y); c.rotate(tip); drawPic(c, 'ice-floe-big', 0, H * 0.03, H * 0.25, { w: half * 2.3 }); c.restore(); }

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
  const one = (i, s, h, r, o) => puffy(c, genericLook(i), PLAYER_COLORS[i], ...at(s, h + r), r * H, H * 0.075, { ...o, turn: tip + (o.turn || 0) });
  back(c, W, H, 1); ice(c, x, y, H * 0.62, tip, H);
  one(1, 0.3, 0, 0.24, { turn: 0.14, arms: [1, 0.7], face: { eyes: 'wide', mouth: 'o' } }); one(0, -0.16, 0.16, 0.125, { turn: -0.35, arms: [0.9, 1], face: { eyes: 'happy', mouth: 'open' } });
  front(c, W, H, 1);
}
