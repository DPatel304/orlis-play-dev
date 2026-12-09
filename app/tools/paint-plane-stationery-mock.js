/* Paint Plane, a stationery theme (owner, 2026-12-09: "Should our planes be colored pencils instead? Can enemies be more in theme too?" -> "Mock-up all"):
   MOCK ONLY, nothing in the game changes. ?frame=sheet | wave | ink-boss | eraser-boss. Ground: the adventure map the owner picked (line art, never changes colour).
   Enemies come in pencil-sketch grey (to be painted) and painted (their colours, smiling, drifting off), as the gloom does now. */
import { color, alpha } from '../src/games/assets/palette.js';

const W = 1920, H = 1080, TAU = Math.PI * 2;
const cv = document.getElementById('c'), c = cv.getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'sheet';
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const LW = H * 0.0026;
const inkOn = (a = 0.5, w = 1) => { c.strokeStyle = alpha('shade.mid', a); c.fillStyle = alpha('shade.mid', a); c.lineWidth = LW * w; c.lineCap = 'round'; c.lineJoin = 'round'; };
const paper = () => { c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H); };
const R = (k) => hash(k * 1.37 + 0.11);
const circ = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
const scallop = (x, y, r, n = 9, k = 0.22) => { c.beginPath(); for (let i = 0; i <= n; i++){ const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, am = (a0 + a1) / 2; const p0 = [x + Math.cos(a0) * r, y + Math.sin(a0) * r], pm = [x + Math.cos(am) * r * (1 + k), y + Math.sin(am) * r * (1 + k)], p1 = [x + Math.cos(a1) * r, y + Math.sin(a1) * r]; if (!i) c.moveTo(...p0); if (i < n) c.quadraticCurveTo(pm[0], pm[1], p1[0], p1[1]); } c.closePath(); c.stroke(); };
const wiggle = (pts, w = 1) => { c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++){ const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } c.lineTo(...pts[pts.length - 1]); c.stroke(); };
const river = (fx, wid, dash = false) => { const L = [], Rr = []; for (let y = -40; y <= H + 40; y += 30){ const x = fx(y); L.push([x - wid, y]); Rr.push([x + wid, y]); } wiggle(L); wiggle(Rr); if (dash){ c.setLineDash([H * 0.012, H * 0.018]); const M = []; for (let y = -40; y <= H + 40; y += 30) M.push([fx(y), y]); wiggle(M); c.setLineDash([]); } };
function map(){
  paper(); inkOn(0.4);
  const rv = (y) => W * (0.68 + Math.sin(y / H * 3) * 0.08); river(rv, H * 0.03);
  inkOn(0.25); for (let y = 0; y < H; y += H * 0.05){ c.beginPath(); c.moveTo(rv(y) - H * 0.012, y); c.quadraticCurveTo(rv(y), y - H * 0.006, rv(y) + H * 0.012, y); c.stroke(); }
  inkOn(0.4);
  for (const y of [H * 0.25, H * 0.72]){ const x = rv(y); c.strokeRect(x - H * 0.05, y - H * 0.02, H * 0.1, H * 0.04); for (let k = -0.04; k <= 0.04; k += 0.016){ c.beginPath(); c.moveTo(x + k * H, y - H * 0.02); c.lineTo(x + k * H, y + H * 0.02); c.stroke(); } }
  c.setLineDash([H * 0.004, H * 0.014]); inkOn(0.5, 1.4); const tr = []; for (let y = -40; y <= H + 40; y += 40) tr.push([W * (0.35 + Math.sin(y / H * 5) * 0.12), y]); wiggle(tr); c.setLineDash([]); inkOn(0.4);
  const hill = (x, y, s) => { c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x - s * 0.2, y - s * 1.1, x, y - s * 0.9); c.quadraticCurveTo(x + s * 0.3, y - s * 1.1, x + s, y); c.stroke(); for (let k = 0.2; k < 0.9; k += 0.18){ c.beginPath(); c.moveTo(x + s * k, y - s * (0.8 - k * 0.8)); c.lineTo(x + s * k + s * 0.08, y - s * 0.05); c.stroke(); } };
  for (let k = 0; k < 7; k++) hill(R(k + 800) * W * 0.25 + (k % 2) * W * 0.02, R(k + 830) * H, H * (0.05 + R(k + 860) * 0.04));
  const pine = (x, y, s) => { c.beginPath(); c.moveTo(x, y - s); c.lineTo(x - s * 0.45, y - s * 0.35); c.lineTo(x - s * 0.2, y - s * 0.35); c.lineTo(x - s * 0.55, y + s * 0.2); c.lineTo(x + s * 0.55, y + s * 0.2); c.lineTo(x + s * 0.2, y - s * 0.35); c.lineTo(x + s * 0.45, y - s * 0.35); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(x, y + s * 0.2); c.lineTo(x, y + s * 0.4); c.stroke(); };
  for (let k = 0; k < 22; k++){ const x = W * (0.82 + R(k + 900) * 0.18), y = R(k + 930) * H; pine(x, y, H * (0.025 + R(k + 960) * 0.015)); }
  for (let k = 0; k < 10; k++){ const x = W * (0.45 + R(k + 1000) * 0.15), y = H * (0.05 + R(k + 1030) * 0.3); pine(x, y, H * 0.022); }
  /* the castle */
  const cx = W * 0.5, cy = H * 0.62, s = H * 0.06; c.strokeRect(cx - s, cy - s * 0.6, s * 2, s * 1.2); for (const dx of [-1, 1]){ c.strokeRect(cx + dx * s - s * 0.3, cy - s, s * 0.6, s * 1.6); for (let k = 0; k < 3; k++) c.strokeRect(cx + dx * s - s * 0.3 + k * s * 0.22, cy - s * 1.12, s * 0.14, s * 0.12); } c.beginPath(); c.arc(cx, cy + s * 0.6, s * 0.3, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(cx + s, cy - s); c.lineTo(cx + s, cy - s * 1.6); c.lineTo(cx + s * 1.4, cy - s * 1.45); c.lineTo(cx + s, cy - s * 1.3); c.stroke();
  /* the windmill */
  const wx = W * 0.12, wy = H * 0.85; c.beginPath(); c.moveTo(wx - s * 0.4, wy + s * 0.6); c.lineTo(wx - s * 0.25, wy - s * 0.4); c.lineTo(wx + s * 0.25, wy - s * 0.4); c.lineTo(wx + s * 0.4, wy + s * 0.6); c.closePath(); c.stroke(); for (let k = 0; k < 4; k++){ c.save(); c.translate(wx, wy - s * 0.4); c.rotate(k * Math.PI / 2 + 0.4); c.strokeRect(s * 0.08, -s * 0.12, s * 0.8, s * 0.24); c.restore(); }
  /* the compass rose */
  const rx = W * 0.92, ry = H * 0.1, rr2 = H * 0.05; circ(rx, ry, rr2 * 0.55); c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4 - Math.PI / 2, l = k % 2 ? rr2 * 0.5 : rr2; c.lineTo(rx + Math.cos(a) * l, ry + Math.sin(a) * l); c.lineTo(rx + Math.cos(a + Math.PI / 8) * rr2 * 0.18, ry + Math.sin(a + Math.PI / 8) * rr2 * 0.18); } c.closePath(); c.stroke();
}

