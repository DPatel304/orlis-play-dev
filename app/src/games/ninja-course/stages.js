/* Ninja Course's pictures: what the Course engine (types/course.js) asks of its art. `art.drawLane(game, c, i, lane)` paints one lane: the TREETOP TRAIL (owner, 2026-12-08, option C of
   docs/ninja-course/looks/; it replaced the backyard) seen side-on from its own runner's camera: treehouse decks round big trunks joined by rope bridges with nets, logs, the rope with leafy
   garlands and its swinging padded bars, the water spouts, the climbing net up to the treehouse, the slide and the leaf pile; the ghost, the runner, the flags and their split signs, the running
   time. The drawers of the things themselves are ninja-course-art.js; the runner is the three-quarter cube character (kit2d/figure-side.js, decision 0103 point 9).

   The look keeps the 2D kit's rules (0038, 0041, 0069, 0074): palette by name only, a thin ink edge on the characters (the runners, the owl) only, the sun upper left, the players the boldest
   things, the obstacles in the object colours (0078) and wood. Nothing can be fallen off: every gap between decks is a bridge with a net, over the leafy depths. Everything that repeats is baked
   once and copied (docs/draw-speed.md): the sky, the two treetop bands, a deck, a bridge, a log, a garland, the net and its slide, the leaf pile; the moving things (clouds, the bars, the owl,
   the bird) are a few shapes each.

   A lane at the one-player scale (k 1, 1920 x 1080): the runner 285 tall, the ground line at 0.838 of the height, 600 px for each u of the course. A lane of four is k 0.75 and the backdrop is
   squeezed to fit under its top, as in docs/ninja-course/side/s4. */
import { color, alpha, sprite, crew, body, themeOn, drawLayer, THEMES, drawPic, drawSun, SX, SPEED, CODE_POSE, clock, clamp, sfx } from '../../../kit/index.js';
import { drawSide } from './figure-side.js';
import * as A from './art.js';
/* where the sun is across the sky (a share of the width): right of the middle, between the hint words and the clock, so it is never behind the badges in the corner */
const SUN_X = 0.74;

export const PXU = 760;               /* pixels for each u of the course, at the one-player scale: how fast the ground rushes by (420 until 2026-12-08, 600 until 0221's faster run) */
const POOL_W = 630;                   /* the leaf pile's width at the one-player scale */
export const RUNNER = 285;            /* the runner's size S (it stands 0.875 S tall) */
export const U_BOX = 190;             /* a cardboard box's size (a wall row) */
const PAR = 0.6;                      /* the near treetops are further away: they slide by at this share of the walkway's speed */
const TAU = Math.PI * 2;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const LINE = 250;                     /* the rope's height above the walkway (at k 1): a standing runner is 250 tall, a ducking one under 200 */
const PR = (name, c, f) => f();      /* (a part of a lane, named: the draw profile of tools/draw-bench.mjs --profile reads the callers by line) */

/* a picture baked once under `key` (w x h, with the anchor (ox, oy) where the drawing's own origin goes) and copied to (x, y); with no canvas to bake on, it is drawn directly */
function blit(c, key, w, h, ox, oy, x, y, paint){
  const s = sprite(key, w, h, (g) => { g.translate(ox, oy); paint(g); });
  if (s) c.drawImage(s, Math.round(x - ox), Math.round(y - oy));
  else { c.save(); c.translate(x, y); paint(c); c.restore(); }
}
/* the lane's own measures */
export function metrics(L, n, i, u = 1){
  /* every size here is in the 1920 x 1080 picture's pixels times the lane's scale (L.k) times u, how big the real picture is next to that one (a smaller window is the same picture smaller) */
  const k = L.k * u, gy = L.gy, avail = gy - L.y;
  const kv = Math.min(L.k, (avail / u - 14) / 380) * u;           /* the backdrop's vertical scale (squeezed in a short lane) */
  return { k, u, gy, kv, S: RUNNER * k, px: PXU * k, sx: 0, house: avail >= 600 * kv, w: L.w, y0: L.y, y1: L.y + L.h, top: L.top || 0, n, i };
}

/* ---------- the ground: the walkway's levels (2026-12-08, decision 0127: stairs and slopes) ---------- */
/* A course's `ground` (ninja-course-route.js) made into pieces along x: decks round trunks, and between them a rope bridge (sloped when the levels differ), stairs, the balance beam
   or the gap the vine crosses; the last big deck runs on to the end. levelAt(x) is the walkway's level there (whole levels on decks, a straight line between: the runner walks it). */
export const LEVEL = 150;             /* one level up, in pixels at the one-player scale of 0103 (k 1) */
const STEPS_PER_LEVEL = 5;            /* a staircase's steps for each level it climbs (30 px at k 1) */
const GROUNDS = new WeakMap();
export function groundOf(C){
  let g = GROUNDS.get(C); if (g) return g;
  const d = C.ground, segs = [], trees = [];
  if (!d) segs.push({ x0: -1e9, x1: 1e9, kind: 'end', l0: 0, l1: 0 });
  else {
    let prev = null;
    for (const [x, lv, way, half = 0.8] of d.decks){
      const a = prev ? x - half : Math.min(x - half, -6), b = x + half;
      if (prev) segs.push({ x0: prev.b, x1: a, kind: way || 'bridge', l0: prev.lv, l1: lv });
      segs.push({ x0: a, x1: b, kind: 'deck', l0: lv, l1: lv, tree: x });
      trees.push(x); prev = { b, lv };
    }
    segs.push({ x0: prev.b, x1: d.end.x, kind: d.end.way || 'bridge', l0: prev.lv, l1: d.end.level });
    segs.push({ x0: d.end.x, x1: 1e9, kind: 'end', l0: d.end.level, l1: d.end.level });
    trees.push(...(d.posts || []));
  }
  trees.sort((a, b) => a - b);
  const levelAt = (x) => {
    if (x <= segs[0].x0) return segs[0].l0;
    for (const s of segs) if (x <= s.x1) return s.l0 + (s.l1 - s.l0) * clamp((x - s.x0) / Math.max(1e-6, s.x1 - s.x0), 0, 1);
    return segs[segs.length - 1].l1;
  };
  /* on stairs the feet go up a whole step at a time: footAt is levelAt with each staircase cut into its steps (STEPS_PER_LEVEL a level, as A.stairs draws them) */
  const stepsOf = (s) => Math.max(2, Math.round(Math.abs(s.l1 - s.l0) * STEPS_PER_LEVEL));
  const footAt = (x) => {
    for (const s of segs) if (s.kind === 'stairs' && x > s.x0 && x < s.x1){
      const n = stepsOf(s), q = Math.min(n - 1, Math.floor((x - s.x0) / (s.x1 - s.x0) * n));
      return s.l0 + (s.l1 - s.l0) * (s.l1 > s.l0 ? (q + 1) / n : q / n);
    }
    return levelAt(x);
  };
  g = { segs, trees, levelAt, footAt, stepsOf, ropes: (d && d.ropes) || [] };
  GROUNDS.set(C, g); return g;
}

/* ---------- the camera: one picture for everyone (0127) ---------- */
/* One runner: the camera rides with them (they stand at SX across the screen). Two to four: it keeps the pack in the middle and the front runner no further than PACK_R across
   (the engine's breeze keeps the last one in view: types/course-route.js PACK). Up and down it follows the walkway's level, a little behind, so a staircase is seen as one. */
