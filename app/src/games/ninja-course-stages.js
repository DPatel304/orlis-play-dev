/* Ninja Course's pictures: what the Course engine (types/course.js) asks of its art. `art.drawLane(game, c, i, lane)` paints one lane: the backyard seen side-on from its own runner's camera,
   the obstacles, the ghost, the runner, the flags and their split signs, the running time. The drawers of the things themselves (house, fence, tree, cushions, wall, pool, cat...) are
   ninja-course-art.js; the runner is the three-quarter cube character (kit2d/figure-side.js, decision 0103 point 9).

   The look keeps the 2D kit's rules (0038, 0041, 0069, 0074): palette by name only, a thin ink edge on the characters and the cat only, the sun upper left, the players the boldest things, the
   obstacles in the three object colours (0078) and cardboard. Everything that repeats is baked once and copied (docs/draw-speed.md): the sky, the lawn, a fence tile, the house, a tree, a hurdle,
   the wall, the pool; the moving things (clouds, water, the noodle, the cat) are a few shapes each.

   A lane at the one-player scale (k 1, 1920 x 1080): the runner 285 tall, the ground line at 0.838 of the height, 600 px for each u of the course. A lane of four is k 0.75 and the backdrop is
   squeezed to fit under its top, as in docs/ninja-course/side/s4. */
import { color, alpha, sprite, crew, body } from '../kit2d/index.js';
import { drawSide } from '../kit2d/figure-side.js';
import * as A from './ninja-course-art.js';
import { SX } from './types/course.js';
import { SPEED, CODE_POSE, ghostAt, clock, CLIMB } from './types/course-route.js';

export const PXU = 600;               /* pixels for each u of the course, at the one-player scale (420 until 2026-12-08: the owner found it slow, so the ground now rushes by about 40% faster) */
const POOL_W = 630;                   /* the paddling pool's width at the one-player scale (it was 1.5 u at the old 420 px: kept the same size when the ground sped up) */
export const RUNNER = 285;            /* the runner's size S (it stands 0.875 S tall) */
export const U_BOX = 190;             /* a cardboard box's size (a wall row) */
const PAR = 0.6;                      /* the fence, the house and the trees are further away: they slide by at this share of the ground's speed */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const LINE = 250;                     /* the laundry line's height above the ground (at k 1): a standing runner is 250 tall, a ducking one under 200 */
const fy0 = (M) => M.gy - M.y0;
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

