/* Paint Plane ground options (owner, 2026-12-09: "having it be grey is too distracting"): MOCK ONLY, the game is unchanged.
   ?frame=book | soft | dino. Each shows the same moment: two planes, gloom overhead (some painted), the lower part of the ground already cleared. */
import { color, alpha } from '../src/games/assets/palette.js';
import { ground, gloomBalloon, gloomKite, cloud, plane, paintDrop, splat } from '../src/games/paint-plane/art.js';
import { DINOS } from '../src/games/ptero-dinos.js';
const PLAYER_COLORS = ['fav.sky', 'fav.green', 'fav.yellow', 'fav.pink'].map(n => color(n));

const W = 1920, H = 1080, TAU = Math.PI * 2;
const cv = document.getElementById('c'), c = cv.getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'book';
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const CLEAR_Y = 0.55;      /* below this the ground is "cleared" in the mock */
const off = (w = W, h = H) => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; };

/* ---- A: colouring book. The real town, as line art (ink on paper); a cleared place is coloured in, still with its lines ---- */
function book(){
  const col = off(), g = col.getContext('2d');
  ground(g, W, H, 3.3, () => 'town', 1);
  /* lines: edges of the coloured picture */
  const src = g.getImageData(0, 0, W, H).data, lum = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) lum[i] = 0.3 * src[i * 4] + 0.59 * src[i * 4 + 1] + 0.11 * src[i * 4 + 2];
  const ln = off(), lg = ln.getContext('2d'), out = lg.createImageData(W, H), ink = [0x2f, 0x2b, 0x45];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++){
    const i = y * W + x, gx = lum[i + 1] - lum[i - 1], gy = lum[i + W] - lum[i - W], e = Math.min(1, Math.max(0, (Math.hypot(gx, gy) - 10) / 30));
    out.data[i * 4] = ink[0]; out.data[i * 4 + 1] = ink[1]; out.data[i * 4 + 2] = ink[2]; out.data[i * 4 + 3] = e * 200;
  }
  lg.putImageData(out, 0, 0);
  c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H);
  c.save(); c.beginPath(); c.rect(0, CLEAR_Y * H, W, H); c.clip(); c.globalAlpha = 0.85; c.drawImage(col, 0, 0); c.restore();
  c.drawImage(ln, 0, 0);
}

