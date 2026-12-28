/* Ninja Course's things, as flat 2D drawers: the treetop trail's decks, bridges, logs, bars, vines, flags and owl.
   House style (0038, 0041, 0069, 0074): palette by name only; one base colour per object, shade and light by rule (color(name, 'shade' | 'light')); a thin ink edge on characters only, never on
   scenery or obstacles; sun upper left. Obstacles use the object colours (0078) and wood, so none can be taken for a player. Every drawer paints one thing at (x, gy): x the middle, gy the ground. */
import { color, alpha } from '../../../kit/index.js';

export const TAU = Math.PI * 2;
export const INK = () => color('shade.ink');
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
export const lg = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [t, col] of stops) g.addColorStop(t, col); return g; };
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/* ---------- the sky, the sun and the light ---------- */
export function sky(c, W, y1){
  c.fillStyle = lg(c, 0, 0, 0, y1, [[0, color('sky.high')], [0.5, color('sky.low')], [0.82, color('sky.horizon')], [1, color('earth.peach', 'light')]]);
  c.fillRect(0, 0, W, y1);
}
export function cloud(c, x, y, s){
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = alpha('earth.snow', 0.92);
  c.beginPath(); c.roundRect(-1, -0.18, 2, 0.36, 0.18); c.fill();
  for (const [cx, cy, r] of [[-0.45, -0.2, 0.3], [0.05, -0.34, 0.4], [0.55, -0.16, 0.28]]){ c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); }
  c.restore();
}
export function sun(c, x, y, r){
  c.save();
  const g = c.createRadialGradient(x, y, r * 0.5, x, y, r * 7); g.addColorStop(0, alpha('sky.sunGlow', 0.8)); g.addColorStop(0.35, alpha('sky.sunGlow', 0.28)); g.addColorStop(1, alpha('sky.sunGlow', 0));
  c.fillStyle = g; c.fillRect(x - r * 7, y - r * 7, r * 14, r * 14);
  c.fillStyle = alpha('sky.sunGlow', 0.85); c.beginPath(); c.arc(x, y, r * 1.4, 0, TAU); c.fill();
  c.fillStyle = color('sky.sun'); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.restore();
}
/* the warm late-afternoon light: soft beams going down and right from the sun, and a faint warm wash over everything behind the players */
export function warmLight(c, W, H, sx, sy){
  c.save();
  for (const [a0, a1, al] of [[0.28, 0.52, 0.07], [0.62, 0.8, 0.055], [0.95, 1.1, 0.045]]){
    c.fillStyle = alpha('sky.sunGlow', al); c.beginPath(); c.moveTo(sx, sy);
    c.lineTo(sx + Math.cos(a0) * 3000, sy + Math.sin(a0) * 3000); c.lineTo(sx + Math.cos(a1) * 3000, sy + Math.sin(a1) * 3000); c.closePath(); c.fill();
  }
  c.fillStyle = alpha('earth.peach', 0.05); c.fillRect(0, 0, W, H);
  c.restore();
}

/* the swinging bar: a fat pool noodle hung from the line on two cords, `off` px to one side of straight down (it swings) */
export function noodleBar(c, x, lineY, drop, len = 250, off = 0, name = 'thing.teal'){
  const th = 30, y = lineY + drop, bx = x + off;
  c.save(); c.strokeStyle = color('shade.mid'); c.lineWidth = 4; c.lineCap = 'round';
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * len * 0.34, lineY); c.lineTo(bx + d * len * 0.34, y); c.stroke(); }
  c.fillStyle = color('earth.snow'); for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * len * 0.34, lineY, 7, 0, TAU); c.fill(); }
  c.fillStyle = color(name); rr(c, bx - len / 2, y - th / 2, len, th, th / 2); c.fill();
  c.save(); rr(c, bx - len / 2, y - th / 2, len, th, th / 2); c.clip();
  c.fillStyle = color(name, 'shade'); c.fillRect(bx - len / 2, y + th * 0.1, len, th); c.fillStyle = color(name, 'light'); c.globalAlpha = 0.55; c.fillRect(bx - len / 2, y - th / 2, len, th * 0.28); c.globalAlpha = 1;
  c.fillStyle = color('earth.snow'); c.globalAlpha = 0.9; for (const d of [-0.5, 0.5]) c.fillRect(bx + d * len * 0.6 - 6, y - th / 2, 12, th); c.globalAlpha = 1;  /* two pale bands */
  c.restore();
  c.fillStyle = color(name, 'shade'); c.beginPath(); c.ellipse(bx - len / 2 + 3, y, 6, th / 2 - 2, 0, 0, TAU); c.fill();
  c.restore();
}

