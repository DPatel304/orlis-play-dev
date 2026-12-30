/* Museum Heist on Skates: what is drawn over the museum (whose turn it is, the ring that fills with jumps), and a flat museum for a machine with no WebGL. */
import { alpha, assets, body, clamp, color, crew, CUBO_PLAYS, drawPic, lettering, PLAYER_COLORS, portrait } from '../../../kit/index.js';
import { LEN, spots, WARN } from './heist.js';

const TAU = Math.PI * 2, PIC = { puddle: 'puddle', bear: 'bear-sleep', egg: 'egg' };
const piece = (c, id, x, y, h) => drawPic(c, id, x, y, h) || assets.draw(c, assets.has(id) ? id : 'bear', x, y, h);
export const lookOf = (seat) => seat == null ? CUBO_PLAYS : crew.lookOf(seat);

/* ---------- whose turn it is ---------- */
export function next(c, W, H, g){
  lettering(c, W, H, g.pt, 'Your turn!', H * 0.2, 0.55);
  g.pair.forEach((seat, k) => portrait(c, W / 2 + (k - (g.pair.length - 1) / 2) * H * 0.2, H * 0.4, H * 0.16, lookOf(seat), g.idle));
}

/* ---------- the ring round the flying vase: a half for each of the two ---------- */
export function rescue(c, [x, y], H, g){
  const r = H * 0.17, cols = [0, 1].map(k => PLAYER_COLORS[g.who(k) ?? 0]);
  c.save(); c.translate(x, y); c.lineCap = 'round';
  for (const k of [0, 1]) for (const [w, col, f] of [[0.036, color('earth.snow'), 1], [0.022, cols[k], g.drop.fill[k]]]){
    /* (each half fills from the bottom up its own side) */
    const from = Math.PI / 2, len = (Math.PI - 0.22) * clamp(f, 0, 1); if (len <= 0) continue;
    c.beginPath(); if (k) c.arc(0, 0, r, from - 0.11, from - 0.11 - len, true); else c.arc(0, 0, r, from + 0.11, from + 0.11 + len);
    c.globalAlpha = f === 1 && w > 0.03 ? 0.7 : 1; c.lineWidth = H * w; c.strokeStyle = col; c.stroke();
  }
  c.restore();
}

/* ---------- the flat museum ---------- */
/* the same hall seen from the same place, in plain shapes: returns view(X, Y, Z) as the 3D one does */
export function flat(c, W, H, g){
  const view = (X, Y, Z) => { const k = H * 1.18 / (4.9 - Z); return [W / 2 + (X - g.x * 0.6) * k, H * 0.34 + (2.7 - Y) * k, k]; };
  const quad = (col, ...pts) => { c.fillStyle = color(col); c.beginPath(); pts.forEach((p, i) => { const [x, y] = view(...p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.fill(); };
  const FAR = -70, near = 3.6; c.fillStyle = color('room.wallLight'); c.fillRect(0, 0, W, H);
  quad('shade.light', [-5.2, 0, near], [5.2, 0, near], [5.2, 0, FAR], [-5.2, 0, FAR]); quad('autumn.rust', [-3.2, 0, near], [3.2, 0, near], [3.2, 0, FAR], [-3.2, 0, FAR]);
  for (const s of [-1, 1]) quad('touch.lagoon', [s * 5.2, 0, near], [s * 5.2, 5.6, near], [s * 5.2, 5.6, FAR], [s * 5.2, 0, FAR]);
  for (const o of [...g.items].reverse()){
    const d = o.at - g.z; if (d < -2 || d > 65) continue;
    if (o.kind === 'beam'){ quad('toy.red', [-3.6, 1, -d], [3.6, 1, -d], [3.6, 0.86, -d], [-3.6, 0.86, -d]); continue; }
    for (const x of spots(o, d)){ const [px, py, k] = view(x, 0.6, -d); if (o.kind === 'gate') quad('earth.snow', [x - 0.5, 0, -d], [x + 0.5, 0, -d], [x + 0.5, 1.5, -d], [x - 0.5, 1.5, -d]); else piece(c, PIC[o.kind], px, py, k * 1.5); }
  }
  if (g.guard){ const [x, y, k] = view(g.guard.side * 3.5, 1, Math.min(2, g.z - g.guard.z)); piece(c, g.guard.t < WARN ? 'bear-sleep' : 'bear-awake', x, y, k * 2); }
  if (g.phase === 'away') quad('toy.orange', [-1.6, 0.4, LEN - g.z], [1.6, 0.4, LEN - g.z], [1.6, 3.2, LEN - g.z], [-1.6, 3.2, LEN - g.z]);
  for (const k of [0, 1]){ const s = g.skater3(k), hop = s.hop < 1 ? Math.sin(Math.PI * s.hop) * 0.5 : 0, [x, y, u] = view(g.x + (k ? 0.62 : -0.62), hop, 0); body(c, x, y, u * 1.05, lookOf(s.seat), g.idle, s.duck ? 'duck' : s.flail || s.cheer ? 'cheer' : s.statue ? 'freeze' : 'stand', { back: true }); }
  const [vx, vy, vk] = view(g.x, g.drop ? 1.8 + Math.abs(Math.sin(g.drop.t * 5)) * 0.5 : 0.6, 0.1); c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(vx, vy, vk * 0.2, vk * 0.3, g.drop ? g.drop.t * 3 : 0, 0, TAU); c.fill(); c.lineWidth = vk * 0.08; c.strokeStyle = color('dino.plate'); c.stroke();
  return view;
}
