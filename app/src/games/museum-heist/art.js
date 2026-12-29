/* Museum Heist on Skates: what is drawn over the museum (the trap cards, the ring that fills with jumps, the alarm bell), the cover, and a flat museum for a machine with no WebGL. */
import { alpha, assets, body, clamp, color, crew, CUBO, drawPic, lettering, PLAYER_COLORS, portrait } from '../../../kit/index.js';
import { BELL, DWELL, LEN, spots, TRAPS, WARN } from './heist.js';

const TAU = Math.PI * 2, PIC = { puddle: 'puddle', bear: 'bear-sleep', egg: 'egg' };
const piece = (c, id, x, y, h) => drawPic(c, id, x, y, h) || assets.draw(c, assets.has(id) ? id : 'bear', x, y, h);
const lookOf = (seat) => seat == null ? CUBO : crew.lookOf(seat);

/* ---------- picking a trap ---------- */
const CARD = { y: 0.56, w: 0.2, h: 0.4 }, cardX = (n) => 0.24 + n * 0.26;
export const cardAt = (x, y) => { const n = TRAPS.findIndex((_, i) => Math.abs(x - cardX(i)) < CARD.w / 2); return n >= 0 && Math.abs(y - CARD.y) < CARD.h / 2 ? n : null; };
export const cardSpot = (n) => ({ x: cardX(n), y: CARD.y });
export function picking(c, W, H, g){
  c.save(); c.fillStyle = alpha('shade.shadow', 0.45); c.fillRect(0, 0, W, H);
  lettering(c, W, H, g.pt, 'Pick a trap!', H * 0.2, 0.6);
  TRAPS.forEach((trap, n) => {
    const w = CARD.w * W, h = CARD.h * H, x = cardX(n) * W, y = CARD.y * H, on = g.picks.filter(p => p.trap ? p.trap === trap : p.on === n), up = on.length ? 1.05 : 1;
    c.save(); c.translate(x, y); c.scale(up, up); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, H * 0.035); c.shadowColor = alpha('shade.ink', 0.35); c.shadowBlur = H * 0.03; c.fillStyle = color('shade.card'); c.fill(); c.shadowBlur = 0;
    piece(c, PIC[trap], 0, 0, h * { puddle: 0.17, bear: 0.5, egg: 0.62 }[trap]);
    /* each child who wants it: their edge fills up as they stay, and their face stays on the card they chose */
    on.forEach((p, k) => { c.lineWidth = H * 0.014; c.strokeStyle = PLAYER_COLORS[p.seat]; const r = -k * H * 0.018, len = 2 * (w + h); c.setLineDash([len * (p.trap ? 1 : clamp(p.held / DWELL, 0, 1)), len]); c.beginPath(); c.roundRect(-w / 2 - r, -h / 2 - r, w + 2 * r, h + 2 * r, H * 0.035); c.stroke(); c.setLineDash([]);
      if (p.trap) portrait(c, (k - (on.length - 1) / 2) * H * 0.12, h / 2, H * 0.1, lookOf(p.seat), g.idle); });
    c.restore();
  });
  for (const p of g.picks) if (!p.trap) for (const h of g.handsOf(p.seat)){ c.beginPath(); c.arc(h.x * W, h.y * H, H * 0.028, 0, TAU); c.fillStyle = PLAYER_COLORS[p.seat]; c.fill(); c.lineWidth = H * 0.007; c.strokeStyle = color('earth.snow'); c.stroke(); }
  c.restore();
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

/* ---------- the other pair's alarm: a bell, and a hand for each of them that fills as they hold both of theirs up ---------- */
export function bell(c, W, H, g){
  const b = g.bell, rang = g.t - b.rung; if (!g.rivals.length || b.used && rang > 1.5) return;
  const x = W * 0.915, y = H * 0.7, s = H * 0.15, shake = b.used ? Math.sin(rang * 40) * 0.25 * (1 - rang / 1.5) : g.canRing && b.hold ? Math.sin(g.t * 30) * 0.06 : 0;
  c.save(); c.globalAlpha = g.canRing || b.used ? 1 : 0.45; c.translate(x, y);
  c.beginPath(); c.roundRect(-s * 0.85, -s * 0.8, s * 1.7, s * 2, s * 0.25); c.fillStyle = alpha('shade.card', 0.92); c.fill();
  c.save(); c.rotate(shake); piece(c, 'bell', 0, -s * 0.12, s); c.restore();
  g.rivals.forEach((seat, k) => {
    c.save(); c.translate((k - (g.rivals.length - 1) / 2) * s * 0.75, s * 0.8); const f = b.used ? 1 : g.kids[seat].up ? Math.max(0.25, b.hold / BELL) : 0;
    const palm = () => { c.beginPath(); c.roundRect(-s * 0.15, -s * 0.02, s * 0.3, s * 0.27, s * 0.1); for (const n of [0, 1, 2, 3]) c.roundRect(-s * 0.15 + n * s * 0.079, -s * (n % 3 ? 0.27 : 0.22), s * 0.063, s * 0.32, s * 0.03); };
    palm(); c.fillStyle = color('shade.line'); c.fill(); palm(); c.clip(); c.fillStyle = PLAYER_COLORS[seat]; c.fillRect(-s, s * 0.27 - s * 0.56 * f, s * 2, s); c.restore();
  });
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
