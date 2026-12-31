/* The art of Rocket Race (look stills: docs/rocket-race/mock/): new flat art in the house style, soft and clean, as the beach of Keep It Up (beach.js).
   One base colour per object, shade and light by rule (color(name, 'shade' | 'light'), tone(hex, ...) for a player's colour), a thin ink edge only on the
   rockets and the things a player touches or wins (the rocket, the flag), never on scenery (sky, hills, clouds, planet, moon). Palette by name only.
   Player colours (0078) are on the rockets, flags and score pills and nowhere else: fireworks and confetti use the object colours (thing.orange, thing.teal,
   white) and the palette's gold and pink. Scenery is calmer, lighter and less vivid than every player colour (0069).
   Each drawer paints one thing, centred or based on (x, y), with a size s; the big static skies are baked once per size (docs/draw-speed.md).
   Nothing here knows about the game: the covers and any game can call these. */
import { color, alpha, tone } from './index.js';
import { clamp } from '../math.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const edge = (c, w) => { c.strokeStyle = INK(); c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };
/* ---------- the rocket ----------
   (x, y) the middle of the body, s its height (nose to nozzle is 0.8 s; the flame hangs below). `tint` is the player's colour (a hex from PLAYER_COLORS).
   flame 0..1: how big the fire is (0 = engine off); t: seconds, for the flicker. tilt: radians (a wobble). One shape for every player. */