const PACK_A = 0.36, PACK_R = 0.68;
export function camera(G, dt = 0){
  const seats = G.seatList(), n = seats.length, gr = groundOf(G.C), L = G.lanes(1920, 1080)[0], px = PXU * L.k;
  let A, target;
  if (n === 1){ A = G.sxShare != null ? G.sxShare : SX; target = G.R[seats[0]].x; }
  else {
    const xs = seats.map(i => G.R[i].x), lead = Math.max(...xs), tail = Math.min(...xs);
    A = PACK_A; target = (lead + tail) / 2;
    if ((lead - target) * px > (PACK_R - A) * 1920) target = lead - (PACK_R - A) * 1920 / px;
  }
  let cam = G._cam;
  if (!cam || cam.n !== n){ cam = G._cam = { x: target, h: gr.levelAt(target), A, n }; return cam; }
  cam.A = A;
  cam.x = n === 1 || dt <= 0 ? (n === 1 ? target : cam.x) : cam.x + (target - cam.x) * Math.min(1, dt * 8);
  if (dt > 0) cam.h += (gr.levelAt(cam.x) - cam.h) * Math.min(1, dt * 3);
  return cam;
}
/* where seat i stands in the pack (0 the furthest back): a step down the picture for each, so four on one walkway are not one on top of another */
const depthOf = (G, i) => { const s = G.seatList(), n = s.length; return n > 1 ? (s.indexOf(i) - (n - 1) / 2) : 0; };
const DEPTH = 18, NET_DX = 52;       /* (pixels at k 1: down the picture for each place in the pack; across the climbing net) */
/* where runner i's feet are in the 1920 x 1080 picture (the engine's effects: a puff, a splash) */
export function screenOf(G, i){
  const cam = G._cam || camera(G, 0), L = G.lanes(1920, 1080)[0], k = L.k, r = G.R[i], gr = groundOf(G.C), gy0 = L.gy;
  return { sx: 1920 * cam.A + (r.x - cam.x) * PXU * k, gy: gy0 - (gr.levelAt(r.x) - cam.h) * LEVEL * k + depthOf(G, i) * DEPTH * k, k };
}

/* ---------- the backdrop: the treetop trail ---------- */
const TREE_H = 1900;                 /* a trail tree's height at k 1: its crown starts well over a runner's head */
/* what stands in the bands behind and below the trail, over and over: [painted piece, height at k 1]; `row` in the backdrop lays them out */
const GROVE = [['tree-green', 520], ['tree-green-wide', 430], ['tree-green', 400], ['tree-green-wide', 540], ['tree-green', 460]];
const GARDEN = [['blossom-bush', 170], ['hedge-clump', 110], ['blossom-bush', 130], ['blossom-bush', 190], ['hedge-clump', 130], ['blossom-bush', 150]];      /* (no fences, rocks or stumps here: at the walkway's height they look like things to hop over) */
const FLOOR = [['blossom-bush', 200], ['hedge-clump', 120], ['blossom-bush', 140], ['mossy-rock', 130], ['blossom-bush', 170], ['blossom-bush', 130], ['hedge-clump', 150]];
const FAR = 0.25;                     /* the far treetops slide by at this share of the walkway's speed (the near ones at PAR) */
function backdrop(c, G, L, M, cam, t){
  const { w, gy, kv, k, y0, y1 } = M, W = w, key = `nc:${Math.round(w)}x${Math.round(L.h)}:${Math.round(gy - y0)}:${kv.toFixed(3)}`, X = M.X, lift = M.camH * LEVEL * k;
  const nearTop = gy - 300 * kv + lift * 0.4, farTop = gy - 470 * kv + lift * 0.2;
  /* the sky (as tall as the far treetops can uncover), the sun and its warm light: one baked picture */
  const skyH = Math.max(1, Math.ceil(gy - 470 * kv + 3 * LEVEL * k - y0 + 140 * kv));
  /* the shared Spring theme when its pictures are here (the owner, 2026-12-11: "ninja course ... should be on spring too"): its sky, painted clouds
     and far and middle hills behind the treetops, sliding by at their own speeds; the treetops, trunks and walkway stay the trail's own */
  const spring = themeOn('spring');
  PR('sky', c, () => blit(c, (spring ? 'nc:sky:spring:' : 'nc:sky:sun:') + key, W, skyH, 0, 0, 0, y0, (g) => {
    if (spring){ const gr = g.createLinearGradient(0, 0, 0, skyH); gr.addColorStop(0, color(THEMES.spring.sky[0])); gr.addColorStop(1, color(THEMES.spring.sky[1])); g.fillStyle = gr; g.fillRect(0, 0, W, skyH); }
    else A.sky(g, W, skyH);
    /* the sun sits right of the middle, clear of the players' badges in the top left corner (the playtest, 2026-12-16: it was behind them) */
    if (!spring) A.sun(g, SUN_X * W, Math.max(40, (gy - 470 * kv - y0) * 0.16), 64 * Math.max(0.55, kv));
    A.warmLight(g, W, gy - 470 * kv - y0, SUN_X * W, 150);
  }));
  /* on Spring, the shared painted sun (0146: the sun is a painted piece), drawn live so it rocks like everyone else's */
  if (spring) PR('sun', c, () => { c.save(); c.translate(SUN_X * W, y0 + Math.max(40, (gy - 470 * kv - y0) * 0.16)); drawSun(c, 52 * Math.max(0.55, kv), { spin: t * 0.08 }); c.restore(); });
  /* clouds drift slowly (and a little with the walkway), low enough to pass under the badges and the sun */
  const span = W + 500;
  PR('clouds', c, () => { for (const [bx, by, s, sp] of [[0.3, 0.58, 120, 7], [0.62, 0.5, 90, 5], [0.93, 0.7, 100, 6]]){
    const x = ((bx * W + t * sp - cam * M.px * 0.04) % span + span) % span - 250;
    const cs = s * Math.max(0.55, kv);
    if (spring){ const id = THEMES.spring.clouds[[0.3, 0.62, 0.93].indexOf(bx)][0]; drawPic(c, id, x + cs * 0.6, y0 + (farTop - y0) * by, cs * 0.9); continue; }
    blit(c, `nc:cloud:${Math.round(cs)}`, Math.ceil(cs * 2.4), Math.ceil(cs * 1.3), cs * 1.2, cs * 0.85, x, y0 + (farTop - y0) * by, (gg) => A.cloud(gg, 0, 0, cs));
  } });
  /* the far treetops and the near ones: two baked tiles each, copied side by side at their own speed (the near band runs on down under the walkway: the leafy depths, never a drop) */
  const band = (name, top, par, r, seed, col, sun, amt) => {
    const P = Math.round(1600 * kv), hh = Math.ceil(y1 - top + r * 1.2 + 3 * LEVEL * k), off = ((-cam * M.px * par) % P + P) % P - P;
    for (let x = off; x < W; x += P) blit(c, `nc:${name}:${P}x${hh}`, P, hh, 0, Math.ceil(r * 1.2), x, top, (g) => A.canopy(g, P, 0, hh - r * 1.2, r, col, seed, sun, amt));
  };
  const hills = (id, bottom, h, par, lit) => { const sw = h * 8 * 1.5; drawLayer(c, W, 1, id, bottom, h, { wide: 1.5, shift: (cam * M.px * par) / sw + 0.3, lit }); };
  if (spring) PR('far', c, () => { hills('layer-far', farTop + 230 * kv, 300 * kv, FAR * 0.5, 0.15); hills('layer-mid', nearTop + 120 * kv, 280 * kv, FAR, 0.5); });
  else PR('far', c, () => band('far', farTop, FAR, 120 * kv, 5, 'meadow.far'));
  const row = (items, foot, par, gap) => {
    const step = gap * kv, at = cam * M.px * par, n = items.length;
    for (let j = Math.floor((at - 400 * kv) / step); j * step - at < W + 400 * kv; j++){ const [id, h] = items[((j % n) + n) % n], q = (j * 7 % 5 + 5) % 5; drawPic(c, id, (j + (q - 2) * 0.11) * step - at, foot + ((q * 3) % 5 - 2) * 9 * kv - h * kv / 2, h * kv, { flip: j % 2 === 0 }); }
  };
  if (spring) PR('grove', c, () => row(GROVE, nearTop + 70 * kv, 0.42, 430));
  PR('near', c, () => band('near', nearTop, PAR, 105 * kv, 9, 'meadow.fresh', 'meadow.sunlit', 0.35));
  if (spring) PR('garden', c, () => row(GARDEN, nearTop + 150 * kv, PAR, 460));
  /* the trail's trees, at the walkway's own speed (each deck is round one): on Spring the painted trees, their feet down in the leaves below and their crowns over the walkway */
  const vis0 = cam - (M.sx + 700) / M.px, vis1 = cam + (W - M.sx + 700) / M.px, gr = M.ground;
  PR('trees', c, () => gr.trees.forEach((tx, i) => {
    if (tx < vis0 || tx > vis1) return;
    if (spring) drawPic(c, i % 2 ? 'tree-green-wide' : 'tree-green', X(tx), gy + 260 * k + lift - TREE_H * k / 2, TREE_H * k, { flip: i % 3 === 1 });
    else A.trunk(c, X(tx), y0, y1, 150 * k);
  }));
  PR('below', c, () => band('below', gy + 150 * kv + lift * 0.7, 0.85, 90 * kv, 13, 'meadow.fresh', 'meadow.sunlit', 0.12));
  if (spring) PR('floor', c, () => row(FLOOR, gy + 315 * kv + lift * 0.7, 0.85, 430));
  PR('treehouses', c, () => treehouses(c, G, M, t));
  /* the owl on its branch */
  PR('owls', c, () => owls(c, G, M, t));
  /* the walkway: the decks, and the bridges, stairs, the beam and the gap between them */
  PR('walkway', c, () => {
    const d = 62 * k;
    for (const s of gr.segs){
      if (s.x1 < vis0 - 1 || s.x0 > vis1 + 1) continue;
      const ya = M.Yl(s.x0), yb = M.Yl(s.x1);
      if (s.kind === 'deck'){ const aa = X(s.x0), bb = X(s.x1); blit(c, `nc:deck:${Math.round(bb - aa)}:${k.toFixed(2)}`, Math.ceil(bb - aa + 30 * k), Math.ceil(d + 30 * k), 0, 10 * k, aa, ya, (g) => A.deck(g, 0, bb - aa, 0, d, k)); }
      else if (s.kind === 'end') A.deck(c, Math.max(-40, X(s.x0)), W + 40, ya, d, k);
      else if (s.kind === 'stairs') A.stairs(c, X(s.x0), ya, X(s.x1), yb, k, gr.stepsOf(s));
      else if (s.kind === 'beam'){ A.safetyNet(c, X(s.x0), X(s.x1), ya, yb, k, 130); A.balanceBeam(c, X(s.x0), X(s.x1), ya, k); }
      else if (s.kind === 'vine') A.safetyNet(c, X(s.x0), X(s.x1), ya, yb, k, 210);
      else {
        /* a rope bridge: baked level, and turned to run up or down a slope */
        const x0 = X(s.x0), x1 = X(s.x1), len = Math.hypot(x1 - x0, yb - ya), ang = Math.atan2(yb - ya, x1 - x0);
        c.save(); c.translate(x0, ya); if (Math.abs(ang) > 1e-3) c.rotate(ang);
        blit(c, `nc:bridge:${Math.round(len)}:${k.toFixed(2)}`, Math.ceil(len), Math.ceil(260 * k), 0, 100 * k, 0, 0, (g) => A.ropeBridge(g, 0, len, 0, k));
        c.restore();
      }
    }
  });
}
/* the owl: on a branch of the tree at 9 (it stretches its wings at 0:08), then on the tree at 61.6 (it flies off to the treehouse at 1:00) */
const PERCH = 550;                    /* the owl's branch above the walkway (at k 1): up among the leaves */
function owls(c, G, M, t){
  const k = M.k, s = 130 * k, X = M.X, Y = M.Y, i = M.me;
  const spring = themeOn('spring'), perch = (tx, x, y, wings, blink) => {
    if (spring && x == null) return;     /* (a branch with no owl is only a line on the leaves) */
    c.fillStyle = color('earth.bark'); c.beginPath(); c.roundRect(X(tx), y - 4 * k, 230 * k, 22 * k, 11 * k); c.fill();
    if (!spring){ c.fillStyle = color('meadow.fresh'); c.beginPath(); c.arc(X(tx) + 236 * k, y - 4 * k, 34 * k, 0, TAU); c.fill(); }     /* (on Spring the tree's own leaves are round it) */
    if (x != null) A.owl(c, x, y - 2 * k, s, blink, wings);
  };
  const stretch = G.surpriseAge(i, 0), move = G.surpriseAge(i, 4), blink = (t % 4.3) < 0.15 ? 1 : 0;
  if (X(9) > -400 && X(9) < M.w + 200){ const a = stretch == null ? 0 : Math.sin(clamp(stretch / 1.6, 0, 1) * Math.PI); perch(9, X(9) + 130 * k, Y(9) - PERCH * k, a, blink); }
  const T2 = 61.6, by = Y(T2) - PERCH * k;
  if (X(T2) > -400 && X(T2) < M.w + 200){
    const u = move == null ? 0 : clamp(move / 1.0, 0, 1);
    perch(T2, u < 1 ? X(T2) + 130 * k + u * 520 * k : null, by - Math.sin(u * Math.PI) * 190 * k, u > 0 && u < 1 ? Math.abs(Math.sin(u * 20)) : 0, blink);
  }
}