/* ---------- the pieces ---------- */
const INK = color('shade.ink');
const GREY = { fill: '#d9d6e2', shade: '#b9b5c8', line: '#8f8aa6' };          /* (mock: the sketch-grey of an unpainted thing) */
const edge = (w = 1) => { c.strokeStyle = INK; c.lineWidth = H * 0.0035 * w; c.lineJoin = 'round'; c.lineCap = 'round'; };
const fillEdge = (f, w) => { c.fillStyle = f; c.fill(); edge(w); c.stroke(); };
const rrect = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const eyes = (x, y, s, mood = 'grump', grey = false) => {
  c.fillStyle = INK;
  if (mood === 'happy'){ edge(0.9); for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * s * 0.32, y, s * 0.13, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } c.beginPath(); c.arc(x, y + s * 0.18, s * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); c.fillStyle = alpha('touch.bubblegum', 0.5); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(x + d * s * 0.5, y + s * 0.15, s * 0.11, s * 0.07, 0, 0, TAU); c.fill(); } return; }
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(x + d * s * 0.3, y, s * 0.09, s * 0.12, 0, 0, TAU); c.fill(); }
  edge(0.8);
  if (mood === 'grump'){ for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * s * 0.45, y - s * 0.22); c.lineTo(x + d * s * 0.15, y - s * 0.15); c.stroke(); } c.beginPath(); c.arc(x, y + s * 0.35, s * 0.15, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); }
  if (mood === 'mischief'){ c.beginPath(); c.moveTo(x - s * 0.2, y + s * 0.22); c.quadraticCurveTo(x, y + s * 0.38, x + s * 0.25, y + s * 0.18); c.stroke(); }
};

