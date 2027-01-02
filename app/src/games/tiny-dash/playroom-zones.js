/* The playroom's zones, drawn FLAT (toolbox/playroom.js has the toolkit, the rules and the toys, tiny-dash-route.js says where everything is). `stage(c, W, H, zoneId, S)` paints a zone's world under the runners and
   hands back { P, items, run(c) }: P is the camera (use it to lay the moments and the runners over the world), `items` a list of { z, draw } to add to (z = how far ahead, nearer is drawn later),
   and run(c) sorts them and draws them, then the zone's overlays. The game (tiny-dash.js) adds the moments and the runners between.

   S = { n (runners), t (the clock), tau (the world's clock: t, a little behind), z (how far the zone's world has gone, RH), u (seconds into the zone), turbo (0..1), extra (a visual-only extra distance of
   the train's turbo) }.

   Continuous, no hard cuts and no full-screen crossfades (a crossfade is the dearest frame there is): one floor world carries start, rug, bridge and city; at the end of the bridge the train ride's room wipes
   in from the right as the riders hop into the wagon, and at its end the floor's room (with the city's wall) wipes back in as they hop out; the bed's front (a blanket hem with a fringe, a bed leg on each side)
   stands at the end of the city, the dark under it is a window of the bed's room that grows till the hem goes over us; the bed's far doorway grows and its light fills the picture (a rectangle growing to the
   screen), then shrinks away as the runners grab party balloons and float up (the balloon float: one tall picture slides down, the floor's room, the bookshelf's giant face of books and toys, the shelf-top's
   room); they land on the plank, which ends in a blanket that slides down to the floor of the final dash.

   COLOUR PLANS (the palette's `zone` group; docs/tiny-dash.md): floor world sage-teal rug, cream, warm wood, dusty blue, peach (obstacles in a mix of toy colours, 0235); block city slate blue, lilac, wood (accent maroon); under the bed
   blue-violet (accent ivory); the books sage, dusty blue, sand, rose (the gaps deep blue); the train the warm room, panning.

   Cost: every room is an opaque baked picture copied 1:1 (in two pieces, wall and floor, so a wipe is a plain copy of part); toys are sprites; only the moving things are drawn live (stripes, track, slats, stairs, plank, blanket). */
import { Playroom as A } from '../../../kit/index.js';
import { aiOn, pic, drawPic } from '../../../kit/index.js';

/* Playroom (the owner, 2026-12-12: "tiny dash should be playroom 3d"; room 1's pictures, shared with Toy Works): when its pictures are here, the room's walls are
   the striped wallpaper (its painted skirting on the floor line), its windows the painted window with its curtains, its floor the wooden planks laid in the camera's
   perspective, and the bookcase in the train room the painted toy shelf. The rug runway, the furniture that carries the play and the props stay the code's own. */
export const TD_ROOM = ['wall-playroom', 'floor-playroom', 'window-playroom', 'shelf-toys'];
const roomOn = () => TD_ROOM.every(id => aiOn(id));
/* the wallpaper from x0 across w, its foot (the skirting) on the floor line wy */
function wallpaper(g, x0, w, wy){ const im = pic('wall-playroom'), th = wy * 1.02, tw = th * im.width / im.height; for (let x = x0; x < x0 + w; x += tw) g.drawImage(im, x, wy - th, tw + 1, th); }
/* the planks over the floor, in bands at their own depth (P: the room's camera; from depth z0 to z1) */
function planks(g, W, P, z0 = -3, z1 = 80){
  const im = pic('floor-playroom'), p = g.createPattern(im, 'repeat'); if (!p || !p.setTransform || typeof DOMMatrix === 'undefined') return false;
  const cx = sxP(P, 0, P.k(z0 + 1)) - (sxP(P, 1, P.k(z0 + 1)) - sxP(P, 0, P.k(z0 + 1))) * 0;
  for (let z = z0; z < z1; z += Math.max(0.25, (z - z0) * 0.04)){
    const dz = Math.max(0.25, (z - z0) * 0.04), ka = P.k(z), kb = P.k(z + dz), ya = syP(P, 0, ka), yb = syP(P, 0, kb), xa = sxP(P, 0, ka), px = sxP(P, 1, ka) - xa;
    if (!(ya > yb)) continue;
    const TILE = 4;      /* (one picture of planks covers 4 units across and 4 deep) */
    p.setTransform(new DOMMatrix().translate(xa, ya).scale(px * TILE / im.width, -(ya - yb) / (dz * im.height / TILE)).translate(0, -z * im.height / TILE));
    g.fillStyle = p; g.fillRect(0, yb - 1, W, ya - yb + 2);
  }
  void cx; return true;
}
import { ZONES, SCENERY, BOX0, BRIDGE, BED, SHELF, BOX, TRACK_S, TOP_GAPS, CITY0 } from './route.js';

const { c, ha, smooth, clamp, lerp, put, putXY, camera, sxP, syP, floorQuad, addPoly, TAU, probe, obj, RR, EL, PG, CEIL, TUNNEL } = A;
const zone = (id) => ZONES.find(z => z.id === id);
/* four runners: the whole picture's middle moves this far to the right (at 1920 wide) so Cubo's card in the corner stays clear of the leftmost runner's legs */
export const DX4 = 70;
export const dxFor = (n, W = 1920) => n >= 4 ? DX4 * W / 1920 : 0;

/* ---------- the baked rooms ---------- */
const wallYOf = (P, up = 0) => P.hz + (P.cam + up) * P.rp * P.k(70);
const rowsOf = (W, H, dx, over = {}) => { const P = camera(W, H, { dx, ...over }); return { P, wy: Math.round(wallYOf(P)) }; };
const key = (kind, W, H, dx) => `flat|${kind}|${W}x${H}|${dx}${roomOn() ? '|room' : ''}`;
const FW = (g, W, y0, y1, a, hex) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, ha(hex, 0)); gr.addColorStop(0.4, ha(hex, a)); gr.addColorStop(1, ha(hex, 0)); g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0); };
/* the one band of haze (the farthest layer): the wall's foot melts into the floor's far edge, lightly. It crosses the join of a wall piece and a floor piece, so each paints its own rows of it */
const haze = (g, W, wy, hex) => FW(g, W, wy - 70, wy + 130, 0.55, hex);