/* ---------- the sights along the trail (0221): nothing to do but run past them, and they answer ---------- */
/* `past` is how far the front runner is beyond a place (u): what a sight does is read from it, so nothing is kept */
const past = (G, x) => Math.max(...G.seatList().map(i => G.R[i].x)) - x;
const near = (M, x, m = 400) => M.X(x) > -m && M.X(x) < M.w + m;
/* treehouses up in the crowns, each with a friend on its porch who hops as the runners go by */
function treehouses(c, G, M, t){
  const k = M.k;
  for (const [tx, id, h] of G.C.sights.houses){
    if (!near(M, tx, 500)) continue;
    const x = M.X(tx), y = M.Yl(tx) - 560 * k, d = past(G, tx), hop = d > -1.6 && d < 1.2 ? Math.abs(Math.sin(t * 7)) * 34 * k : 0;
    A.treehouse(c, x - 40 * k, y, 300 * k, k);
    A.deck(c, x - 230 * k, x + 290 * k, y, 34 * k, k);
    drawPic(c, id, x + 205 * k, y - h * k / 2 - 4 * k - hop, h * k);
  }
}
/* strings of little flags from tree to tree over the runners' heads, a bell in the middle of each that rings as they pass under */
const STRING = 430, PENNANTS = ['thing.orange', 'earth.snow', 'thing.teal', 'ui.gold'];
function strings(c, G, M, t){
  const k = M.k;
  for (const [a, b] of G.C.sights.strings){
    if (M.X(b) < -50 || M.X(a) > M.w + 50) continue;
    const xa = M.X(a), xb = M.X(b), ya = M.Yl(a) - STRING * k, yb = M.Yl(b) - STRING * k, sag = 70 * k, n = Math.round((xb - xa) / (75 * k));
    const at = (u) => [xa + (xb - xa) * u, ya + (yb - ya) * u + sag * 4 * u * (1 - u)];
    c.strokeStyle = color('autumn.hay'); c.lineWidth = Math.max(2, 5 * k); c.beginPath(); c.moveTo(xa, ya); c.quadraticCurveTo((xa + xb) / 2, (ya + yb) / 2 + 2 * sag, xb, yb); c.stroke();
    for (let q = 1; q < n; q++){
      const [x, y] = at(q / n), w = 22 * k, sway = Math.sin(t * 2.4 + q) * 6 * k;
      c.fillStyle = color(PENNANTS[q % 4]); c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.lineTo(x + sway, y + 48 * k); c.closePath(); c.fill();
    }
    const [bx, by] = at(0.5), d = past(G, (a + b) / 2), h = 100 * k;
    c.save(); c.translate(bx, by); c.rotate(d > 0 ? Math.sin(d * 14) * Math.exp(-d) * 0.7 : Math.sin(t * 1.5) * 0.05); drawPic(c, 'bell', 0, h / 2, h); c.restore();
  }
}
/* bluebirds on the rails that fly up as the runners come, and heaps of leaves they run through */
function trailside(c, G, M, t){
  const k = M.k;
  for (const x of G.C.sights.birds){
    const u = Math.max(0, past(G, x) + 0.8), px = M.X(x) + u * 420 * k;
    if (u < 3 && near(M, x)) bird(c, px, M.Y(x) - 105 * k - u * u * 260 * k, 38 * k, u ? Math.sin(t * 34) : 1);
  }
  for (const x of G.C.sights.leaves){
    if (!near(M, x, 700)) continue;
    const d = past(G, x), w = 230 * k, y = M.Y(x), flat = d > 0 ? 0.45 : 1;
    c.save(); c.translate(M.X(x), y); c.scale(1, flat); blit(c, `nc:heap:${k.toFixed(2)}`, Math.ceil(w + 40), Math.ceil(95 * k + 40), w / 2 + 20, 95 * k + 20, 0, 0, (g) => A.leafPile(g, 0, 0, w, 80 * k)); c.restore();
    if (d > 0 && d < 1.6) for (let q = 0; q < 14; q++){
      const up = 1.5 + (q * 7 % 5) * 0.35, lx = M.X(x) + ((q * 5 % 14) / 14 - 0.35) * 420 * k * (0.4 + d), ly = y - (up * d - 1.15 * d * d) * 260 * k;
      if (ly > y) continue;
      c.save(); c.translate(lx, ly); c.rotate(q + d * 6); c.fillStyle = color(q % 3 ? 'autumn.amber' : 'autumn.rust'); c.beginPath(); c.ellipse(0, 0, 17 * k, 9 * k, 0, 0, TAU); c.fill(); c.restore();
    }
  }
}
/* the friends waiting at the leaf pile, who jump for joy when somebody lands in it */
function finishCrowd(c, G, M, t){
  const k = M.k, cheer = G.seatList().some(i => G.R[i].finishT != null);
  for (const [x, id, h] of G.C.sights.crowd) if (near(M, x)) drawPic(c, id, M.X(x), M.Y(x) - h * k / 2 - (cheer && !id.startsWith('fence') ? Math.abs(Math.sin(t * 7 + x * 3)) * 40 * k : 0), h * k);
}
/* the bells ring and the leaves crunch as the front runner reaches them */
function sightSounds(G){
  const x = past(G, 0), was = G._sightX ?? x, met = (at) => was < at && x >= at; G._sightX = x;
  if (G.C.sights.strings.some(([a, b]) => met((a + b) / 2))) sfx.chime?.();
  if (G.C.sights.leaves.some(met)) sfx.crunch?.();
}

