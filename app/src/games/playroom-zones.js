/* The playroom's zones, drawn (playroom-art.js has the toys and the toolkit, tiny-dash-route.js says where everything is). `stage(c, W, H, zoneId, S)` paints a zone's world under the runners and
   hands back { P, items, run(c) }: P is the camera (use it to lay the moments and the runners over the world), `items` a list of { z, draw } to add to (z = how far ahead, nearer is drawn later),
   and run(c) sorts them and draws them, then the zone's overlays. The game (tiny-dash.js) adds the moments and the runners between.

   S = { n (runners), t (the clock), tau (the world's clock: t, a little behind), z (how far the zone's world has gone, RH), u (seconds into the zone), turbo (0..1), extra (a visual-only extra distance of
   the train's turbo) }.

   Continuous, no hard cuts: one floor world carries start, rug, bridge and city (the skyline appears in the far distance during the bridge, the room's baked picture is crossfaded), the bed's
   fringe hangs at the end of the city and we go under it, the light at the foot of the bed floods the picture into the climb, the camera climbs and tilts down onto the shelf-top, the plank ends
   in a blanket that slides down to the floor, the train waits at the bottom, and at the end of the ride the wagon sinks away as the riders hop out onto the rug.

   Cost: every room is an opaque baked picture copied 1:1 (two copies during a crossfade); toys are sprites; only the moving things are drawn live (stripes, track, slats, stairs, plank, blanket). */
import * as A from './playroom-art.js';
import { ZONES, SCENERY, BOX0, BRIDGE, BED, STAIRS, SHELF, BOX, TRACK_S, TOP_GAPS } from './tiny-dash-route.js';

const { c, mix, ha, smooth, clamp, put, camera, sxP, syP, floorQuad, addPoly, TAU } = A;
const lerp = (a, b, k) => a + (b - a) * k;
const zone = (id) => ZONES.find(z => z.id === id);
/* four runners: the whole picture's middle moves this far to the right (at 1920 wide) so Cubo's card in the corner stays clear of the leftmost runner's legs */
export const DX4 = 70;
export const dxFor = (n, W = 1920) => n >= 4 ? DX4 * W / 1920 : 0;

/* ---------- the baked rooms ---------- */
const FAR = {
  rug: [['bed', 6, 64], ['horse', 21, 49], ['ballpit', -17, 46], ['tower', 0, 54]],
  dash: [['bed', 6, 64], ['horse', 21, 49], ['ballpit', -17, 46], ['teddy', -3, 60]],
  city: Array.from({ length: 34 }, (_, i) => ['col' + [9, 12, 7, 10, 6, 11, 8, 5][(i * 3 + (i >> 2)) % 8], -42 + i * 2.5 + (i % 3) * 0.3, 62 + (i % 2) * 2]).concat(Array.from({ length: 16 }, (_, i) => ['col' + [7, 10, 5, 12, 8][i % 5], -34 + i * 4.4 + (i % 2), 55]))
};
const TRAIN_PAD = 150;
const wallYOf = (P, up = 0) => P.hz + (P.cam + up) * P.rp * P.k(70);
const keyOf = (kind, W, H, dx) => `room|${kind}|${W}x${H}|${dx}`;

