/* The sunny beach of Keep It Up! (look stills: docs/games/keep-it-up.md and docs/keep-it-up/): new flat art in the house style, bright and clean.
   One base colour per object, shade and light by rule (color(name, 'shade' | 'light')), a thin ink edge only on characters and touchables (the beach
   balls, the seagull, the crab, the dolphin), never on scenery (the sky, sea, sand, umbrella and sandcastle). Palette by name only; the `beach` group
   of the palette holds the few colours the beach adds (0069, 0078). Scenery is calmer, lighter and less vivid than every player and object colour.
   Each drawer paints one thing, centred or based on (x, y), with a size s; nothing here allocates per frame, and the big static scene is baked once. */
import { color, alpha, sprite } from './index.js';
import { assets as library } from '../games/assets/index.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const edge = (c, w) => { c.strokeStyle = INK(); c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };

/* ---------- the beach ball (the kept `keep-ball` look, in the object colours of 0078): white with purple, orange and teal panels ---------- */
export const BALL_PANELS = ['earth.snow', 'thing.purple', 'earth.snow', 'thing.orange', 'earth.snow', 'thing.teal'];
/* centred on (x, y), radius r; `spin` turns the panels round the middle, `tilt` leans the whole ball. Six wedges from the middle (the kept look),
   three of them white and three coloured, a white cap, a flat shade crescent, a shine and a thin ink edge */
export function beachBall(c, x, y, r, spin = 0.4, tilt = 0.35){
  c.save(); c.translate(x, y); c.rotate(tilt + spin);
  for (let k = 0; k < 6; k++){
    c.fillStyle = color(BALL_PANELS[k]); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, k * TAU / 6, (k + 1) * TAU / 6); c.closePath(); c.fill();
  }
  c.restore();
  c.save(); c.translate(x, y);
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  c.fillStyle = alpha('shade.shadow', 0.13); c.beginPath(); c.rect(-r, -r, 2 * r, 2 * r); c.closePath(); c.moveTo(-r * 0.2 + r * 1.02, -r * 0.24); c.arc(-r * 0.2, -r * 0.24, r * 1.02, 0, TAU, true); c.fill(); c.restore();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, r * 0.17, 0, TAU); c.fill();
  c.beginPath(); c.arc(0, 0, r * 0.17, 0, TAU); edge(c, Math.max(1, r * 0.022));
  c.beginPath(); c.arc(0, 0, r, 0, TAU); edge(c, Math.max(1.5, r * 0.04));
  c.fillStyle = alpha('earth.snow', 0.7); c.beginPath(); c.ellipse(-r * 0.38, -r * 0.42, r * 0.22, r * 0.12, -0.7, 0, TAU); c.fill();
  c.restore();
}
/* the ball baked once at a pixel size and copied (docs/draw-speed.md); `spin` is rounded to 12 poses, so the cache holds a handful of balls */
export function bakedBall(c, x, y, r, spin = 0, rot = 0){
  const R = Math.max(4, Math.round(r)), pad = Math.ceil(R * 0.1) + 2, S = 2 * (R + pad), pose = Math.round(((spin % TAU + TAU) % TAU) / (TAU / 12)) % 12;
  const pic = sprite(`beach|ball|${R}|${pose}`, S, S, (g) => beachBall(g, S / 2, S / 2, R, pose * TAU / 12, 0));
  if (!pic){ beachBall(c, x, y, r, spin, rot); return; }
  c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(pic, -S / 2, -S / 2, S, S); c.restore();
}
/* the soft shadow of a ball on the sand under it (the "hit me" cue's ground mark): a flat, calm ellipse */
export function ballShadow(c, x, groundY, r, high = 0){
  const k = 1 - clamp(high, 0, 1) * 0.35;
  c.save(); c.fillStyle = alpha('shade.shadow', 0.1); c.beginPath(); c.ellipse(x, groundY, r * 0.95 * k, r * 0.2 * k, 0, 0, TAU); c.fill(); c.restore();
}
/* the giant ball: a beach ball two to three times the usual size (the same drawer, a bigger radius, a slower spin, with its own shadow) */
export function giantBall(c, x, y, r, spin = 0.4, groundY = null){
  if (groundY != null) ballShadow(c, x, groundY, r, 0.6);
  bakedBall(c, x, y, r, spin, 0.3);
}