/* ---------- a pennant flag on a garden cane (a checkpoint) ---------- */
export function flag(c, x, gy, h, wave = 0, name = 'thing.cocoa'){
  c.save();
  c.fillStyle = alpha('shade.shadow', 0.12); c.beginPath(); c.ellipse(x + 10, gy + 2, 26, 6, 0, 0, TAU); c.fill();
  c.fillStyle = color('earth.bark'); rr(c, x - 4, gy - h, 8, h, 3); c.fill();
  c.fillStyle = color('earth.bark', 'light'); c.globalAlpha = 0.5; c.fillRect(x - 4, gy - h, 3, h); c.globalAlpha = 1;
  const fw = h * 0.42, fh = h * 0.26, y0 = gy - h + 6;
  c.fillStyle = color(name); c.beginPath(); c.moveTo(x + 4, y0);
  c.bezierCurveTo(x + fw * 0.4, y0 - 8 + wave * 8, x + fw * 0.7, y0 + 8 - wave * 8, x + fw, y0 + fh * 0.1 + wave * 5);
  c.lineTo(x + fw * 0.82, y0 + fh * 0.5 + wave * 3);
  c.lineTo(x + fw, y0 + fh * 0.9 + wave * 5);
  c.bezierCurveTo(x + fw * 0.7, y0 + fh + 8 - wave * 8, x + fw * 0.4, y0 + fh - 8 + wave * 8, x + 4, y0 + fh); c.closePath(); c.fill();
  c.save(); c.clip(); c.fillStyle = color(name, 'shade'); c.globalAlpha = 0.55; c.fillRect(x + fw * 0.45, y0 - 12, fw, fh + 30); c.globalAlpha = 1; c.restore();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + fw * 0.34, y0 + fh * 0.5, fh * 0.2, 0, TAU); c.fill();
  c.fillStyle = color('earth.bark', 'light'); c.beginPath(); c.arc(x, gy - h, 7, 0, TAU); c.fill();
  c.restore();
}

export function speedLines(c, x, y, len, n = 3, gap = 16, a = 0.7){
  c.save(); c.strokeStyle = alpha('earth.snow', a); c.lineWidth = 6; c.lineCap = 'round';
  for (let i = 0; i < n; i++){ c.beginPath(); c.moveTo(x - (i % 2) * 18, y + (i - (n - 1) / 2) * gap); c.lineTo(x - len + (i % 2) * 10, y + (i - (n - 1) / 2) * gap); c.stroke(); }
  c.restore();
}

/* =====================================================================================================================================================
   THE TREETOP TRAIL (owner, 2026-12-08: option C of docs/ninja-course/looks/): the course runs along treehouse platforms round big trunks, joined by rope
   bridges with a net under each (nobody can fall). Logs to jump, a rope with leafy garlands and swinging padded bars to duck, the water spouts, a climbing
   net up to the treehouse, the slide, and the jump into a big leaf pile. The owl watches (a character: the thin ink edge).
   ===================================================================================================================================================== */