/* the window (a flat pale pane, a cream cross, a sill), its curtains and rod, and a string of bunting: the warmth of the rug race. mirror puts the window on the right (the final dash looks back across the room) */
function paintRugWall(g, W, wy, mirror){
  const Q = { g }, ww = 440, wh = 300, wx = mirror ? W - 130 - ww : 130, wyy = 170, fr = c('zone.cream');
  if (roomOn()){ wallpaper(g, 0, W, wy); drawPic(g, 'window-playroom', wx + ww / 2, wyy + wh / 2 + 10, wh * 1.45); paintBunting(g, W, mirror); haze(g, W, wy, c('zone.rugWallLow')); return; }
  const gr = g.createLinearGradient(0, 0, 0, wy); gr.addColorStop(0, c('zone.rugWall')); gr.addColorStop(1, c('zone.rugWallLow')); g.fillStyle = gr; g.fillRect(0, 0, W, wy);
  g.fillStyle = c('zone.rugSky'); g.fillRect(wx, wyy, ww, wh);
  g.fillStyle = fr; g.fillRect(wx - 14, wyy - 14, ww + 28, 14); g.fillRect(wx - 14, wyy + wh, ww + 28, 16); g.fillRect(wx - 14, wyy - 14, 14, wh + 30); g.fillRect(wx + ww, wyy - 14, 14, wh + 30); g.fillRect(wx + ww / 2 - 7, wyy, 14, wh); g.fillRect(wx, wyy + wh / 2 - 7, ww, 14);
  g.fillStyle = c('zone.rugSky', 'light'); g.beginPath(); g.moveTo(wx + 40, wyy + wh - 20); g.lineTo(wx + 40 + 90, wyy + 20); g.lineTo(wx + 40 + 150, wyy + 20); g.lineTo(wx + 40 + 60, wyy + wh - 20); g.closePath(); g.fill();      /* one soft shaft of light on the pane */
  /* the curtains: a flat drape each side, tied back, on a rod */
  g.fillStyle = c('zone.rugBoard'); g.fillRect(wx - 110, wyy - 58, ww + 220, 12);
  const drape = (x0, dir) => PG([[x0, wyy - 52], [x0 + dir * 118, wyy - 52], [x0 + dir * 92, wyy + wh * 0.5], [x0 + dir * 112, wyy + wh + 46], [x0, wyy + wh + 46]]);
  obj(Q, drape(wx - 6, -1), 'zone.curtain', { d: 0.09, hi: false }); obj(Q, drape(wx + ww + 6, 1), 'zone.curtain', { d: 0.09, hi: false });
  paintBunting(g, W, mirror);
  g.fillStyle = c('zone.rugBoard'); g.fillRect(0, wy - 24, W, 24);
  haze(g, W, wy, c('zone.rugWallLow'));
}
/* bunting: a string sagging across the wall, a pennant each 46 px, in the zone's three hues and cream */
function paintBunting(g, W, mirror){
  const x0 = mirror ? 70 : 660, x1 = mirror ? W - 660 : W - 70, sag = (x) => 214 + Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 60;
  g.strokeStyle = c('zone.rugBoard'); g.lineWidth = 3; g.beginPath(); for (let x = x0; x <= x1; x += 20){ if (x > x0) g.lineTo(x, sag(x)); else g.moveTo(x, sag(x)); } g.stroke();
  const cols = ['zone.rugTealLight', 'zone.curtain', 'zone.rugGold', 'zone.cream'];
  for (let i = 0, x = x0 + 30; x < x1 - 20; i++, x += 46){
    const y = sag(x), nm = cols[i % 4];
    g.fillStyle = c(nm); g.beginPath(); g.moveTo(x - 18, y); g.lineTo(x + 18, y); g.lineTo(x, y + 46); g.closePath(); g.fill();
    g.fillStyle = c(nm, 'shade'); g.beginPath(); g.moveTo(x + 18, y); g.lineTo(x, y + 46); g.lineTo(x + 2, y + 2); g.closePath(); g.fill();
  }
}
/* the city's wall: a pale sky and far skyline silhouettes (flat, the farthest layer, pale by being far) */
function paintCityWall(g, W, wy){
  const gr = g.createLinearGradient(0, 0, 0, wy); gr.addColorStop(0, c('zone.citySky')); gr.addColorStop(1, c('zone.cityCream')); g.fillStyle = gr; g.fillRect(0, 0, W, wy);
  g.fillStyle = c('zone.cityFar');
  [[60, 110, 170], [290, 90, 240], [500, 120, 140], [750, 100, 270], [1010, 130, 190], [1270, 95, 230], [1490, 115, 150], [1750, 110, 205]].forEach(([x, w, h]) => { g.beginPath(); g.roundRect(x, wy - 20 - h, w, h + 20, 6); g.fill(); });
  g.fillStyle = c('zone.rugBoard'); g.fillRect(0, wy - 24, W, 24);
  haze(g, W, wy, c('zone.cityCream'));
}
/* the floor: warm wood fading toward the horizon (the floor's one gradient), the rug (a cream edge, a calm sage-teal field), the window's sunlight on it */
function paintFloorPiece(g, W, H, P, wy, mirror){
  g.translate(0, -wy);
  const fl = g.createLinearGradient(0, wy, 0, H); fl.addColorStop(0, c('zone.rugWoodFar')); fl.addColorStop(0.45, c('zone.rugWood')); fl.addColorStop(1, c('zone.rugWood'));
  g.fillStyle = fl; g.fillRect(0, wy, W, H - wy);
  if (roomOn()) planks(g, W, P);
  g.fillStyle = c('zone.cream'); g.beginPath(); addPoly(g, floorQuad(P, -A.RUG_X, A.RUG_X, A.RUG_START, A.RUG_END)); g.fill();
  g.fillStyle = c('zone.rugTeal'); g.beginPath(); addPoly(g, floorQuad(P, -A.RUG_X + 0.5, A.RUG_X - 0.5, A.RUG_START, A.RUG_END)); g.fill();
  /* the window's sunlight lying across the rug: its four panes, slanting away from the window's side (z: near and far edge, x: across at that depth) */
  const s = mirror ? -1 : 1, at = (u, z) => { const k = P.k(z); return [sxP(P, (-7 + u * 4.6 + (z - 4) * 0.22) * s, k), syP(P, 0, k)]; };
  g.globalAlpha = 0.6; g.fillStyle = c('zone.rugLight'); g.beginPath();
  for (const [z0, z1] of [[4, 9], [10, 21]]) for (const [u0, u1] of [[0, 0.94], [1.06, 2]]) addPoly(g, [at(u0, z0), at(u1, z0), at(u1, z1), at(u0, z1)]);
  g.fill(); g.globalAlpha = 1;
  haze(g, W, wy, c('zone.rugWallLow'));
}
/* under the bed: the dark. The bed's two skirts at the sides are the tunnel's walls, the frame's rails run along the ceiling, a doorway of daylight at the far end with its flat pool on the floor */
function paintBedRoom(g, W, H, P){
  const k0 = P.k(-3), k1 = P.k(68), X = (x, k) => sxP(P, x, k), Y = (y, k) => syP(P, y, k);
  g.fillStyle = c('zone.bedDark'); g.fillRect(0, 0, W, H);
  g.fillStyle = c('zone.bedWall');
  for (const sx of [-1, 1]){ g.beginPath(); addPoly(g, [[X(sx * TUNNEL, k0), Y(CEIL, k0)], [X(sx * TUNNEL, k1), Y(CEIL, k1)], [X(sx * TUNNEL, k1), Y(0, k1)], [X(sx * TUNNEL, k0), Y(0, k0)]]); g.fill(); }
  { const fl = g.createLinearGradient(0, Y(0, k1), 0, H); fl.addColorStop(0, c('zone.bedFloorFar')); fl.addColorStop(0.35, c('zone.bedFloor')); fl.addColorStop(1, c('zone.bedFloor')); g.fillStyle = fl; g.beginPath(); addPoly(g, floorQuad(P, -TUNNEL, TUNNEL, -3, 68)); g.fill(); }
  doorway(g, P, 68, 0);
  for (const sx of [-1, 1]){
    g.fillStyle = c('zone.bedFrame'); g.beginPath(); addPoly(g, floorQuad(P, sx * TUNNEL, sx * (TUNNEL - 1.3), -3, 68, CEIL)); g.fill();
  }
}
/* the bed's far doorway of daylight at depth Z: a warm pane (a deeper spill at its foot) and its flat pool on the floor. grow (0..1): the light fills the picture (a rectangle growing to the screen) */
function doorway(g, P, Z, grow){
  const k = P.k(Z), X = (x) => sxP(P, x, k), Y = (y) => syP(P, y, k);
  let xa = X(-TUNNEL), xb = X(TUNNEL), ya = Y(CEIL), yb = Y(0);
  g.globalAlpha = 0.42; g.fillStyle = c('zone.bedSpill'); g.beginPath(); addPoly(g, floorQuad(P, -TUNNEL * 0.5, TUNNEL * 0.5, Z - 24, Z)); g.fill(); g.globalAlpha = 1;
  if (grow > 0){ xa = lerp(xa, -4, grow); xb = lerp(xb, P.W + 4, grow); ya = lerp(ya, -4, grow); yb = lerp(yb, P.H + 4, grow); }
  g.fillStyle = c('zone.bedGlow'); g.fillRect(xa, ya, xb - xa, (yb - ya) * 0.72); g.fillStyle = c('zone.bedSpill'); g.fillRect(xa, ya + (yb - ya) * 0.72, xb - xa, (yb - ya) * 0.28);
}
/* the shelf-top: the same room seen from high up and looking down: the wall with its window, and far below a floor with the rug */
const SHELF_CAM = { hz: 0.30 }, BELOW_UP = 7;
function paintShelfRoom(g, W, H, dx){
  const { P, wy } = rowsOf(W, H, dx, { ...SHELF_CAM, up: BELOW_UP });
  g.save(); paintRugWall(g, W, wy, false); g.restore();
  g.save(); g.translate(0, wy); paintFloorPiece(g, W, H, P, wy, false); g.restore();
}
/* the train room: wider than the screen so it can pan as the track curves. Two flat layers: the far wall (a big window with its light, warm wall, the floor), and a middle layer of furniture standing on the
   floor (its own picture, panned faster: that is the parallax) */
const TRAIN_PADF = 140, TRAIN_PADM = 340;
const trainCam = (W, H, dx, over = {}) => camera(W, H, { hz: 0.45, feet: 0.83, up: 0.6, dx, ...over });
function paintTrainFar(g, W, H, dx){
  const P = trainCam(W, H, dx), wy = Math.round(wallYOf(P)), wf = W + 2 * TRAIN_PADF;
  if (roomOn()){
    wallpaper(g, 0, wf, wy);
    for (const x of [240, 940, 1640]) drawPic(g, 'window-playroom', x + 115, 300, 400);
    const fl = g.createLinearGradient(0, wy, 0, H); fl.addColorStop(0, c('zone.rugWoodFar')); fl.addColorStop(1, c('zone.rugWood')); g.fillStyle = fl; g.fillRect(0, wy, wf, H - wy);
    planks(g, wf, P);
    haze(g, wf, wy, c('zone.rugWallLow'));
    return;
  }
  const gr = g.createLinearGradient(0, 0, 0, wy); gr.addColorStop(0, c('zone.rugWall')); gr.addColorStop(1, c('zone.rugWallLow')); g.fillStyle = gr; g.fillRect(0, 0, wf, wy);
  /* three tall windows of pale sky with cream bars, and soft shafts of light falling from them */
  g.fillStyle = c('zone.rugSky');
  for (const x of [240, 940, 1640]){ g.fillStyle = c('zone.rugSky'); g.fillRect(x, 120, 230, 330); g.fillStyle = c('zone.cream'); g.fillRect(x - 12, 108, 254, 12); g.fillRect(x - 12, 450, 254, 14); g.fillRect(x + 110, 120, 10, 330); g.fillRect(x, 270, 230, 10);
    g.globalAlpha = 0.2; g.fillStyle = c('zone.rugLight'); g.beginPath(); g.moveTo(x, 464); g.lineTo(x + 230, 464); g.lineTo(x + 330, wy - 20); g.lineTo(x + 100, wy - 20); g.closePath(); g.fill(); g.globalAlpha = 1; }
  g.fillStyle = c('zone.rugBoard'); g.fillRect(0, wy - 24, wf, 24);
  const fl = g.createLinearGradient(0, wy, 0, H); fl.addColorStop(0, c('zone.rugWoodFar')); fl.addColorStop(0.5, c('zone.rugWood')); fl.addColorStop(1, c('zone.rugWood')); g.fillStyle = fl; g.fillRect(0, wy, wf, H - wy);
  haze(g, wf, wy, c('zone.rugWallLow'));
}
/* the middle layer: flat furniture standing on the far floor line (a dresser, a bookcase, a bed, a chest, a lamp), each its own small transparent picture (a strip of the whole width would blend three times the
   pixels it needs); x is where its left edge is in the layer, which is wider than the screen so it can pan */
const MIDS = [
  { x: 120, w: 360, h: 190, paint: (Q, w, h) => { const g = Q.g; obj(Q, RR(0, 0, w, h, 10), 'zone.rugSlate'); g.fillStyle = c('zone.rugSlate', 'shade'); for (const yy of [0.33, 0.66]) g.fillRect(14, h * yy, w - 28, 5); for (const xx of [0.3, 0.7]){ g.fillStyle = c('zone.cream'); g.beginPath(); g.arc(w * xx, h * 0.5, 7, 0, TAU); g.fill(); } } },
  { x: 640, w: 260, h: 330, paint: (Q, w, h) => { const g = Q.g, cols = ['zone.bookSage', 'zone.bookBlue', 'zone.bookRose', 'zone.bookSand']; obj(Q, RR(0, 0, w, h, 8), 'zone.cityWood'); for (let r = 0; r < 3; r++){ g.fillStyle = c('zone.cityWood', 'shade'); g.fillRect(8, 20 + r * (h - 30) / 3 + (h - 30) / 3 - 8, w - 16, 7); for (let i = 0; i < 5; i++){ g.fillStyle = c(cols[(i + r) % 4]); g.fillRect(16 + i * (w - 40) / 5, 22 + r * (h - 30) / 3 + 10, (w - 40) / 5 - 6, (h - 30) / 3 - 26); } } } },
  { x: 1130, w: 410, h: 210, paint: (Q, w, h) => { obj(Q, RR(30, h - 120, 380, 120, 8), 'zone.bookBlue'); obj(Q, RR(30, h - 170, 380, 70, 30), 'zone.cream'); obj(Q, RR(0, 0, 40, h, 8), 'zone.rugRoof'); } },
  { x: 1760, w: 320, h: 180, paint: (Q, w, h) => { obj(Q, RR(20, 30, 280, h - 30, 8), 'zone.curtain'); obj(Q, RR(0, 0, w, 40, 10), 'zone.rugRoof'); } },
  { x: 2260, w: 140, h: 320, paint: (Q, w, h) => { obj(Q, RR(60, 90, 20, h - 90, 6), 'zone.rugRoof'); obj(Q, PG([[0, 90], [w, 90], [w - 30, 0], [30, 0]]), 'zone.rugGold'); } }
];
function roomPic(kind, W, H, dx){
  const k = key(kind, W, H, dx);
  if (kind === 'trainfar'){ return A.bake(k, W + 2 * TRAIN_PADF, H, (g) => paintTrainFar(g, W, H, dx)); }
  if (kind === 'bed') return A.bake(k, W, H, (g) => paintBedRoom(g, W, H, camera(W, H, { dx })));
  if (kind === 'shelf') return A.bake(k, W, H, (g) => paintShelfRoom(g, W, H, dx));
  const { P, wy } = rowsOf(W, H, dx);
  if (kind === 'wall:rug') return A.bake(k, W, wy, (g) => { paintRugWall(g, W, wy, false); A.calmOver(g, W, wy); });
  if (kind === 'wall:dash') return A.bake(k, W, wy, (g) => { paintRugWall(g, W, wy, true); A.calmOver(g, W, wy); });
  if (kind === 'wall:city') return A.bake(k, W, wy, (g) => { paintCityWall(g, W, wy); A.calmOver(g, W, wy); });
  if (kind === 'floor:rug') return A.bake(k, W, H - wy, (g) => paintFloorPiece(g, W, H, P, wy, false));
  if (kind === 'floor:dash') return A.bake(k, W, H - wy, (g) => paintFloorPiece(g, W, H, P, wy, true));
  return null;
}
/* each piece of the middle layer: its picture (made once) */
const MID_PAD = 4;
const midPic = (m, i, W, H) => A.spritePic(`flat|trainmid${i}|${m.w}x${m.h}`, m.w + 2 * MID_PAD, m.h + 2 * MID_PAD, (g) => { g.translate(MID_PAD, MID_PAD); m.paint({ g }, m.w, m.h); });
const trainMid = (W, H) => MIDS.map((m, i) => midPic(m, i, W, H));
/* the floor world's room laid down: wall then floor, optionally only the columns x0..x1 of the wall (a wipe), the whole picture moved dy down (the climb) */
function floorRoom(c2, kind, W, H, dx, { x0 = 0, x1 = W, dy = 0, wall = null, floor = true } = {}){
  const { wy } = rowsOf(W, H, dx), wp = roomPic('wall:' + (wall || kind), W, H, dx), fp = floor ? roomPic('floor:' + kind, W, H, dx) : null;
  dy = Math.round(dy);
  if (wp && x1 > x0) c2.drawImage(wp, x0, 0, x1 - x0, wy, x0, dy, x1 - x0, wy);
  if (fp) c2.drawImage(fp, 0, wy + dy);
}