/* ---------- the seagull: gliding, wings up a little, white with soft blue-grey tips; its thin ink edge ---------- */
export function seagull(c, x, y, s, flap = 0.2, face = 1){
  c.save(); c.translate(x, y); c.scale(face * s, s); const lw = 0.012;
  const wing = (dir, lift, far) => {
    const tipY = -0.2 - lift * 0.24, tipX = dir * 0.46;
    c.beginPath(); c.moveTo(dir * 0.0, -0.04);
    c.quadraticCurveTo(dir * 0.1, -0.2 - lift * 0.1, dir * 0.25, -0.17 - lift * 0.16);      /* the wrist */
    c.quadraticCurveTo(dir * 0.38, -0.15 - lift * 0.2, tipX, tipY);                          /* the long hand to the tip */
    c.quadraticCurveTo(dir * 0.3, -0.06 - lift * 0.1, dir * 0.1, 0.0);                       /* back along the trailing edge */
    c.closePath(); c.fillStyle = far ? color('earth.snow', 'shade') : color('earth.snow'); c.fill();
    c.save(); c.clip(); c.fillStyle = color('beach.gull'); c.beginPath(); c.moveTo(dir * 0.33, -0.3); c.lineTo(dir * 0.55, -0.3); c.lineTo(dir * 0.55, 0.1); c.lineTo(dir * 0.33, 0.04); c.closePath(); c.fill(); c.restore();
    c.beginPath(); c.moveTo(dir * 0.0, -0.04);
    c.quadraticCurveTo(dir * 0.1, -0.2 - lift * 0.1, dir * 0.25, -0.17 - lift * 0.16); c.quadraticCurveTo(dir * 0.38, -0.15 - lift * 0.2, tipX, tipY);
    c.quadraticCurveTo(dir * 0.3, -0.06 - lift * 0.1, dir * 0.1, 0.0); c.closePath(); edge(c, lw);
  };
  wing(-1, flap, true);                                                                  /* the far wing, a touch in shade, behind */
  /* body: a tapered teardrop, tail to the left, a round head to the right */
  c.beginPath(); c.moveTo(-0.3, -0.02); c.quadraticCurveTo(-0.14, -0.1, 0.1, -0.07); c.quadraticCurveTo(0.2, -0.06, 0.2, 0.0);
  c.quadraticCurveTo(0.14, 0.09, -0.04, 0.09); c.quadraticCurveTo(-0.2, 0.08, -0.3, -0.02); c.closePath(); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw);
  c.beginPath(); c.arc(0.2, -0.04, 0.062, 0, TAU); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw);
  c.beginPath(); c.moveTo(0.255, -0.05); c.lineTo(0.35, -0.025); c.lineTo(0.255, -0.01); c.closePath(); c.fillStyle = color('beach.beak'); c.fill(); edge(c, lw * 0.8);
  c.fillStyle = INK(); c.beginPath(); c.arc(0.215, -0.055, 0.0105, 0, TAU); c.fill();
  wing(1, flap, false);                                                                   /* the near wing, in front */
  c.restore();
}

