/* THE GLOW PAD (moved from Glow Beats into the kit, 2026-12-14, the owner: "Yes", one pad with the colour passed in): the round-cornered
   hexagon drum pad a child taps on the beat, with its glow, ink edge, rim, bevel and mark, and the outline that closes in on it in beat steps.
   One pad, any colour: a player's colour (fav.*) or an object colour (thing.*, ui.gold) for shared pads. Kinds (PAD_R, sizes in screen
   heights): 'pad', 'soft', 'gold', 'giant'. Any rhythm or tap game can use it in any theme; Glow Beats is the first.

     drawPad(c, x, y, r, 'fav.pink', { pop, cue: cueStep(beatsLeft), pulse, land, fade, kind: 'gold' })

   Code-drawn on purpose (the owner, 2026-12-14): the colour, the beat pulse, the pop and the burst work the same at any size. Moved unchanged. */
import { color, tone } from '../games/assets/palette.js';
import { sprite } from './draw-cache.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const INK = () => color('shade.ink');
/* a palette colour (as color() gives it) with an alpha, as #rrggbbaa */
const hexA = (hex, a) => {
  const h = String(hex).replace('#', ''), six = (h.length === 3 ? h.split('').map(x => x + x).join('') : h.slice(0, 6)).padEnd(6, '0');
  return '#' + six + Math.round(255 * Math.max(0, Math.min(1, a))).toString(16).padStart(2, '0');
};
const scaleOf = (c) => { try { const a = Number(c.getTransform && c.getTransform().a); return a > 1.05 ? Math.min(3, Math.ceil(a - 0.05)) : 1; } catch (e){ return 1; } };

