/* Ninja Course's pictures: the TREETOP TRAIL (owner, 2026-12-08, option C of docs/ninja-course/looks/) seen side-on, one picture that every runner shares: treehouse decks round big trunks joined by
   rope bridges, logs to jump, padded bars and sprays of water to duck, vines over the gaps, flags. What stands where is the endless trail's (track.js); the drawers of the things themselves are
   art.js; the runner is the three-quarter cube character (figure-side.js).

   The look keeps the 2D kit's rules (0038, 0041, 0069, 0074): palette by name only, a thin ink edge on the characters only, the players the boldest things, the obstacles in the object colours (0078)
   and wood. Nothing can be fallen off: every gap has a net under it. Everything that repeats is baked once and copied (docs/draw-speed.md); the moving things are a few shapes each.

   A runner is RUNNER x k tall, the walkway runs at 0.72 of the height, and k (ZOOM) is how near the camera is: 0.6 for one runner, 0.55 for two to four (0178: big enough on a TV). */
import { color, alpha, sprite, crew, body, CUBO, themeOn, drawLayer, THEMES, drawPic, drawSun, hearts, clamp, sfx } from '../../../kit/index.js';
import { drawSide } from './figure-side.js';
import * as A from './art.js';
import { HEARTS, HALF } from './track.js';
/* where the sun is across the sky (a share of the width): right of the middle, between the hint words and the clock, so it is never behind the badges in the corner */
const SUN_X = 0.74;

export const PXU = 760;               /* pixels for each u of the course, at the one-player scale: how fast the ground rushes by (420 until 2026-12-08, 600 until 0221's faster run) */
export const RUNNER = 285;            /* the runner's size S (it stands 0.875 S tall) */
const PAR = 0.6;                      /* the near treetops are further away: they slide by at this share of the walkway's speed */
const ZOOM = { one: 0.6, pack: 0.55 }, GROUND_Y = 0.72;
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
/* the picture's own measures: every size is in the 1920 x 1080 picture's pixels times k; u is how big the real picture is next to that one */
function metrics(G, W, H){
  const u = H / 1080, zoom = G.kShare || (G.seatList().length === 1 ? ZOOM.one : ZOOM.pack), k = zoom * u, gy = Math.round(H * (G.gyShare || GROUND_Y));
  const kv = Math.min(zoom, (gy / u - 14) / 380) * u;             /* the backdrop's vertical scale */
  return { k, u, gy, kv, S: RUNNER * k, px: PXU * k, w: W, h: H, y0: 0, y1: H };
}
const LEVEL = 150;                    /* one level of the walkway up, in pixels at k 1 */

/* ---------- the camera: one picture for everyone (0127) ---------- */
/* The camera rides with the runners: the front one stands LEAD_X across the screen (further over for each friend behind). When the run is over it
   pans slowly back, the whole scene with it, until everyone is in the middle for the cheer.
   Up and down it follows the walkway a little behind, looking a little ahead. */
const LEAD_X = 0.28, MORE_X = 0.062, PAN = 105;   /* (PAN: pixels a second in the 1920 x 1080 picture) */
function camera(G, dt = 0){
  const at = (x) => G.track.levelAt(x), h = 0.35 * (at(G.x) + at(G.tail)) + 0.3 * at(G.x + 2), more = G.seatList().length - 1, cam = G._cam || (G._cam = { h, back: 0, lift: 1 });
  cam.A = G.sxShare || LEAD_X + MORE_X * more;
  if (G.endT != null) cam.back = Math.min(1920 * Math.max(0, 0.5 + 0.04 * more - cam.A), cam.back + PAN * dt);
  cam.x = G.x - cam.back / metrics(G, 1920, 1080).px;
  const up = (h - cam.h) * Math.min(1, dt * 6);
  cam.h += up;
  /* the hills behind move up and down with the walkway a little, and drift back to the middle: the trail itself may go up or down for ever */
  cam.lift = clamp(cam.lift + up + (1 - cam.lift) * Math.min(1, dt * 0.4), 0, 2.9);
  return cam;
}
/* where seat i stands in the pack (0 the furthest back): a step down the picture for each, so four on one walkway are not one on top of another */
const depthOf = (G, i) => { const s = G.seatList(), n = s.length; return n > 1 ? (s.indexOf(i) - (n - 1) / 2) : 0; };
const DEPTH = 18;                    /* (pixels at k 1) */
/* where runner i's feet are in the 1920 x 1080 picture (the game's effects: a puff, confetti) */
function screenOf(G, i){
  const cam = G._cam || camera(G), { k, gy, px } = metrics(G, 1920, 1080), at = G.R[i].at;
  return { sx: 1920 * cam.A + (at - cam.x) * px, gy: gy - (G.track.levelAt(at) - cam.h) * LEVEL * k + depthOf(G, i) * DEPTH * k, k };
}