/* ---------- the things every stage does ---------- */
function newStage(c2, P, W, H){
  const items = [], after = [];
  return { P, W, H, items, push(z, draw){ items.push({ z, draw }); }, after(fn){ after.push(fn); },
    run(c3 = c2){ probe('world'); items.sort((a, b) => b.z - a.z); for (const it of items){ it.draw(); } probe('items and runners'); for (const fn of after) fn(c3); probe('overlays'); } };
}
/* scenery from a world's list: [toy, X, S, options], shown 58 RH ahead to just behind the camera */
function scenery(st, c2, P, list, z, { alpha = 1, lat = null, pass = false, t = null, maxS = 1e9 } = {}){
  const done = {};
  for (let i = 0; i < list.length; i++){
    const [name, X, S, o] = list[i], rel = S - z;
    if (rel > 62 || S > maxS) break;
    if (rel < -3) continue;
    const a = alpha * (1 - smooth(rel, 52, 60)); if (a < 0.02) continue;
    const opt = { ...(o || {}), alpha: a };
    const Zd = pass ? A.passZ(rel) : rel, Xd = lat ? X + lat(rel) : X;
    const fx = t == null ? null : fxFor(name, t, rel);
    if (fx && !done[fx]){ done[fx] = 1; st.push(rel, () => drawFx(c2, P, fx, name, Xd, Zd, opt, t, rel)); }
    else st.push(rel, () => put(c2, P, name, Xd, Zd, opt));
  }
}
/* ---------- the surprises: a toy that does something (cheap, flat; the route's SURPRISES say when) ---------- */
/* which toy does what, if the clock is near its moment and it is in the middle distance: the nearest such toy only (scenery() keeps `done`) */
function fxFor(name, t, rel){
  if (name === 'teddy' && Math.abs(t - 12.0) < 3.5 && rel > 5 && rel < 40) return 'wave';
  if (name.startsWith('tower') && Math.abs(t - 88.5) < 2.5 && rel > 8 && rel < 40) return 'wobble';
  if (name === 'dust' && Math.abs(t - 111.5) < 2.5 && rel > 6 && rel < 32) return 'sneeze';
  if (name === 'clock' && Math.abs(t - 64.0) < 2.5 && rel > 6 && rel < 34) return 'cuckoo';
  return null;
}
function drawFx(c2, P, fx, name, X, Z, opt, t, rel){
  const k = P.k(Z); if (!(k > 0)) return;
  const f = P.rp * k * (opt.s || 1), x = sxP(P, X, k), y = syP(P, 0, k), flip = opt.flip ? -1 : 1;
  if (fx === 'wobble'){
    /* a tower sways on its base: a few swings that die away (a slide to each side: a turned picture would be a slow frame) */
    const u = Math.abs(t - 88.5), a = Math.sin(t * 9) * 0.35 * Math.max(0, 1 - u / 2.5);
    put(c2, P, name, X + a, Z, opt);
    return;
  }
  if (fx === 'sneeze'){
    /* the dust bunny puffs up (a quick squash and stretch) and a little cloud of motes goes off to the side */
    const ph = ((t - 109.5) % 2) / 2, pulse = ph < 0.5 ? 0 : Math.sin((ph - 0.5) * 2 * Math.PI) ** 2, s2 = (opt.s || 1) * (1 + 0.28 * pulse);
    put(c2, P, name, X, Z, { ...opt, s: s2 });
    if (pulse > 0.05){ c2.fillStyle = c('zone.bedDust'); for (let i = 0; i < 6; i++){ const d = (1 - pulse) * 1.6 + i * 0.25; c2.globalAlpha = Math.min(1, pulse * 1.5) * 0.8; c2.beginPath(); c2.arc(x + (i + 1) * f * 0.55 * (X > 0 ? -1 : 1), y - f * (1.0 + 0.3 * Math.sin(i * 2.1) + d * 0.2), f * 0.16, 0, TAU); c2.fill(); } c2.globalAlpha = 1; }
    return;
  }
  put(c2, P, name, X, Z, opt);
  if (fx === 'wave'){
    /* the teddy raises its arm and waves: a paw on a swinging arm from the shoulder (the toy's own arms stay down) */
    const T = A.TOYS.teddy, g = c2, sw = Math.sin(t * 9) * 0.55, sx0 = x + flip * 3.0 * f, sy0 = y - 4.6 * f, ex = sx0 + flip * (1.5 + Math.sin(sw) * 1.0) * f, ey = sy0 - (3.0 - Math.cos(sw) * 0.5) * f;
    void T; g.strokeStyle = c('toy.teddy'); g.lineWidth = 2.1 * f; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx0, sy0); g.lineTo(ex, ey); g.stroke();
    g.fillStyle = c('toy.teddyDeep'); g.beginPath(); g.arc(ex, ey, 1.15 * f, 0, TAU); g.fill();
  }
  if (fx === 'cuckoo'){
    /* the cuckoo pops out of the clock's top and back in, twice a second and a half */
    const pop = Math.max(0, Math.sin(t * 4.2)), bx = x, by = y - (4.4 + 0.2 + 0.9 * pop) * f;
    if (pop > 0.05){ c2.fillStyle = c('zone.rugGold'); c2.beginPath(); c2.ellipse(bx, by, 0.7 * f, 0.55 * f, 0, 0, TAU); c2.fill(); c2.fillStyle = c('zone.curtain'); c2.beginPath(); c2.moveTo(bx + 0.6 * f, by - 0.1 * f); c2.lineTo(bx + 1.3 * f, by + 0.1 * f); c2.lineTo(bx + 0.6 * f, by + 0.3 * f); c2.closePath(); c2.fill(); c2.fillStyle = c('fur.charcoal'); c2.beginPath(); c2.arc(bx + 0.3 * f, by - 0.15 * f, 0.1 * f, 0, TAU); c2.fill(); }
  }
}
/* far across the back of the room (a fixed depth, so nothing here is ever near the runners): a ball bouncing from one side to the other, and the toy train tooting by on a track along the wall */
function farFx(st, c2, P, t){
  if (Math.abs(t - 24.5) < 4.2){
    const u = (t - 20.3) / 8.4, X = -22 + 44 * u, Zb = 38, bounce = Math.abs(Math.sin(u * Math.PI * 6)) * 2.4, k = P.k(Zb);
    st.push(Zb, () => {
      const x = sxP(P, X, k), r = 0.85 * P.rp * k, fy = syP(P, 0, k), y = syP(P, 0.85 + bounce, k);
      c2.globalAlpha = 0.25 * (1 - bounce / 3); c2.fillStyle = c('shade.shadow'); c2.beginPath(); c2.ellipse(x + r * 0.2, fy, r * 0.9, r * 0.2, 0, 0, TAU); c2.fill(); c2.globalAlpha = 1;
      c2.fillStyle = c('zone.curtain', 'shade'); c2.beginPath(); c2.arc(x, y, r, 0, TAU); c2.fill();
      c2.fillStyle = c('zone.curtain'); c2.beginPath(); c2.arc(x - r * 0.1, y - r * 0.1, r * 0.9, 0, TAU); c2.fill();
      c2.fillStyle = c('zone.cream'); c2.fillRect(x - r * 0.9, y - r * 0.15, r * 1.8, r * 0.3);
    });
  }
  if (Math.abs(t - 38.0) < 4.5){
    const u = (t - 33.5) / 9, X = 30 - 60 * u, Zt = 46, k = P.k(Zt), toot = Math.abs(t - 38.0) < 0.9;
    st.push(Zt, () => {
      put(c2, P, 'train', X, Zt, { s: 0.7, flip: true });
      if (toot){
        const x = sxP(P, X - 4.6, k), y = syP(P, 6.2, k), f = P.rp * k, ph = (t - 37.1) / 1.8;
        c2.fillStyle = c('earth.snow');
        for (let i = 0; i < 3; i++){ const a = Math.min(1, ph * 1.4 - i * 0.18); if (a <= 0) continue; c2.globalAlpha = 0.85 * (1 - a * 0.6); c2.beginPath(); c2.arc(x - a * f * 1.3 * (i + 1) * 0.6, y - a * f * (1.2 + i * 0.5), f * (0.4 + 0.25 * i) * (0.6 + a * 0.4), 0, TAU); c2.fill(); }
        c2.globalAlpha = 1; c2.strokeStyle = c('zone.rugGold'); c2.lineWidth = 3; c2.lineCap = 'round'; c2.beginPath();
        for (let i = 0; i < 3; i++){ const an = -0.9 + i * 0.5; c2.moveTo(x + Math.cos(an) * f * 1.4, y + Math.sin(an) * f * 1.4); c2.lineTo(x + Math.cos(an) * f * 2.0, y + Math.sin(an) * f * 2.0); } c2.stroke();
      }
    });
  }
}
/* the paper plane of block city: a flat folded plane gliding across the skyline, a dotted trail behind it */
function paperPlane(c2, W, H, wy, t){
  const u = (t - 97.5) / 7; if (u < 0 || u > 1) return;
  const x = W * (1.08 - 1.2 * u), y = wy * (0.42 + 0.1 * Math.sin(u * 5) - 0.18 * u), s = 38, tilt = 0.18 * Math.cos(u * 5);
  c2.save(); c2.translate(x, y); c2.rotate(tilt);
  c2.fillStyle = c('zone.rugSlate'); c2.globalAlpha = 0.55; for (let i = 1; i <= 6; i++){ c2.beginPath(); c2.arc(i * 34, 8 + Math.sin(i + u * 9) * 6, 4, 0, TAU); c2.fill(); } c2.globalAlpha = 1;
  c2.fillStyle = c('zone.cream'); c2.beginPath(); c2.moveTo(-s * 1.2, 0); c2.lineTo(s * 1.2, -s * 0.2); c2.lineTo(s * 0.3, s * 0.5); c2.closePath(); c2.fill();
  c2.fillStyle = c('zone.cream', 'shade'); c2.beginPath(); c2.moveTo(s * 1.2, -s * 0.2); c2.lineTo(s * 0.3, s * 0.5); c2.lineTo(s * 0.45, s * 0.12); c2.closePath(); c2.fill();
  c2.fillStyle = c('zone.rugSlate'); c2.beginPath(); c2.moveTo(-s * 1.2, 0); c2.lineTo(s * 0.2, s * 0.08); c2.lineTo(s * 0.3, s * 0.5); c2.closePath(); c2.fill();
  c2.restore();
}
/* thin seams on the wood either side of the rug, one every ROW, going by with the world (the floor shows its speed even where there is no rug) */
function woodSeams(c2, P, z){
  const row = A.ROW, ph = ((z % row) + row) % row;
  c2.fillStyle = ha(c('zone.rugBoard'), 0.35); c2.beginPath();
  for (let Zc = -ph; Zc < 58; Zc += row){ if (Zc < -1.5) continue; for (const [a, b] of [[-60, -A.RUG_X - 0.3], [A.RUG_X + 0.3, 60]]) addPoly(c2, floorQuad(P, a, b, Zc, Zc + 0.16)); }
  c2.fill();
}