/* ---------- the crab: red, popping out of the sand and waving; `wave` turns its claws; `up` is how far out (0..1) ---------- */
export function crab(c, x, y, s, wave = 0, up = 1){
  /* (x, y) is the sand surface: the crab is clipped to what is above it, so it rises out of the sand as `up` goes from 0 to 1 */
  c.save(); c.beginPath(); c.rect(x - s, y - 2 * s, 2 * s, 2 * s); c.clip();
  c.translate(x, y - s * 0.2 + (1 - up) * s * 0.5); c.scale(s, s); const lw = 0.014, red = color('beach.crab');
  const claw = (d) => {
    const a = (d < 0 ? -1 : 1) * (0.5 + 0.35 * Math.sin(wave + (d < 0 ? 0 : 1.7)));
    c.save(); c.translate(d * 0.26, -0.1); c.rotate(d * (0.35) - a * 0.35 * d);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(d * 0.1, -0.2); c.strokeStyle = INK(); c.lineWidth = 0.075; c.lineCap = 'round'; c.stroke();
    c.strokeStyle = red; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0, 0); c.lineTo(d * 0.1, -0.2); c.stroke();
    c.translate(d * 0.1, -0.27);
    c.beginPath(); c.arc(0, 0, 0.11, 0, TAU); c.fillStyle = red; c.fill(); edge(c, lw);
    c.beginPath(); c.moveTo(-0.032, -0.118); c.lineTo(0.032, -0.118); c.lineTo(0, -0.04); c.closePath(); c.fillStyle = color('beach.crab', 'shade'); c.fill();     /* the pinch: a small notch */
    c.restore();
  };
  claw(-1); claw(1);
  /* the legs peek out of the sand beside the body */
  c.strokeStyle = INK(); c.lineCap = 'round';
  for (const d of [-1, 1]) for (const k of [0, 1]){ c.lineWidth = 0.062; c.beginPath(); c.moveTo(d * 0.2, 0.0 + k * 0.05); c.lineTo(d * (0.36 + k * 0.05), 0.07 + k * 0.08); c.stroke(); }
  c.strokeStyle = red; for (const d of [-1, 1]) for (const k of [0, 1]){ c.lineWidth = 0.04; c.beginPath(); c.moveTo(d * 0.2, 0.0 + k * 0.05); c.lineTo(d * (0.36 + k * 0.05), 0.07 + k * 0.08); c.stroke(); }
  /* eye stalks and eyes */
  for (const d of [-1, 1]){
    c.strokeStyle = red; c.lineWidth = 0.035; c.beginPath(); c.moveTo(d * 0.09, -0.12); c.lineTo(d * 0.1, -0.24); c.stroke();
    c.beginPath(); c.arc(d * 0.1, -0.27, 0.06, 0, TAU); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw * 0.8);
    c.fillStyle = INK(); c.beginPath(); c.arc(d * 0.105, -0.265, 0.026, 0, TAU); c.fill();
  }
  /* the shell, wide and low, with its smile */
  c.beginPath(); c.ellipse(0, -0.02, 0.27, 0.19, 0, Math.PI, TAU); c.lineTo(0.27, 0.12); c.quadraticCurveTo(0, 0.2, -0.27, 0.12); c.closePath(); c.fillStyle = red; c.fill();
  c.save(); c.clip(); c.fillStyle = color('beach.crab', 'shade'); c.beginPath(); c.ellipse(0, 0.2, 0.34, 0.15, 0, 0, TAU); c.fill(); c.restore();
  c.beginPath(); c.ellipse(0, -0.02, 0.27, 0.19, 0, Math.PI, TAU); c.lineTo(0.27, 0.12); c.quadraticCurveTo(0, 0.2, -0.27, 0.12); c.closePath(); edge(c, lw);
  c.fillStyle = alpha('earth.snow', 0.45); c.beginPath(); c.ellipse(-0.1, -0.12, 0.07, 0.035, -0.4, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 0.014; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0.01, 0.07, 0.25, Math.PI - 0.25); c.stroke();
  c.restore();
}
/* the little mound of sand the crab pops out of (scenery: no edge), drawn over the crab's feet */
export function sandMound(c, x, y, w){
  c.save(); c.fillStyle = color('beach.sandDeep'); c.beginPath(); c.ellipse(x, y, w / 2, w * 0.1, 0, 0, TAU); c.fill();
  c.restore();
}

