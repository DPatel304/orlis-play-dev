/* Juice: the small things that make a flat 2D game feel alive. One dependency-free toolkit; a game takes what it needs.

   WHAT IT IS (docs/juice.md has the long version: when to use each piece, what it costs, where Tiny Dash wires it in)
     easing       easeOutBack, easeOutElastic (gentle), easeInOutCubic, easeOutQuad, spring(k, damping), a tiny tween manager. No linear motion.
     squash       jumpPose(t, air): the whole jump (crouch, launch stretch, air stretch, landing squash, settle) as { sx, sy, dy }; landSquash(u);
                  boing(t): a pop-in scale with overshoot.
     particles    fx = createFx(): pooled (no allocation per frame), drawn from cached sprites. sparkle (collect burst), dust (landing puff), confetti,
                  speed lines, star trail. Each preset has its own cap, so four players at once cannot blow up the cost.
     fly-up       createFlyUps(): a "+1" that flies on a curve from a point to a target (the score pill); pillBump(t): the pill's pop.
     hit-stop     createHitStop(): a time scale for the game's step; never more than 0.1 s behind the real clock.
     camera life  createCameraLife(): the run bob, a push-in, a gentle capped shake, an eased pan, as one transform offset.
     idle life    idleOf(id, t): a wobble, breathe, blink and sway per object, seeded by its id so the world is not in lockstep.
     UI juice     cardBounce(age), clockPulse(left, t), starLand(i, age).

   RULES kept here: flat house style (a flat fill per particle, no gradients, no blur), colours by palette NAME only (assets.color()), no unseeded randomness
   (a seeded generator, so a replay is the same), no allocation in step/draw (typed arrays and reused objects), nothing reads the camera's picture.
   Drawing only: nothing in here changes what a game counts (hits, scores, jumps); hit-stop scales the step's dt and nothing else.

   Units: positions and sizes are canvas pixels at the size the game draws; `scale` (H / 1080) sizes the particles. Times are seconds. */
import { color } from '../games/assets/palette.js';
import { sprite } from './draw-cache.js';
import { clamp, lerp } from '../math.js';

const TAU = Math.PI * 2;
export const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;