/* ---------- the backdrop ---------- */
function backdrop(c, G, i, L, M, cam, t, idx){
  const { w, gy, kv, k, y0, y1 } = M, W = w, key = `nc:${Math.round(w)}x${Math.round(L.h)}:${Math.round(gy - y0)}:${kv.toFixed(3)}`;
  const horizon = gy - 100 * kv;
  /* the sky, the sun and the warm light on it, and the lawn below the fence: two baked pictures */
  /* (the sky is only as tall as the fence's picket tops: the fence and the lawn cover the rest, so nothing is painted twice) */
  const skyH = Math.max(1, Math.min(Math.ceil(horizon - y0) + 2, Math.ceil(gy - 365 * kv - y0 + 24 * kv)));
  PR('sky', c, () => blit(c, 'nc:sky:' + (idx === 0 ? 'sun:' : '') + key, W, skyH, 0, 0, 0, y0, (g) => {
    A.sky(g, W, horizon - y0 + 2);
    if (idx === 0){ A.sun(g, 330 * Math.min(1, W / 1920), Math.max(40, (horizon - y0) * 0.14), 64 * Math.max(0.55, kv)); A.warmLight(g, W, horizon - y0, 330, 150); }
  }));
  /* clouds drift slowly (and a little with the ground) */
  const span = W + 500, sky = fy0(M);
  PR('clouds', c, () => { if (sky > 300 * kv) for (const [bx, by, s, sp] of [[0.3, 0.17, 120, 7], [0.62, 0.1, 90, 5], [0.93, 0.3, 100, 6]]){
    const x = ((bx * W + t * sp - cam * M.px * 0.04) % span + span) % span - 250;
    const cs = s * Math.max(0.55, kv); blit(c, `nc:cloud:${Math.round(cs)}`, Math.ceil(cs * 2.4), Math.ceil(cs * 1.3), cs * 1.2, cs * 0.85, x, y0 + (horizon - y0) * by, (gg) => A.cloud(gg, 0, 0, cs));
  } });
  /* the trees and the house, further away than the track */
  const par = (wx) => M.sx + (wx - cam) * M.px * PAR;
  const treeS = 200 * kv, treeBase = gy - 255 * kv;
  PR('trees', c, () => { if (gy - y0 >= 560 * kv) for (const wx of [9, 26, 44, 63, 78]){
    const px = par(wx * 1.0 + 2); if (px < -treeS * 2 || px > W + treeS * 2) continue;
    blit(c, 'nc:tree:' + treeS.toFixed(0), Math.ceil(treeS * 3.2), Math.ceil(treeS * 3.2), treeS * 1.6, treeS * 3.0, px, treeBase, (g) => A.tree(g, 0, 0, treeS));
  } });
  if (M.house){
    const hx = par(-3.2), hw = 640 * kv * 1.25;
    if (hx > -hw && hx < W) blit(c, 'nc:house:' + key, Math.ceil(hw + 40), Math.ceil(520 * kv * 1.25 + 160), 0, 0, hx, gy - 625 * kv * 1.0, (g) => {
      const q = kv * 1.0; g.save(); g.scale(q, q); /* a one-storey back wall: eave at 120, wall to 520 (drawn 1 : 1 at the scale kv) */
      A.house(g, 0, 640 * 1.25, 150, 625); A.window_(g, 430, 250, 150, 180); A.drainpipe(g, 700, 160, 625); A.door(g, 40, 625, 130, 250); g.restore();
    });
  }
  /* the fence: a tile of twenty panels, copied side by side */
  const fh = Math.round(265 * kv), P = Math.round(1440 * kv), fy = gy - 365 * kv;
  const off = ((M.sx - cam * M.px * PAR) % P + P) % P - P;
  PR('fence', c, () => { for (let x = off; x < W; x += P) blit(c, 'nc:fence:' + P + 'x' + fh, P, fh, 0, 0, x, fy, (g) => A.fence(g, 0, P, 0, fh, [0.26, 0.74], kv)); });
  /* the cat on its perch (it stretches at 0:08; it moves to the wall at 1:00) */
  PR('cats', c, () => cats(c, G, i, M, cam, fy, kv));
  /* the lawn and the track, and the hose that is the rope along the lane */
  PR('lawn', c, () => blit(c, 'nc:lawn:' + key, W, Math.ceil(y1 - horizon) + 2, 0, 0, 0, horizon, (g) => {
    A.lawn(g, W, 0, y1 - horizon + 2);
    A.track(g, W, gy - 63 * k - horizon, gy + 63 * k - horizon);
  }));
  /* the chalk lines slide by with the ground */
  /* the chalk lines slide by with the ground: one baked strip of dashes, copied at a shifted place (the ground's only fast motion: it must keep moving) */
  PR('chalk', c, () => {
    const pitch = Math.round(76 * k), sh = Math.max(4, Math.round(6 * k)), off = -(((cam * M.px) % pitch) + pitch) % pitch - 0;
    for (const yy of [gy - 63 * k + 5, gy + 63 * k - 5]){
      if (yy > y1 + 4) continue;
      blit(c, `nc:chalk:${Math.round(W)}:${pitch}:${sh}`, W + pitch * 2, sh + 2, 0, sh / 2 + 1, Math.round(off), Math.round(yy), (g) => { g.fillStyle = alpha('earth.snow', 0.9); for (let x = 0; x < W + pitch * 2; x += pitch){ g.beginPath(); g.roundRect(x, -sh / 2, Math.round(46 * k), sh, sh / 2); g.fill(); } });
    }
  });
  PR('hose', c, () => { if (gy + 117 * k + 14 < y1) A.hose(c, W, gy + 117 * k, 9 * k, 17 * k, (cam * M.px * 0.001)); });
}
/* the ginger cat: on the fence by 0:08 (it stretches), again on the fence for a while, then it leaps off and is on the wall */
function cats(c, G, i, M, cam, fy, kv){
  const par = (wx) => M.sx + (wx - cam) * M.px * PAR, s = 150 * kv;
  const stretch = G.surpriseAge(i, 0), move = G.surpriseAge(i, 4);
  /* the first perch: it looks down at the runner, and stretches (arches its back and its tail goes up) when the runner has run 8 */
  const x1 = par(12.5);
  if (x1 > -200 && x1 < M.w + 200){
    const a = stretch == null ? 0 : Math.sin(clamp(stretch / 1.6, 0, 1) * Math.PI);
    c.save(); c.translate(x1, fy + 4 * kv); c.scale(1 + 0.22 * a, 1 - 0.16 * a); A.cat(c, 0, 0, s, 1, 1, 0.3 + a * 2); c.restore();
  }
  /* the second perch, where it sits until the runner reaches 60, then springs away to the right */
  const x2 = par(61.2);
  if (x2 > -200 && x2 < M.w + 200 && (move == null || move < 1.0)){
    const u = move == null ? 0 : clamp(move / 1.0, 0, 1), dx = u * 520 * kv, dy = -Math.sin(u * Math.PI) * 190 * kv + u * u * 110 * kv;
    A.cat(c, x2 + dx, fy + 4 * kv + dy, s, 1, 1, 0.3);
  }
}