/* ---------- the dolphin: a soft blue-grey leap, pale belly, thin ink edge; centred on (x, y), s = its length, `lean` turns it along its arc ---------- */
export function dolphin(c, x, y, s, lean = -0.5){
  c.save(); c.translate(x, y); c.rotate(lean); c.scale(s, s); const lw = 0.008, blue = color('beach.gull');
  /* tail flukes, then the body: a long smooth bean from the nose (right) to the tail stem (left) */
  c.beginPath(); c.moveTo(-0.36, 0.0); c.quadraticCurveTo(-0.46, -0.1, -0.5, -0.13); c.quadraticCurveTo(-0.45, -0.03, -0.45, 0.0); c.quadraticCurveTo(-0.45, 0.03, -0.5, 0.13); c.quadraticCurveTo(-0.46, 0.1, -0.36, 0.0); c.closePath();
  c.fillStyle = blue; c.fill(); edge(c, lw);
  c.beginPath(); c.moveTo(-0.38, 0.0); c.quadraticCurveTo(-0.3, -0.12, -0.05, -0.15); c.quadraticCurveTo(0.2, -0.17, 0.34, -0.06);         /* back, to the forehead */
  c.quadraticCurveTo(0.4, -0.04, 0.5, -0.04); c.quadraticCurveTo(0.53, 0.0, 0.5, 0.02); c.quadraticCurveTo(0.4, 0.04, 0.33, 0.07);              /* the beak */
  c.quadraticCurveTo(0.15, 0.17, -0.06, 0.14); c.quadraticCurveTo(-0.28, 0.1, -0.38, 0.0); c.closePath(); c.fillStyle = blue; c.fill();
  c.save(); c.clip(); c.fillStyle = color('earth.snow'); c.beginPath(); c.moveTo(-0.5, 0.2); c.quadraticCurveTo(-0.1, 0.0, 0.34, 0.05); c.lineTo(0.6, 0.02); c.lineTo(0.6, 0.3); c.lineTo(-0.5, 0.3); c.closePath(); c.fill(); c.restore();
  c.beginPath(); c.moveTo(-0.38, 0.0); c.quadraticCurveTo(-0.3, -0.12, -0.05, -0.15); c.quadraticCurveTo(0.2, -0.17, 0.34, -0.06); c.quadraticCurveTo(0.4, -0.04, 0.5, -0.04);
  c.quadraticCurveTo(0.53, 0.0, 0.5, 0.02); c.quadraticCurveTo(0.4, 0.04, 0.33, 0.07); c.quadraticCurveTo(0.15, 0.17, -0.06, 0.14); c.quadraticCurveTo(-0.28, 0.1, -0.38, 0.0); c.closePath(); edge(c, lw);
  /* dorsal fin and flipper */
  c.beginPath(); c.moveTo(-0.04, -0.14); c.quadraticCurveTo(-0.01, -0.27, 0.1, -0.29); c.quadraticCurveTo(0.07, -0.2, 0.1, -0.16); c.closePath(); c.fillStyle = blue; c.fill(); edge(c, lw);
  c.beginPath(); c.moveTo(0.14, 0.08); c.quadraticCurveTo(0.1, 0.2, 0.0, 0.23); c.quadraticCurveTo(0.03, 0.14, 0.04, 0.1); c.closePath(); c.fillStyle = color('beach.gull', 'shade'); c.fill(); edge(c, lw);
  /* the eye and a smile */
  c.fillStyle = INK(); c.beginPath(); c.arc(0.31, -0.02, 0.014, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 0.007; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.4, 0.03); c.quadraticCurveTo(0.44, 0.05, 0.48, 0.03); c.stroke();
  c.restore();
}