/* the floor-level rooms: wall, window, floor, rug, far toys, haze, light */
function paintFloorRoom(g, W, H, P, kind){
  const wallY = wallYOf(P);
  A.paintWall(g, W, H, wallY, { deco: kind === 'city' ? 'none' : 'bunting' });
  A.paintFloor(g, W, H, P, wallY); A.paintRug(g, P);
  for (const [name, X, Z, o] of FAR[kind]) put(g, P, name, X, Z, o || {});
  A.paintAir(g, W, H, P, wallY);
}
/* under the bed: dark, a strip of daylight at the far end */
function paintBedRoom(g, W, H, P){
  const wallY = wallYOf(P);
  A.paintFloor(g, W, H, P, wallY);
  g.fillStyle = c('room.under'); g.fillRect(0, 0, W, wallY);
  g.fillStyle = ha(c('room.under'), 0.84); g.fillRect(0, wallY, W, H - wallY);
  /* the underside of the mattress: slightly lighter toward the far end (the light spills along it) */
  { const gr = g.createLinearGradient(0, 0, 0, wallY); gr.addColorStop(0, ha(c('shade.ink'), 0.55)); gr.addColorStop(1, ha(c('room.daylight'), 0.1)); g.fillStyle = gr; g.fillRect(0, 0, W, wallY); }
  /* the light at the foot of the bed, spilling over the floor */
  { const k = P.k(70), x = P.cx, y = syP(P, 0, k), rx = 14 * P.rp * k;
    const fl = g.createRadialGradient(x, y, 0, x, y, rx * 2.4); fl.addColorStop(0, ha(c('room.daylight'), 0.55)); fl.addColorStop(1, ha(c('room.daylight'), 0));
    g.save(); g.translate(0, y); g.scale(1, 0.34); g.translate(0, -y); g.fillStyle = fl; g.fillRect(0, y - rx * 2.4, W, rx * 4.8); g.restore();
    put(g, P, 'exit', 0, 68, { haze: 0 }); }
  { const vg = g.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.95); vg.addColorStop(0, ha(c('shade.ink'), 0)); vg.addColorStop(1, ha(c('shade.ink'), 0.7)); g.fillStyle = vg; g.fillRect(0, 0, W, H); }
}
/* the shelf-top: the same room seen from high up and looking down: the wall with its window, and far below a floor with the rug and toys */
const SHELF_CAM = { hz: 0.30 }, BELOW_UP = 7;
function paintShelfRoom(g, W, H, dx){
  const P = camera(W, H, { ...SHELF_CAM, up: BELOW_UP, dx }), wallY = wallYOf(P);
  A.paintWall(g, W, H, wallY, { deco: 'bunting' });
  A.paintFloor(g, W, H, P, wallY); A.paintRug(g, P);
  for (const [name, X, Z, o] of FAR.rug) put(g, P, name, X, Z, { s: 0.8, ...(o || {}) });
  A.paintAir(g, W, H, P, wallY, { vig: 0.3 });
}
/* the train room: a wall with fairy lights, a bare floor, a pool of light; wider than the screen so it can pan as the track curves */
const trainCam = (W, H, dx, over = {}) => camera(W, H, { hz: 0.45, feet: 0.83, up: 0.6, dx, ...over });
function paintTrainRoom(g, W, H, dx){
  const P = trainCam(W, H, dx), wallY = wallYOf(P), x0 = -TRAIN_PAD, x1 = W + TRAIN_PAD;
  g.translate(TRAIN_PAD, 0);
  A.paintWall(g, W, H, wallY, { x0, x1, deco: 'fairy' });
  A.paintFloor(g, W, H, P, wallY, { x0, x1 });
  for (const [name, X, Z, o] of [['ballpit', -17, 44], ['horse', 12, 52], ['toybox', 17, 40, { haze: 1 }]]) put(g, P, name, X, Z, o || {});
  A.paintAir(g, W, H, P, wallY, { x0, x1, vig: 0 });
}
function roomPic(kind, W, H, dx){
  const key = keyOf(kind, W, H, dx);
  if (kind === 'train') return A.bake(key, W + 2 * TRAIN_PAD, H, (g) => paintTrainRoom(g, W, H, dx));
  if (kind === 'bed') return A.bake(key, W, H, (g) => paintBedRoom(g, W, H, camera(W, H, { dx })));
  if (kind === 'shelf') return A.bake(key, W, H, (g) => paintShelfRoom(g, W, H, dx));
  return A.bake(key, W, H, (g) => paintFloorRoom(g, W, H, camera(W, H, { dx }), kind));
}
/* a baked room laid down: at (0, dy), with alpha; a gap left by dy is filled by stretching the picture's edge row */
function room(c2, kind, W, H, dx, { dy = 0, alpha = 1, pan = 0, rows = 0 } = {}){
  const pic = roomPic(kind, W, H, dx); if (!pic) return;
  if (rows){ c2.globalAlpha = alpha; c2.drawImage(pic, 0, 0, W, rows, 0, 0, W, rows); c2.globalAlpha = 1; return; }          /* (only the top rows: where two rooms differ) */
  dy = Math.round(dy); pan = Math.round(pan);               /* (whole pixels only: a copy at a fraction of a pixel is a blend, and four times the work) */
  c2.globalAlpha = alpha;
  if (kind === 'train'){ c2.drawImage(pic, TRAIN_PAD + pan, 0, W, H, 0, dy, W, H); }
  else c2.drawImage(pic, 0, dy);
  if (dy > 0) c2.drawImage(pic, kind === 'train' ? TRAIN_PAD + pan : 0, 0, W, 1, 0, 0, W, dy);
  else if (dy < 0) c2.drawImage(pic, kind === 'train' ? TRAIN_PAD + pan : 0, H - 1, W, 1, 0, H + dy, W, -dy);
  c2.globalAlpha = 1;
}
const veil = (c2, W, H, hex, a) => { if (a > 0.004){ c2.globalAlpha = Math.min(1, a); c2.fillStyle = hex; c2.fillRect(0, 0, W, H); c2.globalAlpha = 1; } };

/* ---------- the things every stage does ---------- */
function newStage(c2, P, W, H){
  const items = [], after = [];
  return { P, W, H, items, push(z, draw){ items.push({ z, draw }); }, after(fn){ after.push(fn); },
    run(c3 = c2){ A.probe('world'); items.sort((a, b) => b.z - a.z); for (const it of items){ it.draw(); } A.probe('items and runners'); for (const fn of after) fn(c3); A.probe('overlays'); } };
}
/* scenery from a world's list: [toy, X, S, options], shown 58 RH ahead to just behind the camera */
function scenery(st, c2, P, list, z, { alpha = 1, dim = null, lat = null, pass = false } = {}){
  for (let i = 0; i < list.length; i++){
    const [name, X, S, o] = list[i], rel = S - z;
    if (rel > 62) break;
    if (rel < -3) continue;
    const a = alpha * (1 - smooth(rel, 52, 60)); if (a < 0.02) continue;
    const opt = { ...(o || {}), alpha: a }; if (dim) opt.dim = dim(rel);
    const Zd = pass ? A.passZ(rel) : rel, Xd = lat ? X + lat(rel) : X;
    st.push(rel, () => put(c2, P, name, Xd, Zd, opt));
  }
}

/* ======================================================================== the floor: start, rug, bridge, city, dash, finish */
export function stageFloor(c2, W, H, id, S){
  const dx = dxFor(S.n, W), P = camera(W, H, { dx }), z = S.z, st = newStage(c2, P, W, H), tau = S.tau;
  const dashy = id === 'dash' || id === 'finish';
  room(c2, dashy ? 'dash' : 'rug', W, H, dx);
  /* the city's room fades in over the bridge; the bed's dark over the last seconds of the city (we go under the fringe) */
  if (id === 'bridge' || id === 'city'){ const f = smooth(tau, 24.6, 27.6); if (f > 0.004) room(c2, 'city', W, H, dx, { alpha: f, rows: Math.round(H * 0.62) }); }
  if (id === 'city'){ const g2 = smooth(tau, 41.4, 43.9); if (g2 > 0.004) room(c2, 'bed', W, H, dx, { alpha: g2 }); }
  A.probe('room copy');
  A.rugStripes(c2, P, z * (dashy ? 1 : 1)); A.probe('rug stripes');
  const list = dashy ? SCENERY.floor2 : SCENERY.floor1;
  scenery(st, c2, P, list, z);
  if (!dashy){
    for (const s of TRACK_S){ const Zt = s - z; if (Zt > -3 && Zt < 58) st.push(Zt + 0.01, () => A.track(c2, P, Zt)); }
    if (id === 'start' || id === 'rug' && z < 40){
      const rel = BOX0.S - z;
      if (rel > -14) st.push(rel + 0.2, () => put(c2, P, 'crayonbox', BOX0.X, rel, { s: BOX0.scale }));
    }
    /* the toy train's bridge: over the way; the toy train crosses it (right to left) just as the runners go under */
    const rb = BRIDGE.S - z;
    if (rb > -4 && rb < 62){
      const Zp = A.passZ(rb), a = 1 - smooth(rb, 50, 60);
      st.push(rb, () => put(c2, P, 'bridge', 0, Zp, { alpha: a }));
      const tau0 = tau - BRIDGE.over, tx = -BRIDGE.speed * tau0, ay = Math.abs(tx) <= 9 ? BRIDGE.deck : Math.max(0, BRIDGE.deck * (1 - (Math.abs(tx) - 9) / 6.5));
      if (Math.abs(tx) < 26) st.push(rb - 0.05, () => put(c2, P, 'train', tx, Zp, { s: 0.6, flip: true, y: ay + 0.3, alpha: a }));
    }
  }
  if (dashy){
    /* the toy box: the goal, growing in the distance; at the end of the dash it stands BOX.front RH ahead */
    const rel = BOX.S - z;
    if (rel > -2 && rel < 62){ const a = 1 - smooth(rel, 50, 60); st.push(rel + 0.3, () => put(c2, P, 'boxback', 0, rel + 0.3, { alpha: a, s: BOX.scale })); st.push(rel - 0.4, () => put(c2, P, 'boxfront', 0, rel - 0.4, { alpha: a, s: BOX.scale })); }
  }
  /* the city's end: the dark of the bed comes over everything but the runners */
  if (id === 'city'){ const g2 = smooth(tau, 41.4, 43.9); if (g2 > 0.01) st.push(0.5, () => veil(c2, W, H, c('room.under'), g2 * 0.5)); }
  return st;
}
/* where the open end of the crayon box is for the tumble at the start: world (X, Z at z) */
export const boxMouth = (z) => ({ X: BOX0.X + BOX0.mouthDX, Z: BOX0.S - z, h: BOX0.mouthY });