/* ---------- the things on the way ---------- */
const HURDLE_K = [0.8, 0.66];        /* (a hop of 0.62 S clears the tallest: the figure's cut-out buffer allows no more) */
/* the painted things to hop over, after the two logs: [piece, height at k 1] (low enough for a hop to clear) */
const HOPS = { 2: ['stump', 125], 3: ['hurdle', 155], 4: ['cone', 150] };
function hurdle(c, M, px, gy, variant){
  if (HOPS[variant]){ const [id, h] = HOPS[variant]; drawPic(c, id, px, gy - (h / 2 - 8) * M.k, h * M.k); return; }
  /* a log across the walkway (the cushion hurdles of the backyard, 0103's course is the same) */
  const k = M.k * HURDLE_K[variant];
  blit(c, `nc:log${variant}:${k.toFixed(2)}`, Math.ceil(380 * k), Math.ceil(300 * k), 180 * k, 250 * k, px, gy, (g) => A.log(g, 0, 0, k, variant));
}
/* the ropes: tied trunk to trunk at the height of a standing runner's head (`ground.ropes`), hung with leafy garlands; the padded bars swing from them. ropeY(x) is the rope's height there */
function ropePoints(M, a, b){ return M.ground.trees.filter(x => x >= a - 1e-6 && x <= b + 1e-6); }
function ropeY(M, x){
  const k = M.k;
  for (const [a, b] of M.ground.ropes){
    if (x < a || x > b) continue;
    const pts = ropePoints(M, a, b);
    for (let q = 0; q + 1 < pts.length; q++){
      if (x > pts[q + 1]) continue;
      const u = (x - pts[q]) / (pts[q + 1] - pts[q]), ya = M.Y(pts[q]) - LINE * k - 6 * k, yb = M.Y(pts[q + 1]) - LINE * k - 6 * k, ym = (M.Y(pts[q]) + M.Y(pts[q + 1])) / 2 - LINE * k + 10 * k;
      return (1 - u) * (1 - u) * ya + 2 * u * (1 - u) * ym + u * u * yb;
    }
  }
  return M.Y(x) - LINE * k;
}
/* where the garlands hang: along each rope, clear of the bars */
function garlandsOf(G, M){
  if (M.ground._garlands) return M.ground._garlands;
  const bars = G.C.obstacles.filter(o => o.k === 'noodle').map(o => o.x), out = [];
  for (const [a, b] of M.ground.ropes) for (let x = a + 1.3; x < b - 0.5; x += 2.2) if (!bars.some(bx => Math.abs(bx - x) < 0.75)) out.push(x);
  return (M.ground._garlands = out);
}
function laundry(c, G, M, t){
  const k = M.k, X = M.X, i = M.me;
  c.save(); c.strokeStyle = color('autumn.hay'); c.lineWidth = Math.max(3, 8 * k); c.lineCap = 'round';
  for (const [ra, rb] of M.ground.ropes){
    const pts = ropePoints(M, ra, rb);
    for (let q = 0; q + 1 < pts.length; q++){
      const a = X(pts[q]), b = X(pts[q + 1]); if (b < -20 || a > M.w + 20) continue;
      const ya = M.Y(pts[q]) - LINE * k, yb = M.Y(pts[q + 1]) - LINE * k;
      c.beginPath(); c.moveTo(a, ya - 6 * k); c.quadraticCurveTo((a + b) / 2, (ya + yb) / 2 + 10 * k, b, yb - 6 * k); c.stroke();
    }
  }
  c.restore();
  const flap = G.surpriseAge(i, 3), g = flap == null ? 0 : Math.exp(-Math.max(0, flap) * 1.3), gs = garlandsOf(G, M), bigX = gs.find(x => x >= 47);
  gs.forEach((wx, q) => {
    const x = X(wx); if (x < -200 || x > M.w + 200) return;
    const tn = q % 2 ? 'meadow.leaf' : 'meadow.fresh', big = wx === bigX, sh = Math.round(70 + (wx * 7 % 20)), sk = Math.round(k * 100), ly = ropeY(M, wx);
    if (!(big && flap != null && flap < 3.5)){ blit(c, `nc:garland:${tn}:${sh}:${sk}`, Math.ceil(220 * k), Math.ceil((sh + 40) * k), 20 * k, 14 * k, x, ly + 2, (gg) => { gg.scale(k, k); A.leafGarland(gg, 0, 0, 170, sh, 0, tn); }); return; }
    c.save(); c.translate(x, ly + 2); c.scale(k, k); A.leafGarland(c, 0, 0, 170, sh, g * Math.abs(Math.sin(flap * 9)), tn); c.restore();
  });
  /* the bird on the rope (it lands at 0:34) */
  const b = G.surpriseAge(i, 2);
  if (b != null){
    const u = clamp(b / 1.4, 0, 1), bx = X(36) + (1 - smooth(u)) * 420 * k, by = ropeY(M, 36) - 14 * k - (1 - u) * Math.sin(u * Math.PI * 4) * 30 * k - (1 - smooth(u)) * 120 * k;
    bird(c, bx, by, 34 * k, u < 1 ? Math.sin(t * 40) : 0);
  }
}
/* the painted bluebird, s about half its height: wings up and down in turn while it flies */
const bird = (c, x, y, s, flap) => drawPic(c, flap < 0 ? 'bluebird-down' : 'bluebird-up', x, y, s * 2);
/* the butterfly that flutters across over the treetops at 0:21 */
function ball(c, G, i, M, t){
  const a = G.surpriseAge(i, 1); if (a == null || a > 3.2) return;
  const u = a / 3.2, x = M.w * (0.95 - 0.7 * u), y = M.gy - 520 * M.kv - Math.sin(u * Math.PI * 3) * 60 * M.kv - u * 80 * M.kv;
  drawPic(c, 'butterfly', x, y, 80 * M.kv, { sx: 0.4 + 0.6 * Math.abs(Math.sin(t * 11)) });
}
/* water: an arc of a jet from (x0, y) up to its top and down to (x1, y), flowing */
function jet(c, x0, x1, y, top, w, t, on = 1, y1 = y){
  if (on <= 0) return;
  const mid = (x0 + x1) / 2, cy = Math.min(y, y1) - top * 2 * on;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = alpha('sea.sunlit', 0.92); c.lineWidth = w; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(mid, cy, x1, y1); c.stroke();
  c.strokeStyle = alpha('earth.snow', 0.85); c.lineWidth = w * 0.3; c.setLineDash([w * 1.6, w * 1.2]); c.lineDashOffset = -t * w * 8;
  c.beginPath(); c.moveTo(x0, y - w * 0.18); c.quadraticCurveTo(mid, cy - w * 0.18, x1, y1 - w * 0.18); c.stroke();
  c.restore();
}
function sprinklers(c, G, M, t){
  const k = M.k, X = M.X, i = M.me;
  const burst = G.surpriseAge(i, 5), big = burst == null ? 0 : Math.sin(clamp(burst / 2.4, 0, 1) * Math.PI);
  for (const o of G.C.obstacles){
    if (o.k !== 'arc' && o.k !== 'spray') continue;
    const x = X(o.x), gy = M.Y(o.x); if (x < -400 || x > M.w + 400) continue;
    if (o.k === 'arc'){
      /* a ground sprinkler: a little dome, and a low jet that lands a stride ahead */
      c.fillStyle = color('thing.teal'); c.beginPath(); c.ellipse(x - 0.9 * M.px, gy, 30 * k, 16 * k, 0, Math.PI, TAU); c.fill();
      c.fillStyle = color('thing.teal', 'light'); c.beginPath(); c.ellipse(x - 0.9 * M.px - 8 * k, gy - 6 * k, 10 * k, 6 * k, 0, 0, TAU); c.fill();
      jet(c, x - 0.9 * M.px, x + 0.9 * M.px, gy - 6 * k, 105 * k * (0.9 + 0.1 * Math.sin(t * 6)), 30 * k, t);
    } else {
      /* a sprinkler on a stake that sprays a fan of water at head height (at 1:10 it bursts on full: a fountain over the trail) */
      const sx0 = x - 0.8 * M.px;
      c.fillStyle = alpha('shade.shadow', 0.12); c.beginPath(); c.ellipse(sx0 + 14 * k, gy + 2, 30 * k, 8 * k, 0, 0, TAU); c.fill();
      c.fillStyle = color('thing.orange'); c.fillRect(sx0 - 8 * k, gy - 215 * k, 16 * k, 215 * k);
      c.fillStyle = color('thing.orange', 'light'); c.fillRect(sx0 - 8 * k, gy - 215 * k, 5 * k, 215 * k);
      c.fillStyle = color('thing.teal'); c.beginPath(); c.roundRect(sx0 - 22 * k, gy - 238 * k, 44 * k, 26 * k, 10 * k); c.fill();
      for (let q = 0; q < 3; q++) jet(c, sx0 + 12 * k, x + (0.45 + q * 0.3) * M.px, gy - 226 * k, 16 * k, 20 * k, t + q * 0.3, 1, gy - (232 - q * 44) * k);
      if (big > 0.02) jet(c, sx0, sx0 + 1.6 * M.px, gy - 236 * k, 260 * k * big, 26 * k, t, 1, gy - 20 * k);
      c.fillStyle = alpha('earth.snow', 0.75); for (let q = 0; q < 7; q++){ const u = (t * 1.6 + q / 7) % 1; c.beginPath(); c.arc(sx0 + (0.2 + u * 1.7) * M.px, gy - 226 * k + Math.sin(u * 3) * 30 * k + u * u * 60 * k, (3 + q % 3) * k, 0, TAU); c.fill(); }
    }
  }
}
/* the swinging padded bars, hung from the ropes: in front of the runners */
function bars(c, G, M, t){
  const k = M.k;
  for (const o of G.C.obstacles){
    if (o.k !== 'noodle') continue;
    const x = M.X(o.x); if (x < -300 || x > M.w + 300) continue;
    A.noodleBar(c, x, ropeY(M, o.x), 34 * k, 210 * k, Math.sin(t * 2.1 + (o.off || 0) * 6) * 60 * k, 'thing.orange');
  }
}
/* the vine across the gap: its branch, the anchor, and where the hands hold it at u (0..1) of the swing. HAND: the hands' height above the feet with the arms up (S) */
const HAND = 0.86, HAND_DX = -0.1;      /* (the stubby arms reach about the top of the big head: the vine meets the near hand there) */
function vineOf(M, o){
  /* the hands sail from the take-off edge to the landing one in a shallow dip (a long vine from high up: the swing never drops into the net) */
  const k = M.k, mid = (o.x + o.x1) / 2, ax = M.X(mid), ay = Math.min(M.Y(o.x), M.Y(o.x1)) - 820 * k;
  const p0 = [M.X(o.x) + 0.1 * M.S, M.Y(o.x) - HAND * M.S], p1 = [M.X(o.x1) - 0.05 * M.S, M.Y(o.x1) - HAND * M.S];       /* (where the hands are at take-off and landing) */
  const at = (u) => { const s = smooth(u); return [p0[0] + (p1[0] - p0[0]) * s, p0[1] + (p1[1] - p0[1]) * s + Math.sin(Math.PI * s) * 70 * k]; };
  return { ax, ay, at, mid };
}
function vines(c, G, M, t, hands){
  for (const o of G.C.obstacles){
    if (o.handle !== 'swing') continue;
    const v = vineOf(M, o); if (v.ax < -500 || v.ax > M.w + 500) continue;
    const tx = G.C.ground ? M.ground.trees.filter(x => x <= o.x).pop() : null;
    if (tx != null) A.branch(c, M.X(tx), v.ax + 50 * M.k, v.ay, M.k);
    const held = hands.filter(h => h.o === o);
    for (const h of held) A.vine(c, v.ax, v.ay, h.x, h.y, M.k, 0);
    if (!held.length){ const [rx, ry] = v.at(0.12 + 0.08 * Math.sin(t * 1.3)); A.vine(c, v.ax, v.ay, rx, ry + 40 * M.k, M.k, 0.3 * Math.sin(t * 1.3)); }
  }
}
/* the treehouse: its trunk, the climbing net up to its deck, the cabin, the slide down, the flag and the owl; then the leaf pile. The world's last things */
function wallAndPool(c, G, M, t){
  const k = M.k, wall = G.C.obstacles.find(o => o.k === 'wall'), pool = G.C.obstacles.find(o => o.k === 'pool'), U = U_BOX * k, X = M.X, gw = M.Y(wall.x), i = M.me;
  const x0 = X(wall.x + 0.1), cols = 3, ww = cols * U, top = gw - wall.rows * U;
  if (x0 < M.w + 300 && x0 + ww + 1.2 * M.px > -300){
    /* the big trunk behind, the deck on top, the cabin on the deck (behind the runner who crosses it) */
    if (!themeOn('spring') || !drawPic(c, 'tree-green', x0 + ww * 0.5, gw + 260 * k - TREE_H * k / 2, TREE_H * k)) A.trunk(c, x0 + ww * 0.5, M.y0, gw, ww * 0.62);
    A.treehouse(c, x0 + ww * 0.62, top - 6 * k, 330 * k, k);
    blit(c, `nc:net:${k.toFixed(2)}`, Math.ceil(ww + U * 2.4), Math.ceil(wall.rows * U + 90 * k), 12 + 0.5 * U, wall.rows * U + 20 * k, x0, gw, (g) => {
      /* the deck along the top, then the slide down the far side (a teal playground slide) */
      g.fillStyle = color('room.wood'); g.beginPath(); g.roundRect(-0.4 * U, -wall.rows * U - 6 * k, ww + 0.6 * U, 40 * k, 8 * k); g.fill();
      g.fillStyle = color('room.wood', 'shade'); g.fillRect(-0.4 * U, -wall.rows * U + 20 * k, ww + 0.6 * U, 14 * k);
      const sx1 = ww, sx2 = ww + U * 1.5;
      g.save(); g.fillStyle = color('thing.teal'); g.beginPath(); g.moveTo(sx1 - 6, -wall.rows * U + 8 * k); g.lineTo(sx1 + 24 * k, -wall.rows * U - 14 * k); g.lineTo(sx2 + 30 * k, -8 * k); g.lineTo(sx2 - 12 * k, 4 * k); g.closePath(); g.fill();
      g.fillStyle = color('thing.teal', 'shade'); g.beginPath(); g.moveTo(sx1 + 24 * k, -wall.rows * U - 14 * k); g.lineTo(sx2 + 30 * k, -8 * k); g.lineTo(sx2 + 10 * k, 4 * k); g.lineTo(sx1 + 14 * k, -wall.rows * U + 4 * k); g.closePath(); g.fill();
      g.restore();
      A.climbNet(g, 0, 0, ww, wall.rows * U, k);
    });
    /* the flag on top, and the owl who flew over to watch (it cheers when the climber reaches the top) */
    A.flag(c, x0 + ww - 0.3 * U, top, 175 * k, 0.6 + 0.3 * Math.sin(t * 3));
    const cheer = G.surpriseAge(i, 6), cx = x0 + 0.95 * U, up = cheer == null ? 0 : Math.abs(Math.sin(cheer * 7)) * Math.exp(-cheer * 0.9);
    if (G.surpriseAge(i, 4) != null || M.cam > 52) A.owl(c, cx, top - 4 * k - up * 50 * k, 130 * k, 0, up * 1.6);
  }
  /* the leaf pile (the front of it is drawn over the runners' legs) */
  const poolX = X(pool.finish), pw = POOL_W * k, ph = 190 * k;
  if (poolX > -pw && poolX < M.w + pw){
    blit(c, `nc:pile:${k.toFixed(2)}`, Math.ceil(pw + 80), Math.ceil(ph + 60), pw / 2 + 40, ph + 30, poolX, M.Y(pool.finish) + 4, (g) => A.leafPile(g, 0, 0, pw, ph));
  }
}
function poolFront(c, G, M){
  const pool = G.C.obstacles.find(o => o.k === 'pool'), k = M.k, poolX = M.X(pool.finish), pw = POOL_W * k, ph = 190 * k, gy = M.Y(pool.finish);
  if (poolX < -pw || poolX > M.w + pw) return;
  const s = sprite(`nc:pile:${k.toFixed(2)}`, Math.ceil(pw + 80), Math.ceil(ph + 60), (g) => { g.translate(pw / 2 + 40, ph + 30); A.leafPile(g, 0, 0, pw, ph); });
  const wy = ph * 0.5;       /* the leaves above the runner's knees: the front of the pile is everything below it */
  if (s){ const cut = Math.floor(ph + 30 - wy + 6); c.drawImage(s, 0, cut, s.width, s.height - cut, Math.round(poolX - pw / 2 - 40), Math.round(gy + 4 - (ph + 30) + cut), s.width, s.height - cut); }
}
/* ---------- the runners ---------- */
/* THE FIGURES ARE BAKED. drawSide (kit2d/figure-side.js) makes the paper edge afresh every call: about 16 ms at the one-player size in software canvas, and a lane draws two figures (the runner
   and the ghost), four lanes eight: far over Pop Party's cost (docs/draw-speed.md). So each pose is drawn once into a small picture, a still of its cycle (the run's eight, as the figure's own
   stop-motion; the jump's sixteen...), and copied at a whole pixel (0.1 ms). The ghost is the same picture at 50%: the figure and its edge are one layer, as the figure's own ghost is. The ground
   shadow, the puffs and the stars of a stumble are in the still. A still is cut to its pose's box (S units from the feet: [left, right, top, bottom]); a box that is
   too small would clip, so tools/ninja-course-built-shots.mjs shows every pose. */
