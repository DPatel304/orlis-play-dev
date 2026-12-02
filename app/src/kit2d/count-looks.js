/* Four looks for a big team count at the top centre of a game (the "in a row" count of Keep It Up!): mock-ups for the owner to choose from.
   One drawer per look, all with the same call:  drawCount(c, W, H, 'a'|'b'|'c'|'d', n, { pop, t })  ->  { bottom }  (the lowest pixel the count reaches).
     a  a big white pill with a beach ball and the number, "in a row" small under it
     b  the bare giant number, thick white outline and a soft shadow (a countdown numeral), "in a row" small under it
     c  the number in a big beach ball (white with purple, orange and teal wedges), gently bobbing
     d  a small sand-coloured wooden sign on two ropes: "IN A ROW" and the number
   pop: 0 to 1, how far through the "count just went up" celebration (0 = not celebrating; a bounce, a sparkle); t: seconds, for the bobbing and swaying.
   Palette by name only; the count is not a player's thing, so no player colours (decision 0078). Fonts: Fredoka, then Outfit (as the shell does). */
import { color, alpha } from '../games/assets/palette.js';
import { beachBall } from './beach.js';

const FONT = 'Fredoka, Outfit, ui-rounded, system-ui, sans-serif';
const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
/* the bounce of a number going up: up to about 1.28 and back */
export const popScale = (pop) => { const p = Math.min(1, Math.max(0, pop)); return p <= 0 || p >= 1 ? 1 : 1 + 0.28 * Math.sin(p * Math.PI) * (1 - 0.35 * p); };