export const PAD_R = { pad: 0.085, soft: 0.1, gold: 0.098, giant: 0.13 };
const HEXV = Array.from({ length: 6 }, (_, i) => [1.1 * Math.cos(i * Math.PI / 3), 1.1 * Math.sin(i * Math.PI / 3)]);
/* a hexagon with round corners, centred at (dx, dy), at R x sc, added to the current path of g */
export function hexPath(g, R, sc = 1, dx = 0, dy = 0){
  const P = HEXV.map(([px, py]) => [px * R * sc + dx, py * R * sc + dy]), rad = 0.14 * R * sc, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(P[5], P[0]); g.moveTo(m0[0], m0[1]);
  for (let i = 0; i < 6; i++){ const v = P[i], m = mid(v, P[(i + 1) % 6]); g.arcTo(v[0], v[1], m[0], m[1], rad); }
  g.closePath();
}
function starPath(g, cx, cy, R, r, n = 5, rot = -Math.PI / 2){
  g.beginPath();
  for (let i = 0; i < n * 2; i++){ const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.closePath();
}
function sparkle(g, x, y, s){
  g.fillStyle = color('earth.snow'); g.beginPath();
  for (let i = 0; i < 8; i++){ const an = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? s * 0.22 : s; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
  g.closePath(); g.fill();
}
/* the pad's body at the origin: glow, ink edge, face, rim, bevel, inner outline, mark */
function paintHex(g, R, hex, kind){
  const gold = kind === 'gold', soft = kind === 'soft', giant = kind === 'giant';
  const face = soft ? tone(hex, 'light') : hex, rim = gold ? color('toy.cream') : tone(hex, 'light'), dark = tone(hex, 'shade'), lw = R * 0.15;
  g.lineJoin = 'round'; g.lineCap = 'round';
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, R * (gold ? 2.5 : 2.1));
  gr.addColorStop(0, hexA(hex, soft ? 0.5 : gold ? 0.9 : 0.58)); gr.addColorStop(0.4, hexA(hex, soft ? 0.19 : gold ? 0.42 : 0.22)); gr.addColorStop(1, hexA(hex, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * (gold ? 2.5 : 2.1), 0, TAU); g.fill();
  g.beginPath(); hexPath(g, R, 1); g.fillStyle = INK(); g.strokeStyle = INK(); g.lineWidth = R * 0.1; g.fill(); g.stroke();            /* the thin ink edge */
  g.beginPath(); hexPath(g, R, 1); g.fillStyle = face; g.fill();
  if (gold){                                                                                                                         /* a bright golden middle: unmistakable beside an orange pad */
    const hl = g.createRadialGradient(-R * 0.2, -R * 0.25, 0, 0, 0, R * 1.05); hl.addColorStop(0, hexA(color('toy.cream'), 0.85)); hl.addColorStop(0.5, hexA(color('toy.yellow'), 0.6)); hl.addColorStop(1, hexA(hex, 0));
    g.beginPath(); hexPath(g, R, 1); g.fillStyle = hl; g.fill();
  }
  g.save(); g.beginPath(); hexPath(g, R, 1); g.clip();
  g.beginPath(); hexPath(g, R, 1); g.strokeStyle = INK(); g.lineWidth = lw * 2 + R * 0.06; g.stroke();                                 /* the rim, with a fine ink line inside it */
  g.beginPath(); hexPath(g, R, 1); g.strokeStyle = rim; g.lineWidth = lw * 2; g.stroke();
  const big = R * 4;                                                                                                                  /* the bevel: a lit edge top-left, a shaded edge bottom-right */
  g.beginPath(); g.rect(-big, -big, big * 2, big * 2); hexPath(g, R, 0.86, R * 0.07, R * 0.09); g.fillStyle = hexA(dark, 0.55); g.fill('evenodd');
  g.beginPath(); g.rect(-big, -big, big * 2, big * 2); hexPath(g, R, 0.86, -R * 0.05, -R * 0.07); g.fillStyle = hexA(color('earth.snow'), 0.3); g.fill('evenodd');
  g.beginPath(); hexPath(g, R, giant ? 0.66 : 0.6); g.strokeStyle = hexA(dark, 0.9); g.lineWidth = Math.max(2, R * 0.05); g.stroke();
  if (giant){ g.beginPath(); hexPath(g, R, 0.36); g.strokeStyle = hexA(dark, 0.9); g.stroke(); g.fillStyle = hexA(color('earth.snow'), 0.7); g.fill(); }
  else if (!gold){ g.beginPath(); hexPath(g, R, 0.2); g.fillStyle = hexA(color('earth.snow'), 0.55); g.fill(); }
  g.restore();
  if (gold){ g.fillStyle = color('toy.cream'); starPath(g, 0, 0, R * 0.52, R * 0.23); g.fill(); g.strokeStyle = INK(); g.lineWidth = Math.max(2, R * 0.05); g.stroke(); }
  if (gold || giant) sparkle(g, -R * 0.62, -R * 0.5, R * 0.2);
  if (gold){ sparkle(g, R * 0.7, R * 0.55, R * 0.16); sparkle(g, R * 0.78, -R * 0.62, R * 0.11); }
}

/* THE CUE IN BEAT STEPS (the pad's closing outline). It does not shrink smoothly: it HOLDS big, then snaps in on each beat the pad passes, so a child feels the count "and-1, and-2, HIT":
     m = the beats left until the pad's own beat (2 when it pops in, 1 on the next beat, 0 on its beat)
     m > 1      big (1.14 + far)     faint and thin
     1 >= m > 0 middle (1.14 + far / 2), snapped there on the beat m = 1
     m <= 0     on the pad's edge (1.14), slammed there on its own beat, bright
   Each step is a quick ease-out over SNAP_BEATS (0.2 of a beat: 0.1 s at 120 bpm); `reduced` takes each step at once (nothing eases or bounces, but it is just as on time).
   Returns { sc: the outline's size in pad radii, a: its alpha, w: its thickness 0..1, hot: 1 on a step, falling to 0 (brightness) }. Pure. */
export const SNAP_BEATS = 0.2;
export const CUE_FAR = 1.0;
export function cueStep(m, far = CUE_FAR, reduced = false){
  const S0 = 1.14 + far, S1 = 1.14 + far * 0.5, S2 = 1.14, q = (e) => reduced ? 0 : (1 - clamp(e, 0, 1)) * (1 - clamp(e, 0, 1));
  if (m > 1) return { sc: S0, a: 0.55, w: 0.25, hot: 0, stage: 0 };
  if (m > 0){ const e = (1 - m) / SNAP_BEATS; return { sc: S1 + (S0 - S1) * q(e), a: 0.8, w: 0.6, hot: reduced ? 0 : 1 - clamp(e, 0, 1), stage: 1 }; }
  const e = -m / SNAP_BEATS;
  return { sc: S2 + (S1 - S2) * q(e), a: 1, w: 1, hot: reduced ? 0 : 1 - clamp(e, 0, 1), stage: 2 };
}

/* one pad on the screen. col: a palette name (PAD_COLS) or a hex. o: { k 0..1 how far it has appeared (the old slow fade), pop 0..1 (the quick pop-in with an overshoot, on the beat it appears: used instead of k),
   u 0..1 the old smooth approach (<0 or undefined for no cue), cue { sc, a, w, hot } (the cue in beat steps, cueStep: used instead of u), pulse 0..1 (the pad swells on its beat), tick 0..1 (a small swell on every beat),
   land 0..1 (a ring spreading out from the pad just after its beat: 0 = at once), fade 0..1 (1 = gone: a missed pad), kind, ring (the cue's colour name) } */
export function drawPad(c, x, y, r, col, o){
  const kind = PAD_R[o.kind] ? o.kind : 'pad', popped = o.pop != null, app = clamp(popped ? o.pop : o.k == null ? 1 : o.k, 0, 1), fade = clamp(o.fade || 0, 0, 1), hex = /^#/.test(col) ? col : color(col);
  if ((app <= 0 && !popped) || fade >= 1 || (popped && o.pop < 0)) return;
  /* (a pop: a quick grow from small with an overshoot, fully opaque at once; the old fade-in grows slowly) */
  const back = popped ? 1 + 3.5 * Math.pow(app - 1, 3) + 2.5 * Math.pow(app - 1, 2) : 1 + 1.7 * Math.pow(app - 1, 3) + 0.7 * Math.pow(app - 1, 2);
  const s = (popped ? 0.15 + 0.85 * back : 0.55 + 0.45 * back) * (1 + 0.12 * (o.pulse || 0) + 0.05 * (o.tick || 0)) * (1 + 0.1 * fade), a = (popped ? Math.min(1, 0.35 + app * 4) : Math.min(1, app * 1.6)) * (1 - fade);
  const rb = Math.max(8, Math.round(r / 4) * 4), K = scaleOf(c), pad = rb * (kind === 'gold' ? 2.6 : 2.3), size = pad * 2;
  c.save();
  c.translate(x, y);
  /* the cue: the same outline, closing in onto the pad's edge exactly on the beat (in beat steps; or, the old way, smoothly) */
  let cue = null;
  if (o.cue && fade <= 0){
    const q = o.cue, bright = Math.min(1, (q.a || 1) + 0.35 * (q.hot || 0)), w = r * (0.06 + 0.09 * (q.w || 0) + 0.05 * (q.hot || 0));
    cue = { sc: q.sc, al: bright * Math.min(1, app * 3), w };
  } else if (o.u != null && o.u >= 0 && o.u <= 1.0001 && fade <= 0){
    const u = clamp(o.u, 0, 1);
    cue = { sc: 1.14 + (o.cueFar != null ? o.cueFar : kind === 'giant' ? 0.75 : 1.0) * (1 - u), al: (0.35 + 0.65 * u) * Math.min(1, app * 2), w: r * (0.07 + 0.09 * u) };
  }
  if (cue){
    c.globalAlpha = cue.al; c.lineJoin = 'round';
    c.beginPath(); hexPath(c, r, cue.sc); c.strokeStyle = INK(); c.lineWidth = cue.w + Math.max(2, r * 0.05); c.stroke();
    c.strokeStyle = o.ring ? color(o.ring) : color('earth.snow'); c.lineWidth = cue.w; c.stroke();
    c.globalAlpha = 1;
  }
  /* the landing ring: on the beat a ring spreads out from the pad and fades (a pulse of light) */
  if (o.land != null && o.land >= 0 && o.land < 1 && fade <= 0){
    const e = 1 - (1 - o.land) * (1 - o.land);
    c.globalAlpha = 0.7 * (1 - o.land); c.lineJoin = 'round'; c.beginPath(); hexPath(c, r, 1.12 + 0.55 * e);
    c.strokeStyle = o.ring ? color(o.ring) : color('earth.snow'); c.lineWidth = r * (0.12 * (1 - o.land) + 0.02); c.stroke(); c.globalAlpha = 1;
  }
  c.globalAlpha = a;
  c.scale(s * r / rb, s * r / rb);
  const key = 'gb|hex|' + kind + '|' + hex + '|' + rb + '|' + K, sp = sprite(key, size * K, size * K, (g, w, h) => { g.translate(w / 2, h / 2); g.scale(K, K); paintHex(g, rb, hex, kind); });
  if (sp) c.drawImage(sp, -pad, -pad, size, size);
  else paintHex(c, rb, hex, kind);
  if ((o.pulse || 0) > 0.6){ c.globalAlpha = 0.25 * (o.pulse || 0) * a; c.fillStyle = color('earth.snow'); c.beginPath(); hexPath(c, rb, 1); c.fill(); }
  c.restore();
}

/* the cue alone (the closing hexagon outline, cueStep) at (x, y) round a pad of radius r: for a target that is not a pad (the clap's meeting point) */
export function drawCue(c, x, y, r, q, ring, app = 1){
  if (!q) return;
  const bright = Math.min(1, (q.a || 1) + 0.35 * (q.hot || 0)), w = r * (0.06 + 0.09 * (q.w || 0) + 0.05 * (q.hot || 0));
  c.save(); c.translate(x, y); c.globalAlpha = bright * Math.min(1, app * 3); c.lineJoin = 'round';
  c.beginPath(); hexPath(c, r, q.sc); c.strokeStyle = INK(); c.lineWidth = w + Math.max(2, r * 0.05); c.stroke();
  c.strokeStyle = ring ? color(ring) : color('earth.snow'); c.lineWidth = w; c.stroke();
  c.restore();
}

