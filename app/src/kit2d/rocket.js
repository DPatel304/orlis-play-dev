/* The art of Rocket Race (look stills: docs/rocket-race/mock/): new flat art in the house style, soft and clean, as the beach of Keep It Up (beach.js).
   One base colour per object, shade and light by rule (color(name, 'shade' | 'light'), tone(hex, ...) for a player's colour), a thin ink edge only on the
   rockets and the things a player touches or wins (the rocket, the flag), never on scenery (sky, hills, clouds, planet, moon). Palette by name only.
   Player colours (0078) are on the rockets, flags and score pills and nowhere else: fireworks and confetti use the object colours (thing.orange, thing.teal,
   white) and the palette's gold and pink. Scenery is calmer, lighter and less vivid than every player colour (0069).
   Each drawer paints one thing, centred or based on (x, y), with a size s; the big static skies are baked once per size (docs/draw-speed.md).
   Nothing here knows about the game: a mock-up (app/tools/rocket-race-mock.html) calls these, and the real game can later. */
import { color, alpha, tone, sprite } from './index.js';
import { assets as library } from '../games/assets/index.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const edge = (c, w) => { c.strokeStyle = INK(); c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };
/* the same small seeded generator every time, so a baked sky is the same picture on every run */
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const vgrad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([k, col]) => g.addColorStop(k, col)); return g; };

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
/* Steam from a hot engine: round white puffs that rise from the base up each side of the rocket, more and bigger the hotter it is. (x, y) the rocket's middle, s its height,
   heat 0..1, t seconds, seed so each rocket's puffs differ. */
export function engineSteam(c, x, y, s, heat, t, seed = 1){
  if (heat < 0.04) return;
  const n = 2 + Math.round(5 * heat), r = rng(seed * 7 + 3); c.save();
  for (let i = 0; i < n; i++){
    const u = (t * (0.55 + 0.5 * heat) + i / n + r() * 0.3) % 1, d = i % 2 ? 1 : -1, w = r();
    const px = x + d * s * (0.2 + 0.28 * u + 0.05 * w), py = y + s * (0.3 - 0.85 * u), pr = s * (0.045 + 0.1 * u) * (0.8 + 0.5 * heat), a = Math.min(1, heat * 1.5) * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.05));
    c.fillStyle = alpha('shade.light', 0.35 * a); c.beginPath(); c.arc(px + pr * 0.15, py + pr * 0.3, pr, 0, TAU); c.fill();
    c.fillStyle = alpha('earth.snow', 0.92 * a); c.beginPath(); c.arc(px, py, pr, 0, TAU); c.arc(px - d * pr * 0.8, py + pr * 0.25, pr * 0.65, 0, TAU); c.fill();
  }
  if (heat > 0.45){      /* sparks of heat flick out round the nozzle */
    for (let i = 0; i < 5; i++){
      const u = (t * 1.7 + i * 0.21 + r() * 0.2) % 1, d = (i % 2 ? 1 : -1), px = x + d * s * (0.12 + 0.3 * u), py = y + s * (0.36 - 0.1 * u + 0.5 * u * u);
      c.fillStyle = alpha(i % 2 ? 'ui.gold' : 'thing.orange', (1 - u) * Math.min(1, (heat - 0.35) * 2)); c.beginPath(); c.arc(px, py, s * 0.022 * (1 - 0.5 * u), 0, TAU); c.fill();
    }
  }
  c.restore();
}
/* The cool-down puff and shimmer: k 0..1 over the moment an engine cools: a ring of big soft steam puffs bursts out round the nozzle, and a few little snowflakes
   twinkle up and fade (cool light blue, not a player colour's blue: pale). (x, y) the rocket's middle, s its height. */