/* ======================================================================== the floor: start, rug, bridge, city, dash, finish */
export function stageFloor(c2, W, H, id, S){
  const dx = dxFor(S.n, W), P = camera(W, H, { dx }), z = S.z, st = newStage(c2, P, W, H), tau = S.tau, t = S.t;
  const dashy = id === 'dash' || id === 'finish', kind = dashy ? 'dash' : 'rug', city = id === 'city';
  /* (the city's wall is the floor world's wall from the toy train's end: the ride's room wipes back to it) */
  floorRoom(c2, kind, W, H, dx, { wall: city ? 'city' : kind });
  if (city) paperPlane(c2, W, H, rowsOf(W, H, dx).wy, t);
  probe('room copy');
  A.rugStripes(c2, P, z); woodSeams(c2, P, z); probe('rug stripes');
  const list = dashy ? SCENERY.floor2 : SCENERY.floor1;
  scenery(st, c2, P, list, z, { t, maxS: city || dashy ? 1e9 : CITY0 });
  if (!dashy){
    for (const s of TRACK_S){ const Zt = s - z; if (Zt > -3 && Zt < 58) st.push(Math.max(Zt, 0.05) + 0.01, () => A.track(c2, P, Zt));      /* (flat on the floor: always under the runners' feet) */ }
    if (id === 'start' || id === 'rug' && z < 40){
      const rel = BOX0.S - z;
      if (rel > -14) st.push(rel + 0.2, () => put(c2, P, 'crayonbox', BOX0.X, rel, { s: BOX0.scale }));
    }
    if (!city) farFx(st, c2, P, t);
    /* the toy train's bridge: over the way; the toy train crosses it (right to left) just as the runners go under */
    const rb = BRIDGE.S - z;
    if (rb > -4 && rb < 62){
      const Zp = A.passZ(rb), a = 1 - smooth(rb, 50, 60);
      /* (the deck runs on past both legs, so the train comes and goes on it) */
      st.push(rb, () => { for (const x of [-19, 19]) put(c2, P, 'bridgedeck', x, Zp, { y: 1.8, alpha: a }); A.bridge(c2, P, Zp, a); });
      const tau0 = tau - BRIDGE.over, tx = -BRIDGE.speed * tau0;
      if (Math.abs(tx) < 26) st.push(rb - 0.05, () => put(c2, P, 'train', tx, Zp, { s: 0.6, flip: true, y: BRIDGE.deck + 0.3, alpha: a }));
    }
    /* the bed's front at the end of the city: a blanket hem with a fringe, a bed leg each side, and under it the dark: a window of the bed's room that grows till the hem goes over us */
    if (id === 'city'){ const rh = BED_FRONT - z; if (rh < 64) st.push(rh, () => bedFront(c2, W, H, P, dx, rh)); }
  }
  if (dashy){
    /* the toy box: the goal, growing in the distance; at the end of the dash it stands BOX.front RH ahead */
    const rel = BOX.S - z;
    if (rel > -2 && rel < 62){ const a = 1 - smooth(rel, 50, 60); st.push(rel + 0.3, () => put(c2, P, 'boxback', 0, rel + 0.3, { alpha: a, s: BOX.scale })); st.push(rel - 0.4, () => put(c2, P, 'boxfront', 0, rel - 0.4, { alpha: a, s: BOX.scale })); }
  }
  return st;
}
const BED_FRONT = zone('city') ? zone('city').base + zone('city').dist + 2 : Infinity;   /* (the 90 s route has no block city or bed: the hem is then never drawn) */     /* where the bed's front stands in the floor world (S): the hem passes over the runners 2 RH into the bed's zone */
function bedFront(c2, W, H, P, dx, Zh){
  const k = P.k(Zh); if (!(k > 0)) return;
  const X = (x) => sxP(P, x, k), Y = (y) => syP(P, y, k), xa = X(-TUNNEL), xb = X(TUNNEL), ya = Y(4.1), yb = Y(0), a = 1 - smooth(Zh, 50, 62);
  if (a < 0.02) return;
  c2.globalAlpha = a;
  /* the dark opening under the hem: flat dark, and the room's own picture over it as it comes near (a cut of the picture, cheap) */
  c2.fillStyle = c('zone.bedDark'); c2.fillRect(xa, ya, xb - xa, yb - ya);
  const fa = smooth(Zh, 34, 12), rm = roomPic('bed', W, H, dx);
  if (rm && fa < 1){ const sx = Math.max(0, Math.round(xa)), sw = Math.min(W, Math.round(xb)) - sx, sy = Math.max(0, Math.round(ya)), sh = Math.min(H, Math.round(yb)) - sy; if (sw > 0 && sh > 0){ c2.globalAlpha = a * (1 - fa); c2.drawImage(rm, sx, sy, sw, sh, sx, sy, sw, sh); c2.globalAlpha = a; } }
  /* the floor in front of the bed goes into its shade as we come to it (the bed's floor colour, so the cut to the bed's room is clean) */
  const fv = smooth(Zh, 14, 2); if (fv > 0.004 && yb < H){ c2.globalAlpha = a * fv; c2.fillStyle = c('zone.bedFloor'); c2.fillRect(0, yb, W, H - yb); c2.globalAlpha = a; }
  /* the bed's legs (a post each side) and the hem */
  for (const s of [-1, 1]){ const x0 = Math.min(X(s * (TUNNEL + 1.2)), X(s * TUNNEL)), w = Math.abs(X(s * (TUNNEL + 1.2)) - X(s * TUNNEL)), y0 = Y(CEIL + 0.6); obj({ g: c2 }, RR(x0, y0, w, yb - y0, 0), 'zone.bedFrame', { hi: false, d: 0.1 }); }
  c2.globalAlpha = 1;
  A.hem(c2, P, Zh, a);
}
/* where the open end of the crayon box is for the tumble at the start: world (X, Z at z) */
export const boxMouth = (z) => ({ X: BOX0.X + BOX0.mouthDX, Z: BOX0.S - z, h: BOX0.mouthY });

/* ======================================================================== under the bed */
/* the bed's slats overhead: flat boards across the ceiling between the rails, an underside and a face, going over us */
function slats(c2, P, z){
  const per = 7, ph = ((z % per) + per) % per, hw = TUNNEL - 1.3, face = c('zone.bedSlat', 'shade'), under = c('zone.bedSlat');
  c2.fillStyle = c('zone.bedFrame'); c2.beginPath(); addPoly(c2, floorQuad(P, -hw, hw, 1.2, 64, CEIL)); c2.fill();
  for (let Zs = 64 - ph; Zs > 1.2; Zs -= per){
    const k = P.k(Zs), ya = syP(P, CEIL, k), yb = syP(P, CEIL - 0.45, k);
    c2.fillStyle = under; c2.beginPath(); addPoly(c2, floorQuad(P, -hw, hw, Zs, Zs + 1.3, CEIL)); c2.fill();
    c2.fillStyle = face; c2.fillRect(sxP(P, -hw, k), ya, sxP(P, hw, k) - sxP(P, -hw, k), Math.max(1, yb - ya));
  }
}
export function stageBed(c2, W, H, S){
  const dx = dxFor(S.n, W), P = camera(W, H, { dx }), z = S.z, st = newStage(c2, P, W, H), u = S.u;
  c2.drawImage(roomPic('bed', W, H, dx), 0, 0); probe('room copy');
  slats(c2, P, z); probe('slats');
  scenery(st, c2, P, SCENERY.bed, z, { t: S.t });
  /* two sleepy eyes in the dark beside the way: they open, blink and close (a surprise at 2:02) */
  if (Math.abs(S.t - 122.0) < 3.2){
    const ph = S.t - 118.8, open = smooth(ph, 0.3, 1.0) * (1 - smooth(ph, 5.4, 6.2)), blink = (ph > 2.6 && ph < 2.9) || (ph > 3.9 && ph < 4.1) ? 0.12 : 1, k = P.k(22);
    st.push(22, () => { for (const ex of [-6.3, -5.1]){ const x = sxP(P, ex, k), y = syP(P, 1.7, k), r = 0.42 * P.rp * k; c2.globalAlpha = open; c2.fillStyle = c('zone.bedGlow'); c2.beginPath(); c2.ellipse(x, y, r, r * blink, 0, 0, TAU); c2.fill(); if (blink > 0.5){ c2.fillStyle = c('zone.bedDark'); c2.beginPath(); c2.arc(x + r * 0.2, y, r * 0.38, 0, TAU); c2.fill(); } c2.globalAlpha = 1; } });
  }
  /* the doorway of daylight at the foot of the bed grows as we reach it and its light fills the picture (a rectangle growing to the screen); the climb begins in it and the light shrinks away */
  const rel = BED.exit - z, flood = 1 - smooth(rel, 10, 26);
  if (rel < 66) st.push(rel + 0.5, () => { const k = P.k(rel); if (k > 0){ doorway(c2, P, rel, flood); } });
  /* the soft warm pool of light under the runners keeps them readable: one flat ellipse */
  st.push(0.3, () => { const w = (1.9 + 0.75 * S.n) * P.rp, x = P.cx, y = syP(P, 0, 1); c2.globalAlpha = 0.34 * (1 - flood); c2.fillStyle = c('zone.bedSpill'); c2.beginPath(); c2.ellipse(x, y, w, 0.5 * P.rp, 0, 0, TAU); c2.fill(); c2.globalAlpha = 1; });
  void u;
  return st;
}
/* the light's rectangle at the start of the climb: it shrinks away toward the middle */
function lightIris(c2, W, H, clear){
  if (clear < 0.01) return;
  const ix = (1 - clear) * W * 0.5, iy = (1 - clear) * H * 0.5;
  c2.fillStyle = c('zone.bedGlow'); c2.fillRect(ix, iy, W - 2 * ix, H - 2 * iy);
}

