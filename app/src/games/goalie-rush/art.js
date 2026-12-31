/* Goalie Rush's picture: a place on the road (campaign.js) as a football pitch, first person: we stand in the goal. Three animals far off kick, the balls grow as they come, and each
   child has a pair of see-through goalie gloves in their colour. Painted and library pieces throughout; only the pitch's chalk, the goal's frame and net, and the gloves are drawn here. */
import { alpha, assets, bearCrown, clamp, color, drawPic, lerp, sprite, startTheme, tone, PLAYER_COLORS } from '../../../kit/index.js';
import { FLAGS, MATCHES, PLACES } from './campaign.js';

const TAU = Math.PI * 2;
export const FOOT = 0.93;                                       /* the goal line (share of H) */
export const FAR = 6;                                           /* how much further off the kickers are than the goal line */
export const KICKERS = [0.27, 0.5, 0.73];                       /* where the kickers stand (shares of W) */
const HORIZON = 0.615, POST = 0.035;

/* a place on the pitch in the picture: x (px) as it is on the goal line, up (px) off the grass there, z how many times further than the goal line */
export const spotAt = (W, H, x, up, z) => ({ x: W / 2 + (x - W / 2) / z, y: H * (HORIZON + (FOOT - HORIZON) / z) - up / z });
/* where a kicker standing at x (share of W) is, as x on the goal line */
export const kickerX = (W, x) => W / 2 + (x - 0.5) * W * FAR;

const shadow = (c, x, y, w, a = 0.24) => { c.fillStyle = alpha('shade.shadow', a); c.beginPath(); c.ellipse(x, y, w, w * 0.2, 0, 0, TAU); c.fill(); };

const themes = {}, themeOf = (place) => themes[place.theme] ||= startTheme(place.theme, 'side');
export function scene(c, W, H, t, place = PLACES[0]){
  if (!themeOf(place).draw(c, W, H, { t })){ c.fillStyle = color('sky.clear'); c.fillRect(0, 0, W, H); c.fillStyle = color(place.col); c.fillRect(0, H * HORIZON, W, H); }
  const at = (x, z) => { const p = spotAt(W, H, W / 2 + (x - 0.5) * W, 0, z); return [p.x, p.y]; };
  /* mown stripes, then the chalk: the goal line and the box */
  for (let z = 1; z < 5; z *= 1.5){ c.fillStyle = alpha(place.ground, 0.16); c.beginPath(); [[-9, z], [10, z], [10, z * 1.22], [-9, z * 1.22]].forEach(p => c.lineTo(...at(...p))); c.fill(); }
  c.strokeStyle = alpha('earth.snow', 0.85); c.lineJoin = 'round'; c.lineWidth = H * 0.009;
  c.beginPath(); c.moveTo(0, FOOT * H); c.lineTo(W, FOOT * H); c.stroke();
  c.lineWidth = H * 0.006; c.beginPath(); [[-0.35, 1], [-0.35, 2.6], [1.35, 2.6], [1.35, 1]].forEach(p => c.lineTo(...at(...p))); c.stroke();
}