/* ---- B: soft and abstract. Big rounded patches in quiet greens and creams, low contrast; a cleared place warms up ---- */
function soft(){
  const quiet = ['meadow.haze', 'meadow.far', 'meadow.soft', 'sky.horizon', 'earth.path'];
  const warm = ['meadow.soft', 'meadow.lawn', 'meadow.grass', 'earth.path', 'sky.sun'];
  for (const [y0, y1, set] of [[0, CLEAR_Y, quiet], [CLEAR_Y, 1, warm]]){
    c.save(); c.beginPath(); c.rect(0, y0 * H, W, (y1 - y0) * H); c.clip();
    c.fillStyle = color(set[0]); c.fillRect(0, 0, W, H);
    for (let k = 0; k < 28; k++){
      const x = hash(k) * W, y = hash(k + 50) * H, r = H * (0.12 + hash(k + 90) * 0.18);
      c.fillStyle = alpha(set[1 + (k % 4)], 0.55); c.beginPath(); c.ellipse(x, y, r * 1.4, r, hash(k + 7) * 3, 0, TAU); c.fill();
    }
    /* a few soft winding lines, like a path or a stream, very faint */
    c.strokeStyle = alpha(set === quiet ? 'sky.mid' : 'sea.sunlit', 0.35); c.lineWidth = H * 0.03; c.lineCap = 'round';
    c.beginPath(); for (let y = -50; y < H + 50; y += 20){ const x = W * (0.32 + Math.sin(y / H * 5) * 0.08); y === -50 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    c.restore();
  }
}

/* ---- C: dinosaur world, with Pterry Flight's own dinosaurs standing about (side-on, like stickers), a lake, ferns, rocks ---- */
function dino(){
  c.fillStyle = color('meadow.lawn'); c.fillRect(0, 0, W, H);
  for (let k = 0; k < 18; k++){ const x = hash(k + 3) * W, y = hash(k + 33) * H, r = H * (0.08 + hash(k + 66) * 0.1); c.fillStyle = alpha(k % 2 ? 'meadow.soft' : 'meadow.grass', 0.6); c.beginPath(); c.ellipse(x, y, r * 1.5, r, 0, 0, TAU); c.fill(); }
  /* the lake */
  c.fillStyle = color('earth.sand'); c.beginPath(); c.ellipse(W * 0.7, H * 0.62, H * 0.3, H * 0.16, -0.2, 0, TAU); c.fill();
  c.fillStyle = color('sea.far'); c.beginPath(); c.ellipse(W * 0.7, H * 0.62, H * 0.26, H * 0.13, -0.2, 0, TAU); c.fill();
  c.fillStyle = color('sea.sunlit'); c.beginPath(); c.ellipse(W * 0.67, H * 0.6, H * 0.12, H * 0.04, -0.2, 0, TAU); c.fill();
  /* a winding sandy path */
  c.strokeStyle = color('earth.path'); c.lineWidth = H * 0.035; c.lineCap = 'round';
  c.beginPath(); for (let y = -40; y < H + 40; y += 20){ const x = W * (0.3 + Math.sin(y / H * 4.2) * 0.07); y === -40 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
  /* ferns and palm tops, rocks */
  const fern = (x, y, s) => { c.fillStyle = color('meadow.deep'); for (let a = 0; a < 7; a++){ c.save(); c.translate(x, y); c.rotate(a / 7 * TAU); c.beginPath(); c.ellipse(s * 0.55, 0, s * 0.55, s * 0.16, 0, 0, TAU); c.fill(); c.restore(); } c.fillStyle = color('meadow.leaf'); c.beginPath(); c.arc(x, y, s * 0.18, 0, TAU); c.fill(); };
  for (let k = 0; k < 16; k++){ const x = hash(k + 120) * W, y = hash(k + 150) * H; if (Math.hypot((x - W * 0.7) / 1.8, y - H * 0.62) < H * 0.2) continue; fern(x, y, H * (0.035 + hash(k + 9) * 0.03)); }
  for (let k = 0; k < 8; k++){ const x = hash(k + 200) * W, y = hash(k + 230) * H; c.fillStyle = color('space.rock'); c.beginPath(); c.ellipse(x, y, H * 0.02, H * 0.014, 0, 0, TAU); c.fill(); c.fillStyle = color('space.dust'); c.beginPath(); c.ellipse(x - H * 0.005, y - H * 0.004, H * 0.008, H * 0.005, 0, 0, TAU); c.fill(); }
  /* the dinosaurs, small, standing on the ground */
  const place = [['longneck', 0.12, 0.42], ['trikes', 0.48, 0.3], ['duckbill', 0.7, 0.66], ['roller', 0.86, 0.22], ['napper', 0.2, 0.82], ['runner', 0.55, 0.9], ['roarer', 0.9, 0.48]];
  for (const [id, x, y] of place){ const d = DINOS.find(q => q.id === id); if (!d) continue; c.fillStyle = 'rgba(40,30,70,0.15)'; c.beginPath(); c.ellipse(x * W, y * H, H * 0.07, H * 0.015, 0, 0, TAU); c.fill(); d.draw(c, x * W, y * H, H * 0.09, 0, 1.2, x > 0.5); }
}


/* ---- colouring-book variations (owner, 2026-12-09: no colour change at all, quiet so the enemies stand out, but more interesting line art).
   Paper with soft grey-violet ink lines only; nothing on the ground ever changes colour. ---- */
const LW = H * 0.0026;
const inkOn = (a = 0.5, w = 1) => { c.strokeStyle = alpha('shade.mid', a); c.fillStyle = alpha('shade.mid', a); c.lineWidth = LW * w; c.lineCap = 'round'; c.lineJoin = 'round'; };
const paper = () => { c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H); };
const R = (k) => hash(k * 1.37 + 0.11);
const circ = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
const scallop = (x, y, r, n = 9, k = 0.22) => { c.beginPath(); for (let i = 0; i <= n; i++){ const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, am = (a0 + a1) / 2; const p0 = [x + Math.cos(a0) * r, y + Math.sin(a0) * r], pm = [x + Math.cos(am) * r * (1 + k), y + Math.sin(am) * r * (1 + k)], p1 = [x + Math.cos(a1) * r, y + Math.sin(a1) * r]; if (!i) c.moveTo(...p0); if (i < n) c.quadraticCurveTo(pm[0], pm[1], p1[0], p1[1]); } c.closePath(); c.stroke(); };
const wiggle = (pts, w = 1) => { c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++){ const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } c.lineTo(...pts[pts.length - 1]); c.stroke(); };
const river = (fx, wid, dash = false) => { const L = [], Rr = []; for (let y = -40; y <= H + 40; y += 30){ const x = fx(y); L.push([x - wid, y]); Rr.push([x + wid, y]); } wiggle(L); wiggle(Rr); if (dash){ c.setLineDash([H * 0.012, H * 0.018]); const M = []; for (let y = -40; y <= H + 40; y += 30) M.push([fx(y), y]); wiggle(M); c.setLineDash([]); } };