/* the player's coloured pencil, flying tip-first (up), with a short crayon trail behind it */
function pencil(x, y, s, col, { tilt = 0, trail = true } = {}){
  const P = color(col), Pd = color(col, 'shade'), Pl = color(col, 'light');
  if (trail){ c.save(); c.strokeStyle = alpha(col, 0.55); c.lineWidth = s * 0.16; c.lineCap = 'round'; c.beginPath(); for (let k = 0; k <= 12; k++){ const yy = y + s * 0.95 + k * s * 0.18; c.lineTo(x + Math.sin(k * 0.9 + x) * s * 0.12 - tilt * k * s * 0.05, yy); } c.stroke(); c.restore(); }
  c.save(); c.translate(x, y); c.rotate(tilt);
  const w = s * 0.32, L = s * 1.3;
  /* eraser end, ferrule, body (three faces), wood cone, graphite tip */
  rrect(-w / 2, L * 0.45, w, s * 0.22, s * 0.06); fillEdge(color('toy.pink'));
  c.beginPath(); c.rect(-w / 2, L * 0.36, w, s * 0.12); fillEdge(color('toy.steel'));
  c.strokeStyle = alpha('shade.mid', 0.6); c.lineWidth = H * 0.002; for (const k of [0.39, 0.42]){ c.beginPath(); c.moveTo(-w / 2, L * k); c.lineTo(w / 2, L * k); c.stroke(); }
  c.beginPath(); c.rect(-w / 2, -L * 0.3, w, L * 0.66); fillEdge(P);
  c.fillStyle = Pl; c.fillRect(-w / 2 + w * 0.08, -L * 0.3 + 2, w * 0.22, L * 0.66 - 4); c.fillStyle = Pd; c.fillRect(w / 2 - w * 0.3, -L * 0.3 + 2, w * 0.22, L * 0.66 - 4);
  c.beginPath(); c.rect(-w / 2, -L * 0.3, w, L * 0.66); edge(); c.stroke();
  c.beginPath(); c.moveTo(-w / 2, -L * 0.3); c.quadraticCurveTo(-w * 0.25, -L * 0.36, -w * 0.18, -L * 0.52); c.lineTo(w * 0.18, -L * 0.52); c.quadraticCurveTo(w * 0.25, -L * 0.36, w / 2, -L * 0.3); c.closePath(); fillEdge(color('earth.peach'));
  c.beginPath(); c.moveTo(-w * 0.18, -L * 0.52); c.lineTo(0, -L * 0.66); c.lineTo(w * 0.18, -L * 0.52); c.closePath(); fillEdge(Pd);
  /* a face on the pencil, the child's own Cubo-style eyes */
  c.fillStyle = INK; for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * w * 0.17, -L * 0.1, w * 0.07, w * 0.1, 0, 0, TAU); c.fill(); }
  edge(0.8); c.beginPath(); c.arc(0, -L * 0.04, w * 0.15, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  /* little wings */
  c.beginPath(); c.moveTo(-w / 2, L * 0.05); c.quadraticCurveTo(-w * 1.6, L * 0.0, -w * 1.7, L * 0.22); c.lineTo(-w / 2, L * 0.24); c.closePath(); fillEdge(color('earth.snow'), 0.9);
  c.beginPath(); c.moveTo(w / 2, L * 0.05); c.quadraticCurveTo(w * 1.6, L * 0.0, w * 1.7, L * 0.22); c.lineTo(w / 2, L * 0.24); c.closePath(); fillEdge(color('earth.snow'), 0.9);
  c.restore();
}
/* the pencil's shot: a fat round dot of its colour */
const dot = (x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, TAU); fillEdge(color(col), 0.7); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, TAU); c.fill(); };

