/* Cubo in the Crowd's picture: a party in the snow, seen from high up with a little tilt as Sandcastle Guard is, so the ground is nearly the whole picture: a crowd of Cubos who
   all look the same, and cupcakes on the snow. Existing pieces only.
   Every Cubo in the crowd is one of a few baked pictures (the arms in five steps, the walk in three), so twenty of them cost no more than twenty stamps, and a child's Cubo
   can never be told from the others by how smoothly it moves. */
import { aiOn, alpha, assets, clamp, color, CubeKid, drawPic, head, popBehind, sprite } from '../../../kit/index.js';

export const CROWD_COLOUR = 'thing.teal';
const TAU = Math.PI * 2, { drawKid, kidBody } = CubeKid;
/* where it all happens: the far and near edge of the snow they walk on (feet, shares of H), and how tall a Cubo is at each */
const BACK = 0.36, FRONT = 0.95, SMALL = 0.145, TALL = 0.175;
export const spotOf = (W, H, x, d) => ({ x: x * W, y: H * (BACK + (FRONT - BACK) * d), s: H * (SMALL + (TALL - SMALL) * d) });

const ellipse = (c, x, y, rx, ry = rx * 0.2) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); };
/* the edge of the wood along the top, uneven on purpose: [piece, x, foot, height], the far ones first */
const EDGE = [['pine-snow', 0.03, 0.13, 0.17], ['pine-snow~2', 0.21, 0.12, 0.16], ['pine-snow', 0.4, 0.11, 0.15], ['pine-snow~2', 0.64, 0.13, 0.17], ['pine-snow', 0.78, 0.11, 0.15], ['pine-snow~2', 0.97, 0.14, 0.18],
  ['snow-cottage-a', 0.3, 0.17, 0.16], ['snow-cottage-b', 0.71, 0.17, 0.15], ['pine-snow', 0.11, 0.19, 0.2], ['pine-snow~2', 0.88, 0.2, 0.21], ['pine-snow', 0.55, 0.15, 0.17]];
const DIPS = [[0.2, 0.34, 0.16], [0.72, 0.42, 0.2], [0.4, 0.62, 0.22], [0.88, 0.76, 0.16], [0.1, 0.84, 0.18], [0.6, 0.9, 0.2]];
/* baked once (again when the painted pieces are in) */
export function scene(c, W, H){
  const cv = sprite(`crowd-cubo-snow:${W}:${H}:${EDGE.every(([id]) => aiOn(id))}`, W, H, (g) => {
    /* a thin strip of sky, and snow all the way down from there */
    g.fillStyle = color('sky.mid'); g.fillRect(0, 0, W, H);
    const snow = g.createLinearGradient(0, H * 0.05, 0, H); snow.addColorStop(0, color('sky.low')); snow.addColorStop(0.25, color('earth.snow')); snow.addColorStop(1, color('sky.low')); g.fillStyle = snow;
    g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.07); g.quadraticCurveTo(W * 0.25, H * 0.03, W * 0.5, H * 0.06); g.quadraticCurveTo(W * 0.75, H * 0.09, W, H * 0.05); g.lineTo(W, H); g.fill();
    /* soft drifts: a blue hollow with a bright lip */
    for (const [x, y, r] of DIPS){ g.fillStyle = alpha('sky.mid', 0.2); ellipse(g, x * W, y * H, r * W, r * H * 0.2); g.fill(); g.fillStyle = alpha('earth.snow', 0.75); ellipse(g, x * W, y * H + r * H * 0.05, r * W * 0.97, r * H * 0.17); g.fill(); }
    for (const [id, x, foot, h] of EDGE){ g.fillStyle = alpha('sky.mid', 0.45); ellipse(g, x * W, foot * H, h * H * 0.42, h * H * 0.07); g.fill(); drawPic(g, id, x * W, (foot - h / 2) * H, h * H); }
  });
  if (cv) c.drawImage(cv, 0, 0, W, H); else { c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, H); }
}