/* ---------- the things on the way ---------- */
const HURDLE_K = [0.8, 0.66];        /* (a hop of 0.62 S clears the tallest: the figure's cut-out buffer allows no more) */
function hurdle(c, M, px, variant){
  const k = M.k * HURDLE_K[variant];
  blit(c, `nc:hurdle${variant}:${k.toFixed(2)}`, Math.ceil(360 * k), Math.ceil(290 * k), 160 * k, 270 * k, px, M.gy, (g) => A.hurdle(g, 0, 0, k, variant));
}
function laundry(c, G, i, M, cam, t, fx){
  /* the line between its posts (a sag each), with the sheets pegged on it; the bars that hang from it are drawn in front of the runner (bars()) */
  const k = M.k, lineY = M.gy - LINE * M.k, px = (wx) => M.sx + (wx - cam) * M.px;
  const posts = [34, 44, 53, 63];
  if (px(posts[3]) < -100 || px(posts[0]) > M.w + 100) return;
  { const xa = Math.max(-10, px(posts[0])), xb = Math.min(M.w + 10, px(posts[3])); c.fillStyle = color('shade.mid'); c.fillRect(Math.round(xa), Math.round(lineY - 1), Math.round(xb - xa), Math.max(2, Math.round(3 * k))); }       /* (the line: one thin bar, not a stroke across the screen) */
  const flap = G.surpriseAge(i, 3), g = flap == null ? 0 : Math.exp(-Math.max(0, flap) * 1.3);
  const sheets = [[36.2, 'sea.sunlit'], [39.4, 'earth.peach'], [42, 'earth.snow'], [45.4, 'earth.peach'], [50.4, 'sea.sunlit'], [54.6, 'earth.snow'], [57.6, 'earth.peach'], [61.4, 'sea.sunlit']];
  for (const [wx, tn] of sheets){
    const x = px(wx); if (x < -160 || x > M.w + 160) continue;
    const big = wx === 50.4;       /* (the sheet that flaps up at 0:47) */
    /* a quiet sheet is one baked picture (a still hem); only the one that flaps up is drawn live, while it does */
    if (!(big && flap != null && flap < 3.5)){
      const sh = Math.round(96 + (wx * 7 % 14)), sk = Math.round(k * 100);
      blit(c, `nc:sheet:${tn}:${sh}:${sk}`, Math.ceil(170 * k), Math.ceil((sh + 40) * k), 20 * k, 14 * k, x, lineY + 2, (gg) => A.sheet(gg, 0, 0, 118 * k, sh * k, 0.03, tn));
      continue;
    }
    const sway = 0.05 * Math.sin(t * 1.7 + wx) + (big ? g * 0.35 * Math.sin(t * 13) : 0), lift = big ? g * 46 * k : 0;
    A.sheet(c, x, lineY + 2 - lift * 0.15, 118 * k, (96 + (wx * 7 % 14) - lift * 0.6) * k, sway, tn);
  }
  for (const p of posts){ const x = px(p); if (x > -80 && x < M.w + 80) blit(c, `nc:post:${Math.round(k * 100)}`, Math.ceil(110 * k), Math.ceil((LINE + 40) * k), 30 * k, (LINE + 20) * k, x, M.gy + 2, (gg) => A.post(gg, 0, 0, LINE * k)); }
  /* the bird on the line (it lands at 0:34) */
  const b = G.surpriseAge(i, 2);
  if (b != null){
    const u = clamp(b / 1.4, 0, 1), bx = px(36.6) + (1 - smooth(u)) * 420 * k, by = lineY - 14 * k - (1 - u) * Math.sin(u * Math.PI * 4) * 30 * k - (1 - smooth(u)) * 120 * k;
    bird(c, bx, by, 34 * k, u < 1 ? Math.sin(t * 40) : 0);
  }
}
function bird(c, x, y, s, flap){
  c.save(); c.translate(x, y);
  c.fillStyle = color('autumn.rust'); c.beginPath(); c.ellipse(0, 0, s * 0.8, s * 0.55, 0, 0, TAU); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(s * 0.1, s * 0.22, s * 0.55, s * 0.3, 0, 0, TAU); c.fill();
  c.fillStyle = color('autumn.rust', 'shade'); c.beginPath(); c.ellipse(-s * 0.3, -s * 0.1 - flap * s * 0.4, s * 0.55, s * 0.22, -0.4, 0, TAU); c.fill();
  c.fillStyle = color('ui.gold'); c.beginPath(); c.moveTo(s * 0.78, -s * 0.1); c.lineTo(s * 1.15, 0); c.lineTo(s * 0.78, s * 0.1); c.closePath(); c.fill();
  c.fillStyle = color('shade.ink'); c.beginPath(); c.arc(s * 0.5, -s * 0.12, s * 0.07, 0, TAU); c.fill();
  c.restore();
}
/* the ball that bounces over the fence at 0:21 */
function ball(c, G, i, M, t){
  const a = G.surpriseAge(i, 1); if (a == null || a > 2.2) return;
  const u = a / 2.2, x = M.w * (0.92 - 0.55 * u), fy = M.gy - 365 * M.kv, y = fy - 40 * M.kv - Math.abs(Math.sin(u * Math.PI * 1.5)) * 150 * M.kv * (1 - u * 0.4), r = 30 * M.kv;
  c.save(); c.beginPath(); c.rect(0, 0, M.w, fy + 26 * M.kv * 0 + 6); c.clip();         /* (it drops behind the fence at the end) */
  c.translate(x, y); c.rotate(u * 9);
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  for (let q = 0; q < 3; q++){ c.fillStyle = color(q === 1 ? 'thing.orange' : 'thing.cocoa'); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, q * TAU / 3 - 0.2, q * TAU / 3 + 0.5); c.closePath(); c.fill(); }
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, r * 0.22, 0, TAU); c.fill();
  c.restore();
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
function sprinklers(c, G, i, M, cam, t){
  const k = M.k, px = (wx) => M.sx + (wx - cam) * M.px;
  const burst = G.surpriseAge(i, 5), on = burst == null ? 0 : smooth(burst / 0.5);
  for (const o of G.C.obstacles){
    if (o.k !== 'arc' && o.k !== 'spray') continue;
    const x = px(o.x); if (x < -400 || x > M.w + 400) continue;
    if (o.k === 'arc'){
      /* a ground sprinkler: a little dome, and a low jet that lands a stride ahead */
      c.fillStyle = color('thing.teal'); c.beginPath(); c.ellipse(x - 0.9 * M.px, M.gy, 30 * k, 16 * k, 0, Math.PI, TAU); c.fill();
      c.fillStyle = color('thing.teal', 'light'); c.beginPath(); c.ellipse(x - 0.9 * M.px - 8 * k, M.gy - 6 * k, 10 * k, 6 * k, 0, 0, TAU); c.fill();
      jet(c, x - 0.9 * M.px, x + 0.9 * M.px, M.gy - 6 * k, 105 * k * (0.9 + 0.1 * Math.sin(t * 6)), 30 * k, t);
    } else {
      /* a sprinkler on a stake that sprays a fan of water at head height: dry until it bursts on (0:70) */
      const sx0 = x - 0.8 * M.px;
      c.fillStyle = alpha('shade.shadow', 0.12); c.beginPath(); c.ellipse(sx0 + 14 * k, M.gy + 2, 30 * k, 8 * k, 0, 0, TAU); c.fill();
      c.fillStyle = color('thing.orange'); c.fillRect(sx0 - 8 * k, M.gy - 215 * k, 16 * k, 215 * k);
      c.fillStyle = color('thing.orange', 'light'); c.fillRect(sx0 - 8 * k, M.gy - 215 * k, 5 * k, 215 * k);
      c.fillStyle = color('thing.teal'); c.beginPath(); c.roundRect(sx0 - 22 * k, M.gy - 238 * k, 44 * k, 26 * k, 10 * k); c.fill();
      for (let q = 0; q < 3; q++) jet(c, sx0 + 12 * k, x + (0.45 + q * 0.3) * M.px, M.gy - 226 * k, 16 * k, 20 * k, t + q * 0.3, on, M.gy - (232 - q * 44) * k);
      if (on > 0.05){ c.fillStyle = alpha('earth.snow', 0.75 * on); for (let q = 0; q < 7; q++){ const u = (t * 1.6 + q / 7) % 1; c.beginPath(); c.arc(sx0 + (0.2 + u * 1.7) * M.px, M.gy - 226 * k + Math.sin(u * 3) * 30 * k + u * u * 60 * k, (3 + q % 3) * k, 0, TAU); c.fill(); } }
    }
  }
}
/* the swinging noodle bars, hung from the line: in front of the runner */
function bars(c, G, i, M, cam, t){
  const k = M.k, lineY = M.gy - LINE * k;
  for (const o of G.C.obstacles){
    if (o.k !== 'noodle') continue;
    const x = M.sx + (o.x - cam) * M.px; if (x < -300 || x > M.w + 300) continue;
    A.noodleBar(c, x, lineY, 34 * k, 210 * k, Math.sin(t * 2.1 + (o.off || 0) * 6) * 60 * k, 'thing.orange');
  }
}
/* the wall, its slide and the flag and the cat on top, and the paddling pool; the world's last things */
function wallAndPool(c, G, i, M, cam, t, look){
  const k = M.k, wall = G.C.obstacles.find(o => o.k === 'wall'), pool = G.C.obstacles.find(o => o.k === 'pool'), U = U_BOX * k, px = (wx) => M.sx + (wx - cam) * M.px;
  const x0 = px(wall.x + 0.1), cols = 3, ww = cols * U, top = M.gy - wall.rows * U;
  if (x0 < M.w + 80 && x0 + ww + 1.2 * M.px > -80){
    blit(c, `nc:wall:${k.toFixed(2)}`, Math.ceil(ww + U * 2.4), Math.ceil(wall.rows * U + 90 * k), 12, wall.rows * U + 20 * k, x0, M.gy, (g) => {
      A.boxWall(g, 0, 0, U, wall.rows, cols, []);
      /* the slide down the far side: a plank from the top corner to the grass */
      const sx1 = ww, sx2 = ww + (wall.slideTo - (wall.topX || wall.x + 1.4)) * 0 + U * 1.5;
      g.save(); g.fillStyle = color('room.wood'); g.beginPath(); g.moveTo(sx1 - 6, -wall.rows * U + 8 * k); g.lineTo(sx1 + 24 * k, -wall.rows * U - 14 * k); g.lineTo(sx2 + 30 * k, -8 * k); g.lineTo(sx2 - 12 * k, 4 * k); g.closePath(); g.fill();
      g.fillStyle = color('room.wood', 'shade'); g.beginPath(); g.moveTo(sx1 + 24 * k, -wall.rows * U - 14 * k); g.lineTo(sx2 + 30 * k, -8 * k); g.lineTo(sx2 + 10 * k, 4 * k); g.lineTo(sx1 + 14 * k, -wall.rows * U + 4 * k); g.closePath(); g.fill();
      g.restore();
    });
    /* the flag on top, and the cat who came to watch (it cheers when the climber reaches the top) */
    A.flag(c, x0 + ww - 0.3 * U, top, 175 * k, 0.6 + 0.3 * Math.sin(t * 3));
    const cheer = G.surpriseAge(i, 6), cx = x0 + 0.95 * U, up = cheer == null ? 0 : Math.abs(Math.sin(cheer * 7)) * Math.exp(-cheer * 0.9);
    if (G.surpriseAge(i, 4) != null || cam > 52) A.cat(c, cx, top + 3 - up * 60 * k, 150 * k, 1, 1 - 0.5 * up, 0.3 + up * 4);
  }
  /* the pool (the front of it is drawn over the runner's legs) */
  const poolX = px(pool.finish), pw = POOL_W * k, ph = 150 * k;
  if (poolX > -pw && poolX < M.w + pw){
    blit(c, `nc:pool:${k.toFixed(2)}`, Math.ceil(pw + 80), Math.ceil(ph + 60), pw / 2 + 40, ph + 30, poolX, M.gy + 4, (g) => A.pool(g, 0, 0, pw, ph));
  }
}
function poolFront(c, G, i, M, cam){
  const pool = G.C.obstacles.find(o => o.k === 'pool'), k = M.k, poolX = M.sx + (pool.finish - cam) * M.px, pw = POOL_W * k, ph = 150 * k;
  if (poolX < -pw || poolX > M.w + pw) return;
  const s = sprite(`nc:pool:${k.toFixed(2)}`, Math.ceil(pw + 80), Math.ceil(ph + 60), (g) => { g.translate(pw / 2 + 40, ph + 30); A.pool(g, 0, 0, pw, ph); });
  const wy = ph * 0.66;       /* the water's level above the pool's foot: the front wall is everything below it */
  if (s){ const cut = Math.floor(ph + 30 - wy + 6); c.drawImage(s, 0, cut, s.width, s.height - cut, Math.round(poolX - pw / 2 - 40), Math.round(M.gy + 4 - (ph + 30) + cut), s.width, s.height - cut); }
}

