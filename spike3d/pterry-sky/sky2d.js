/* Pterry Flight look mock-up, direction A: a prettier 2.5D in the Orlis 2D style (throwaway spike, not the game).
   The same valley as direction B, painted: a top-down painted map of the land laid out in perspective row by row (so the ground really falls
   away below Pterry), painted mountain layers with a smoking volcano, upright painted dinosaurs (the approved 2D designs, ptero-dinos.js),
   clouds at Pterry's height and below, haze and a golden-hour sky. Driven frame by frame: window.mk.set(t), window.mk.render(). */
import { color, alpha, tone } from '../../app/src/games/assets/palette.js';
import { drawLongneck, drawTrikes, drawBabyPteros, drawDuckbill } from '../../app/src/games/ptero-dinos.js';

const W = +(new URLSearchParams(location.search).get('w') || 1920), H = Math.round(W * 9 / 16), S = W / 1920, TAU = Math.PI * 2;
const cv = document.getElementById('c'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
const hash2 = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; h = (h ^ (h >>> 16)) >>> 0; return h / 4294967295; };
function vnoise(x, y){ const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(i, j), b = hash2(i + 1, j), cc = hash2(i, j + 1), d = hash2(i + 1, j + 1); return a + (b - a) * u + (cc - a) * v + (a - b - cc + d) * u * v; }
const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++){ s += a * vnoise(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };
const sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const C = (n, t) => color(n, t);
const FOG = mixHex(C('sky.horizon'), C('earth.peach'), 0.35);
function mixHex(a, b, k){ const p = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); }