export function rocket(c, x, y, s, tint, { flame = 0, t = 0, tilt = 0, heat = 0 } = {}){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
  const lw = 0.014, shade = tone(tint, 'shade'), light = tone(tint, 'light');
  if (flame > 0) rocketFlame(c, 0, 0.3, flame, t, heat);
  /* the fins, behind the body, a touch in shade */
  for (const d of [-1, 1]){
    c.beginPath(); c.moveTo(d * 0.13, -0.06); c.quadraticCurveTo(d * 0.3, 0.06, d * 0.33, 0.33);
    c.quadraticCurveTo(d * 0.32, 0.38, d * 0.26, 0.35); c.quadraticCurveTo(d * 0.18, 0.3, d * 0.1, 0.28); c.closePath();
    c.fillStyle = shade; c.fill(); edge(c, lw);
  }
  /* the nozzle */
  c.beginPath(); c.moveTo(-0.075, 0.28); c.lineTo(0.075, 0.28); c.lineTo(0.095, 0.345); c.quadraticCurveTo(0, 0.37, -0.095, 0.345); c.closePath();
  c.fillStyle = color('shade.mid'); c.fill();
  if (heat > 0.02){ c.fillStyle = alpha('fav.red', Math.min(1, heat * 1.1)); c.fill(); c.fillStyle = alpha('ui.gold', clamp((heat - 0.55) / 0.45, 0, 1) * 0.55); c.fill(); }   /* red-hot: the nozzle glows (engine heat, never a player colour) */
  edge(c, lw);
  if (heat > 0.02) heatGlow(c, heat, t);
  /* the body: a round nose, soft sides, a flat base with round corners */
  const body = () => { c.beginPath(); c.moveTo(0, -0.5); c.bezierCurveTo(0.17, -0.38, 0.215, -0.12, 0.19, 0.19); c.quadraticCurveTo(0.185, 0.3, 0.1, 0.3);
    c.lineTo(-0.1, 0.3); c.quadraticCurveTo(-0.185, 0.3, -0.19, 0.19); c.bezierCurveTo(-0.215, -0.12, -0.17, -0.38, 0, -0.5); c.closePath(); };
  body(); c.fillStyle = tint; c.fill();
  c.save(); body(); c.clip();
  c.fillStyle = light; c.beginPath(); c.rect(-0.3, -0.6, 0.6, 0.27); c.fill();                                   /* a light nose cap */
  c.fillStyle = alpha('shade.shadow', 0.14); c.beginPath(); c.ellipse(0.2, 0.0, 0.1, 0.5, 0, 0, TAU); c.fill();  /* the shade side */
  c.fillStyle = shade; c.fillRect(-0.3, 0.17, 0.6, 0.045);                                                        /* a band above the base */
  if (heat > 0.02){ const hg = c.createLinearGradient(0, 0.3, 0, 0.08); hg.addColorStop(0, alpha('thing.orange', 0.95 * heat)); hg.addColorStop(0.5, alpha('thing.orange', 0.5 * heat)); hg.addColorStop(1, alpha('thing.orange', 0)); c.fillStyle = hg; c.fillRect(-0.3, 0.05, 0.6, 0.26); }   /* the base glows hot */
  c.fillStyle = alpha('earth.snow', 0.5); c.beginPath(); c.ellipse(-0.115, -0.04, 0.03, 0.17, 0.05, 0, TAU); c.fill();   /* the shine */
  c.restore();
  body(); edge(c, lw * 1.3);
  /* the round window: a snow ring, soft sky glass, a little shine */
  c.beginPath(); c.arc(0, -0.1, 0.092, 0, TAU); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw);
  c.beginPath(); c.arc(0, -0.1, 0.064, 0, TAU); c.fillStyle = color('sky.mid'); c.fill();
  c.fillStyle = alpha('earth.snow', 0.85); c.beginPath(); c.ellipse(-0.02, -0.12, 0.02, 0.012, -0.7, 0, TAU); c.fill();
  c.restore();
}
/* the fire under a rocket: a teardrop of orange, gold inside, white at the heart. (x, y) the nozzle, in the rocket's own units when called from rocket() */
export function rocketFlame(c, x, y, k, t = 0, heat = 0){
  const f = 1 + 0.07 * Math.sin(t * 31) + 0.04 * Math.sin(t * 17 + 1), len = (0.07 + 0.78 * clamp(k, 0, 1)) * f, wid = 0.075 + 0.06 * clamp(k, 0, 1);
  const drop = (l, w, col) => { c.beginPath(); c.moveTo(x - w, y); c.bezierCurveTo(x - w * 1.05, y + l * 0.45, x - w * 0.35, y + l * 0.8, x, y + l);
    c.bezierCurveTo(x + w * 0.35, y + l * 0.8, x + w * 1.05, y + l * 0.45, x + w, y); c.closePath(); c.fillStyle = col; c.fill(); };
  if (heat > 0.02) drop(len * (1 + 0.12 * heat), wid * (1 + 0.15 * heat), alpha('fav.red', 0.55 + 0.4 * heat));        /* a hotter flame: a red edge round the orange */
  drop(len, wid, color('thing.orange')); drop(len * 0.72, wid * 0.7, color('ui.gold')); drop(len * 0.4, wid * 0.4, color('earth.snow'));
}
/* The glow of a hot engine, in the rocket's own units (the nozzle is at (0, 0.3)): a small soft ball of red-hot light that flickers, under the body (drawn before it, so only
   the part below shows) and round the nozzle. heat 0..1. Cheap: one small radial gradient. */
export function heatGlow(c, heat, t = 0){
  const r = (0.3 + 0.36 * heat) * (1 + 0.06 * Math.sin(t * 23)), g = c.createRadialGradient(0, 0.4, 0, 0, 0.4, r);
  g.addColorStop(0, alpha('ui.gold', 0.95 * heat)); g.addColorStop(0.3, alpha('fav.red', 0.85 * heat)); g.addColorStop(0.65, alpha('fav.red', 0.35 * heat)); g.addColorStop(1, alpha('fav.red', 0));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0.4, r, 0, TAU); c.fill();
}
/* a firework burst: spokes with round tips, soft, in the object colours (never a player's colour). (x, y) the middle, r its reach, k 0..1 how far it has grown */
export const FIREWORK_COLORS = ['thing.orange', 'thing.teal', 'earth.snow', 'ui.gold', 'ui.go'];
export function firework(c, x, y, r, name = 'ui.gold', k = 0.7){
  const R = r * (0.35 + 0.65 * clamp(k, 0, 1)), a = 1 - Math.max(0, k - 0.65) / 0.35, n = 14;
  c.save(); c.translate(x, y); c.lineCap = 'round'; c.globalAlpha = clamp(a, 0, 1);
  c.fillStyle = alpha(name, 0.18); c.beginPath(); c.arc(0, 0, R * 0.55, 0, TAU); c.fill();
  for (let i = 0; i < n; i++){
    const an = i * TAU / n + 0.2, r0 = R * 0.38, r1 = R * (i % 2 ? 0.8 : 1);
    c.strokeStyle = color(name); c.lineWidth = Math.max(2, r * 0.05); c.beginPath(); c.moveTo(Math.cos(an) * r0, Math.sin(an) * r0); c.lineTo(Math.cos(an) * r1 * 0.92, Math.sin(an) * r1 * 0.92); c.stroke();
    c.fillStyle = color(name, 'light'); c.beginPath(); c.arc(Math.cos(an) * r1, Math.sin(an) * r1, Math.max(2.5, r * 0.055), 0, TAU); c.fill();
  }
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, r * 0.05, 0, TAU); c.fill();
  c.restore();
}