/* ---------- the backdrop: the treetop trail ---------- */
const TREE_H = 1900;                 /* a trail tree's height at k 1: its crown starts well over a runner's head */
/* what stands in the bands behind and below the trail, over and over: [painted piece, height at k 1]; `row` in the backdrop lays them out */
const GROVE = [['tree-green', 520], ['tree-green-wide', 430], ['tree-green', 400], ['tree-green-wide', 540], ['tree-green', 460]];
const GARDEN = [['blossom-bush', 170], ['hedge-clump', 110], ['blossom-bush', 130], ['blossom-bush', 190], ['hedge-clump', 130], ['blossom-bush', 150]];      /* (no fences, rocks or stumps here: at the walkway's height they look like things to hop over) */
const FLOOR = [['blossom-bush', 200], ['hedge-clump', 120], ['blossom-bush', 140], ['mossy-rock', 130], ['blossom-bush', 170], ['blossom-bush', 130], ['hedge-clump', 150]];
const FAR = 0.25;                     /* the far treetops slide by at this share of the walkway's speed (the near ones at PAR) */
/* a painted tree of the trail, its foot at y: up on a hill its trunk is pulled long, down into the leaves below */
function tree(c, M, i, x, y){
  const k = M.k, cut = y - 190 * k, put = () => drawPic(c, i % 2 ? 'tree-green-wide' : 'tree-green', x, y - TREE_H * k / 2, TREE_H * k, { flip: i % 3 === 1 });
  if (y > M.gy + 400 * k) return put();
  for (const long of [false, true]){
    c.save(); c.beginPath(); c.rect(0, long ? cut : 0, M.w, long ? M.h : cut); c.clip();
    if (long){ c.translate(0, cut); c.scale(1, 14); c.translate(0, -cut); }
    put(); c.restore();
  }
}
function backdrop(c, G, M, cam, t){
  const { w, gy, kv, k, y0, y1 } = M, W = w, key = `nc:${Math.round(w)}x${Math.round(M.h)}:${Math.round(gy - y0)}:${kv.toFixed(3)}`, X = M.X, lift = M.lift * LEVEL * k;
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
  const vis0 = cam - (M.sx + 700) / M.px, vis1 = cam + (W - M.sx + 700) / M.px, gr = G.track;
  PR('trees', c, () => gr.trees.forEach((tx) => {
    const i = Math.round(tx);
    if (tx < vis0 || tx > vis1) return;
    if (spring) tree(c, M, i, X(tx), M.Y(tx) + 260 * k);
    else A.trunk(c, X(tx), y0, y1, 150 * k);
  }));
  PR('below', c, () => band('below', gy + 150 * kv + lift * 0.7, 0.85, 90 * kv, 13, 'meadow.fresh', 'meadow.sunlit', 0.12));
  if (spring) PR('floor', c, () => row(FLOOR, gy + 315 * kv + lift * 0.7, 0.85, 430));
  PR('treehouses', c, () => treehouses(c, G, M, t));
  /* the owl on its branch */
  PR('owls', c, () => owls(c, G, M, t));
  /* the walkway: the decks, and the bridges and the vines' gaps between them */
  PR('walkway', c, () => {
    const d = 62 * k;
    for (const s of gr.segs){
      if (s.x1 < vis0 - 1 || s.x0 > vis1 + 1) continue;
      const ya = M.Y(s.x0), yb = M.Y(s.x1);
      if (s.kind === 'deck'){ const aa = X(s.x0), bb = X(s.x1); blit(c, `nc:deck:${Math.round(bb - aa)}:${k.toFixed(2)}`, Math.ceil(bb - aa + 30 * k), Math.ceil(d + 30 * k), 0, 10 * k, aa, ya, (g) => A.deck(g, 0, bb - aa, 0, d, k)); }
      else if (s.kind === 'slide') A.slide(c, X(s.x0), X(s.x1), ya, yb, k);
      else if (s.kind === 'wall') A.walls(c, X(s.x0), X(s.x0 + NEAR), X(s.x1), ya, yb, k);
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
/* the owls, each on a branch of its tree: they blink, and stretch their wings as the runners go by */
const PERCH = 550;                    /* the branch above the walkway (at k 1): up among the leaves */
function owls(c, G, M, t){
  const k = M.k;
  for (const [tx] of G.track.owls){
    if (!near(M, tx)) continue;
    const x = M.X(tx), y = M.Y(tx) - PERCH * k, d = past(G, tx);
    c.fillStyle = color('earth.bark'); c.beginPath(); c.roundRect(x, y - 4 * k, 230 * k, 22 * k, 11 * k); c.fill();
    A.owl(c, x + 130 * k, y - 2 * k, 130 * k, (t % 4.3) < 0.15 ? 1 : 0, Math.sin(clamp((d + 1) / 2.5, 0, 1) * Math.PI));
  }
}

/* ---------- the sights along the trail (0221): nothing to do but run past them, and they answer ---------- */
/* `past` is how far the front runner is beyond a place (u): what a sight does is read from it, so nothing is kept */
const past = (G, x) => G.x - x;
const near = (M, x, m = 400) => M.X(x) > -m && M.X(x) < M.w + m;
/* treehouses up in the crowns, each with a friend on its porch who hops as the runners go by */
function treehouses(c, G, M, t){
  const k = M.k;
  for (const [tx, id, h] of G.track.houses){
    if (!near(M, tx, 500)) continue;
    const x = M.X(tx), y = M.Y(tx) - 560 * k, d = past(G, tx), hop = d > -1.6 && d < 1.2 ? Math.abs(Math.sin(t * 7)) * 34 * k : 0;
    A.treehouse(c, x - 40 * k, y, 300 * k, k);
    A.deck(c, x - 230 * k, x + 290 * k, y, 34 * k, k);
    drawPic(c, id, x + 205 * k, y - h * k / 2 - 4 * k - hop, h * k);
  }
}
/* strings of little flags from tree to tree over the runners' heads, a bell in the middle of each that rings as they pass under */
const STRING = 430, PENNANTS = ['thing.orange', 'earth.snow', 'thing.teal', 'ui.gold'];
function strings(c, G, M, t){
  const k = M.k;
  for (const [a, b] of G.track.strings){
    if (M.X(b) < -50 || M.X(a) > M.w + 50) continue;
    const xa = M.X(a), xb = M.X(b), ya = M.Y(a) - STRING * k, yb = M.Y(b) - STRING * k, sag = 70 * k, n = Math.round((xb - xa) / (75 * k));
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
  for (const x of G.track.birds){
    const u = Math.max(0, past(G, x) + 0.8), px = M.X(x) + u * 420 * k;
    if (u < 3 && near(M, x)) bird(c, px, M.Y(x) - 105 * k - u * u * 260 * k, 38 * k, u ? Math.sin(t * 34) : 1);
  }
  for (const x of G.track.leaves){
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
/* the bells ring and the leaves crunch as the front runner reaches them */
function sightSounds(G){
  const x = past(G, 0), was = G._sightX ?? x, met = (at) => was < at && x >= at; G._sightX = x;
  if (G.track.strings.some(([a, b]) => met((a + b) / 2))) sfx.chime?.();
  if (G.track.leaves.some(met)) sfx.crunch?.();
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
/* the ropes: tied trunk to trunk over the walkway at the height of a standing runner's head (`track.ropes`), up and down with it, hung with leafy garlands; the padded bars swing from them */
const ropeY = (M, x) => M.Y(x) - LINE * M.k;
/* the ropes the bars hang from, with leafy garlands clear of the bars */
function ropes(c, G, M){
  const k = M.k, bars = G.track.obstacles.filter(o => o.k === 'noodle');
  for (const [a, b] of G.track.ropes){
    if (M.X(b) < -20 || M.X(a) > M.w + 20) continue;
    c.save(); c.strokeStyle = color('autumn.hay'); c.lineWidth = Math.max(3, 8 * k); c.lineCap = 'round';
    c.lineJoin = 'round'; c.beginPath(); for (const x of [a, a + HALF, b - HALF, b]) c.lineTo(M.X(x), ropeY(M, x)); c.stroke(); c.restore();
    for (let x = a + 0.7, q = 0; x < b - 0.4; x += 1.1, q++){
      if (bars.some(o => Math.abs(o.x - x) < 0.6)) continue;
      const tone = q % 2 ? 'meadow.leaf' : 'meadow.fresh', h = 70 + q * 7 % 20;
      blit(c, `nc:garland:${tone}:${h}:${Math.round(k * 100)}`, Math.ceil(220 * k), Math.ceil((h + 40) * k), 20 * k, 14 * k, M.X(x), ropeY(M, x) + 2, (g) => { g.scale(k, k); A.leafGarland(g, 0, 0, 170, h, 0, tone); });
    }
  }
}
/* the painted bluebird, s about half its height: wings up and down in turn while it flies */
const bird = (c, x, y, s, flap) => drawPic(c, flap < 0 ? 'bluebird-down' : 'bluebird-up', x, y, s * 2);
/* water: an arc of a jet from (x0, y) up to its top and down to (x1, y1), flowing */
function jet(c, x0, x1, y, top, w, t, y1 = y){
  const mid = (x0 + x1) / 2, cy = Math.min(y, y1) - top * 2;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = alpha('sea.sunlit', 0.92); c.lineWidth = w; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(mid, cy, x1, y1); c.stroke();
  c.strokeStyle = alpha('earth.snow', 0.85); c.lineWidth = w * 0.3; c.setLineDash([w * 1.6, w * 1.2]); c.lineDashOffset = -t * w * 8;
  c.beginPath(); c.moveTo(x0, y - w * 0.18); c.quadraticCurveTo(mid, cy - w * 0.18, x1, y1 - w * 0.18); c.stroke();
  c.restore();
}
/* a low arc of water to jump */
function arc(c, M, x, gy, t){
  const k = M.k, r = 0.4 * M.px;
  c.fillStyle = color('thing.teal'); c.beginPath(); c.ellipse(x - r, gy, 30 * k, 16 * k, 0, Math.PI, TAU); c.fill();
  c.fillStyle = color('thing.teal', 'light'); c.beginPath(); c.ellipse(x - r - 8 * k, gy - 6 * k, 10 * k, 6 * k, 0, 0, TAU); c.fill();
  jet(c, x - r, x + r, gy - 6 * k, 105 * k * (0.9 + 0.1 * Math.sin(t * 6)), 30 * k, t);
}
/* a sprinkler on a stake that sprays a fan of water at head height, to duck */
function spray(c, M, x, gy, t){
  const k = M.k, sx = x - 0.35 * M.px;
  c.fillStyle = alpha('shade.shadow', 0.12); c.beginPath(); c.ellipse(sx + 14 * k, gy + 2, 30 * k, 8 * k, 0, 0, TAU); c.fill();
  c.fillStyle = color('thing.orange'); c.fillRect(sx - 8 * k, gy - 215 * k, 16 * k, 215 * k);
  c.fillStyle = color('thing.orange', 'light'); c.fillRect(sx - 8 * k, gy - 215 * k, 5 * k, 215 * k);
  c.fillStyle = color('thing.teal'); c.beginPath(); c.roundRect(sx - 22 * k, gy - 238 * k, 44 * k, 26 * k, 10 * k); c.fill();
  for (let q = 0; q < 3; q++) jet(c, sx + 12 * k, x + (0.25 + q * 0.12) * M.px, gy - 226 * k, 16 * k, 20 * k, t + q * 0.3, gy - (232 - q * 34) * k);
}
/* the swinging padded bars, hung from the ropes: in front of the runners */
function bars(c, G, M, t){
  const k = M.k;
  for (const o of G.track.obstacles){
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
  for (const o of G.track.obstacles){
    if (o.move !== 'reach') continue;
    const v = vineOf(M, o); if (v.ax < -500 || v.ax > M.w + 500) continue;
    const tx = G.track.trees.filter(x => x <= o.x).pop();
    if (tx != null) A.branch(c, M.X(tx), v.ax + 50 * M.k, v.ay, M.k);
    const held = hands.filter(h => h.o === o);
    for (const h of held) A.vine(c, v.ax, v.ay, h.x, h.y, M.k, 0);
    if (!held.length){ const [rx, ry] = v.at(0.12 + 0.08 * Math.sin(t * 1.3)); A.vine(c, v.ax, v.ay, rx, ry + 40 * M.k, M.k, 0.3 * Math.sin(t * 1.3)); }
  }
}
/* ---------- the runners ---------- */
/* THE FIGURES ARE BAKED. drawSide (kit2d/figure-side.js) makes the paper edge afresh every call: about 16 ms at the one-player size in software canvas, and a lane draws two figures (the runner
   and the ghost), four lanes eight: far over Pop Party's cost (docs/draw-speed.md). So each pose is drawn once into a small picture, a still of its cycle (the run's eight, as the figure's own
   stop-motion; the jump's sixteen...), and copied at a whole pixel (0.1 ms). The ghost is the same picture at 50%: the figure and its edge are one layer, as the figure's own ghost is. The ground
   shadow, the puffs and the stars of a stumble are in the still. A still is cut to its pose's box (S units from the feet: [left, right, top, bottom]); a box that is
   too small would clip, so tools/ninja-course-built-shots.mjs shows every pose. */
const NO_SHADOW = ['swing', 'slide'];
const STEPS = { run: 8, jump: 10, duck: 8, stumble: 6, stand: 1, swing: 10, slide: 4, cheer: 1 };
/* the boxes are the measured extent of every still of the pose (the union over its frames, with the paper edge, the shadow and the effects) and 0.04 S more: the run's is 0.87 x 1.12 S */
const BOX = { run: [-0.34, 0.53, -1.01, 0.11], stand: [-0.32, 0.39, -0.95, 0.1], jump: [-0.43, 0.61, -1.49, 0.1], duck: [-0.32, 0.73, -0.87, 0.11], stumble: [-0.42, 1.04, -1.22, 0.19], swing: [-0.5, 0.72, -1.3, 0.14], slide: [-0.6, 0.6, -1.15, 0.14], cheer: [-0.6, 0.6, -1.15, 0.14] };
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
  drawSide(g, 0, 0, S, look, pose, 0, { p: pose === 'stand' ? undefined : fi / steps, h, shadow: !look.tint && !NO_SHADOW.includes(pose) });
  if (look.tint){ g.globalCompositeOperation = 'source-atop'; g.fillStyle = alpha(look.tint, 0.78); g.fillRect(x0 * S, y0 * S, w, hh); }
  e = { cv, ox: -x0 * S, oy: -y0 * S, bytes: w * hh * 4 };
  FIGS.set(key, e); figBytes += e.bytes;
  while (figBytes > FIG_CAP && FIGS.size > 1){ const [k0, old] = FIGS.entries().next().value; FIGS.delete(k0); figBytes -= old.bytes; }
  return e;
}
/* the stills a seat's runner is likely to need, in the order to make them (a few a frame at the start, so no frame in play has to make one): the run first */
function warmList(){ const out = []; for (const [pose, n] of [['run', 8], ['stand', 1], ['jump', 10], ['duck', 5], ['swing', 10], ['slide', 4], ['stumble', 6]]) for (let f = 0; f < n; f++) out.push([pose, f]); return out; }

/* the ninja everyone chases, and the copies he leaves: see-through white ones, gold when it is time (`tint`: the picture painted over in that colour) */
/* (his face and hands are Cubo's own blue: he is Cubo, dressed up) */
const CUBO_BLUE = 'fav.' + CUBO.colour, NINJA_LOOK = { ninja: { suit: ['night.hills', 'night.sky'], skin: CUBO_BLUE, band: 'thing.scarlet', hands: CUBO_BLUE } };
const [NINJA, MARK, LIT] = [NINJA_LOOK, { ...NINJA_LOOK, tint: 'earth.snow' }, { ...NINJA_LOOK, tint: 'ui.gold' }].map(look => ({ look, key: lookKey(look) }));

/* between the walls: from the edge on to the far wall, back to the near one, over the top; feet on each wall for a moment before the next jump. Where, which way he faces, and how he leans */
const NEAR = 0.5, LEAN = [0, -62, 62, 0], AIR = 0.8;       /* (u from the edge to the near wall; degrees; the share of each jump in the air) */
function wallPlace(M, { seg, u, fall }){
  const n = Math.min(2, Math.floor(u * 3)), f = smooth(clamp((u * 3 - n) / AIR, 0, 1)), foot = M.Y(seg.x0), rise = foot - M.Y(seg.x1);
  const xs = [M.X(seg.x0), M.X(seg.x1), M.X(seg.x0 + NEAR), M.X(seg.x1) + 0.1 * M.S], x = xs[n] + (xs[n + 1] - xs[n]) * f, y = foot - rise * (n + f) / 3 - Math.sin(Math.PI * f) * 0.35 * M.S;
  const lean = LEAN[n] * (1 - smooth(f * 2)) + LEAN[n + 1] * smooth(f * 2 - 1), s = smooth(fall), low = (xs[1] + xs[2]) / 2;
  return { x: x + (low - x) * s, base: y + (foot - y) * s, lean: lean * (1 - s), dir: n === 1 && !fall ? -1 : 1 };
}
/* where a runner is drawn: { x, base (the feet), lean, dir, hand: where the hands hold a vine } */
function placeOf(M, look){
  if (look.wall) return wallPlace(M, look.wall);
  if (!look.vine) return { x: M.X(look.x), base: M.Y(look.x) + look.dip * NET_DIP * M.k, lean: look.pose === 'slide' ? Math.atan2(M.Y(look.x + 0.1) - M.Y(look.x), 0.1 * M.px) / RAD : 0 };
  const [hx, hy] = vineOf(M, look.vine).at(look.p);
  return { x: hx - HAND_DX * M.S, base: hy + HAND * M.S, hand: { o: look.vine, x: hx, y: hy } };
}
const NET_DIP = 120, RAD = Math.PI / 180;                  /* how far down into the net a runner who missed the vine goes (pixels at k 1) */
/* one figure: a child's, the ninja's or a copy's (`who`: { look, key }); a = how solid */
function figure(c, G, who, M, { x, base, lean = 0, dir = 1 }, { pose, p, t }, a = 1){
  const S = M.S, q = pose === 'run' ? (t / 0.54) % 1 : pose === 'slide' ? (t / 0.7) % 1 : p, steps = STEPS[pose], fi = Math.min(steps - 1, Math.floor(clamp(q, 0, 0.9999) * steps)), h = 0.62;
  const e = figSprite(S, who.look, who.key, pose, fi, h);
  if (pose === 'run' && G.speed > 1.9) A.speedLines(c, x - S * (0.5 + 0.06 * Math.sin(t * 23)), base - S * 0.42, S * 0.42, 3, S * 0.17, 0.6);
  c.save(); c.globalAlpha *= a; c.translate(Math.round(x), Math.round(base)); if (lean) c.rotate(lean * RAD); if (dir < 0) c.scale(-1, 1);
  if (e) c.drawImage(e.cv, Math.round(-e.ox), Math.round(-e.oy));
  else if (canCut()) drawSide(c, 0, 0, S, who.look, pose, t, { p: pose === 'stand' ? undefined : fi / steps, h, shadow: !NO_SHADOW.includes(pose) });
  c.restore();
}
function runner(c, G, i, M, pl, look){
  if (look.pose === 'cheer') return body(c, pl.x, pl.base, M.S, crew.lookOf(i), look.t, 'cheer');
  figure(c, G, lookOf(G, i), M, pl, look, look.away ? 0.4 : look.blink && Math.floor(look.t * 10) % 2 ? 0.55 : 1);
}

/* ---------- the picture ---------- */
const DRAW = { hurdle: (c, M, o, x, y) => hurdle(c, M, x, y, o.variant), arc: (c, M, o, x, y, t) => arc(c, M, x, y, t), spray: (c, M, o, x, y, t) => spray(c, M, x, y, t) };
function drawScene(G, c, W, H){
  const M = metrics(G, W, H), t = G.idle, seats = G.seatList(), cam = G._cam || camera(G);
  BAKE.n = 0;
  M.sx = W * cam.A; M.lift = cam.lift;
  M.X = (x) => M.sx + (x - cam.x) * M.px;
  M.Y = (x) => M.gy - (G.track.levelAt(x) - cam.h) * LEVEL * M.k;
  PR('backdrop', c, () => backdrop(c, G, M, cam.x, t));
  /* the start flags in the players' colours, and the big flags along the way */
  seats.forEach((i, j) => { const x = 0.9 - 0.35 * j; if (near(M, x, 80)) A.flag(c, M.X(x), M.Y(x), 150 * M.k, 0.5 + 0.3 * Math.sin(t * 3 + j), 'fav.' + crew.colourNames()[i]); });
  for (const f of G.track.flags) if (near(M, f.x)) A.flag(c, M.X(f.x), M.Y(f.x), 420 * M.k, 0.4 + 0.3 * Math.sin(t * 3 + f.x), f.met ? 'thing.teal' : 'thing.orange');
  PR('sights', c, () => { strings(c, G, M, t); trailside(c, G, M, t); });
  PR('ropes', c, () => ropes(c, G, M));
  for (const o of G.track.obstacles) if (DRAW[o.k] && near(M, o.x)) DRAW[o.k](c, M, o, M.X(o.x), M.Y(o.x), t);
  /* the runners, the furthest back first, the vines they hold behind them, and the bars in front */
  const runs = seats.map(i => { const look = G.look(i), pl = placeOf(M, look); if (!pl.hand) pl.base += depthOf(G, i) * DEPTH * M.k; return { i, look, pl }; });
  const ninja = G.ninja(), ahead = placeOf(M, ninja);
  PR('vines', c, () => vines(c, G, M, t, [ahead, ...runs.map(r => r.pl)].filter(pl => pl.hand).map(pl => pl.hand)));
  PR('ninja', c, () => {
    for (const m of G.marks()) if (near(M, m.x)) figure(c, G, m.lit ? LIT : MARK, M, placeOf(M, m), m, m.lit ? 1 : 0.7);
    figure(c, G, NINJA, M, ahead, ninja);
  });
  for (const { i, look, pl } of runs) PR('runner', c, () => { runner(c, G, i, M, pl, look); if (G.seats && !G.noHud && G.endT == null) hearts(c, pl.x, pl.base + 48 * M.k, look.hearts, HEARTS, 110 * M.k); });
  PR('bars', c, () => bars(c, G, M, t));
  if (BAKE.n < BAKE.max) warmStep(G, 1);      /* (nothing had to be made this frame: make the next of the queue) */
}
/* the start (How to play, Ready Set): make a few stills a frame, for every child, the ninja and the copies he leaves */
const NINJA_WARM = [['run', 8], ['jump', 10], ['duck', 8], ['slide', 4], ['swing', 10]], MARK_WARM = [['jump', 5], ['duck', 4], ['cheer', 0]];
function warmStep(G, n = 1){
  const q = G._figWarm || (G._figWarm = { at: 0, list: [
    ...G.seatList().flatMap(i => { const look = crew.lookOf(i), who = { look, key: lookKey(look) }; return warmList().map(([pose, f]) => [who, pose, f]); }),
    ...NINJA_WARM.flatMap(([pose, k]) => Array.from({ length: k }, (_, f) => [NINJA, pose, f])), ...[MARK, LIT].flatMap(who => MARK_WARM.map(([pose, f]) => [who, pose, f]))] });
  for (; n > 0 && q.at < q.list.length; n--){ const [who, pose, f] = q.list[q.at++]; BAKE.n = 0; figSprite(metrics(G, G.W, G.H).S, who.look, who.key, pose, f, 0.62); }
  BAKE.n = BAKE.max;
}
export const art = {
  drawScene, screenOf, warmStep,
  step(G, dt){ camera(G, dt); if (G.seats) sightSounds(G); },
  /* a tool's: everything made now (the draw bench times the round as it plays once everything is made) */
  warm(G){ G._figWarm = null; warmStep(G, 0); while (G._figWarm.at < G._figWarm.list.length) warmStep(G, 64); }
};