/* 1. Storybook town: roofs seen from above, scalloped trees, a winding lane, fences, a pond with ripples and ducks */
function town2(){
  paper(); inkOn(0.42);
  const lane = (y) => W * (0.5 + Math.sin(y / H * 3.2) * 0.12);
  river(lane, H * 0.035, true);
  const roof = (x, y, w, h, rot) => { c.save(); c.translate(x, y); c.rotate(rot); c.strokeRect(-w / 2, -h / 2, w, h); c.beginPath(); c.moveTo(-w / 2, -h / 2); c.lineTo(-w / 2 + h / 2, 0); c.lineTo(-w / 2, h / 2); c.moveTo(w / 2, -h / 2); c.lineTo(w / 2 - h / 2, 0); c.lineTo(w / 2, h / 2); c.moveTo(-w / 2 + h / 2, 0); c.lineTo(w / 2 - h / 2, 0); c.stroke();
    for (let k = -w / 2 + h * 0.18; k < w / 2; k += h * 0.18){ c.beginPath(); c.moveTo(k, -h / 2 + 2); c.lineTo(k, -h / 2 + h * 0.08); c.stroke(); }
    c.strokeRect(w * 0.18, -h * 0.42, h * 0.16, h * 0.16); c.restore(); };
  for (let k = 0; k < 26; k++){ const y = R(k) * H, side = k % 2 ? 1 : -1, x = lane(y) + side * H * (0.12 + R(k + 40) * 0.5); if (x < 0 || x > W) continue; roof(x, y, H * (0.1 + R(k + 7) * 0.06), H * (0.07 + R(k + 9) * 0.02), (R(k + 3) - 0.5) * 0.3);
    /* a garden fence and a path to the door */
    c.setLineDash([H * 0.006, H * 0.008]); c.strokeRect(x - H * 0.09, y - H * 0.07, H * 0.18, H * 0.14); c.setLineDash([]); }
  for (let k = 0; k < 30; k++){ const x = R(k + 100) * W, y = R(k + 140) * H; if (Math.abs(x - lane(y)) < H * 0.1) continue; const r = H * (0.018 + R(k + 160) * 0.02); scallop(x, y, r, 8); c.beginPath(); c.arc(x - r * 0.25, y - r * 0.25, r * 0.35, Math.PI, Math.PI * 1.6); c.stroke(); }
  /* the pond, its ripples, two ducks */
  const px = W * 0.82, py = H * 0.66; c.beginPath(); c.ellipse(px, py, H * 0.14, H * 0.08, 0.2, 0, TAU); c.stroke();
  for (const q of [0.5, 0.75]){ c.beginPath(); c.ellipse(px - H * 0.03, py, H * 0.03 * q * 2, H * 0.012 * q * 2, 0.2, 0, Math.PI); c.stroke(); }
  for (const [dx, dy] of [[0.04, -0.02], [0.07, 0.01]]){ c.beginPath(); c.ellipse(px + dx * H, py + dy * H, H * 0.012, H * 0.008, 0, 0, TAU); c.stroke(); circ(px + dx * H + H * 0.012, py + dy * H - H * 0.006, H * 0.005); }
}