/* ---------- the runners ---------- */
/* THE FIGURES ARE BAKED. drawSide (kit2d/figure-side.js) makes the paper edge afresh every call: about 16 ms at the one-player size in software canvas, and a lane draws two figures (the runner
   and the ghost), four lanes eight: far over Pop Party's cost (docs/draw-speed.md). So each pose is drawn once into a small picture, a still of its cycle (the run's eight, as the figure's own
   stop-motion; the jump's sixteen...), and copied at a whole pixel (0.1 ms). The ghost is the same picture at 50%: the figure and its edge are one layer, as the figure's own ghost is. The ground
   shadow, the puffs and the stars of a stumble are in the still. A still is cut to its pose's box (S units from the feet: [left, right, top, bottom]); a box that is
   too small would clip, so tools/ninja-course-built-shots.mjs shows every pose. */
const STEPS = { run: 8, walk: 6, jump: 10, duck: 8, stumble: 6, climb: 8, stand: 1 };
/* the boxes are the measured extent of every still of the pose (the union over its frames, with the paper edge, the shadow and the effects) and 0.04 S more: the run's is 0.87 x 1.12 S */
const BOX = { run: [-0.34, 0.53, -1.01, 0.11], walk: [-0.33, 0.43, -0.98, 0.12], stand: [-0.32, 0.39, -0.95, 0.1], jump: [-0.43, 0.61, -1.49, 0.1], duck: [-0.32, 0.73, -0.87, 0.11], stumble: [-0.42, 1.04, -1.22, 0.19], climb: [-0.32, 0.54, -1.02, 0.09] };
const FIGS = new Map(); let figBytes = 0;
const BAKE = { n: 0, max: 1 };       /* (stills made this frame: one at most in play, so no frame is slow; a pose not yet made borrows its nearest made one for a frame) */
const FIG_CAP = 64 * 1024 * 1024, canBake = () => typeof document !== 'undefined' && !!document.createElement;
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
  drawSide(g, 0, 0, S, look, pose, 0, { p: pose === 'stand' ? undefined : fi / steps, h });
  e = { cv, ox: -x0 * S, oy: -y0 * S, bytes: w * hh * 4 };
  FIGS.set(key, e); figBytes += e.bytes;
  while (figBytes > FIG_CAP && FIGS.size > 1){ const [k0, old] = FIGS.entries().next().value; FIGS.delete(k0); figBytes -= old.bytes; }
  return e;
}
/* the cache is emptied when a game is made for another picture size or other seats' looks would fill it (the sizes are in the keys; this keeps it from growing across many rounds) */
export function clearFigures(){ FIGS.clear(); figBytes = 0; }
export const figureStats = () => ({ entries: FIGS.size, bytes: figBytes });
/* the stills a seat's runner is likely to need, in the order to make them (a few a frame at the start, so no frame in play has to make one): the run, the jump, the walk, the duck */
function warmList(){ const out = []; for (const [pose, n] of [['run', 8], ['stand', 1], ['jump', 10], ['duck', 5], ['walk', 6], ['stumble', 6], ['climb', 8]]) for (let f = 0; f < n; f++) out.push([pose, f]); return out; }

