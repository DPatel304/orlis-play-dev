/* Cubo's Board Game, the 2.5D look: the board drawn in 2D at one fixed angle (the owner's mock, docs/party-path/). The land (the high ground, the dip to the river,
   the paths, the water, the spaces and the pond) is painted once into a big picture; each frame the camera pans and zooms over it (the angle never turns, so that is
   exact), and the standing pieces (trees, bushes, the cottage, the animals) and the Cubos are drawn on top, back to front. */
import { color, alpha, pic, aiOn, drawPic, body, crew } from '../../../kit/index.js';
import { elev, streamX, RW, ZC, RUNL, LADX, U3, sceneryOf, PIECES } from './board.js';

export const K = 0.62, E = 0.8;                  /* the angle: how much Z shrinks, and how much height lifts */
const X0 = -20, X1 = 20, Z0 = -13, Z1 = 13, SB = 96;   /* the baked picture: the world it covers, and its pixels a board unit */

const hex = (n) => { const v = parseInt(color(n).slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };

export class View25D {
  constructor(board){ this.board = board; this.scenery = sceneryOf(board); this.base = null; this.cam = { x: 0, z: -1.4, s: 58 }; this.W = 1920; this.H = 1080; }
  get ready(){ return !!this.base; }
  /* screen point of a board point, for this frame's camera */
  P(X, Z, h = 0){ const s = this.cam.s * this.H / 1080; return [this.W / 2 + (X - this.cam.x) * s, this.H / 2 + (Z - this.cam.z) * s * K - h * s * E]; }
  /* the camera looking at a board point (its height lifted into view), at zoom s (pixels a unit on a 1080 screen) */
  look(X, Z, s){ return { x: X, z: Z - elev(X, Z) * E / K, s }; }

  _bake(){
    if (typeof document === 'undefined' || !PIECES.every(aiOn)) return false;
    const bw = Math.ceil((X1 - X0) * SB), top = Math.ceil(3.2 * E * SB), bh = Math.ceil((Z1 - Z0) * SB * K) + top;
    const cv = document.createElement('canvas'); cv.width = bw; cv.height = bh; const c = cv.getContext('2d');
    this.top = top;
    /* the ground's look as a grid: sand where a path is, water where the river is */
    const G = 0.08, GW = Math.ceil((X1 - X0) / G), GH = Math.ceil((Z1 - Z0) / G), mask = new Uint8Array(GW * GH);
    const gi = (X, Z) => { const i = Math.floor((X - X0) / G), j = Math.floor((Z - Z0) / G); return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i; };
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++){ const X = i * G + X0, Z = j * G + Z0; if (Math.abs(X - streamX(Z)) < RW) mask[j * GW + i] = 3; }
    for (const L of this.board.lines) for (const [X, Z] of L){
      if (Math.abs(X - streamX(Z)) < RW + 0.25 || (Z > ZC - 0.5 && Z < ZC + RUNL + 0.4 && Math.abs(X - LADX) < 1.2)) continue;
      for (let dz = -0.75; dz <= 0.75; dz += G) for (let dx = -0.75; dx <= 0.75; dx += G){ const r = Math.hypot(dx, dz), k = gi(X + dx, Z + dz); if (k < 0) continue; if (r < 0.62) mask[k] = 1; else if (r < 0.74 && mask[k] === 0) mask[k] = 2; }
    }
    /* the painted grass, sampled as a texture */
    const gim = pic('grass-top'), gc = document.createElement('canvas'); gc.width = gim.width; gc.height = gim.height; const gx = gc.getContext('2d'); gx.drawImage(gim, 0, 0);
    const gpx = gx.getImageData(0, 0, gc.width, gc.height).data, TILE = 4.2;
    const SAND = hex('earth.sand'), EDGE = hex('earth.bark').map((v, i) => (v + hex('earth.sand')[i]) / 2), WATER = hex('touch.lagoon'), FACE = hex('meadow.deep'), BASE = hex('meadow.grass');
    const ground = (X, Z, slope, out) => {
      const m = mask[gi(X, Z)] || 0;
      if (m === 1 || m === 2 || m === 3){ const k = m === 1 ? SAND : m === 2 ? EDGE : WATER; out[0] = k[0]; out[1] = k[1]; out[2] = k[2]; return; }
      const u = ((X / TILE % 1) + 1) % 1, v = ((Z / TILE % 1) + 1) % 1, k = (Math.floor(v * gc.height) * gc.width + Math.floor(u * gc.width)) * 4;
      const t = slope > 0.02 ? Math.min(0.7, slope * 1.3) : 0;
      for (let i = 0; i < 3; i++) out[i] = ((gpx[k + i] * 0.55 + BASE[i] * 0.45) * (1 - t) + FACE[i] * t) * 1.08;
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
    /* flat things: the pond */
    for (const f of this.scenery) if (f.kind === 'flat'){ const [x, y] = B(f.X, f.Z, 0), im = pic(f.id), w = f.h * SB; c.drawImage(im, x - w / 2, y - w * K / 2, w, w * K); }
    /* the spaces: plain green with a white rim and a little thickness; in the river, a lily pad */
    for (const sp of this.board.spaces){
      const [x, y] = B(sp.X, sp.Z, elev(sp.X, sp.Z)), rx = 0.62 * SB, ry = rx * K, th = 0.14 * SB;
      if (sp.start){ /* the START tile: a bigger white tile with a sky-blue rim and the word */
        const RX = 1.55 * SB, RZ = 0.95 * SB * K; c.fillStyle = color('shade.light'); c.beginPath(); c.ellipse(x, y + th, RX, RZ, 0, 0, 7); c.fill();
        c.fillStyle = color('touch.skyBlue'); c.beginPath(); c.ellipse(x, y, RX, RZ, 0, 0, 7); c.fill();
        c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(x, y - th * 0.15, RX * 0.9, RZ * 0.86, 0, 0, 7); c.fill();
        c.save(); c.font = `700 ${Math.round(SB * 0.34)}px Fredoka`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('touch.skyBlue'); c.translate(x, y + RZ * 0.5); c.scale(1, K * 1.15); c.fillText('START', 0, 0); c.restore();
        continue; }
      if (sp.wet){ const im = pic('lily-pad-flower'), w = 1.45 * SB; c.drawImage(im, x - w / 2, y - w * K * 0.55, w, w * im.height / im.width * K * 1.1); continue; }
      c.fillStyle = color('shade.light'); c.beginPath(); c.ellipse(x, y + th, rx, ry, 0, 0, 7); c.fill();
      c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
      c.fillStyle = color('meadow.fresh'); c.beginPath(); c.ellipse(x, y - th * 0.15, rx * 0.86, ry * 0.86, 0, 0, 7); c.fill();
    }
    this.base = cv; this.B0 = B;
    return true;
  }

  /* scene: { kids: [{ seat, X, Z, air, pose, look }], gold: space index, t } */
  draw(c, W, H, scene){
    this.W = W; this.H = H;
    if (!this.base) this._bake();
    if (!this.base){ c.fillStyle = color('meadow.grass'); c.fillRect(0, 0, W, H); return; }
    const s = this.cam.s * H / 1080, k = s / SB, [bx, by] = this.B0(this.cam.x, this.cam.z, 0);
    c.save(); c.fillStyle = color('meadow.grass'); c.fillRect(0, 0, W, H);
    c.translate(W / 2, H / 2); c.scale(k, k); c.drawImage(this.base, -bx, -by); c.restore();
    /* the golden space glows */
    if (scene.gold != null){ const g = this.board.spaces[scene.gold], [x, y] = this.P(g.X, g.Z, elev(g.X, g.Z)), rx = 0.62 * s * 0.86, pulse = 0.5 + 0.5 * Math.sin(scene.t * 4);
      c.save(); c.fillStyle = alpha('touch.sunflower', 0.25 + 0.2 * pulse); c.beginPath(); c.ellipse(x, y, rx * 1.6, rx * 1.6 * K, 0, 0, 7); c.fill();
      c.fillStyle = color('touch.sunflower'); c.beginPath(); c.ellipse(x, y - 0.02 * s, rx, rx * K, 0, 0, 7); c.fill(); c.restore(); }
    /* the standing things and the Cubos, back to front */
    const list = [];
    for (const f of this.scenery) if (f.kind !== 'flat') list.push({ z: f.kind === 'fly' ? f.Z + 5 : f.Z, f });
    for (const kd of scene.kids || []) list.push({ z: kd.Z + 0.05, kd });
    list.sort((a, b) => a.z - b.z);
    for (const it of list){
      if (it.f){ const f = it.f, alt = f.kind === 'fly' ? f.alt + 0.15 * Math.sin(scene.t * 2 + f.X) : 0, [gx, gy] = this.P(f.X, f.Z, elev(f.X, f.Z)), [x, y] = this.P(f.X, f.Z, elev(f.X, f.Z) + alt);
        if (!f.noShadow){ c.fillStyle = alpha('shade.shadow', f.kind === 'fly' ? 0.1 : 0.18); c.beginPath(); c.ellipse(gx, gy, f.h * s * 0.25, f.h * s * 0.08, 0, 0, 7); c.fill(); }
        c.save(); if (f.flip){ c.translate(x, 0); c.scale(-1, 1); c.translate(-x, 0); }
        if (f.id === 'squirrel-run'){ const im = pic(f.id), h = f.h * s; if (im) c.drawImage(im, x - h * im.width / im.height / 2, y - h, h * im.width / im.height, h); }
        else drawPic(c, f.id, x, f.kind === 'fly' ? y : y - f.h * s * 0.5, f.h * s);
        c.restore(); continue; }
      const kd = it.kd, [gx, gy] = this.P(kd.X, kd.Z, elev(kd.X, kd.Z)), [x, y] = this.P(kd.X, kd.Z, elev(kd.X, kd.Z) + (kd.air || 0)), h = 1.5 * s * E;
      c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(gx, gy, h * 0.22, h * 0.08, 0, 0, 7); c.fill();
      body(c, x, y, h, kd.look || crew.lookOf(kd.seat), scene.t + kd.seat, kd.pose || 'stand');
      kd.top = [x, y - h];
    }
  }
}
export { U3 };