/* ERASER: a chunky two-tone block eraser that wobbles in; takes three dots */
function eraser(x, y, s, painted = false, rot = 0.15){
  c.save(); c.translate(x, y); c.rotate(rot);
  rrect(-s, -s * 0.55, s * 2, s * 1.1, s * 0.25); fillEdge(painted ? color('toy.pink') : GREY.fill);
  c.save(); rrect(-s, -s * 0.55, s * 2, s * 1.1, s * 0.25); c.clip(); c.fillStyle = painted ? color('touch.skyBlue') : GREY.shade; c.fillRect(s * 0.25, -s, s * 2, s * 2); c.restore();
  rrect(-s, -s * 0.55, s * 2, s * 1.1, s * 0.25); edge(); c.stroke();
  c.beginPath(); c.moveTo(s * 0.25, -s * 0.55); c.lineTo(s * 0.25, s * 0.55); c.stroke();
  /* crumbs */
  c.fillStyle = painted ? color('toy.pink', 'light') : GREY.line; for (let k = 0; k < 4; k++){ c.beginPath(); c.arc(-s * 0.9 + k * s * 0.22, s * 0.8 + (k % 2) * s * 0.1, s * 0.06, 0, TAU); c.fill(); }
  eyes(-s * 0.38, -s * 0.05, s * 0.9, painted ? 'happy' : 'grump');
  c.restore();
}
/* INK BLOT: a splat with a face; it spits ink drops (the enemy shots) */
function inkBlot(x, y, s, painted = false, t = 0){
  c.beginPath(); for (let k = 0; k <= 24; k++){ const a = k / 24 * TAU, r = s * (0.85 + 0.18 * Math.sin(a * 5 + t) + (k % 6 === 0 ? 0.25 : 0)); k ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath();
  fillEdge(painted ? color('touch.grape') : GREY.shade);
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(x - s * 0.35, y - s * 0.4, s * 0.2, s * 0.1, -0.5, 0, TAU); c.fill();
  c.fillStyle = painted ? color('earth.snow') : '#ffffff'; for (const d of [-1, 1]){ c.beginPath(); c.ellipse(x + d * s * 0.3, y - s * 0.05, s * 0.2, s * 0.24, 0, 0, TAU); c.fill(); edge(0.7); c.stroke(); }
  if (painted){ eyes(x, y + s * 0.05, s, 'happy'); return; }
  c.fillStyle = INK; for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * s * 0.3, y, s * 0.09, 0, TAU); c.fill(); }
  c.beginPath(); c.ellipse(x, y + s * 0.42, s * 0.13, s * 0.1, 0, 0, TAU); c.fillStyle = INK; c.fill();
}
const inkDrop = (x, y, r) => { c.beginPath(); c.moveTo(x, y - r * 1.8); c.quadraticCurveTo(x + r * 1.1, y - r * 0.2, x, y + r); c.quadraticCurveTo(x - r * 1.1, y - r * 0.2, x, y - r * 1.8); c.closePath(); fillEdge(color('night.dusk'), 0.8); };
/* PAPER PLANE: a folded paper dart that zig-zags down */
function paperPlane(x, y, s, painted = false, rot = 0.4){
  c.save(); c.translate(x, y); c.rotate(rot);
  const f = painted ? color('toy.yellow') : '#ffffff', f2 = painted ? color('toy.yellow', 'shade') : GREY.fill;
  c.beginPath(); c.moveTo(0, s); c.lineTo(-s * 0.9, -s * 0.8); c.lineTo(0, -s * 0.4); c.closePath(); fillEdge(f);
  c.beginPath(); c.moveTo(0, s); c.lineTo(s * 0.9, -s * 0.8); c.lineTo(0, -s * 0.4); c.closePath(); fillEdge(f2);
  edge(0.6); c.beginPath(); c.moveTo(0, s); c.lineTo(0, -s * 0.4); c.stroke();
  if (!painted){ c.strokeStyle = alpha('touch.skyBlue', 0.5); c.lineWidth = H * 0.0018; for (let k = 1; k < 4; k++){ c.beginPath(); c.moveTo(-s * 0.9 + k * s * 0.15, -s * 0.8 + k * s * 0.05); c.lineTo(-s * 0.2 + k * s * 0.03, -s * 0.5 + k * s * 0.35); c.stroke(); } }
  c.restore();
  eyes(x - s * 0.25, y - s * 0.15, s * 0.7, painted ? 'happy' : 'mischief');
}
/* SCRIBBLE BUG: a tangle of pencil scribble with eyes and wiggly legs */
function scribbleBug(x, y, s, painted = false, seed = 3){
  c.save(); c.strokeStyle = painted ? color('thing.teal') : GREY.line; c.lineWidth = H * 0.004; c.lineCap = 'round';
  c.beginPath(); for (let k = 0; k < 60; k++){ const a = k * 0.9 + seed, r = s * (0.45 + 0.4 * hash(k + seed)); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85); } c.stroke();
  for (const d of [-1, 1]) for (let k = 0; k < 3; k++){ c.beginPath(); c.moveTo(x + d * s * 0.6, y - s * 0.3 + k * s * 0.3); c.quadraticCurveTo(x + d * s * 1.0, y - s * 0.4 + k * s * 0.32, x + d * s * 1.15, y - s * 0.15 + k * s * 0.32); c.stroke(); }
  c.restore();
  c.fillStyle = '#ffffff'; for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * s * 0.25, y - s * 0.1, s * 0.22, 0, TAU); c.fill(); edge(0.7); c.stroke(); }
  if (painted){ eyes(x, y - s * 0.05, s * 0.9, 'happy'); return; }
  c.fillStyle = INK; for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * s * 0.25 + s * 0.05, y - s * 0.08, s * 0.09, 0, TAU); c.fill(); }
}
/* SHARPENER: a little box sharpener that chases you; touching it pops your pencil */
function sharpener(x, y, s, painted = false){
  rrect(x - s * 0.75, y - s * 0.6, s * 1.5, s * 1.2, s * 0.18); fillEdge(painted ? color('thing.orange') : GREY.fill);
  c.beginPath(); c.moveTo(x - s * 0.75, y + s * 0.3); c.lineTo(x + s * 0.75, y + s * 0.3); edge(0.7); c.stroke();
  c.beginPath(); c.arc(x, y + s * 0.6, s * 0.32, Math.PI, 0); fillEdge(painted ? color('thing.orange', 'shade') : GREY.shade, 0.8);
  c.beginPath(); c.arc(x, y + s * 0.6, s * 0.16, Math.PI, 0); c.fillStyle = INK; c.fill();
  c.beginPath(); c.rect(x - s * 0.55, y - s * 0.48, s * 0.4, s * 0.2); fillEdge(color('toy.steel'), 0.6);
  eyes(x + s * 0.1, y - s * 0.05, s * 0.85, painted ? 'happy' : 'grump');
  if (!painted){ c.strokeStyle = alpha('shade.mid', 0.6); c.lineWidth = H * 0.003; for (const k of [0, 1, 2]){ c.beginPath(); c.moveTo(x - s * 1.0, y - s * 0.3 + k * s * 0.3); c.lineTo(x - s * 1.4, y - s * 0.3 + k * s * 0.3); c.stroke(); } }
}
/* BOSS A: the Big Ink Bottle (cork, label, a sleepy-grumpy face; it spills ink drops; painted it smiles and the label blooms) */
function inkBottle(x, y, s, painted = false){
  rrect(x - s * 0.22, y - s * 1.05, s * 0.44, s * 0.25, s * 0.06); fillEdge(color('earth.clay'));
  rrect(x - s * 0.3, y - s * 0.85, s * 0.6, s * 0.25, s * 0.05); fillEdge(painted ? color('touch.lagoon', 'light') : '#e8e6ef');
  c.beginPath(); c.moveTo(x - s * 0.3, y - s * 0.6); c.quadraticCurveTo(x - s * 0.85, y - s * 0.55, x - s * 0.85, y); c.lineTo(x - s * 0.85, y + s * 0.6); c.quadraticCurveTo(x - s * 0.85, y + s * 0.8, x - s * 0.6, y + s * 0.8); c.lineTo(x + s * 0.6, y + s * 0.8); c.quadraticCurveTo(x + s * 0.85, y + s * 0.8, x + s * 0.85, y + s * 0.6); c.lineTo(x + s * 0.85, y); c.quadraticCurveTo(x + s * 0.85, y - s * 0.55, x + s * 0.3, y - s * 0.6); c.closePath();
  fillEdge(painted ? color('touch.lagoon', 'light') : '#e8e6ef', 1.3);
  c.save(); c.clip(); c.fillStyle = painted ? color('touch.lagoon') : color('night.dusk'); c.fillRect(x - s, y - s * 0.15, s * 2, s); c.restore();
  rrect(x - s * 0.55, y + s * 0.05, s * 1.1, s * 0.5, s * 0.08); fillEdge(color('shade.paper'));
  if (painted){ for (let k = 0; k < 5; k++){ c.fillStyle = color(['toy.red', 'toy.yellow', 'toy.green', 'toy.blue', 'toy.purple'][k]); c.beginPath(); c.arc(x - s * 0.36 + k * s * 0.18, y + s * 0.3, s * 0.06, 0, TAU); c.fill(); } }
  else { c.strokeStyle = alpha('shade.mid', 0.6); c.lineWidth = H * 0.003; for (const k of [0.18, 0.3, 0.42]){ c.beginPath(); c.moveTo(x - s * 0.4, y + s * k); c.lineTo(x + s * 0.4, y + s * k); c.stroke(); } }
  eyes(x, y - s * 0.3, s * 0.75, painted ? 'happy' : 'grump');
}
/* BOSS B: the Eraser King (a giant eraser with a paper crown and a pencil sceptre) */
function eraserKing(x, y, s, painted = false){
  eraser(x, y, s * 0.75, painted, 0);
  c.beginPath(); c.moveTo(x - s * 0.5, y - s * 0.38); c.lineTo(x - s * 0.55, y - s * 0.75); c.lineTo(x - s * 0.3, y - s * 0.55); c.lineTo(x, y - s * 0.85); c.lineTo(x + s * 0.3, y - s * 0.55); c.lineTo(x + s * 0.55, y - s * 0.75); c.lineTo(x + s * 0.5, y - s * 0.38); c.closePath(); fillEdge(painted ? color('ui.gold') : GREY.fill);
  for (const k of [-0.55, 0, 0.55]){ c.beginPath(); c.arc(x + k * s, y - s * (k ? 0.77 : 0.88), s * 0.05, 0, TAU); fillEdge(painted ? color('toy.red') : GREY.shade, 0.6); }
}
/* PICKUPS: a crayon star (triple shot) and a big paint drop (a buddy pencil) */
function crayonStar(x, y, r, rot = 0){
  c.beginPath(); for (let k = 0; k < 10; k++){ const a = rot - Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); fillEdge(color('ui.gold'), 1);
  c.save(); c.clip(); c.strokeStyle = alpha('toy.orange', 0.5); c.lineWidth = H * 0.003; for (let k = -r; k < r; k += r * 0.18){ c.beginPath(); c.moveTo(x + k, y - r); c.lineTo(x + k + r * 0.4, y + r); c.stroke(); } c.restore();
  eyes(x, y + r * 0.05, r * 0.7, 'happy');
}
function paintDropPick(x, y, r){
  c.beginPath(); c.moveTo(x, y - r * 1.5); c.quadraticCurveTo(x + r * 1.15, y - r * 0.1, x, y + r); c.quadraticCurveTo(x - r * 1.15, y - r * 0.1, x, y - r * 1.5); c.closePath();
  const g = c.createLinearGradient(x - r, y, x + r, y); ['toy.red', 'toy.yellow', 'toy.green', 'toy.blue', 'toy.purple'].forEach((n, i) => g.addColorStop(i / 4, color(n))); c.fillStyle = g; c.fill(); edge(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.2, r * 0.15, r * 0.28, 0.3, 0, TAU); c.fill();
}
const label = (t, x, y, s = 30) => { c.font = `700 ${s}px Nunito, system-ui, sans-serif`; c.textAlign = 'center'; c.fillStyle = INK; c.fillText(t, x, y); };
const pop = (x, y, r, col) => { for (let k = 0; k < 14; k++){ const a = k / 14 * TAU, d = r * (0.6 + hash(k) * 0.7); c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); c.rotate(a * 3); c.fillStyle = color([col, 'ui.gold', 'earth.snow'][k % 3]); c.fillRect(-r * 0.08, -r * 0.04, r * 0.16, r * 0.08); c.restore(); } };