/* ---------- the painted map (top-down), and smaller copies of it for far rows ---------- */
const MW = 2048, ML = 10000;
const riverX = (y) => MW / 2 + 240 * Math.sin(y / 620) + 110 * Math.sin(y / 240 + 1.3);
const LAKE = { x: riverX(6500) - 60, y: 6500, rx: 380, ry: 230 };
const map = document.createElement('canvas'); map.width = MW; map.height = ML; const m = map.getContext('2d');
{
  m.fillStyle = C('meadow.grass'); m.fillRect(0, 0, MW, ML);
  /* big soft patches of other greens and of flowers */
  const patch = [C('meadow.fresh'), C('meadow.lawn'), C('meadow.soft'), C('meadow.leaf')];
  for (let i = 0; i < 2600; i++){ const x = hash2(i, 1) * MW, y = hash2(i, 2) * ML, r = 40 + 160 * hash2(i, 3); m.globalAlpha = 0.35; m.fillStyle = patch[i % 4]; m.beginPath(); m.ellipse(x, y, r, r * 0.8, hash2(i, 4) * 3, 0, TAU); m.fill(); }
  m.globalAlpha = 1;
  const fl = [C('dusk.rose'), C('earth.peach'), C('autumn.straw'), C('earth.snow')];
  for (let i = 0; i < 60; i++){ const cx = hash2(i, 21) * MW, cy = hash2(i, 22) * ML, col = fl[i % 4]; m.fillStyle = col; for (let k = 0; k < 160; k++){ const a = hash2(i, k) * TAU, r = Math.sqrt(hash2(k, i)) * 90; m.beginPath(); m.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, 3 + 2 * hash2(k, 3), 0, TAU); m.fill(); } }
  /* the river: sand banks, water, a lighter middle */
  const river = (w, col) => { m.strokeStyle = col; m.lineWidth = w; m.lineCap = 'round'; m.beginPath(); for (let y = -20; y <= ML + 20; y += 12){ const x = riverX(y); y === -20 ? m.moveTo(x, y) : m.lineTo(x, y); } m.stroke(); };
  m.fillStyle = C('earth.sand'); m.beginPath(); m.ellipse(LAKE.x, LAKE.y, LAKE.rx + 26, LAKE.ry + 22, 0.1, 0, TAU); m.fill();
  river(110, C('earth.sand'));
  m.fillStyle = C('sea.far'); m.beginPath(); m.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0.1, 0, TAU); m.fill();
  river(78, C('sea.far'));
  m.fillStyle = C('sea.sunlit'); m.beginPath(); m.ellipse(LAKE.x - 30, LAKE.y - 20, LAKE.rx * 0.8, LAKE.ry * 0.7, 0.1, 0, TAU); m.fill();
  river(46, C('sea.sunlit'));
  /* glints on the water */
  m.fillStyle = C('earth.snow');
  for (let i = 0; i < 900; i++){ const y = hash2(i, 31) * ML, x = riverX(y) + (hash2(i, 32) - 0.5) * 50; m.globalAlpha = 0.5; m.fillRect(x, y, 10 + 14 * hash2(i, 33), 3); }
  for (let i = 0; i < 300; i++){ const a = hash2(i, 41) * TAU, r = Math.sqrt(hash2(i, 42)); m.fillRect(LAKE.x + Math.cos(a) * r * LAKE.rx * 0.85, LAKE.y + Math.sin(a) * r * LAKE.ry * 0.85, 14, 3); }
  m.globalAlpha = 1;
  /* forests: tree tops seen from above, each a round canopy with its shade lower right and light upper left, and its shadow */
  const greens = [C('meadow.deep'), C('meadow.leaf'), C('meadow.fresh')];
  const trees = [];
  for (let i = 0; i < 150000; i++){
    const x = hash2(i, 51) * MW, y = hash2(i, 52) * ML, f = fbm(x / 260 + 3, y / 260);
    if (f < 0.5 && hash2(i, 53) > 0.015) continue;
    const dr = Math.abs(x - riverX(y)); if (dr < 80) continue;
    if (((x - LAKE.x) / (LAKE.rx + 40)) ** 2 + ((y - LAKE.y) / (LAKE.ry + 40)) ** 2 < 1) continue;
    trees.push([x, y, 11 + 11 * hash2(i, 54), greens[Math.floor(hash2(i, 55) * 3)]]);
  }
  trees.sort((a, b) => a[1] - b[1]);
  m.fillStyle = tone(C('meadow.deep'), 'shade'); m.globalAlpha = 0.55; for (const [x, y, r] of trees){ m.beginPath(); m.arc(x, y, r * 1.5, 0, TAU); m.fill(); } m.globalAlpha = 1;
  m.fillStyle = alpha('shade.shadow', 0.28); for (const [x, y, r] of trees){ m.beginPath(); m.arc(x + r * 0.5, y + r * 0.45, r, 0, TAU); m.fill(); }
  for (const [x, y, r, g] of trees){
    m.fillStyle = tone(g, 'shade'); m.beginPath(); m.arc(x, y, r, 0, TAU); m.fill();
    m.fillStyle = g; m.beginPath(); m.arc(x - r * 0.15, y - r * 0.15, r * 0.82, 0, TAU); m.fill();
    m.fillStyle = tone(g, 'light'); m.globalAlpha = 0.6; m.beginPath(); m.arc(x - r * 0.38, y - r * 0.38, r * 0.32, 0, TAU); m.fill(); m.globalAlpha = 1;
  }
}
/* the smaller copies, for far rows (no shimmer) */
const mips = [map];
for (let k = 1; k < 5; k++){ const p = mips[k - 1], q = document.createElement('canvas'); q.width = Math.ceil(p.width / 2); q.height = Math.ceil(p.height / 2); const g = q.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, q.width, q.height); mips.push(q); }

/* ---------- the camera ---------- */
const HOR = H * 0.3, F = W * 0.9, CAMH = 300, FARZ = 7000;
let t = 0, camX = 0, camY = 0, roll = 0;
const toScreen = (x, y, h = 0) => { const z = camY - y; if (z < 20) return null; return { x: W / 2 + (x - camX - MW / 2) * F / z, y: HOR + (CAMH - h) * F / z, s: F / z, z }; };

