/* The art of Glow Beats (docs/glow-beats/README.md): a night-time glow party seen straight on, and the party is TRAVELLING: a starry sky over soft hills, a glowing road in perspective running to a
   vanishing point just under the hills, its tile rows flowing toward the viewer ON THE SONG'S BEAT, posts of light along both edges, light ARCHES (rounded gates of glowing bulbs) that grow from the
   horizon and sweep overhead one per bar, soft speed streaks in the drops, string lights across the top, a moon in the breakdown; and the round glowing drum pads the children tap (drawn in THEIR
   colour, the brightest things on the screen).
   (2026-12-08: the pads are glowing HEX pads in object colours (a player's colour shows only in the hit burst). 2026-12-09: the road is completely STRAIGHT and FLAT and flows steadily, one row a beat; the pads
   are the owner's fly-in design: eight fixed spots, pads flying in from the far end of the road, snake holds (see the end of this file). The old bends and hills (roadShapeAt) are gone; a picture can still give a
   road a shape of its own with st.road.shape.)
   THE SPEED is counted in ROWS PER BEAT so the flow is locked to the beat grid (audio/beat.js): exactly one row passes on every beat, all round (SPEEDS: all 1), and the tiles' lit checker flips with it. (The older
   profile of a rush, a glide and a stop is still here as data, with every speed the same.) Everything is a pure function of the time (roadDist(t), roadSpeed(t)): any picture can be drawn at any time, and the arches are placed in the
   road's own distance so each one passes overhead exactly on a downbeat.
   Same rules as kit2d/raft.js: palette names only (color / alpha / tone), one base colour per object with shade and light by rule, a thin ink edge on the touchables (the pads) and never on
   scenery. The background is calmer than the players (dark night colours, soft tiles, arches and posts in pale toy and night colours that are not the player colours); player colours are only on what IS a
   player (the pads and orbs of a child) and come in as arguments.
   `st.reduced` (the system's reduced-motion setting): the scene is still: a static road with arches standing, no flowing, no streaks, nothing pulsing on the beat.
   Big pictures (the sky, the hills, the road) are baked once with sprite() and laid down; the moving parts (a dozen row lines, a few dozen tiles, a dozen posts, a few arches of bulbs, a few streaks) are
   cheap fills and strokes. Each drawer saves and restores the canvas state, so the transform is left exactly as found (test/dpr-transform.test.mjs). Nothing here knows about the game. */