export function coolPuff(c, x, y, s, k){
  if (k <= 0 || k >= 1) return;
  const e = 1 - Math.pow(1 - k, 2), a = 1 - Math.pow(k, 3); c.save();
  for (let i = 0; i < 8; i++){
    const ang = Math.PI * (0.02 + 0.96 * i / 7), d = s * (0.12 + 0.55 * e), px = x + Math.cos(ang) * d * 1.25, py = y + s * 0.36 - Math.sin(ang) * d * 0.75 + s * 0.1 * (i % 2), pr = s * (0.11 + 0.1 * e);
    c.fillStyle = alpha('shade.light', 0.3 * a); c.beginPath(); c.arc(px + pr * 0.15, py + pr * 0.3, pr, 0, TAU); c.fill();
    c.fillStyle = alpha('earth.snow', 0.97 * a); c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
  }
  for (let i = 0; i < 4; i++){
    const ang = [-0.7, 0.35, 1.0, -0.2][i], d = s * (0.3 + 0.1 * i), u = clamp(k * 1.25 - i * 0.07, 0, 1);
    if (u <= 0 || u >= 1) continue;
    c.globalAlpha = Math.sin(Math.PI * u); library.draw(c, 'snowflake', x + Math.sin(ang) * d * 1.2, y + s * 0.25 - u * s * 0.5 - Math.cos(ang) * d * 0.3, s * (0.26 - 0.03 * i), { color: color('earth.snow') });
  }
  c.restore();
}
/* soft smoke puffs: a trail hanging below a rocket (x, y is the nozzle; s the rocket's height; n puffs; len how far down, in rocket heights). Calm white-lilac, no edge */
export function smokeTrail(c, x, y, s, n = 6, len = 1.6, seed = 1){
  const r = rng(seed); c.save();
  for (let i = 0; i < n; i++){
    const k = (i + 0.6) / n, py = y + s * (0.3 + k * len), px = x + s * (Math.sin(k * 5 + seed) * 0.05 + (r() - 0.5) * 0.06), pr = s * (0.1 + 0.2 * k) * (0.85 + r() * 0.3);
    c.fillStyle = alpha('earth.snow', 0.85 - 0.6 * k); c.beginPath();
    for (const [dx, dy, q] of [[0, 0, 1], [-0.7, 0.25, 0.7], [0.7, 0.2, 0.65]]){ c.moveTo(px + dx * pr + pr * q, py + dy * pr); c.arc(px + dx * pr, py + dy * pr, pr * q, 0, TAU); }
    c.fill();
    c.fillStyle = alpha('shade.light', 0.28 * (1 - k)); c.beginPath(); c.arc(px + pr * 0.15, py + pr * 0.35, pr * 0.7, 0, TAU); c.fill();
  }
  c.restore();
}
/* the funny sputter: a few round puffs and soot dots pop out beside the engine and the rocket's wobble marks shake round it (nothing is lost; it is just funny).
   (x, y) the rocket's middle, s its height, k 0..1 how far into the sputter */