/* ======================================================================== the balloon float (rest 2) */
const BOOKS = ['zone.bookSage', 'zone.bookBlue', 'zone.bookSand', 'zone.bookRose'];
/* the float's rise is eased over u = 2 to 18 s; the shelf's giant face (two rows of books and toys) is FACE_B screens tall; the runners lift off at 1.6 to 3.6 s and land at 17.5 to 19.5 s */
export const FLOAT_T = { rise: [2.0, 18.0], lift: [1.6, 3.6], land: [17.5, 19.5] };
const FACE_B = 2.0;
export const floatLift = (u) => smooth(u, FLOAT_T.lift[0], FLOAT_T.lift[1]) * (1 - smooth(u, FLOAT_T.land[0], FLOAT_T.land[1]));
/* the bookshelf's face: two compartments of chunky books on wooden boards, with toys standing between them (made once, as paths in colour groups, in the band's own coordinates) */
/* how far ahead a sweet or a star starts to show: farther off they only heap up at the end of the rug */
const SEEN = 34;
const FACE_TOYS = [[[0, 'teddy', 0.15, 0.19], [0, 'piggy', 0.34, 0.58], [0, 'blocks', 0.42, 0.88]], [[1, 'rings', 0.2, 0.14], [1, 'globe', 0.34, 0.5], [1, 'clock', 0.38, 0.8]]];
const faceCache = new Map();
function faceBooks(W, B){
  const key = W + 'x' + B; let f = faceCache.get(key); if (f) return f;
  const cols = [...BOOKS, 'zone.rugTealLight', 'zone.rugSlate', 'zone.curtain'], paths = cols.map(() => new Path2D()), shades = cols.map(() => new Path2D()), rowH = B / 2, boardH = 46;
  for (let r = 0; r < 2; r++){
    const top = r * rowH, base = top + rowH - boardH;
    const slots = FACE_TOYS[r].map(([, , , xf]) => xf * W);
    let x = 40, i = r * 7 + 1;
    while (x < W - 60){
      const hit = slots.find(sx => x > sx - 230 && x < sx + 230);
      if (hit != null){ x = hit + 230; continue; }
      const w = 70 + ((i * 53) % 5) * 22, h = rowH * (0.6 + ((i * 37) % 6) * 0.055), ci = (i * 5 + r) % cols.length, lean = (i % 9 === 4);
      if (lean){ shades[ci].moveTo(x, base); shades[ci].lineTo(x + w, base); shades[ci].lineTo(x + w + 90, base - h * 0.92); shades[ci].lineTo(x + 90, base - h * 0.92); shades[ci].closePath(); }
      else { paths[ci].rect(x, base - h, w, h); shades[ci].rect(x + w - w * 0.2, base - h, w * 0.2, h); }
      x += w + (lean ? 90 : 6 + (i % 3) * 5); i++;
    }
  }
  f = { cols, paths, shades, rowH, boardH }; faceCache.set(key, f); if (faceCache.size > 6) faceCache.delete(faceCache.keys().next().value);
  return f;
}
function paintFace(c2, W, H, y0, B){
  const f = faceBooks(W, B);
  c2.fillStyle = c('zone.rugWoodFar'); c2.fillRect(0, y0, W, B);
  c2.save(); c2.translate(0, y0);
  f.cols.forEach((nm, i) => { c2.fillStyle = c(nm); c2.fill(f.paths[i]); c2.fillStyle = c(nm, 'shade'); c2.fill(f.shades[i]); });
  for (let r = 0; r < 2; r++){ const by = r * f.rowH + f.rowH - f.boardH; c2.fillStyle = c('zone.cityWood'); c2.fillRect(0, by, W, f.boardH); c2.fillStyle = c('zone.cityWood', 'shade'); c2.fillRect(0, by + f.boardH * 0.62, W, f.boardH * 0.38); }
  c2.fillStyle = c('zone.cityWood'); c2.fillRect(0, 0, 36, B); c2.fillRect(W - 36, 0, 36, B); c2.fillStyle = c('zone.cityWood', 'shade'); c2.fillRect(W - 14, 0, 14, B); c2.fillRect(0, 0, 36, 0);
  c2.restore();
  const px = P_RP(H);
  for (let r = 0; r < 2; r++) for (const [, name, s0, xf] of FACE_TOYS[r]) putXY(c2, name, xf * W, y0 + r * f.rowH + f.rowH - f.boardH, px * s0);
}
const P_RP = (H) => A.RHF * H;
/* the float's backdrop: the camera rises slowly through three pictures: the floor's room, the shelf's face, the shelf-top's room (one tall picture sliding down), the bed's light shrinking away over the first seconds,
   and at the end the plank, the toys far below and the shelf's toys appearing as the runners land. S.u: seconds into the float */
export function stageFloat(c2, W, H, S){
  const dx = dxFor(S.n, W), u = S.u, P = camera(W, H, { hz: SHELF_CAM.hz, dx }), st = newStage(c2, P, W, H);
  const B = Math.round(FACE_B * H), e = smooth(u, FLOAT_T.rise[0], FLOAT_T.rise[1]), ys = Math.round(e * (B + H));
  if (ys < H) floorRoom(c2, 'dash', W, H, dx, { dy: ys });
  if (ys > 0 && ys - B < H) paintFace(c2, W, H, ys - B, B);
  if (ys - B > 0){ const sh = roomPic('shelf', W, H, dx); c2.drawImage(sh, 0, ys - B - H); }
  probe('room copy');
  const land = smooth(u, 16.5, 18.5);
  if (land > 0.01){
    c2.globalAlpha = land; belowRoom(c2, P, camera(W, H, { ...SHELF_CAM, up: BELOW_UP, dx }), 0, 0); plank(c2, P, 0); c2.globalAlpha = 1;
    scenery(st, c2, P, SCENERY.shelf, 0, { alpha: land });
  }
  /* party balloons drifting up beside the way (not catchable: the zone's own colours) */
  const cols = ['zone.curtain', 'zone.rugGold', 'zone.rugSlate', 'zone.rugTealLight', 'zone.curtain', 'zone.rugGold'];
  for (let i = 0; i < 6; i++){
    const ph = ((u * (0.045 + 0.01 * (i % 3)) + i * 0.29) % 1 + 1) % 1, side = i % 2 ? 1 : -1, x = P.cx + side * (W * (0.3 + 0.09 * (i % 3))) + Math.sin(u * 0.9 + i * 2) * 26, y = H * (1.12 - 1.3 * ph), r = 0.34 * P.rp * (0.9 + 0.12 * (i % 3));
    if (u < FLOAT_T.rise[0] || u > FLOAT_T.land[0]) continue;
    st.push(40 + i, () => {
      c2.strokeStyle = c('zone.cream'); c2.lineWidth = 3; c2.beginPath(); c2.moveTo(x, y + r * 1.2); c2.quadraticCurveTo(x + 18, y + r * 2.2, x - 6, y + r * 3.2); c2.stroke();
      A.obj({ g: c2 }, A.EL(x, y, r, r * 1.2), cols[i], { d: 0.12 });
    });
  }
  /* the toy parachutist drifts across, from the right, sinking slowly (a surprise at 2:22) */
  if (Math.abs(S.t - 142.5) < 4.6){
    const uu = (S.t - 137.9) / 9.2, x = W * (1.1 - 1.2 * uu), y = H * (0.2 + 0.2 * uu) + Math.sin(uu * 8) * 12, r = 0.62 * P.rp, sw = Math.sin(uu * 8) * 0.12;
    st.push(41, () => {
      c2.save(); c2.translate(x, y); c2.rotate(sw);
      c2.strokeStyle = c('zone.cream'); c2.lineWidth = 3; c2.beginPath(); for (const fx of [-0.9, -0.3, 0.3, 0.9]){ c2.moveTo(r * fx, 0); c2.lineTo(0, r * 1.6); } c2.stroke();
      A.obj({ g: c2 }, A.PG([[-r, 0], [-r * 0.9, -r * 0.55], [-r * 0.45, -r * 0.92], [0, -r], [r * 0.45, -r * 0.92], [r * 0.9, -r * 0.55], [r, 0]]), 'zone.curtain', { hh: 0.1 });
      c2.fillStyle = c('zone.cream'); c2.fillRect(-r * 0.32, -r * 0.98, r * 0.2, r * 1.0); c2.fillRect(r * 0.12, -r * 0.98, r * 0.2, r * 1.0);
      A.obj({ g: c2 }, A.EL(0, r * 1.75, r * 0.22, r * 0.28), 'zone.rugGold', { hi: false });
      c2.restore();
    });
  }
  const clear = 1 - smooth(u, 0, 1.3); if (clear > 0.01) st.after(() => lightIris(c2, W, H, clear));
  return st;
}
/* the room far below the shelf-top: the rug's faint stripes and toys sliding slowly toward us (z: how far along; f: 0 on the shelf, 1 at the bottom of the slide, when it is gone) */
function belowRoom(c2, P, Pb, z, f){
  A.rugStripes(c2, Pb, z * 0.4); probe('rug stripes');
  const ls = [['tower0', -22, 0], ['teddy', 14, 12], ['dollhouse', -14, 24], ['toybox', 20, 34], ['rings', -20, 44], ['blocks', 17, 54], ['tower3', -8, 6]];
  const LAPB = 64, below = [];
  for (const [name, X, S0] of ls){ const Zb = 70 - (((S0 * 1.7 + z * 0.4) % LAPB) + LAPB) % LAPB; if (Zb < 18 || Zb > 66) continue; below.push([Zb, name, X]); }
  below.sort((a, b) => b[0] - a[0]);
  for (const [Zb, name, X] of below) put(c2, Pb, name, X, Zb, { s: 0.7, alpha: (1 - 0.7 * f) * (1 - smooth(Zb, 58, 66)) });
  probe('toys below');
  void P;
}