const STEPS = { run: 8, walk: 6, jump: 10, duck: 8, stumble: 6, climb: 8, stand: 1, balance: 8, swing: 10 };
/* the boxes are the measured extent of every still of the pose (the union over its frames, with the paper edge, the shadow and the effects) and 0.04 S more: the run's is 0.87 x 1.12 S */
const BOX = { run: [-0.34, 0.53, -1.01, 0.11], walk: [-0.33, 0.43, -0.98, 0.12], stand: [-0.32, 0.39, -0.95, 0.1], jump: [-0.43, 0.61, -1.49, 0.1], duck: [-0.32, 0.73, -0.87, 0.11], stumble: [-0.42, 1.04, -1.22, 0.19], climb: [-0.32, 0.54, -1.02, 0.09], balance: [-0.62, 0.66, -1.0, 0.12], swing: [-0.5, 0.72, -1.3, 0.14] };
const FIGS = new Map(); let figBytes = 0;
const BAKE = { n: 0, max: 1 };       /* (stills made this frame: one at most in play, so no frame is slow; a pose not yet made borrows its nearest made one for a frame) */
const FIG_CAP = 64 * 1024 * 1024, canBake = () => typeof document !== 'undefined' && !!document.createElement;
/* (the figure's paper edge needs a real canvas to cut on: a page has one, a headless test's stand-in does not, and then the figure is left out) */
let cutOK = null;
const canCut = () => cutOK != null ? cutOK : (cutOK = typeof OffscreenCanvas !== 'undefined' || (canBake() && typeof document.createElement('canvas').getContext === 'function'));
const lookKey = (look) => JSON.stringify(look);
/* a seat's look and its key, made once a frame (the crew makes a new object each time it is asked) */
function lookOf(G, i){ const c = G._lk || (G._lk = { at: -1, v: [] }); if (c.at !== G.idle){ c.at = G.idle; c.v.length = 0; } return c.v[i] || (c.v[i] = (() => { const look = crew.lookOf(i); return { look, key: lookKey(look) }; })()); }
function figSprite(S, look, key0, pose, fi, h){
  const steps = STEPS[pose] || 1, key = `${Math.round(S)}|${key0}|${pose}|${fi}|${h.toFixed(2)}`;
  let e = FIGS.get(key);
  if (e){ FIGS.delete(key); FIGS.set(key, e); return e; }
  if (!canBake()) return null;
  if (BAKE.n >= BAKE.max){                                  /* (budget spent: the nearest still of this pose that is made, for this frame) */
    for (let d = 1; d < steps; d++) for (const f2 of [fi - d, fi + d]){ const near = FIGS.get(`${Math.round(S)}|${key0}|${pose}|${(f2 + steps) % steps}|${h.toFixed(2)}`); if (near) return near; }
  }
  BAKE.n++;
  const [x0, x1, y0, y1] = BOX[pose] || BOX.run, w = Math.ceil((x1 - x0) * S), hh = Math.ceil((y1 - y0) * S), cv = document.createElement('canvas');
  cv.width = w; cv.height = hh;
  const g = cv.getContext && cv.getContext('2d'); if (!g) return null;
  g.translate(-x0 * S, -y0 * S);
  drawSide(g, 0, 0, S, look, pose, 0, { p: pose === 'stand' ? undefined : fi / steps, h, shadow: pose !== 'swing' });
  e = { cv, ox: -x0 * S, oy: -y0 * S, bytes: w * hh * 4 };
  FIGS.set(key, e); figBytes += e.bytes;
  while (figBytes > FIG_CAP && FIGS.size > 1){ const [k0, old] = FIGS.entries().next().value; FIGS.delete(k0); figBytes -= old.bytes; }
  return e;
}
/* the stills a seat's runner is likely to need, in the order to make them (a few a frame at the start, so no frame in play has to make one): the run, the jump, the walk, the duck */
function warmList(){ const out = []; for (const [pose, n] of [['run', 8], ['stand', 1], ['jump', 10], ['duck', 5], ['walk', 6], ['stumble', 6], ['climb', 8], ['balance', 8], ['swing', 10]]) for (let f = 0; f < n; f++) out.push([pose, f]); return out; }

