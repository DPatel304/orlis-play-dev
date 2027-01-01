/* Puffy Bump's art: the puffy suit (drawn once a colour, then only stretched) and the three places it could be (looks 'sea', 'ice', 'planet'), all from painted pieces we have. */
import { clamp, color, crew, drawPic, drawTheme, head, pic, PLAYER_COLORS, sprite } from '../../kit/index.js';

const TAU = Math.PI * 2, INK = () => color('shade.ink'), INSIDE = '#fffaf0';
export const LOOKS = {
  sea: { theme: 'summer', top: 0.66, far: null },
  ice: { theme: 'winter', top: 0.7 },
  planet: { theme: 'outer', top: 0.68 }
};
const mix = (hex, to, k) => { const n = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return `rgb(${[0, 1, 2].map(i => Math.round(n(hex, i) * (1 - k) + n(to, i) * k))})`; };

/* the suit, 400 across, middle at the picture's middle: blown-up panels like a hot-air balloon, a white belt, a star, a stopper, a shine */
const suitPic = (col) => sprite('puffy-suit|' + col, 440, 440, (g) => {
  const R = 200, path = () => { g.beginPath(); g.ellipse(0, 0, R, R * 0.97, 0, 0, TAU); }; g.translate(220, 220);
  path(); g.fillStyle = col; g.fill(); g.save(); g.clip();
  g.fillStyle = mix(col, '#ffffff', 0.34); for (const [a, b] of [[-0.98, -0.66], [-0.24, 0.24], [0.66, 0.98]]){ g.beginPath(); g.ellipse(0, 0, Math.abs(b) * R, R, 0, -TAU / 4, TAU / 4, b < 0); g.ellipse(0, 0, Math.abs(a) * R, R, 0, TAU / 4, -TAU / 4, a >= 0); g.fill(); }
  g.fillStyle = mix(col, '#1c1a3a', 0.3); g.globalAlpha = 0.55; g.beginPath(); g.ellipse(0, 0, R * 1.02, R * 1.02, 0, 0, TAU); g.ellipse(-22, -34, R * 0.98, R * 0.97, 0, 0, TAU, true); g.fill('evenodd'); g.globalAlpha = 1;
  g.strokeStyle = mix(col, '#1c1a3a', 0.35); g.lineWidth = 5; for (const a of [0.24, 0.66]){ g.beginPath(); g.ellipse(0, 0, a * R, R, 0, 0, TAU); g.stroke(); }
  g.fillStyle = INSIDE; g.strokeStyle = INK(); g.lineWidth = 6; g.beginPath(); g.moveTo(-R - 9, 26); g.quadraticCurveTo(0, 104, R + 9, 26); g.lineTo(R + 9, 62); g.quadraticCurveTo(0, 144, -R - 9, 62); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-98, -96, 46, 24, -0.75, 0, TAU); g.fill(); g.beginPath(); g.arc(-142, -40, 11, 0, TAU); g.fill(); g.restore();
  g.fillStyle = color('ui.gold'); g.strokeStyle = INK(); g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 10; i++){ const r = i % 2 ? 21 : 44, a = -TAU / 4 + i * TAU / 10; g.lineTo(Math.cos(a) * r, 84 + Math.sin(a) * r); } g.closePath(); g.stroke(); g.fill();
  g.lineWidth = 11; path(); g.stroke();
});
/* a puffy sleeve, 100 long, from its shoulder at (20, 40) to the mitt */
const armPic = (col) => sprite('puffy-arm|' + col, 150, 80, (g) => {
  g.strokeStyle = INK(); g.lineWidth = 7; for (const [x, r, f] of [[38, 27, col], [74, 25, mix(col, '#ffffff', 0.34)], [110, 27, INSIDE]]){ g.fillStyle = f; g.beginPath(); g.arc(x, 40, r, 0, TAU); g.fill(); g.stroke(); }
});

/* one child in their suit, its middle at (x, y): r its radius and hr the head's (pixels), turn (radians), sq squashed (stretched below 0), wild how hard the arms go round (0..1), face */
export function puffy(c, i, x, y, r, hr, { turn = 0, sq = 0, wild = 0, t = 0, face } = {}){
  const col = PLAYER_COLORS[i], sx = 1 + sq, sy = 1 - sq, a = hr * 0.021;
  c.save(); c.translate(x, y); c.rotate(turn);
  c.strokeStyle = INK(); c.lineWidth = hr * 0.11; c.fillStyle = mix(col, '#1c1a3a', 0.45);
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * r * 0.4 * sx, r * sy * 0.97, hr * 0.55, hr * 0.34, 0, 0, TAU); c.fill(); c.stroke(); }
  for (const d of [-1, 1]){ c.save(); c.translate(d * r * 0.8 * sx, -r * 0.3 * sy); c.scale(d, 1); c.rotate(0.35 - wild * (1.15 + 0.5 * Math.sin(t * 17 + d * 1.3))); c.drawImage(armPic(col), -20 * a, -40 * a, 150 * a, 80 * a); c.restore(); }
  c.drawImage(suitPic(col), -r * 1.1 * sx, -r * 1.1 * sy, r * 2.2 * sx, r * 2.2 * sy);
  /* a soft collar, and the head in it */
  const top = -r * sy; c.fillStyle = INSIDE; c.lineWidth = hr * 0.12; c.beginPath(); c.ellipse(0, top + hr * 0.1, hr * 0.98, hr * 0.34, 0, 0, TAU); c.fill(); c.stroke();
  head(c, 0, top - hr * 0.72, hr, crew.lookOf(i), t, { face }); c.restore();
}

