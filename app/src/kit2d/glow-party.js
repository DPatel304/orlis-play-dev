/* The art of Glow Beats (docs/glow-beats/README.md): a night-time glow party seen straight on, and the party is TRAVELLING: a starry sky over soft hills, a glowing road in perspective running to a
   vanishing point just under the hills, its tile rows flowing toward the viewer ON THE SONG'S BEAT, posts of light along both edges, light ARCHES (rounded gates of glowing bulbs) that grow from the
   horizon and sweep overhead one per bar, soft speed streaks in the drops, string lights across the top, a moon in the breakdown; and the round glowing drum pads the children tap (drawn in THEIR
   colour, the brightest things on the screen).
   THE SPEED follows the song's sections (grid.sections), never seconds written by hand, and is counted in ROWS PER BEAT so the flow is locked to the beat grid (audio/beat.js): a cruise is one row a beat
   (exactly one row passes on every beat, the tiles' lit checker flips with it), a rush two or three, a glide half a row; every change of speed is a smooth ramp whose length makes it add up to a whole number
   of rows, so after a ramp the rows are on the beat again. Everything is a pure function of the time (roadDist(t), roadSpeed(t)): any picture can be drawn at any time, and the arches are placed in the
   road's own distance so each one passes overhead exactly on a downbeat.
   Same rules as kit2d/raft.js: palette names only (color / alpha / tone), one base colour per object with shade and light by rule, a thin ink edge on the touchables (the pads) and never on
   scenery. The background is calmer than the players (dark night colours, soft tiles, arches and posts in pale toy and night colours that are not the player colours); player colours are only on what IS a
   player (the pads and orbs of a child) and come in as arguments.
   `st.reduced` (the system's reduced-motion setting): the scene is still: a static road with arches standing, no flowing, no streaks, nothing pulsing on the beat.
   Big pictures (the sky, the hills, the road) are baked once with sprite() and laid down; the moving parts (a dozen row lines, a few dozen tiles, a dozen posts, a few arches of bulbs, a few streaks) are
   cheap fills and strokes. Each drawer saves and restores the canvas state, so the transform is left exactly as found (test/dpr-transform.test.mjs). Nothing here knows about the game. */
import { color, alpha, tone, sprite } from './index.js';
import { beatAt, pulseOf, SOFT } from '../audio/beat.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const INK = () => color('shade.ink');
const hexA = (hex, a) => {
  const h = String(hex).replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h.slice(0, 6), 16) || 0;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
/* the pixel ratio the canvas is drawn at (so a baked picture is made at the pixels it is laid down at); 1 where the canvas cannot say */
const scaleOf = (c) => { try { const a = Number(c.getTransform && c.getTransform().a); return a > 1.05 ? Math.min(3, Math.ceil(a - 0.05)) : 1; } catch (e){ return 1; } };

/* a picture baked once at `k` x its size and laid down at (x, y) of size w x h; painted straight onto the canvas when nothing can be baked. paint(g, w, h) draws in the w x h box. */
function baked(c, key, x, y, w, h, paint){
  const k = scaleOf(c), s = sprite(key + '|' + k, w * k, h * k, (g, pw, ph) => { g.scale(k, k); paint(g, w, h); });
  if (s) c.drawImage(s, x, y, w, h);
  else { c.save(); c.translate(x, y); paint(c, w, h); c.restore(); }
}

/* the road's tile colours, calm night shades (never a player's colour, never a catchable's) */
export const FLOOR_COLS = ['space.nebula', 'sea.far', 'night.dusk', 'dusk.high', 'dusk.deep'];
/* the bulbs of the string lights across the top: toy colours */
export const BULB_COLS = ['toy.yellow', 'toy.pink', 'toy.orange', 'toy.green', 'toy.purple'];
/* the posts' lights and the arches' bulbs: pale night and warm toy colours, away from the player colours (blue, green, yellow, pink, purple) */
export const POST_COLS = ['sea.sunlit', 'dusk.rose', 'space.nebula', 'dusk.high'];
export const ARCH_SETS = [['toy.orange', 'earth.peach', 'dusk.rose'], ['sea.sunlit', 'earth.snow', 'space.nebula'], ['dusk.rose', 'toy.cream', 'sea.sunlit']];
export const FINISH_SET = ['ui.gold', 'toy.orange', 'earth.snow'];

/* the road in perspective: the vanishing point is the middle of the horizon (just under the hills); y(z) = horizon + span / z, so z = 1 is the bottom edge of the picture and the rows
   z = 1, 2, 3... are one row apart in the world; the road is `half` of the picture's width wide on each side of the middle at z = 1 */
export const ROAD = { y0: 0.62, half: 0.42, rows: 11, cols: 8, zFar: 16, zPass: 0.35, post: 1.1, lane: 0.7 };