/* ======================================================================== along the top of the shelf, and the slide down the blanket */
/* the slide: seconds 0.5 .. 3.7 the camera comes down, eased */
const RISE = 0.7;
export const slideF = (u) => smooth(u, 0.5, 3.7);
export function stageShelf(c2, W, H, id, S){
  const dx = dxFor(S.n, W), z = S.z, u = S.u, slide = id === 'slide';
  const f = slide ? slideF(u) : 0, g2 = slide ? smooth(u, 2.9, 3.6) : 0;
  /* the shelf comes up from below under their feet, in front of the rug's room (RISE seconds) */
  const up = slide ? 1 : smooth(u, 0, RISE), low = Math.round((1 - up) * H * 0.6);
  /* (the camera comes down to the final dash's own: hz 0.5, the runners' feet at FEET, so the dash begins on the same picture) */
  const P = camera(W, H, { hz: lerp(SHELF_CAM.hz, 0.5, f), dx }), st = newStage(c2, P, W, H);
  const Pb = camera(W, H, { ...SHELF_CAM, up: BELOW_UP, dx });
  /* backdrops: the shelf-top room, sliding up as the camera comes down; the rug's room gives way to it at the start, and it gives way to the dash's at the end */
  const dys = Math.round(f * 0.3 * H), sh = roomPic('shelf', W, H, dx);
  if (up < 1) floorRoom(c2, 'rug', W, H, dx);
  if (sh && g2 < 1 && up > 0){
    c2.globalAlpha = up; c2.drawImage(sh, 0, -dys); c2.globalAlpha = 1;
    if (dys) c2.drawImage(sh, 0, H - 1, W, 1, 0, H - dys, W, dys);           /* (the picture's last row stretched to fill what the shift left bare) */
  }
  if (g2 > 0){ c2.globalAlpha = g2; floorRoom(c2, 'dash', W, H, dx); c2.globalAlpha = 1; }
  probe('room copy');
  if (low){ c2.save(); c2.translate(0, low); }
  if (!slide || f < 0.5) belowRoom(c2, P, Pb, z, f);
  plank(c2, P, z);
  if (low) c2.restore();
  probe('plank');
  scenery(st, c2, P, SCENERY.shelf, z, { alpha: slide ? 1 - smooth(u, 0.2, 1.6) : up, t: S.t });
  if (slide) blanket(c2, P, z, f, g2, W, H);
  if (g2 > 0.3){
    /* the floor's toys come up out of the floor as we land */
    scenery(st, c2, P, SCENERY.floor2, 0, { alpha: smooth(g2, 0.3, 1) });
  }
  return st;
}
/* the plank: a row of books lying along the way, side by side; the slots between them (the gaps) show the dark far below */
function plank(c2, P, z){
  const hw = SHELF.hw, ZN = -3, ZF = 70, len = 3.0, zEnd = SHELF.len - z, cover = BOOKS.map(() => new Path2D());
  for (let b = Math.floor((z - 4) / len); b * len - z < Math.min(ZF, zEnd); b++){
    const z0 = b * len - z, z1 = z0 + len - 0.12; if (z1 < ZN) continue;
    addPoly(cover[(((b * 3 + 2) % 4) + 4) % 4], floorQuad(P, -hw, hw, Math.max(ZN, z0), Math.min(z1, zEnd)));
  }
  BOOKS.forEach((nm, i) => { c2.fillStyle = c(nm); c2.fill(cover[i]); });
  /* each book's cover: a lighter inset panel in its colour, and the shade where the next book begins */
  const panels = BOOKS.map(() => new Path2D()), edge = new Path2D();
  for (let b = Math.floor((z - 4) / len); b * len - z < Math.min(ZF, zEnd); b++){
    const z0 = b * len - z; if (z0 + len < ZN) continue;
    addPoly(panels[(((b * 3 + 2) % 4) + 4) % 4], floorQuad(P, -hw + 0.6, hw - 0.6, Math.max(ZN, z0 + 0.4), Math.max(ZN, Math.min(z0 + len - 0.5, zEnd)))); addPoly(edge, floorQuad(P, -hw, hw, Math.max(ZN, z0 + len - 0.45), Math.max(ZN, Math.min(z0 + len - 0.12, zEnd))));
  }
  BOOKS.forEach((nm, i) => { c2.fillStyle = c(nm, 'light'); c2.fill(panels[i]); });
  c2.fillStyle = c('zone.bookBlue', 'shade'); c2.fill(edge);
  /* the window's light lying on the books in flat pale patches, sliding along */
  c2.fillStyle = ha(c('zone.rugLight'), 0.3); c2.beginPath();
  const per = 26, ph = ((z % per) + per) % per;
  for (let Zs = -ph; Zs < ZF; Zs += per){ const q = floorQuad(P, -hw, hw, Math.max(ZN, Zs + 3), Math.max(ZN, Zs + 11)); if (Zs + 11 < ZN) continue; addPoly(c2, [[q[0][0] + 80, q[0][1]], [q[1][0] + 160, q[1][1]], q[2], q[3]]); }
  c2.fill();
  /* the gaps: deep slots across the board in the accent, their far wall (the next book's face) lit a little */
  for (const gp of GAPS){
    const rel = gp - z; if (rel < -3 - SHELF.gapLen || rel > ZF) continue;
    const z0 = rel - SHELF.gapLen / 2, z1 = rel + SHELF.gapLen / 2;
    c2.fillStyle = c('zone.bedFrame'); c2.beginPath(); addPoly(c2, floorQuad(P, -hw, hw, z0, z1)); c2.fill();
    const kf = P.k(Math.max(-3, z1)), xa = sxP(P, -hw, kf), xb = sxP(P, hw, kf), ya = syP(P, 0, kf), yb = syP(P, -2.4, kf);
    c2.fillStyle = c('zone.bedSlat'); c2.fillRect(xa, ya, xb - xa, yb - ya);
    c2.fillStyle = c('zone.cream'); c2.fillRect(xa, ya, xb - xa, Math.max(1, (yb - ya) * 0.07));
  }
}
const GAPS = TOP_GAPS.map(g => g.z);
/* the blanket slide: a long quilt sloping away from the plank's end, in stripes that run toward us fast; it flattens onto the floor where the train waits */
function blanket(c2, P, z, f, g2, W, H){
  const hw = 6.6, b0 = SHELF.len - z, per = 7.0;
  /* calm (owner, 2026-11-30: the slide was far too busy): one blanket colour in wide soft bands, no pom-poms, few streaks */
  const cols = ['zone.bookBlue', 'zone.bookBlue.light'];
  c2.globalAlpha = 1 - g2 * 0.9;
  const bands = cols.map(() => new Path2D());
  for (let j = Math.max(0, Math.floor((-3 - b0) / per)); ; j++){ const zz0 = b0 + j * per, zz1 = zz0 + per; if (zz0 > 70) break; addPoly(bands[j % 2], floorQuad(P, -hw, hw, Math.max(zz0, -3), Math.max(zz1, -3))); }
  cols.forEach((nm, i) => { c2.fillStyle = c(nm); c2.fill(bands[i]); });
  /* the lip where the blanket leaves the plank: a rounded fold */
  if (b0 > -3 && b0 < 60){ const q = floorQuad(P, -hw, hw, b0 - 0.4, b0 + 0.3); c2.fillStyle = c('zone.cream'); c2.beginPath(); addPoly(c2, q); c2.fill(); c2.fillStyle = c('zone.cream', 'shade'); c2.fillRect(q[0][0], q[0][1] - 1, q[1][0] - q[0][0], 3); }
  /* speed: pale streaks flying past, more as the camera drops */
  if (f > 0.05){ c2.strokeStyle = ha(c('earth.snow'), 0.55 * f); c2.lineWidth = 3; c2.lineCap = 'round'; c2.beginPath();
    for (let i = 0; i < 6; i++){ const a = (i / 6) * TAU + 0.4, r0 = 0.28 * W + ((i * 53) % 7) * 18, r1 = r0 + 90 + ((i * 31) % 5) * 22, cx = P.cx, cy = P.hz + 0.25 * H; c2.moveTo(cx + Math.cos(a) * r0 * 1.2, cy + Math.sin(a) * r0 * 0.7); c2.lineTo(cx + Math.cos(a) * r1 * 1.2, cy + Math.sin(a) * r1 * 0.7); } c2.stroke(); }
  c2.globalAlpha = 1;
}
/* the swinging mobile of hanging stars over the shelf: 7 stars at different heights on cords, all the accent */
export function drawMobile(c2, P, rel, t, alpha = 1){
  if (rel < -2.6 || rel > 70) return;
  const Zp = A.passZ(rel), k = P.k(Zp); if (!(k > 0)) return;
  c2.globalAlpha = alpha; c2.strokeStyle = c('zone.rugRoof'); c2.lineWidth = Math.max(1.5, P.rp * k * 0.035); c2.lineCap = 'round'; c2.beginPath();
  const xs = [-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8];
  xs.forEach((X, i) => { const sw = Math.sin(t * 1.7 + i * 0.9) * 0.28, y = 0.95 + 0.25 * ((i * 5) % 3), x = sxP(P, X + sw, k); c2.moveTo(sxP(P, X, k), syP(P, 9, k)); c2.lineTo(x, syP(P, y + 0.6, k)); });
  c2.stroke(); c2.globalAlpha = 1;
  xs.forEach((X, i) => { const sw = Math.sin(t * 1.7 + i * 0.9) * 0.28, y = 0.95 + 0.25 * ((i * 5) % 3); put(c2, P, 'mstar', X + sw, Zp, { y, s: 1.35, alpha }); });
}