/* 2. Patchwork fields: hand-drawn plots, each filled with its own pattern (rows, dots, waves, sprouts, cross-hatch, little circles), hedges between, a stream */
function patch(){
  paper(); inkOn(0.38);
  const cols = 6, rows = 5, gx = (i, j) => (i / cols) * W + (R(i * 7 + j * 13) - 0.5) * W * 0.06 * (i % cols ? 1 : 0), gy = (i, j) => (j / rows) * H + (R(i * 11 + j * 5 + 3) - 0.5) * H * 0.08 * (j % rows ? 1 : 0);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++){
    const q = [[gx(i, j), gy(i, j)], [gx(i + 1, j), gy(i + 1, j)], [gx(i + 1, j + 1), gy(i + 1, j + 1)], [gx(i, j + 1), gy(i, j + 1)]];
    c.save(); c.beginPath(); q.forEach((p, k) => k ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.stroke(); c.clip();
    const x0 = Math.min(...q.map(p => p[0])), x1 = Math.max(...q.map(p => p[0])), y0 = Math.min(...q.map(p => p[1])), y1 = Math.max(...q.map(p => p[1])), pat = (i * 3 + j * 2) % 6, st = H * 0.03;
    if (pat === 0) for (let y = y0; y < y1; y += st){ c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y + st * 0.6); c.stroke(); }
    if (pat === 1) for (let y = y0 + st / 2; y < y1; y += st) for (let x = x0 + ((y / st) % 2) * st / 2; x < x1; x += st){ c.beginPath(); c.arc(x, y, LW * 1.1, 0, TAU); c.fill(); }
    if (pat === 2) for (let y = y0; y < y1; y += st * 0.9){ c.beginPath(); for (let x = x0; x < x1; x += 6) c.lineTo(x, y + Math.sin(x / st * 2) * st * 0.2); c.stroke(); }
    if (pat === 3) for (let y = y0 + st; y < y1; y += st * 1.3) for (let x = x0 + st; x < x1; x += st * 1.3){ c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - st * 0.5); c.moveTo(x, y - st * 0.25); c.quadraticCurveTo(x - st * 0.3, y - st * 0.5, x - st * 0.35, y - st * 0.25); c.moveTo(x, y - st * 0.3); c.quadraticCurveTo(x + st * 0.3, y - st * 0.6, x + st * 0.35, y - st * 0.35); c.stroke(); }
    if (pat === 4){ c.globalAlpha = 0.6; for (let k = x0 - (y1 - y0); k < x1; k += st * 0.7){ c.beginPath(); c.moveTo(k, y1); c.lineTo(k + (y1 - y0), y0); c.moveTo(k, y0); c.lineTo(k + (y1 - y0), y1); c.stroke(); } c.globalAlpha = 1; }
    if (pat === 5) for (let y = y0 + st; y < y1; y += st * 1.6) for (let x = x0 + st; x < x1; x += st * 1.6) circ(x + (R(x + y) - 0.5) * st * 0.4, y, st * 0.28);
    c.restore();
  }
  /* hedges: scalloped edges along two field lines, and a stream with a footbridge */
  inkOn(0.42, 1.2);
  const st = (y) => W * (0.28 + Math.sin(y / H * 4) * 0.05); c.save(); c.globalCompositeOperation = 'source-over'; c.fillStyle = color('shade.paper');
  c.beginPath(); for (let y = -40; y <= H + 40; y += 30) c.lineTo(st(y) - H * 0.025, y); for (let y = H + 40; y >= -40; y -= 30) c.lineTo(st(y) + H * 0.025, y); c.fill(); c.restore();
  river(st, H * 0.025); inkOn(0.3); for (let y = 20; y < H; y += H * 0.07){ c.beginPath(); c.moveTo(st(y) - H * 0.008, y); c.quadraticCurveTo(st(y), y + H * 0.008, st(y) + H * 0.008, y); c.stroke(); }
}