/* ====================================================================== easing: every curve maps 0 -> 0 and 1 -> 1 */
export const easeOutQuad = (t) => { t = clamp01(t); return 1 - (1 - t) * (1 - t); };
export const easeOutCubic = (t) => { t = clamp01(t); return 1 - (1 - t) ** 3; };
export const easeInOutCubic = (t) => { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
/* overshoots to about 1 + 0.1 * s on the way (s = 1: 10 percent, the classic back) and settles at 1 */
export const easeOutBack = (t, s = 1.70158) => { t = clamp01(t); const u = t - 1; return 1 + u * u * ((s + 1) * u + s); };
/* a gentle elastic: one soft overshoot (about 11 percent) and a smaller one back, then rest. Exactly 0 at 0 and 1 at 1. */
export function easeOutElastic(t){
  if (t <= 0) return 0; if (t >= 1) return 1;
  const raw = (u) => 1 - Math.exp(-7 * u) * Math.cos(3.2 * Math.PI * u);
  return raw(t) / raw(1);
}

/* A spring: x chases `target`. k = stiffness (about 120 to 300), damping (about 8 to 24; below 2 * sqrt(k) it overshoots).
   Stable: dt is cut into steps of at most 1/120 s. Use s.to(target), s.step(dt), read s.x and s.v. */
export function spring(k = 170, damping = 14, x = 0){
  const s = { k, damping, x, v: 0, target: x,
    to(t){ s.target = t; return s; },
    set(v){ s.x = s.target = v; s.v = 0; return s; },
    step(dt){
      let n = Math.max(1, Math.ceil(dt * 120)); const h = dt / n;
      for (let i = 0; i < n; i++){ s.v += (-s.k * (s.x - s.target) - s.damping * s.v) * h; s.x += s.v * h; }
      return s.x;
    },
    get settled(){ return Math.abs(s.x - s.target) < 1e-3 && Math.abs(s.v) < 1e-2; }
  };
  return s;
}

/* A tiny tween manager: add({ from, to, dur, ease, delay, onUpdate(v), onDone() }), then step(dt) each frame. Tweens are reused from a free list
   (the objects are not allocated again once the pool has warmed up). ease defaults to easeInOutCubic: nothing here is linear unless you pass it. */
export function createTweens(){
  const live = [], free = [];
  return {
    add(o){
      const t = free.pop() || {};
      t.from = o.from ?? 0; t.to = o.to ?? 1; t.dur = Math.max(1e-3, o.dur ?? 0.3); t.ease = o.ease || easeInOutCubic; t.delay = o.delay || 0; t.age = 0;
      t.onUpdate = o.onUpdate || null; t.onDone = o.onDone || null; t.v = t.from;
      live.push(t); return t;
    },
    step(dt){
      for (let i = live.length - 1; i >= 0; i--){
        const t = live[i]; t.age += dt;
        const u = (t.age - t.delay) / t.dur;
        if (u < 0) continue;
        t.v = lerp(t.from, t.to, t.ease(u));
        if (t.onUpdate) t.onUpdate(t.v);
        if (u >= 1){ live[i] = live[live.length - 1]; live.pop(); const d = t.onDone; t.onUpdate = t.onDone = null; free.push(t); if (d) d(); }
      }
    },
    clear(){ while (live.length) free.push(live.pop()); },
    get count(){ return live.length; }
  };
}

/* ====================================================================== squash and stretch */
/* The whole jump as a scale about the FEET: { sx, sy, dy } with dy in object heights (positive = down; a crouch sinks the body a little).
   t: seconds since take-off. air: how long this jump stays in the air (the game knows; about 0.5 to 1.1 s). Neutral (1, 1, 0) at t = 0 and
   again 0.45 s after landing; every step between is eased from key to key, so the curve has no jump in it (a test walks it).
     crouch (the first 40 ms, hidden in the push) -> launch stretch -> air stretch easing to round at the top -> falling stretch
     -> landing squash -> a bounce back past round -> settle.
   Volume is kept about the same: wide when short, narrow when tall. */
const K = [];           /* the key table is rebuilt in place for each call: no allocation */
const OUT_POSE = { sx: 1, sy: 1, dy: 0 };
export function jumpPose(t, air = 0.7, out = OUT_POSE){
  const f = Math.min(1, air / 0.45), a = Math.max(0.12, air);
  /* [time, sx, sy, dy] */
  const tc = 0.04 * f, tl = 0.11 * f, tt = a * 0.5, tf = Math.max(tl + 0.02, a - 0.06), ts = a + 0.06, tb = a + 0.17, tr = a + 0.30, te = a + 0.45;
  const k = K; let n = 0;
  const put = (tm, sx, sy, dy) => { const r = k[n] || (k[n] = [0, 1, 1, 0]); r[0] = tm; r[1] = sx; r[2] = sy; r[3] = dy; n++; };
  put(0, 1, 1, 0); put(tc, 1.10, 0.88, 0.05); put(tl, 0.86, 1.22, -0.02); put(tt, 0.97, 1.05, 0); put(tf, 0.93, 1.10, 0); put(a, 0.93, 1.10, 0);
  put(ts, 1.28, 0.70, 0); put(tb, 0.92, 1.10, 0); put(tr, 1.04, 0.97, 0); put(te, 1, 1, 0);
  if (t <= 0 || t >= te){ out.sx = 1; out.sy = 1; out.dy = 0; return out; }
  let i = 1; while (i < n - 1 && t > k[i][0]) i++;
  const p = k[i - 1], q = k[i], u = (t - p[0]) / Math.max(1e-4, q[0] - p[0]);
  /* the landing squash is a sharp hit (ease out into it), the rest is smooth */
  const e = i === 6 ? easeOutQuad(u) : easeInOutCubic(u);
  out.sx = lerp(p[1], q[1], e); out.sy = lerp(p[2], q[2], e); out.dy = lerp(p[3], q[3], e);
  return out;
}
/* A landing squash for any object (a block falling into place, a crate set down): u = seconds since it touched, power 0..1.5. { sx, sy } about the
   base. At u = 0 it is at its flattest (1 - 0.28 * power); it springs back past round once and is round by 0.5 s. */
const OUT_SQ = { sx: 1, sy: 1 };
export function landSquash(u, power = 1, out = OUT_SQ){
  if (u < 0 || u >= 0.5){ out.sx = 1; out.sy = 1; return out; }
  const d = 1 - u / 0.5, w = u * 17;
  const y = 1 - 0.28 * power * d * d * Math.cos(w);
  out.sy = y; out.sx = 1 / Math.sqrt(y);
  if (u > 0.45){ const m = (u - 0.45) / 0.05; out.sy = lerp(out.sy, 1, m); out.sx = lerp(out.sx, 1, m); }
  return out;
}
/* A pop-in scale with overshoot: 0 at t = 0, about 1.12 on the way, 1 at dur. (A new thing arriving; never just a fade.) */
export function boing(t, dur = 0.38, over = 1.9){ return t <= 0 ? 0 : t >= dur ? 1 : easeOutBack(t / dur, over); }

/* ====================================================================== particles */
/* Presets and their caps (the most live at one time; a burst past the cap is trimmed, so four players cannot multiply the cost). */
export const CAPS = { sparkle: 72, dust: 40, confetti: 96, lines: 20, trail: 48 };
const KIND = { sparkle: 0, dust: 1, confetti: 2, lines: 3, trail: 4 };
const KINDS = ['sparkle', 'dust', 'confetti', 'lines', 'trail'];
const POOL = CAPS.sparkle + CAPS.dust + CAPS.confetti + CAPS.lines + CAPS.trail;
const CONFETTI = ['touch.cherry', 'touch.tangerine', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'touch.skyBlue', 'touch.grape', 'touch.bubblegum'];

/* a seeded generator (mulberry32): the same game makes the same puffs */
function rng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* The sprites: one small flat picture per (shape, colour), made once in the shared cache (a draw is a copy). Without a canvas (the tests' small DOM) the
   draw falls back to flat fills, so it never needs one. */
const R = 32;                                    /* sprite side in pixels; drawn scaled by the particle's size */
function paintShape(g, shape, hex){
  g.fillStyle = hex;
  if (shape === 'star'){ g.beginPath(); for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? R * 0.2 : R * 0.5; g.lineTo(R / 2 + Math.cos(a) * r, R / 2 + Math.sin(a) * r); } g.closePath(); g.fill(); }
  else if (shape === 'disc'){ g.beginPath(); g.arc(R / 2, R / 2, R * 0.46, 0, TAU); g.fill(); }
  else if (shape === 'bit'){ g.beginPath(); g.roundRect(R * 0.1, R * 0.3, R * 0.8, R * 0.4, R * 0.08); g.fill(); }
  else if (shape === 'streak'){ g.beginPath(); g.roundRect(0, R * 0.38, R, R * 0.24, R * 0.12); g.fill(); }
}
const spriteFor = (shape, hex) => sprite('juice|' + shape + '|' + hex, R, R, (g) => paintShape(g, shape, hex));

/* which shape each kind is drawn with */
const SHAPE = ['star', 'disc', 'bit', 'streak', 'star'];

/* fx = createFx({ scale, seed, reduced }): the particle system. Spawn with sparkle / dust / confetti / lines / trail, then step(dt) and draw(c) each frame.
   reduced: fewer particles for a calmer picture (a setting; a quarter of the count, no confetti spin). */
export function createFx({ scale = 1, seed = 1, reduced = false } = {}){
  const rand = rng(seed);
  const x = new Float32Array(POOL), y = new Float32Array(POOL), vx = new Float32Array(POOL), vy = new Float32Array(POOL);
  const age = new Float32Array(POOL), life = new Float32Array(POOL), size = new Float32Array(POOL), rot = new Float32Array(POOL), vr = new Float32Array(POOL);
  const grav = new Float32Array(POOL), drag = new Float32Array(POOL), kind = new Uint8Array(POOL), col = new Uint8Array(POOL), a0 = new Float32Array(POOL), grow = new Float32Array(POOL);
  const free = new Uint16Array(POOL), act = new Uint16Array(POOL);
  let nFree = POOL, nAct = 0;
  for (let i = 0; i < POOL; i++) free[i] = POOL - 1 - i;
  const live = new Uint16Array(KINDS.length);
  const names = [], hexes = [];
  const ci = (name) => { let i = names.indexOf(name); if (i < 0){ i = names.length; names.push(name); hexes.push(color(name)); } return i; };
  const sprs = new Map();
  const sp = (kd, ci2) => { const key = kd * 64 + ci2; let s = sprs.get(key); if (s === undefined){ s = spriteFor(SHAPE[kd], hexes[ci2]) || null; sprs.set(key, s); } return s; };
  const S = { scale, reduced };
  const q = reduced ? 0.25 : 1;

  function add(kd, px, py, pvx, pvy, lf, sz, cIdx, o){
    if (live[kd] >= CAPS[KINDS[kd]] || nFree === 0) return -1;
    const i = free[--nFree]; act[nAct++] = i; live[kd]++;
    x[i] = px; y[i] = py; vx[i] = pvx; vy[i] = pvy; age[i] = 0; life[i] = lf; size[i] = sz; kind[i] = kd; col[i] = cIdx;
    rot[i] = o && o.rot || 0; vr[i] = o && o.vr || 0; grav[i] = o && o.grav || 0; drag[i] = o && o.drag || 0; a0[i] = o && o.a != null ? o.a : 1; grow[i] = o && o.grow || 0;
    return i;
  }
  const OPT = { rot: 0, vr: 0, grav: 0, drag: 0, a: 1, grow: 0 };     /* (one reused options object for the presets' own spawns) */
  const opt = (rot, vr, grav, drag, a, grow) => { OPT.rot = rot; OPT.vr = vr; OPT.grav = grav; OPT.drag = drag; OPT.a = a; OPT.grow = grow; return OPT; };

  /* a collect burst: little stars and dots in the treat's colour (and a pale one) flying out, slowing, shrinking. n about 12. */
  S.sparkle = (px, py, name = 'touch.sunflower', n = 12) => {
    const c1 = ci(name), c2 = ci('earth.snow'), u = scale, m = Math.max(1, Math.round(n * q));
    for (let i = 0; i < m; i++){
      const ang = (i + rand() * 0.8) / m * TAU, sp0 = (240 + rand() * 260) * u, big = i % 3 === 0;
      add(0, px, py, Math.cos(ang) * sp0, Math.sin(ang) * sp0 - 60 * u, 0.42 + rand() * 0.22, (big ? 30 : 16) * u * (0.8 + rand() * 0.5), i % 4 === 3 ? c2 : c1, opt(rand() * 3, (rand() - 0.5) * 6, 380 * u, 3.2, 1, 0));
    }
  };
  /* a puff where feet land: three to five soft round clouds drifting out sideways and up a little, growing and fading. dir: -1 or 1 to push to one side. */
  S.dust = (px, py, dir = 0, name = 'earth.sand', n = 5) => {
    const c1 = ci(name), u = scale, m = Math.max(2, Math.round(n * q));
    for (let i = 0; i < m; i++){
      const side = dir || (i % 2 ? 1 : -1), j = rand();
      add(1, px + side * (6 + 10 * j) * u, py - 4 * u, side * (60 + 120 * j) * u, -(20 + 50 * rand()) * u, 0.4 + rand() * 0.2, (24 + 18 * rand()) * u, c1, opt(0, 0, -10 * u, 3.4, 0.85, 18 * u));
    }
  };
  /* confetti: bits in the touch colours thrown up from (px, py), spinning and tumbling down (gravity), fading in the last quarter. n about 40.
     size: bigger pieces for a close camera (the pool holds CAPS.confetti at once, so a big moment uses fewer, bigger pieces) */
  S.confetti = (px, py, n = 40, spread = 1, size = 1) => {
    const u = scale, m = Math.max(2, Math.round(n * q));
    for (let i = 0; i < m; i++){
      const ang = -Math.PI / 2 + (rand() - 0.5) * 2.3 * spread, sp0 = (420 + rand() * 640) * u;
      add(2, px + (rand() - 0.5) * 30 * u, py, Math.cos(ang) * sp0, Math.sin(ang) * sp0, 1.5 + rand() * 0.9, (18 + rand() * 12) * u * size, ci(CONFETTI[(i * 3 + (rand() * 8 | 0)) % 8]), opt(rand() * TAU, reduced ? 0 : (rand() - 0.5) * 14, 900 * u, 1.3, 1, 0));
    }
  };
  /* soft speed lines: pale streaks along the edges flying past; call each frame while running fast. amount 0..1 (how many). W, H: the picture. */
  S.lines = (dt, W, H, amount = 1, dirX = -1) => {
    const rate = amount * 26 * q;                   /* lines a second */
    S._ln = (S._ln || 0) + rate * dt;
    while (S._ln >= 1){
      S._ln -= 1;
      const top = rand() < 0.5, yy = top ? H * (0.04 + rand() * 0.2) : H * (0.78 + rand() * 0.18), xx = dirX < 0 ? W * (0.55 + rand() * 0.5) : -W * (0.05 + rand() * 0.5);
      add(3, xx, yy, dirX * (1500 + rand() * 900) * scale, 0, 0.32 + rand() * 0.18, (110 + rand() * 140) * scale, ci('shade.light'), opt(0, 0, 0, 0, 0.8, 0));
    }
  };
  /* a small star trail: call each frame with the thing's position; it leaves a star about every 40 ms that shrinks and drifts down. */
  S.trail = (dt, px, py, name = 'touch.sunflower') => {
    S._tr = (S._tr || 0) + dt;
    if (S._tr >= 0.04 / Math.max(0.25, q)){
      S._tr = 0;
      add(4, px + (rand() - 0.5) * 8 * scale, py + (rand() - 0.5) * 8 * scale, (rand() - 0.5) * 60 * scale, 30 * scale, 0.5 + rand() * 0.15, (16 + rand() * 8) * scale, ci(name), opt(rand() * 2, (rand() - 0.5) * 4, 0, 1.5, 0.95, -8 * scale));
    }
  };

  S.step = (dt) => {
    if (dt > 0.05) dt = 0.05;
    for (let k = 0; k < nAct; k++){
      const i = act[k]; age[i] += dt;
      if (age[i] >= life[i]){ live[kind[i]]--; free[nFree++] = i; act[k] = act[--nAct]; k--; continue; }
      const dg = drag[i] > 0 ? Math.exp(-drag[i] * dt) : 1;
      vx[i] *= dg; vy[i] = vy[i] * dg + grav[i] * dt;
      x[i] += vx[i] * dt; y[i] += vy[i] * dt; rot[i] += vr[i] * dt;
    }
  };
  /* draw: one drawImage per particle (a copy of a small sprite), on whole-pixel positions where it is not turned. c.globalAlpha is restored. */
  S.draw = (c) => {
    if (!nAct) return;
    const ga = c.globalAlpha;
    for (let k = 0; k < nAct; k++){
      const i = act[k], kd = kind[i], u = age[i] / life[i];
      /* ease: fade out over the last 60 percent (sparkles: pop in at once); size follows */
      const fade = kd === 2 ? (u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25) : 1 - u * u;
      let sz = size[i] + grow[i] * u; if (sz < 0.5) continue;
      if (kd === 0 || kd === 4) sz *= 1 - 0.55 * u;
      c.globalAlpha = ga * a0[i] * fade;
      const s = sp(kd, col[i]);
      if (kd === 3){                                   /* a streak: stretched along x, no turn */
        if (s) c.drawImage(s, Math.round(x[i] - sz / 2), Math.round(y[i] - 13 * scale), sz, 26 * scale + 1);
        else { c.fillStyle = hexes[col[i]]; c.fillRect(Math.round(x[i] - sz / 2), Math.round(y[i] - 13 * scale), sz, 26 * scale + 1); }
      } else if (kd === 1){                            /* a round cloud: no turn needed */
        if (s) c.drawImage(s, Math.round(x[i] - sz / 2), Math.round(y[i] - sz / 2), sz, sz);
        else { c.fillStyle = hexes[col[i]]; c.beginPath(); c.arc(x[i], y[i], sz / 2, 0, TAU); c.fill(); }
      } else {                                         /* stars and confetti turn */
        c.save(); c.translate(x[i], y[i]); c.rotate(rot[i]);      /* (under the caller's transform: the pixel-ratio scale, or a half-size backdrop's) */
        if (kd === 2) {                                /* confetti flips: its height follows a spin so it looks to tumble in 3D */
          const fl = Math.cos(age[i] * 9 + i);
          const w = sz, h = sz * 0.55 * (0.25 + 0.75 * Math.abs(fl));
          if (s) c.drawImage(s, -w / 2, -h / 2, w, h); else { c.fillStyle = hexes[col[i]]; c.fillRect(-w / 2, -h / 2, w, h); }
        } else if (s) c.drawImage(s, -sz / 2, -sz / 2, sz, sz);
        else { c.fillStyle = hexes[col[i]]; c.fillRect(-sz / 3, -sz / 3, sz * 0.66, sz * 0.66); }
        c.restore();
      }
    }
    c.globalAlpha = ga;
  };
  S.clear = () => { nAct = 0; nFree = POOL; for (let i = 0; i < POOL; i++) free[i] = POOL - 1 - i; live.fill(0); };
  S.count = (name) => name ? live[KIND[name]] : nAct;
  S.pool = POOL;
  return S;
}

/* NOTE on draw(): particles are drawn under whatever transform the caller has (the screen's pixel-ratio scale, a half-size backdrop's, a camera offset) and leave it as they found it
   (a turned one is drawn between save and restore). Never reset it to the identity: that threw the scale away and drew the rest of the frame small in a corner. */
/* ====================================================================== score fly-up */
/* "+1" flying from where a thing was caught to the player's score pill, on a curve (a bow up and out, then in), with a pop at the start and a shrink at the
   end. fly = createFlyUps({ scale }): fly.spawn(x0, y0, x1, y1, { text, color, dur, delay, who }), fly.step(dt, onArrive(who, text)), fly.draw(c). The "+1" is a
   small cached picture, so a draw is a copy. At most 16 at once (the oldest is dropped). */
export function createFlyUps({ scale = 1 } = {}){
  const MAX = 16, it = Array.from({ length: MAX }, () => ({ on: false, x0: 0, y0: 0, x1: 0, y1: 0, age: 0, dur: 0.8, text: '', hex: '', who: 0, delay: 0, x: 0, y: 0, s: 0 }));
  const F = { scale, items: it };
  const label = (text, hex) => sprite('juice|fly|' + text + '|' + hex, Math.ceil(120 * scale), Math.ceil(64 * scale), (g, w, h) => {
    g.font = `700 ${Math.round(46 * scale)}px Fredoka, Outfit, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 9 * scale; g.strokeStyle = color('shade.ink'); g.strokeText(text, w / 2, h / 2 + 2 * scale);
    g.fillStyle = hex; g.fillText(text, w / 2, h / 2 + 2 * scale);
  });
  F.spawn = (x0, y0, x1, y1, { text = '+1', colorName = 'touch.sunflower', dur = 0.85, delay = 0, who = 0 } = {}) => {
    let s = it.find(o => !o.on); if (!s){ s = it.reduce((a, b) => b.age > a.age ? b : a); }
    s.on = true; s.x0 = x0; s.y0 = y0; s.x1 = x1; s.y1 = y1; s.age = 0; s.dur = dur; s.delay = delay; s.text = text; s.hex = color(colorName); s.who = who; s.x = x0; s.y = y0; s.s = 0;
  };
  /* the position along the curve at u (0..1): out quickly and up (easeOut), then in (ease in-out), bowed by a control point above the midpoint */
  const at = (s, u) => {
    const e = easeInOutCubic(u), cx = lerp(s.x0, s.x1, 0.35), cy = Math.min(s.y0, s.y1) - 120 * scale - Math.abs(s.x1 - s.x0) * 0.08;
    const a = (1 - e) * (1 - e), b = 2 * (1 - e) * e, d = e * e;
    return [a * s.x0 + b * cx + d * s.x1, a * s.y0 + b * cy + d * s.y1];
  };
  F.step = (dt, onArrive) => {
    for (const s of it){
      if (!s.on) continue;
      s.age += dt; if (s.age < s.delay) continue;
      const u = clamp01((s.age - s.delay) / s.dur), p = at(s, u);
      s.x = p[0]; s.y = p[1];
      s.s = u < 0.18 ? easeOutBack(u / 0.18, 2.6) : u > 0.8 ? lerp(1, 0.55, easeOutQuad((u - 0.8) / 0.2)) : 1;
      if (u >= 1){ s.on = false; if (onArrive) onArrive(s.who, s.text); }
    }
  };
  F.draw = (c) => {
    for (const s of it){
      if (!s.on || s.age < s.delay) continue;
      const pic = label(s.text, s.hex), w = pic ? pic.width : 120 * scale, h = pic ? pic.height : 64 * scale, k = s.s;
      if (pic) c.drawImage(pic, Math.round(s.x - w * k / 2), Math.round(s.y - h * k / 2), w * k, h * k);
    }
  };
  F.count = () => { let n = 0; for (const s of it) if (s.on) n++; return n; };
  return F;
}
/* The pill's pop when a point lands: t = seconds since it landed. 1 at rest; up to about 1.2 and a gentle settle by 0.45 s. */
export function pillBump(t){
  if (t < 0 || t >= 0.45) return 1;
  return t < 0.05 ? 1 + 0.2 * easeOutQuad(t / 0.05) : 1 + 0.2 * (1 - easeOutElastic((t - 0.05) / 0.4));
}

/* ====================================================================== hit-stop */
/* hs = createHitStop(): the step's time scale. hs.trigger(ms = 65) starts a near-freeze (clamped to 50..60 ms of REAL time; the scale is 0.05, not 0,
   so the world never stops dead), then eases back to 1 over 80 ms. Use  dt = hs.step(realDt)  and give the game dt: it is at most 0.1 s behind the real
   clock, whatever is triggered (a cooldown of 0.35 s keeps a run of hits from chaining stalls). Drawing is not scaled: only the game's time. */
export const HITSTOP = { minScale: 0.05, freezeMin: 0.05, freezeMax: 0.06, ease: 0.08, cooldown: 0.35, maxLag: 0.1 };
export function createHitStop({ enabled = true } = {}){
  const H = { enabled, real: 0, age: 1e9, freeze: 0, cool: 0, lag: 0, scale: 1,
    trigger(ms = 65){ if (!H.enabled || H.cool > 0 || H.age < H.freeze + HITSTOP.ease) return false; H.freeze = clamp(ms / 1000, HITSTOP.freezeMin, HITSTOP.freezeMax); H.age = 0; H.cool = HITSTOP.cooldown; return true; },
    step(dt){
      H.cool = Math.max(0, H.cool - dt);
      let sc = 1;
      if (H.age < H.freeze + HITSTOP.ease){
        sc = H.age < H.freeze ? HITSTOP.minScale : lerp(HITSTOP.minScale, 1, easeOutQuad((H.age - H.freeze) / HITSTOP.ease));
        H.age += dt;
      }
      H.scale = sc; H.lag += dt * (1 - sc);
      if (sc === 1) H.lag = 0;
      return dt * sc;
    },
    get active(){ return H.age < H.freeze + HITSTOP.ease; }
  };
  return H;
}

/* ====================================================================== camera life */
/* cl = createCameraLife({ W, H, seed }): a transform offset for the whole picture. Every piece is small and kid-friendly (no rotation, no flashes).
     cl.bob(amount 0..1)          the run bob: a gentle up-down at the step cadence (3 steps a second), at most 0.4 percent of the height
     cl.pushIn(amount, dur)       a push-in: zooms up to 3 percent, holds, eases back (a big moment)
     cl.shake(amp 0..1, dur)      a small shake: at most 0.8 percent of the height, an eased decay to exactly 0 within dur (at most 0.6 s)
     cl.panTo(x, y, dur)          a smooth eased pan, in pixels
   cl.step(dt) then cl.apply(c) (translate + scale about the middle; call c.save() / c.restore() around it) or read cl.x, cl.y, cl.zoom. */
export const CAMERA = { bobAmp: 0.004, bobHz: 3, shakeMax: 0.008, shakeDurMax: 0.6, pushMax: 0.03 };
export function createCameraLife({ W = 1920, H = 1080 } = {}){
  const C = { W, H, x: 0, y: 0, zoom: 1, t: 0, bobK: 0, bobTo: 0, shakeAmp: 0, shakeAge: 1, shakeDur: 0.4, pushK: 0, pushAge: 1, pushDur: 0.6, panFrom: [0, 0], panTo_: [0, 0], panAge: 1, panDur: 0.8, panX: 0, panY: 0 };
  C.bob = (a) => { C.bobTo = clamp01(a); };
  C.pushIn = (amount = 0.5, dur = 0.7) => { C.pushK = clamp01(amount); C.pushAge = 0; C.pushDur = clamp(dur, 0.2, 2); };
  C.shake = (amp = 0.5, dur = 0.35) => {
    const a = clamp01(amp) * CAMERA.shakeMax * C.H;
    if (C.shakeAge < C.shakeDur && a < C.shakeAmp * (1 - C.shakeAge / C.shakeDur)) return;      /* (a smaller shake never cuts a bigger one short) */
    C.shakeAmp = a; C.shakeAge = 0; C.shakeDur = clamp(dur, 0.1, CAMERA.shakeDurMax);
  };
  C.panTo = (x, y, dur = 0.8) => { C.panFrom[0] = C.panX; C.panFrom[1] = C.panY; C.panTo_[0] = x; C.panTo_[1] = y; C.panAge = 0; C.panDur = Math.max(0.1, dur); };
  C.step = (dt) => {
    C.t += dt;
    C.bobK += (C.bobTo - C.bobK) * (1 - Math.exp(-6 * dt));
    let x = 0, y = 0, z = 1;
    if (C.bobK > 0.001) y += Math.sin(C.t * TAU * CAMERA.bobHz / 2) * CAMERA.bobAmp * C.H * C.bobK;
    if (C.shakeAge < C.shakeDur){
      C.shakeAge += dt;
      const u = clamp01(C.shakeAge / C.shakeDur), d = (1 - u) * (1 - u), k = C.shakeAmp * d * (C.shakeAge < C.shakeDur ? 1 : 0);
      x += Math.sin(C.t * 53) * k; y += Math.sin(C.t * 41 + 1.3) * k * 0.8;
    }
    if (C.pushAge < C.pushDur){
      C.pushAge += dt;
      const u = clamp01(C.pushAge / C.pushDur), e = u < 0.3 ? easeOutCubic(u / 0.3) : 1 - easeInOutCubic((u - 0.3) / 0.7);
      z += CAMERA.pushMax * C.pushK * e;
    }
    if (C.panAge < C.panDur){ C.panAge += dt; const e = easeInOutCubic(C.panAge / C.panDur); C.panX = lerp(C.panFrom[0], C.panTo_[0], e); C.panY = lerp(C.panFrom[1], C.panTo_[1], e); }
    /* (a bob or shake moves the picture, so it is also grown just enough that its edge never shows: 2 * offset / size) */
    z *= 1 + 2 * Math.max(Math.abs(x) / C.W, Math.abs(y) / C.H);
    C.x = x + C.panX; C.y = y + C.panY; C.zoom = z;
  };
  /* (a push-in scales about the middle: translate there, scale, translate back, then the offset) */
  C.apply = (c) => { c.translate(C.W / 2 + C.x, C.H / 2 + C.y); if (C.zoom !== 1) c.scale(C.zoom, C.zoom); c.translate(-C.W / 2, -C.H / 2); };
  return C;
}

/* ====================================================================== idle life */
/* idleOf(id, t, o): a little life for a thing that would otherwise be still, from its id (a string or number): the same id always moves the same way, and
   different ids are out of step. Writes into o (or a shared object) and returns { sway (radians, about the base), wobble (a share of its height, a
   sideways lean at the top), breathe (a scale on its height about the base, around 1), blink (0 open .. 1 shut; a blink about every 2.5 to 5 s, 0.14 s long) }.
   All small: sway at most 0.035 rad, breathe within 2.5 percent. */
const OUT_IDLE = { sway: 0, wobble: 0, breathe: 1, blink: 0 };
export function hashId(id){ const s = String(id); let h = 2166136261; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; }
export function idleOf(id, t, o = OUT_IDLE, { amount = 1 } = {}){
  const h = hashId(id), p1 = (h & 1023) / 1024 * TAU, p2 = ((h >>> 10) & 1023) / 1024 * TAU, p3 = ((h >>> 20) & 1023) / 1024 * TAU;
  const f1 = 0.45 + ((h >>> 3) & 7) * 0.05, f2 = 0.8 + ((h >>> 6) & 7) * 0.06, f3 = 0.6 + ((h >>> 9) & 7) * 0.05;
  o.sway = Math.sin(t * TAU * f1 + p1) * 0.03 * amount;
  o.wobble = Math.sin(t * TAU * f2 + p2) * 0.012 * amount;
  o.breathe = 1 + Math.sin(t * TAU * f3 + p3) * 0.02 * amount;
  const period = 2.5 + ((h >>> 12) & 255) / 255 * 2.5, ph = (t + p1) % period;
  o.blink = ph < 0.14 ? Math.sin(ph / 0.14 * Math.PI) : 0;
  return o;
}

/* ====================================================================== UI juice */
/* Cubo's card arriving: age = seconds since it started to arrive. Returns { slide (1 = fully off to its side, 0 = home; it overshoots a little past home),
   rot (radians, a wiggle that dies away), sc (a squash as it lands) }. Home and still by 0.9 s. */
const OUT_CARD = { slide: 0, rot: 0, sc: 1 };
export function cardBounce(age, out = OUT_CARD){
  if (age <= 0){ out.slide = 1; out.rot = 0; out.sc = 1; return out; }
  if (age >= 0.9){ out.slide = 0; out.rot = 0; out.sc = 1; return out; }
  const u = clamp01(age / 0.5);
  out.slide = 1 - easeOutBack(u, 1.9);
  const w = clamp01((age - 0.2) / 0.7);
  out.rot = Math.sin(age * 17) * 0.07 * (1 - w) * (1 - w) * clamp01(age / 0.2);
  out.sc = 1 + (age > 0.2 ? Math.sin((age - 0.2) * 20) * 0.05 * (1 - w) * (1 - w) : 0);
  return out;
}
/* The clock's last 10 seconds: left = seconds left (may be fractional). { sc, urgency (0..1: 0 above 10 s, 1 at 0 s), tint (0..1: how far toward the warm
   colour; only in the last 10 s) }. Each second the clock pops (up to 1.14, 1.2 in the last 3) and eases back; it never pops before the last 10. */
const OUT_CLOCK = { sc: 1, urgency: 0, tint: 0 };
export function clockPulse(left, out = OUT_CLOCK){
  if (left > 10 || left < 0){ out.sc = 1; out.urgency = left < 0 ? 1 : 0; out.tint = left < 0 ? 1 : 0; return out; }
  const into = left - Math.floor(left), since = 1 - into;                    /* seconds since the last whole second ticked over (0..1) */
  const pop = 1 - easeOutQuad(since / 0.35), amp = left <= 3 ? 0.2 : 0.14;
  out.sc = 1 + amp * clamp01(pop) * clamp01(since * 40);
  out.urgency = 1 - left / 10; out.tint = clamp01((10 - left) / 3);
  return out;
}
/* A results star landing: i = which star (0, 1, 2), age = seconds since the results began. { y (a share of the fall: 1 = high above, 0 = home),
   sc, rot, a (opacity), land (0..1, a short flash share at the moment it lands, for a burst) }. The stars come in turn, 0.4 s apart, from 0.3 s. */
const OUT_STAR = { y: 1, sc: 0, rot: 0, a: 0, land: 0 };
export function starLand(i, age, out = OUT_STAR){
  const t0 = 0.3 + i * 0.4, u = (age - t0) / 0.55;
  if (u <= 0){ out.y = 1; out.sc = 0; out.rot = -0.6; out.a = 0; out.land = 0; return out; }
  const e = easeOutBack(Math.min(1, u), 1.5);
  out.y = u >= 1 ? 0 : 1 - e; out.a = clamp01(u * 6);
  out.rot = lerp(-0.6, 0, easeOutCubic(u));
  /* big while falling in (1.6), settles to 1 with a squash pulse as it lands */
  const s = u >= 1 ? 1 : lerp(1.6, 1, easeOutQuad(u / 1));
  const pulse = u >= 1 ? Math.max(0, 1 - (age - t0 - 0.55) / 0.35) : 0;
  out.sc = s + 0.18 * pulse * Math.sin(pulse * 9);
  out.land = u >= 1 && age - t0 - 0.55 < 0.18 ? 1 - (age - t0 - 0.55) / 0.18 : 0;
  return out;
}
