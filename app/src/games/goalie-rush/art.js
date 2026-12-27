/* Goalie Rush's picture: the Spring meadow as a football pitch, seen from inside the goal. Three bear cubs far off kick, the balls grow as they come, and the children's Cubos
   stand on the goal line with their backs to us, in goalie gloves. Painted and library pieces throughout; only the pitch's chalk, the goal's frame and net, and the gloves are drawn here. */
import { alpha, assets, BEAR_TALL, blinkAt, body, clamp, color, crew, drawPic, figure, lerp, popBear, sprite, startTheme, tone } from '../../../kit/index.js';

const TAU = Math.PI * 2;
export const FOOT = 0.93;                                       /* the goal line, where the children stand (share of H) */
export const FAR = 6;                                           /* how much further off the cubs are than the goal line */
/* where the cubs stand (shares of W) for one to four children: always in the gaps between them */
export const KICKERS = [[0.29, 0.71], [0.41, 0.59], [0.345, 0.655], [0.28, 0.5, 0.72]];
const HORIZON = 0.615, POST = 0.035;

/* a place on the pitch in the picture: x (px) as it is on the goal line, up (px) off the grass there, z how many times further than the goal line */
export const spotAt = (W, H, x, up, z) => ({ x: W / 2 + (x - W / 2) / z, y: H * (HORIZON + (FOOT - HORIZON) / z) - up / z });
/* where a kicker standing at x (share of W) is, as x on the goal line */
export const kickerX = (W, x) => W / 2 + (x - 0.5) * W * FAR;

const shadow = (c, x, y, w, a = 0.24) => { c.fillStyle = alpha('shade.shadow', a); c.beginPath(); c.ellipse(x, y, w, w * 0.2, 0, 0, TAU); c.fill(); };

const bg = startTheme('spring', 'side');
export function scene(c, W, H, t){
  if (!bg.draw(c, W, H, { t })){ c.fillStyle = color('sky.clear'); c.fillRect(0, 0, W, H); c.fillStyle = color('meadow.fresh'); c.fillRect(0, H * HORIZON, W, H); }
  const at = (x, z) => { const p = spotAt(W, H, W / 2 + (x - 0.5) * W, 0, z); return [p.x, p.y]; };
  /* mown stripes, then the chalk: the goal line and the box */
  for (let z = 1; z < 5; z *= 1.5){ c.fillStyle = alpha('meadow.sunlit', 0.16); c.beginPath(); [[-9, z], [10, z], [10, z * 1.22], [-9, z * 1.22]].forEach(p => c.lineTo(...at(...p))); c.fill(); }
  c.strokeStyle = alpha('earth.snow', 0.85); c.lineJoin = 'round'; c.lineWidth = H * 0.009;
  c.beginPath(); c.moveTo(0, FOOT * H); c.lineTo(W, FOOT * H); c.stroke();
  c.lineWidth = H * 0.006; c.beginPath(); [[-0.35, 1], [-0.35, 2.6], [1.35, 2.6], [1.35, 1]].forEach(p => c.lineTo(...at(...p))); c.stroke();
}

/* a cub: since its last kick and until its next (s); its ball waits at its feet until then */
export function kicker(c, W, H, x, since, until, t){
  const p = spotAt(W, H, kickerX(W, x), 0, FAR), s = H * 0.25, back = clamp(1 - until / 0.35, 0, 1), swing = clamp(1 - since / 0.3, 0, 1), hop = Math.sin(swing * Math.PI) * s * 0.14 + Math.abs(Math.sin(t * 3 + x * 9)) * s * 0.02;
  shadow(c, p.x, p.y, s * 0.3);
  c.save(); c.translate(p.x, p.y - hop); c.rotate((x > 0.5 ? 1 : -1) * (0.2 * back - 0.24 * Math.sin(swing * Math.PI)));
  popBear(c, 0, -s, s / BEAR_TALL); c.restore();
  if (since > 0.35 || since < 0) ball(c, p.x, p.y + s * 0.02, s * 0.12, 'ball', 0);
}

/* a ball centred on (x, y): 'ball', the golden one, or the big beach ball. Drawn once, then turned and scaled */
const R = 96;
const soccer = (gold) => sprite('goalie-rush|' + gold, R * 2.4, R * 2.4, (g) => {
  assets.draw(g, 'soccerball', R * 1.2, R * 1.2, R * 2 / 0.89);
  if (gold){ g.globalCompositeOperation = 'source-atop'; g.fillStyle = alpha('ui.gold', 0.62); g.fillRect(0, 0, R * 3, R * 3); }
});
export function ball(c, x, y, r, kind = 'ball', rot = 0, a = 1){
  c.save(); c.globalAlpha *= a; c.translate(x, y);
  if (kind === 'gold'){ const g = c.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.9); g.addColorStop(0, alpha('sky.sunGlow', 0.75)); g.addColorStop(1, alpha('sky.sunGlow', 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.9, 0, TAU); c.fill(); }
  c.rotate(rot);
  const im = kind === 'beach' ? null : soccer(kind === 'gold');
  if (im) c.drawImage(im, -r * 1.2, -r * 1.2, r * 2.4, r * 2.4); else drawPic(c, 'toy-ball', 0, 0, r * 2);
  c.restore();
}
export const ballShadow = (c, W, H, x, z, r) => { const p = spotAt(W, H, x, 0, z); shadow(c, p.x, p.y, r * 0.9 / z, 0.2); };