/* ======================================================================== under the bed */
export function stageBed(c2, W, H, S){
  const dx = dxFor(S.n, W), P = camera(W, H, { dx }), z = S.z, st = newStage(c2, P, W, H), tau = S.tau;
  room(c2, 'bed', W, H, dx); A.probe('room copy');
  /* the bed's slats overhead: dark boards across the way, going over us (live: a few bands; each lit a little at its far edge) */
  const per = 5.6, ph = ((z % per) + per) % per, ceil = 4.6;
  c2.fillStyle = ha(c('room.slatDeep'), 0.8);
  for (let Zs = 62 - ph; Zs > 1.2; Zs -= per){
    const ya = syP(P, ceil, P.k(Zs)), yb = syP(P, ceil, P.k(Zs + 0.9)), yf = syP(P, ceil - 0.5, P.k(Zs));
    if (yb > ya) c2.fillRect(0, ya, W, Math.max(1, yb - ya)); void yf;
  }
  c2.fillStyle = ha(c('room.slat'), 0.45);
  for (let Zs = 62 - ph; Zs > 1.2; Zs -= per){ const ya = syP(P, ceil, P.k(Zs)), yb = syP(P, ceil, P.k(Zs + 0.9)); if (yb > ya) c2.fillRect(0, ya, W, Math.max(1, (yb - ya) * 0.35)); }
  A.probe('slats');
  const dim = (rel) => 0.14 + 0.62 * smooth(rel, 6, 46);
  scenery(st, c2, P, SCENERY.bed, z, { dim: (rel) => Math.round(dim(rel) * 5) / 5 });
  /* the light at the foot of the bed grows as we reach it, and floods the picture (the climb begins in its light) */
  const rel = BED.exit - z;
  if (rel < 62) st.push(rel + 0.5, () => put(c2, P, 'exit', 0, rel, { haze: 0, alpha: 1 - smooth(rel, 50, 62) }));
  const flood = 1 - smooth(rel, 10, 26);
  /* through the light the room beyond comes into view (the climb begins in it): a crossfade over the dark, then the white of the light over both */
  if (flood > 0.12) room(c2, 'dash', W, H, dx, { alpha: smooth(flood, 0.12, 0.85) });
  /* the soft glow that keeps the runners readable: a warm pool of light on and around them, drawn under them */
  st.push(0.3, () => glow(c2, W, H, P, S.n, 1));
  if (flood > 0.01) st.push(0.4, () => veil(c2, W, H, c('room.daylight'), flood * 0.9));
  return st;
}
function glow(c2, W, H, P, n, a){
  const w = (1.9 + 0.75 * n) * P.rp, h = 1.9 * P.rp, x = P.cx, y = syP(P, 0.9, 1);
  const sp = A.glowSprite(W, H); if (!sp) return;
  c2.globalAlpha = a * 0.8; c2.drawImage(sp, x - w, y - h, 2 * w, 2 * h); c2.globalAlpha = 1;
}

