/* Style B: soft 2D. The playroom's scene and objects as style A has them (the same camera and measures, the same toys where they stand, the same moments), painted soft: soft-art.js has the
   painter (rounded shapes, gradients inside objects, highlight and rim light, soft contact shadows, pastel scenery, a gentle depth fade) and every toy; this file has the two baked rooms
   (a pale wall with a window, curtains and bunting, a wood floor with a mint rug) and the four stage drawers of the slice (start, rug, bridge, finish). Still plain 2D canvas, no 3D.
   Everything is baked: a room is one opaque picture copied 1:1, a toy or a runner is a sprite, only the rug's stripes and the turning ball are drawn live. */
import * as A from '../games/playroom-art.js';
import { color } from '../games/assets/palette.js';
import * as Z from '../games/playroom-zones.js';
import { art as tdArt, LEAP } from '../games/tiny-dash-stages.js';
import { SCENERY, TRACK_S, BOX0, BRIDGE, BOX, CITY0 } from '../games/tiny-dash-route.js';
import { crew } from '../ui/crew.js';
import { ZONE_IDS, BRIDGE_AT, bridgeAhead } from './slice.js';
import * as S from './soft-art.js';

const { RR, PG, sxP, syP, mix, ha, smooth, floorQuad, camera, TAU } = A;
const { pas, lite, shade, soft } = S;
const nm = (n) => color(n);