/* ---------- the beach umbrella: pale-coral and white panels, tilted a little, a pale pole (scenery: no edge). (x, y) is where the pole meets the sand; s is its height ---------- */
export function umbrella(c, x, y, s, tilt = -0.12){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
  c.fillStyle = alpha('shade.shadow', 0.08); c.save(); c.rotate(-tilt); c.beginPath(); c.ellipse(0.1, 0.0, 0.36, 0.05, 0, 0, TAU); c.fill(); c.restore();
  c.strokeStyle = color('beach.sandDeep', 'shade'); c.lineWidth = 0.025; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.86); c.stroke();
  const R = 0.5, top = -0.86, cx = 0;
  /* a dome of six panels: the canopy's lower rim scallops between the rib ends */
  const ribs = 7, xs = Array.from({ length: ribs }, (_, i) => cx - R + 2 * R * i / (ribs - 1));
  for (let i = 0; i < ribs - 1; i++){
    const a = xs[i], b = xs[i + 1];
    c.beginPath(); c.moveTo(0, top - 0.17);
    c.quadraticCurveTo(a * 0.75, top - 0.14, a, top + 0.02 + 0.07 * Math.pow(Math.abs(a) / R, 2));
    c.quadraticCurveTo((a + b) / 2, top + 0.08 + 0.06 * Math.pow(Math.abs((a + b) / 2) / R, 2) , b, top + 0.02 + 0.07 * Math.pow(Math.abs(b) / R, 2));
    c.quadraticCurveTo(b * 0.75, top - 0.14, 0, top - 0.17); c.closePath();
    c.fillStyle = i % 2 ? color('earth.snow') : color('beach.umbrella'); c.fill();
  }
  c.fillStyle = color('beach.umbrella', 'shade'); c.beginPath(); c.arc(0, top - 0.17, 0.018, 0, TAU); c.fill();
  c.restore();
}

/* ---------- the sandcastle: two towers and a wall, flat sand colour with a darker door (scenery: no edge). (x, y) is its base centre; s its height ---------- */
export function sandcastle(c, x, y, s){
  c.save(); c.translate(x, y); c.scale(s, s);
  const base = color('beach.sand', 'shade'), mid = color('beach.sandDeep'), hi = color('beach.sandDeep', 'light');
  c.fillStyle = alpha('shade.shadow', 0.08); c.beginPath(); c.ellipse(0.05, 0.0, 0.8, 0.07, 0, 0, TAU); c.fill();
  const tower = (cx, w, h) => {
    c.fillStyle = mid; c.beginPath(); c.roundRect(cx - w / 2, -h, w, h, 0.02); c.fill();
    c.fillStyle = hi; c.fillRect(cx - w / 2, -h, w * 0.28, h);
    for (let i = 0; i < 3; i++){ c.fillStyle = mid; c.fillRect(cx - w / 2 + i * w * 0.4, -h - 0.1, w * 0.2, 0.11); }
    c.fillStyle = base; c.beginPath(); c.arc(cx, -h * 0.55, w * 0.14, Math.PI, 0); c.lineTo(cx + w * 0.14, -h * 0.3); c.lineTo(cx - w * 0.14, -h * 0.3); c.fill();
  };
  c.fillStyle = mid; c.fillRect(-0.55, -0.45, 1.1, 0.45);
  c.fillStyle = hi; c.fillRect(-0.55, -0.45, 1.1, 0.07);
  for (let i = 0; i < 5; i++){ c.fillStyle = mid; c.fillRect(-0.5 + i * 0.22, -0.55, 0.12, 0.11); }
  tower(-0.52, 0.3, 0.8); tower(0.52, 0.3, 0.8);
  c.fillStyle = base; c.beginPath(); c.moveTo(-0.12, 0.0); c.lineTo(-0.12, -0.2); c.arc(0, -0.2, 0.12, Math.PI, 0); c.lineTo(0.12, 0.0); c.closePath(); c.fill();
  /* a little pennant on the middle: pale coral, as the umbrella */
  c.strokeStyle = color('beach.sandDeep', 'shade'); c.lineWidth = 0.02; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -0.55); c.lineTo(0, -0.92); c.stroke();
  c.fillStyle = color('beach.umbrella'); c.beginPath(); c.moveTo(0.01, -0.92); c.lineTo(0.22, -0.85); c.lineTo(0.01, -0.78); c.closePath(); c.fill();
  c.restore();
}