function figure(c, G, i, M, sxp, look, o){
  const S = M.S, k = M.k, wall = G.C.obstacles.find(x => x.k === 'wall'), U = U_BOX * k;
  let pose = look.pose, p = look.p, base = M.gy, x = sxp;
  if (pose === 'climb') base = M.gy - look.rows * U + 8 * k;
  else if (pose === 'slide'){
    const s = look.slide, onTop = s < 0.4;
    if (onTop){ base = M.gy - wall.rows * U + 8 * k; pose = 'walk'; p = s * 2; } else { const u = (s - 0.4) / 0.6; base = M.gy - wall.rows * U * (1 - u) + 6 * k; pose = 'duck'; p = 0.5; }
  }
  const t = look.t;
  if (pose === 'cheer' && !o.ghost){ body(c, x, base, S, crew.lookOf(i), t, 'cheer'); return; }
  if (pose === 'cheer') pose = 'stand';
  if (pose === 'run' || pose === 'walk') p = ((t / (pose === 'run' ? 0.64 : 1.2)) % 1 + 1) % 1;
  const steps = STEPS[pose] || 1, fi = Math.min(steps - 1, Math.floor(clamp(p, 0, 0.9999) * steps)), h = 0.62;                                  /* (a hop is always the figure's own height: the late ones differ only in the engine) */
  const lo = lookOf(G, i), lk = lo.look, e = figSprite(S, lk, lo.key, pose, fi, h);
  const a = (o.ghost ? 0.5 : 1) * (look.away ? 0.4 : 1);
  if (e){ if (a !== 1) c.globalAlpha *= a; c.drawImage(e.cv, Math.round(x - e.ox), Math.round(base - e.oy)); if (a !== 1) c.globalAlpha /= a; }
  else { if (a !== 1) c.globalAlpha *= a; drawSide(c, x, base, S, lk, pose, t, { p: pose === 'stand' ? undefined : fi / steps, h, fx: !o.ghost }); if (a !== 1) c.globalAlpha /= a; }
}
/* a pose for the ghost from what the sample says */
function ghostLook(g, G){
  const pose = CODE_POSE[g.code] || 'run', aux = g.lift, wall = G.C.obstacles.find(o => o.k === 'wall');
  const l = { pose, p: 0, t: G.t, rows: 0, slide: 0, hopH: 1, away: false };
  if (pose === 'jump') l.p = clamp(aux, 0, 1);
  else if (pose === 'duck') l.p = 0.12 + 0.38 * clamp(aux, 0, 1);
  else if (pose === 'stumble') l.p = clamp(aux, 0, 1);
  else if (pose === 'climb'){ l.rows = aux; l.p = ((aux % 1) + 1) % 1; }
  else if (pose === 'slide'){ l.slide = aux; l.rows = wall.rows; }
  else if (pose === 'cheer') l.pose = 'stand';
  return l;
}