/* where a runner is drawn and in what pose: { x, base, pose, p, hand } (the screen place of the feet; `hand` where the hands hold a vine). wx: the runner's place along the course;
   dx: a step across the climbing net for each place in the pack */
function placeOf(G, M, wx, look, dx = 0){
  const k = M.k, wall = G.C.obstacles.find(o => o.k === 'wall'), U = U_BOX * k;
  let pose = look.pose, p = look.p, x = M.X(wx), base = M.Y(wx), hand = null;
  if (pose === 'climb'){ base = M.Y(wall.x) - look.rows * U + 8 * k; x += dx; }
  else if (pose === 'slide'){
    const s = look.slide, gw = M.Y(wall.x);
    if (s < 0.4){ base = gw - wall.rows * U + 8 * k; pose = 'walk'; p = s * 2; } else { const u = (s - 0.4) / 0.6; base = M.Y(wx) * u + (gw - wall.rows * U) * (1 - u) + 6 * k; pose = 'duck'; p = 0.5; }
  } else if (pose === 'swing'){
    const o = G.C.obstacles.find(q => q.handle === 'swing' && wx >= q.x - 0.05 && wx <= q.x1 + 0.05);
    if (o && look.swinging){ const v = vineOf(M, o), [hx, hy] = v.at(p); x = hx - HAND_DX * M.S; base = hy + HAND * M.S; hand = { o, x: hx, y: hy }; }
    else p = 0;
  }
  return { x, base, pose, p, hand };
}
function figure(c, G, i, M, pl, look, o){
  const S = M.S, x = pl.x, base = pl.base + (o.dy || 0);
  let pose = pl.pose, p = pl.p, tilt = 0;
  const t = look.t;
  if (pose === 'cheer' && !o.ghost){ body(c, x, base, S, crew.lookOf(i), t, 'cheer'); return; }
  if (pose === 'cheer') pose = 'stand';
  /* on the beam with the arms down: the walk, wobbling (no fall: the arms out steady it) */
  if (pose === 'balance' && !look.arms){ pose = 'walk'; tilt = Math.sin(t * 5.5) * 0.13; }
  if (pose === 'run' || pose === 'walk' || pose === 'balance') p = ((t / (pose === 'run' ? 0.54 : pose === 'walk' ? 1.2 : 1.4)) % 1 + 1) % 1;
  const steps = STEPS[pose] || 1, fi = Math.min(steps - 1, Math.floor(clamp(p, 0, 0.9999) * steps)), h = 0.62;                                  /* (a hop is always the figure's own height: the late ones differ only in the engine) */
  const lo = lookOf(G, i), lk = lo.look, e = figSprite(S, lk, lo.key, pose, fi, h);
  const a = (o.ghost ? 0.5 : 1) * (look.away ? 0.4 : 1);
  if (pose === 'run' && !o.ghost && G.R[i].v > SPEED.max * 0.9) A.speedLines(c, x - S * (0.5 + 0.06 * Math.sin(t * 23)), base - S * 0.42, S * 0.42, 3, S * 0.17, 0.6);
  if (look.towed && !o.ghost) A.breeze(c, x, base, M.k, t);
  if (a !== 1) c.globalAlpha *= a;
  if (tilt){ c.save(); c.translate(x, base); c.rotate(tilt); c.translate(-x, -base); }
  if (e) c.drawImage(e.cv, Math.round(x - e.ox), Math.round(base - e.oy));
  else if (canCut()) drawSide(c, x, base, S, lk, pose, t, { p: pose === 'stand' ? undefined : fi / steps, h, fx: !o.ghost, shadow: pose !== 'swing' });
  if (tilt) c.restore();
  if (a !== 1) c.globalAlpha /= a;
}
/* a pose for the ghost from what the sample says */
function ghostLook(g, G){
  const pose = CODE_POSE[g.code] || 'run', aux = g.lift, wall = G.C.obstacles.find(o => o.k === 'wall');
  const l = { pose, p: 0, t: G.t, rows: 0, slide: 0, hopH: 1, away: false, arms: true };
  if (pose === 'jump') l.p = clamp(aux, 0, 1);
  else if (pose === 'duck') l.p = 0.12 + 0.38 * clamp(aux, 0, 1);
  else if (pose === 'stumble') l.p = clamp(aux, 0, 1);
  else if (pose === 'climb'){ l.rows = aux; l.p = ((aux % 1) + 1) % 1; }
  else if (pose === 'slide'){ l.slide = aux; l.rows = wall.rows; }
  else if (pose === 'swing'){ l.p = clamp(aux, 0, 1); l.swinging = aux > 0; }
  else if (pose === 'cheer') l.pose = 'stand';
  return l;
}