/* ---------- the rooms ---------- */
const wallY = (P) => Math.round(P.hz + P.cam * P.rp * P.k(70));
/* the wall: a pale wash, the warm light from the window, the window with its soft frame and its shaft of light, curtains, bunting, a skirting board */
function paintWall(g, W, wy, mirror){
  const top = pas('zone.rugWall', 0.12), low = pas('zone.rugWallLow', 0.2);
  const gr = g.createLinearGradient(0, 0, 0, wy); gr.addColorStop(0, top); gr.addColorStop(1, low); g.fillStyle = gr; g.fillRect(0, 0, W, wy);
  const ww = 440, wh = 300, wx = mirror ? W - 130 - ww : 130, wyy = 170, cx = wx + ww / 2, cy = wyy + wh / 2;
  const bloom = g.createRadialGradient(cx, cy, 40, cx, cy, 820); bloom.addColorStop(0, ha(nm('zone.rugLight'), 0.55)); bloom.addColorStop(1, ha(nm('zone.rugLight'), 0)); g.fillStyle = bloom; g.fillRect(0, 0, W, wy);
  const cream = pas('zone.cream', 0);
  /* the window: a soft frame round two panes of sky, a cross of bars, a sill */
  soft(g, RR(wx - 18, wyy - 18, ww + 36, wh + 40, 30), cream, { lite: 0.2, hr: 0.5 });
  const sky = g.createLinearGradient(0, wyy, 0, wyy + wh); sky.addColorStop(0, pas('zone.rugSky', 0.05)); sky.addColorStop(1, lite(pas('zone.rugSky', 0.1), 0.55));
  g.fillStyle = sky; g.beginPath(); g.roundRect(wx, wyy, ww, wh, 16); g.fill();
  g.save(); g.beginPath(); g.roundRect(wx, wyy, ww, wh, 16); g.clip();
  g.fillStyle = ha(nm('earth.snow'), 0.75); for (const [x, y, r] of [[wx + ww * 0.28, wyy + wh * 0.3, 46], [wx + ww * 0.62, wyy + wh * 0.22, 36], [wx + ww * 0.78, wyy + wh * 0.42, 54]]){ g.beginPath(); g.ellipse(x, y, r * 1.7, r, 0, 0, TAU); g.ellipse(x - r * 0.9, y + r * 0.2, r * 1.1, r * 0.7, 0, 0, TAU); g.ellipse(x + r * 0.9, y + r * 0.25, r * 1.2, r * 0.7, 0, 0, TAU); g.fill(); }
  g.restore();
  soft(g, RR(wx + ww / 2 - 8, wyy, 16, wh, 8), cream, { hi: false });
  soft(g, RR(wx, wyy + wh * 0.48, ww, 16, 8), cream, { hi: false });
  soft(g, RR(wx - 28, wyy + wh + 12, ww + 56, 24, 12), cream, { lite: 0.2 });
  const shaft = g.createLinearGradient(wx, wyy + wh, wx + (mirror ? -260 : 260), wy + 120);
  shaft.addColorStop(0, ha(nm('zone.rugLight'), 0.32)); shaft.addColorStop(1, ha(nm('zone.rugLight'), 0));
  g.fillStyle = shaft; g.beginPath(); g.moveTo(wx + 30, wyy + wh + 36); g.lineTo(wx + ww - 30, wyy + wh + 36); g.lineTo(wx + ww + (mirror ? -330 : 330), wy + 140); g.lineTo(wx + (mirror ? -330 : 330) + 40, wy + 140); g.closePath(); g.fill();
  /* the curtains: soft drapes with folds, tied back, on a rod */
  soft(g, RR(wx - 120, wyy - 62, ww + 240, 16, 8), pas('zone.rugBoard', 0.3), { hi: false });
  const drape = (x0, dir) => {
    const p = new Path2D(); p.moveTo(x0, wyy - 52); p.lineTo(x0 + dir * 120, wyy - 52);
    p.bezierCurveTo(x0 + dir * 104, wyy + wh * 0.3, x0 + dir * 78, wyy + wh * 0.52, x0 + dir * 112, wyy + wh + 50); p.lineTo(x0, wyy + wh + 50); p.closePath();
    return [p, { x: Math.min(x0, x0 + dir * 120), y: wyy - 52, w: 120, h: wh + 102 }];
  };
  for (const [x0, dir] of [[wx - 6, -1], [wx + ww + 6, 1]]){
    const d = drape(x0, dir), hex = pas('zone.curtain', 0.3);
    soft(g, d, hex, { lite: 0.25, hr: 0.5 });
    g.save(); g.clip(d[0]); g.fillStyle = ha(shade(hex, 0.3), 0.18); for (const f of [0.3, 0.62]){ g.beginPath(); g.roundRect(x0 + dir * 120 * f - 6, wyy - 52, 12, wh + 110, 6); g.fill(); } g.restore();
    soft(g, [(() => { const q = new Path2D(); q.ellipse(x0 + dir * 70, wyy + wh * 0.5 + 6, 22, 16, 0, 0, TAU); return q; })(), { x: x0 + dir * 70 - 22, y: wyy + wh * 0.5 - 10, w: 44, h: 32 }], pas('zone.rugGold', 0.2), { rim: false });
  }
  /* the bunting: a sagging string, a soft rounded pennant every 46 px */
  const x0 = mirror ? 70 : 660, x1 = mirror ? W - 660 : W - 70, sag = (x) => 214 + Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 60;
  g.strokeStyle = pas('zone.rugBoard', 0.3); g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); for (let x = x0; x <= x1; x += 20){ if (x > x0) g.lineTo(x, sag(x)); else g.moveTo(x, sag(x)); } g.stroke();
  const cols = ['zone.rugTealLight', 'zone.curtain', 'zone.rugGold', 'zone.cream'];
  for (let i = 0, x = x0 + 30; x < x1 - 20; i++, x += 46){
    const y = sag(x), hex = pas(cols[i % 4], 0.12), pg = PG([[x - 17, y + 4], [x + 17, y + 4], [x, y + 44]]);
    g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = hex; g.stroke(pg[0]); soft(g, pg, hex, { hr: 0.5, rim: false });
  }
  /* the skirting board */
  const sb = g.createLinearGradient(0, wy - 26, 0, wy); sb.addColorStop(0, lite(pas('zone.rugBoard', 0.35), 0.35)); sb.addColorStop(1, shade(pas('zone.rugBoard', 0.35), 0.18)); g.fillStyle = sb; g.fillRect(0, wy - 26, W, 26);
  const hz = g.createLinearGradient(0, wy - 90, 0, wy + 120); hz.addColorStop(0, ha(low, 0)); hz.addColorStop(0.45, ha(low, 0.5)); hz.addColorStop(1, ha(low, 0)); g.fillStyle = hz; g.fillRect(0, wy - 90, W, 210);
}
/* the floor: soft wood to the far wall's haze, plank lines running to the horizon, the rug with its soft shadow, and the room's light */
function paintFloor(g, W, H, P, wy){
  const far = pas('zone.rugWoodFar', 0.2), nearWood = pas('zone.rugWood', 0.08);
  const gr = g.createLinearGradient(0, wy, 0, H); gr.addColorStop(0, far); gr.addColorStop(0.35, lite(nearWood, 0.12)); gr.addColorStop(1, shade(nearWood, 0.1)); g.fillStyle = gr; g.fillRect(0, wy, W, H - wy);
  g.strokeStyle = ha(shade(nearWood, 0.35), 0.1); g.lineWidth = 2;
  const k70 = P.k(70), k3 = P.k(-3);
  for (let X = -64; X <= 64; X += 3.2){ g.beginPath(); g.moveTo(sxP(P, X, k70), syP(P, 0, k70)); g.lineTo(sxP(P, X, k3), syP(P, 0, k3)); g.stroke(); }
  /* the rug: a soft shadow round it, a lighter band, the mint field, a cream line */
  const poly = (x0, x1) => { const q = floorQuad(P, x0, x1, -3, 62); g.beginPath(); g.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) g.lineTo(q[i][0], q[i][1]); g.closePath(); };
  poly(-A.RUG_X, A.RUG_X); g.save(); g.shadowColor = ha(nm('shade.shadow'), 0.32); g.shadowBlur = 36; g.shadowOffsetY = 8; g.fillStyle = pas('zone.rugBand', 0.1); g.fill(); g.restore();
  const rg = g.createLinearGradient(0, wy, 0, H); rg.addColorStop(0, lite(pas('zone.rugBand', 0.14), 0.3)); rg.addColorStop(1, pas('zone.rugBand', 0.05)); poly(-A.RUG_X, A.RUG_X); g.fillStyle = rg; g.fill();
  const fg = g.createLinearGradient(0, wy, 0, H); fg.addColorStop(0, lite(pas('zone.rugTeal', 0.12), 0.25)); fg.addColorStop(1, pas('zone.rugTeal', 0.04)); poly(-A.RUG_X + 0.8, A.RUG_X - 0.8); g.fillStyle = fg; g.fill();
  poly(-A.RUG_X + 0.8, A.RUG_X - 0.8); g.lineWidth = 5; g.strokeStyle = ha(pas('zone.cream', 0), 0.7); g.stroke();
  /* the light: a warm pool in the middle, and a soft darkening toward the corners */
  const pool = g.createRadialGradient(W / 2, H * 0.78, 40, W / 2, H * 0.78, W * 0.62); pool.addColorStop(0, ha(nm('zone.rugLight'), 0.2)); pool.addColorStop(1, ha(nm('zone.rugLight'), 0)); g.fillStyle = pool; g.fillRect(0, wy, W, H - wy);
  const vig = g.createRadialGradient(W / 2, H * 0.55, H * 0.42, W / 2, H * 0.55, H * 1.05); vig.addColorStop(0, ha(nm('shade.shadow'), 0)); vig.addColorStop(1, ha(nm('shade.shadow'), 0.16)); g.fillStyle = vig; g.fillRect(0, 0, W, H);
}
function room(kind, W, H, dx){
  return A.bake(`soft|room|${kind}|${W}x${H}|${dx}`, W, H, (g) => {
    const P = camera(W, H, { dx }), wy = wallY(P);
    paintWall(g, W, wy, kind === 'dash'); paintFloor(g, W, H, P, wy);
  });
}

