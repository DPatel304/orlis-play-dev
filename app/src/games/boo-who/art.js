/* Boo Who: what is drawn over the house (how much light each ghost has had, a sign over a child the camera has lost), and a flat house for a machine with no WebGL. */
import { alpha, awaySign, body, clamp, color, crew, drawPic, fxState, PLAYER_COLORS, unseen } from '../../../kit/index.js';
import { ASPECT, away, FRIENDS, GIANT_AT, GIANT_TALL, LIGHT, place, TOP } from './house.js';

const TAU = Math.PI * 2, PICS = { 'base-bear': 'bear-awake', 'summer-crab': 'crab', 'base-squirrel': 'squirrel', 'pterry-trike': 'dino-round', 'pterry-longneck': 'dino-long' };
export const seatX = (n, of) => (n - (of - 1) / 2) * 1.18;

/* ---------- rings that fill ---------- */
const ring = (c, x, y, r, parts) => {
  c.save(); c.lineCap = 'round'; c.lineWidth = r * 0.62; c.strokeStyle = alpha('night.shade', 0.6); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.lineWidth = r * 0.42;
  for (const [from, to, col] of parts) if (to > from){ c.strokeStyle = col; c.beginPath(); c.arc(x, y, r, from * TAU - TAU / 4, to * TAU - TAU / 4); c.stroke(); }
  c.restore();
};
export function rings(c, W, H, g){
  if (fxState.hidePlayers) return;
  for (const o of g.ghosts) if (!o.off && !o.bye && o.fill > 0.02){
    const s = g.spot(o), p = place(s.x, s.y + o.size * TOP * 1.2, s.z), most = o.by.indexOf(Math.max(...o.by)); ring(c, p.x * W, p.y * H, H * 0.022, [[0, clamp(o.fill, 0, 1), PLAYER_COLORS[g.poster ? g.ghosts.indexOf(o) : most]]]);
  }
  const b = g.giant; if (b && !b.off && b.t > 1){ const on = g.seats, n = on.length; ring(c, W / 2, H * 0.14, H * 0.045, on.map((i, k) => [k / n + 0.02, k / n + 0.02 + (1 / n - 0.04) * clamp(b.fill[i], 0, 1), PLAYER_COLORS[i]])); }
  g.seats.forEach((i, n) => { if (!g.poster && unseen(i)){ const p = place(seatX(n, g.seats.length), 2.3, 1.2); awaySign(c, p.x * W, p.y * H, H * 0.06, PLAYER_COLORS[i]); } });
}

/* ---------- the flat house ---------- */
export function flat(c, W, H, g){
  const lit = clamp(g.party, 0, 1), wall = lit ? 'touch.lagoon' : 'sea.shade'; c.fillStyle = color(wall); c.fillRect(0, 0, W, H); c.fillStyle = color('room.woodDeep'); c.fillRect(0, H * 0.62, W, H * 0.38); c.fillStyle = color('sea.shade', 'shade'); c.fillRect(W * 0.32, H * 0.3, W * 0.36, H * 0.32);
  if (!lit) g.seats.forEach((i) => { const l = g.light(i); if (g.kids[i].dark) return; c.fillStyle = alpha('sky.sun', 0.4); c.beginPath(); c.arc(l.x * W, l.y * H, LIGHT * H, 0, TAU); c.fill(); c.lineWidth = H * 0.012; c.strokeStyle = PLAYER_COLORS[i]; c.stroke(); });
  /* a sheet with nobody drawn on it but two eyes: only this picture's stand-in for the model */
  const sheet = (x, y, h, off) => { c.save(); c.globalAlpha = 1 - off; c.translate(x, y - off * h); c.fillStyle = color('earth.snow'); c.beginPath(); c.roundRect(-h * 0.32, -h * 0.5, h * 0.64, h, h * 0.2); c.fill(); c.fillStyle = color('shade.ink'); for (const s of [-1, 1]){ c.beginPath(); c.ellipse(s * h * 0.11, -h * 0.22, h * 0.045, h * 0.07, 0, 0, TAU); c.fill(); } c.restore(); };
  const friend = (n, x, y, h) => drawPic(c, PICS[FRIENDS[n % FRIENDS.length][0]], x, y, h);
  for (const o of g.ghosts){ const p = g.at(o), h = p.k * o.size * TOP * H, off = o.off ? clamp(g.t - o.off, 0, 1) : 0; if (o.off) friend(o.friend, p.x * W, p.y * H, h * 0.8); sheet(p.x * W, p.y * H, h, off); }
  if (g.giant){ const p = place(GIANT_AT[0], GIANT_AT[1] + GIANT_TALL / 2, GIANT_AT[2]), off = clamp(g.party, 0, 1); if (off) FRIENDS.forEach((_, n) => friend(n, W * (0.2 + n * 0.15), H * 0.55, H * 0.2)); sheet(p.x * W, p.y * H, p.k * GIANT_TALL * H, off); }
  const f = g.flight; if (f != null) for (const s of [-1, 0, 1]){ const [x, y, z] = away(0.5 + s * 0.12 * (0.4 + f), 0.35, 30 - f * 24, ASPECT), p = place(x, y, z); h = p.k * H; c.fillStyle = color('toy.red'); c.fillRect(p.x * W - h * 0.7, p.y * H - h * 0.3, h * 1.4, h * 0.6); c.fillStyle = color('earth.snow'); c.fillRect(p.x * W - h * 0.6, p.y * H - h * 0.24, h * 1.2, h * 0.48); }
  g.seats.forEach((i, n) => { if (fxState.hidePlayers) return; const p = place(seatX(n, g.seats.length), 0.92, 1.2); body(c, p.x * W, p.y * H, p.k * H * 1.12, crew.lookOf(i), g.idle, g.kids[i].duck ? 'duck' : g.party ? 'cheer' : 'stand', { back: !g.party }); });
}