/* ---------- the picture ---------- */
/* everyone in one picture (0127): the camera (camera()) on the pack, the walkway up and down its levels, the runners back to front, a step apart down the picture */
function drawScene(G, c, L){
  const n = L.count, M = metrics(L, n, 0, G.H / 1080), t = G.idle, seats = G.seatList();
  M.noHud = !!G.noHud; BAKE.n = 0;
  const cam = G._cam || camera(G, 0), gr = groundOf(G.C);
  M.sx = G.W * cam.A; M.cam = cam.x; M.camH = cam.h; M.ground = gr;
  M.X = (wx) => M.sx + (wx - cam.x) * M.px;
  M.Y = (wx) => M.gy - (gr.footAt(wx) - cam.h) * LEVEL * M.k;
  M.Yl = (wx) => M.gy - (gr.levelAt(wx) - cam.h) * LEVEL * M.k;
  /* the scenery's surprises play on the front runner's clock */
  M.me = seats.reduce((a, b) => G.R[b].x > G.R[a].x ? b : a, seats[0]);
  PR('backdrop', c, () => backdrop(c, G, L, M, cam.x, t));
  /* the start flags in the players' colours, the checkpoint flags */
  seats.forEach((i, j) => { const fx0 = M.X(0.9 - 0.35 * j); if (fx0 > -80) A.flag(c, fx0, M.Y(0.9 - 0.35 * j), 150 * M.k, 0.5 + 0.3 * Math.sin(t * 3 + j), 'fav.' + crew.colourNames()[i]); });
  const solo = n === 1 ? G.R[seats[0]] : null;
  for (const f of G.C.flags){
    const x = M.X(f.x); if (x < -120 || x > M.w + 260) continue;
    const fy = M.Y(f.x);
    A.flag(c, x, fy, 160 * M.k, 0.4 + 0.3 * Math.sin(t * 3 + f.x), 'thing.cocoa');
    /* the split sign: one runner only (with two or more, no numbers in play: 0088) */
    if (solo && solo.sign && solo.sign.id === f.id && solo.splits.some(s => s.id === f.id)) sign(c, M, Math.max(x, 470 * M.k), fy - 184 * M.k - clamp((470 * M.k - x) / (220 * M.k), 0, 1) * 270 * M.k, solo.sign, G.t - solo.sign.at);
  }
  PR('sights', c, () => { strings(c, G, M, t); finishCrowd(c, G, M, t); trailside(c, G, M, t); });
  PR('laundry', c, () => laundry(c, G, M, t));
  for (const o of G.C.obstacles){
    if (o.k !== 'hurdle') continue;
    const x = M.X(o.x); if (x < -260 || x > M.w + 260) continue;
    hurdle(c, M, x, M.Y(o.x), o.variant);
  }
  PR('wallAndPool', c, () => wallAndPool(c, G, M, t));
  PR('sprinklers', c, () => sprinklers(c, G, M, t));
  /* who is where, and the vines they hold */
  const runs = seats.map((s, j) => {
    const look = { ...G.look(s), swinging: G.R[s].phase === 'swing' }, d = depthOf(G, s);
    return { s, j, look, pl: placeOf(G, M, look.x, look, d * NET_DX * M.k), dy: look.pose === 'climb' || look.pose === 'swing' ? 0 : d * DEPTH * M.k };
  });
  PR('vines', c, () => vines(c, G, M, t, runs.filter(r => r.pl.hand).map(r => r.pl.hand)));
  /* the ghost (one runner only: behind them) */
  if (solo){
    const g = G.ghostOf(seats[0]);
    if (g){ const gx = M.X(g.x); if (gx > -200 && gx < M.w + 200){ const gl = ghostLook(g, G); PR('ghost', c, () => figure(c, G, seats[0], M, placeOf(G, M, g.x, gl), gl, { ghost: true })); } }
  }
  /* the runners, the furthest back first */
  for (const r of runs) PR('runner', c, () => figure(c, G, r.s, M, r.pl, r.look, { dy: r.dy }));
  if (runs.some(r => r.look.pose === 'cheer')) poolFront(c, G, M);
  PR('bars', c, () => { bars(c, G, M, t); ball(c, G, M.me, M, t); });
  /* one runner: the time on a flag after the finish, and the running time in the corner (two or more: no numbers in play, 0088) */
  if (solo){
    const s = seats[0];
    if (solo.finishT != null) finishSign(c, G, s, { ...M, sx: M.X(solo.x), gy: M.Y(solo.x) }, solo);
    PR('pill', c, () => timePill(c, G, s, M, L));
  }
  if (BAKE.n < BAKE.max) warmStep(G, 1);      /* (nothing had to be made this frame: make the next of the queue) */
}
/* (the old hook: one lane is the whole picture now) */
function drawLane(G, c, i, L){ drawScene(G, c, L); }
/* a split sign hanging from a flag: "0.8 behind", "0.3 ahead", or the time */
function sign(c, M, x, y, s, age){
  if (M.noHud) return;
  const a = clamp(age / 0.25, 0, 1) * clamp((7 - age) / 1.2, 0, 1) + (age > 7 ? 0 : 0);
  if (a <= 0) return;
  c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(M.k * 0.8, M.k * 0.8); c.translate(-x, -y);
  A.splitSign(c, x, y - 90, s.text);
  c.restore();
}
/* where the finish card's middle goes (a = how far into its arrival it is, 0 to 1): above the runner's head, as long as the whole card fits under the top of its lane (the top lane's top is the hud chips' band, M.top);
   in the crowded lanes of 3 and 4 players it does not, so the card goes beside the runner, over the pool, at a height that keeps all of it inside the lane. (w, h) is the card at its own size, before the lane's scale M.k. */