/* a four-point sparkle */
function sparkle(c, x, y, r, col, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.beginPath();
  for (let k = 0; k < 8; k++){ const a = k * TAU / 8, rr = k % 2 ? r * 0.28 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath(); c.fill(); c.restore();
}
/* a ring of sparkles round (cx, cy), flying out as pop goes 0 to 1 and fading at the end */
function sparkles(c, cx, cy, rx, ry, pop, s){
  if (pop <= 0 || pop >= 1) return;
  const cols = ['ui.gold', 'earth.snow', 'thing.orange', 'thing.teal', 'thing.purple', 'ui.gold', 'earth.snow', 'ui.go'];
  c.save(); c.globalAlpha = Math.min(1, (1 - pop) * 2.2);
  for (let k = 0; k < 12; k++){
    const a = k * TAU / 12 + 0.3, e = 1 + 0.35 * Math.sin(pop * Math.PI / 2), wob = k % 2 ? 1.12 : 0.92;
    const px = cx + Math.cos(a) * rx * e * wob, py = cy + Math.sin(a) * ry * e * wob;
    const r = s * (k % 3 === 0 ? 0.2 : 0.13) * (0.55 + 0.45 * Math.sin(pop * Math.PI));
    sparkle(c, px, py, r, color(cols[k % cols.length]), pop * 2 + k);
  }
  c.restore();
}
/* text with a thick outline, a soft shadow under it */
function outlined(c, text, x, y, size, fill, outline, ow, shadow = null){
  c.save(); c.font = `700 ${Math.round(size)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (shadow){ c.shadowColor = shadow.color; c.shadowBlur = shadow.blur; c.shadowOffsetY = shadow.dy; }
  c.strokeStyle = outline; c.lineWidth = ow; c.strokeText(text, x, y);
  c.shadowColor = 'transparent'; c.fillStyle = fill; c.fillText(text, x, y); c.restore();
}
function small(c, text, x, y, size){
  outlined(c, text, x, y, size, color('shade.ink'), color('earth.snow'), size * 0.34, { color: alpha('shade.shadow', 0.3), blur: size * 0.3, dy: size * 0.08 });
}

function lookA(c, W, H, n, pop, t){
  const s = H / 1080, cy = 112 * s, h = 150 * s, str = String(n), k = popScale(pop);
  c.save(); c.font = `700 ${Math.round(112 * s)}px ${FONT}`; const tw = c.measureText(str).width; c.restore();
  const w = h * 0.4 + h * 0.74 + h * 0.12 + tw + h * 0.45;
  c.save(); c.translate(W / 2, cy); c.scale(k, k);
  /* the pill: flat soft shadow, white paper, one ink border (the shell's piece look, bigger) */
  const bw = 7 * s;
  c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.roundRect(-w / 2, -h / 2 + 12 * s, w, h, h / 2); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, h / 2); c.fill();
  c.strokeStyle = INK(); c.lineWidth = bw; c.beginPath(); c.roundRect(-w / 2 + bw / 2, -h / 2 + bw / 2, w - bw, h - bw, h / 2); c.stroke();
  beachBall(c, -w / 2 + h * 0.4 + h * 0.37, 0, h * 0.34, t * 0.6 + n * 0.5, 0.3);
  c.font = `700 ${Math.round(112 * s)}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = INK();
  c.fillText(str, -w / 2 + h * 0.4 + h * 0.74 + h * 0.12, h * 0.045);
  c.restore();
  sparkles(c, W / 2, cy, w * 0.5, h * 0.7, pop, h);
  small(c, 'in a row', W / 2, cy + h / 2 * k + 34 * s, 40 * s);
  return { bottom: cy + h / 2 * k + 60 * s };
}

/* look B (the owner's pick, 2026-12-02). label false: no "in a row" under it. soft: an ordinary count-up, a small bounce and no sparkles. */
const B_SIZE = 220, B_CY = 160;
export const POP_MAX = 1.28;   /* the biggest popScale ever reaches (a hair over: the ceiling is worked out with it) */
/* the lowest pixel look B reaches at bounce size k (1 = still), for a screen H high; with the label it is lower */
export const countBottomB = (H, k = 1, label = true) => { const s = H / 1080; return (B_CY + B_SIZE * 0.5 * k + (label ? 54 : 16)) * s; };
/* how wide look B is (pixels) for n digits at bounce size k: where a ball must keep out of */
export const countWidthB = (H, digits, k = 1) => (B_SIZE * 0.62 * Math.max(1, digits) + 44) * (H / 1080) * k;
function lookB(c, W, H, n, pop, t, { label = true, soft = false } = {}){
  const s = H / 1080, size = B_SIZE * s, cy = B_CY * s, str = String(n);
  const k = soft ? 1 + (popScale(pop) - 1) * 0.5 : popScale(pop);
  c.save(); c.translate(W / 2, cy); c.scale(k, k);
  outlined(c, str, 0, 0, size, INK(), color('earth.snow'), 44 * s, { color: alpha('shade.shadow', 0.45), blur: 28 * s, dy: 14 * s });
  c.restore();
  if (!soft) sparkles(c, W / 2, cy, size * 0.62, size * 0.42, pop, size * 0.5);
  if (label) small(c, 'in a row', W / 2, cy + size * 0.5 * k + 22 * s, 44 * s);
  return { bottom: countBottomB(H, k, label) };
}

function lookC(c, W, H, n, pop, t){
  const s = H / 1080, r = 104 * s, bob = Math.sin(t * 2.2) * 7 * s, cy = 36 * s + r + bob, k = popScale(pop);
  c.save(); c.translate(W / 2, cy); c.scale(k, k);
  c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.ellipse(0, r * 0.96 - bob * 0.2, r * 0.8, r * 0.14, 0, 0, TAU); c.fill();
  beachBall(c, 0, 0, r, t * 0.35 + pop * 2, 0.3);
  /* a white disc in the middle to hold the number: the ball's panels would fight the digits */
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, r * 0.62, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = r * 0.04; c.beginPath(); c.arc(0, 0, r * 0.62, 0, TAU); c.stroke();
  const str = String(n); c.font = `700 ${Math.round(r * (str.length > 2 ? 0.8 : 0.98))}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK(); c.fillText(str, 0, r * 0.05);
  c.restore();
  sparkles(c, W / 2, cy, r * 1.15, r * 1.1, pop, r * 0.9);
  small(c, "in a row", W / 2, 36 * s + 2 * r + 50 * s * k, 40 * s);
  return { bottom: 36 * s + 2 * r + 84 * s };
}

function lookD(c, W, H, n, pop, t){
  const s = H / 1080, w = 400 * s, h = 190 * s, top = 66 * s, k = popScale(pop);
  const sway = Math.sin(t * 1.6) * 0.018 + (pop > 0 && pop < 1 ? Math.sin(pop * Math.PI * 3) * 0.05 * (1 - pop) : 0);
  const hang = [-w * 0.34, w * 0.34];
  c.save(); c.translate(W / 2, 0);
  /* the ropes go up off the top of the picture and are tied through two holes in the board */
  c.save(); c.translate(0, top); c.rotate(sway); c.translate(0, -top);
  c.strokeStyle = color('earth.bark'); c.lineWidth = 7 * s; c.lineCap = 'round';
  for (const hx of hang){ c.beginPath(); c.moveTo(hx * 0.78, -10 * s); c.lineTo(hx, top + 24 * s); c.stroke(); }
  c.translate(0, top + h / 2); c.scale(k, k); c.translate(0, -(top + h / 2));
  /* the board: sand-coloured wood, a darker rim, two plank lines, a soft shadow */
  c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.roundRect(-w / 2, top + 14 * s, w, h, 26 * s); c.fill();
  c.fillStyle = color('room.woodDark'); c.beginPath(); c.roundRect(-w / 2, top, w, h, 26 * s); c.fill();
  c.fillStyle = color('earth.path'); c.beginPath(); c.roundRect(-w / 2 + 10 * s, top + 10 * s, w - 20 * s, h - 20 * s, 18 * s); c.fill();
  c.strokeStyle = color('earth.sand'); c.lineWidth = 4 * s;
  c.beginPath(); c.moveTo(-w / 2 + 24 * s, top + h * 0.34); c.lineTo(w / 2 - 24 * s, top + h * 0.34); c.stroke();
  c.strokeStyle = INK(); c.lineWidth = 5 * s; c.beginPath(); c.roundRect(-w / 2, top, w, h, 26 * s); c.stroke();
  for (const hx of hang){ c.fillStyle = color('room.woodDeep'); c.beginPath(); c.arc(hx, top + 24 * s, 8 * s, 0, TAU); c.fill(); }
  c.font = `700 ${Math.round(34 * s)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('room.woodDeep');
  c.save(); if ('letterSpacing' in c) c.letterSpacing = `${Math.round(5 * s)}px`; c.fillText('IN A ROW', 0, top + 52 * s); c.restore();
  c.font = `700 ${Math.round(112 * s)}px ${FONT}`; c.fillStyle = INK(); c.fillText(String(n), 0, top + h * 0.66);
  c.restore(); c.restore();
  sparkles(c, W / 2, top + h / 2, w * 0.6, h * 0.8, pop, h * 0.8);
  return { bottom: top + h + 14 * s + 18 * s };
}

export const COUNT_LOOKS = { a: lookA, b: lookB, c: lookC, d: lookD };
/* options: pop, t as above; label false leaves "in a row" off and soft makes the bounce small with no sparkles (look B only) */
export function drawCount(c, W, H, look, n, { pop = 0, t = 0, label = true, soft = false } = {}){
  c.save(); const out = COUNT_LOOKS[look](c, W, H, n, pop, t, { label, soft }); c.restore(); return out;
}