/* ======================================================================== the books: the climb */
/* the camera's rise at world distance z: the books' height under the runners (the climb is eased: each step up takes 0.9 RH before its riser) */
export const climbLift = (z) => { let h = 0; for (let j = 0; j < STAIRS.n; j++) h += STAIRS.rise * smooth(z, STAIRS.first + j * STAIRS.depth - 0.9, STAIRS.first + j * STAIRS.depth); return h; };
const TOP_H = STAIRS.n * STAIRS.rise;
export function stageClimb(c2, W, H, S){
  const dx = dxFor(S.n, W), z = S.z, L = climbLift(z), f = L / TOP_H, tau = S.tau, u = S.u;
  const P = camera(W, H, { hz: lerp(0.5, SHELF_CAM.hz, f), dx }), st = newStage(c2, P, W, H);
  /* the floor-level room slides down and fades into the shelf-top's as the camera rises */
  const fl = smooth(f, 0.05, 0.9);
  room(c2, 'dash', W, H, dx, { dy: fl * 0.36 * H });
  if (fl > 0.004) room(c2, 'shelf', W, H, dx, { dy: -(1 - fl) * 0.32 * H, alpha: fl });
  A.probe('room copy');
  /* the books: twelve steps, the nearest last */
  const { n, depth, rise, first, hw } = STAIRS, rp = P.rp;
  const X = (x, k) => sxP(P, x, k), Y = (y, k) => syP(P, y, k);
  const steps = [];
  for (let j = n - 1; j >= 0; j--){
    const rel = first + j * depth - z; if (rel + depth < -3 || rel > 62) continue;
    const top = (j + 1) * rise - L, bot = j * rise - L, col = c(A.COLS[(j * 3 + 1) % 7]), a = 1 - smooth(rel, 50, 60);
    steps.push({ j, rel, top, bot, col, a });
  }
  for (const s of steps){
    const { rel, top, bot, col, a } = s; if (rel < -2.4) { /* the riser is behind us; only the tread */ }
    c2.globalAlpha = a;
    /* the tread: the book's cover, lit; a darker rim and a lighter board inside; the shade where the next riser stands */
    c2.fillStyle = A.shaded(col); c2.beginPath(); addPoly(c2, floorQuad(P, -hw, hw, rel, rel + depth, top)); c2.fill();
    c2.fillStyle = col; c2.beginPath(); addPoly(c2, floorQuad(P, -hw + 0.3, hw - 0.3, rel + 0.1, rel + depth - 0.1, top)); c2.fill();
    c2.fillStyle = ha(c('earth.snow'), 0.2); c2.beginPath(); addPoly(c2, floorQuad(P, -hw + 0.3, hw - 0.3, rel + 0.1, rel + 0.7, top)); c2.fill();
    c2.fillStyle = ha(c('shade.shadow'), 0.22); c2.beginPath(); addPoly(c2, floorQuad(P, -hw, hw, rel + depth - 0.5, rel + depth, top)); c2.fill();
    if (rel > -2.4){
      /* the riser: the book's spine, a band of cream pages' edge at the bottom, two ornament rings, a label */
      const k = P.k(rel), x0 = X(-hw, k), x1 = X(hw, k), yt = Y(top, k), yb = Y(bot, k), hh = yb - yt;
      c2.fillStyle = col; c2.fillRect(x0, yt, x1 - x0, hh);
      const lg = c2.createLinearGradient(x0, 0, x1, 0); lg.addColorStop(0, ha(c('earth.snow'), 0.28)); lg.addColorStop(0.5, ha(c('earth.snow'), 0)); lg.addColorStop(1, ha(c('shade.shadow'), 0.3)); c2.fillStyle = lg; c2.fillRect(x0, yt, x1 - x0, hh);
      c2.fillStyle = c('toy.cream'); c2.fillRect(x0, yt + hh * 0.08, x1 - x0, hh * 0.07); c2.fillRect(x0, yb - hh * 0.15, x1 - x0, hh * 0.07);
      const lw = (x1 - x0) * 0.3; c2.fillStyle = c('toy.cream'); c2.fillRect((x0 + x1) / 2 - lw / 2, yt + hh * 0.3, lw, hh * 0.4); c2.fillStyle = A.shaded(col); c2.fillRect((x0 + x1) / 2 - lw * 0.42, yt + hh * 0.42, lw * 0.84, hh * 0.05); c2.fillRect((x0 + x1) / 2 - lw * 0.42, yt + hh * 0.52, lw * 0.6, hh * 0.05);
      c2.fillStyle = ha(c('shade.shadow'), 0.16); c2.fillRect(x0, yb - hh * 0.05, x1 - x0, hh * 0.05);
    }
    c2.globalAlpha = 1;
  }
  A.probe('books');
  /* the light of the bed's end still floods the first moment, then clears */
  const clear = 1 - smooth(u, 0, 1.3); if (clear > 0.01) st.push(0.4, () => veil(c2, W, H, c('room.daylight'), clear * 0.9));
  void tau;
  return st;
}