export function finishCardAt(M, w, h, a = 1){
  const k = M.k, lo = M.y0 + M.top + h / 2 * k + 6 * k;
  let x = M.sx, y = M.gy - 380 * k;
  if (y < lo){ x = M.sx + (0.42 * RUNNER + w / 2 + 12) * k; y = Math.min(Math.max(M.gy - 130 * k, lo), M.gy - h / 2 * k - 4 * k); }
  return { x, y: Math.max(y - (1 - smooth(a)) * 40 * k, lo) };        /* (it rises into place, and never above the lane's top) */
}
/* the finish: the time and the stars on a flag over the pool */
function finishSign(c, G, i, M, r){
  if (G.noHud) return;
  const age = G.t - r.finishT, a = clamp(age / 0.4, 0, 1); if (a <= 0) return;
  const k = M.k, text = clock(r.time);
  c.font = '800 66px Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif'; const tw = c.measureText(text).width, w = tw + 120, h = 150;
  const { x, y } = finishCardAt(M, w, h, a);
  c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(k * (0.9 + 0.1 * smooth(a)), k * (0.9 + 0.1 * smooth(a)));
  c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.roundRect(-w / 2 + 5, -h / 2 + 9, w, h, 36); c.fill();
  c.fillStyle = color('shade.card'); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 36); c.fill(); c.strokeStyle = color('shade.ink'); c.lineWidth = 5; c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.ink'); c.fillText(text, 0, -22);
  for (let q = 0; q < 3; q++) star(c, (q - 1) * 62, 38, 26, q < r.stars ? color('ui.gold') : color('shade.line'), age > 0.5 + q * 0.25 || q >= r.stars ? 1 : 0.2);
  c.restore();
}
function star(c, x, y, r, fill, a = 1){
  c.save(); c.globalAlpha *= a; c.fillStyle = fill; c.strokeStyle = color('shade.ink'); c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath();
  for (let q = 0; q < 10; q++){ const ang = -Math.PI / 2 + q * Math.PI / 5, rad = q % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad); }
  c.closePath(); c.fill(); c.stroke(); c.restore();
}
/* the running time in the corner of the lane (the shell's clock is hidden: the finish line, not the clock, ends the round) */
function timePill(c, G, i, M, L){
  if (G.noHud) return;
  const text = clock(G.timeOf(i)), k = Math.max(0.6 * M.u, M.k), h = 62 * k, w = 190 * k, x = L.w - w - 34 * k, y = 44 * M.u;
  c.save(); c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.roundRect(x + 3, y + 5, w, h, h / 2); c.fill();
  c.fillStyle = color('shade.card'); c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill(); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(2, 3 * k); c.stroke();
  c.font = `800 ${Math.round(38 * k)}px Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.ink'); c.fillText(text, x + w / 2, y + h / 2 + 2 * k);
  c.restore();
}

/* the start (How to play, Ready Set): make a few stills a frame, for every seat that has a lane */
function warmStep(G, n = 1){
  const q = G._figWarm || (G._figWarm = { list: warmList(), at: 0, seats: G.seatList() });
  const seats = q.seats, per = q.list.length;
  for (let k = 0; k < n && q.at < per * seats.length; k++, q.at++){
    const seat = seats[Math.floor(q.at / per)], [pose, f] = q.list[q.at % per], S = metrics(G.lanes()[0], seats.length, 0, G.H / 1080).S;
    const lk = crew.lookOf(seat); BAKE.n = 0; figSprite(S, lk, lookKey(lk), pose, f, 0.6);
  }
  BAKE.n = BAKE.max;
}
export const art = {
  drawScene,
  drawLane,
  screenOf,
  /* the camera follows the pack every step (and the scenery's own life is in drawScene) */
  step(G, dt){ camera(G, dt); if (G.seated) sightSounds(G); },
  startStep: warmStep,
  /* a tool's: everything made now (the draw bench times the round as it plays once everything is made) */
  warm(G){ G._figWarm = null; warmStep(G, 0); const q = G._figWarm, total = q.list.length * q.seats.length; while (q.at < total) warmStep(G, 64); }
};