export function sputter(c, x, y, s, k = 0.5){
  c.save(); c.translate(x, y);
  const puffs = [[-0.2, 0.42, 0.08], [0.18, 0.46, 0.1], [-0.05, 0.56, 0.07], [0.3, 0.34, 0.05]];
  puffs.forEach(([px, py, pr], i) => {
    const g = clamp(k * 1.6 - i * 0.12, 0, 1), a = 1 - Math.max(0, k - 0.6) / 0.4;
    c.fillStyle = alpha('shade.light', 0.8 * a); c.beginPath(); c.arc(px * s * (1 + g * 0.5), py * s + g * s * 0.08, pr * s * (0.4 + g), 0, TAU); c.fill();
    c.fillStyle = alpha('earth.snow', 0.6 * a); c.beginPath(); c.arc(px * s * (1 + g * 0.5) - pr * s * 0.2, py * s + g * s * 0.08 - pr * s * 0.2, pr * s * (0.25 + g * 0.5), 0, TAU); c.fill();
  });
  /* tiny soot dots and two little "wobble" arcs either side */
  c.fillStyle = alpha('shade.mid', 0.6); [[-0.3, 0.3, 0.014], [0.12, 0.62, 0.012], [0.36, 0.5, 0.015], [-0.12, 0.7, 0.01]].forEach(([px, py, pr]) => { c.beginPath(); c.arc(px * s, py * s, pr * s, 0, TAU); c.fill(); });
  c.strokeStyle = alpha('shade.mid', 0.75); c.lineWidth = s * 0.018; c.lineCap = 'round';
  for (const d of [-1, 1]) for (let i = 0; i < 2; i++){ c.beginPath(); c.arc(0, -0.05 * s, s * (0.36 + i * 0.07), d > 0 ? -0.5 : Math.PI - 0.5 + 0.0, d > 0 ? 0.5 : Math.PI + 0.5); c.stroke(); }
  c.restore();
}
/* a flag on a pole, planted at (x, y) (the foot), s the pole's height, in a player's colour; flutter -1..1 bends the tip */
export function flagPole(c, x, y, s, tint, flutter = 0.3){
  c.save(); c.translate(x, y); c.scale(s, s); const lw = 0.012;
  c.fillStyle = alpha('shade.shadow', 0.14); c.beginPath(); c.ellipse(0.03, 0, 0.12, 0.016, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -1); c.strokeStyle = color('earth.snow'); c.lineWidth = 0.03; c.lineCap = 'round'; c.stroke();
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -1); c.lineWidth = 0.012; c.strokeStyle = color('shade.mid'); c.stroke();
  c.beginPath(); c.moveTo(0.012, -0.98); c.quadraticCurveTo(0.2, -0.99 + 0.05 * flutter, 0.4, -0.93 + 0.08 * flutter); c.quadraticCurveTo(0.3, -0.84, 0.4, -0.74 - 0.04 * flutter);
  c.quadraticCurveTo(0.2, -0.78 + 0.03 * flutter, 0.012, -0.72); c.closePath(); c.fillStyle = tint; c.fill(); edge(c, lw);
  c.fillStyle = alpha('earth.snow', 0.45); c.beginPath(); c.ellipse(0.1, -0.9, 0.07, 0.02, 0.05, 0, TAU); c.fill();
  c.beginPath(); c.arc(0, -1.005, 0.022, 0, TAU); c.fillStyle = color('ui.gold'); c.fill(); edge(c, lw * 0.8);
  c.restore();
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
export function rocketSky(c, W, H, band = 'sky'){
  const key = `rocket|sky|${band}|${W}x${H}`;
  const pic = sprite(key, W, H, (g) => PAINT[band](g, W, H));
  if (pic) c.drawImage(pic, 0, 0, W, H); else PAINT[band](c, W, H);
}
const cloud = (c, x, y, h, k, a = 1) => { c.save(); c.globalAlpha *= a; library.draw(c, 'cloud', x, y, h * k, {}); c.restore(); };
const soft = (c, x, y, r, name, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, alpha(name, a)); g.addColorStop(1, alpha(name, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
const stars = (c, W, H, n, seed, ymax = 1) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++){
    const x = r() * W, y = r() * H * ymax, big = r() < 0.12, sz = (big ? 0.0055 : 0.0022 + r() * 0.0025) * H;
    c.fillStyle = alpha('space.star', big ? 0.95 : 0.55 + r() * 0.4);
    if (big){ c.beginPath(); c.moveTo(x, y - sz * 2.2); c.quadraticCurveTo(x + sz * 0.3, y - sz * 0.3, x + sz * 2.2, y); c.quadraticCurveTo(x + sz * 0.3, y + sz * 0.3, x, y + sz * 2.2); c.quadraticCurveTo(x - sz * 0.3, y + sz * 0.3, x - sz * 2.2, y); c.quadraticCurveTo(x - sz * 0.3, y - sz * 0.3, x, y - sz * 2.2); c.fill(); }
    else { c.beginPath(); c.arc(x, y, sz, 0, TAU); c.fill(); }
  }
};
const hill = (c, W, H, y, amp, ph, name, tn) => {
  c.beginPath(); c.moveTo(0, H);
  for (let i = 0; i <= 48; i++){ const x = W * i / 48; c.lineTo(x, H * y + Math.sin(x / W * TAU * 0.9 + ph) * H * amp + Math.sin(x / W * TAU * 2.1 + ph * 2) * H * amp * 0.35); }
  c.lineTo(W, H); c.closePath(); c.fillStyle = color(name, tn); c.fill();
};