/* ---------------------------------------------------------------------------------------------------------------------------- the speed
   Beats are counted from the song's first beat (n = 0 on it). The profile is made from the song's SECTIONS (grid.sections[i].t0), in rows a beat:
     intro, hook          1   a cruise: one row passes on every beat
     build (2)            1 -> 2 over the whole section
     drop (3)             2   the rush
     breakdown (4)        2 -> 0.5 over 4 beats, then a slow glide
     build 2 (5)          0.5 -> 2 over the whole section
     final drop (6)       2 -> 3 over 2 beats, then 3: the fastest
     ending (7)           3 -> 0 over 8 beats: it stops, under the finish arch
   A ramp of m beats from a to b travels m (a + b) / 2 rows (the smooth ease is symmetric), a whole number for each one here: after it, the rows are on the beat again. */
export const SPEEDS = { cruise: 1, rush: 2, glide: 0.5, final: 3 };
const profiles = new WeakMap();
function profileOf(grid){
  if (!grid || !grid.sections || grid.sections.length < 8) return null;
  if (profiles.has(grid)) return profiles.get(grid);
  const spb = 60 / grid.bpm, nb = (i) => Math.round((grid.sections[i].t0 - grid.firstBeat) / spb), S = SPEEDS;
  const seg = [
    [0, nb(2), S.cruise, S.cruise], [nb(2), nb(3), S.cruise, S.rush], [nb(3), nb(4), S.rush, S.rush],
    [nb(4), nb(4) + 4, S.rush, S.glide], [nb(4) + 4, nb(5), S.glide, S.glide], [nb(5), nb(6), S.glide, S.rush],
    [nb(6), nb(6) + 2, S.rush, S.final], [nb(6) + 2, nb(7), S.final, S.final], [nb(7), nb(7) + 8, S.final, 0], [nb(7) + 8, Infinity, 0, 0]
  ];
  const p = { seg, nb: Array.from({ length: grid.sections.length }, (_, i) => nb(i)), spb, stop: nb(7) + 8 };
  profiles.set(grid, p);
  return p;
}
const beatsOf = (t, grid) => (t - grid.firstBeat) / (60 / grid.bpm);
/* rows a beat at beat n */
function speedN(n, p){
  if (n < 0) return 1;
  for (const [a, b, s0, s1] of p.seg) if (n < b) return s0 === s1 ? s0 : s0 + (s1 - s0) * ease((n - a) / (b - a));
  return 0;
}
/* rows travelled from the first beat to beat n (before it, one row a beat) */
function distN(n, p){
  if (n < 0) return n;
  let d = 0;
  for (const [a, b, s0, s1] of p.seg){
    if (n <= a) break;
    const x = Math.min(n, b) - a;
    if (s0 === s1){ d += s0 * x; continue; }
    const len = b - a, u = x / len;
    d += s0 * x + (s1 - s0) * len * (u * u * u - u * u * u * u / 2);
  }
  return d;
}
/* the speed (rows a beat) and the distance (rows) at time t; a grid with no sections (a bare bpm) cruises */
export function roadSpeed(t, grid){ const p = profileOf(grid); return p ? speedN(beatsOf(t, grid), p) : 1; }
export function roadDist(t, grid){ const p = profileOf(grid); return p ? distN(beatsOf(t, grid), p) : grid ? beatsOf(t, grid) : t * 2; }

/* the arches: one passes overhead on a downbeat (zPass in front of the camera). [{ n: the beat it passes, from: when it may first show, kind }], from the sections:
   hook: every second bar (a calm road); build and drop: every bar; breakdown: none; build 2: a tunnel (one every 2 beats); final drop: every bar; ending: the one on its first beat, and the FINISH arch,
   which does not pass: the road stops under it. */
export function archesOf(grid){
  const p = profileOf(grid); if (!p) return [];
  /* (an arch that passes on a section's first beat comes up the section before, so it can be seen growing from the horizon as the section begins) */
  const S = grid.sections, out = [], add = (n, sec, kind = 'arch') => out.push({ n, from: S[n === p.nb[sec] ? sec - 1 : sec].t0, kind });
  for (let n = p.nb[1] + 8; n < p.nb[2]; n += 8) add(n, 1);
  for (let n = p.nb[2] + 4; n < p.nb[3]; n += 4) add(n, 2);
  for (let n = p.nb[3]; n < p.nb[4]; n += 4) add(n, 3);
  for (let n = p.nb[5] + 4; n < p.nb[6]; n += 2) add(n, 5, 'tunnel');
  for (let n = p.nb[6]; n < p.nb[7]; n += 4) add(n, 6);
  add(p.nb[7], 7);
  out.push({ n: p.stop, from: S[6].t0, kind: 'finish' });
  return out;
}
export const FINISH_Z = 1.25;