/* ======================================================================== along the top of the shelf, and the slide down the blanket */
/* the slide: seconds 0.5 .. 3.7 the camera comes down, eased */
export const slideF = (u) => smooth(u, 0.5, 3.7);
export function stageShelf(c2, W, H, id, S){
  const dx = dxFor(S.n, W), z = S.z, u = S.u, slide = id === 'slide';
  const f = slide ? slideF(u) : 0, g2 = slide ? smooth(u, 2.4, 3.8) : 0;
  const P = camera(W, H, { hz: lerp(SHELF_CAM.hz, 0.45, f), feet: lerp(A.FEET, 0.83, f), up: 0.6 * f, dx }), st = newStage(c2, P, W, H);
  const Pb = camera(W, H, { ...SHELF_CAM, up: BELOW_UP, dx });
  /* backdrops: the shelf-top room moves up out of view as the camera comes down; the train's room comes up from below */
  room(c2, 'shelf', W, H, dx, { dy: -f * 0.3 * H });
  if (g2 > 0.004) room(c2, 'train', W, H, dx, { dy: (1 - g2) * 0.22 * H, alpha: g2 });
  A.probe('room copy');
  if (!slide || f < 0.5){
    /* the room far below: the rug's faint stripes and toys sliding slowly toward us */
    A.rugStripes(c2, Pb, z * 0.4); A.probe('rug stripes');
    const ls = [['tower', -22, 0], ['teddy', 14, 12], ['dollhouse', -14, 24], ['toybox', 20, 34], ['horse', -20, 44], ['ballpit', 17, 54], ['top', -8, 6]];
    const LAPB = 64, below = [];
    for (const [name, X, S0] of ls){ const Zb = 70 - (((S0 * 1.7 + z * 0.4) % LAPB) + LAPB) % LAPB; if (Zb < 18 || Zb > 66) continue; below.push([Zb, name, X]); }
    below.sort((a, b) => b[0] - a[0]);
    for (const [Zb, name, X] of below) put(c2, Pb, name, X, Zb, { s: 0.7, haze: 1.4, alpha: (1 - 0.7 * f) * (1 - smooth(Zb, 58, 66)) });
    A.probe('toys below');
  }
  plank(c2, P, z, slide ? 1 - f * 0.0 : 1, slide, S);
  A.probe('plank');
  scenery(st, c2, P, SCENERY.shelf, z, { alpha: slide ? 1 - smooth(u, 0.2, 1.6) : 1 });
  if (slide) blanket(c2, P, z, f, g2, W, H);
  if (g2 > 0.01){
    /* the train waits at the bottom: its track and wagon come up out of the floor as we land */
    const pics = wagonPics(W, H, dx), yo = Math.round((1 - g2) * (1 - g2) * 0.5 * H);
    st.push(30, () => trainTrack(c2, P, 0, 0, g2));
    if (pics.back) st.push(3.3, () => c2.drawImage(pics.back, 0, pics.yb + yo));
    if (pics.front) st.push(-4, () => c2.drawImage(pics.front, 0, pics.yf + yo));
  }
  return st;
}
/* the plank: a row of books lying along the way, side by side; the slots between them (the gaps) show the dark far below */
function plank(c2, P, z, a, slide, S){
  const hw = SHELF.hw, ZN = -3, ZF = 70, len = 3.0;
  c2.globalAlpha = a;
  /* the base: the board's wood */
  const zEnd = SHELF.len - z;
  const colour = new Map();
  for (let b = Math.floor((z - 4) / len); b * len - z < Math.min(ZF, zEnd); b++){
    const z0 = b * len - z, z1 = z0 + len - 0.12; if (z1 < ZN) continue;
    const nm = A.COLS[(b * 3 + 2) % 7]; if (!colour.has(nm)) colour.set(nm, new Path2D());
    addPoly(colour.get(nm), floorQuad(P, -hw, hw, Math.max(ZN, z0), Math.min(z1, zEnd)));
  }
  for (const [nm, path] of colour){ c2.fillStyle = mix(c(nm), c('room.woodLight'), 0.5); c2.fill(path); }
  const pages = new Path2D(), edge = new Path2D();
  for (let b = Math.floor((z - 4) / len); b * len - z < Math.min(ZF, zEnd); b++){
    const z0 = b * len - z; if (z0 + len < ZN) continue;
    addPoly(pages, floorQuad(P, -hw + 0.5, hw - 0.5, Math.max(ZN, z0 + 0.45), Math.max(ZN, Math.min(z0 + len - 0.57, zEnd)))); addPoly(edge, floorQuad(P, -hw, hw, Math.max(ZN, z0 + len - 0.5), Math.max(ZN, Math.min(z0 + len - 0.12, zEnd))));
  }
  c2.fillStyle = mix(c('toy.cream'), c('room.woodLight'), 0.12); c2.fill(pages); c2.fillStyle = ha(c('shade.shadow'), 0.2); c2.fill(edge);
  /* the window's light lying on the books in bright patches, sliding along */
  c2.fillStyle = ha(c('sky.sun'), 0.2); c2.beginPath();
  const per = 26, ph = ((z % per) + per) % per;
  for (let Zs = -ph; Zs < ZF; Zs += per){ const q = floorQuad(P, -hw, hw, Math.max(ZN, Zs + 3), Math.max(ZN, Zs + 11)); if (Zs + 11 < ZN) continue; addPoly(c2, [[q[0][0] + 80, q[0][1]], [q[1][0] + 160, q[1][1]], q[2], q[3]]); }
  c2.fill();
  /* the gaps: dark slots across the board, their far wall (the next book's face) going down into the dark */
  for (const gp of GAPS){
    const rel = gp - z; if (rel < -3 - SHELF.gapLen || rel > ZF) continue;
    const z0 = rel - SHELF.gapLen / 2, z1 = rel + SHELF.gapLen / 2;
    c2.fillStyle = mix(c('room.under'), c('room.slatDeep'), 0.3); c2.beginPath(); addPoly(c2, floorQuad(P, -hw, hw, z0, z1)); c2.fill();
    const kf = P.k(Math.max(-3, z1)), xa = sxP(P, -hw, kf), xb = sxP(P, hw, kf), ya = syP(P, 0, kf), yb = syP(P, -2.4, kf);
    const gr = c2.createLinearGradient(0, ya, 0, yb); gr.addColorStop(0, ha(c('toy.cream'), 0.85)); gr.addColorStop(0.18, ha(c('toy.red'), 0.9)); gr.addColorStop(1, ha(c('room.under'), 1)); c2.fillStyle = gr; c2.fillRect(xa, ya, xb - xa, yb - ya);
  }
  /* the plank's end, where the blanket begins (the slide) */
  c2.globalAlpha = 1;
}
const GAPS = TOP_GAPS.map(g => g.z);
export const SHELF_GAPS = GAPS;
/* the blanket slide: a long quilt sloping away from the plank's end, in stripes that run toward us fast; it flattens onto the floor where the train waits */
function blanket(c2, P, z, f, g2, W, H){
  const hw = 6.6, b0 = SHELF.len - z, per = 2.4;
  const cols = ['toy.blue', 'toy.cream', 'toy.yellow', 'toy.cream'];
  c2.globalAlpha = 1 - g2 * 0.9;
  /* the quilt, band by band: nearest edge at the plank's end */
  const bands = cols.map(() => new Path2D());
  for (let j = Math.max(0, Math.floor((-3 - b0) / per)); ; j++){ const zz0 = b0 + j * per, zz1 = zz0 + per; if (zz0 > 70) break; addPoly(bands[j % 4], floorQuad(P, -hw, hw, Math.max(zz0, -3), Math.max(zz1, -3))); }
  cols.forEach((nm, i) => { c2.fillStyle = c(nm); c2.fill(bands[i]); });
  /* the pom-poms along the quilt and the folds' shade at the sides */
  c2.fillStyle = ha(c('toy.red'), 0.8); c2.beginPath();
  for (let j = Math.max(0, Math.floor((-3 - b0) / per)); ; j++){ const zz = b0 + j * per + per / 2; if (zz > 60) break; if (zz < -2.5) continue; const k = P.k(zz), r = 0.17 * P.rp * k, y = syP(P, 0, k); for (const X of [-3.4, 3.4]){ const x = sxP(P, X, k); c2.moveTo(x + r, y); c2.arc(x, y, r, 0, TAU); } }
  c2.fill();
  c2.fillStyle = ha(c('shade.shadow'), 0.25); c2.beginPath(); addPoly(c2, floorQuad(P, hw - 0.9, hw, Math.max(b0, -3), 70)); addPoly(c2, floorQuad(P, -hw, -hw + 0.9, Math.max(b0, -3), 70)); c2.fill();
  /* the lip where the blanket leaves the plank: a rounded fold */
  if (b0 > -3 && b0 < 60){ const q = floorQuad(P, -hw, hw, b0 - 0.4, b0 + 0.3); c2.fillStyle = c('toy.cream'); c2.beginPath(); addPoly(c2, q); c2.fill(); c2.fillStyle = ha(c('shade.shadow'), 0.25); c2.fillRect(q[0][0], q[0][1] - 1, q[1][0] - q[0][0], 2); }
  /* speed: pale streaks flying past, more as the camera drops */
  if (f > 0.05){ c2.strokeStyle = ha(c('earth.snow'), 0.55 * f); c2.lineWidth = 3; c2.lineCap = 'round'; c2.beginPath();
    for (let i = 0; i < 16; i++){ const a = (i / 16) * TAU + 0.4, r0 = 0.28 * W + ((i * 53) % 7) * 18, r1 = r0 + 90 + ((i * 31) % 5) * 22, cx = P.cx, cy = P.hz + 0.25 * H; c2.moveTo(cx + Math.cos(a) * r0 * 1.2, cy + Math.sin(a) * r0 * 0.7); c2.lineTo(cx + Math.cos(a) * r1 * 1.2, cy + Math.sin(a) * r1 * 0.7); } c2.stroke(); }
  c2.globalAlpha = 1; void H;
}
/* the swinging mobile of hanging stars over the shelf: 7 stars at different heights on strings; draw(t) */
export function drawMobile(c2, P, rel, t, alpha = 1){
  if (rel < -2.6 || rel > 70) return;
  const Zp = A.passZ(rel), k = P.k(Zp); if (!(k > 0)) return;
  c2.globalAlpha = alpha; c2.strokeStyle = ha(c('room.woodDeep'), 0.85); c2.lineWidth = Math.max(1.5, P.rp * k * 0.03); c2.lineCap = 'round'; c2.beginPath();
  const xs = [-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8];
  xs.forEach((X, i) => { const sw = Math.sin(t * 1.7 + i * 0.9) * 0.28, y = 0.95 + 0.25 * ((i * 5) % 3), x = sxP(P, X + sw, k); c2.moveTo(sxP(P, X, k), syP(P, 9, k)); c2.lineTo(x, syP(P, y + 0.6, k)); });
  c2.stroke(); c2.globalAlpha = 1;
  xs.forEach((X, i) => { const sw = Math.sin(t * 1.7 + i * 0.9) * 0.28, y = 0.95 + 0.25 * ((i * 5) % 3); put(c2, P, 'mstar' + (i % 3), X + sw, Zp, { y, s: 1.3, alpha, haze: 0.5 }); });
}