/* ---------- the sky, by height ----------
   rocketSky(c, W, H, band): one of 'pad' (the grassy hill and the launch pad), 'sky' (blue sky and clouds), 'high' (high sky: thin cloud only; the game flies the birds and plane past),
   'space' (stars and nebula; the game flies the planet and satellite past), 'moon' (the moon close up). Each is baked once per size and copied. */
export const BANDS = ['pad', 'sky', 'high', 'space', 'moon'];
/* a small bird, wings up in a soft V (scenery: a thin stroke, no edge) */
export function bird(c, x, y, s, ph = 0){
  const f = Math.sin(ph) * 0.25; c.save(); c.translate(x, y); c.strokeStyle = color('shade.mid'); c.lineWidth = Math.max(2, s * 0.14); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-s, -s * (0.35 + f)); c.quadraticCurveTo(-s * 0.45, -s * 0.15, 0, 0); c.quadraticCurveTo(s * 0.45, -s * 0.15, s, -s * (0.35 - f)); c.stroke(); c.restore();
}
/* a small plane in the high sky, white with pale blue-grey wing and a soft trail behind it */
export function plane(c, x, y, s, tilt = 0){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
  c.strokeStyle = alpha('earth.snow', 0.55); c.lineWidth = 0.035; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.45, 0.01); c.lineTo(-1.6, 0.04); c.stroke();
  const wing = (far) => { c.beginPath(); c.moveTo(-0.05, far ? -0.03 : 0.02); c.lineTo(-0.2, far ? -0.22 : 0.24); c.lineTo(-0.1, far ? -0.22 : 0.24); c.lineTo(0.15, far ? -0.03 : 0.02); c.closePath(); c.fillStyle = far ? color('beach.gull') : color('beach.gull', 'light'); c.fill(); };
  wing(true);
  c.beginPath(); c.moveTo(0.45, 0); c.quadraticCurveTo(0.42, -0.07, 0.25, -0.075); c.lineTo(-0.35, -0.06); c.lineTo(-0.47, -0.17); c.lineTo(-0.38, -0.17); c.lineTo(-0.3, 0.0); c.lineTo(-0.3, 0.04); c.lineTo(0.25, 0.07); c.quadraticCurveTo(0.42, 0.07, 0.45, 0); c.closePath();
  c.fillStyle = color('earth.snow'); c.fill();
  c.fillStyle = color('beach.gull'); for (let i = 0; i < 4; i++){ c.beginPath(); c.roundRect(-0.12 + i * 0.1, -0.04, 0.045, 0.04, 0.012); c.fill(); }
  wing(false);
  c.restore();
}
/* ---------- the world: ONE tall sky the camera climbs through ----------
   Heights are in SCREENS, up from the bottom of the launch pad: the pad scene fills 0 to 1, then clouds, high sky and space follow, up to WORLD.top.
   `scroll` is the camera's height (the bottom of the picture); the screen shows scroll to scroll + 1. Nothing is cross-faded: the sky is one gradient
   that changes colour with height, and the things in it (clouds, stars, the Earth, the pad, the moon's ground) each slide down the screen as the camera
   climbs, the nearer ones faster than the far ones (parallax). */
/* end: where the camera stops at the landing (deep space, the Earth above the ground); top: the highest thing placed */
export const WORLD = { pad: 1, end: 11.4, top: 12.4 };