/* a band of soft treetops: round crowns along the top edge (y0), filled solid below to y1. `seed` places the crowns; `name` the palette colour */
export function canopy(c, w, y0, y1, r, name, seed = 3, sun, amt = 0){
  /* (the crowns wrap round: the band is a tile that is copied side by side with no seam) */
  const R = rng(seed), crowns = [];
  for (let x = 0; x < w - r * 0.6; x += r * (0.9 + R() * 0.5)) crowns.push([x, y0 + R() * r * 0.5, r * (0.8 + R() * 0.45)]);
  c.fillStyle = color(name);
  c.fillRect(0, y0, w, y1 - y0);
  for (const [x, y, rr0] of crowns) for (const dx of [-w, 0, w]){ c.beginPath(); c.arc(x + dx, y, rr0, 0, TAU); c.fill(); }
  /* the sun on the crowns, fading into deep shade lower down, and a lit rim along the top left of each (the sun is upper left) */
  if (sun){ c.globalCompositeOperation = 'source-atop'; c.fillStyle = lg(c, 0, y0 - r, 0, y0 + r * 3.2, [[0, alpha(sun, amt + 0.3)], [0.5, alpha(sun, amt)], [1, alpha('meadow.shade', 0.3)]]); c.fillRect(0, y0 - r * 1.3, w, y1 - y0 + r * 1.3); c.globalCompositeOperation = 'source-over'; }
  c.strokeStyle = sun ? color(sun) : color(name, 'light'); c.globalAlpha = 0.35; c.lineWidth = r * 0.07; c.lineCap = 'round';
  for (const [x, y, rr0] of crowns) for (const dx of [-w, 0, w]){ c.beginPath(); c.arc(x + dx, y, rr0 * 0.94, Math.PI * 1.1, Math.PI * 1.45); c.stroke(); }
  c.globalAlpha = 1;
}
/* a big trunk from yTop to yBot, w wide, with two branch stubs; lit on the left */
export function trunk(c, x, yTop, yBot, w){
  c.fillStyle = color('earth.bark'); c.fillRect(x - w / 2, yTop, w, yBot - yTop);
  c.fillStyle = color('earth.bark', 'shade'); c.globalAlpha = 0.8; c.fillRect(x + w * 0.12, yTop, w * 0.38, yBot - yTop); c.globalAlpha = 1;
  c.fillStyle = color('earth.bark', 'light'); c.globalAlpha = 0.35; c.fillRect(x - w * 0.42, yTop, w * 0.12, yBot - yTop); c.globalAlpha = 1;
  c.fillStyle = color('earth.bark', 'shade'); c.globalAlpha = 0.5;
  for (const [dy, l] of [[0.22, 0.32], [0.5, 0.2], [0.78, 0.28]]){ rr(c, x - w * 0.2, yTop + (yBot - yTop) * dy, w * 0.08, (yBot - yTop) * l * 0.25, w * 0.04); c.fill(); }
  c.globalAlpha = 1;
}
/* a treehouse deck: planks from x0 to x1 on the ground line gy, d deep (drawn below gy), with a low rail behind */
export function deck(c, x0, x1, gy, d, k){
  c.fillStyle = alpha('shade.shadow', 0.14); c.fillRect(x0 + 10 * k, gy + d, x1 - x0, 14 * k);
  c.fillStyle = color('room.wood'); rr(c, x0, gy - 6 * k, x1 - x0, d + 6 * k, 6 * k); c.fill();
  c.fillStyle = color('room.wood', 'light'); c.fillRect(x0 + 4 * k, gy - 6 * k, x1 - x0 - 8 * k, 6 * k);
  c.fillStyle = color('room.woodDark'); c.globalAlpha = 0.5; for (let x = x0 + 60 * k; x < x1 - 10 * k; x += 60 * k) c.fillRect(x, gy + 2 * k, 3 * k, d - 6 * k); c.globalAlpha = 1;
  c.fillStyle = color('room.wood', 'shade'); c.fillRect(x0, gy + d * 0.62, x1 - x0, d * 0.38);
}
/* a rope bridge from x0 to x1 on the ground line gy: slats, the side ropes, and the net under it */
export function ropeBridge(c, x0, x1, gy, k){
  const L = x1 - x0, sag = 26 * k, n = Math.max(4, Math.round(L / (58 * k)));
  const yAt = (u) => gy + Math.sin(Math.PI * u) * sag;
  /* the net below: a soft bag of rope */
  c.save(); c.strokeStyle = alpha('autumn.straw', 0.9); c.lineWidth = Math.max(2, 3 * k);
  for (let r = 1; r <= 3; r++){ c.beginPath(); for (let q = 0; q <= 24; q++){ const u = q / 24; c.lineTo(x0 + L * u, yAt(u) + 20 * k + Math.sin(Math.PI * u) * 110 * k * r / 3); } c.stroke(); }
  for (let q = 1; q < 12; q++){ const u = q / 12; c.beginPath(); c.moveTo(x0 + L * u, yAt(u) + 20 * k); c.lineTo(x0 + L * u, yAt(u) + 20 * k + Math.sin(Math.PI * u) * 110 * k); c.stroke(); }
  c.restore();
  /* the slats */
  for (let q = 0; q < n; q++){ const u = (q + 0.5) / n, x = x0 + L * u, y = yAt(u); c.fillStyle = color('room.woodLight'); rr(c, x - L / n * 0.4, y - 4 * k, L / n * 0.8, 20 * k, 4 * k); c.fill(); c.fillStyle = color('room.woodLight', 'shade'); c.fillRect(x - L / n * 0.4, y + 10 * k, L / n * 0.8, 6 * k); }
  /* the two side ropes (the near one at knee height, low enough to see the runner) and the uprights */
  c.save(); c.strokeStyle = color('autumn.hay'); c.lineCap = 'round';
  c.lineWidth = Math.max(3, 7 * k); c.beginPath(); for (let q = 0; q <= 24; q++){ const u = q / 24; c.lineTo(x0 + L * u, yAt(u) - 78 * k + Math.sin(Math.PI * u) * 10 * k); } c.stroke();
  c.lineWidth = Math.max(2, 4 * k); for (let q = 1; q < 8; q++){ const u = q / 8; c.beginPath(); c.moveTo(x0 + L * u, yAt(u) - 78 * k + Math.sin(Math.PI * u) * 10 * k); c.lineTo(x0 + L * u, yAt(u)); c.stroke(); }
  c.restore();
}
/* a log lying across the way (the hurdle): x the middle, gy the ground; kind 0 a big log, kind 1 a log with a toadstool and a sprig */
export function log(c, x, gy, scale = 1, kind = 0){
  const w = 300 * scale, h = (kind ? 150 : 175) * scale, r = h / 2;
  c.save(); c.translate(x, gy);
  c.fillStyle = alpha('shade.shadow', 0.14); c.beginPath(); c.ellipse(w * 0.08, 4 * scale, w * 0.56, 14 * scale, 0, 0, TAU); c.fill();
  c.fillStyle = color('thing.cocoa'); rr(c, -w / 2, -h, w, h, r); c.fill();
  c.save(); rr(c, -w / 2, -h, w, h, r); c.clip();
  c.fillStyle = color('thing.cocoa', 'shade'); c.fillRect(-w / 2, -h * 0.38, w, h * 0.38);
  c.fillStyle = color('thing.cocoa', 'light'); c.globalAlpha = 0.5; c.fillRect(-w / 2, -h * 0.9, w, h * 0.12); c.globalAlpha = 1;
  c.strokeStyle = color('thing.cocoa', 'shade'); c.lineWidth = 4 * scale; c.lineCap = 'round';
  for (const [gx, gy0, gl] of [[-0.1, -0.62, 0.3], [0.08, -0.45, 0.22], [-0.25, -0.3, 0.18]]){ c.beginPath(); c.moveTo(w * gx, h * gy0); c.lineTo(w * (gx + gl), h * gy0); c.stroke(); }
  c.restore();
  /* the cut end on the left, lit: rings */
  c.fillStyle = color('room.woodLight'); c.beginPath(); c.ellipse(-w / 2 + r * 0.32, -r, r * 0.36, r * 0.92, 0, 0, TAU); c.fill();
  c.strokeStyle = color('room.wood'); c.lineWidth = 3 * scale; for (const q of [0.62, 0.32]){ c.beginPath(); c.ellipse(-w / 2 + r * 0.32, -r, r * 0.36 * q, r * 0.92 * q, 0, 0, TAU); c.stroke(); }
  if (kind){
    /* a toadstool on top and a fresh sprig */
    c.fillStyle = color('earth.snow'); c.fillRect(w * 0.12, -h - 34 * scale, 14 * scale, 34 * scale);
    c.fillStyle = color('thing.orange'); c.beginPath(); c.ellipse(w * 0.12 + 7 * scale, -h - 34 * scale, 34 * scale, 22 * scale, 0, Math.PI, TAU); c.fill();
    c.fillStyle = color('earth.snow'); for (const [dx, dy] of [[-12, -12], [8, -18], [22, -8]]){ c.beginPath(); c.arc(w * 0.12 + (7 + dx) * scale, -h - (34 - dy) * scale, 4 * scale, 0, TAU); c.fill(); }
    c.fillStyle = color('meadow.fresh'); for (const [dx, a] of [[-60, -0.5], [-44, 0.3]]){ c.save(); c.translate(dx * scale, -h + 2 * scale); c.rotate(a); c.beginPath(); c.ellipse(0, -16 * scale, 9 * scale, 18 * scale, 0, 0, TAU); c.fill(); c.restore(); }
  }
  c.restore();
}
/* a garland of leaves hanging from the rope (in place of the sheets): x its left end, y the rope, w wide, h how far it hangs */
export function leafGarland(c, x, y, w, h, flap = 0, tone = 'meadow.fresh'){
  const n = Math.max(4, Math.round(w / 22));
  for (let q = 0; q < n; q++){
    const u = q / (n - 1), lx = x + w * u, d = h * (0.55 + 0.45 * Math.sin(Math.PI * u)) * (1 - flap * 0.5), a = Math.sin(q * 1.7) * 0.3 - flap * 0.8;
    c.fillStyle = color(q % 3 === 1 ? 'meadow.leaf' : tone);
    c.save(); c.translate(lx, y + d); c.rotate(a); c.beginPath(); c.ellipse(0, 0, 12, 22, 0, 0, TAU); c.fill(); c.restore();
    c.fillStyle = color('meadow.deep'); c.fillRect(lx - 1, y, 2, d - 18);
  }
}
/* the owl (a character: the thin ink edge), sitting at (x, gy), s its height; `blink` 0..1 closes the eyes, `wings` 0..1 lifts them (stretching, cheering) */
export function owl(c, x, gy, s, blink = 0, wings = 0){
  const lw = Math.max(2, s * 0.025);
  c.save(); c.translate(x, gy); c.scale(s, s);
  const fillEdge = (col, f) => { c.fillStyle = col; f(); c.fill(); c.save(); c.lineWidth = lw / s; c.strokeStyle = INK(); c.lineJoin = 'round'; c.stroke(); c.restore(); };
  /* the wings, behind, lifted when stretching */
  for (const d of [-1, 1]) fillEdge(color('fur.brown', 'shade'), () => { c.save(); c.translate(d * 0.28, -0.45); c.rotate(d * (0.25 + wings * 1.1)); c.beginPath(); c.ellipse(d * 0.06, 0.08 - wings * 0.12, 0.12, 0.3, 0, 0, TAU); c.restore(); });
  /* the body: a round egg with ear tufts */
  fillEdge(color('fur.brown'), () => { c.beginPath(); c.moveTo(-0.34, -0.02); c.bezierCurveTo(-0.42, -0.5, -0.3, -0.9, -0.24, -0.98); c.lineTo(-0.12, -0.86); c.quadraticCurveTo(0, -0.9, 0.12, -0.86); c.lineTo(0.24, -0.98); c.bezierCurveTo(0.3, -0.9, 0.42, -0.5, 0.34, -0.02); c.quadraticCurveTo(0, 0.04, -0.34, -0.02); c.closePath(); });
  c.fillStyle = color('earth.sand'); c.beginPath(); c.ellipse(0, -0.26, 0.2, 0.24, 0, 0, TAU); c.fill();
  c.strokeStyle = color('fur.brown', 'light'); c.lineWidth = 0.025; c.lineCap = 'round'; for (const [dx, dy] of [[-0.08, -0.32], [0.08, -0.32], [0, -0.2], [-0.1, -0.14], [0.1, -0.14]]){ c.beginPath(); c.arc(dx, dy, 0.04, 0.2, Math.PI - 0.2); c.stroke(); }
  /* the face: two big eyes and a beak */
  for (const ex of [-0.13, 0.13]){
    fillEdge(color('earth.snow'), () => { c.beginPath(); c.arc(ex, -0.64, 0.12, 0, TAU); });
    if (blink < 0.5){ c.fillStyle = INK(); c.beginPath(); c.arc(ex + 0.01, -0.63, 0.055, 0, TAU); c.fill(); c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(ex + 0.03, -0.66, 0.018, 0, TAU); c.fill(); }
    else { c.strokeStyle = INK(); c.lineWidth = 0.03; c.beginPath(); c.arc(ex, -0.66, 0.07, 0.2, Math.PI - 0.2); c.stroke(); }
  }
  c.fillStyle = color('ui.gold'); c.beginPath(); c.moveTo(-0.05, -0.55); c.lineTo(0.05, -0.55); c.lineTo(0, -0.46); c.closePath(); c.fill();
  /* the feet on the perch */
  c.fillStyle = color('ui.gold'); for (const fx of [-0.12, 0.12]){ c.beginPath(); c.ellipse(fx, -0.01, 0.07, 0.03, 0, 0, TAU); c.fill(); }
  c.restore();
}
/* the leaf pile at the end (the finish: the runner jumps in): x the middle, gy the ground, w wide, h high */
export function leafPile(c, x, gy, w, h){
  const R = rng(11), tones = ['autumn.amber', 'autumn.rust', 'autumn.straw', 'thing.orange', 'autumn.amber', 'meadow.fresh'];
  c.save(); c.translate(x, gy);
  c.fillStyle = alpha('shade.shadow', 0.14); c.beginPath(); c.ellipse(w * 0.06, 2, w * 0.56, h * 0.12, 0, 0, TAU); c.fill();
  c.fillStyle = color('autumn.amber'); c.beginPath(); c.moveTo(-w / 2, 0); c.bezierCurveTo(-w * 0.42, -h * 1.05, w * 0.42, -h * 1.05, w / 2, 0); c.closePath(); c.fill();
  c.save(); c.clip(); c.fillStyle = color('autumn.amber', 'shade'); c.globalAlpha = 0.55; c.beginPath(); c.ellipse(w * 0.5, -h * 0.2, w * 0.42, h * 1.1, 0, 0, TAU); c.fill(); c.globalAlpha = 1; c.restore();
  for (let q = 0; q < 70; q++){
    const u = R() * 2 - 1, top = -h * 0.78 * (1 - u * u), y = top + R() * (-top), lx = u * w * 0.46;
    c.fillStyle = color(tones[q % tones.length]); c.save(); c.translate(lx, y); c.rotate(R() * TAU); c.beginPath(); c.ellipse(0, 0, 16, 9, 0, 0, TAU); c.fill(); c.restore();
  }
  c.restore();
}
/* the treehouse cabin sitting on the deck at (x, gy): w wide */
export function treehouse(c, x, gy, w, k){
  const h = w * 0.62;
  c.fillStyle = color('room.woodLight'); rr(c, x - w / 2, gy - h, w, h, 10 * k); c.fill();
  c.fillStyle = color('room.woodLight', 'shade'); c.fillRect(x + w * 0.22, gy - h, w * 0.28, h);
  c.fillStyle = color('room.wood'); for (let y = gy - h + 28 * k; y < gy; y += 30 * k) c.fillRect(x - w / 2, y, w, 3 * k);
  c.fillStyle = color('thing.teal'); c.beginPath(); c.moveTo(x - w * 0.62, gy - h + 6 * k); c.lineTo(x, gy - h - w * 0.4); c.lineTo(x + w * 0.62, gy - h + 6 * k); c.closePath(); c.fill();
  c.fillStyle = color('thing.teal', 'shade'); c.beginPath(); c.moveTo(x, gy - h - w * 0.4); c.lineTo(x + w * 0.62, gy - h + 6 * k); c.lineTo(x + w * 0.1, gy - h + 6 * k); c.closePath(); c.fill();
  c.fillStyle = color('shade.shadow'); c.globalAlpha = 0.7; rr(c, x - w * 0.18, gy - h * 0.72, w * 0.3, h * 0.36, 10 * k); c.fill(); c.globalAlpha = 1;
}
/* the safety net under a gap (the beam, the vine): a soft bag of rope from x0 to x1, hung y below the walkway */
export function safetyNet(c, x0, x1, y0, y1, k, drop = 150){
  c.save(); c.strokeStyle = alpha('autumn.straw', 0.9); c.lineWidth = Math.max(2, 3 * k);
  const yAt = (u) => y0 + (y1 - y0) * u + 40 * k;
  for (let r = 1; r <= 3; r++){ c.beginPath(); for (let q = 0; q <= 24; q++){ const u = q / 24; c.lineTo(x0 + (x1 - x0) * u, yAt(u) + Math.sin(Math.PI * u) * drop * k * r / 3); } c.stroke(); }
  for (let q = 1; q < 14; q++){ const u = q / 14; c.beginPath(); c.moveTo(x0 + (x1 - x0) * u, yAt(u)); c.lineTo(x0 + (x1 - x0) * u, yAt(u) + Math.sin(Math.PI * u) * drop * k); c.stroke(); }
  c.restore();
}
/* a playground slide from (x0, y0) down to (x1, y1): an orange trough on wooden legs */
export function slide(c, x0, x1, y0, y1, k){
  const line = (dy, w, col) => { c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); c.moveTo(x0, y0 + dy * k); c.lineTo(x1, y1 + dy * k); c.stroke(); };
  c.save(); c.lineCap = 'round';
  for (let x = x0 + 300 * k; x < x1; x += 600 * k){ c.fillStyle = color('room.woodDark'); c.fillRect(x - 14 * k, y0 + (y1 - y0) * (x - x0) / (x1 - x0), 28 * k, 1400 * k); }
  line(-26, 22, color('thing.orange', 'shade')); line(16, 56, color('thing.orange')); line(2, 10, color('thing.orange', 'light'));
  c.restore();
}
/* two walls to bounce up between, from the edge (x0, y0) to the top (x1, y1): the far one stands under the next deck, the near one (its face at xn) hangs from a beam; a teal pad where the feet go */
export function walls(c, x0, xn, x1, y0, y1, k){
  const rise = y0 - y1, w = 80 * k;
  deck(c, x0, x1 + w, y0, 62 * k, k);
  c.strokeStyle = color('autumn.hay'); c.lineWidth = Math.max(3, 8 * k);
  for (const x of [xn - w * 0.8, xn - w * 0.2]){ c.beginPath(); c.moveTo(x, y1 - 420 * k); c.lineTo(x, y1); c.stroke(); }
  c.fillStyle = color('earth.bark'); rr(c, xn - w * 1.6, y1 - 440 * k, w * 2.2, 34 * k, 14 * k); c.fill();
  for (const [x, top, bottom, pad, face] of [[x1, y1, y0, 1 / 3, 0], [xn - w, y1 - rise * 0.12, y0 - rise * 0.52, 2 / 3, 1]]){
    c.fillStyle = color('room.wood'); rr(c, x, top, w, bottom - top, 8 * k); c.fill();
    c.fillStyle = color('room.wood', 'shade'); c.fillRect(x + w * 0.62, top + 8 * k, w * 0.38, bottom - top - 16 * k);
    c.fillStyle = alpha('room.woodDark', 0.5); for (let y = top + 70 * k; y < bottom - 10 * k; y += 70 * k) c.fillRect(x, y, w, 4 * k);
    c.fillStyle = color('thing.teal'); rr(c, x + face * w - 14 * k, y0 - rise * pad - 85 * k, 28 * k, 170 * k, 14 * k); c.fill();
  }
}
/* a vine hanging from (ax, ay) to (hx, hy) (where the hands hold it, or where its end hangs), leafy along its length */
export function vine(c, ax, ay, hx, hy, k, sway = 0){
  const mx = (ax + hx) / 2 + sway * 40 * k, my = (ay + hy) / 2;
  c.save(); c.strokeStyle = color('meadow.deep'); c.lineCap = 'round'; c.lineWidth = Math.max(3, 12 * k);
  c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, hx, hy); c.stroke();
  c.strokeStyle = color('meadow.leaf'); c.lineWidth = Math.max(2, 5 * k); c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, hx, hy); c.stroke();
  for (let q = 1; q < 7; q++){
    const u = q / 7, x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * hx, y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * my + u * u * hy, d = q % 2 ? 1 : -1;
    c.fillStyle = color(q % 2 ? 'meadow.fresh' : 'meadow.leaf'); c.beginPath(); c.ellipse(x + d * 16 * k, y, 16 * k, 8 * k, d * 0.6, 0, TAU); c.fill();
  }
  c.restore();
}
/* the branch the vine hangs from: from a trunk at x0 out to x1 at height y */
export function branch(c, x0, x1, y, k){
  const th = 30 * k;
  c.fillStyle = color('earth.bark'); c.beginPath(); c.moveTo(x0, y - th * 0.9); c.quadraticCurveTo((x0 + x1) / 2, y - th * 1.4, x1, y - th * 0.3); c.lineTo(x1, y + th * 0.3); c.quadraticCurveTo((x0 + x1) / 2, y - th * 0.2, x0, y + th * 0.9); c.closePath(); c.fill();
  c.fillStyle = color('earth.bark', 'shade'); c.globalAlpha = 0.5; c.beginPath(); c.moveTo(x0, y + th * 0.3); c.quadraticCurveTo((x0 + x1) / 2, y + th * 0.1, x1, y + th * 0.1); c.lineTo(x1, y + th * 0.3); c.quadraticCurveTo((x0 + x1) / 2, y - th * 0.2 + th * 0.4, x0, y + th * 0.9); c.closePath(); c.fill(); c.globalAlpha = 1;
  /* a leafy clump round the end, where the vine is tied */
  for (const [dx, dy, r, col] of [[-90, -30, 70, 'meadow.leaf'], [20, -50, 84, 'meadow.fresh'], [100, -10, 62, 'meadow.leaf'], [-20, 10, 56, 'meadow.fresh'], [60, 30, 48, 'meadow.grass']]){ c.fillStyle = color(col); c.beginPath(); c.arc(x1 + dx * k, y + dy * k, r * k, 0, TAU); c.fill(); }
}