/* the little blue Earth, far away (scenery, so no edge): (ex, ey) its middle, er its radius */
function earthBall(c, ex, ey, er){
    c.fillStyle = color('sky.high'); c.beginPath(); c.arc(ex, ey, er, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(ex, ey, er, 0, TAU); c.clip();
    c.fillStyle = color('meadow.soft'); c.beginPath(); c.ellipse(ex - er * 0.3, ey - er * 0.2, er * 0.4, er * 0.3, 0.5, 0, TAU); c.ellipse(ex + er * 0.35, ey + er * 0.35, er * 0.3, er * 0.2, -0.4, 0, TAU); c.fill();
    c.fillStyle = alpha('earth.snow', 0.7); c.beginPath(); c.ellipse(ex + er * 0.1, ey - er * 0.55, er * 0.5, er * 0.1, 0.1, 0, TAU); c.ellipse(ex - er * 0.2, ey + er * 0.2, er * 0.4, er * 0.08, -0.2, 0, TAU); c.fill();
    c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.arc(ex + er * 0.45, ey + er * 0.15, er * 0.95, 0, TAU); c.rect(ex - er * 2, ey - er * 2, er * 4, er * 4); c.fill('evenodd'); c.restore();

}
/* the moon's ground: a very wide grey-lilac arc across the bottom with craters (transparent above it: the world draws it rising from below) */
function paintGround(c, W, H){
    const cx = W / 2, R = W * 1.25, top = H * 0.8;
    c.fillStyle = color('space.rock', 'light'); c.beginPath(); c.arc(cx, top + R, R + H * 0.012, 0, TAU); c.fill();
    c.fillStyle = color('space.dust'); c.beginPath(); c.arc(cx, top + R, R, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(cx, top + R, R, 0, TAU); c.clip();
    const r = rng(5);
    const crater = (x, y, rx, ry) => { c.fillStyle = alpha('space.rock', 0.5); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); c.fillStyle = alpha('space.shade', 0.28); c.beginPath(); c.ellipse(x + rx * 0.1, y + ry * 0.18, rx * 0.8, ry * 0.7, 0, 0, TAU); c.fill(); c.strokeStyle = alpha('earth.snow', 0.6); c.lineWidth = Math.max(1.5, H * 0.003); c.beginPath(); c.ellipse(x, y, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.9); c.stroke(); };
    crater(W * 0.12, H * 0.92, W * 0.07, H * 0.026); crater(W * 0.34, H * 0.97, W * 0.05, H * 0.018); crater(W * 0.82, H * 0.93, W * 0.08, H * 0.03); crater(W * 0.62, H * 0.985, W * 0.04, H * 0.014);
    crater(W * 0.93, H * 0.84, W * 0.035, H * 0.011); crater(W * 0.05, H * 0.84, W * 0.03, H * 0.01); crater(W * 0.22, H * 0.84, W * 0.025, H * 0.008);
    for (let i = 0; i < 30; i++){ c.fillStyle = alpha('space.rock', 0.35); c.beginPath(); c.arc(r() * W, H * (0.82 + r() * 0.17), H * (0.003 + r() * 0.004), 0, TAU); c.fill(); }
    c.restore();
}

const PAINT = {
  /* the grassy hill and the launch pad: a pale morning sky, far hills, near hill, one long pad with four round marks, and a little gantry tower beside it */
  pad(c, W, H){
    c.fillStyle = vgrad(c, 0, H * 0.7, [[0, color('sky.high')], [0.6, color('sky.low')], [1, color('sky.horizon')]]); c.fillRect(0, 0, W, H);
    library.draw(c, 'sun', W * 0.84, H * 0.17, H * 0.3, { t: 0 });
    cloud(c, W * 0.13, H * 0.2, H, 0.17); cloud(c, W * 0.52, H * 0.12, H, 0.12); cloud(c, W * 0.7, H * 0.36, H, 0.1, 0.9);
    hill(c, W, H, 0.64, 0.03, 0.5, 'meadow.far'); hill(c, W, H, 0.72, 0.035, 2.2, 'meadow.soft');
    hill(c, W, H, 0.82, 0.02, 4.4, 'meadow.grass');
    c.fillStyle = color('meadow.lawn'); c.fillRect(0, H * 0.9, W, H * 0.1 + 2);
    /* flowers: tiny pale dots on the near grass */
    const r = rng(7); for (let i = 0; i < 40; i++){ const x = r() * W, y = H * (0.86 + r() * 0.13); c.fillStyle = alpha(i % 2 ? 'earth.snow' : 'ui.gold', 0.75); c.beginPath(); c.arc(x, y, H * 0.004, 0, TAU); c.fill(); }
    /* the launch pad: a long low slab in pale concrete, with four rings where the rockets stand */
    const px = W * 0.12, pw = W * 0.76, py = H * 0.9;
    c.fillStyle = alpha('shade.shadow', 0.12); c.beginPath(); c.ellipse(W / 2, py + H * 0.055, pw * 0.52, H * 0.016, 0, 0, TAU); c.fill();
    c.fillStyle = color('shade.mid', 'light'); c.beginPath(); c.roundRect(px, py, pw, H * 0.05, H * 0.012); c.fill();
    c.fillStyle = color('shade.light'); c.beginPath(); c.roundRect(px, py - H * 0.016, pw, H * 0.03, H * 0.012); c.fill();
    c.fillStyle = color('earth.snow'); c.fillRect(px + pw * 0.02, py - H * 0.004, pw * 0.96, H * 0.006);
    for (let i = 0; i < 4; i++){ const cx = W * (0.225 + i * 0.185); c.strokeStyle = alpha('earth.snow', 0.9); c.lineWidth = H * 0.006; c.beginPath(); c.ellipse(cx, py - H * 0.004, W * 0.05, H * 0.011, 0, 0, TAU); c.stroke(); }
    /* the little gantry at the far right: a tower with a cross, a red-orange lamp */
    const gx = W * 0.935, gb = py + H * 0.04;
    c.fillStyle = color('shade.light'); c.fillRect(gx - W * 0.012, gb - H * 0.3, W * 0.024, H * 0.3);
    c.strokeStyle = color('shade.mid', 'light'); c.lineWidth = H * 0.004; for (let i = 0; i < 4; i++){ const yy = gb - H * (0.06 + i * 0.065); c.beginPath(); c.moveTo(gx - W * 0.012, yy); c.lineTo(gx + W * 0.012, yy - H * 0.05); c.moveTo(gx + W * 0.012, yy); c.lineTo(gx - W * 0.012, yy - H * 0.05); c.stroke(); }
    c.fillStyle = color('thing.orange', 'light'); c.beginPath(); c.arc(gx, gb - H * 0.31, H * 0.012, 0, TAU); c.fill();
  },
  /* the blue sky with plenty of soft clouds in two depths */
  sky(c, W, H){
    c.fillStyle = vgrad(c, 0, H, [[0, color('sky.high')], [0.55, color('sky.mid')], [1, color('sky.low')]]); c.fillRect(0, 0, W, H);
    const far = [[0.06, 0.18, 0.1], [0.34, 0.1, 0.08], [0.62, 0.22, 0.09], [0.9, 0.12, 0.09], [0.2, 0.52, 0.08], [0.78, 0.46, 0.09], [0.46, 0.7, 0.09], [0.05, 0.86, 0.09], [0.92, 0.82, 0.1]];
    far.forEach(([x, y, k]) => cloud(c, W * x, H * y, H, k, 0.55));
    const near = [[0.12, 0.36, 0.2], [0.7, 0.3, 0.22], [0.4, 0.82, 0.22], [0.97, 0.62, 0.17], [0.55, 0.52, 0.12]];
    near.forEach(([x, y, k]) => cloud(c, W * x, H * y, H, k));
  },
  /* the high sky: deeper, thinner, with streaks of cloud far below, (the birds and the plane are the game's moving visitors) */
  high(c, W, H){
    c.fillStyle = vgrad(c, 0, H, [[0, color('dusk.high')], [0.5, color('sky.high')], [1, color('sky.mid')]]); c.fillRect(0, 0, W, H);
    for (const [x, y, k] of [[0.14, 0.86, 0.15], [0.55, 0.92, 0.19], [0.88, 0.8, 0.14]]) cloud(c, W * x, H * y, H, k, 0.8);
    for (const [x, y, k] of [[0.25, 0.14, 0.07], [0.8, 0.35, 0.06]]) cloud(c, W * x, H * y, H, k, 0.4);
    c.strokeStyle = alpha('earth.snow', 0.5); c.lineWidth = H * 0.012; c.lineCap = 'round';
    for (const [x, y, w] of [[0.05, 0.3, 0.2], [0.7, 0.62, 0.22], [0.3, 0.7, 0.14]]){ c.beginPath(); c.moveTo(W * x, H * y); c.quadraticCurveTo(W * (x + w / 2), H * (y - 0.015), W * (x + w), H * y); c.stroke(); }
    /* no birds or plane baked in: the game flies its own (rocket-race.js VISITS), so there is only ever one of each */
  },
  /* deep space: a dusky-violet gradient (lighter than black), stars, soft nebula, (the planet and the satellite are the game's moving visitors) */
  space(c, W, H){
    c.fillStyle = vgrad(c, 0, H, [[0, color('space.glow')], [0.6, color('dusk.deep')], [1, color('dusk.high')]]); c.fillRect(0, 0, W, H);
    soft(c, W * 0.93, H * 0.06, H * 0.5, 'earth.snow', 0.38);   /* a pale haze in the top corner, where the clock sits */
    soft(c, W * 0.2, H * 0.78, H * 0.7, 'space.nebula', 0.22); soft(c, W * 0.85, H * 0.25, H * 0.6, 'dusk.rose', 0.14); soft(c, W * 0.55, H * 0.5, H * 0.5, 'dusk.high', 0.12);
    stars(c, W, H, 120, 3);
    /* no planet or satellite baked in: the game flies its own (rocket-race.js VISITS), so there is only ever one of each */
  },
  /* the moon, close up: a curved grey-lilac ground across the bottom with craters, the little blue Earth in the sky, stars above */
  moon(c, W, H){
    c.fillStyle = vgrad(c, 0, H, [[0, color('space.glow')], [0.6, color('dusk.deep')], [1, color('dusk.high')]]); c.fillRect(0, 0, W, H);
    soft(c, W * 0.93, H * 0.06, H * 0.5, 'earth.snow', 0.38);   /* a pale haze in the top corner, where the clock sits */
    soft(c, W * 0.5, H * 0.55, H * 0.8, 'dusk.high', 0.14);
    stars(c, W, H, 90, 11, 0.75);
    earthBall(c, W * 0.66, H * 0.46, H * 0.06);
    paintGround(c, W, H);
  }
};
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
/* a ringed planet: warm peach-orange ball with soft bands, a pale ring crossing in front (scenery, no edge) */
export function ringedPlanet(c, x, y, r){
  c.save(); c.translate(x, y); c.rotate(-0.3);
  const ring = (front) => { c.save(); c.beginPath(); if (front) c.rect(-r * 3, 0, r * 6, r * 3); else c.rect(-r * 3, -r * 3, r * 6, r * 3); c.clip();
    c.strokeStyle = color('space.dust'); c.lineWidth = r * 0.22; c.beginPath(); c.ellipse(0, 0, r * 1.75, r * 0.5, 0, 0, TAU); c.stroke();
    c.strokeStyle = alpha('space.nebula', 0.55); c.lineWidth = r * 0.07; c.beginPath(); c.ellipse(0, 0, r * 1.45, r * 0.4, 0, 0, TAU); c.stroke(); c.restore(); };
  ring(false);
  c.fillStyle = color('space.planet', 'light'); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  c.fillStyle = alpha('space.nebula', 0.45); c.fillRect(-r, -r * 0.35, r * 2, r * 0.22); c.fillStyle = alpha('space.planet', 0.55); c.fillRect(-r, r * 0.1, r * 2, r * 0.28);
  c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.arc(r * 0.55, r * 0.4, r * 1.1, 0, TAU); c.rect(-r * 2, -r * 2, r * 4, r * 4); c.fill('evenodd');
  c.fillStyle = alpha('earth.snow', 0.45); c.beginPath(); c.ellipse(-r * 0.4, -r * 0.5, r * 0.28, r * 0.14, -0.6, 0, TAU); c.fill(); c.restore();
  ring(true);
  c.restore();
}
/* a little satellite: a gold-foil box, two blue solar panels with grid lines, a small dish (scenery, no edge) */
export function satellite(c, x, y, s, rot = 0.3){
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  for (const d of [-1, 1]){
    c.fillStyle = color('dusk.high'); c.beginPath(); c.roundRect(d > 0 ? 0.2 : -0.9, -0.14, 0.7, 0.28, 0.02); c.fill();
    c.strokeStyle = alpha('earth.snow', 0.55); c.lineWidth = 0.012; c.beginPath();
    for (let i = 1; i < 4; i++){ const px = (d > 0 ? 0.2 : -0.9) + i * 0.175; c.moveTo(px, -0.14); c.lineTo(px, 0.14); } c.moveTo(d > 0 ? 0.2 : -0.9, 0); c.lineTo(d > 0 ? 0.9 : -0.2, 0); c.stroke();
    c.strokeStyle = color('space.rock'); c.lineWidth = 0.03; c.beginPath(); c.moveTo(d * 0.18, 0); c.lineTo(d * 0.22, 0); c.stroke();
  }
  c.fillStyle = color('ui.gold', 'light'); c.beginPath(); c.roundRect(-0.2, -0.2, 0.4, 0.4, 0.05); c.fill();
  c.fillStyle = alpha('earth.snow', 0.5); c.fillRect(-0.2, -0.2, 0.4, 0.07); c.fillStyle = alpha('shade.shadow', 0.12); c.fillRect(0.06, -0.2, 0.14, 0.4);
  c.strokeStyle = color('space.rock'); c.lineWidth = 0.025; c.beginPath(); c.moveTo(0, -0.2); c.lineTo(0, -0.34); c.stroke();
  c.fillStyle = color('space.dust'); c.beginPath(); c.arc(0, -0.37, 0.07, Math.PI, 0); c.closePath(); c.fill();
  c.restore();
}

/* ---------- the world: ONE tall sky the camera climbs through ----------
   Heights are in SCREENS, up from the bottom of the launch pad: the pad scene fills 0 to 1, then clouds, high sky and space follow, up to WORLD.top.
   `scroll` is the camera's height (the bottom of the picture); the screen shows scroll to scroll + 1. Nothing is cross-faded: the sky is one gradient
   that changes colour with height, and the things in it (clouds, stars, the Earth, the pad, the moon's ground) each slide down the screen as the camera
   climbs, the nearer ones faster than the far ones (parallax). */
/* end: where the camera stops at the landing (deep space, the Earth above the ground); top: the highest thing placed */
export const WORLD = { pad: 1, end: 11.4, top: 12.4 };
const SKY_RAMP = [[1, 'sky.high'], [3, 'sky.mid'], [5.5, 'dusk.high'], [8, 'dusk.deep'], [10.5, 'space.glow']];
const hexOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/* the sky's colour [r, g, b] at world height w (screens): a smooth ramp, never a step */
export const skyColorAt = (w) => skyAt(w);
const skyAt = (w) => {
  const R = SKY_RAMP;
  if (w <= R[0][0]) return hexOf(color(R[0][1]));
  for (let i = 1; i < R.length; i++) if (w <= R[i][0]){ const a = hexOf(color(R[i - 1][1])), b = hexOf(color(R[i][1])), u = (w - R[i - 1][0]) / (R[i][0] - R[i - 1][0]); return a.map((v, k) => Math.round(v + (b[k] - v) * u)); }
  return hexOf(color(R[R.length - 1][1]));
};
const ease01 = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
/* the cloud layers: p is the parallax (1 moves with the pad, less is farther and slower), k the cloud's size in screen heights, a its strength. Placed by a seeded generator, in
   each layer's own height L (a cloud there is in the middle of the picture when the camera is at about (L - 0.5) / p); none lower than 1.25, so none can ever sit behind the pad. */
export const CLOUD_LAYERS = [{ p: 0.4, k: [0.08, 0.11], a: 0.5, dL: 0.42, seed: 31 }, { p: 0.7, k: [0.12, 0.17], a: 0.8, dL: 0.55, seed: 32 }, { p: 1, k: [0.19, 0.25], a: 1, dL: 0.8, seed: 33 }];
const CLOUD_FADE = [4.8, 7.5];   /* the clouds thin out between these camera heights: the high sky has only a few, and space none */
let CLOUDS = null;
const cloudSet = () => CLOUDS || (CLOUDS = CLOUD_LAYERS.map((ly) => {
  const r = rng(ly.seed), out = [];
  for (let L = 1.3 + r() * ly.dL; (L - 0.5) / ly.p < CLOUD_FADE[1] + 1; L += ly.dL * (0.7 + r() * 0.6)) out.push({ x: 0.04 + r() * 0.92, L, k: ly.k[0] + r() * (ly.k[1] - ly.k[0]) });
  return out;
}));
/* the clouds on screen with the camera at `scroll`: [{ layer, x, y, k, a }] (x and y shares of the picture, k a share of its height) */
export function worldClouds(scroll){
  const out = [];
  cloudSet().forEach((set, n) => {
    const ly = CLOUD_LAYERS[n];
    for (const cl of set){
      const y = 1 - (cl.L - scroll * ly.p);
      if (y < -0.25 || y > 1.25) continue;
      const a = ly.a * (1 - ease01(((cl.L - 0.5) / ly.p - CLOUD_FADE[0]) / (CLOUD_FADE[1] - CLOUD_FADE[0])));
      if (a > 0.01) out.push({ layer: n, x: cl.x, y, k: cl.k, a });
    }
  });
  return out;
}
const STAR_LAYERS = [{ p: 0.3, a: 0.6, seed: 41 }, { p: 0.55, a: 1, seed: 42 }];
let STARS = null;
const starSet = () => STARS || (STARS = STAR_LAYERS.map((ly) => {
  const r = rng(ly.seed), out = [], lo = 6 * ly.p, hi = (WORLD.top + 1) * ly.p + 1;
  for (let i = 0, n = Math.round((hi - lo) * 38); i < n; i++){ const big = r() < 0.1; out.push({ x: r(), L: lo + r() * (hi - lo), big, sz: big ? 0.0055 : 0.0022 + r() * 0.0025, a: big ? 0.95 : 0.55 + r() * 0.4 }); }
  return out;
}));
const star = (c, x, y, sz, big, a) => {
  c.fillStyle = alpha('space.star', a);
  if (big){ c.beginPath(); c.moveTo(x, y - sz * 2.2); c.quadraticCurveTo(x + sz * 0.3, y - sz * 0.3, x + sz * 2.2, y); c.quadraticCurveTo(x + sz * 0.3, y + sz * 0.3, x, y + sz * 2.2); c.quadraticCurveTo(x - sz * 0.3, y + sz * 0.3, x - sz * 2.2, y); c.quadraticCurveTo(x - sz * 0.3, y - sz * 0.3, x, y - sz * 2.2); c.fill(); }
  else { c.beginPath(); c.arc(x, y, sz, 0, TAU); c.fill(); }
};
/* where the little Earth hangs in the world (its middle), so it is up in the sky the camera arrives at */
export const EARTH = { x: 0.66, w: WORLD.end + 0.54, r: 0.06 };
/* One picture of the world with the camera at `scroll` (screens). `rise` 0..1: the moon's ground rising into the bottom of the picture (the landing). Returns what it drew:
   { pad: the launch-pad scene is on screen (only while the camera is low), ground: the moon's ground is, clouds: the cloud count, stars: the star count }; no scene is ever drawn
   over another, and nothing is translucent but the clouds and the stars themselves. */
export function rocketWorld(c, W, H, scroll, { rise = 0 } = {}){
  const s = scroll, wTop = s + 1;
  /* the sky: one gradient, its colour a smooth function of height */
  const g = c.createLinearGradient(0, 0, 0, H), N = 12;
  for (let i = 0; i <= N; i++){ const f = i / N, col = skyAt(wTop - f); g.addColorStop(f, `rgb(${col[0]},${col[1]},${col[2]})`); }
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const space = ease01((s + 0.5 - 6.8) / 2.4);               /* how far into space the middle of the picture is */
  /* a pale haze in the top corner where the clock sits, and the soft nebula in the deep */
  if (space > 0.01){
    c.save(); c.globalAlpha = space; soft(c, W * 0.93, H * 0.06, H * 0.5, 'earth.snow', 0.34); c.restore();
    for (const [x, w, r, name, a] of [[0.2, 9.6, 0.75, 'space.nebula', 0.2], [0.85, 10.6, 0.6, 'dusk.rose', 0.14], [0.55, 11.4, 0.55, 'dusk.high', 0.12]]){
      const y = 1 - (w - s); if (y < -0.9 || y > 1.9) continue;
      soft(c, W * x, H * y, H * r, name, a);
    }
  }
  /* the stars, in two depths: they come out as the sky darkens */
  let nStars = 0;
  starSet().forEach((set, n) => {
    const ly = STAR_LAYERS[n];
    for (const st of set){
      const y = 1 - (st.L - s * ly.p); if (y < -0.03 || y > 1.03) continue;
      const a = ly.a * ease01(((st.L - 0.5) / ly.p - 6.3) / 2.2); if (a < 0.02) continue;
      star(c, st.x * W, y * H, st.sz * H, st.big, st.a * a); nStars++;
    }
  });
  /* the clouds, far ones first */
  const cl = worldClouds(s);
  for (const k of cl) cloud(c, W * k.x, H * k.y, H, k.k, k.a);
  /* the Earth, far away */
  const ey = 1 - (EARTH.w - s);
  if (ey > -0.2 && ey < 1.2) earthBall(c, W * EARTH.x, H * ey, H * EARTH.r);
  /* the pad, sliding down and away as the camera climbs (an opaque scene: its top edge is the same blue as the sky above it) */
  const pad = s < WORLD.pad + 0.02;
  if (pad){ c.save(); c.translate(0, s * H); rocketSky(c, W, H, 'pad'); c.restore(); }
  /* the moon's ground, rising from below at the landing */
  const ground = rise > 0.001;
  if (ground){ const dy = (1 - ease01(rise)) * H * 0.45; c.save(); c.translate(0, dy); groundPic(c, W, H); c.restore(); }
  return { pad, ground, clouds: cl.length, stars: nStars };
}
const groundPic = (c, W, H) => { const pic = sprite(`rocket|ground|${W}x${H}`, W, H, (g) => paintGround(g, W, H)); if (pic) c.drawImage(pic, 0, 0, W, H); else paintGround(c, W, H); };