/* ---------- the whole beach: sky, smiling sun, soft clouds, a calm sea strip, a gentle wave line, light sand. The static picture is baked once. ----------
   warm 0..1: the sky a touch warmer (the finale). props: the umbrella and the sandcastle far at the edges (false: the bare beach, for the library card). */
export const HORIZON = 0.54, SHORE = 0.7;
export function beachScene(c, W, H, { warm = 0, props = true } = {}){
  const key = `beach|scene|${W}x${H}|${Math.round(warm * 10)}|${props ? 1 : 0}`;
  const pic = sprite(key, W, H, (g) => paintBeach(g, W, H, warm, props));
  if (pic) c.drawImage(pic, 0, 0, W, H); else paintBeach(c, W, H, warm, props);
}
function paintBeach(c, W, H, warm, props){
  const sky = c.createLinearGradient(0, 0, 0, H * HORIZON); sky.addColorStop(0, color('beach.sky')); sky.addColorStop(1, color('beach.skyLow'));
  c.fillStyle = sky; c.fillRect(0, 0, W, H * HORIZON + 2);
  if (warm > 0){ const w = c.createLinearGradient(0, 0, 0, H * HORIZON); w.addColorStop(0, alpha('sky.sunGlow', 0)); w.addColorStop(1, alpha('sky.sunGlow', 0.55 * warm)); c.fillStyle = w; c.fillRect(0, 0, W, H * HORIZON + 2); }
  /* the smiling sun (the kept sun: soft rays, its ink smile) high in a corner, out of the way */
  library.draw(c, 'sun', W * 0.77, H * 0.19, H * 0.36, { t: 0 });
  /* a few soft clouds, low and quiet */
  for (const [cx, cy, k] of [[0.12, 0.22, 0.2], [0.64, 0.32, 0.14], [0.92, 0.46, 0.09]]) library.draw(c, 'cloud', W * cx, H * cy, H * k, {});
  /* the sea: one pale blue-green strip, a lighter band at the far edge, soft foam where it meets the shore */
  c.fillStyle = color('beach.sea'); c.fillRect(0, H * HORIZON, W, H * (SHORE - HORIZON) + 2);
  c.fillStyle = alpha('earth.snow', 0.55); c.fillRect(0, H * HORIZON, W, H * 0.012);
  c.fillStyle = alpha('earth.snow', 0.35); c.fillRect(0, H * (HORIZON + 0.055), W, H * 0.008);
  /* the sand, and the wave line: a gentle sine along the shore with a pale foam edge */
  const wave = (dy, amp) => { c.beginPath(); c.moveTo(0, H); for (let n = 0; n <= 64; n++){ const x = n * W / 64; c.lineTo(x, H * SHORE + dy + Math.sin(x / W * 6.2832 * 2.2 + 0.6) * amp); } c.lineTo(W, H); c.closePath(); };
  wave(-H * 0.012, H * 0.008); c.fillStyle = alpha('earth.snow', 0.85); c.fill();
  wave(H * 0.004, H * 0.008); c.fillStyle = color('beach.sandDeep'); c.fill();
  wave(H * 0.026, H * 0.008); c.fillStyle = color('beach.sand'); c.fill();
  /* far props, calm and low, at the edges */
  if (props){
    umbrella(c, W * 0.085, H * 0.8, H * 0.24, -0.1);
    sandcastle(c, W * 0.915, H * 0.79, H * 0.1);
  }
}