/* the place: back(c...) behind everybody; board(c, tip) what they stand on; front(c) what they fall into */
const strip = (c, W, H, y, h, dx, a = 1) => { const im = pic('sea-strip'); if (!im) return; const w = h * im.width / im.height; c.globalAlpha = a; for (let x = -((dx % w) + w) % w; x < W; x += w - 1) c.drawImage(im, x, y, w, h); c.globalAlpha = 1; };
export function back(c, W, H, look, t){ drawTheme(c, W, H, LOOKS[look].theme, { t }); if (look !== 'planet') for (const [y, dx] of look === 'sea' ? [[0.655, 0.1], [0.765, 0.3]] : [[0.77, 0.3]]) strip(c, W, H, H * y, H * 0.26, W * dx + Math.sin(t * 0.6 + y * 9) * H * 0.02); }
export function board(c, W, H, look, tip, half, t){
  const y = LOOKS[look].top * H, L = half * H;
  if (look === 'sea') drawPic(c, 'toy-ball', W / 2, y + H * 0.165, H * 0.3, { rot: tip * 1.6 });
  if (look === 'planet') drawPic(c, 'planet-boulder', W / 2, y + H * 0.13, H * 0.27);
  c.save(); c.translate(W / 2, y); c.rotate(tip);
  if (look === 'ice') drawPic(c, 'ice-floe-big', 0, H * 0.03, H * 0.25, { w: L * 2.3 });
  else {      /* a long padded surfboard */
    const th = H * 0.052, [a, b] = look === 'sea' ? ['touch.sunflower', 'fav.sky'] : ['dusk.rose', 'touch.sunflower'];
    c.beginPath(); c.roundRect(-L, 0, 2 * L, th, th / 2); c.fillStyle = color(a); c.fill(); c.save(); c.clip();
    c.fillStyle = INSIDE; for (const s of [-1, 1]) c.fillRect(s * L * 0.72 - H * 0.03, 0, H * 0.06, th); c.fillStyle = color(b); for (const s of [-1, 1]) c.fillRect(s * L * 0.72 - H * 0.016, 0, H * 0.032, th);
    c.fillStyle = 'rgba(40,20,60,.18)'; c.fillRect(-L, th * 0.6, 2 * L, th); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-L + th * 0.5, th * 0.14, 2 * L - th, th * 0.13); c.restore();
    c.strokeStyle = INK(); c.lineWidth = H * 0.0055; c.stroke();
  }
  c.restore();
}
export function front(c, W, H, look, t){ if (look !== 'planet') strip(c, W, H, H * 0.875, H * 0.15, -W * 0.1 - Math.sin(t * 0.8) * H * 0.03); }
/* somebody landing in the water: a crown of drops, u 0..1 */
export function splashUp(c, x, y, s, u){
  const k = Math.sin(Math.min(1, u) * Math.PI);
  for (const [n, size, col] of [[7, 1, '#9fdcec'], [5, 0.78, '#e9fbff']]){
    c.fillStyle = col; c.beginPath(); c.moveTo(x - s * 0.5 * size, y);
    for (let i = 0; i < n; i++){ const a = (i + 0.5) / n * 2 - 1, h = s * size * k * (0.62 - 0.34 * a * a), w = s * size * 0.5 / n; c.quadraticCurveTo(x + a * s * size * 0.5 - w * 0.5, y - h * 0.5, x + a * s * size * 0.62, y - h); c.quadraticCurveTo(x + a * s * size * 0.55 + w, y - h * 0.55, x + (a + 1 / n) * s * size * 0.5, y - h * 0.3); }
    c.lineTo(x + s * 0.5 * size, y); c.fill();
    for (let i = 0; i < n; i++){ const a = (i + 0.5) / n * 2 - 1; c.beginPath(); c.arc(x + a * s * 0.85 * size, y - s * size * k * (0.78 - 0.4 * a * a), s * (0.018 + 0.012 * (i % 3)), 0, TAU); c.fill(); }
  }
}