/* the road at time t: { D rows travelled, s rows a beat, arches: [{ z, kind, a, ci }] (z: how far ahead of the camera, in rows) } */
export function roadAt(t, grid, reduced = false){
  const p = profileOf(grid);
  if (reduced){
    /* still: the road at rest with three arches standing from the hook on, and the finish arch at the ending */
    const hook = p ? grid.sections[1].t0 : 0, end = p ? grid.sections[7].t0 : 1e9, out = [];
    if (t >= hook) for (const [z, ci] of [[2.6, 0], [5.2, 1], [8.6, 2]]) out.push({ z, kind: 'arch', a: 1, ci });
    if (t >= end) out.push({ z: FINISH_Z, kind: 'finish', a: 1, ci: 0 });
    return { D: 0, s: 0, arches: out };
  }
  const D = roadDist(t, grid), s = roadSpeed(t, grid), out = [];
  if (p) archesOf(grid).forEach((a, ci) => {
    const fade = clamp((t - a.from) / 1.2, 0, 1);
    if (fade <= 0) return;
    const dEnd = distN(a.n, p), z = a.kind === 'finish' ? dEnd + FINISH_Z - D : dEnd + ROAD.zPass - D;
    if (z < 0.3 || z > ROAD.zFar) return;
    out.push({ z, kind: a.kind, a: fade, ci });
  });
  return { D, s, arches: out };
}

/* ---------------------------------------------------------------------------------------------------------------------------- the backdrop
   Sky, stars, hills, the dark ground, the road's surface, its edges and lane lines (they all run to the vanishing point): one picture the size of the screen, baked once. */