/* ---------- the lane ---------- */
function drawLane(G, c, i, L){
  const n = L.count, M = metrics(L, n, L.index, G.H / 1080), r = G.R[i], look = G.look(i), t = G.idle, idx = L.index;
  M.noHud = !!G.noHud; if (idx === 0) BAKE.n = 0;
  M.sx = G.W * (G.sxShare != null ? G.sxShare : SX); const cam = r.x;
  PR('backdrop', c, () => backdrop(c, G, i, L, M, cam, t, idx));
  /* the start flag in the player's colour (by the porch), the checkpoint flags */
  const px = (wx) => M.sx + (wx - cam) * M.px;
  const fx0 = px(0.9); if (fx0 > -80) A.flag(c, fx0, M.gy, 150 * M.k, 0.5 + 0.3 * Math.sin(t * 3), 'fav.' + crew.colourNames()[i]);
  for (const f of G.C.flags){
    const x = px(f.x); if (x < -120 || x > M.w + 260) continue;
    A.flag(c, x, M.gy, 160 * M.k, 0.4 + 0.3 * Math.sin(t * 3 + f.x), 'thing.cocoa');
    if (r.sign && r.sign.id === f.id && r.splits.some(s => s.id === f.id)) sign(c, M, Math.max(x, 470 * M.k), M.gy - 184 * M.k - clamp((470 * M.k - x) / (220 * M.k), 0, 1) * 270 * M.k, r.sign, G.t - r.sign.at);
  }
  PR('laundry', c, () => laundry(c, G, i, M, cam, t));
  for (const o of G.C.obstacles){
    if (o.k !== 'hurdle') continue;
    const x = px(o.x); if (x < -260 || x > M.w + 260) continue;
    hurdle(c, M, x, o.variant);
  }
  PR('wallAndPool', c, () => wallAndPool(c, G, i, M, cam, t, look));
  PR('sprinklers', c, () => sprinklers(c, G, i, M, cam, t));
  /* the ghost (behind the runner), then the runner */
  const g = G.ghostOf(i);
  if (g){ const gx = px(g.x); if (gx > -200 && gx < M.w + 200){ const gl = ghostLook(g, G); PR('ghost', c, () => figure(c, G, i, M, gx, { ...gl, t: gl.t }, { ghost: true })); } }
  if (look.pose === 'cheer'){ /* in the pool: the front wall covers the legs */ }
  PR('runner', c, () => figure(c, G, i, M, M.sx, look, {}));
  if (look.pose === 'cheer') poolFront(c, G, i, M, cam);
  PR('bars', c, () => { bars(c, G, i, M, cam, t); ball(c, G, i, M, t); });
  /* the time on a flag after the finish, and the running time in the lane's corner */
  if (r.finishT != null) finishSign(c, G, i, M, r);
  PR('pill', c, () => timePill(c, G, i, M, L));
  if (idx === n - 1 && BAKE.n < BAKE.max) warmStep(G, 1);      /* (nothing had to be made this frame: make the next of the queue) */
  /* a thin line between stacked lanes */
  if (n > 1 && idx < n - 1){ c.fillStyle = alpha('meadow.deep', 0.5); c.fillRect(0, L.y + L.h - 4, M.w, 4); }
}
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
  const text = clock(G.timeOf(i)), k = Math.max(0.6 * M.u, M.k), h = 62 * k, w = 190 * k, x = L.w - w - 34 * k, y = (L.y === 0 ? (L.count === 1 ? 44 * M.k : 36 * M.u) : L.y + 22 * k);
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
    const seat = seats[Math.floor(q.at / per)], [pose, f] = q.list[q.at % per], S = metrics(G.lanes()[Math.max(0, seats.indexOf(seat))], seats.length, 0).S;
    const lk = crew.lookOf(seat); BAKE.n = 0; figSprite(S, lk, lookKey(lk), pose, f, 0.6);
  }
  BAKE.n = BAKE.max;
}
export const art = {
  drawLane,
  step(){},
  startStep: warmStep,
  /* a tool's: everything made now (the draw bench times the round as it plays once everything is made) */
  warm(G){ G._figWarm = null; warmStep(G, 0); const q = G._figWarm, total = q.list.length * q.seats.length; while (q.at < total) warmStep(G, 64); }
};
void SPEED; void CLIMB;
