/* Telephone Dance: the drawing. The Summer beach, and the kit's cube kids dancing on it, each in a ring of their own colour. Nothing here reads the camera: it is given dances. */
import { alpha, clamp, color, drawPic, startTheme, CubeKid } from '../../../kit/index.js';
import { LOW } from './dance.js';
const { kidBody, REACH, BODY, drawKid, star } = CubeKid;

const PLACES = new Map(), placeOf = (name) => PLACES.get(name) || PLACES.set(name, startTheme(name, 'side')).get(name);
export function scene(c, W, H, t, place = 'summer'){
  const bg = placeOf(place);
  if (!bg.draw(c, W, H, { t })){ c.fillStyle = color(bg.palette.sky); c.fillRect(0, 0, W, H); c.fillStyle = color(bg.palette.ground); c.fillRect(0, H * 0.6, W, H); }
}

/* places for n dancers side by side: { x, foot, T: a torso (px), rx: half their ring } */
export function row(W, H, n, most = 0.15){
  const T = Math.min(H * most, W * 0.96 / n / (REACH.across * 0.86));
  return Array.from({ length: n }, (_, i) => ({ x: W * (0.02 + 0.96 * (i + 0.5) / n), foot: H * 0.9, T, rx: Math.min(T * 1.75, W * 0.45 / n) }));
}

/* six in two rows, so each is big enough to laugh at: the first ones behind, the next ones in front, in the gaps */
export function rows(W, H, n){
  if (n < 6) return row(W, H, n);
  const T = Math.min(H * 0.125, W * 0.075), back = Math.ceil(n / 2);
  return Array.from({ length: n }, (_, i) => { const front = i >= back; return { x: W * (0.14 + ((i % back) + (front ? 0.5 : 0)) * 0.72 / (back - 0.5)), foot: H * (front ? 0.95 : 0.74), T, rx: T * 1.5 }; });
}
/* m, moved to where the dancer in it stepped (never far from its place) */
const stepped = (m, f) => ({ ...m, x: m.x + clamp(f.x * m.T, -m.rx * 0.5, m.rx * 0.5) });

/* a dancer at place m in a frame of the dance, in colour col. A jump lifts them, a step moves them and their ring, and a crouch bends their knees by as much of their legs as the child's hips went down. Returns their head, for what floats over it */
const LEGS = 1.6;      /* (a real leg, in torsos) */
export function dancer(c, place, f, col){
  const m = stepped(place, f), T = m.T, up = Math.max(0, f.up - 0.05), low = f.up < -LOW ? Math.acos(1 - Math.min(0.6, -f.up / LEGS * 1.5)) * 180 / Math.PI : 0;
  c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(m.x, m.foot, T * (0.95 - up * 0.5), T * 0.14, 0, 0, 7); c.fill();
  const j = kidBody(low ? { ...f, legL: [-low, low], legR: [low, -low] } : f, T, m.x, m.foot - up * T * 1.5); drawKid(c, j, col); return j.head;
}
/* the ring a dancer stands in; left: how much of the dance is still to come (1..0), drawn in white round it */
export function ring(c, place, f, col, left = null){
  const m = stepped(place, f), { rx } = m, ry = rx * 0.17;
  c.save(); c.globalAlpha *= 0.55; c.fillStyle = col; c.beginPath(); c.ellipse(m.x, m.foot, rx, ry, 0, 0, 7); c.fill(); c.restore();
  if (left > 0){ c.strokeStyle = color('earth.snow'); c.lineWidth = m.T * 0.09; c.lineCap = 'round'; c.beginPath(); c.ellipse(m.x, m.foot, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); c.stroke(); }
}

/* the passer-by, k 0..1 of the way across, in front of the dance */
export function passer(c, W, H, kind, k, t){
  const x = W * (1.08 - k * 1.16), hop = Math.abs(Math.sin(k * Math.PI * 4));
  if (kind === 'crab') drawPic(c, 'crab', x, H * 0.9 - hop * H * 0.01, H * 0.13, { rot: Math.sin(t * 16) * 0.05 });
  if (kind === 'ball') drawPic(c, 'toy-ball', x, H * (0.84 - hop * 0.3), H * 0.15, { rot: -k * 14 });
  if (kind === 'gull') drawPic(c, 'seagull', x, H * (0.45 + Math.sin(k * 6) * 0.05), H * 0.16, { flip: true });
  if (kind === 'butterfly') drawPic(c, 'butterfly', x, H * (0.5 + Math.sin(k * 14) * 0.08), H * 0.1, { sx: 0.35 + 0.65 * Math.abs(Math.cos(t * 12)) });
}

/* a word in the game's lettering ("Pink's turn!"), k 0..1 popped in */
export function words(c, text, x, y, size, fill, k = 1){
  c.save(); c.globalAlpha = clamp(k, 0, 1); c.font = `700 ${Math.round(size * (0.6 + 0.4 * k))}px Fredoka, Outfit, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = size * 0.16; c.strokeStyle = color('shade.ink'); c.strokeText(text, x, y); c.fillStyle = fill; c.fillText(text, x, y); c.restore();
}
/* what floats over a head (as dancer gives it): a gold star over Cubo's own dance, the crown over the funniest change, an arrow in their colour over whoever dances now; k 0..1 dropped in */
export function topper(c, kind, head, k, col = color('ui.gold')){
  const s = head.size * 0.36, y = head.y - head.h * 0.55 - s * (0.9 + (1 - k) * 3);
  c.save(); c.globalAlpha *= clamp(k * 2, 0, 1); c.translate(head.x + Math.sin(head.tilt) * head.h, y); c.fillStyle = col; c.strokeStyle = color('shade.ink'); c.lineWidth = s * 0.12; c.lineJoin = 'round';
  if (kind === 'star') star(c, 0, 0, s * 0.8);
  else if (kind === 'arrow'){ c.beginPath(); for (const [x, y] of [[0, 0.7], [-0.7, -0.1], [-0.3, -0.1], [-0.3, -0.8], [0.3, -0.8], [0.3, -0.1], [0.7, -0.1]]) c.lineTo(x * s, y * s); c.closePath(); c.fill(); }
  else { c.beginPath(); for (const [x, up] of [[-1, -0.5], [-1, 0.5], [-0.5, 0], [0, 0.75], [0.5, 0], [1, 0.5], [1, -0.5]]) c.lineTo(x * s, -up * s); c.closePath(); c.fill(); }
  c.stroke(); c.restore();
}