/* ======================================================================== the toy train ride */
const OFF_A = 3.4, OFF_W = TAU / 120;
const off = (s) => OFF_A * Math.sin(s * OFF_W), offD = (s) => OFF_A * OFF_W * Math.cos(s * OFF_W);
/* where the track is across the way at depth Z ahead, when the train is at world distance s: the curve of the track relative to the train's own heading */
export const trackLat = (s, Z) => off(s + Z) - off(s) - offD(s) * Z;
export const trackPan = (s) => -offD(s) * 600;                           /* the far wall swings with the train's heading (pixels) */
function trainTrack(c2, P, s, ph0, a = 1){
  const per = 1.2, ph = (((s + ph0) % per) + per) % per, wood = c('room.woodDark');
  const lat = (Z) => trackLat(s, Z);
  c2.globalAlpha = a;
  c2.fillStyle = ha(c('shade.shadow'), 0.25); c2.beginPath();
  for (let Zz = 60; Zz > -2; Zz -= 2){ const k = P.k(Zz), x = sxP(P, lat(Zz), k); if (Zz === 60) c2.moveTo(x - 1.9 * P.rp * k, syP(P, 0, k)); else c2.lineTo(x - 1.9 * P.rp * k, syP(P, 0, k)); }
  for (let Zz = -2; Zz <= 60; Zz += 2){ const k = P.k(Zz); c2.lineTo(sxP(P, lat(Zz), k) + 2.1 * P.rp * k, syP(P, 0, k)); }
  c2.closePath(); c2.fill();
  const sleepers = new Path2D(), fronts = new Path2D();
  for (let Zz = -1.5 - ph; Zz < 60; Zz += per){
    const za = Zz - 0.27, zb = Zz + 0.27, ka = P.k(za), kb = P.k(zb), xc = lat(Zz), hw = 1.55, ya = syP(P, 0.18, ka), yb = syP(P, 0.18, kb), yf = syP(P, 0, ka);
    sleepers.moveTo(sxP(P, xc - hw, ka), ya); sleepers.lineTo(sxP(P, xc + hw, ka), ya); sleepers.lineTo(sxP(P, xc + hw, kb), yb); sleepers.lineTo(sxP(P, xc - hw, kb), yb); sleepers.closePath();
    fronts.moveTo(sxP(P, xc - hw, ka), ya); fronts.lineTo(sxP(P, xc + hw, ka), ya); fronts.lineTo(sxP(P, xc + hw, ka), yf); fronts.lineTo(sxP(P, xc - hw, ka), yf); fronts.closePath();
  }
  c2.fillStyle = A.shaded(wood); c2.fill(fronts); c2.fillStyle = wood; c2.fill(sleepers); c2.fillStyle = ha(c('earth.snow'), 0.12); c2.fill(sleepers);
  for (const side of [-1, 1]){
    const ribbon = (hgt, wdt, hex) => { c2.fillStyle = hex; c2.beginPath(); for (let Zz = 60; Zz >= -2; Zz -= 1.5){ const k = P.k(Zz); c2.lineTo(sxP(P, lat(Zz) + side * 1.0 - wdt, k), syP(P, hgt, k)); } for (let Zz = -2; Zz <= 60; Zz += 1.5){ const k = P.k(Zz); c2.lineTo(sxP(P, lat(Zz) + side * 1.0 + wdt, k), syP(P, hgt, k)); } c2.closePath(); c2.fill(); };
    ribbon(0.3, 0.1, c('toy.steel')); ribbon(0.3, 0.035, ha(c('earth.snow'), 0.45));
  }
  c2.globalAlpha = 1;
}
/* the wagon and what is ahead: baked once as two pictures (what is behind the riders, what is in front), exactly the size of the screen */
/* (each picture holds only the rows the wagon is in: the bottom 45% and the bottom 20% of the screen; y0 is the row it starts at) */
export function wagonPics(W, H, dx){
  const P = trainCam(W, H, dx), key = `pr|wagon|${W}x${H}|${dx}`, yb = Math.floor(H * 0.52), yf = Math.floor(H * 0.78);
  const mk = (part, y0) => A.spritePic(key + '|' + part, W, H - y0, (g) => { g.translate(0, -y0); paintWagon(g, P, part); });
  return { back: mk('back', yb), front: mk('front', yf), yb, yf };
}
const WG = { hw: 2.35, zr: -1.5, zf: 3.2, yFloor: 0.6, hWall: 1.15, hRear: 0.95 };
function paintWagon(g, P, part){
  const Q = { g, u: 1, grain: null }, { hw, zr, zf, yFloor, hWall, hRear } = WG, wood = c('toy.yellow'), red = c('toy.red'), kr = P.k(zr), kf = P.k(zf);
  const bbox = (pts) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };
  const q = (pts, hex, o) => { const p = new Path2D(); addPoly(p, pts); A.fill(Q, [p, bbox(pts)], hex, o); };
  const X = (x, k) => sxP(P, x, k), Y = (y, k) => syP(P, y, k);
  if (part === 'back'){
    /* the wagon's floor (planks) and the two side walls' insides, the far wall's inside, its top rim */
    q([[X(-hw, kr), Y(yFloor, kr)], [X(hw, kr), Y(yFloor, kr)], [X(hw, kf), Y(yFloor, kf)], [X(-hw, kf), Y(yFloor, kf)]], c('room.woodLight'), { dir: 'v', gloss: 0.3 });
    g.save(); g.beginPath(); addPoly(g, [[X(-hw, kr), Y(yFloor, kr)], [X(hw, kr), Y(yFloor, kr)], [X(hw, kf), Y(yFloor, kf)], [X(-hw, kf), Y(yFloor, kf)]]); g.clip();
    for (let i = -5; i <= 5; i++){ g.fillStyle = ha(c('room.woodDeep'), 0.28); g.beginPath(); g.moveTo(X(i * 0.55, kr), Y(yFloor, kr)); g.lineTo(X(i * 0.55 + 0.04, kr), Y(yFloor, kr)); g.lineTo(X(i * 0.55 * 0.9 + 0.03, kf), Y(yFloor, kf)); g.lineTo(X(i * 0.55 * 0.9, kf), Y(yFloor, kf)); g.fill(); }
    g.restore();
    q([[X(hw, kf), Y(yFloor, kf)], [X(hw, kf), Y(hWall, kf)], [X(hw, kr), Y(hWall, kr)], [X(hw, kr), Y(yFloor, kr)]], A.shaded(wood), { gloss: 0.2 });
    q([[X(-hw, kf), Y(yFloor, kf)], [X(-hw, kf), Y(hWall, kf)], [X(-hw, kr), Y(hWall, kr)], [X(-hw, kr), Y(yFloor, kr)]], wood, { gloss: 0.5 });
    q([[X(-hw, kf), Y(yFloor, kf)], [X(hw, kf), Y(yFloor, kf)], [X(hw, kf), Y(hWall, kf)], [X(-hw, kf), Y(hWall, kf)]], mix(wood, c('earth.snow'), 0.12), { gloss: 0.5 });
    for (const sx of [-1, 1]) q([[X(sx * hw, kr), Y(hWall, kr)], [X(sx * (hw + 0.45), kr), Y(hWall, kr)], [X(sx * (hw + 0.45), kf), Y(hWall, kf)], [X(sx * hw, kf), Y(hWall, kf)]], red, { gloss: 1 });
    q([[X(-hw - 0.45, kf), Y(hWall, kf)], [X(hw + 0.45, kf), Y(hWall, kf)], [X(hw + 0.45, kf), Y(hWall + 0.4, kf)], [X(-hw - 0.45, kf), Y(hWall + 0.4, kf)]], red, { gloss: 1 });
  } else {
    /* the rear wall, near us: its face, a rim along its top, and a bumper below */
    const face = [[X(-hw - 0.45, kr), Y(hRear, kr)], [X(hw + 0.45, kr), Y(hRear, kr)], [X(hw + 0.45, kr), Y(-1, kr)], [X(-hw - 0.45, kr), Y(-1, kr)]];
    q(face, wood, { dir: 'v', gloss: 0 });
    g.save(); g.beginPath(); addPoly(g, face); g.clip();
    for (let i = -4; i <= 4; i++){ g.fillStyle = ha(c('room.woodDeep'), 0.3); g.fillRect(X(i * 0.7 - 0.02, kr), Y(hRear, kr), 0.04 * P.rp * kr * 2, 3 * P.rp * kr); }
    g.font = `700 ${Math.round(0.2 * P.rp * kr)}px Fredoka, Outfit, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c('toy.cream'); g.fillText('TINY EXPRESS', X(0, kr), Y(0.45, kr));
    g.restore();
    q([[X(-hw - 0.45, kr), Y(hRear + 0.02, kr)], [X(hw + 0.45, kr), Y(hRear + 0.02, kr)], [X(hw + 0.45, kr), Y(hRear - 0.2, kr)], [X(-hw - 0.45, kr), Y(hRear - 0.2, kr)]], red, { gloss: 1 });
  }
}
/* the train ride: the room slides past (the far wall pans with the track's curve, the toys beside the track slide by, nearer ones faster), the track curves gently, the engine ahead sways on the
   curve; the wagon is ours. S.turbo (0..1) speeds the floor up and puffs steam. S.out (0..1): the ride ends, the wagon sinks and the riders hop out onto the rug. */
export function stageTrain(c2, W, H, S){
  const dx = dxFor(S.n, W), out = S.out || 0, s = S.z + (S.extra || 0), t = S.t;
  const P = trainCam(W, H, dx, out > 0 ? { hz: lerp(0.45, 0.5, out), feet: lerp(0.83, A.FEET, out), up: 0.6 * (1 - out) } : {}), st = newStage(c2, P, W, H);
  const pan = clamp(trackPan(s), -TRAIN_PAD + 2, TRAIN_PAD - 2);
  room(c2, 'train', W, H, dx, { pan });
  if (out > 0.004) room(c2, 'dash', W, H, dx, { alpha: smooth(out, 0, 1) });
  A.probe('room copy');
  const lat = (Z) => trackLat(s, Z), vis = 1 - out;
  if (out < 0.4) trainTrack(c2, P, s, 0, 1);
  A.probe('track');
  if (out < 0.4) scenery(st, c2, P, SCENERY.train, s, { lat });
  if (out > 0.45){ const a = smooth(out, 0.45, 1); for (const [name, X, S0, o] of SCENERY.floor2){ if (S0 > 60) break; st.push(S0, () => put(c2, P, name, X, S0, { ...(o || {}), alpha: a })); } }
  /* the engine ahead on the curve, its chimney puffing */
  if (out < 0.4) st.push(12.6, () => {
    put(c2, P, 'engineback', lat(12.5), 12.5, { haze: 0.4 });
    const k = P.k(12.5), x0 = sxP(P, lat(12.5), k), y0 = syP(P, 4.6, k);
    for (let i = 0; i < 4; i++){ const a = (((t * 0.7 + i / 4) % 1) + 1) % 1, r = (0.35 + 0.9 * a) * P.rp * k, x = x0 + (0.2 + a * 1.2) * P.rp * k, y = y0 - a * 2.6 * P.rp * k; c2.globalAlpha = 0.7 * (1 - a); c2.fillStyle = c('earth.snow'); c2.beginPath(); c2.arc(x, y, r, 0, TAU); c2.fill(); }
    c2.globalAlpha = 1;
  });
  const pics = wagonPics(W, H, dx), bob = wagonBob(t, out, H);
  if (pics.back && bob < H) st.push(3.3, () => c2.drawImage(pics.back, 0, pics.yb + bob));
  if (pics.front && bob < H) st.push(-4, () => c2.drawImage(pics.front, 0, pics.yf + bob));
  /* the whistle: steam over the wagon and speed streaks at the sides */
  const tb = S.turbo || 0;
  if (tb > 0.02) st.after(() => streaks(c2, W, H, P, tb, t));
  return st;
}
/* the wagon's height bob, for the riders (they ride with it) */
export const wagonBob = (t, out = 0, H = 1080) => Math.round(Math.sin(t * 2.2) * 2.5 + out * out * 0.62 * H);
/* speed streaks flying out from the middle, and a puff of steam from the whistle */
export function streaks(c2, W, H, P, amount, t){
  c2.save(); c2.lineCap = 'round'; c2.strokeStyle = ha(c('earth.snow'), 0.55 * amount); c2.lineWidth = 4; c2.beginPath();
  const cx = P.cx, cy = P.hz + 0.12 * H;
  for (let i = 0; i < 26; i++){ const a = (i / 26) * TAU + 0.2, ph = ((t * 2.4 + i * 0.37) % 1 + 1) % 1, r0 = (0.18 + 0.7 * ph) * W * 0.5, r1 = r0 + (0.05 + 0.22 * ph) * W * 0.5; c2.moveTo(cx + Math.cos(a) * r0 * 1.15, cy + Math.sin(a) * r0 * 0.62); c2.lineTo(cx + Math.cos(a) * r1 * 1.15, cy + Math.sin(a) * r1 * 0.62); }
  c2.stroke();
  /* steam rolling back from the engine's whistle, over the top corners */
  for (let i = 0; i < 6; i++){ const ph = ((t * 1.3 + i / 6) % 1 + 1) % 1, x = P.cx + (i - 2.5) * 0.13 * W + ph * 80, y = 0.2 * H - ph * 0.12 * H, r = (0.05 + 0.07 * ph) * W; c2.globalAlpha = 0.55 * amount * (1 - ph); c2.fillStyle = c('earth.snow'); c2.beginPath(); c2.arc(x, y, r, 0, TAU); c2.fill(); }
  c2.restore();
}

/* ======================================================================== warming (the game does a few each frame during the start) */
/* the toys a zone shows (its world's scenery in view, and what the moments and set pieces add), so they can be painted just before the zone: the sprite cache is smaller than all of them together */
const EXTRA_TOYS = {
  start: ['crayonbox'], rug: ['crayon1', 'candy0', 'candy1', 'candy2', 'lolly', 'gumdrop', 'star', 'train'], bridge: ['bridge', 'train', 'col5', 'col8', 'col9', 'col6', 'col7', 'col11'],
  city: ['stack', 'fallen', 'star', 'fringe'], bed: ['dust', 'sock', 'fringe', 'slat', 'star', 'exit'], climb: [],
  shelf: ['piggy', 'globe', 'clock', 'mstar0', 'mstar1', 'mstar2', 'star', 'tower', 'teddy', 'dollhouse', 'toybox', 'horse', 'ballpit', 'top'], slide: [], train: ['engineback', 'star'],
  dash: ['candy0', 'candy1', 'candy2', 'lolly', 'gumdrop', 'star', 'boxback', 'boxfront'], finish: ['boxback', 'boxfront']
};
export function zoneToys(id){
  const z = zone(id), names = new Set(EXTRA_TOYS[id] || []);
  for (const [k, , S] of SCENERY[z.world] || []) if (S >= z.base - 2 && S <= z.base + z.dist + 62) names.add(k);
  return [...names];
}
/* what to paint before a zone: its toys (and their twins), and the wagon and the glow where they are used */
export function zoneWarm(id, W, H, n){
  const dx = dxFor(n, W), list = zoneToys(id).map(name => () => A.warmToy(name));
  if (id === 'slide' || id === 'train') list.push(() => wagonPics(W, H, dx));
  if (id === 'bed') list.push(() => A.glowSprite());
  if (id === 'rug' || id === 'dash') list.push(() => A.warmBall());
  return list;
}
/* the rooms: painted once, in the first seconds (they are not in the sprite cache, they are kept) */
export function roomsWarm(W, H, n){
  const dx = dxFor(n, W);
  return ['rug', 'dash', 'city', 'bed', 'shelf', 'train'].map(k => () => roomPic(k, W, H, dx));
}
void zone;