/* an arm at a level 0 (down), 1 (out) or 2 (up), and halfway: its two angles from straight down, away from the body */
const ARM = [[8, 5], [48, 44], [88, 92], [116, 122], [142, 150]], HEADS = 3.12;      /* (a Cubo is that many torsos tall, the unit kidBody draws in) */
/* a Cubo with its feet at (x, y), s tall, in a colour. arms: [left, right] levels (0..2); walk: -1, 0, 1 the way it goes, t moves its feet */
export function cubo(c, { x, y, s }, col, arms, walk = 0, t = 0, { hop = 0, H = 1080 } = {}){
  const [a, b] = arms.map(v => Math.round(v * 2)), leg = walk ? (Math.floor(t * 8) % 2 * 2 - 1) * 16 : 0, size = H * TALL, w = size * 1.5, h = size * 1.4;
  const paint = (g) => drawKid(g, kidBody({ armL: ARM[a].map(v => -v), armR: ARM[b], legL: [leg, leg], legR: [-leg, -leg], lean: walk * 7 }, size / HEADS, w / 2, h * 0.95), col);
  c.fillStyle = alpha('shade.shadow', 0.2); ellipse(c, x, y, s * 0.28); c.fill();
  const cv = sprite(`crowd-cubo:${col}:${a}:${b}:${walk}:${leg}:${Math.round(size)}`, w, h, paint), k = s / size;
  c.save(); c.translate(x - w / 2 * k, y - hop - h * 0.95 * k); c.scale(k, k); if (cv) c.drawImage(cv, 0, 0); else paint(c); c.restore();
}

/* something to sneak to; k: 0..1 as it pops in */
export function treat(c, { x, y, s }, kind, k, gold, t){
  const h = s * (gold ? 0.62 : 0.5) * k, up = y - h * 0.42; if (k <= 0) return;
  popBehind(c, x, up, h, h);
  if (gold){ c.fillStyle = alpha('ui.gold', 0.5 + 0.15 * Math.sin(t * 5)); ellipse(c, x, up, h * 0.62, h * 0.62); c.fill(); }
  assets.draw(c, kind, x, up, h);
}

/* the spotter's magnifying glass: how long it has been held on somebody (0..1) fills its rim; dizzy: it guessed wrong a moment ago */
export function glass(c, x, y, r, col, hold, dizzy, t){
  c.save(); c.translate(x + (dizzy ? Math.sin(t * 40) * r * 0.05 : 0), y); c.lineCap = 'round'; c.globalAlpha = dizzy ? 0.55 : 1;
  const line = (w, st) => { c.lineWidth = r * w; c.strokeStyle = st; };
  const handle = () => { c.beginPath(); c.moveTo(r * 0.78, r * 0.78); c.lineTo(r * 1.4, r * 1.4); c.stroke(); };
  line(0.42, color('shade.ink')); handle(); line(0.28, col); handle();
  c.fillStyle = alpha('earth.snow', 0.16); ellipse(c, 0, 0, r, r); c.fill();
  line(0.26, color('shade.ink')); c.stroke(); line(0.16, col); c.stroke();
  if (hold > 0){ line(0.16, color('earth.snow')); c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + hold * TAU); c.stroke(); }
  c.restore();
  if (dizzy) CubeKid.dizzy(c, x, y - r * 0.9, r * 0.7, t, 1);
}

/* "spotter, eyes shut": the crowd goes dark, and only the hiders' own Cubos are lit, in their colours, with a bouncing arrow. k: how dark, 0..1 */
export function dusk(c, W, H, k){ c.fillStyle = alpha('night.sky', 0.62 * k); c.fillRect(0, 0, W, H); }
export function arrow(c, at, col, t){
  const s = at.s * 0.24, y = at.y - at.s * 1.3 - Math.abs(Math.sin(t * 4)) * s;
  c.beginPath(); c.moveTo(at.x, y + s); c.lineTo(at.x - s, y); c.lineTo(at.x + s, y); c.closePath(); c.lineJoin = 'round';
  c.lineWidth = s * 0.5; c.strokeStyle = color('shade.ink'); c.stroke(); c.fillStyle = col; c.fill();
}
/* the spotter's own face, big at the top, with its eyes shut; k: 0..1 as it comes down */
export const sleeper = (c, W, H, look, k, t) => head(c, W / 2, H * (-0.2 + 0.31 * k) + Math.sin(t * 2) * H * 0.004, H * 0.1, look, t, { face: { eyes: 'sleepy', mouth: 'smile' } });

/* the cover: the crowd with their arms up, and one of them, in a child's colour, who is not */
export function cover(c, W, H, col){
  scene(c, W, H);
  for (const [y, s, n] of [[0.5, 0.24, 6], [0.74, 0.31, 5], [1, 0.38, 4]]) for (let i = 0; i < n; i++){
    const me = n === 5 && i === 2, at = { x: W / 2 + (i - (n - 1) / 2) * H * s * 1.02, y: H * y, s: H * s };
    cubo(c, at, me ? col : color(CROWD_COLOUR), me ? [0, 0] : [2, 2], 0, 0, { H: H * 2 });
  }
}
export const settle = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