/* ---------- live pieces ---------- */
/* the rug's stripes: soft light bands across the mint, one every ROW, going by with the world (z is the world's distance, kept continuous across the cut between the rug and the bridge) */
function stripes(c, P, z){
  const row = A.ROW, phase = ((z % row) + row) % row, W2 = A.RUG_X - 1.0, D = 0.8;
  c.fillStyle = ha(lite(pas('zone.rugBand', 0.1), 0.6), 0.34); c.beginPath();
  for (let j = Math.floor((-1.5 + phase) / row); j <= Math.ceil((A.RUG_END - 3 + phase) / row); j++){
    const Zc = j * row - phase; if (Zc + D < -1.5 || Zc > A.RUG_END - 3) continue;
    const q = floorQuad(P, -W2, W2, Math.max(-3, Zc), Math.max(-3, Zc + D)); c.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) c.lineTo(q[i][0], q[i][1]); c.closePath();
  }
  c.fill();
}
/* the toy track across the rug: a soft bed, sleepers and two rails */
function track(c, P, Zt){
  const k0 = P.k(Math.max(-3, Zt - 1.15)), k1 = P.k(Math.max(-3, Zt + 1.15)), wood = ha(pas('zone.rugRoof', 0.3), 0.85);
  const quad = (x0, x1, z0, z1) => { const q = floorQuad(P, x0, x1, z0, z1); c.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) c.lineTo(q[i][0], q[i][1]); c.closePath(); };
  c.fillStyle = ha(nm('shade.shadow'), 0.1); c.beginPath(); quad(-26, 26, Zt - 1.3, Zt + 1.3); c.fill();
  c.fillStyle = wood; c.beginPath(); for (let X = -25; X < 25; X += 1.7) quad(X - 0.34, X + 0.34, Zt - 1.0, Zt + 1.0); c.fill();
  c.fillStyle = pas('toy.steel', 0.05); c.beginPath(); quad(-26, 26, Zt - 0.75, Zt - 0.55); quad(-26, 26, Zt + 0.55, Zt + 0.75); c.fill();
  void k0; void k1;
}