/* 3. Doodle garden: big looping flowers, curling vines and leaves, mushrooms, snails, little stars, in a loose all-over pattern */
function doodle(){
  paper(); inkOn(0.36);
  const flower = (x, y, r, n) => { for (let i = 0; i < n; i++){ const a = i / n * TAU; c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(r * 0.62, 0, r * 0.42, r * 0.24, 0, 0, TAU); c.stroke(); c.restore(); } circ(x, y, r * 0.22); for (let i = 0; i < 5; i++){ c.beginPath(); c.arc(x + Math.cos(i * 1.3) * r * 0.1, y + Math.sin(i * 1.3) * r * 0.1, LW, 0, TAU); c.fill(); } };
  const leaf = (x, y, s, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 0.5, -s * 0.35, s, 0); c.quadraticCurveTo(s * 0.5, s * 0.35, 0, 0); c.moveTo(0, 0); c.lineTo(s * 0.85, 0); c.stroke(); c.restore(); };
  for (let k = 0; k < 7; k++){ const x0 = R(k + 300) * W, pts = []; for (let y = -40; y <= H + 40; y += 60) pts.push([x0 + Math.sin(y / H * 6 + k) * H * 0.08, y]); wiggle(pts); pts.forEach((p, i) => { if (i % 2) leaf(p[0], p[1], H * 0.04, (i % 4 ? 0.6 : 2.5)); }); }
  for (let k = 0; k < 14; k++) flower(R(k + 400) * W, R(k + 430) * H, H * (0.035 + R(k + 460) * 0.035), 5 + (k % 4));
  for (let k = 0; k < 6; k++){ const x = R(k + 500) * W, y = R(k + 520) * H, s = H * 0.03; c.beginPath(); c.arc(x, y, s, Math.PI, 0); c.closePath(); c.stroke(); c.strokeRect(x - s * 0.3, y, s * 0.6, s * 0.6); circ(x - s * 0.4, y - s * 0.4, s * 0.15); circ(x + s * 0.3, y - s * 0.55, s * 0.12); }
  for (let k = 0; k < 5; k++){ const x = R(k + 600) * W, y = R(k + 620) * H, s = H * 0.022; c.beginPath(); for (let a = 0; a < TAU * 2.2; a += 0.2) c.lineTo(x + Math.cos(a) * s * a / (TAU * 2.2), y + Math.sin(a) * s * a / (TAU * 2.2)); c.stroke(); c.beginPath(); c.moveTo(x - s, y + s); c.lineTo(x + s * 1.6, y + s); c.quadraticCurveTo(x + s * 2, y + s * 0.2, x + s * 1.5, y - s * 0.2); c.stroke(); }
  for (let k = 0; k < 24; k++){ const x = R(k + 700) * W, y = R(k + 730) * H, s = H * 0.008; c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s); c.stroke(); }
}

/* 4. Adventure map: a dotted trail, a river with bridges, hills with hatching, pine woods, a little castle, a windmill, a lighthouse on a lake, a compass rose */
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

/* ---- the same moment on top of every option ---- */
({ book, soft, dino, town2, patch, doodle, map })[frame]();
const u = H;
gloomBalloon(c, W * 0.3, H * 0.22, u * 0.045, { id: 1 });
gloomBalloon(c, W * 0.62, H * 0.16, u * 0.045, { id: 2, painted: true });
gloomKite(c, W * 0.46, H * 0.36, u * 0.05, { id: 3 });
gloomKite(c, W * 0.8, H * 0.3, u * 0.05, { id: 4, painted: true, t: 1 });
cloud(c, W * 0.15, H * 0.12, u * 0.08, {});
splat(c, W * 0.62, H * 0.16, u * 0.06, 0.5, PLAYER_COLORS[1]);
for (const [x, y] of [[0.33, 0.62], [0.33, 0.48], [0.33, 0.35]]) paintDrop(c, W * x, H * y, u * 0.011, PLAYER_COLORS[0]);
for (const [x, y] of [[0.7, 0.66], [0.69, 0.5]]) paintDrop(c, W * x, H * y, u * 0.011, PLAYER_COLORS[1]);
plane(c, W * 0.33, H * 0.92, u * 0.075, { tint: PLAYER_COLORS[0], look: { colour: 'sky' }, t: 0.4 });
plane(c, W * 0.7, H * 0.92, u * 0.075, { tint: PLAYER_COLORS[1], look: { colour: 'green' }, t: 0.9, tilt: 0.15 });
window.__ready = true;
