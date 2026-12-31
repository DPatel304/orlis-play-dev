/* Goalie Rush's flat picture, for a machine with no WebGL and while the 3D one (view3d.js) loads, and its numbers, which both share: first person, we stand in the goal, Cubo kicks from far off and the
   balls grow as they come. The rings that say where a ball will arrive are drawn here over either. */
import { alpha, assets, clamp, color, CUBO_PLAYS, cuboFigure, drawPic, lerp, sprite, startTheme, tone, PLAYER_COLORS } from '../../../kit/index.js';

const TAU = Math.PI * 2, POST = 0.035;
export const FOOT = 0.93, HORIZON = 0.615, BAR = 0.155, POST_X = 0.04;      /* the goal line, the horizon and the bar (shares of H), a post from the edge (share of W) */
export const FAR = 3.2;                                          /* how much further off Cubo is than the goal line */
export const FLAGS = 5, LIT = ['touch.cherry', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'thing.orange'];

/* a place on the pitch in the picture: x (px) as it is on the goal line, up (px) off the grass there, z how many times further than the goal line */
export const spotAt = (W, H, x, up, z) => ({ x: W / 2 + (x - W / 2) / z, y: H * (HORIZON + (FOOT - HORIZON) / z) - up / z });
/* where Cubo standing at x (share of W) is, as x on the goal line */
export const kickerX = (W, x) => W / 2 + (x - 0.5) * W * FAR;

const shadow = (c, x, y, w, a = 0.24) => { c.fillStyle = alpha('shade.shadow', a); c.beginPath(); c.ellipse(x, y, w, w * 0.2, 0, 0, TAU); c.fill(); };

const bg = startTheme('spring', 'side');
function scene(c, W, H, t){
  if (!bg.draw(c, W, H, { t })){ c.fillStyle = color('sky.clear'); c.fillRect(0, 0, W, H); c.fillStyle = color('meadow.fresh'); c.fillRect(0, H * HORIZON, W, H); }
  const at = (x, z) => { const p = spotAt(W, H, W / 2 + (x - 0.5) * W, 0, z); return [p.x, p.y]; };
  /* mown stripes, then the chalk: the goal line and the box */
  for (let z = 1; z < 3; z *= 1.5){ c.fillStyle = alpha('meadow.sunlit', 0.16); c.beginPath(); [[-9, z], [10, z], [10, z * 1.22], [-9, z * 1.22]].forEach(p => c.lineTo(...at(...p))); c.fill(); }
  c.strokeStyle = alpha('earth.snow', 0.85); c.lineJoin = 'round'; c.lineWidth = H * 0.009;
  c.beginPath(); c.moveTo(0, FOOT * H); c.lineTo(W, FOOT * H); c.stroke();
  c.lineWidth = H * 0.006; c.beginPath(); [[-0.35, 1], [-0.35, 2], [1.35, 2], [1.35, 1]].forEach(p => c.lineTo(...at(...p))); c.stroke();
}

/* a ball centred on (x, y): 'ball', the golden one, or the big beach ball. Drawn once, then turned and scaled */
const R = 96;
const soccer = (gold) => sprite('goalie-rush|' + gold, R * 2.4, R * 2.4, (g) => {
  assets.draw(g, 'soccerball', R * 1.2, R * 1.2, R * 2 / 0.89);
  if (gold){ g.globalCompositeOperation = 'source-atop'; g.fillStyle = alpha('ui.gold', 0.62); g.fillRect(0, 0, R * 3, R * 3); }
});
function ball(c, x, y, r, kind = 'ball', rot = 0, a = 1){
  c.save(); c.globalAlpha *= a; c.translate(x, y);
  if (kind === 'gold'){ const g = c.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.9); g.addColorStop(0, alpha('sky.sunGlow', 0.75)); g.addColorStop(1, alpha('sky.sunGlow', 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.9, 0, TAU); c.fill(); }
  c.rotate(rot);
  const im = kind === 'beach' ? null : soccer(kind === 'gold');
  if (im) c.drawImage(im, -r * 1.2, -r * 1.2, r * 2.4, r * 2.4); else drawPic(c, 'toy-ball', 0, 0, r * 2);
  c.restore();
}
const ballShadow = (c, W, H, x, z, r) => { const p = spotAt(W, H, x, 0, z); shadow(c, p.x, p.y, r * 0.9 / z, 0.2); };

/* where a ball is going to arrive: a ring in the child's colour that closes on it (k 0..1) */
export function ring(c, x, y, r, k, col){
  c.save(); c.globalAlpha *= 0.3 + 0.7 * k; c.beginPath(); c.arc(x, y, r * lerp(1.8, 1.1, k), 0, TAU);
  for (const [w, st] of [[0.3, color('earth.snow')], [0.17, col]]){ c.lineWidth = r * w; c.strokeStyle = st; c.stroke(); }
  c.restore();
}

