/* Cubo's Board Game, the 2.5D look: the board drawn in 2D at one fixed angle (the owner's mock, docs/party-path/). The land (the high ground, the dip to the river,
   the paths, the water, the spaces and the pond) is painted once into a big picture; each frame the camera pans and zooms over it (the angle never turns, so that is
   exact), and the standing pieces (trees, bushes, the cottage, the animals) and the Cubos are drawn on top, back to front. */
import { color, alpha, pic, aiOn, drawPic, body, crew, newCanvas, BOARD_TILT, SEASONS, boardGround, boardRoad, boardSpace } from '../../../kit/index.js';
import { elev, streamX, RW, ZC, RUNL, LADX, U3, sceneryOf, PIECES, flyAt } from './board.js';

/* an egg sits on every space (the playtest, 2026-12-16: the board was plain, with nothing on the spaces to aim for): landing pops it off (into the child's
   basket) and a new one grows back over EGG_BACK seconds; a big basket of eggs stands where everyone begins. EGG_H: an egg's height (board units). */
export const EGG_BACK = 3, EGG_H = 1.35;
/* how grown the egg on space i is, 0..1: popped off when a Cubo lands (scene.taken[i]: when), back over EGG_BACK seconds */
export function eggGrown(scene, i){
  const gone = scene.taken && scene.taken[i] != null ? (scene.now ?? scene.t) - scene.taken[i] : Infinity, g = gone < 0.25 ? 0 : Math.min(1, (gone - 0.25) / (EGG_BACK - 0.25)); return g * g * (3 - 2 * g);
}
const EGG_TINTS = [0, 0.12, -0.1, 0.06];
export const EGG_COLS = ['touch.bubblegum', 'touch.sunflower', 'touch.skyBlue', 'touch.mint', 'touch.tangerine', 'touch.cherry'];
/* a painted Spring egg, standing: its colour, a white zigzag band and a shine (h: its height in pixels, (x, y) its middle) */
export function springEgg(c, x, y, h, n){
  const w = h * 0.74, ink = color('shade.ink');
  c.save(); c.translate(x, y);
  const shape = () => { c.beginPath(); c.moveTo(0, -h / 2); c.bezierCurveTo(w * 0.62, -h / 2, w * 0.56, h / 2, 0, h / 2); c.bezierCurveTo(-w * 0.56, h / 2, -w * 0.62, -h / 2, 0, -h / 2); c.closePath(); };
  shape(); c.fillStyle = color(EGG_COLS[n % EGG_COLS.length]); c.fill();
  c.save(); shape(); c.clip();
  c.strokeStyle = color('earth.snow'); c.lineWidth = Math.max(1.5, h * 0.09); c.lineJoin = 'round'; c.beginPath();
  for (let q = 0; q <= 6; q++){ const px = -w / 2 + q * w / 6, py = h * 0.06 + (q % 2 ? -h * 0.07 : h * 0.07); q ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
  c.fillStyle = alpha('earth.snow', 0.55); c.beginPath(); c.ellipse(-w * 0.16, -h * 0.2, w * 0.09, h * 0.12, -0.4, 0, 7); c.fill();
  c.restore();
  shape(); c.lineWidth = Math.max(1.5, h * 0.045); c.strokeStyle = ink; c.stroke();
  c.restore();
}
/* the big basket of eggs where everyone begins: a woven brown basket with a handle, eggs heaped in it */
function eggBasket(c, x, y, h){
  const w = h * 1.25, ink = color('shade.ink'), lw = Math.max(2, h * 0.03);
  c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = color('earth.bark'); c.lineWidth = h * 0.07; c.beginPath(); c.ellipse(0, -h * 0.42, w * 0.42, h * 0.5, 0, Math.PI, 0); c.stroke();
  c.strokeStyle = ink; c.lineWidth = lw; c.beginPath(); c.ellipse(0, -h * 0.42, w * 0.42 + h * 0.035, h * 0.5 + h * 0.035, 0, Math.PI, 0); c.stroke();
  for (let n = 0; n < 6; n++) springEgg(c, (n - 2.5) * w * 0.15, -h * 0.47 - (n % 2) * h * 0.1, h * 0.36, n + 1);
  c.beginPath(); c.moveTo(-w / 2, -h * 0.45); c.lineTo(w / 2, -h * 0.45); c.lineTo(w * 0.38, 0); c.quadraticCurveTo(0, h * 0.08, -w * 0.38, 0); c.closePath();
  c.fillStyle = color('earth.bark'); c.fill(); c.lineWidth = lw; c.strokeStyle = ink; c.stroke();
  c.save(); c.clip(); c.strokeStyle = alpha('earth.sand', 0.7); c.lineWidth = h * 0.035;
  for (let r = 1; r < 4; r++){ c.beginPath(); c.moveTo(-w / 2, -h * 0.45 + r * h * 0.11); c.lineTo(w / 2, -h * 0.45 + r * h * 0.11); c.stroke(); }
  c.restore();
  c.fillStyle = color('touch.bubblegum'); c.beginPath(); c.roundRect(-w * 0.52, -h * 0.5, w * 1.04, h * 0.1, h * 0.05); c.fill(); c.stroke();
  c.restore();
}
export const K = BOARD_TILT, E = 0.8, TILE = 0.62;                  /* the angle: how much Z shrinks, and how much height lifts */
const X0 = -20, X1 = 20, Z0 = -13, Z1 = 13, SB = 96;   /* the baked picture: the world it covers, and its pixels a board unit */

/* a soft shadow on the ground: darkest under the thing, fading to nothing (painted once, kept) */
let SOFT = null;
function shadow(c, x, y, rx, ry, a){
  if (!SOFT && (SOFT = newCanvas(128, 128))){ const g = SOFT.getContext('2d'), k = g.createRadialGradient(64, 64, 8, 64, 64, 64); k.addColorStop(0, alpha('shade.shadow', 1)); k.addColorStop(0.55, alpha('shade.shadow', 0.55)); k.addColorStop(1, alpha('shade.shadow', 0)); g.fillStyle = k; g.fillRect(0, 0, 128, 128); }
  if (!SOFT) return;
  c.save(); c.globalAlpha *= a; c.drawImage(SOFT, x - rx, y - ry, rx * 2, ry * 2); c.restore();
}
const hex = (n) => { const v = parseInt(color(n).slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };

export class View25D {
  constructor(board){ this.board = board; this.wait = [0, -0.2];   /* where the Cubos wait beside the start */
    this.scenery = sceneryOf(board); this.base = null; this.cam = { x: 0, z: -1.4, s: 58 }; this.W = 1920; this.H = 1080; }
  get ready(){ return !!this.base; }
  /* screen point of a board point, for this frame's camera */
  P(X, Z, h = 0){ const s = this.cam.s * this.H / 1080; return [this.W / 2 + (X - this.cam.x) * s, this.H / 2 + (Z - this.cam.z) * s * K - h * s * E]; }
  /* the camera looking at a board point (its height lifted into view), at zoom s (pixels a unit on a 1080 screen) */
  look(X, Z, s){ return { x: X, z: Z - elev(X, Z) * E / K, s }; }

  _bake(){
    if (!PIECES.every(aiOn)) return false;
    const bw = Math.ceil((X1 - X0) * SB), top = Math.ceil(3.2 * E * SB), bh = Math.ceil((Z1 - Z0) * SB * K) + top;
    const cv = newCanvas(bw, bh); if (!cv) return false; const c = cv.getContext('2d');
    this.top = top;
    /* the ground's look as a grid: sand where a path is, water where the river is */
    const G = 0.08, GW = Math.ceil((X1 - X0) / G), GH = Math.ceil((Z1 - Z0) / G), mask = new Uint8Array(GW * GH);
    const gi = (X, Z) => { const i = Math.floor((X - X0) / G), j = Math.floor((Z - Z0) / G); return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i; };
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++){ const X = i * G + X0, Z = j * G + Z0; if (Math.abs(X - streamX(Z)) < RW) mask[j * GW + i] = 3; }
    const square = this.board.kind === 'square';   /* (its road is the shared board look's, below) */
    if (!square) for (const L of this.board.lines) for (const [X, Z] of L){
      if (Math.abs(X - streamX(Z)) < RW + 0.25 || (Z > ZC - 0.5 && Z < ZC + RUNL + 0.4 && Math.abs(X - LADX) < 1.2)) continue;
      for (let dz = -0.75; dz <= 0.75; dz += G) for (let dx = -0.75; dx <= 0.75; dx += G){ const r = Math.hypot(dx, dz), k = gi(X + dx, Z + dz); if (k < 0) continue; if (r < 0.62) mask[k] = 1; else if (r < 0.74 && mask[k] === 0) mask[k] = 2; }
    }
    /* the painted grass, sampled as a texture */
    const gim = pic('grass-top'), gc = newCanvas(gim.width, gim.height); const gx = gc.getContext('2d'); gx.drawImage(gim, 0, 0);
    const gpx = gx.getImageData(0, 0, gc.width, gc.height).data, GRASS = 4.2;
    const SAND = hex('earth.sand'), EDGE = hex('earth.bark').map((v, i) => (v + hex('earth.sand')[i]) / 2), WATER = hex('touch.lagoon'), FACE = hex('meadow.deep'), BASE = hex('meadow.lawn');   /* calm grass (the owner, 2026-12-15: "the grass is too busy"): mostly one soft lawn, a little of the painted grass */
    const ground = (X, Z, slope, out) => {
      const m = mask[gi(X, Z)] || 0;
      if (m === 1 || m === 2 || m === 3){ const k = m === 1 ? SAND : m === 2 ? EDGE : WATER; out[0] = k[0]; out[1] = k[1]; out[2] = k[2]; return; }
      const u = ((X / GRASS % 1) + 1) % 1, v = ((Z / GRASS % 1) + 1) % 1, k = (Math.floor(v * gc.height) * gc.width + Math.floor(u * gc.width)) * 4;
      const t = slope > 0.02 ? Math.min(0.7, slope * 1.3) : 0;
      for (let i = 0; i < 3; i++) out[i] = ((gpx[k + i] * 0.25 + BASE[i] * 0.75) * (1 - t) + FACE[i] * t) * 1.04;
    };
    /* the land, column by column, front to back (a pixel is the nearest land that reaches it) */
    const img = c.createImageData(bw, bh), d = img.data, col = [0, 0, 0], dz = 0.6 / (SB * K);
    for (let px = 0; px < bw; px++){
      const X = X0 + px / SB; let ymin = bh;
      for (let Z = Z1; Z > Z0 - 3.2; Z -= dz){
        const e = elev(X, Z), y = Math.floor(top + (Z - Z0) * SB * K - e * SB * E);
        if (y < ymin){ ground(X, Z, (e - elev(X, Z + 0.2)) / 0.2, col); const r = Math.min(255, col[0]), g = Math.min(255, col[1]), b = Math.min(255, col[2]);
          for (let yy = Math.max(0, y); yy < ymin; yy++){ const o = (yy * bw + px) * 4; d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255; }
          ymin = y; if (ymin <= 0) break; }
      }
    }
    c.putImageData(img, 0, 0);
    const B = (X, Z, h = 0) => [(X - X0) * SB, top + (Z - Z0) * SB * K - h * SB * E];
    if (square){
      const at = this.board.spaces.filter(sp => !sp.ground), [x0, y0] = B(at[0].X, at[0].Z), far = at.reduce((m, sp) => sp.X + sp.Z > m.X + m.Z ? sp : m), [x1, y1] = B(far.X, far.Z);
      boardGround(c, bw / 2 - 8 * SB, top, 16 * SB, bh - top, SEASONS.spring); boardRoad(c, x0, y0, x1, y1, TILE * SB, SEASONS.spring);
    }
    /* flat things: the pond */
    for (const f of this.scenery) if (f.kind === 'flat'){ const [x, y] = B(f.X, f.Z, 0), im = pic(f.id), w = f.h * SB; c.drawImage(im, x - w / 2, y - w * K / 2, w, w * K); }
    /* the spaces (the shared board look, ui/board-game.js); in the river, a lily pad */
    for (const sp of this.board.spaces){
      const [x, y] = B(sp.X, sp.Z, elev(sp.X, sp.Z));
      if (sp.ground) continue;   /* (where everyone begins: just the grass) */
      if (sp.wet){ const im = pic('lily-pad-flower'), w = 1.45 * SB; c.drawImage(im, x - w / 2, y - w * K * 0.55, w, w * im.height / im.width * K * 1.1); continue; }
      boardSpace(c, x, y, TILE * SB, SEASONS.spring);
    }
    this.base = cv; this.B0 = B;
    return true;
  }

  /* scene: { kids: [{ seat, X, Z, air, pose, look }], t } */
  draw(c, W, H, scene){
    this.W = W; this.H = H;
    if (!this.base) this._bake();
    if (!this.base){ c.fillStyle = color('meadow.grass'); c.fillRect(0, 0, W, H); return; }
    const s = this.cam.s * H / 1080, k = s / SB, [bx, by] = this.B0(this.cam.x, this.cam.z, 0);
    c.save(); c.fillStyle = color('meadow.grass'); c.fillRect(0, 0, W, H);
    c.translate(W / 2, H / 2); c.scale(k, k); c.drawImage(this.base, -bx, -by); c.restore();
    /* the standing things and the Cubos, back to front */
    const list = [];
    for (const f of this.scenery) if (f.kind !== 'flat') list.push({ z: f.kind === 'fly' ? f.Z + 5 : f.Z, f });
    for (const sp of this.board.spaces) if (!sp.ground) list.push({ z: sp.Z - 0.02, sp });
    const st = this.board.spaces.find(sp => sp.ground); const bk = this.board.basket || (st && [st.X - 2.1, st.Z - 0.2]); if (bk) list.push({ z: bk[1], basket: bk });
    for (const kd of scene.kids || []) list.push({ z: kd.Z + 0.05, kd });
    list.sort((a, b) => a.z - b.z);
    for (const it of list){
      if (it.sp){ const sp = it.sp, k = eggGrown(scene, sp.i); if (k <= 0.02) continue;
        const [x, y] = this.P(sp.X, sp.Z, elev(sp.X, sp.Z)), h = EGG_H * s * E * k, bob = Math.sin(scene.t * 2 + sp.i) * h * 0.03;
        c.save(); c.translate(x, y - h * 0.42 + bob); c.rotate(EGG_TINTS[sp.i % 4] * 1.5); springEgg(c, 0, 0, h, sp.i); c.restore(); continue; }
      if (it.basket){ const [X, Z] = it.basket, [x, y] = this.P(X, Z, elev(X, Z)), h = 1.5 * s * E;
        shadow(c, x, y, h * 0.62, h * 0.2, 0.4);
        eggBasket(c, x, y, h * 0.8); continue; }
      if (it.f){ const f0 = it.f, fl = f0.kind === 'fly' ? flyAt(f0, scene.t) : null, f = fl ? { ...f0, X: fl.X, Z: fl.Z, flip: fl.flip, id: fl.id } : f0, alt = fl ? fl.alt : 0;
        const [gx, gy] = this.P(f.X, f.Z, elev(f.X, f.Z)), [x, y] = this.P(f.X, f.Z, elev(f.X, f.Z) + alt);
        if (!f.noShadow) shadow(c, gx, gy, f.h * s * 0.32, f.h * s * 0.1, f.kind === 'fly' ? 0.2 : 0.4);
        c.save(); if (f.flip){ c.translate(x, 0); c.scale(-1, 1); c.translate(-x, 0); }
        if (fl && f.id === 'butterfly'){ c.translate(x, 0); c.scale(fl.flap, 1); c.translate(-x, 0); }
        if (f.id === 'squirrel-run'){ const im = pic(f.id), h = f.h * s; if (im) c.drawImage(im, x - h * im.width / im.height / 2, y - h, h * im.width / im.height, h); }
        else drawPic(c, f.id, x, f.kind === 'fly' ? y : y - f.h * s * 0.5, f.h * s);
        c.restore(); continue; }
      const kd = it.kd, [gx, gy] = this.P(kd.X, kd.Z, elev(kd.X, kd.Z)), [x, y] = this.P(kd.X, kd.Z, elev(kd.X, kd.Z) + (kd.air || 0)), h = 1.5 * s * E;
      shadow(c, gx, gy, h * 0.3, h * 0.11, 0.45);
      body(c, x, y, h, kd.look || crew.lookOf(kd.seat), scene.t + kd.seat, kd.pose || 'stand');
      kd.top = [x, y - h];
    }
  }
}
export { U3 };