/* the toys of a world, laid down as the flat art does (the list is the route's own: where each stands), with the haze */
function scenery(items, c, P, list, z, maxS){
  for (let i = 0; i < list.length; i++){
    const [name, X, Sd, o] = list[i], rel = Sd - z;
    if (rel > 62 || Sd > maxS) break;
    if (rel < -3) continue;
    const a = 1 - smooth(rel, 52, 60); if (a < 0.02) continue;
    items.push({ z: rel, fn: () => S.put(c, P, name, X, rel, { ...(o || {}), alpha: a }) });
  }
}

/* ---------- the stage drawers ---------- */
const TUMBLE = { t0: 0.7, per: 1.5, stagger: 0.28 };
const smoothe = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
function frame(id){
  return (g, c, W, H) => {
    const z = g.zone, n = g.players, t = g.t, St = g._S(), dx = Z.dxFor(n, W), P = camera(W, H, { dx }), zz = St.z, items = [], u = t - z.t0;
    const dash = id === 'finish', rm = room(dash ? 'dash' : 'rug', W, H, dx);
    if (rm) c.drawImage(rm, 0, 0);
    stripes(c, P, id === 'bridge' ? zz - 256 : zz);
    const list = dash ? SCENERY.floor2 : SCENERY.floor1;
    scenery(items, c, P, list, zz, dash ? 1e9 : CITY0);
    if (!dash){
      for (const s of TRACK_S){ const Zt = s - zz; if (Zt > -3 && Zt < 58) items.push({ z: Zt + 0.01, fn: () => track(c, P, Zt) }); }
      if (id === 'start' || (id === 'rug' && zz < 40)){ const rel = BOX0.S - zz; if (rel > -14) items.push({ z: rel + 0.2, fn: () => S.put(c, P, 'crayonbox', BOX0.X, rel, { s: BOX0.scale }) }); }
      /* the toy train's bridge, over the way: in the bridge zone it is where the world puts it, in the last seconds of the rug it comes up the room (the two are a cut apart in the world) */
      const rb = id === 'bridge' ? BRIDGE.S - zz : bridgeAhead(St.tau);
      if (rb > -4 && rb < 62){
        const Zp = A.passZ(rb), a = 1 - smooth(rb, 50, 60), tx = -BRIDGE.speed * (St.tau - BRIDGE_AT), ay = Math.abs(tx) <= 9 ? BRIDGE.deck : Math.max(0, BRIDGE.deck * (1 - (Math.abs(tx) - 9) / 6.5));
        items.push({ z: rb, fn: () => { S.groundShadow(c, P, 0, Zp, a * 0.7, 9); S.put(c, P, 'bridgeleg', -8.0, Zp, { alpha: a }); S.put(c, P, 'bridgeleg', 8.0, Zp, { alpha: a, flip: true }); S.put(c, P, 'bridgedeck', 0, Zp, { y: 1.8, alpha: a }); } });
        if (Math.abs(tx) < 26) items.push({ z: rb - 0.05, fn: () => S.put(c, P, 'train', tx, Zp, { s: 0.6, flip: true, y: ay + 0.3, alpha: a }) });
      }
    } else {
      const rel = BOX.S - zz;
      if (rel > -2 && rel < 62){ const a = 1 - smooth(rel, 50, 60); items.push({ z: rel + 0.3, fn: () => S.put(c, P, 'boxback', 0, rel + 0.3, { alpha: a, s: BOX.scale }) }); items.push({ z: rel - 0.4, fn: () => S.put(c, P, 'boxfront', 0, rel - 0.4, { alpha: a, s: BOX.scale }) }); }
    }
    moments(items, c, P, g);
    for (let i = 0; i < n; i++){
      if (id === 'start' && t < TUMBLE.t0 + TUMBLE.per + TUMBLE.stagger * (n - 1) + 0.05){
        const s = (t - TUMBLE.t0 - i * TUMBLE.stagger) / TUMBLE.per;
        if (s < 0) continue;
        if (s < 1){
          const e = smoothe(s), m = Z.boxMouth(St.z), X = m.X + (g._lane(i) - m.X) * e, rel = m.Z * (1 - e), air = 0.6 + (m.h - 0.6) * (1 - e) + 2.3 * Math.sin(Math.PI * s) * (1 - 0.3 * e), rot = TAU * 2 * smoothe(Math.min(1, s * 1.15));
          items.push({ z: rel, fn: () => { S.groundShadow(c, P, X, rel, 0.6); S.tumbler(c, P, X, rel, air, rot, crew.lookOf(i), 0.3, { pose: 'hop' }); } });
          continue;
        }
      }
      if (id === 'finish'){ leap(items, g, c, P, i, u); continue; }
      items.push({ z: 0, fn: () => g._drawRunner(c, P, i) });
    }
    items.sort((a, b) => b.z - a.z);
    for (let i = 0; i < items.length; i++) items[i].fn();
  };
}
/* the finish: each runner runs up to the toy box and jumps in, to stand cheering in it (the same timing as style A's: tiny-dash-stages.js LEAP) */
function leap(items, g, c, P, i, u){
  const s0 = u - (LEAP.t0 + i * LEAP.stagger), lane = g._lane(i), look = crew.lookOf(i), away = g._ghost(i);
  let X = lane, Zr = 0, air = 0, pose = 'stand', tt = 0.3;
  if (s0 >= 0 && s0 < LEAP.run){ Zr = 3.0 * smoothe(s0 / LEAP.run); pose = 'stomp'; tt = (g.pl[i].clk + s0); }
  else if (s0 >= LEAP.run){
    const hf = (s0 - LEAP.run) / LEAP.hop, e = smoothe(Math.min(1, hf));
    Zr = 3.0 + (BOX.front - 3.0) * e; X = lane * (1 - 0.45 * e);
    if (hf < 1){ air = BOX.stand * e + 2.6 * Math.sin(Math.PI * hf); pose = 'hop'; tt = (Math.min(3, Math.floor(hf * 4)) + 0.5) / 5; }
    else { air = BOX.stand + 0.1 * Math.abs(Math.sin((u + i * 0.3) * 6)); pose = 'cheer'; tt = (Math.floor((u + i * 0.2) * 5) % 4 + 0.5) / 5; }
  }
  items.push({ z: Zr, fn: () => { if (away) c.globalAlpha *= 0.35; S.groundShadow(c, P, X, Zr, 1); S.tumbler(c, P, X, Zr, air, 0, look, tt, { pose, pivot: 0 }); if (away) c.globalAlpha /= 0.35; } });
}
/* the things in the way, from the game's own list: the balls (a soft pattern turning under a soft shading) and the treats (bright, glowing a little) */
const SWEET = (o, i, j) => 'sweet' + (Math.round(o.at * 7) + i + j) % 5;
function moments(items, c, P, g){
  const z = g.zone, n = g.players, t = g.t, v = z.dist / (z.t1 - z.t0), pop = g.popIn;
  for (const o of g.obs){
    if (o.zone !== z.id || o.handle === 'duck') continue;
    if (o.handle === 'treat'){
      for (const i of o.who){
        if (i >= n || o.s[i] >= 4) continue;
        const a = g._ghost(i) ? 0.45 : 1;
        for (let j = 0; j < o.n; j++){
          if (o.got && o.got[i] && o.got[i][j]) continue;
          const rel = (g._dtA(o, i) + j * o.gap) * v; if (rel > 90 || rel < -3) continue;
          const bob = 0.1 * Math.sin(t * 5 + i + j), pu = pop ? pop(o, rel) : 1;
          items.push({ z: rel, fn: () => { if (o.k === 'star') S.put(c, P, 'star', o.x, rel, { y: 0.1 + bob, alpha: a, s: 1.15 * pu }); else S.put(c, P, SWEET(o, i, j), o.x, rel, { y: 0.2 + bob, alpha: a, s: 1.3 * pu }); } });
        }
      }
      continue;
    }
    for (const i of o.who){
      if (i >= n) continue;
      const st = o.s[i]; if (st === 2 || st === 5 || st === 4) continue;
      const rel = g._dtA(o, i) * v; if (rel > 90 || rel < -3) continue;
      const pu = pop ? pop(o, rel) : 1, X = o.x;
      if (o.k === 'ball') items.push({ z: rel, fn: () => S.ball(c, P, X, rel, o.width / 2 * pu, -rel * 1.3 / (o.width / 2)) });
    }
  }
}