/* a goalie glove in the child's colour, the back of the hand to us, fingers up: r half its width, side -1 left, 1 right; see-through (a), so the ball shows behind it. Drawn once, whole */
const G = 100;
const gloveOf = (col) => sprite('goalie-rush|glove|' + col, G * 3.2, G * 3.6, (g) => {
  g.translate(G * 1.6, G * 2); g.lineJoin = 'round'; g.lineWidth = G * 0.12; g.strokeStyle = color('shade.ink');
  const blob = (x, y, w, h, rot) => { g.fillStyle = col; g.beginPath(); g.ellipse(x * G, y * G, w * G, h * G, rot, 0, TAU); g.fill(); g.stroke(); };
  blob(-1.02, -0.05, 0.27, 0.56, -0.6);                                          /* (the thumb: this is the right hand's glove, seen from behind) */
  for (const [x, y, h, rot] of [[-0.63, -0.95, 0.62, -0.14], [-0.2, -1.12, 0.7, -0.04], [0.24, -1.06, 0.68, 0.06], [0.65, -0.85, 0.56, 0.18]]) blob(x, y, 0.25, h, rot);
  g.fillStyle = col; g.beginPath(); g.roundRect(-G * 0.88, -G * 0.75, G * 1.76, G * 1.6, G * 0.45); g.fill(); g.stroke();
  g.fillStyle = alpha('earth.snow', 0.55); g.beginPath(); g.roundRect(-G * 0.5, -G * 0.42, G, G * 0.62, G * 0.24); g.fill();
  g.fillStyle = color('earth.snow'); g.beginPath(); g.roundRect(-G * 0.72, G * 0.7, G * 1.44, G * 0.6, G * 0.2); g.fill(); g.stroke();
});
function glove(c, x, y, r, col, side, { rot = 0, pop = 0, a = 0.62 } = {}){
  const im = gloveOf(col), k = r / G * (1 + pop * 0.3); if (!im) return;
  c.save(); c.globalAlpha *= lerp(a, 0.95, pop); c.translate(x, y); c.rotate(rot); c.scale(side * k, k); c.drawImage(im, -G * 1.6, -G * 2); c.restore();
}

/* the goal we look out of, in front of everything: posts, bar (under the shell's faces and clock), and the net down each side; shake: how hard a ball that went by just hit it */
function goal(c, W, H, t, shake = 0){
  const w = POST * H, x0 = W * POST_X, top = H * BAR, wob = Math.sin(t * 40) * shake * H * 0.008;
  c.strokeStyle = alpha('earth.snow', 0.6); c.lineWidth = H * 0.0028; c.beginPath();
  for (const s of [0, 1]) for (let k = 0; k < 9; k++){
    const X = (u) => (s ? W - u : u), y = lerp(top, H, k / 8);
    c.moveTo(X(0), y + H * 0.05 + wob * (k % 2 ? 1 : -1)); c.lineTo(X(x0), y);
    if (k < 4){ c.moveTo(X(x0 * k / 4), top); c.lineTo(X(x0 * k / 4 + wob), H); }
  }
  c.stroke();
  const bar = (width, col) => { c.strokeStyle = col; c.lineWidth = width; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, H * (FOOT + 0.02)); c.lineTo(x0, top); c.lineTo(W - x0, top); c.lineTo(W - x0, H * (FOOT + 0.02)); c.stroke(); };
  bar(w + H * 0.003, alpha('shade.shadow', 0.35)); bar(w, tone('earth.snow', 'shade')); c.save(); c.translate(-w * 0.12, -w * 0.12); bar(w * 0.62, color('earth.snow')); c.restore();
}

/* the five flags along the bar: grey until lit; ages: how long each lit one has been (s) */
function flags(c, W, H, ages, t){
  const y = H * 0.18, w = H * 0.05, gap = H * 0.085;
  c.lineJoin = 'round'; c.lineWidth = H * 0.004; c.strokeStyle = color('shade.ink');
  for (let k = 0; k < FLAGS; k++){
    const on = k < ages.length, s = on ? 1.15 + 0.7 * Math.max(0, 1 - ages[k] / 0.5) : 1, x = W / 2 + (k - (FLAGS - 1) / 2) * gap, sway = Math.sin(t * 2 + k) * w * 0.12;
    c.fillStyle = on ? color(LIT[k]) : alpha('earth.snow', 0.6);
    c.beginPath(); c.moveTo(x - w * s / 2, y); c.lineTo(x + w * s / 2, y); c.lineTo(x + sway, y + w * 1.25 * s); c.closePath(); c.fill(); c.stroke();
  }
}

/* the whole flat picture, from what the game shows (as view3d.js) */
export function flat(c, W, H, { t, cubo, balls, kids, lit, shake }){
  scene(c, W, H, t);
  const p = spotAt(W, H, kickerX(W, cubo.x), 0, FAR), draw = ({ x, up, r, z, kind, turn, a }) => { const q = spotAt(W, H, x, up, z); ball(c, q.x, q.y, r / z, kind, turn, a); };
  shadow(c, p.x, p.y, H * 0.08); cuboFigure(c, p.x, p.y, H * 0.23, cubo.joy ? 'dance' : cubo.run ? 'run' : 'stand', t, null, { colour: CUBO_PLAYS.colour });
  if (cubo.ball) draw(cubo.ball);
  for (const b of balls) ballShadow(c, W, H, b.x, b.z, b.r);
  balls.filter(b => b.z >= 1).forEach(draw);
  for (const k of kids) for (const h of k?.hands || []) glove(c, h.x, h.y, k.size, k.col, h.side, h);
  balls.filter(b => b.z < 1).forEach(draw);
  goal(c, W, H, t, shake); flags(c, W, H, lit, t);
}