import { color, alpha, tone, sprite, themeOn, THEMES, drawLayer, ridgeAt, drawPic, pic, aiOn } from './index.js';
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
   Beats are counted from the song's first beat (n = 0 on it). The profile is made from the song's SECTIONS (grid.sections[i].t0), in rows a beat. Since 2026-12-09 every section has the same speed, SPEEDS (all 1: one
   row passes on every beat, steadily, the whole round; the old rush, glide and stop are gone), so the profile is one steady flow. The section structure is kept so a speed can still be set per section; the arches
   (archesOf) use the section beats, and the finish arch sweeps overhead at the stop beat (the ending's 12th beat, 88 s). A ramp of m beats from a to b travels m (a + b) / 2 rows (the smooth ease is symmetric). */
export const SPEEDS = { cruise: 1, rush: 1, glide: 1, final: 1 };      /* (2026-12-09: the road flows STEADILY, one row a beat, all round) */
const profiles = new WeakMap();
function profileOf(grid){
  if (!grid || !grid.sections || grid.sections.length < 8) return null;
  if (profiles.has(grid)) return profiles.get(grid);
  const spb = 60 / grid.bpm, nb = (i) => Math.round((grid.sections[i].t0 - grid.firstBeat) / spb), S = SPEEDS;
  const seg = [
    [0, nb(2), S.cruise, S.cruise], [nb(2), nb(3), S.cruise, S.rush], [nb(3), nb(4), S.rush, S.rush],
    [nb(4), nb(4) + 4, S.rush, S.glide], [nb(4) + 4, nb(5), S.glide, S.glide], [nb(5), nb(6), S.glide, S.rush],
    [nb(6), nb(6) + 2, S.rush, S.final], [nb(6) + 2, nb(7), S.final, S.final], [nb(7), nb(7) + 8, S.final, S.final], [nb(7) + 8, Infinity, S.final, S.final]
  ];
  const p = { seg, nb: Array.from({ length: grid.sections.length }, (_, i) => nb(i)), spb, stop: nb(7) + 12 };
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
const FLAT = (d, o) => { o.c = 0; o.v = 0; return o; };
export function roadAt(t, grid, reduced = false){
  const p = profileOf(grid);
  if (reduced){
    /* still: the road at rest with three arches standing from the hook on, and the finish arch at the ending */
    const hook = p ? grid.sections[1].t0 : 0, end = p ? grid.sections[7].t0 : 1e9, out = [];
    if (t >= hook) for (const [z, ci] of [[2.6, 0], [5.2, 1], [8.6, 2]]) out.push({ z, kind: 'arch', a: 1, ci });
    if (t >= end) out.push({ z: FINISH_Z, kind: 'finish', a: 1, ci: 0 });
    return { D: 0, s: 0, arches: out, shape: FLAT };
  }
  const D = roadDist(t, grid), s = roadSpeed(t, grid), out = [];
  if (p) archesOf(grid).forEach((a, ci) => {
    const fade = clamp((t - a.from) / 1.2, 0, 1);
    if (fade <= 0) return;
    const dEnd = distN(a.n, p), z = a.kind === 'finish' ? dEnd + FINISH_Z - D : dEnd + ROAD.zPass - D;
    if (z < 0.3 || z > ROAD.zFar) return;
    out.push({ z, kind: a.kind, a: fade, ci });
  });
  return { D, s, arches: out, shape: FLAT };
}


/* ---------------------------------------------------------------------------------------------------------------------------- the road's shape
   (Owner, 2026-12-09: the road is completely STRAIGHT and FLAT, no bends and no hills: the pads fly in a straight line down it.) The machinery below (the sideways curvature c and the hill curvature v, integrated twice
   along the view, softly limited with tanh) is kept, so a picture can still give a road a shape of its own (st.road.shape: the old cover, a mock-up), but the game's road and every section of the song have none. */
export const SHAPE = { ds: 0.5, n: 80, bend: 0.17, hill: 0.8, hMax: 3, xMax: 0.5, taperFrom: 32, taperLen: 22, blend: 6, upDown: 0.4 };
/* the road's curvature c and hill curvature v at road distance d: always 0 (straight and level) */
export function roadShapeAt(d, grid){ return { c: 0, v: 0 }; }
const shapeOut = { c: 0, v: 0 };
/* the tables for one view: for each step k of SHAPE.ds rows ahead, off[k] (sideways, in road half-widths x SHAPE.bend) and ht[k] (height, in camera heights x SHAPE.hill), by integrating the curvature twice */
const TAB = { off: new Float32Array(SHAPE.n + 1), ht: new Float32Array(SHAPE.n + 1) };
function tabulate(D, fn){
  const ds = SHAPE.ds; let s1 = 0, s2 = 0, t1 = 0, t2 = 0, c0 = 0, v0 = 0;
  for (let k = 0; k <= SHAPE.n; k++){
    const o = fn(D + k * ds, shapeOut), c = o.c, v = o.v;
    if (k){ const s1b = s1 + ds * (c0 + c) / 2, t1b = t1 + ds * (v0 + v) / 2; s2 += ds * (s1 + s1b) / 2; t2 += ds * (t1 + t1b) / 2; s1 = s1b; t1 = t1b; }
    TAB.off[k] = s2; TAB.ht[k] = t2; c0 = c; v0 = v;
  }
}
const tabAt = (arr, z) => { const u = clamp(z, 0, SHAPE.n * SHAPE.ds) / SHAPE.ds, k = Math.min(SHAPE.n - 1, Math.floor(u)); return arr[k] + (arr[k + 1] - arr[k]) * (u - k); };
/* the road at distance z ahead (z >= 0.3), after tabulate(): where its middle is (a share of the screen width, from the middle) and how high its surface is (camera heights) */
export const sideAt = (z) => { const px = ROAD.half * SHAPE.bend * tabAt(TAB.off, z) / z; return SHAPE.xMax * Math.tanh(px / SHAPE.xMax); };
export const riseAt = (z) => SHAPE.hMax * Math.tanh(SHAPE.hill * tabAt(TAB.ht, z) / SHAPE.hMax);
/* for tests and tools: the road's middle (share of the width from the centre) and its screen height (share of the picture's height) at z, for the view at road distance D */
export function roadLine(D, grid, zs, shape = null){
  const fn = shape || FLAT;
  tabulate(D, fn);
  return zs.map(z => ({ z, x: sideAt(z), y: ROAD.y0 + (1 - ROAD.y0) * (1 - riseAt(z)) / z }));
}

/* ---------------------------------------------------------------------------------------------------------------------------- the backdrop
   Sky, stars, hills, the dark ground and the haze along the horizon: one picture the size of the screen, baked once (the road is drawn live: it bends and rolls). */
function paintBack(g, W, H){
  if (neonOn()) return paintNeon(g, W, H);
  const sky = H * ROAD.y0;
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
  /* a soft haze along the horizon, where the road meets the hills */
  const hz = g.createLinearGradient(0, sky - H * 0.07, 0, sky + H * 0.05);
  hz.addColorStop(0, alpha('dusk.high', 0)); hz.addColorStop(0.55, alpha('dusk.high', 0.3)); hz.addColorStop(1, alpha('dusk.high', 0));
  g.fillStyle = hz; g.fillRect(0, sky - H * 0.07, W, H * 0.12);
}
/* the backdrop on the Neon Night theme (ui/themes.js, the owner 2026-12-12): its painted hills with the glowing edges, squeezed above the road's horizon (the far and
   middle hills end at it; the road is the near layer, so the near strip is left out), two of its glowing trees on the middle hills and its lilac wisps;
   the code sky, stars and haze stay (the moon, out in the breakdown, is the painted one too: party()). Baked once like the old backdrop. */
const neonOn = () => themeOn('neon') && aiOn('wisp') && aiOn('moon');
function paintNeon(g, W, H){
  const th = THEMES.neon, sky = H * ROAD.y0;
  const gr = g.createLinearGradient(0, 0, 0, sky);
  gr.addColorStop(0, color('night.sky')); gr.addColorStop(0.7, color('night.dusk')); gr.addColorStop(1, color('dusk.deep'));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = color('night.star');
  for (let i = 0; i < 46; i++){
    const x = ((i * 0.6180339 * 7.31) % 1) * W, y = ((i * 0.7548776 * 3.17 + 0.11) % 1) * sky * 0.62, r = H * (0.0016 + ((i * 13) % 5) * 0.0004);
    g.globalAlpha = 0.45 + ((i * 7) % 5) * 0.1; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  g.globalAlpha = 0.75;
  for (const [id, x, y, h] of th.clouds) drawPic(g, id, W * x, H * y * 0.9, H * h);
  g.globalAlpha = 1;
  /* [slot, bottom, height] in shares of H: the far hills and the middle hills end just under the horizon, the near strip is the ground */
  const far = [th.far[0], ROAD.y0 - 0.01, 0.2], mid = [th.mid[0], ROAD.y0 + 0.02, 0.13];
  drawLayer(g, W, H, far[0], far[1], far[2], { shift: th.far[3], wide: th.far[4] });
  const tree = pic(th.tree);
  /* the dark ground on each side of the road, under the middle hills */
  const fl = g.createLinearGradient(0, sky, 0, H);
  fl.addColorStop(0, color('night.grass')); fl.addColorStop(1, color('night.shade'));
  g.fillStyle = fl; g.fillRect(0, sky, W, H - sky);
  drawLayer(g, W, H, mid[0], mid[1], mid[2], { shift: th.mid[3], wide: th.mid[4] });
  if (tree) for (const [x, h, flip] of [[0.2, 0.12, false], [0.79, 0.14, true]]){
    const foot = ridgeAt(mid[0], W, H, x * W, mid[1], mid[2], { shift: th.mid[3], wide: th.mid[4] }) + H * 0.012;
    drawPic(g, th.tree, x * W, foot - H * h / 2, H * h, { flip });
  }
  const hz = g.createLinearGradient(0, sky - H * 0.05, 0, sky + H * 0.04);
  hz.addColorStop(0, alpha('dusk.high', 0)); hz.addColorStop(0.55, alpha('dusk.high', 0.18)); hz.addColorStop(1, alpha('dusk.high', 0));
  g.fillStyle = hz; g.fillRect(0, sky - H * 0.05, W, H * 0.09);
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
    const col = name[0] === '#' ? name : color(name), gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, hexA(col, 1)); gr.addColorStop(0.35, hexA(col, 0.38)); gr.addColorStop(1, hexA(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  if (!s || r < 1 || a <= 0.005) return;
  c.globalAlpha = a; c.drawImage(s, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
}

/* ---------------------------------------------------------------------------------------------------------------------------- the party
   st: { t, grid (the song: bpm, firstBeat, sections), reduced, wild 0..1 (the road goes bright), calm 0..1 (the breakdown: everything softer), moon 0..1 (the moon and the extra stars are out),
         road (optional: a road of its own { D, s, arches: [{ z, kind, a, ci }], shape: (d, out) => { c, v } } instead of the song's, for a still picture or the cover) } */
export function party(c, W, H, st){
  const t = st.t || 0, grid = st.grid, reduced = !!st.reduced, wild = clamp(st.wild || 0, 0, 1), calm = clamp(st.calm || 0, 0, 1);
  const b = grid ? beatAt(t, grid) : { beat: 0, phase: 0, downbeat: true, n: t * 2 };
  const pk = reduced ? 0 : pulseOf(b.phase), acc = pk * (b.downbeat ? 1 : SOFT);
  const sky = H * ROAD.y0, rs = st.road || roadAt(t, grid, reduced);
  const shape = rs.shape || FLAT;
  c.save();
  baked(c, 'gb|back|' + (neonOn() ? 'neon|' : '') + W + 'x' + H, 0, 0, W, H, paintBack);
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
    if (neonOn()) drawPic(c, 'moon', mx, my, r * 2);
    else {
      c.fillStyle = color('night.moon'); c.beginPath(); c.arc(mx, my, r, 0, TAU); c.fill();
      c.fillStyle = alpha('sky.sunGlow', 0.45); c.beginPath(); c.arc(mx - r * 0.3, my - r * 0.15, r * 0.22, 0, TAU); c.arc(mx + r * 0.32, my + r * 0.28, r * 0.15, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }
  /* the road's shape for this view (its bends and rises ahead) */
  tabulate(rs.D, shape);
  const vx = W / 2 + W * sideAt(ROAD.zFar);
  /* speed streaks (a rush: stars stream out from the vanishing point), the glow at the end of the road, then the road, its posts and arches */
  const fast = reduced ? 0 : clamp((rs.s - 1.4) / 0.8, 0, 1) * (1 - calm);
  if (fast > 0.02) streaks(c, W, H, rs.D, fast, vx);
  glowScaled(c, 'space.nebula', vx, sky, H * (0.3 + 0.1 * clamp(rs.s / 3, 0, 1)), (0.16 + 0.12 * clamp(rs.s / 3, 0, 1) + 0.1 * wild) * (1 - 0.4 * calm));
  road(c, W, H, rs, b, pk, acc, wild, calm, reduced);
  /* two strings of party lights across the top */
  stringLights(c, W, H, t, b, reduced, calm);
  c.restore();
}

/* the road in bands from far to near, so a crest hides what lies beyond it: each band is the road between two distances z (a few bands to a row near the camera, one far away), and posts and arches
   are put down as the bands pass them (so a crest covers their feet and they peek over it). Rows of tiles follow the beat as before; the lane lines and the glowing edges follow the bends.
   A band whose far edge is LOWER on the screen than its near edge faces away (over a crest): it is not drawn (but the ground beside the road is, so the hill is solid). */
const BZ = new Float32Array(48), BX = new Float32Array(48), BY = new Float32Array(48), BR = new Int32Array(48), BRB = new Uint8Array(48);
function road(c, W, H, rs, b, pk, acc, wild, calm, reduced){
  const sky = H * ROAD.y0, span = H - sky, HW = W * ROAD.half, cx = W / 2, cols = ROAD.cols, NR = ROAD.rows;
  const D = rs.D, fl = Math.floor(D), ph = D - fl, par = ((b.beat % 2) + 2) % 2, fastRows = clamp((rs.s - 1) / 2, 0, 1);
  const X = (z) => cx + W * sideAt(z), Y = (z) => sky + span * (1 - riseAt(z)) / z;
  /* the distances sampled, near to far: row boundaries (one every row after the first), a few steps inside the nearest rows, and wide steps far away */
  let n = 0;
  /* (just on a beat the nearest row boundary is at z = 1, and on a hill that is above the bottom of the picture: one more band down to z = 0.8 so the road always runs off the bottom edge) */
  if (1 - ph > 0.8 + 1e-6){ BZ[n] = 0.8; BR[n] = fl - 1; BRB[n++] = 0; }
  BZ[n] = Math.max(1 - ph, 0.8); BR[n] = fl; BRB[n++] = 1;
  for (let j = 0; j < 16; j++){
    const z0 = Math.max(j + 1 - ph, 0.8), z1 = j + 2 - ph, k = j < 1 ? 4 : j < 4 ? 2 : 1;
    for (let q = 1; q <= k; q++){ BZ[n] = z0 + (z1 - z0) * q / k; BR[n] = fl + j; BRB[n++] = q === k ? 1 : 0; }
  }
  for (let z = BZ[n - 1] + 2; z <= 38; z += 2){ BZ[n] = z; BR[n] = fl + 99; BRB[n++] = 0; }
  let minH = 0, maxH = 0;
  for (let i = 0; i < n; i++){ const z = BZ[i], h = riseAt(z); BX[i] = X(z); BY[i] = sky + span * (1 - h) / z; if (z > 1.5){ if (h < minH) minH = h; if (h > maxH) maxH = h; } }
  const hilly = maxH > 0.04 || minH < -0.04;
  /* the things that stand on the road, far to near */
  const items = [], postHW = W * ROAD.half * ROAD.post;
  for (let L = fl + 1 + ((fl + 1) % 2); L <= fl + NR + 3; L += 2){ const z = L - D; if (z < 0.9 || z > ROAD.zFar - 2) continue; items.push({ z, ci: (L / 2) | 0 }); }
  for (const a of rs.arches) items.push({ z: a.z, a, ci: 0 });
  items.sort((p, q) => q.z - p.z);
  let ii = 0;
  const glow = (reduced ? 0.6 : 0.55 + 0.3 * pk) * (1 - 0.35 * calm);
  const drawItems = (zNear) => {
    while (ii < items.length && items[ii].z >= zNear){
      const it = items[ii++];
      if (it.a) arch(c, W, H, it.a, X(it.a.z), sky + span * (1 - riseAt(it.a.z)) / it.a.z, pk, reduced);
      else post(c, H, it.z, it.ci, X(it.z), sky + span * (1 - riseAt(it.z)) / it.z, postHW, span, glow);
    }
  };
  let ground = null;
  if (hilly){ ground = c.createLinearGradient(0, sky, 0, H); ground.addColorStop(0, color('night.grass')); ground.addColorStop(1, color('night.shade')); }
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = n - 2; i >= 0; i--){
    const zn = BZ[i], zf = BZ[i + 1], yn = BY[i], yf = BY[i + 1], xn = BX[i], xf = BX[i + 1], wn = HW / zn, wf = HW / zf, front = yf < yn - 0.01, far = clamp((zf - 4) / 14, 0, 1);
    if (hilly && yn < H + 4){
      /* the land beside the road follows it (a crest hides the dip behind it): a solid band of ground, its far edge rolling a little so a crest is not a ruler line */
      c.fillStyle = ground;
      const top = Math.min(yf, yn);
      if (front && zf > 3.5){
        const amp = H * 0.05 * clamp(8 / zf, 0.2, 1.2), edgeW = wf * 1.3, soft = 260 * H / 1080;
        c.beginPath(); c.moveTo(0, yn + 1.5);
        for (let x = 0; x <= W + 24; x += 24){ const k = ease((Math.abs(x - xf) - edgeW) / soft); c.lineTo(x, yf - k * amp * (0.55 + 0.45 * Math.sin(x * 0.0055 * 1080 / H + zf * 0.7))); }
        c.lineTo(W, yn + 1.5); c.closePath(); c.fill();
      } else c.fillRect(0, top, W, Math.abs(yn - yf) + 1.5);
    }
    if (front){
      /* the road's surface (and a haze over it toward the horizon) */
      c.beginPath(); c.moveTo(xf - wf, yf); c.lineTo(xf + wf, yf); c.lineTo(xn + wn, yn + 1); c.lineTo(xn - wn, yn + 1); c.closePath();
      c.fillStyle = color('space.glow'); c.fill();
      if (far > 0){ c.globalAlpha = 0.55 * far; c.fillStyle = color('dusk.deep'); c.fill(); c.globalAlpha = 1; }
      /* the tiles of a row: a checker that lights on the beat, one colour a column */
      const R = BR[i], row = R - fl;
      if (row < NR){
        const zb = Math.max(zf, zn), fr = 1 - 0.8 * clamp((zb - 5) / (NR - 4), 0, 1);
        for (let k = 0; k < cols; k++){
          const ck = ((k + R) % 2 + 2) % 2, f0 = k / cols - 0.5, f1 = (k + 1) / cols - 0.5;
          let a = (ck === 0 ? 0.1 : 0.035) * (1 - 0.5 * calm) + (ck === par ? 0.2 * acc * (1 - 0.45 * calm) : 0);
          if (wild > 0) a = a * (1 - wild) + wild * (0.12 + 0.1 * pk + (ck === 0 ? 0.04 : 0));
          a *= fr;
          if (a < 0.015) continue;
          c.globalAlpha = clamp(a, 0, 0.5); c.fillStyle = color(FLOOR_COLS[((k + R * 2) % FLOOR_COLS.length + FLOOR_COLS.length) % FLOOR_COLS.length]);
          c.beginPath(); c.moveTo(xf + f0 * 2 * wf, yf); c.lineTo(xf + f1 * 2 * wf, yf); c.lineTo(xn + f1 * 2 * wn, yn + 1); c.lineTo(xn + f0 * 2 * wn, yn + 1); c.closePath(); c.fill();
        }
        c.globalAlpha = 1;
      }
      /* the lane lines, and the glowing edges of the road */
      if (zn < 12){
        c.strokeStyle = alpha('night.shade', 0.7); c.lineWidth = Math.max(1.5, H * 0.003 / Math.max(1, zf / 3)); c.beginPath();
        for (let k = 1; k < cols; k++){ const f = k / cols - 0.5; c.moveTo(xf + f * 2 * wf, yf); c.lineTo(xn + f * 2 * wn, yn); }
        c.stroke();
      }
      for (const sd of [-1, 1]){
        c.beginPath(); c.moveTo(xf + sd * wf, yf); c.lineTo(xn + sd * wn, yn);
        if (zn < 9){ c.strokeStyle = alpha('dusk.high', 0.28 * (1 - 0.5 * far)); c.lineWidth = Math.max(3, H * 0.016 / zn); c.stroke(); }
        c.strokeStyle = alpha('sea.sunlit', 0.75 * (1 - 0.5 * far)); c.lineWidth = Math.max(1.5, H * 0.005 / Math.max(1, zn * 0.7)); c.stroke();
      }
      /* the glowing line across the road at a whole row */
      if (BRB[i + 1] && i + 1 < n && zf < NR + 2 && zf > 0.95){
        const hw = wf, fr2 = 1 - clamp((zf - 5) / (NR - 3), 0, 1);
        c.strokeStyle = color('dusk.high'); c.globalAlpha = 0.5 * fr2 * (1 - 0.45 * fastRows) * (1 - 0.4 * calm); c.lineWidth = Math.max(1.2, H * 0.0055 / zf);
        c.beginPath(); c.moveTo(xf - hw, yf); c.lineTo(xf + hw, yf); c.stroke(); c.globalAlpha = 1;
      }
    }
    drawItems(zn);
  }
  drawItems(0);
  c.restore();
}

/* a post of light on each side of the road, standing on its edge z rows ahead */
function post(c, H, z, ci, x0, yb, HWp, span, glow){
  const far = 1 - clamp((z - 7) / 8, 0, 1), name = POST_COLS[((ci % POST_COLS.length) + POST_COLS.length) % POST_COLS.length];
  const h = span * 0.75 / z, top = yb - h, r = Math.max(1.8, H * 0.017 / Math.pow(z, 0.9)), hw = HWp / z;
  c.save(); c.lineCap = 'round';
  for (const s of [-1, 1]){
    const x = x0 + s * hw;
    c.globalAlpha = 0.85 * far; c.strokeStyle = color('night.shade'); c.lineWidth = Math.max(1.2, H * 0.007 / z);
    c.beginPath(); c.moveTo(x, yb); c.lineTo(x, top); c.stroke();
    glowScaled(c, name, x, top, r * 4.2, glow * far * 0.8);
    c.globalAlpha = far; c.fillStyle = color(name); c.beginPath(); c.arc(x, top, r, 0, TAU); c.fill();
    c.fillStyle = alpha('earth.snow', 0.7); c.globalAlpha = far; c.beginPath(); c.arc(x - r * 0.28, top - r * 0.28, r * 0.35, 0, TAU); c.fill();
  }
  c.restore();
}

/* a light arch: a rounded gate of glowing bulbs standing across the road (its middle x0, its feet at yb), z rows ahead; it grows from the horizon, and sweeps overhead and off the screen as z falls below 1 */
const archPts = new Float32Array(2 * 24);
function arch(c, W, H, a, x0, yb, pk, reduced){
  const z = a.z;
  if (z < 0.3 || z > ROAD.zFar) return;
  const sky = H * ROAD.y0, span = H - sky, hw = W * ROAD.half * ROAD.post / z, hp = 1.3 * span / z, ry = 0.95 * span / z, ytop = yb - hp;
  const finish = a.kind === 'finish', set = finish ? FINISH_SET : ARCH_SETS[(a.ci | 0) % ARCH_SETS.length];
  const alphaK = a.a * (1 - clamp((z - 11) / 5, 0, 1)) * (z < 0.7 ? clamp((z - 0.3) / 0.4, 0, 1) : 1);
  if (alphaK <= 0.01) return;
  const NP = 4, NA = 13, N = NP * 2 + NA;
  let k = 0;
  for (let i = 0; i < NP; i++) { archPts[k++] = x0 - hw; archPts[k++] = yb - hp * (i / NP); }
  for (let i = 0; i < NA; i++){ const th = Math.PI * (i + 0.5) / NA; archPts[k++] = x0 - hw * Math.cos(th); archPts[k++] = ytop - ry * Math.sin(th); }
  for (let i = 0; i < NP; i++) { archPts[k++] = x0 + hw; archPts[k++] = ytop + hp * ((i + 1) / NP); }
  const rb = clamp(H * (finish ? 0.016 : 0.0135) / Math.pow(z, 0.8), 1.8, H * 0.03), lit = reduced ? 0.9 : 0.82 + 0.18 * pk;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  /* the glow along the whole gate, and the thin dark wire the bulbs hang on */
  c.beginPath(); c.moveTo(x0 - hw, yb);
  for (let i = 0; i < N; i++) c.lineTo(archPts[i * 2], archPts[i * 2 + 1]);
  c.lineTo(x0 + hw, yb);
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
function streaks(c, W, H, D, k, cx = W / 2){
  const sky = H * ROAD.y0, N = 36;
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
  c.save(); c.globalAlpha = a; c.strokeStyle = colName[0] === '#' ? colName : color(colName); c.lineCap = 'round'; c.lineWidth = Math.max(2, R * 0.045 * (1 - 0.5 * k));
  for (let i = 0; i < 16; i++){
    const ang = i / 16 * TAU, r0 = R * 0.28 * e + R * 0.1, r1 = R * (0.35 + 0.65 * e);
    c.beginPath(); c.moveTo(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0); c.lineTo(x + Math.cos(ang) * r1, y + Math.sin(ang) * r1); c.stroke();
  }
  c.fillStyle = color('earth.snow'); c.globalAlpha = a * (1 - k);
  c.beginPath(); c.arc(x, y, R * 0.12 * (1 - k), 0, TAU); c.fill();
  c.restore();
}

/* ---------------------------------------------------------------------------------------------------------------------------- the pads
   A glowing HEX pad (owner's pick, 2026-12-08): a rounded hexagon with a soft glow, an ink edge (the touchable's), a light rim, a faceted bevel, an inner outline and a bright middle. Kinds:
     'pad'   the ordinary pad (thing.orange)        'soft'  big and gentle, the breakdown's (thing.teal, a lighter face)
     'gold'  a gold hex with a star: double points (ui.gold)        'giant'  one huge hex at the end (thing.teal, a double outline and a sparkle)
   A pad is a THING, so it is in an object colour (the palette names in PAD_COLS), never in a player's colour; a child's colour shows only in the hit burst (hexBurst), the rating word and the pop-up.
   The cue is the same hexagon outline, bigger, closing in onto the pad's edge exactly on the beat. The body is baked (per colour, size and kind); the cue, the pulse and the fade are drawn live by drawPad(). */
export const PAD_R = { pad: 0.085, soft: 0.1, gold: 0.098, giant: 0.13 };
export const PAD_COLS = { pad: 'thing.orange', soft: 'thing.teal', gold: 'ui.gold', giant: 'thing.teal' };
const HEXV = Array.from({ length: 6 }, (_, i) => [1.1 * Math.cos(i * Math.PI / 3), 1.1 * Math.sin(i * Math.PI / 3)]);
/* a hexagon with round corners, centred at (dx, dy), at R x sc, added to the current path of g */
function hexPath(g, R, sc = 1, dx = 0, dy = 0){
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

/* A SWEEP RIBBON: a glowing band (an arc) across the screen from a start pad to an end pad, the way a hand glides (a slide). A light runs along it, starting on a beat and arriving at the end pad two beats on, so
   the speed of the glide is the speed of the light. rb { ax, ay, cx, cy, bx, by } in pixels (a quadratic curve), r the pad radius in pixels, o { a 0..1 how far it has appeared, u 0..1 the light's way along it
   (the light waits at the start, then runs), fade 0..1 (1 = gone), hit 0..1 (a lit trail behind the light) }. Things are in object colours: the ribbon is thing.teal with a light of ui.gold and snow. */
export function ribbonPoint(rb, u){ const v = 1 - u; return { x: v * v * rb.ax + 2 * u * v * rb.cx + u * u * rb.bx, y: v * v * rb.ay + 2 * u * v * rb.cy + u * u * rb.by }; }
export function drawRibbon(c, rb, r, o){
  const a = clamp((o.a == null ? 1 : o.a) * (1 - clamp(o.fade || 0, 0, 1)), 0, 1); if (a <= 0.01) return;
  const N = 30, pts = []; for (let i = 0; i <= N; i++) pts.push(ribbonPoint(rb, i / N));
  const teal = color('thing.teal'), upto = (u) => { c.beginPath(); const n = Math.max(1, Math.round(clamp(u, 0, 1) * N)); for (let i = 0; i <= n; i++) i ? c.lineTo(pts[i].x, pts[i].y) : c.moveTo(pts[i].x, pts[i].y); };
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.globalAlpha = 0.22 * a; upto(1); c.strokeStyle = teal; c.lineWidth = r * 1.5; c.stroke();
  c.globalAlpha = 0.9 * a; upto(1); c.strokeStyle = INK(); c.lineWidth = r * 0.56; c.stroke();
  c.globalAlpha = a; upto(1); c.strokeStyle = tone(teal, 'light'); c.lineWidth = r * 0.4; c.stroke();
  c.globalAlpha = 0.85 * a; upto(1); c.strokeStyle = color('earth.snow'); c.lineWidth = r * 0.1; c.stroke();
  const m = ribbonPoint(rb, 0.5);                                                                                                  /* (a dot at the middle: the beat between) */
  c.globalAlpha = 0.9 * a; c.fillStyle = INK(); c.beginPath(); c.arc(m.x, m.y, r * 0.2, 0, TAU); c.fill(); c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(m.x, m.y, r * 0.12, 0, TAU); c.fill();
  const u = o.u == null ? 0 : clamp(o.u, 0, 1);
  if (u > 0.01){ c.globalAlpha = 0.8 * a; upto(u); c.strokeStyle = color('ui.gold'); c.lineWidth = r * 0.22; c.stroke(); }
  const L = ribbonPoint(rb, u);                                                                                                    /* the light */
  glowScaled(c, 'ui.gold', L.x, L.y, r * 1.7, 0.9 * a);
  c.globalAlpha = a; c.fillStyle = INK(); c.beginPath(); c.arc(L.x, L.y, r * 0.42, 0, TAU); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(L.x, L.y, r * 0.32, 0, TAU); c.fill();
  c.fillStyle = color('ui.gold'); c.beginPath(); c.arc(L.x, L.y, r * 0.17, 0, TAU); c.fill();
  c.restore();
}

/* a light that runs down the road when a child hits a pad Perfect or Great: a bright band across the road, travelling away toward the horizon in a little under a second. list: [{ k 0..1, hex }] (k the
   progress); D the road's distance now. Drawn in the same view as the road (so it follows its bends and hills). */
export const PULSE_S = 0.8;
export function roadPulses(c, W, H, D, grid, list){
  if (!list || !list.length) return;
  const zs = list.map(p => 1 + 11 * Math.pow(clamp(p.k, 0, 1), 1.4)), pts = roadLine(D, grid, zs);
  c.save(); c.lineCap = 'round';
  list.forEach((p, i) => {
    const q = pts[i], k = clamp(p.k, 0, 1), z = zs[i], hw = W * ROAD.half / z, x = W / 2 + q.x * W, y = q.y * H, a = (1 - k) * (k < 0.08 ? k / 0.08 : 1);
    if (a <= 0.01 || y > H + 4) return;
    c.globalAlpha = 0.35 * a; c.strokeStyle = p.hex; c.lineWidth = Math.max(6, H * 0.05 / z); c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x + hw, y); c.stroke();
    c.globalAlpha = 0.9 * a; c.strokeStyle = color('earth.snow'); c.lineWidth = Math.max(2, H * 0.012 / z); c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x + hw, y); c.stroke();
  });
  c.restore();
}

/* the hit: a burst in the HITTER's colour (a hex, the player's colour): the pad's own outline ghosting outward, little hexes flying off, the real firework's rays. k 0..1 (0 = the touch). spread < 1 keeps it small in a narrow lane */
export function hexBurst(c, x, y, R, hex, k, spread = 1){
  if (k >= 1) return;
  const e = 1 - (1 - k) * (1 - k), fade = 1 - k * 0.75;
  c.save();
  glowScaled(c, hex, x, y, R * (1.6 + 1.4 * e * spread) * 1.35 * (0.55 + 0.45 * spread), 0.8 * fade);
  c.globalAlpha = 0.9 * fade; c.translate(x, y); c.lineJoin = 'round';
  c.beginPath(); hexPath(c, R, 1.0 + 0.9 * e * Math.min(1, spread)); c.strokeStyle = INK(); c.lineWidth = R * 0.14; c.stroke(); c.strokeStyle = color('earth.snow'); c.lineWidth = R * 0.07; c.stroke();
  c.beginPath(); hexPath(c, R, 0.95 - 0.2 * k); c.fillStyle = hexA(hex, 0.6); c.fill();
  c.restore();
  firework(c, x, y, R * (1.0 + 1.0 * spread), k, hex);
  const n = 9;
  c.save(); c.lineJoin = 'round';
  for (let i = 0; i < n; i++){                                 /* little pieces of the shape (none flying straight down, where the word is) */
    const a = i / n * TAU + 0.35; if (Math.sin(a) > 0.75) continue;
    const dd = R * (1.2 + 1.5 * e) * spread * (0.85 + 0.3 * ((i * 7) % 3) / 2), s = R * (0.2 + 0.05 * (i % 3));
    c.save(); c.translate(x + Math.cos(a) * dd, y + Math.sin(a) * dd); c.globalAlpha = fade;
    c.beginPath(); hexPath(c, s, 1); c.fillStyle = INK(); c.strokeStyle = INK(); c.lineWidth = s * 0.3; c.fill(); c.stroke();
    c.fillStyle = i % 3 ? hex : color('earth.snow'); c.beginPath(); hexPath(c, s, 1); c.fill(); c.restore();
  }
  c.restore();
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

/* ---------------------------------------------------------------------------------------------------------------------------- the fly-in design (owner, 2026-12-09)
   Eight FIXED spots on the screen (the game's SPOTS); each shows as a faint orange outline (a socket) all round. A pad starts small at the far end of the road (FLY: the vanishing point, size e0) and flies
   down a straight line to its spot at a CONSTANT speed (e runs e0 -> 1 in a straight line, and the pad's size is e x its full size), and stops dead on its spot exactly on its beat. A pad in flight is the landed pad,
   only smaller: full opacity, no trail, no ghost, no flash, no pulse, no landing pop. A hit is one small, clean, short burst (BURST_S) in the hitter's colour. A hold is a SNAKE: an orange head with a solid orange
   tube behind it running back along the flight line toward the end of the road, whose length is the hold's time; the head lands on its beat and the tail keeps sliding in and is swallowed by it. */
export const SPOT_R = 0.065;                                      /* a pad's radius, in screen heights */
export const FLY = { x: 0.5, y: ROAD.y0, e0: 0.1, eMin: 0.02 };   /* the far end of the road (shares), where a pad starts (its size share e0), the farthest the snake's tail is drawn */
export const BURST_S = 0.4;                                       /* a hit's burst lasts this long (s) */
/* e (0..1: the share of the way from the far end to the spot, and the share of the full size) of a thing that started its flight at time t0 and takes `flightS` seconds; constant speed, 1 (landed) and no more after */
export const flightE = (t, t0, flightS) => { const u = (t - t0) / flightS; return u >= 1 - 1e-9 ? 1 : FLY.e0 + (1 - FLY.e0) * u; };
/* the screen place (pixels) of a pad bound for the spot (fx, fy) (shares) at flight share e */
export const flyPoint = (W, H, fx, fy, e) => [W * (FLY.x + (fx - FLY.x) * e), H * (FLY.y + (fy - FLY.y) * e)];

/* an empty socket: a dim hex outline with a faint dish inside, so the child learns where a pad will land */
export function drawSocket(c, x, y, R){
  c.save(); c.translate(x, y); c.lineJoin = 'round';
  const g = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.5); g.addColorStop(0, alpha('earth.snow', 0.1)); g.addColorStop(1, alpha('earth.snow', 0));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 1.5, 0, TAU); c.fill();
  c.beginPath(); hexPath(c, R, 1); c.fillStyle = alpha('night.shade', 0.5); c.fill();
  c.strokeStyle = alpha('night.shade', 0.9); c.lineWidth = R * 0.12; c.stroke();
  c.beginPath(); hexPath(c, R, 1); c.strokeStyle = alpha('thing.orange', 0.85); c.lineWidth = Math.max(3, R * 0.075); c.stroke();
  c.beginPath(); hexPath(c, R, 0.55); c.strokeStyle = alpha('thing.orange', 0.4); c.lineWidth = Math.max(1.5, R * 0.03); c.stroke();
  c.restore();
}
/* the plain orange pad, solid and unchanged at every size (fade 0..1: a missed pad fading away softly) */
export const drawSolidPad = (c, x, y, r, fade = 0) => drawPad(c, x, y, r, PAD_COLS.pad, { k: 1, kind: 'pad', cue: null, pulse: 0, fade });
/* a hit pad: it brightens and fades away over BURST_S (k 0..1) */
export function drawHitPad(c, x, y, R, k){
  if (k >= 1) return;
  drawSolidPad(c, x, y, R, Math.min(0.999, k));
  c.save(); c.globalAlpha = 0.4 * (1 - k); c.translate(x, y); c.beginPath(); hexPath(c, R, 1); c.fillStyle = color('earth.snow'); c.fill(); c.restore();
}
/* the hit: one short (BURST_S), small, clean burst in the HITTER's colour (hex: a colour string): a thin outline growing a little and six tiny hexes drifting out. k 0..1 */
export function smallBurst(c, x, y, R, hex, k){
  if (k < 0 || k >= 1) return;
  const e = 1 - (1 - k) * (1 - k), al = 1 - k;
  c.save(); c.lineJoin = 'round'; c.translate(x, y);
  c.globalAlpha = 0.8 * al; c.beginPath(); hexPath(c, R, 1.08 + 0.3 * e); c.strokeStyle = hex; c.lineWidth = R * 0.07 * (1 - 0.5 * k); c.stroke();
  for (let i = 0; i < 6; i++){
    const a = i / 6 * TAU + 0.5, d = R * (1.15 + 0.5 * e), s = R * 0.1 * (1 - 0.4 * k);
    c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.globalAlpha = 0.9 * al; c.beginPath(); hexPath(c, s, 1); c.fillStyle = i % 2 ? hex : color('toy.cream'); c.fill(); c.restore();
  }
  c.restore();
}
/* the SNAKE's body: a solid orange tube from the head (flight share eH) back along the flight line toward the end of the road (to eT, which is where the tail's end is), narrowing with distance, with a thin dark
   segment line for each of `marks` (the flight shares of the body points that were one beat apart when they started, so the lines flow in with the body). Everything on it moves at the pad's constant speed. */
export function drawSnake(c, W, H, fx, fy, R, eH, eT, marks = []){
  eT = Math.max(FLY.eMin, eT);
  if (eT >= eH - 1e-4) return;
  const col = color(PAD_COLS.pad), ink = INK(), n = Math.max(40, Math.ceil((eH - eT) * 180));
  const pt = (i) => { const e = eT + (eH - eT) * i / n, [x, y] = flyPoint(W, H, fx, fy, e); return [x, y, R * e * 0.8]; };
  c.save(); c.lineJoin = 'round';
  for (const pass of [0, 1, 2]){
    for (let i = 0; i <= n; i++){
      const [x, y, r] = pt(i); c.beginPath(); c.arc(x, y, pass === 2 ? r * 0.4 : r + (pass === 0 ? 0.14 * r + 2.5 : 0), 0, TAU);
      c.fillStyle = pass === 0 ? ink : pass === 1 ? col : alpha('toy.cream', 0.14); c.fill();
    }
  }
  for (const e of marks){
    if (e <= eT + 0.004 || e >= eH - 0.004) continue;
    const [x, y] = flyPoint(W, H, fx, fy, e), r = R * e * 0.8, [x2, y2] = flyPoint(W, H, fx, fy, e + 0.01), an = Math.atan2(y2 - y, x2 - x);
    c.save(); c.translate(x, y); c.rotate(an); c.beginPath(); c.moveTo(0, -r); c.lineTo(0, r); c.strokeStyle = alpha('night.shade', 0.55); c.lineWidth = Math.max(1.5, r * 0.12); c.lineCap = 'round'; c.stroke(); c.restore();
  }
  c.restore();
}