/* one of the place's kickers: since its last kick and until its next (s); its ball waits at its feet until then. A captain is bigger, with a crown and a giant ball */
export function kicker(c, W, H, x, since, until, t, place = PLACES[0], captain = false){
  const p = spotAt(W, H, kickerX(W, x), 0, FAR), s = H * 0.28 * place.size * (captain ? 1.4 : 1), back = clamp(1 - until / 0.35, 0, 1), swing = clamp(1 - since / 0.3, 0, 1), hop = Math.sin(swing * Math.PI) * s * 0.14 + Math.abs(Math.sin(t * 3 + x * 9)) * s * 0.02;
  shadow(c, p.x, p.y, s * 0.3);
  c.save(); c.translate(p.x, p.y - hop); c.rotate((x > 0.5 ? 1 : -1) * (0.2 * back - 0.24 * Math.sin(swing * Math.PI)));
  drawPic(c, place.pic, 0, -s / 2, s);
  if (captain) bearCrown(c, place.crown[0] * s, (place.crown[1] - 1) * s, s * 0.8);
  c.restore();
  if (since > 0.35 || since < 0) ball(c, p.x, p.y + H * 0.005, H * 0.034, 'ball', 0);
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
export function glove(c, x, y, r, col, side, { rot = 0, pop = 0, a = 0.62 } = {}){
  const im = gloveOf(col), k = r / G * (1 + pop * 0.3); if (!im) return;
  c.save(); c.globalAlpha *= lerp(a, 0.95, pop); c.translate(x, y); c.rotate(rot); c.scale(side * k, k); c.drawImage(im, -G * 1.6, -G * 2); c.restore();
}

/* the goal we look out of, in front of everything: posts, bar (under the shell's faces and clock), and the net down each side; shake: how hard a ball that went by just hit it */
export function goal(c, W, H, t, shake = 0){
  const w = POST * H, x0 = W * 0.04, top = H * 0.155, wob = Math.sin(t * 40) * shake * H * 0.008;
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

/* a bluebird flies across the pitch (u 0..1) */
export const bird = (c, W, H, u, place) => themeOf(place).place(c, 'bird', W * (u * 1.3 - 0.15), H * (0.3 + Math.sin(u * 14) * 0.025), H * 0.09);

/* the five flags along the bar: grey until lit; ages: how long each lit one has been (s) */
const LIT = ['touch.cherry', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'thing.orange'];
export function flags(c, W, H, ages, t){
  const y = H * 0.18, w = H * 0.05, gap = H * 0.085;
  c.lineJoin = 'round'; c.lineWidth = H * 0.004; c.strokeStyle = color('shade.ink');
  for (let k = 0; k < FLAGS; k++){
    const on = k < ages.length, s = on ? 1.15 + 0.7 * Math.max(0, 1 - ages[k] / 0.5) : 1, x = W / 2 + (k - (FLAGS - 1) / 2) * gap, sway = Math.sin(t * 2 + k) * w * 0.12;
    c.fillStyle = on ? color(LIT[k]) : alpha('earth.snow', 0.6);
    c.beginPath(); c.moveTo(x - w * s / 2, y); c.lineTo(x + w * s / 2, y); c.lineTo(x + sway, y + w * 1.25 * s); c.closePath(); c.fill(); c.stroke();
  }
}

/* the road after a win: the five places with their matches between them, and the ball hopping from this match to the next (u 0..1); a: how far it has faded in */
export function road(c, W, H, { at, step }, u, a){
  const spot = (n) => { const p = n / MATCHES; return [W * (0.14 + 0.18 * p), H * (0.54 + 0.1 * Math.sin(p * 2.2))]; }, here = at * MATCHES + step, all = PLACES.length * MATCHES;
  c.save(); c.globalAlpha *= a; c.fillStyle = alpha('shade.ink', 0.55); c.fillRect(0, 0, W, H);
  c.lineCap = c.lineJoin = 'round'; c.lineWidth = H * 0.03; c.strokeStyle = color('earth.snow');
  c.beginPath(); for (let n = 0; n < all; n++) c.lineTo(...spot(n)); c.stroke();
  for (let n = 0; n < all; n++) if (n % MATCHES){ c.fillStyle = color(n <= here ? 'ui.gold' : 'sky.mid'); c.beginPath(); c.arc(...spot(n), H * 0.024, 0, TAU); c.fill(); }
  PLACES.forEach((p, k) => {
    const [x, y] = spot(k * MATCHES), r = H * 0.085;
    c.fillStyle = color(p.col); c.strokeStyle = color(k * MATCHES <= here ? 'ui.gold' : 'earth.snow'); c.lineWidth = H * 0.012; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
    drawPic(c, p.pic, x, y, r * 1.5 * Math.min(1, p.size + 0.1));
  });
  const [x0, y0] = spot(here), [x1, y1] = spot((here + 1) % all), up = H * 0.12;
  ball(c, lerp(x0, x1, u), lerp(y0, y1, u) - up - Math.abs(Math.sin(u * Math.PI * 3)) * H * 0.07, H * 0.04, 'ball', u * 9);
  c.restore();
}

/* the cover: a squirrel has just kicked, and two gloves are on the ball */
export function cover(c, W, H){
  const col = PLAYER_COLORS[0];
  scene(c, W, H, 0);
  for (const d of [-1, 1]){ shadow(c, W / 2 + d * H * 0.34, H * 0.7, H * 0.09); drawPic(c, PLACES[0].pic, W / 2 + d * H * 0.38, H * 0.56, H * 0.27, { flip: d < 0 }); }
  ball(c, W / 2, H * 0.55, H * 0.2, 'ball', 0.3);
  for (const d of [-1, 1]) glove(c, W / 2 + d * H * 0.24, H * 0.72, H * 0.14, col, d, { rot: d * -0.25, a: 0.85 });
}