/* ---------- the frames ---------- */
const PC = ['fav.sky', 'fav.green', 'fav.yellow', 'fav.pink'];
function sheet(){
  c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H);
  label('Paint Plane: the stationery set (mock-up)', W / 2, 70, 44);
  label('Players: coloured pencils, tip first', W * 0.17, 150, 28);
  PC.forEach((p, i) => pencil(W * (0.07 + i * 0.075), 330, 120, p, { tilt: (i - 1.5) * 0.08, trail: i < 2 }));
  dot(W * 0.07, 190, 12, PC[0]); dot(W * 0.14, 200, 12, PC[1]);
  label('Pickups', W * 0.17, 640, 28); crayonStar(W * 0.1, 740, 55, 0.1); label('crayon star: triple', W * 0.1, 840, 22); paintDropPick(W * 0.24, 740, 48); label('paint drop: buddy pencil', W * 0.24, 840, 22);
  const row = [['Eraser', 'wobbles in, 3 dots', (x, y, p) => eraser(x, y, 55, p)], ['Ink blot', 'spits ink drops', (x, y, p) => inkBlot(x, y, 55, p)], ['Paper plane', 'zig-zags down', (x, y, p) => paperPlane(x, y, 55, p)], ['Scribble bug', 'scuttles side to side', (x, y, p) => scribbleBug(x, y, 55, p)], ['Sharpener', 'chases you (touch = pop)', (x, y, p) => sharpener(x, y, 55, p)]];
  label('Enemies: sketch-grey, then painted', W * 0.66, 150, 28);
  row.forEach(([n, d, f], i) => { const x = W * (0.42 + i * 0.11); f(x, 260, false); f(x, 440, true); label(n, x, 540, 24); label(d, x, 572, 18); });
  inkDrop(W * 0.465, 330, 10); inkDrop(W * 0.475, 365, 10);
  label('Boss A: the Big Ink Bottle', W * 0.52, 640, 28); inkBottle(W * 0.44, 860, 150); inkBottle(W * 0.61, 860, 150, true);
  label('Boss B: the Eraser King', W * 0.83, 640, 28); eraserKing(W * 0.76, 880, 170); eraserKing(W * 0.92, 880, 170, true);
  label('grey', W * 0.44, 1060, 20); label('painted', W * 0.61, 1060, 20); label('grey', W * 0.76, 1060, 20); label('painted', W * 0.92, 1060, 20);
}
function wave(){
  map();
  const u = H;
  eraser(W * 0.22, H * 0.2, u * 0.05, false, 0.2); eraser(W * 0.38, H * 0.14, u * 0.05, true, -0.2);
  inkBlot(W * 0.55, H * 0.3, u * 0.045); inkDrop(W * 0.53, H * 0.46, u * 0.012); inkDrop(W * 0.51, H * 0.6, u * 0.012);
  paperPlane(W * 0.72, H * 0.22, u * 0.05, false, 0.5); paperPlane(W * 0.82, H * 0.12, u * 0.05, true, -0.4);
  scribbleBug(W * 0.42, H * 0.45, u * 0.045); sharpener(W * 0.76, H * 0.55, u * 0.045);
  crayonStar(W * 0.88, H * 0.42, u * 0.04, 0.2);
  for (const y of [0.78, 0.66, 0.54]) dot(W * 0.3, H * y, u * 0.011, PC[0]);
  for (const y of [0.76, 0.62]) dot(W * 0.62, H * y, u * 0.011, PC[1]);
  pencil(W * 0.3, H * 0.9, u * 0.075, PC[0], { tilt: -0.08 });
  pop(W * 0.62, H * 0.91, u * 0.06, PC[1]); c.globalAlpha = 0.4; pencil(W * 0.62, H * 0.97, u * 0.075, PC[1]); c.globalAlpha = 1;
  label('(green just popped: back in 2 s)', W * 0.62, H * 0.82, 22);
}
function inkBoss(){
  map(); const u = H;
  inkBottle(W * 0.5, H * 0.33, u * 0.2);
  for (const [x, y] of [[0.42, 0.55], [0.56, 0.62], [0.5, 0.72]]) inkDrop(W * x, H * y, u * 0.013);
  PC.forEach((p, i) => { const x = W * (0.2 + i * 0.2); for (const y of [0.78, 0.66]) dot(x, H * y, u * 0.011, p); pencil(x, H * 0.9, u * 0.065, p, { tilt: (i - 1.5) * 0.06 }); });
  scribbleBug(W * 0.15, H * 0.3, u * 0.04, true); paperPlane(W * 0.85, H * 0.25, u * 0.045, true, -0.3);
}
function eraserBoss(){
  map(); const u = H;
  eraserKing(W * 0.5, H * 0.33, u * 0.2);
  eraser(W * 0.3, H * 0.45, u * 0.035, false, 0.3); eraser(W * 0.7, H * 0.45, u * 0.035, false, -0.3);
  PC.slice(0, 3).forEach((p, i) => { const x = W * (0.25 + i * 0.25); for (const y of [0.78, 0.66]) dot(x, H * y, u * 0.011, p); pencil(x, H * 0.9, u * 0.07, p, { tilt: (i - 1) * 0.06 }); });
  paintDropPick(W * 0.85, H * 0.6, u * 0.035);
}
({ sheet, wave, 'ink-boss': inkBoss, 'eraser-boss': eraserBoss })[frame]();
window.__ready = true;