/* ======================================================================== the toy train ride */
/* the track curves gently: it swings 4.6 RH to each side over 100 RH, so the heading (and the room behind it) swings too */
const OFF_A = 4.6, OFF_W = TAU / 100;
const off = (s) => OFF_A * (1 - Math.cos(s * OFF_W)), offD = (s) => OFF_A * OFF_W * Math.sin(s * OFF_W);          /* (it starts straight: the slide lands on it with no swing) */
/* where the track is across the way at depth Z ahead, when the train is at world distance s: the curve of the track relative to the train's own heading */
export const trackLat = (s, Z) => off(s + Z) - off(s) - offD(s) * Z;
export const trackPan = (s) => -offD(s) * 600;                           /* the room swings with the train's heading (pixels, for the nearest layer) */
function trainTrack(c2, P, s, a = 1){
  const per = 1.2, ph = ((s % per) + per) % per, wood = c('zone.rugRoof');
  const lat = (Z) => trackLat(s, Z);
  c2.globalAlpha = a;
  c2.fillStyle = ha(c('shade.shadow'), 0.2); c2.beginPath();
  for (let Zz = 60; Zz > -2; Zz -= 2){ const k = P.k(Zz), x = sxP(P, lat(Zz), k); if (Zz === 60) c2.moveTo(x - 1.9 * P.rp * k, syP(P, 0, k)); else c2.lineTo(x - 1.9 * P.rp * k, syP(P, 0, k)); }
  for (let Zz = -2; Zz <= 60; Zz += 2){ const k = P.k(Zz); c2.lineTo(sxP(P, lat(Zz), k) + 2.1 * P.rp * k, syP(P, 0, k)); }
  c2.closePath(); c2.fill();
  const sleepers = new Path2D(), fronts = new Path2D();
  for (let Zz = -1.5 - ph; Zz < 60; Zz += per){
    const za = Zz - 0.27, zb = Zz + 0.27, ka = P.k(za), kb = P.k(zb), xc = lat(Zz), hw = 1.55, ya = syP(P, 0.18, ka), yb = syP(P, 0.18, kb), yf = syP(P, 0, ka);
    sleepers.moveTo(sxP(P, xc - hw, ka), ya); sleepers.lineTo(sxP(P, xc + hw, ka), ya); sleepers.lineTo(sxP(P, xc + hw, kb), yb); sleepers.lineTo(sxP(P, xc - hw, kb), yb); sleepers.closePath();
    fronts.moveTo(sxP(P, xc - hw, ka), ya); fronts.lineTo(sxP(P, xc + hw, ka), ya); fronts.lineTo(sxP(P, xc + hw, ka), yf); fronts.lineTo(sxP(P, xc - hw, ka), yf); fronts.closePath();
  }
  c2.fillStyle = c('zone.rugRoof', 'shade'); c2.fill(fronts); c2.fillStyle = wood; c2.fill(sleepers);
  for (const side of [-1, 1]){
    const ribbon = (hgt, wdt, hex) => { c2.fillStyle = hex; c2.beginPath(); for (let Zz = 60; Zz >= -2; Zz -= 1.5){ const k = P.k(Zz); c2.lineTo(sxP(P, lat(Zz) + side * 1.0 - wdt, k), syP(P, hgt, k)); } for (let Zz = -2; Zz <= 60; Zz += 1.5){ const k = P.k(Zz); c2.lineTo(sxP(P, lat(Zz) + side * 1.0 + wdt, k), syP(P, hgt, k)); } c2.closePath(); c2.fill(); };
    ribbon(0.3, 0.1, c('toy.steel')); ribbon(0.3, 0.035, c('toy.steel', 'light'));
  }
  c2.globalAlpha = 1;
}
/* the wagon and what is ahead: baked once as two pictures (what is behind the riders, what is in front), exactly the size of the screen */
/* (each picture holds only the rows the wagon is in: the bottom 45% and the bottom 20% of the screen; y0 is the row it starts at) */
export function wagonPics(W, H, dx){
  const P = trainCam(W, H, dx), key_ = `pr|wagon|${W}x${H}|${dx}`, yb = Math.floor(H * 0.52), yf = Math.floor(H * 0.78);
  const mk = (part, y0) => A.spritePic(key_ + '|' + part, W, H - y0, (g) => { g.translate(0, -y0); paintWagon(g, P, part); });
  return { back: mk('back', yb), front: mk('front', yf), yb, yf };
}
const WG = { hw: 2.35, zr: -1.5, zf: 3.2, yFloor: 0.6, hWall: 1.15, hRear: 0.95 };
/* the wagon, flat: wood (a dusty brown, so every runner colour stands out against it), a peach rim; its floor, its two side walls' insides, the far wall, then the rear wall near us */
function paintWagon(g, P, part){
  const { hw, zr, zf, yFloor, hWall, hRear } = WG, kr = P.k(zr), kf = P.k(zf), X = (x, k) => sxP(P, x, k), Y = (y, k) => syP(P, y, k);
  const q = (pts, name, tn) => { g.fillStyle = c(name, tn); g.beginPath(); addPoly(g, pts); g.fill(); };
  const wood = 'zone.rugRoof';
  if (part === 'back'){
    q([[X(-hw, kr), Y(yFloor, kr)], [X(hw, kr), Y(yFloor, kr)], [X(hw, kf), Y(yFloor, kf)], [X(-hw, kf), Y(yFloor, kf)]], 'zone.rugWood');
    g.save(); g.beginPath(); addPoly(g, [[X(-hw, kr), Y(yFloor, kr)], [X(hw, kr), Y(yFloor, kr)], [X(hw, kf), Y(yFloor, kf)], [X(-hw, kf), Y(yFloor, kf)]]); g.clip();
    g.fillStyle = c('zone.rugWood', 'shade'); for (let i = -5; i <= 5; i++){ g.beginPath(); g.moveTo(X(i * 0.55, kr), Y(yFloor, kr)); g.lineTo(X(i * 0.55 + 0.05, kr), Y(yFloor, kr)); g.lineTo(X(i * 0.55 * 0.9 + 0.04, kf), Y(yFloor, kf)); g.lineTo(X(i * 0.55 * 0.9, kf), Y(yFloor, kf)); g.fill(); }
    g.restore();
    q([[X(hw, kf), Y(yFloor, kf)], [X(hw, kf), Y(hWall, kf)], [X(hw, kr), Y(hWall, kr)], [X(hw, kr), Y(yFloor, kr)]], wood);           /* the right wall's inside faces the light (the base), the left one is in the shade */
    q([[X(-hw, kf), Y(yFloor, kf)], [X(-hw, kf), Y(hWall, kf)], [X(-hw, kr), Y(hWall, kr)], [X(-hw, kr), Y(yFloor, kr)]], wood, 'shade');
    q([[X(-hw, kf), Y(yFloor, kf)], [X(hw, kf), Y(yFloor, kf)], [X(hw, kf), Y(hWall, kf)], [X(-hw, kf), Y(hWall, kf)]], wood);
    for (const sx of [-1, 1]) q([[X(sx * hw, kr), Y(hWall, kr)], [X(sx * (hw + 0.45), kr), Y(hWall, kr)], [X(sx * (hw + 0.45), kf), Y(hWall, kf)], [X(sx * hw, kf), Y(hWall, kf)]], 'zone.curtain');
    q([[X(-hw - 0.45, kf), Y(hWall, kf)], [X(hw + 0.45, kf), Y(hWall, kf)], [X(hw + 0.45, kf), Y(hWall + 0.4, kf)], [X(-hw - 0.45, kf), Y(hWall + 0.4, kf)]], 'zone.curtain', 'light');
  } else {
    /* the rear wall, near us: its face, a rim along its top (peach, its light on top) and a shade strip under the rim */
    q([[X(-hw - 0.45, kr), Y(hRear, kr)], [X(hw + 0.45, kr), Y(hRear, kr)], [X(hw + 0.45, kr), Y(-1, kr)], [X(-hw - 0.45, kr), Y(-1, kr)]], wood);
    g.fillStyle = c(wood, 'shade'); g.fillRect(X(-hw - 0.45, kr), Y(-0.2, kr), (X(hw + 0.45, kr) - X(-hw - 0.45, kr)), 0.5 * P.rp * kr);
    g.font = `700 ${Math.round(0.22 * P.rp * kr)}px Fredoka, Outfit, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c('zone.cream'); g.fillText('TINY EXPRESS', X(0, kr), Y(0.4, kr));
    q([[X(-hw - 0.45, kr), Y(hRear + 0.02, kr)], [X(hw + 0.45, kr), Y(hRear + 0.02, kr)], [X(hw + 0.45, kr), Y(hRear - 0.24, kr)], [X(-hw - 0.45, kr), Y(hRear - 0.24, kr)]], 'zone.curtain');
  }
}
/* the train ride: the room slides past in flat layers (the far wall pans a little with the track's curve, the furniture layer more, the floor's boards and the window's light go by with the track, the toys beside
   the track slide by, nearer ones faster), the track curves gently, the engine ahead sways on the curve; the wagon is ours. S.turbo (0..1) speeds the floor up and puffs steam. S.out (0..1): the ride ends, the
   wagon sinks and the riders hop out onto the rug, the floor world's room wiping in from the right. */
export function stageTrain(c2, W, H, S){
  const dx = dxFor(S.n, W), out = Math.max(S.out || 0, S.inn || 0), s = S.z + (S.extra || 0), t = S.t, hopIn = (S.inn || 0) > 0;
  const P = trainCam(W, H, dx, out > 0 ? { hz: lerp(0.45, 0.5, out), feet: lerp(0.83, A.FEET, out), up: 0.6 * (1 - out) } : {}), st = newStage(c2, P, W, H);
  const pan = clamp(trackPan(s), -170, 170), wy = Math.round(wallYOf(trainCam(W, H, dx)));
  /* the far layer (the room: windows, wall, floor) pans a third as far as the nearest */
  const tf = roomPic('trainfar', W, H, dx), farPan = Math.round(pan * 0.33);
  if (tf) c2.drawImage(tf, TRAIN_PADF + farPan, 0, W, H, 0, 0, W, H);
  /* the furniture layer: its own transparent picture, panned more, on the far floor line */
  { const pics = trainMid(W, H), x0 = clamp(((W + 2 * TRAIN_PADM) - W) / 2 - pan * 0.9, 0, 2 * TRAIN_PADM);
    MIDS.forEach((m, i) => { const sx = Math.round(m.x - x0 - MID_PAD); if (pics[i] && sx < W && sx + m.w + 2 * MID_PAD > 0) c2.drawImage(pics[i], sx, wy + 2 - m.h - MID_PAD); }); }
  /* at the start of the ride the floor world's room (the rug's wall) wipes away to the right, at its end the floor world's room (with the city's wall) wipes back in from the right (under the wagon, which
     rises or sinks, and the riders) */
  if (out > 0.02) floorWipe(c2, W, H, dx, smooth(out, 0, 0.9), hopIn ? 'rug' : 'city');
  probe('room copy');
  /* the floor: boards and window light going by with the track (flat bands on the wood) */
  if (out < 0.5){
    const row = 3.2, ph = (((s % row) + row) % row);
    c2.fillStyle = ha(c('zone.rugBoard'), 0.3); c2.beginPath();
    for (let Zz = -ph; Zz < 60; Zz += row) if (Zz > -1.5) addPoly(c2, floorQuad(P, -40, 40, Zz, Zz + 0.16));
    c2.fill();
    c2.fillStyle = ha(c('zone.rugLight'), 0.22); c2.beginPath();
    const per2 = 21, p2 = (((s % per2) + per2) % per2);
    for (let Zz = -p2; Zz < 60; Zz += per2){ const z0 = Math.max(-1.5, Zz + 4), z1 = Math.max(-1.5, Zz + 12); if (z1 > z0) addPoly(c2, floorQuad(P, -22 + (Math.floor((s + Zz) / per2) % 2) * 8, -8, z0, z1)); }
    c2.fill();
  }
  const lat = (Z) => trackLat(s, Z);
  if (out < 0.4) trainTrack(c2, P, s, 1);
  probe('track');
  if (out < 0.4) scenery(st, c2, P, SCENERY.train, s, { lat });
  /* the cat's tail swishes past the window (a surprise at 1:16): a dark tail curling up the pane and back */
  if (Math.abs(t - 76.0) < 2.8) st.push(60, () => catTail(c2, W, TRAIN_PADF + farPan, t));
  /* the engine ahead on the curve, its chimney puffing */
  if (out < 0.4) st.push(12.6, () => {
    put(c2, P, 'engineback', lat(12.5), 12.5, { s: 0.85 });
    const k = P.k(12.5), x0 = sxP(P, lat(12.5), k), y0 = syP(P, 4.9, k);
    c2.fillStyle = c('earth.snow');
    for (let i = 0; i < 4; i++){ const a = (((t * 0.7 + i / 4) % 1) + 1) % 1, r = (0.35 + 0.9 * a) * P.rp * k, x = x0 + (0.2 + a * 1.2) * P.rp * k, y = y0 - a * 2.6 * P.rp * k; c2.globalAlpha = 0.7 * (1 - a); c2.beginPath(); c2.arc(x, y, r, 0, TAU); c2.fill(); }
    c2.globalAlpha = 1;
  });
  const pics = wagonPics(W, H, dx), bob = wagonBob(t, out, H);
  if (pics.back && bob < H) st.push(3.3, () => c2.drawImage(pics.back, 0, pics.yb + bob));
  if (pics.front && bob < H) st.push(-4, () => c2.drawImage(pics.front, 0, pics.yf + bob));
  if (out > 0.45 && !hopIn) scenery(st, c2, P, SCENERY.floor1, CITY0, { alpha: smooth(out, 0.45, 1) });
  const tb = S.turbo || 0;
  if (tb > 0.02) st.after(() => streaks(c2, W, H, P, tb, t));
  return st;
}
/* the floor world's room (the final dash's) revealed from the right edge, by a plain copy of the columns it covers: wall and floor */
function floorWipe(c2, W, H, dx, f, wall = 'dash'){
  const x0 = Math.round(W * (1 - f)); if (x0 >= W) return;
  const { wy } = rowsOf(W, H, dx), wp = roomPic('wall:' + wall, W, H, dx), fp = roomPic('floor:rug', W, H, dx);
  if (wp) c2.drawImage(wp, x0, 0, W - x0, wy, x0, 0, W - x0, wy);
  if (fp) c2.drawImage(fp, x0, 0, W - x0, H - wy, x0, wy, W - x0, H - wy);
}
/* the cat's tail: seen through the middle window of the train room (layer x 940..1170, y 120..450): a thick curved tail that rises, swishes across and goes */
function catTail(c2, W, off, t){
  const x0 = 940 - off, u = (t - 73.2) / 5.6; if (u < 0 || u > 1) return;
  const sway = Math.sin(u * 9) * 70 * Math.sin(u * Math.PI), rise = Math.sin(u * Math.PI);
  c2.save(); c2.beginPath(); c2.rect(x0, 120, 230, 330); c2.clip();
  c2.strokeStyle = c('toy.teddyDeep'); c2.lineWidth = 38; c2.lineCap = 'round'; c2.lineJoin = 'round';
  c2.beginPath(); c2.moveTo(x0 + 30 + 170 * u, 470); c2.bezierCurveTo(x0 + 60 + sway, 470 - 130 * rise, x0 + 190 - sway, 470 - 210 * rise, x0 + 120 + sway * 1.3, 470 - 285 * rise); c2.stroke();
  c2.strokeStyle = c('toy.teddy'); c2.lineWidth = 12; c2.stroke();
  c2.restore();
  void W;
}
/* the wagon's height bob, for the riders (they ride with it) */
export const wagonBob = (t, out = 0, H = 1080) => Math.round(Math.sin(t * 2.2) * 2.5 + out * out * 0.62 * H);
/* speed streaks flying out from the middle, and a puff of steam from the whistle (flat, pale) */
export function streaks(c2, W, H, P, amount, t){
  c2.save(); c2.lineCap = 'round'; c2.strokeStyle = ha(c('earth.snow'), 0.55 * amount); c2.lineWidth = 4; c2.beginPath();
  const cx = P.cx, cy = P.hz + 0.12 * H;
  for (let i = 0; i < 26; i++){ const a = (i / 26) * TAU + 0.2, ph = ((t * 2.4 + i * 0.37) % 1 + 1) % 1, r0 = (0.18 + 0.7 * ph) * W * 0.5, r1 = r0 + (0.05 + 0.22 * ph) * W * 0.5; c2.moveTo(cx + Math.cos(a) * r0 * 1.15, cy + Math.sin(a) * r0 * 0.62); c2.lineTo(cx + Math.cos(a) * r1 * 1.15, cy + Math.sin(a) * r1 * 0.62); }
  c2.stroke();
  /* steam rolling back from the engine's whistle, over the top corners */
  c2.fillStyle = c('earth.snow');
  for (let i = 0; i < 6; i++){ const ph = ((t * 1.3 + i / 6) % 1 + 1) % 1, x = P.cx + (i - 2.5) * 0.13 * W + ph * 80, y = 0.2 * H - ph * 0.12 * H, r = (0.05 + 0.07 * ph) * W; c2.globalAlpha = 0.45 * amount * (1 - ph); c2.beginPath(); c2.arc(x, y, r, 0, TAU); c2.fill(); }
  c2.restore();
}

/* ======================================================================== the moments, laid in a stage from the game's own obstacle list */
/* G: the game (obs, zone, t, players, _dtA(o, i), _ghost(i)). A ball, a crayon, the fallen blocks, the sock, the paint, the leaning stack, the overhead things and the treats. The accent only on the things to deal
   with; the treats are the touch colours with their ink edge, glowing in the dark under the bed. */
export function moments(st, c2, P, G){
  const z = G.zone, n = G.players, t = G.t, v = z.dist / (z.t1 - z.t0), dark = z.id === 'bed', pop = G.popIn;     /* (G.popIn(o, rel): an optional scale for a thing that is arriving, 1 when it is there: the look-off had a boing, removed in 0119; Tiny Dash has none) */
  for (const o of G.obs){
    if (o.zone !== z.id) continue;
    if (o.handle === 'duck'){
      /* overhead things (one across the whole row): the bridge is the stage's own; the hem, the slat and the mobile are here */
      const i0 = o.who[0], rel = G._dtA(o, i0) * v;
      if (o.k === 'bridge' || rel > 80 || rel < -3.2) continue;
      const fa = 1 - smooth(rel, 24, 44);
      if (o.k === 'mobile') st.push(rel, () => drawMobile(c2, P, rel, t));
      else st.push(rel, () => put(c2, P, o.k, 0, A.passZ(rel), { alpha: fa }));
      continue;
    }
    if (o.k === 'gap') continue;                     /* (the shelf-top's own: the plank has the gaps in it) */
    if (o.handle === 'collect') continue;            /* (the train's and the float's stars: the stage drawers) */
    if (o.handle === 'treat'){
      /* a line of sweets or stars floating in the lane at chest height, to be run (or leaned) through */
      for (const i of o.who){
        if (i >= n || o.s[i] >= 4) continue;
        const a0 = G._ghost(i) ? 0.45 : 1;
        for (let j = 0; j < o.n; j++){
          if (o.got && o.got[i] && o.got[i][j]) continue;
          const rel = (G._dtA(o, i) + j * o.gap) * v; if (rel > SEEN || rel < -3) continue;
          const a = a0 * Math.min(1, (SEEN - rel) / 8);
          const bob = 0.1 * Math.sin(t * 5 + i + j), pu = pop ? pop(o, rel) : 1;
          st.push(rel, () => {
            if (o.k === 'star') put(c2, P, dark ? 'starglow' : 'star', o.x, rel, { y: 0.1 + bob, alpha: a, s: 0.85 * pu });
            else put(c2, P, 'sweet' + (Math.round(o.at * 7) + i + j) % 5, o.x, rel, { y: 0.2 + bob, alpha: a, s: 0.8 * pu });
          });
        }
      }
      continue;
    }
    for (const i of o.who){
      if (i >= n) continue;
      const s = o.s[i]; if (s === 2 || s === 5 || s === 4) continue;
      const d = G._dtA(o, i), rel = d * v; if (rel > 90 || rel < -3) continue;
      /* (one that was run into flies off to the side) */
      const gone = s === 3 ? 1 - G.pl[i].bump / 0.7 : 0; if (gone >= 1) continue;
      const a = G._ghost(i) ? 0.45 : 1, X = o.x + (i % 2 ? 14 : -14) * gone, y = 2.5 * Math.sin(Math.PI * gone), pu = pop ? pop(o, rel) : 1;
      st.push(rel, () => {
        if (o.k === 'ball') A.ball(c2, P, X, rel, o.width / 2 * pu, -rel * 1.3 / (o.width / 2));
        else if (o.k === 'crayon') put(c2, P, 'crayon', X, rel, { s: Math.max(o.width, 2.2) / 3.2 * pu, y, alpha: a });
        else if (o.k === 'fallen') put(c2, P, 'fallen', X, rel, { s: Math.max(o.width, 1.8) / 2.3 * pu, alpha: a });
        else if (o.k === 'sock') put(c2, P, 'sock', X, rel, { s: Math.max(o.width, 2.2) / 3.6 * pu, alpha: a });
        else if (o.k === 'paint') A.puddle(c2, P, X, rel, o.width, 1.7);
        else if (o.k === 'tower') put(c2, P, 'stack', X, rel, { alpha: a, s: 1 });
      });
    }
  }
}

/* ======================================================================== warming (the game does a few each frame during the start) */
/* the toys a zone shows (its world's scenery in view, and what the moments and set pieces add), so they can be painted just before the zone: the sprite cache is smaller than all of them together */
const SWEET_NAMES = ['sweet0', 'sweet1', 'sweet2', 'sweet3', 'sweet4'];
const EXTRA_TOYS = {
  start: ['crayonbox', ...SWEET_NAMES, 'star', 'train'], rug: ['crayon', ...SWEET_NAMES, 'star', 'train'], bridge: ['bridgedeck', 'bridgeleg0', 'bridgeleg1', 'train'],
  city: ['stack', 'fallen', 'star', ...SWEET_NAMES, 'tower0', 'tower1', 'tower2', 'tower3', 'tower4'], bed: ['dust', 'sock', 'starglow'], float: ['starsm', 'teddy', 'piggy', 'blocks', 'rings', 'globe', 'clock'],
  shelf: ['piggy', 'globe', 'clock', 'mstar', 'star', 'tower0', 'tower3', 'teddy', 'dollhouse', 'toybox', 'rings', 'blocks'], slide: [...SWEET_NAMES], train: ['engineback', 'star', 'starsm'],
  dash: [...SWEET_NAMES, 'star'], finish: []
};
export function zoneToys(id){
  const z = zone(id), names = new Set(EXTRA_TOYS[id] || []);
  for (const [k, , S] of SCENERY[z.world] || []) if (S >= z.base - 2 && S <= z.base + z.dist + 62) names.add(k);
  return [...names];
}
/* what to paint before a zone: its toys, and the wagon where it is used */
export function zoneWarm(id, W, H, n){
  const dx = dxFor(n, W), list = zoneToys(id).map(name => () => A.warmToy(name));
  if (id === 'bridge' || id === 'train') list.push(() => wagonPics(W, H, dx));
  if (id === 'float') list.push(() => faceBooks(W, Math.round(FACE_B * H)));
  if (id === 'bridge' || id === 'train') list.push(() => trainMid(W, H));
  return list;
}
/* the rooms: painted once, in the first seconds (they are not in the sprite cache, they are kept) */
export function roomsWarm(W, H, n){
  const dx = dxFor(n, W);
  return ['wall:rug', 'floor:rug', 'wall:dash', 'floor:dash', 'wall:city', 'bed', 'shelf', 'trainfar'].map(k => () => roomPic(k, W, H, dx));
}
void zone; void EL; void RR;