/* where a ball is going to arrive: a ring that closes on it (k 0..1) */
export function ring(c, x, y, r, k, gold){
  c.strokeStyle = alpha(gold ? 'ui.gold' : 'earth.snow', 0.3 + 0.7 * k); c.lineWidth = r * 0.16;
  c.beginPath(); c.arc(x, y, r * lerp(1.8, 1, k), 0, TAU); c.stroke();
}

/* a goalie glove in the child's colour, the fingers along the arm; pop 0..1 swells with a save */
export function glove(c, [x, y, a], r, col, pop = 0, thumb = 1){
  c.save(); c.translate(x, y); c.rotate(-a); c.scale(1 + pop * 0.35, 1 + pop * 0.35); c.lineJoin = 'round'; c.lineWidth = r * 0.14; c.strokeStyle = color('shade.ink'); c.fillStyle = col;
  for (const [px, py, w, h] of [[thumb * r * 0.85, 0, 0.3, 0.52], [-r * 0.54, r * 0.6, 0.27, 0.6], [0, r * 0.72, 0.27, 0.66], [r * 0.54, r * 0.6, 0.27, 0.6]]){ c.beginPath(); c.ellipse(px, py, r * w, r * h, 0, 0, TAU); c.fill(); c.stroke(); }
  c.beginPath(); c.roundRect(-r * 0.82, -r * 0.6, r * 1.64, r * 1.3, r * 0.4); c.fill(); c.stroke();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.roundRect(-r * 0.62, -r * 0.95, r * 1.24, r * 0.46, r * 0.18); c.fill(); c.stroke();
  c.restore();
}
/* a child's Cubo from behind, copying them (g: goalie-rush/game.js's reading of them) */
export function goalie(c, W, H, i, g, t, col, pop){
  const look = crew.lookOf(i);
  shadow(c, g.x, g.foot, g.S * 0.32);
  if (g.lm) figure(c, g.lm, W, H, look, t + i, { back: true });
  else body(c, g.x, g.foot, g.S, look, t + i, 'stand', { back: true, face: { blink: blinkAt(t + i), look: null, talk: null } });
  for (const h of g.hands) glove(c, h, g.S * 0.1, col, pop, h[0] < g.x ? -1 : 1);
}

/* the goal we look out of, in front of everything: posts, bar, and the net down each side; shake: how hard a ball that went by just hit it */
export function goal(c, W, H, t, shake = 0){
  const w = POST * H, x0 = W * 0.04, top = H * 0.035, wob = Math.sin(t * 40) * shake * H * 0.008;
  c.strokeStyle = alpha('earth.snow', 0.6); c.lineWidth = H * 0.0028; c.beginPath();
  for (const s of [0, 1]) for (let k = 0; k < 9; k++){
    const X = (u) => (s ? W - u : u), y = H * (0.05 + k * 0.115);
    c.moveTo(X(0), y + H * 0.05 + wob * (k % 2 ? 1 : -1)); c.lineTo(X(x0), y);
    if (k < 4){ c.moveTo(X(x0 * k / 4), 0); c.lineTo(X(x0 * k / 4 + wob), H); }
  }
  c.stroke();
  const bar = (width, col) => { c.strokeStyle = col; c.lineWidth = width; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, H * (FOOT + 0.02)); c.lineTo(x0, top); c.lineTo(W - x0, top); c.lineTo(W - x0, H * (FOOT + 0.02)); c.stroke(); };
  bar(w + H * 0.003, alpha('shade.shadow', 0.35)); bar(w, tone('earth.snow', 'shade')); c.save(); c.translate(-w * 0.12, -w * 0.12); bar(w * 0.62, color('earth.snow')); c.restore();
}

/* a squirrel runs across the pitch (u 0..1) */
export const squirrel = (c, W, H, u) => bg.place(c, 'squirrel', W * (1.15 - u * 1.3), H * 0.7 - Math.abs(Math.sin(u * 40)) * H * 0.015, H * 0.08, { flip: true });

/* the cover: a Cubo in front of the goal, getting a glove to the ball */
export function cover(c, W, H, look, col){
  bg.draw(c, W, H, { t: 0 });
  const x = W / 2 - H * 0.06, foot = H * 0.96, S = H * 0.78, w = H * 0.47, line = (d, a, path) => { c.lineWidth = d * H; c.strokeStyle = alpha('earth.snow', a); c.beginPath(); path(); c.stroke(); };
  line(0.006, 0.7, () => { for (let k = 1; k < 10; k++){ const u = k / 10; c.moveTo(W / 2 - w + 2 * w * u, H * 0.12); c.lineTo(W / 2 - w + 2 * w * u, H * 0.8); c.moveTo(W / 2 - w, H * (0.12 + 0.68 * u)); c.lineTo(W / 2 + w, H * (0.12 + 0.68 * u)); } });
  c.lineJoin = c.lineCap = 'round'; line(0.04, 1, () => { c.moveTo(W / 2 - w, H * 0.84); c.lineTo(W / 2 - w, H * 0.12); c.lineTo(W / 2 + w, H * 0.12); c.lineTo(W / 2 + w, H * 0.84); });
  body(c, x, foot, S, look, 0, 'cheer'); ball(c, x + S * 0.5, foot - S * 0.8, H * 0.12, 'ball', 0.3);
  for (const d of [-1, 1]) glove(c, [x + d * S * 0.37, foot - S * 0.57, d * 2.45], S * 0.11, col, 0, -d);
}