/* ---------- sky, sun, mountains ---------- */
const SUNX = W * 0.36, SUNY = HOR - 70 * S;
function sky(){
  const g = c.createLinearGradient(0, 0, 0, HOR + 40 * S);
  g.addColorStop(0, C('sky.high')); g.addColorStop(0.45, C('sky.mid')); g.addColorStop(0.8, mixHex(C('sky.sunGlow'), C('sky.horizon'), 0.4)); g.addColorStop(1, FOG);
  c.fillStyle = g; c.fillRect(0, 0, W, HOR + 60 * S);
  const r = c.createRadialGradient(SUNX, SUNY, 0, SUNX, SUNY, 520 * S);
  r.addColorStop(0, alpha('sky.sun', 1)); r.addColorStop(0.07, alpha('sky.sun', 1)); r.addColorStop(0.1, alpha('sky.sunGlow', 0.8)); r.addColorStop(0.45, alpha('sky.sunGlow', 0.25)); r.addColorStop(1, alpha('sky.sunGlow', 0));
  c.fillStyle = r; c.fillRect(0, 0, W, HOR + 60 * S);
  /* thin high cloud streaks, lit from below */
  c.fillStyle = alpha('earth.peach', 0.35);
  for (let i = 0; i < 7; i++){ const y = (40 + 30 * i) * S, x = ((hash2(i, 1) * 2400 - t * (6 + i)) % 2600 + 2600) % 2600 - 300; c.beginPath(); c.ellipse(x * S, y, (160 + 120 * hash2(i, 2)) * S, 7 * S, 0, 0, TAU); c.fill(); }
}
function ridge(seed, base, amp, colr, snow, par){
  const off = camX * par;
  c.fillStyle = colr; c.beginPath(); c.moveTo(0, H);
  const pts = [];
  for (let x = -40; x <= W + 40; x += 6 * S){ const u = (x + off) / (W * 0.18); const h = Math.pow(fbm(u + seed, seed, 4), 1.6) * amp + amp * 0.15 * Math.sin(u * 1.7 + seed); pts.push([x, base - h]); c.lineTo(x, base - h); }
  c.lineTo(W + 40, H); c.closePath(); c.fill();
  if (snow){ c.save(); c.clip(); c.fillStyle = C('earth.snow'); c.globalAlpha = 0.9; c.beginPath(); c.moveTo(-40, 0); for (const [x, y] of pts) c.lineTo(x, Math.min(base - amp * 0.62, y + 26 * S)); c.lineTo(W + 40, 0); c.closePath(); c.fill(); c.restore(); }
}
function volcano(){
  const x = W * 0.72 - camX * 0.12, b = HOR + 14 * S, w = 330 * S, h = 210 * S;
  /* smoke first, behind the cone: soft puffs that rise and drift */
  for (let i = 0; i < 14; i++){ const k = ((i / 14) + t * 0.04) % 1, r = (18 + 56 * k) * S;
    c.fillStyle = mixHex(C('shade.light'), C('earth.peach'), 0.25); c.globalAlpha = 0.9 * (1 - k * 0.6); c.beginPath(); c.arc(x - 160 * k * S + Math.sin(k * 8 + i) * 12 * S, b - h - 10 * S - 190 * k * S, r, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
  const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, C('fur.brown')); g.addColorStop(0.55, tone(C('fur.brown'), 'shade')); g.addColorStop(1, tone(C('fur.charcoal'), 'light'));
  c.fillStyle = g; c.beginPath(); c.moveTo(x - w, b); c.quadraticCurveTo(x - w * 0.35, b - h * 0.55, x - 34 * S, b - h); c.lineTo(x + 34 * S, b - h); c.quadraticCurveTo(x + w * 0.35, b - h * 0.55, x + w, b); c.closePath(); c.fill();
  c.fillStyle = C('thing.orange'); c.beginPath(); c.ellipse(x, b - h + 2 * S, 34 * S, 9 * S, 0, 0, TAU); c.fill();
  c.fillStyle = C('sky.sunGlow'); c.beginPath(); c.ellipse(x - 6 * S, b - h, 16 * S, 4 * S, 0, 0, TAU); c.fill();
  /* lava runs, glowing */
  c.strokeStyle = C('thing.orange'); c.lineWidth = 5 * S; c.lineCap = 'round';
  for (const [dx, len] of [[-18, 70], [14, 54]]){ c.beginPath(); c.moveTo(x + dx * S, b - h + 6 * S); c.quadraticCurveTo(x + dx * 1.8 * S, b - h + len * 0.5 * S, x + dx * 2.6 * S, b - h + len * S); c.stroke(); }
  /* haze over the foot */
  const hz = c.createLinearGradient(0, b - h * 0.5, 0, b); hz.addColorStop(0, alpha('sky.horizon', 0)); hz.addColorStop(1, FOG + 'cc'); c.fillStyle = hz; c.fillRect(x - w, b - h * 0.5, 2 * w, h * 0.5);
}

/* ---------- the ground, row by row ---------- */
function ground(){
  const top = Math.floor(HOR + CAMH * F / FARZ);
  for (let y = top; y < H; y++){
    const z = CAMH * F / (y + 0.5 - HOR), my = camY - z, span = W * z / F, sx = camX + MW / 2 - span / 2;
    const lv = Math.max(0, Math.min(4, Math.floor(Math.log2(Math.max(1, span / W))))), mp = mips[lv], k = 1 / 2 ** lv;
    if (my < 0) continue;
    /* the land repeats sideways, so the far rows reach the edges */
    let a = sx; const px = W / span;
    while (a < sx + span){ const u = ((a % MW) + MW) % MW, len = Math.min(MW - u, sx + span - a); c.drawImage(mp, u * k, my * k, len * k, Math.max(1, k), (a - sx) * px, y, len * px + 1, 1.5); a += len; }
  }
  /* haze: thick at the far edge, clearing toward Pterry */
  const g = c.createLinearGradient(0, HOR, 0, HOR + 330 * S); g.addColorStop(0, FOG + 'c0'); g.addColorStop(0.3, FOG + '80'); g.addColorStop(1, FOG + '00');
  c.fillStyle = g; c.fillRect(0, HOR - 2, W, 332 * S);
  return top;
}

/* ---------- things standing in the world ---------- */
function cloud(x, y, h, size, seed){
  const p = toScreen(x, y, h); if (!p) return;
  const s = size * p.s, fade = 1 - sstep(FARZ * 0.5, FARZ, p.z);
  c.globalAlpha = fade;
  const n = 6 + Math.floor(hash2(seed, 1) * 4);
  c.fillStyle = alpha('shade.mid', 0.25);
  c.beginPath(); c.ellipse(p.x, p.y + s * 0.18, s * 1.1, s * 0.16, 0, 0, TAU); c.fill();
  for (const pass of [0, 1, 2]){
    c.fillStyle = pass === 0 ? mixHex(C('sky.mist'), C('dusk.rose'), 0.25) : pass === 1 ? C('shade.card') : C('earth.snow');
    for (let i = 0; i < n; i++){ const a = (i / (n - 1) - 0.5) * 2, r = s * (0.28 + 0.2 * hash2(seed, i + 3)) * (1 - Math.abs(a) * 0.4);
      const ox = a * s * 0.85, oy = -r * 0.5 - (1 - Math.abs(a)) * s * 0.18;
      c.beginPath(); c.arc(p.x + ox - (pass === 2 ? r * 0.2 : 0), p.y + oy + (pass === 0 ? r * 0.12 : pass === 2 ? -r * 0.18 : 0), r * (pass === 2 ? 0.6 : 1), 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
}
function dino(draw, x, y, size, pose, flip){
  const p = toScreen(x, y, 0); if (!p) return;
  c.globalAlpha = 1 - sstep(FARZ * 0.5, FARZ * 0.8, p.z);
  /* a soft shadow on the ground */
  c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(p.x + 8 * p.s, p.y, 40 * size * p.s, 8 * size * p.s, 0, 0, TAU); c.fill();
  draw(c, p.x, p.y, size * p.s * 32, pose, t, flip);
  c.globalAlpha = 1;
}
function waterfall(){
  const x = riverX(LAKE.y - LAKE.ry - 60), y = LAKE.y - LAKE.ry - 40, p = toScreen(x, y, 0); if (!p) return;
  const w = 240 * p.s, h = 130 * p.s, fw = 38 * p.s;
  /* a mesa of warm rock with the river spilling over */
  c.fillStyle = C('earth.clay'); c.beginPath(); c.moveTo(p.x - w, p.y); c.lineTo(p.x - w * 0.8, p.y - h); c.lineTo(p.x + w * 0.85, p.y - h * 1.05); c.lineTo(p.x + w, p.y); c.closePath(); c.fill();
  c.fillStyle = tone(C('earth.clay'), 'shade'); c.beginPath(); c.moveTo(p.x + w * 0.3, p.y); c.lineTo(p.x + w * 0.4, p.y - h); c.lineTo(p.x + w * 0.85, p.y - h * 1.05); c.lineTo(p.x + w, p.y); c.closePath(); c.fill();
  c.fillStyle = C('meadow.fresh'); c.beginPath(); c.ellipse(p.x, p.y - h, w * 0.85, h * 0.12, 0, 0, TAU); c.fill();
  const g = c.createLinearGradient(0, p.y - h, 0, p.y); g.addColorStop(0, C('sea.sunlit')); g.addColorStop(1, C('earth.snow'));
  c.fillStyle = g; c.fillRect(p.x - fw / 2, p.y - h, fw, h);
  c.strokeStyle = alpha('earth.snow', 0.8); c.lineWidth = Math.max(1, 3 * p.s);
  for (let i = 0; i < 5; i++){ const yy = p.y - h + ((i / 5 + t * 0.8) % 1) * h; c.beginPath(); c.moveTo(p.x - fw * 0.35 + i * fw * 0.15, yy); c.lineTo(p.x - fw * 0.35 + i * fw * 0.15, yy + h * 0.25); c.stroke(); }
  c.fillStyle = C('earth.snow');
  for (let i = 0; i < 7; i++){ const a = i / 7 * TAU + t * 2; c.beginPath(); c.arc(p.x + Math.cos(a) * fw * 0.9, p.y - Math.abs(Math.sin(a)) * 8 * p.s, (10 + 5 * Math.sin(a * 3)) * p.s, 0, TAU); c.fill(); }
}

/* ---------- Pterry, seen from behind and a little above ---------- */
function pterry(cx, cy, s, flap, bank){
  c.save(); c.translate(cx, cy); c.rotate(bank); c.scale(s, s);
  const ink = C('shade.ink'), wing = C('earth.clay'), wingS = tone(C('earth.clay'), 'shade'), wingL = C('earth.peach'), body = C('thing.teal'), bodyS = tone(C('thing.teal'), 'shade'), bodyL = tone(C('thing.teal'), 'light');
  c.lineJoin = 'round'; c.lineCap = 'round';
  for (const sg of [-1, 1]){
    const up = flap * 40;
    const tipX = sg * 390, tipY = -40 - up;
    c.beginPath(); c.moveTo(sg * 24, -38);
    c.quadraticCurveTo(sg * 170, -96 - up * 0.6, sg * 250, -72 - up * 0.8);       /* the arm to the wrist */
    c.quadraticCurveTo(sg * 330, -62 - up, tipX, tipY);                          /* the long finger to the tip */
    c.quadraticCurveTo(sg * 300, -6 - up * 0.6, sg * 250, 6 - up * 0.4);          /* trailing edge, scalloped */
    c.quadraticCurveTo(sg * 200, 0 - up * 0.3, sg * 170, 34 - up * 0.2);
    c.quadraticCurveTo(sg * 110, 28, sg * 70, 62);
    c.quadraticCurveTo(sg * 40, 40, sg * 22, 46); c.closePath();
    const g = c.createLinearGradient(0, -90, 0, 60); g.addColorStop(0, wingL); g.addColorStop(0.45, wing); g.addColorStop(1, wingS);
    c.fillStyle = g; c.fill(); c.strokeStyle = ink; c.lineWidth = 5; c.stroke();
    /* the arm and finger bones along the front edge, and two soft membrane lines */
    c.strokeStyle = bodyS; c.lineWidth = 11; c.beginPath(); c.moveTo(sg * 24, -38); c.quadraticCurveTo(sg * 170, -96 - up * 0.6, sg * 250, -72 - up * 0.8); c.quadraticCurveTo(sg * 330, -62 - up, tipX - sg * 10, tipY + 2); c.stroke();
    c.strokeStyle = alpha('earth.peach', 0.55); c.lineWidth = 3; c.beginPath(); c.moveTo(sg * 60, -30); c.quadraticCurveTo(sg * 160, -40 - up * 0.4, sg * 240, -20 - up * 0.6); c.stroke();
    c.beginPath(); c.moveTo(sg * 50, -5); c.quadraticCurveTo(sg * 130, -10 - up * 0.2, sg * 190, 10 - up * 0.3); c.stroke();
  }
  /* body */
  c.fillStyle = body; c.strokeStyle = ink; c.lineWidth = 5;
  c.beginPath(); c.ellipse(0, 0, 44, 84, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = bodyS; c.beginPath(); c.ellipse(14, 14, 28, 64, 0, -1.2, 1.9); c.fill();
  c.fillStyle = bodyL; c.globalAlpha = 0.7; c.beginPath(); c.ellipse(-16, -30, 12, 26, -0.2, 0, TAU); c.fill(); c.globalAlpha = 1;
  /* tail */
  c.fillStyle = body; c.beginPath(); c.moveTo(-10, 78); c.lineTo(0, 128); c.lineTo(10, 78); c.fill(); c.stroke();
  c.fillStyle = C('earth.peach'); c.beginPath(); c.moveTo(0, 120); c.lineTo(-12, 140); c.lineTo(0, 150); c.lineTo(12, 140); c.closePath(); c.fill(); c.stroke();
  /* head, turned a little: the long beak points ahead and up the screen, the crest sweeps back over the shoulder */
  c.fillStyle = C('earth.peach'); c.beginPath(); c.moveTo(-14, -112); c.quadraticCurveTo(-26, -140, -34, -168); c.quadraticCurveTo(-6, -146, 8, -118); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = C('earth.peach'); c.beginPath(); c.moveTo(14, -112); c.quadraticCurveTo(80, -110, 122, -66); c.quadraticCurveTo(64, -78, 16, -76); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = body; c.beginPath(); c.ellipse(0, -96, 34, 34, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = bodyL; c.globalAlpha = 0.7; c.beginPath(); c.ellipse(-12, -106, 10, 9, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
  c.restore();
}

/* ---------- the scene ---------- */
const CLOUDS = [[-520, 300, 110, 9000], [600, 220, 130, 8700], [-260, 150, 120, 8200], [760, 330, 150, 7800], [-820, 200, 170, 7300], [320, 260, 150, 6900], [-640, 240, 190, 6200], [900, 120, 170, 5600], [60, 340, 220, 5000], [-420, 160, 200, 4300]];
const DINOS = [[drawLongneck, 150, -6720, 1.7, 0], [drawLongneck, 70, -6800, 1.5, 1], [drawLongneck, 250, -6880, 1.6, 0], [drawDuckbill, -150, -6450, 1.4, 1], [drawTrikes, -300, -8400, 1.5, 0], [drawLongneck, 320, -7600, 1.7, 1], [drawTrikes, 260, -9000, 1.3, 1]];
function render(){
  camY = 9900 - t * 70; camX = riverX(camY - 900) - MW / 2 + 80 * Math.sin(t * 0.3);
  const bank = -0.06 * Math.cos(t * 0.3) - (riverX(camY - 1200) - riverX(camY - 900)) * 0.0004;
  c.save(); c.translate(W / 2, H / 2); c.rotate(bank * 0.6); c.scale(1.06, 1.06); c.translate(-W / 2, -H / 2);
  sky();
  ridge(11, HOR + 10 * S, 230 * S, mixHex(C('dusk.high'), FOG, 0.55), true, 0.05);
  ridge(23, HOR + 14 * S, 150 * S, mixHex(C('dusk.deep'), FOG, 0.55), false, 0.08);
  volcano();
  ridge(37, HOR + 52 * S, 80 * S, mixHex(C('meadow.leaf'), FOG, 0.5), false, 0.12);
  ground();
  /* the world's upright things, far to near */
  const items = [];
  for (const [ox, h, size, y] of CLOUDS) items.push({ y, f: () => cloud(riverX(y) + ox, y, h, size, y) });
  for (const [d, ox, dy, size, pose] of DINOS){ const y = -dy; items.push({ y, f: () => dino(d, riverX(y) + ox, y, size, pose, ox < 0) }); }
  items.push({ y: LAKE.y - LAKE.ry - 40, f: waterfall });
  items.sort((a, b) => a.y - b.y).forEach(i => { if (camY - i.y > 20 && camY - i.y < FARZ) i.f(); });
  /* the baby pterosaurs flying alongside */
  drawBabyPteros(c, W * 0.25 + 30 * S * Math.sin(t * 0.7), H * 0.42 + 14 * S * Math.sin(t * 1.1), 160 * S, 0, t, false);
  c.restore();
  pterry(W / 2, H * 0.74, 0.92 * S, Math.sin(t * 2.2) * 0.25, bank * 1.5);
}

window.mk = {
  set(v){ t = v; }, step(dt){ t += dt; },
  render(){ render(); },
  info(){ return { drawImageRowsPerFrame: Math.floor(H - (HOR + CAMH * F / FARZ)), mapPixels: MW * ML }; },
  ms(n = 10){ const d = new Uint8ClampedArray(4); const a = performance.now(); for (let i = 0; i < n; i++){ t += 1 / 30; render(); c.getImageData(0, 0, 1, 1); } return (performance.now() - a) / n; }
};
render();