export const stages = Object.fromEntries(ZONE_IDS.map(id => [id, frame(id)]));

/* ---------- made ready before a zone ---------- */
const NAMES = { start: ['crayonbox', 'train', 'star'], rug: ['train', 'star', 'bridgeleg', 'bridgedeck'], bridge: ['bridgeleg', 'bridgedeck', 'train'], finish: ['boxback', 'boxfront'] };
const SCEN = ['teddy', 'dollhouse', 'toybox', 'rings', 'blocks', 'train'];
const POSES = { start: ['stomp', 'hop'], rug: ['stomp', 'hop'], bridge: ['crouch', 'hop', 'stomp'], finish: ['stomp', 'hop', 'cheer', 'stand'] };
export function warm(g, id){
  const q = [], n = g.players, S0 = 1080 * 0.235 / 0.875;
  for (const name of [...(NAMES[id] || []), ...SCEN]) q.push(() => S.warmToy(name));
  for (let i = 0; i < 5; i++) q.push(() => S.warmToy('sweet' + i));
  q.push(() => S.warmBall());
  for (let i = 0; i < n; i++) for (const po of POSES[id] || []) for (const tq of S.stills(po)) q.push(() => S.runnerSprite(crew.lookOf(i), po, tq, S0));
  return q;
}
export const roomsWarm = (W, H, n) => { const dx = Z.dxFor(n, W); return [() => room('rug', W, H, dx), () => room('dash', W, H, dx)]; };

/* the strip the camera life leaves bare: from the room picture's edge rows */
function edge(c, W, H, x, y, g){
  const rm = room(g.zone.id === 'finish' ? 'dash' : 'rug', W, H, Z.dxFor(g.players, W)); if (!rm) return;
  if (y > 0) c.drawImage(rm, 0, 0, W, 1, 0, 0, W, y); else if (y < 0) c.drawImage(rm, 0, H - 1, W, 1, 0, H + y, W, -y);
  if (x > 0) c.drawImage(rm, 0, 0, 1, H, 0, 0, x, H); else if (x < 0) c.drawImage(rm, W - 1, 0, 1, H, W + x, 0, -x, H);
}

export const art = {
  id: 'B', name: 'Soft 2D',
  stages, runner: S.runner, dxFor: Z.dxFor, edge,
  warmPoses: {}, warm, roomsWarm, zoneStep: tdArt.zoneStep
};
export default art;
void mix; void RR; void shade; void syP;