function paintBack(g, W, H){
  const sky = H * ROAD.y0, span = H - sky, HW = W * ROAD.half, cx = W / 2;
  const gr = g.createLinearGradient(0, 0, 0, sky);
  gr.addColorStop(0, color('night.sky')); gr.addColorStop(0.7, color('night.dusk')); gr.addColorStop(1, color('dusk.deep'));
  g.fillStyle = gr; g.fillRect(0, 0, W, sky + 2);
  /* stars: a fixed little scatter (no random: the same every time) */
  g.fillStyle = color('night.star');
  for (let i = 0; i < 46; i++){
    const x = ((i * 0.6180339 * 7.31) % 1) * W, y = ((i * 0.7548776 * 3.17 + 0.11) % 1) * sky * 0.62, r = H * (0.0016 + ((i * 13) % 5) * 0.0004);
    g.globalAlpha = 0.45 + ((i * 7) % 5) * 0.1; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
  /* two rows of soft hills */
  g.fillStyle = color('night.farHills'); g.beginPath(); g.moveTo(0, sky);
  for (let i = 0; i <= 24; i++) g.lineTo(W * i / 24, sky * (0.8 - 0.05 * Math.sin(i * 0.9 + 0.4) - 0.03 * Math.sin(i * 2.1)));
  g.lineTo(W, sky); g.closePath(); g.fill();
  g.fillStyle = color('night.hills'); g.beginPath(); g.moveTo(0, sky);
  for (let i = 0; i <= 24; i++) g.lineTo(W * i / 24, sky * (0.9 - 0.045 * Math.sin(i * 0.7 + 2.2) - 0.025 * Math.sin(i * 1.7 + 1)));
  g.lineTo(W, sky); g.closePath(); g.fill();
  /* the dark ground on each side of the road */
  const fl = g.createLinearGradient(0, sky, 0, H);
  fl.addColorStop(0, color('night.grass')); fl.addColorStop(1, color('night.shade'));
  g.fillStyle = fl; g.fillRect(0, sky, W, H - sky);
  /* the road: a lighter night purple that fades into a haze toward the horizon */
  const rd = g.createLinearGradient(0, sky, 0, H);
  rd.addColorStop(0, alpha('dusk.deep', 0.55)); rd.addColorStop(0.25, alpha('space.glow', 0.8)); rd.addColorStop(1, color('space.glow'));
  g.fillStyle = rd; g.beginPath(); g.moveTo(cx, sky); g.lineTo(cx + HW, H); g.lineTo(cx - HW, H); g.closePath(); g.fill();
  /* the lane lines and the glowing edges, all running to the vanishing point */
  g.lineCap = 'round';
  g.strokeStyle = alpha('night.shade', 0.7); g.lineWidth = Math.max(1.5, H * 0.003);
  for (let i = 1; i < ROAD.cols; i++){ const x = cx + (i / ROAD.cols - 0.5) * 2 * HW; g.beginPath(); g.moveTo(cx, sky); g.lineTo(x, H); g.stroke(); }
  for (const s of [-1, 1]){
    g.strokeStyle = alpha('dusk.high', 0.28); g.lineWidth = Math.max(4, H * 0.016); g.beginPath(); g.moveTo(cx, sky); g.lineTo(cx + s * HW, H); g.stroke();
    g.strokeStyle = alpha('sea.sunlit', 0.75); g.lineWidth = Math.max(1.5, H * 0.005); g.beginPath(); g.moveTo(cx, sky); g.lineTo(cx + s * HW, H); g.stroke();
  }
  /* a soft haze along the horizon, where the road meets the hills */
  const hz = g.createLinearGradient(0, sky - H * 0.07, 0, sky + H * 0.05);
  hz.addColorStop(0, alpha('dusk.high', 0)); hz.addColorStop(0.55, alpha('dusk.high', 0.3)); hz.addColorStop(1, alpha('dusk.high', 0));
  g.fillStyle = hz; g.fillRect(0, sky - H * 0.07, W, H * 0.12);
}

/* a soft round glow in a colour (a bulb's halo, a pad's glow), baked at its size (for glows that stay one size) */
function glowDot(c, key, x, y, r, col, a){
  const k = scaleOf(c), size = Math.ceil(r * 2 * k), s = sprite('gb|glow|' + key + '|' + Math.round(r) + '|' + k, size, size, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, hexA(col, 1)); gr.addColorStop(0.35, hexA(col, 0.38)); gr.addColorStop(1, hexA(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  c.globalAlpha = a;
  if (s) c.drawImage(s, x - r, y - r, r * 2, r * 2);
  else { c.fillStyle = hexA(col, 0.35); c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
}
/* the same glow for things that grow and shrink as they travel: baked once at 64 px (per colour) and scaled when laid down */
function glowScaled(c, name, x, y, r, a){
  const k = scaleOf(c), size = 64 * k, s = sprite('gb|glow64|' + name + '|' + k, size, size, (g, w, h) => {
    const col = color(name), gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, hexA(col, 1)); gr.addColorStop(0.35, hexA(col, 0.38)); gr.addColorStop(1, hexA(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  if (!s || r < 1 || a <= 0.005) return;
  c.globalAlpha = a; c.drawImage(s, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
}

/* ---------------------------------------------------------------------------------------------------------------------------- the party
   st: { t, grid (the song: bpm, firstBeat, sections), reduced, wild 0..1 (the road goes bright), calm 0..1 (the breakdown: everything softer), moon 0..1 (the moon and the extra stars are out),
         road (optional: a road of its own { D, s, arches: [{ z, kind, a, ci }] } instead of the song's, for a still picture or the cover) } */
export function party(c, W, H, st){
  const t = st.t || 0, grid = st.grid, reduced = !!st.reduced, wild = clamp(st.wild || 0, 0, 1), calm = clamp(st.calm || 0, 0, 1);
  const b = grid ? beatAt(t, grid) : { beat: 0, phase: 0, downbeat: true, n: t * 2 };
  const pk = reduced ? 0 : pulseOf(b.phase), acc = pk * (b.downbeat ? 1 : SOFT);
  const sky = H * ROAD.y0, rs = st.road || roadAt(t, grid, reduced);
  c.save();
  baked(c, 'gb|back|' + W + 'x' + H, 0, 0, W, H, paintBack);
  /* twinkling stars, and the moon with its own stars once it is out */
  const moon = clamp(st.moon || 0, 0, 1);
  for (let i = 0; i < 14; i++){
    const x = ((i * 0.381966 * 5.7 + 0.07) % 1) * W, y = ((i * 0.618034 * 2.9 + 0.2) % 1) * sky * 0.55, tw = reduced ? 0.7 : 0.45 + 0.55 * Math.abs(Math.sin(t * (0.7 + (i % 5) * 0.23) + i));
    if (i >= 8 && moon <= 0) continue;
    c.globalAlpha = tw * (i >= 8 ? moon : 1); c.fillStyle = color('night.star'); c.beginPath(); c.arc(x, y, H * 0.0034, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  if (moon > 0.01){
    const mx = W * 0.86, my = H * (0.2 + 0.1 * (1 - ease(moon))), r = H * 0.062;
    c.globalAlpha = ease(moon);
    glowDot(c, 'moon', mx, my, r * 3.2, color('night.moon'), 0.55);
    c.fillStyle = color('night.moon'); c.beginPath(); c.arc(mx, my, r, 0, TAU); c.fill();
    c.fillStyle = alpha('sky.sunGlow', 0.45); c.beginPath(); c.arc(mx - r * 0.3, my - r * 0.15, r * 0.22, 0, TAU); c.arc(mx + r * 0.32, my + r * 0.28, r * 0.15, 0, TAU); c.fill();
    c.globalAlpha = 1;
  }
  /* speed streaks (a rush: stars stream out from the vanishing point), the glow at the end of the road, then the road's tiles and rows, the posts, the arches */
  const fast = reduced ? 0 : clamp((rs.s - 1.4) / 0.8, 0, 1) * (1 - calm);
  if (fast > 0.02) streaks(c, W, H, rs.D, fast);
  glowScaled(c, 'space.nebula', W / 2, sky, H * (0.3 + 0.1 * clamp(rs.s / 3, 0, 1)), (0.16 + 0.12 * clamp(rs.s / 3, 0, 1) + 0.1 * wild) * (1 - 0.4 * calm));
  roadTiles(c, W, H, rs, b, pk, acc, wild, calm, reduced);
  const archList = rs.arches.slice().sort((p, q) => q.z - p.z);
  roadPosts(c, W, H, rs, pk, calm, reduced);
  for (const a of archList) arch(c, W, H, a, pk, reduced, b.beat);
  /* two strings of party lights across the top */
  stringLights(c, W, H, t, b, reduced, calm);
  c.restore();
}

/* the road's tiles (a checker that lights on the beat, going on with the road) and the glowing row lines between them */
function roadTiles(c, W, H, rs, b, pk, acc, wild, calm, reduced){
  const sky = H * ROAD.y0, span = H - sky, HW = W * ROAD.half, cx = W / 2, cols = ROAD.cols, NR = ROAD.rows;
  const D = rs.D, fl = Math.floor(D), ph = D - fl, par = ((b.beat % 2) + 2) % 2, fastRows = clamp((rs.s - 1) / 2, 0, 1);
  const Y = (z) => sky + span / z;
  for (let j = 0; j < NR; j++){
    const za = Math.max(j + 1 - ph, 0.8), zb = j + 2 - ph, R = fl + j, far = 1 - 0.8 * clamp((zb - 5) / (NR - 4), 0, 1);
    const ya = Y(za), yb = Y(zb), wa = HW / za, wb = HW / zb;
    for (let i = 0; i < cols; i++){
      const ck = ((i + R) % 2 + 2) % 2, f0 = i / cols - 0.5, f1 = (i + 1) / cols - 0.5;
      let a = (ck === 0 ? 0.1 : 0.035) * (1 - 0.5 * calm) + (ck === par ? 0.2 * acc * (1 - 0.45 * calm) : 0);
      if (wild > 0) a = a * (1 - wild) + wild * (0.12 + 0.1 * pk + (ck === 0 ? 0.04 : 0));
      a *= far;
      if (a < 0.015) continue;
      c.globalAlpha = clamp(a, 0, 0.5); c.fillStyle = color(FLOOR_COLS[((i + R * 2) % FLOOR_COLS.length + FLOOR_COLS.length) % FLOOR_COLS.length]);
      c.beginPath(); c.moveTo(cx + f0 * 2 * wb, yb); c.lineTo(cx + f1 * 2 * wb, yb); c.lineTo(cx + f1 * 2 * wa, ya); c.lineTo(cx + f0 * 2 * wa, ya); c.closePath(); c.fill();
    }
  }
  /* the rows: glowing lines across the road, one at each whole row of distance (softer when it is going fast: they are blur then, and must not strobe) */
  c.strokeStyle = color('dusk.high'); c.lineCap = 'round';
  for (let j = 0; j <= NR; j++){
    const z = j + 1 - ph; if (z < 0.95) continue;
    const y = Y(z), hw = HW / z, far = 1 - clamp((z - 5) / (NR - 3), 0, 1);
    c.globalAlpha = 0.5 * far * (1 - 0.45 * fastRows) * (1 - 0.4 * calm); c.lineWidth = Math.max(1.2, H * 0.0055 / z);
    c.beginPath(); c.moveTo(cx - hw, y); c.lineTo(cx + hw, y); c.stroke();
  }
  c.globalAlpha = 1;
}

/* posts of light along both edges of the road, one every second row, going by with it */
function roadPosts(c, W, H, rs, pk, calm, reduced){
  const sky = H * ROAD.y0, span = H - sky, cx = W / 2, HW = W * ROAD.half * ROAD.post, fl = Math.floor(rs.D);
  const glow = (reduced ? 0.6 : 0.55 + 0.3 * pk) * (1 - 0.35 * calm);
  c.save(); c.lineCap = 'round';
  for (let L = fl + 1 + ((fl + 1) % 2); L <= fl + ROAD.rows + 2; L += 2){
    const z = L - rs.D; if (z < 0.9 || z > ROAD.zFar - 2) continue;
    const far = 1 - clamp((z - 7) / 8, 0, 1), ci = (L / 2) % POST_COLS.length, name = POST_COLS[((ci % POST_COLS.length) + POST_COLS.length) % POST_COLS.length];
    const yb = sky + span / z, h = span * 0.75 / z, top = yb - h, r = Math.max(1.8, H * 0.017 / Math.pow(z, 0.9));
    for (const s of [-1, 1]){
      const x = cx + s * HW / z;
      c.globalAlpha = 0.85 * far; c.strokeStyle = color('night.shade'); c.lineWidth = Math.max(1.2, H * 0.007 / z);
      c.beginPath(); c.moveTo(x, yb); c.lineTo(x, top); c.stroke();
      glowScaled(c, name, x, top, r * 4.2, glow * far * 0.8);
      c.globalAlpha = far; c.fillStyle = color(name); c.beginPath(); c.arc(x, top, r, 0, TAU); c.fill();
      c.fillStyle = alpha('earth.snow', 0.7); c.globalAlpha = far; c.beginPath(); c.arc(x - r * 0.28, top - r * 0.28, r * 0.35, 0, TAU); c.fill();
    }
  }
  c.restore();
}

/* a light arch: a rounded gate of glowing bulbs standing across the road, z rows ahead; it grows from the horizon, and sweeps overhead and off the screen as z falls below 1 */
const archPts = new Float32Array(2 * 24);
function arch(c, W, H, a, pk, reduced, beat){
  const z = a.z;
  if (z < 0.3 || z > ROAD.zFar) return;
  const sky = H * ROAD.y0, span = H - sky, cx = W / 2, hw = W * ROAD.half * ROAD.post / z, yb = sky + span / z, hp = 1.3 * span / z, ry = 0.95 * span / z, ytop = yb - hp;
  const finish = a.kind === 'finish', set = finish ? FINISH_SET : ARCH_SETS[(a.ci | 0) % ARCH_SETS.length];
  const alphaK = a.a * (1 - clamp((z - 11) / 5, 0, 1)) * (z < 0.7 ? clamp((z - 0.3) / 0.4, 0, 1) : 1);
  if (alphaK <= 0.01) return;
  const NP = 4, NA = 13, N = NP * 2 + NA, n = 0;
  let k = 0;
  for (let i = 0; i < NP; i++) { archPts[k++] = cx - hw; archPts[k++] = yb - hp * (i / NP); }
  for (let i = 0; i < NA; i++){ const th = Math.PI * (i + 0.5) / NA; archPts[k++] = cx - hw * Math.cos(th); archPts[k++] = ytop - ry * Math.sin(th); }
  for (let i = 0; i < NP; i++) { archPts[k++] = cx + hw; archPts[k++] = ytop + hp * ((i + 1) / NP); }
  const rb = clamp(H * (finish ? 0.016 : 0.0135) / Math.pow(z, 0.8), 1.8, H * 0.03), lit = reduced ? 0.9 : 0.82 + 0.18 * pk;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  /* the glow along the whole gate, and the thin dark wire the bulbs hang on */
  c.beginPath(); c.moveTo(cx - hw, yb);
  for (let i = 0; i < N; i++) c.lineTo(archPts[i * 2], archPts[i * 2 + 1]);
  c.lineTo(cx + hw, yb);
  c.globalAlpha = 0.17 * alphaK * lit; c.strokeStyle = color(set[0]); c.lineWidth = rb * 4; c.stroke();
  c.globalAlpha = 0.8 * alphaK; c.strokeStyle = color('night.shade'); c.lineWidth = Math.max(1, rb * 0.55); c.stroke();
  /* the bulbs, one colour group at a time */
  for (let g = 0; g < set.length; g++){
    c.globalAlpha = alphaK * lit; c.fillStyle = color(set[g]); c.beginPath();
    for (let i = g; i < N; i += set.length){ const x = archPts[i * 2], y = archPts[i * 2 + 1]; c.moveTo(x + rb, y); c.arc(x, y, rb, 0, TAU); }
    c.fill();
  }
  /* a gleam on each bulb, and near ones a halo (the far ones are too small to see it) */
  c.globalAlpha = alphaK * 0.7; c.fillStyle = color('earth.snow'); c.beginPath();
  for (let i = 0; i < N; i++){ const x = archPts[i * 2] - rb * 0.28, y = archPts[i * 2 + 1] - rb * 0.28; c.moveTo(x + rb * 0.32, y); c.arc(x, y, rb * 0.32, 0, TAU); }
  c.fill();
  if (z < 4.5) for (let i = 0; i < N; i += 2) glowScaled(c, set[i % set.length], archPts[i * 2], archPts[i * 2 + 1], rb * 3.4, 0.5 * alphaK * lit);
  c.restore();
}

/* soft speed streaks: stars flying out from the vanishing point, going on with the road's distance (so they follow the speed); no flashing, only a thin fade in and out */
function streaks(c, W, H, D, k){
  const sky = H * ROAD.y0, cx = W / 2, N = 36;
  c.save(); c.lineCap = 'round'; c.strokeStyle = color('night.star');
  for (let i = 0; i < N; i++){
    const ang = -Math.PI * 1.02 + ((i * 0.618034 + 0.13) % 1) * Math.PI * 1.04, p = (((i * 0.7548776) % 1) + D * 0.085) % 1;
    const r0 = 0.04 + 0.96 * p * p, r1 = Math.min(1.15, 0.04 + 0.96 * Math.pow(Math.min(1, p + 0.05 + 0.1 * p), 2));
    const ca = Math.cos(ang), sa = Math.sin(ang), rx = W * 0.62, ry = sky * 1.05;
    c.globalAlpha = k * 0.75 * Math.min(1, p * 5) * Math.min(1, (1 - p) * 4) * (0.5 + 0.5 * ((i * 7) % 3) / 2); c.lineWidth = Math.max(1.2, H * 0.0036 * (0.5 + p));
    c.beginPath(); c.moveTo(cx + ca * r0 * rx, sky + sa * r0 * ry); c.lineTo(cx + ca * r1 * rx, sky + sa * r1 * ry); c.stroke();
  }
  c.restore();
}

/* two strings of party lights, drooping across the top; the bulbs take turns to glow on the beat */
function stringLights(c, W, H, t, b, reduced, calm){
  const strands = [{ y: 0.03, sag: 0.05, n: 13, ph: 0 }, { y: 0.075, sag: 0.04, n: 12, ph: 1 }];
  c.save();
  c.lineWidth = Math.max(1.5, H * 0.003); c.strokeStyle = alpha('night.shade', 0.9);
  for (const s of strands){
    c.beginPath(); c.moveTo(-W * 0.02, H * s.y);
    c.quadraticCurveTo(W * 0.5, H * (s.y + s.sag * 2), W * 1.02, H * s.y); c.stroke();
  }
  const par = ((b.beat % 2) + 2) % 2, pk = reduced ? 0 : pulseOf(b.phase);
  for (const s of strands) for (let i = 0; i < s.n; i++){
    const u = (i + 0.5) / s.n, x = W * (-0.02 + 1.04 * u), y = H * (s.y + 2 * s.sag * u * (1 - u)) + H * 0.004, col = color(BULB_COLS[(i + s.ph * 2) % BULB_COLS.length]);
    const lit = reduced ? 0.5 : ((i + s.ph) % 2 === par ? 0.5 + 0.5 * pk : 0.35 + 0.25 * (1 - pk));
    glowDot(c, 'bulb' + ((i + s.ph * 2) % BULB_COLS.length), x, y, H * 0.034, col, lit * (1 - 0.3 * calm));
    c.fillStyle = col; c.beginPath(); c.arc(x, y, H * 0.0095, 0, TAU); c.fill();
    c.fillStyle = alpha('earth.snow', 0.6); c.beginPath(); c.arc(x - H * 0.003, y - H * 0.003, H * 0.0028, 0, TAU); c.fill();
  }
  c.restore();
}

/* a firework: a burst of rays flying out, k 0..1 (colour a palette name) */
export function firework(c, x, y, R, k, colName){
  if (k <= 0 || k >= 1) return;
  const e = 1 - (1 - k) * (1 - k), a = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
  c.save(); c.globalAlpha = a; c.strokeStyle = color(colName); c.lineCap = 'round'; c.lineWidth = Math.max(2, R * 0.045 * (1 - 0.5 * k));
  for (let i = 0; i < 16; i++){
    const ang = i / 16 * TAU, r0 = R * 0.28 * e + R * 0.1, r1 = R * (0.35 + 0.65 * e);
    c.beginPath(); c.moveTo(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0); c.lineTo(x + Math.cos(ang) * r1, y + Math.sin(ang) * r1); c.stroke();
  }
  c.fillStyle = color('earth.snow'); c.globalAlpha = a * (1 - k);
  c.beginPath(); c.arc(x, y, R * 0.12 * (1 - k), 0, TAU); c.fill();
  c.restore();
}

/* ---------------------------------------------------------------------------------------------------------------------------- the pads
   A round glowing drum pad in its child's colour: a soft halo, a light rim with a thin ink edge, the face, an inner ring and a highlight. Kinds:
     'pad'   the ordinary pad          'soft'  big and gentle (the breakdown)       'star'  needs a hand above the head: a white star on the face
     'gold'  a gold rim and a gold star: double points        'giant'  one huge pad at the end
   The body is baked (per colour, size and kind); the approach ring, the pulse and the fade are drawn live by drawPad(). */
export const PAD_R = { pad: 0.085, soft: 0.1, star: 0.105, gold: 0.09, giant: 0.13 };

function starPath(g, cx, cy, R, r, n = 5, rot = -Math.PI / 2){
  g.beginPath();
  for (let i = 0; i < n * 2; i++){ const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.closePath();
}
function paintPad(g, r, col, kind){
  const gold = kind === 'gold', soft = kind === 'soft';
  const rim = gold ? color('ui.gold') : tone(col, 'light'), face = soft ? tone(col, 'light') : col;
  /* halo */
  const hg = g.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.6);
  hg.addColorStop(0, hexA(gold ? color('ui.gold') : col, soft ? 0.45 : 0.62)); hg.addColorStop(1, hexA(gold ? color('ui.gold') : col, 0));
  g.fillStyle = hg; g.beginPath(); g.arc(0, 0, r * 1.6, 0, TAU); g.fill();
  /* the pad: the ink edge (the touchable's), the rim, the face */
  g.lineJoin = 'round';
  g.fillStyle = INK(); g.beginPath(); g.arc(0, 0, r * 1.02, 0, TAU); g.fill();
  g.fillStyle = rim; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.fillStyle = alpha('shade.ink', 0.9); g.beginPath(); g.arc(0, 0, r * 0.82, 0, TAU); g.fill();
  g.fillStyle = face; g.beginPath(); g.arc(0, 0, r * 0.8, 0, TAU); g.fill();
  /* the drum head: an inner ring, a lit crescent, a bright centre */
  g.strokeStyle = tone(col, 'shade'); g.lineWidth = Math.max(1.5, r * 0.05); g.beginPath(); g.arc(0, 0, r * 0.55, 0, TAU); g.stroke();
  g.fillStyle = alpha('earth.snow', 0.4); g.beginPath(); g.ellipse(-r * 0.22, -r * 0.4, r * 0.4, r * 0.2, -0.5, 0, TAU); g.fill();
  if (kind === 'star' || kind === 'giant' || gold){
    const big = kind === 'giant' ? 0.5 : kind === 'star' ? 0.42 : 0.32;
    starPath(g, 0, r * 0.03, r * big, r * big * 0.45);
    g.fillStyle = gold ? color('ui.gold') : color('earth.snow'); g.fill(); g.strokeStyle = INK(); g.lineWidth = Math.max(1.5, r * 0.04); g.stroke();
  } else {
    g.fillStyle = alpha('earth.snow', 0.55); g.beginPath(); g.arc(0, 0, r * 0.15, 0, TAU); g.fill();
  }
}

/* one pad on the screen. o: { k 0..1 how far it has appeared, u 0..1 the approach (1 on its beat; <0 or undefined for no ring), pulse 0..1 (the pad swells on its beat),
   fade 0..1 (1 = gone: a missed pad), hit 0..1 (the flash after it was hit, 1 = over), kind, ring (the ring's colour name) } */
export function drawPad(c, x, y, r, col, o){
  const kind = o.kind || 'pad', app = clamp(o.k == null ? 1 : o.k, 0, 1), fade = clamp(o.fade || 0, 0, 1), hit = clamp(o.hit || 0, 0, 1);
  if (app <= 0 || fade >= 1 || hit >= 1) return;
  const back = 1 + 1.7 * Math.pow(app - 1, 3) + 0.7 * Math.pow(app - 1, 2);
  let s = (0.55 + 0.45 * back) * (1 + 0.12 * (o.pulse || 0)) * (1 + 0.1 * fade + 0.5 * hit);
  const a = Math.min(1, app * 1.6) * (1 - fade) * (1 - hit);
  const rb = Math.max(8, Math.round(r / 4) * 4), K = scaleOf(c), pad = rb * 1.7, size = pad * 2;
  c.save();
  c.translate(x, y);
  /* the approach ring: shrinks onto the pad's edge exactly on the beat */
  if (o.u != null && o.u >= 0 && o.u <= 1.0001 && hit <= 0 && fade <= 0){
    const u = clamp(o.u, 0, 1), rr = r * (1.02 + (kind === 'giant' ? 0.75 : 1.6) * (1 - u)), w = r * (0.07 + 0.09 * u);
    c.globalAlpha = (0.35 + 0.65 * u) * Math.min(1, app * 2);
    c.strokeStyle = INK(); c.lineWidth = w + Math.max(2, r * 0.05); c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.stroke();
    c.strokeStyle = o.ring ? color(o.ring) : color('earth.snow'); c.lineWidth = w; c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.stroke();
    c.globalAlpha = 1;
  }
  c.globalAlpha = a;
  c.scale(s, s);
  const key = 'gb|pad|' + kind + '|' + col + '|' + rb + '|' + K, sp = sprite(key, size * K, size * K, (g, w, h) => { g.translate(w / 2, h / 2); g.scale(K, K); paintPad(g, rb, col, kind); });
  if (sp) c.drawImage(sp, -pad, -pad, size, size);
  else paintPad(c, rb, col, kind);
  if (hit > 0 || (o.pulse || 0) > 0.6){
    c.globalAlpha = (hit > 0 ? 0.7 * (1 - hit) : 0.25 * (o.pulse || 0));
    c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, rb * 0.95, 0, TAU); c.fill();
  }
  c.restore();
  if (hit > 0){
    c.save(); c.globalAlpha = 1 - hit; c.strokeStyle = color('earth.snow'); c.lineWidth = r * 0.12 * (1 - hit) + 1; c.beginPath(); c.arc(x, y, r * (1.1 + 1.1 * hit), 0, TAU); c.stroke(); c.restore();
  }
}

/* a little word that floats up from a hit ("Perfect!"): cream with an ink edge, in the lettering of the shell's pop-ups */
export function ratingWord(c, x, y, size, text, col, age, life = 0.8){
  const u = clamp(age / life, 0, 1), e = Math.min(1, age / 0.14), over = 1 + 1.7 * Math.pow(e - 1, 3) + 0.7 * Math.pow(e - 1, 2), a = u < 0.55 ? 1 : Math.max(0, (1 - u) / 0.45);
  const s = size * Math.max(0.3, over);
  c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.font = `900 ${Math.round(s)}px Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif`;
  const yy = y - size * 0.9 * (1 - Math.pow(1 - u, 2));
  c.lineWidth = s * 0.28; c.strokeStyle = color('shade.ink'); c.strokeText(text, x, yy);
  c.fillStyle = col; c.fillText(text, x, yy);
  c.restore();
}
