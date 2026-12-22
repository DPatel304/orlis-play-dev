/* The backyard look of Ninja Course, as flat 2D drawers (a mock-up, not a game: docs/ninja-course/README.md).
   House style (0038, 0041, 0069, 0074): palette by name only; one base colour per object, shade and light by rule (color(name, 'shade' | 'light'));
   a thin ink edge on characters only (the players, the ghost, the cat), never on scenery or obstacles; sun upper left, so light falls on the left of
   every shape and its shade and cast shadow go to the right and down. Obstacles use the three object colours of 0078 (purple, orange, teal) and
   plain cardboard and wood, so none can be taken for a player (the four band colours belong to players only).
   Every drawer paints one thing at (x, gy): x the middle, gy the ground line under it. */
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

/* ---------- the tree ---------- */
export function tree(c, x, gy, s){
  const R = (v) => v * s;
  c.save(); c.translate(x, gy);
  /* the trunk, a little wider at the foot, with a shade strip on its right */
  c.fillStyle = color('earth.bark'); c.beginPath(); c.moveTo(R(-0.2), 0); c.quadraticCurveTo(R(-0.1), R(-0.7), R(-0.12), R(-1.5)); c.lineTo(R(0.14), R(-1.5)); c.quadraticCurveTo(R(0.1), R(-0.7), R(0.22), 0); c.closePath(); c.fill();
  c.fillStyle = color('earth.bark', 'shade'); c.beginPath(); c.moveTo(R(0.03), 0); c.quadraticCurveTo(R(0.04), R(-0.7), R(0.04), R(-1.5)); c.lineTo(R(0.14), R(-1.5)); c.quadraticCurveTo(R(0.1), R(-0.7), R(0.22), 0); c.closePath(); c.fill();
  /* the crown: big round clumps, lit on the upper left */
  const blobs = [[-0.62, -1.7, 0.5], [0.0, -2.05, 0.6], [0.62, -1.75, 0.52], [-0.2, -1.5, 0.52], [0.35, -1.45, 0.42], [-0.95, -1.4, 0.34], [0.98, -1.4, 0.34]];
  for (const [bx, by, br] of blobs){ c.fillStyle = color('meadow.leaf'); c.beginPath(); c.arc(R(bx), R(by), R(br), 0, TAU); c.fill(); }
  c.save(); c.beginPath(); for (const [bx, by, br] of blobs){ c.moveTo(R(bx) + R(br), R(by)); c.arc(R(bx), R(by), R(br), 0, TAU); } c.clip();
  c.fillStyle = color('meadow.leaf', 'shade'); c.globalAlpha = 0.5;
  for (const [bx, by, br] of blobs){ c.beginPath(); c.arc(R(bx + br * 0.28), R(by + br * 0.34), R(br * 0.95), 0, TAU); c.fill(); }
  c.globalAlpha = 1; c.fillStyle = color('meadow.leaf'); for (const [bx, by, br] of blobs){ c.beginPath(); c.arc(R(bx - br * 0.12), R(by - br * 0.14), R(br * 0.8), 0, TAU); c.fill(); }
  c.fillStyle = color('meadow.grass'); c.globalAlpha = 0.7; for (const [bx, by, br] of blobs){ c.beginPath(); c.arc(R(bx - br * 0.3), R(by - br * 0.34), R(br * 0.42), 0, TAU); c.fill(); }
  c.restore(); c.restore();
}

/* ---------- the house wall (clapboard), the fence and the lawn ---------- */
export function house(c, x0, x1, y0, y1){
  /* a one-storey back wall under a low roof; y0 is the eave, the roof rises above it */
  const w = x1 - x0;
  c.fillStyle = color('zone.rugTeal'); c.fillRect(x0, y0, w, y1 - y0);
  c.fillStyle = color('zone.rugTeal', 'shade'); c.globalAlpha = 0.3;
  for (let y = y0 + 66 + 38; y < y1; y += 38){ c.fillRect(x0, y, w, 4); }
  c.globalAlpha = 1;
  c.fillStyle = alpha('earth.snow', 0.5); for (let y = y0 + 66 + 42; y < y1; y += 38){ c.fillRect(x0, y, w, 2); }
  c.fillStyle = alpha('shade.shadow', 0.09); c.fillRect(x0, y0 + 14, w, 40);                       /* the roof's shadow on the wall */
  c.fillStyle = color('earth.plumRoof', 'shade'); c.fillRect(x0, y0, w, 14);                       /* the fascia board */
  c.fillStyle = color('earth.plumRoof'); c.beginPath(); c.moveTo(x0, y0 + 4); c.lineTo(x1 + 30, y0 + 4); c.lineTo(x1 - 40, y0 - 120); c.lineTo(x0, y0 - 120); c.closePath(); c.fill();
  c.fillStyle = color('earth.plumRoof', 'light'); c.globalAlpha = 0.55; c.beginPath(); c.moveTo(x0, y0 - 120); c.lineTo(x1 - 40, y0 - 120); c.lineTo(x1 - 52, y0 - 96); c.lineTo(x0, y0 - 96); c.closePath(); c.fill(); c.globalAlpha = 1;
  c.fillStyle = color('earth.plumRoof', 'shade'); c.globalAlpha = 0.5; for (let x = x0 + 40; x < x1; x += 90){ c.fillRect(x, y0 - 100, 5, 100); } c.globalAlpha = 1;
  /* the chimney */
  c.fillStyle = color('earth.brick'); c.fillRect(x0 + 470, y0 - 190, 80, 120); c.fillStyle = color('earth.brick', 'shade'); c.fillRect(x0 + 528, y0 - 190, 22, 120); c.fillStyle = color('earth.brick', 'light'); c.fillRect(x0 + 462, y0 - 202, 96, 18);
  /* the corner board on the right */
  c.fillStyle = color('earth.snow'); c.fillRect(x1 - 26, y0 + 14, 26, y1 - y0); c.fillStyle = alpha('shade.shadow', 0.12); c.fillRect(x1 - 8, y0 + 14, 8, y1 - y0);
}
/* a window: white frame, sky in the glass, a bright curtain, and the sun's glint */
export function window_(c, x, y, w, h){
  c.fillStyle = color('earth.snow'); rr(c, x, y, w, h, 14); c.fill();
  const m = w * 0.075; c.fillStyle = color('sky.mid'); rr(c, x + m, y + m, w - 2 * m, h - 2 * m, 8); c.fill();
  c.fillStyle = color('sky.low'); c.beginPath(); c.moveTo(x + m, y + h - m); c.lineTo(x + m, y + h * 0.55); c.lineTo(x + w - m, y + h * 0.35); c.lineTo(x + w - m, y + h - m); c.closePath(); c.fill();
  c.fillStyle = alpha('earth.snow', 0.6); c.beginPath(); c.moveTo(x + m + w * 0.1, y + m); c.lineTo(x + m + w * 0.3, y + m); c.lineTo(x + m + w * 0.12, y + h - m); c.lineTo(x + m - w * 0.02, y + h - m); c.closePath(); c.fill();
  c.fillStyle = color('earth.snow'); c.fillRect(x + w / 2 - m / 2, y + m, m, h - 2 * m); c.fillRect(x + m, y + h * 0.46, w - 2 * m, m);
  c.fillStyle = alpha('shade.shadow', 0.1); c.fillRect(x, y + h, w, 10);
}
export function door(c, x, gy, w, h){
  c.fillStyle = color('earth.snow'); rr(c, x - 10, gy - h - 10, w + 20, h + 10, [14, 14, 0, 0]); c.fill();
  c.fillStyle = color('earth.plumRoof', 'light'); rr(c, x, gy - h, w, h, [8, 8, 0, 0]); c.fill();
  c.fillStyle = color('earth.plumRoof'); rr(c, x + w * 0.16, gy - h * 0.9, w * 0.68, h * 0.38, 8); c.fill();
  c.fillStyle = color('sky.mid'); rr(c, x + w * 0.22, gy - h * 0.85, w * 0.56, h * 0.28, 5); c.fill();
  c.fillStyle = color('earth.plumRoof'); rr(c, x + w * 0.16, gy - h * 0.44, w * 0.68, h * 0.38, 8); c.fill();
  c.fillStyle = color('earth.peach', 'light'); c.beginPath(); c.arc(x + w * 0.84, gy - h * 0.46, w * 0.055, 0, TAU); c.fill();
  c.fillStyle = color('earth.snow', 'shade'); c.fillRect(x - 24, gy - 10, w + 48, 12);
}
export function drainpipe(c, x, y0, y1){
  c.fillStyle = color('shade.light'); c.fillRect(x - 7, y0, 14, y1 - y0); c.fillStyle = color('shade.mid'); c.fillRect(x + 2, y0, 5, y1 - y0);
  c.fillStyle = color('shade.light'); for (let y = y0 + 90; y < y1; y += 190) c.fillRect(x - 11, y, 22, 10);
}

export function fence(c, x0, x1, yTop, yBot, rails = [0.26, 0.74], sc = 1){
  const pw = 66 * sc, gap = 6 * sc, h = yBot - yTop;
  c.fillStyle = color('earth.snow', 'shade'); c.fillRect(x0, yTop + 14, x1 - x0, h - 14);      /* the dim yard behind the gaps */
  for (let x = x0; x < x1; x += pw + gap){
    c.fillStyle = color('earth.snow'); c.beginPath(); c.moveTo(x, yBot); c.lineTo(x, yTop + 18 * sc); c.lineTo(x + pw / 2, yTop - 8 * sc); c.lineTo(x + pw, yTop + 18 * sc); c.lineTo(x + pw, yBot); c.closePath(); c.fill();
    c.fillStyle = color('earth.snow', 'shade'); c.globalAlpha = 0.55; c.fillRect(x + pw * 0.74, yTop + 14 * sc, pw * 0.26, h); c.globalAlpha = 1;
    c.fillStyle = alpha('sky.sunGlow', 0.35); c.fillRect(x + 2, yTop + 18 * sc, pw * 0.1, h);
  }
  for (const f of rails){
    const y = yTop + h * f; c.fillStyle = color('earth.snow', 'shade'); c.fillRect(x0, y, x1 - x0, 20 * sc);
    c.fillStyle = color('earth.snow'); c.fillRect(x0, y, x1 - x0, 8 * sc);
  }
}
export function lawn(c, W, y0, y1){
  const n = Math.ceil((y1 - y0) / 52);
  for (let i = 0; i < n; i++){ c.fillStyle = color(i % 2 ? 'meadow.grass' : 'meadow.lawn'); c.fillRect(0, y0 + i * 52, W, 52); }
  c.fillStyle = lg(c, 0, y0, 0, y0 + 60, [[0, alpha('meadow.far', 0.7)], [1, alpha('meadow.far', 0)]]); c.fillRect(0, y0, W, 60);   /* the haze along the foot of the fence */
}
/* the runway: a paler mown path with a chalk line down each edge */
export function track(c, W, y0, y1){
  c.fillStyle = color('meadow.soft'); c.fillRect(0, y0, W, y1 - y0);
  c.save(); c.strokeStyle = alpha('earth.snow', 0.9); c.lineWidth = 6; c.lineCap = 'round'; c.setLineDash([46, 30]);
  for (const y of [y0 + 5, y1 - 5]){ c.beginPath(); c.moveTo(-20, y); c.lineTo(W + 20, y); c.stroke(); }
  c.restore();
}
/* a garden hose lying on the grass in lazy curves, the lane rope */
export function hose(c, W, y, amp = 10, thick = 16, ph = 0){
  const pts = []; for (let x = -20; x <= W + 20; x += 20) pts.push([x, y + Math.sin(x / 150 + ph) * amp + Math.sin(x / 61 + ph * 2) * amp * 0.25]);
  const path = () => { c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); };
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.translate(5, 7); c.strokeStyle = alpha('shade.shadow', 0.12); c.lineWidth = thick; path(); c.stroke(); c.translate(-5, -7);
  c.strokeStyle = color('thing.orange'); c.lineWidth = thick; path(); c.stroke();
  c.strokeStyle = color('thing.orange', 'light'); c.lineWidth = thick * 0.26; c.translate(0, -thick * 0.22); path(); c.stroke();
  c.restore();
}

/* a flat shadow thrown to the right and down by something standing on the ground (the sun is upper left) */
export function cast(c, x, gy, w, h, lean = 0.55, a = 0.13){
  c.save(); c.fillStyle = alpha('shade.shadow', a); c.beginPath();
  c.moveTo(x - w / 2, gy); c.lineTo(x - w / 2 + h * lean * 0.5, gy + h * 0.1); c.lineTo(x + w / 2 + h * lean * 0.6, gy + h * 0.1); c.lineTo(x + w / 2, gy); c.closePath(); c.fill(); c.restore();
}

/* ---------- cushion hurdles ---------- */
/* a puffy couch cushion: pillow outline, light on the upper left, shade lower right, a piped seam and a button */
export function cushion(c, x, bottom, w, h, name, rot = 0){
  const b = h * 0.09, r = Math.min(w, h) * 0.24;
  c.save(); c.translate(x, bottom - h / 2); c.rotate(rot); c.translate(-w / 2, -h / 2);
  const path = () => {
    c.beginPath(); c.moveTo(r, 0);
    c.quadraticCurveTo(w / 2, -b, w - r, 0); c.quadraticCurveTo(w, 0, w, r);
    c.quadraticCurveTo(w + b, h / 2, w, h - r); c.quadraticCurveTo(w, h, w - r, h);
    c.quadraticCurveTo(w / 2, h + b, r, h); c.quadraticCurveTo(0, h, 0, h - r);
    c.quadraticCurveTo(-b, h / 2, 0, r); c.quadraticCurveTo(0, 0, r, 0); c.closePath();
  };
  path(); c.fillStyle = color(name); c.fill();
  c.save(); path(); c.clip();
  c.fillStyle = color(name, 'shade'); c.globalAlpha = 0.9; c.beginPath(); c.ellipse(w * 0.66, h * 1.12, w * 0.62, h * 0.62, 0, 0, TAU); c.fill();
  c.globalAlpha = 1; c.fillStyle = color(name); c.beginPath(); c.ellipse(w * 0.46, h * 0.5, w * 0.58, h * 0.48, 0, 0, TAU); c.fill();
  c.fillStyle = color(name, 'light'); c.globalAlpha = 0.5; c.beginPath(); c.ellipse(w * 0.3, h * 0.28, w * 0.2, h * 0.11, -0.12, 0, TAU); c.fill(); c.globalAlpha = 1;
  c.restore();
  /* the piped seam, a little in from the edge */
  c.save(); c.translate(w / 2, h / 2); c.scale(0.86, 0.72); c.translate(-w / 2, -h / 2); path(); c.restore();
  c.strokeStyle = color(name, 'shade'); c.lineWidth = Math.max(2, h * 0.03); c.globalAlpha = 0.55; c.stroke(); c.globalAlpha = 1;
  /* the button in the middle, and two soft creases running to it */
  c.fillStyle = color(name, 'shade'); c.beginPath(); c.arc(w / 2, h / 2, h * 0.07, 0, TAU); c.fill();
  c.fillStyle = color(name, 'light'); c.globalAlpha = 0.7; c.beginPath(); c.arc(w / 2 - h * 0.02, h / 2 - h * 0.02, h * 0.028, 0, TAU); c.fill(); c.globalAlpha = 1;
  c.restore();
}
/* a hurdle: a squat pile of couch cushions, bottom one widest */
export function hurdle(c, x, gy, scale = 1, kind = 0){
  const k = scale;
  cast(c, x, gy, 230 * k, 190 * k, 0.5);
  if (kind === 0){            /* two cushions */
    cushion(c, x, gy, 230 * k, 96 * k, 'thing.teal', 0);
    cushion(c, x + 8 * k, gy - 84 * k, 176 * k, 78 * k, 'thing.orange', -0.04);
  } else {                    /* three cushions, taller */
    cushion(c, x, gy, 240 * k, 98 * k, 'thing.cocoa', 0);
    cushion(c, x - 6 * k, gy - 86 * k, 196 * k, 88 * k, 'thing.teal', 0.03);
    cushion(c, x + 10 * k, gy - 166 * k, 150 * k, 70 * k, 'thing.orange', -0.05);
  }
}

/* ---------- the cardboard-box wall ---------- */
const BOX_BASE = ['room.woodLight', 'room.wood'];
function box(c, x, y, w, h, i, o = {}){
  const base = BOX_BASE[i % 2], lw = Math.max(2, h * 0.018);
  c.save();
  c.fillStyle = color(base); rr(c, x, y, w, h, h * 0.045); c.fill();
  c.save(); rr(c, x, y, w, h, h * 0.045); c.clip();
  c.fillStyle = color(base, 'shade'); c.globalAlpha = 0.5; c.fillRect(x + w * 0.9, y, w * 0.1, h); c.fillRect(x, y + h * 0.9, w, h * 0.1); c.globalAlpha = 1;
  c.fillStyle = color(base, 'light'); c.globalAlpha = 0.55; c.fillRect(x, y, w * 0.06, h); c.fillRect(x, y, w, h * 0.06); c.globalAlpha = 1;
  /* the closed flaps along the top: a seam down the middle and a band of tape over it */
  c.fillStyle = color(base, 'shade'); c.globalAlpha = 0.4; c.fillRect(x, y + h * 0.17, w, lw); c.globalAlpha = 1;
  c.fillStyle = color('earth.peach', 'light'); c.fillRect(x + w * 0.5 - w * 0.07, y, w * 0.14, h * 0.4);
  c.fillStyle = color('earth.snow'); c.globalAlpha = 0.6; c.fillRect(x + w * 0.5 - w * 0.07, y, w * 0.025, h * 0.4); c.globalAlpha = 1;
  /* the hand slot, a dark stadium with a lit lip under it */
  if (o.slot !== false){
    const sw = w * 0.34, sh = h * 0.115, sx = o.slotX != null ? o.slotX : x + w * 0.5 - sw / 2, sy = o.slotY != null ? o.slotY : y + h * 0.56;
    c.fillStyle = color(base, 'light'); rr(c, sx, sy + sh * 0.2, sw, sh, sh / 2); c.fill();
    c.fillStyle = color('earth.bark', 'shade'); rr(c, sx, sy, sw, sh, sh / 2); c.fill();
    c.fillStyle = color('earth.bark'); c.globalAlpha = 0.6; rr(c, sx + sw * 0.08, sy + sh * 0.55, sw * 0.84, sh * 0.4, sh / 4); c.fill(); c.globalAlpha = 1;
  }
  /* the printing: an arrow that says "this way up", and a crayon doodle some child added */
  if (o.print === 'arrows'){
    c.fillStyle = color('earth.bark'); c.globalAlpha = 0.7;
    const ax = x + w * 0.2, ay = y + h * 0.86;
    c.beginPath(); c.moveTo(ax, ay - h * 0.12); c.lineTo(ax + w * 0.07, ay - h * 0.03); c.lineTo(ax + w * 0.035, ay - h * 0.03); c.lineTo(ax + w * 0.035, ay + h * 0.05); c.lineTo(ax - w * 0.035, ay + h * 0.05); c.lineTo(ax - w * 0.035, ay - h * 0.03); c.lineTo(ax - w * 0.07, ay - h * 0.03); c.closePath(); c.fill();
    c.globalAlpha = 1;
  }
  if (o.print === 'smile'){
    c.strokeStyle = color('thing.cocoa'); c.lineWidth = h * 0.04; c.lineCap = 'round'; c.lineJoin = 'round';
    const cx = x + w * 0.5, cy = y + h * 0.78, r = h * 0.12;
    c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
    c.beginPath(); c.arc(cx - r * 0.38, cy - r * 0.2, h * 0.012, 0, TAU); c.moveTo(cx + r * 0.38 + h * 0.012, cy - r * 0.2); c.arc(cx + r * 0.38, cy - r * 0.2, h * 0.012, 0, TAU); c.stroke();
    c.beginPath(); c.arc(cx, cy + r * 0.05, r * 0.55, 0.2, Math.PI - 0.2); c.stroke();
  }
  if (o.print === 'label'){
    c.fillStyle = color('earth.snow'); rr(c, x + w * 0.1, y + h * 0.7, w * 0.36, h * 0.2, 4); c.fill();
    c.fillStyle = color('shade.mid'); c.globalAlpha = 0.6; for (let k = 0; k < 3; k++) c.fillRect(x + w * 0.14, y + h * (0.75 + k * 0.045), w * (k === 2 ? 0.16 : 0.28), h * 0.018); c.globalAlpha = 1;
  }
  c.restore(); c.restore();
}
/* a wall of boxes, two wide in a running bond: `rows` high, each box u wide and tall; left edge x0, standing on gy. Returns its box rectangles (for the hands). */
export function boxWall(c, x0, gy, u, rows = 4, cols = 2, hide = []){
  const out = [];
  cast(c, x0 + u * cols / 2, gy, u * cols, u * rows, 0.5, 0.12);
  const prints = { '0,0': 'label', '1,1': 'smile', '2,0': 'arrows', '3,2': 'label', '0,3': 'arrows', '2,4': 'label' };
  for (let r = 0; r < rows; r++){
    const y = gy - (r + 1) * u, half = r % 2 === 1;
    /* a running bond: every other row starts with a half box and ends with one */
    const xs = []; if (half){ xs.push([0, u * 0.5]); for (let k = 0; k < cols - 1; k++) xs.push([u * 0.5 + k * u, u]); xs.push([u * (cols - 0.5), u * 0.5]); } else for (let k = 0; k < cols; k++) xs.push([k * u, u]);
    xs.forEach(([dx, w], k) => {
      const sx = x0 + dx + w / 2, sy = y + u * 0.6175, covered = hide.some(([hx, hy]) => Math.hypot(hx - sx, hy - sy) < u * 0.62);   /* (a hand slot that a climber's own grip replaces) */
      box(c, x0 + dx + 1, y + 1, w - 2, u - 2, r + k, { print: prints[r + ',' + k], slot: w >= u * 0.99 && !covered });
      out.push({ x: x0 + dx, y, w, h: u, r, k });
    });
  }
  return out;
}

/* ---------- the plank over the paddling pool ---------- */
export function bucket(c, x, gy, w, h, name){
  c.save(); c.translate(x, gy);
  const tw = w * 0.5, bw = w * 0.4;
  c.fillStyle = color(name); c.beginPath(); c.moveTo(-tw, -h); c.lineTo(tw, -h); c.lineTo(bw, 0); c.lineTo(-bw, 0); c.closePath(); c.fill();
  c.save(); c.clip(); c.fillStyle = color(name, 'shade'); c.globalAlpha = 0.9; c.fillRect(w * 0.1, -h, w, h); c.globalAlpha = 1;
  c.fillStyle = color(name, 'light'); c.globalAlpha = 0.5; c.fillRect(-tw, -h, w * 0.1, h); c.globalAlpha = 1; c.restore();
  c.fillStyle = color(name, 'shade'); rr(c, -tw - 5, -h - 6, w + 10, 24, 10); c.fill();       /* the rolled rim */
  c.fillStyle = color(name, 'light'); c.globalAlpha = 0.45; rr(c, -tw - 5, -h - 6, w * 0.45, 9, 5); c.fill(); c.globalAlpha = 1;
  c.fillStyle = color(name); c.globalAlpha = 0.8; rr(c, -tw - 5, -h - 6, w + 10, 14, 8); c.fill(); c.globalAlpha = 1;
  c.restore();
}
export function pool(c, x, gy, w, h){
  /* an inflatable round pool seen a little from above: a wall in front, the water's ellipse, the far rim */
  const eh = h * 0.5;
  c.save(); c.translate(x, gy);
  c.fillStyle = alpha('shade.shadow', 0.12); c.beginPath(); c.ellipse(w * 0.07, h * 0.04, w * 0.55, h * 0.18, 0, 0, TAU); c.fill();
  c.fillStyle = color('thing.teal', 'shade'); c.beginPath(); c.ellipse(0, -h * 0.62, w / 2, eh / 2, 0, Math.PI, TAU); c.lineTo(w / 2, -h * 0.62); c.fill();
  c.fillStyle = color('thing.teal'); c.beginPath(); c.moveTo(-w / 2, -h * 0.62); c.lineTo(-w / 2, -h * 0.18); c.quadraticCurveTo(-w / 2, 0, -w * 0.4, 0); c.lineTo(w * 0.4, 0); c.quadraticCurveTo(w / 2, 0, w / 2, -h * 0.18); c.lineTo(w / 2, -h * 0.62);
  c.ellipse(0, -h * 0.62, w / 2, eh / 2, 0, 0, Math.PI); c.closePath(); c.fill();
  c.save(); c.clip(); c.fillStyle = color('thing.teal', 'shade'); c.globalAlpha = 0.75; c.fillRect(w * 0.28, -h, w, h); c.globalAlpha = 1; c.restore();
  for (const k of [0.34, 0.68]){ c.fillStyle = color('thing.teal', 'light'); c.globalAlpha = 0.4; rr(c, -w * 0.43, -h * (0.62 - 0.5 * k * 0.9), w * 0.16, h * 0.06, 6); c.fill(); c.globalAlpha = 1; }
  c.fillStyle = color('thing.teal', 'light'); c.beginPath(); c.ellipse(0, -h * 0.64, w / 2, eh / 2, 0, 0, TAU); c.fill();                    /* the rim, lit */
  c.fillStyle = color('sea.sunlit'); c.beginPath(); c.ellipse(0, -h * 0.66, w * 0.43, eh * 0.4, 0, 0, TAU); c.fill();                          /* the water */
  c.fillStyle = color('sea.sunlit', 'shade'); c.globalAlpha = 0.5; c.beginPath(); c.ellipse(w * 0.06, -h * 0.6, w * 0.38, eh * 0.28, 0, 0, Math.PI); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = alpha('earth.snow', 0.85); c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.ellipse(-w * 0.12, -h * 0.68, w * 0.16, eh * 0.12, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  c.beginPath(); c.ellipse(w * 0.15, -h * 0.64, w * 0.1, eh * 0.08, 0, 0.1, Math.PI * 0.8); c.stroke();
  c.restore();
}
export function plank(c, x, y, len, thick, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = color('room.wood'); rr(c, -len / 2, -thick / 2, len, thick, thick * 0.3); c.fill();
  c.save(); rr(c, -len / 2, -thick / 2, len, thick, thick * 0.3); c.clip();
  c.fillStyle = color('room.wood', 'light'); c.globalAlpha = 0.5; c.fillRect(-len / 2, -thick / 2, len, thick * 0.3); c.globalAlpha = 1;
  c.fillStyle = color('room.wood', 'shade'); c.globalAlpha = 0.55; c.fillRect(-len / 2, thick * 0.2, len, thick * 0.3); c.globalAlpha = 1;
  c.strokeStyle = color('room.woodDark'); c.globalAlpha = 0.5; c.lineWidth = 2; c.lineCap = 'round';
  for (const [gx, gl, gy] of [[-0.38, 0.2, 0.0], [-0.1, 0.28, -0.02], [0.2, 0.18, 0.04], [0.36, 0.14, -0.04]]){ c.beginPath(); c.moveTo(len * gx, thick * gy); c.lineTo(len * (gx + gl), thick * gy); c.stroke(); }
  c.globalAlpha = 1; c.fillStyle = color('room.woodDark'); for (const nx of [-0.46, 0.46]){ c.beginPath(); c.arc(len * nx, 0, thick * 0.09, 0, TAU); c.fill(); }
  c.restore(); c.restore();
}
/* the beam: a plank on two buckets over a paddling pool. Centre x, ground gy; the plank is `rise` above the ground */
export function beam(c, x, gy, len = 340, rise = 132, wob = 0){
  pool(c, x, gy + 4, len * 0.9, 118);
  bucket(c, x - len / 2 + 22, gy, 84, rise, 'thing.cocoa');
  bucket(c, x + len / 2 - 22, gy, 84, rise, 'thing.cocoa');
  plank(c, x, gy - rise - 10, len + 36, 30, wob);
}

/* ---------- the laundry line and the swinging bar ---------- */
export function post(c, x, gy, h){
  c.fillStyle = alpha('shade.shadow', 0.12); c.beginPath(); c.moveTo(x - 7, gy); c.lineTo(x + 36, gy + 12); c.lineTo(x + 52, gy + 12); c.lineTo(x + 9, gy); c.closePath(); c.fill();
  c.fillStyle = color('earth.bark'); rr(c, x - 9, gy - h, 18, h, 5); c.fill();
  c.fillStyle = color('earth.bark', 'shade'); c.globalAlpha = 0.9; c.fillRect(x + 1, gy - h + 4, 8, h - 4); c.globalAlpha = 1;
  c.fillStyle = color('earth.bark', 'light'); c.globalAlpha = 0.45; c.fillRect(x - 8, gy - h + 4, 4, h - 8); c.globalAlpha = 1;
  c.fillStyle = color('earth.bark'); rr(c, x - 26, gy - h - 6, 52, 18, 8); c.fill();        /* the crossbar the line is tied to */
  c.fillStyle = color('earth.bark', 'light'); c.globalAlpha = 0.45; rr(c, x - 26, gy - h - 6, 30, 7, 4); c.fill(); c.globalAlpha = 1;
}
/* a sheet pegged on the line: white, a gentle wave along its hem, soft folds, two pegs */
export function sheet(c, x, lineY, w, h, sway = 0, tone = 'earth.snow'){
  c.save(); c.translate(x, lineY); c.transform(1, 0, sway, 1, 0, 0);
  c.fillStyle = color(tone); c.beginPath(); c.moveTo(0, 2); c.lineTo(w, 2); c.lineTo(w, h);
  const n = 6; for (let i = n; i >= 0; i--){ const px = w * i / n; c.quadraticCurveTo(px + w / n / 2, h + (i % 2 ? 9 : -4), px, h + (i % 2 ? -4 : 5)); }
  c.closePath(); c.fill();
  c.save(); c.clip();
  c.fillStyle = color(tone, 'shade'); c.globalAlpha = 0.45; for (const f of [0.34, 0.68]){ c.fillRect(w * f, 0, w * 0.1, h + 20); } c.globalAlpha = 1;
  c.fillStyle = color(tone, 'shade'); c.globalAlpha = 0.5; c.fillRect(w * 0.9, 0, w * 0.1, h + 20); c.globalAlpha = 1;
  c.fillStyle = alpha('sky.sunGlow', 0.5); c.fillRect(0, 0, w * 0.1, h + 20);
  c.restore();
  c.fillStyle = color('thing.cocoa'); for (const px of [w * 0.1, w * 0.84]){ rr(c, px - 6, -8, 12, 26, 4); c.fill(); }
  c.restore();
}
export function line(c, x0, x1, y, sag = 12){
  c.save(); c.strokeStyle = color('shade.mid'); c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); c.stroke(); c.restore();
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

/* ---------- the cat on the fence (a character: thin ink edge) ---------- */
/* sits at (x, gy) facing left (face = -1) or right (1), s = its sitting height; `look` tilts the head down (0..1) to watch something below */
export function cat(c, x, gy, s, face = -1, look = 0, tail = 0){
  const lw = Math.max(2, s * 0.022), base = 'autumn.amber', stripe = 'autumn.rust';
  c.save(); c.translate(x, gy); c.scale(face * s, s);
  const fillEdge = (col, f) => { c.fillStyle = col; f(); c.fill(); c.save(); c.lineWidth = lw / s; c.strokeStyle = INK(); c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); c.restore(); };
  /* the tail curling up behind */
  c.save(); c.lineCap = 'round'; c.strokeStyle = INK(); c.lineWidth = 0.17 + lw / s * 1.6; c.beginPath(); c.moveTo(0.28, -0.06); c.bezierCurveTo(0.7, 0.0, 0.78, -0.42 + tail * 0.1, 0.55, -0.62 + tail * 0.12); c.stroke();
  c.strokeStyle = color(base); c.lineWidth = 0.17; c.stroke(); c.restore();
  c.save(); c.lineCap = 'round'; c.strokeStyle = color(stripe); c.lineWidth = 0.17; c.setLineDash([0.04, 0.17]); c.beginPath(); c.moveTo(0.28, -0.06); c.bezierCurveTo(0.7, 0.0, 0.78, -0.42 + tail * 0.1, 0.55, -0.62 + tail * 0.12); c.stroke(); c.restore();
  /* the body: a rounded teardrop, sitting */
  fillEdge(color(base), () => { c.beginPath(); c.moveTo(-0.3, 0); c.bezierCurveTo(-0.42, -0.2, -0.3, -0.62, -0.05, -0.7); c.bezierCurveTo(0.2, -0.7, 0.42, -0.4, 0.38, 0); c.closePath(); });
  c.save(); c.beginPath(); c.moveTo(-0.3, 0); c.bezierCurveTo(-0.42, -0.2, -0.3, -0.62, -0.05, -0.7); c.bezierCurveTo(0.2, -0.7, 0.42, -0.4, 0.38, 0); c.closePath(); c.clip();
  c.fillStyle = color(base, 'shade'); c.globalAlpha = 0.5; c.beginPath(); c.ellipse(0.42, -0.2, 0.3, 0.6, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
  c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(-0.2, -0.22, 0.12, 0.26, 0.15, 0, TAU); c.fill();       /* white chest */
  c.strokeStyle = color(stripe); c.lineWidth = 0.05; c.lineCap = 'round'; for (const sy of [-0.5, -0.36, -0.22]){ c.beginPath(); c.moveTo(0.18, sy); c.lineTo(0.38, sy + 0.05); c.stroke(); }
  c.restore();
  /* the front paws */
  for (const px of [-0.26, -0.08]){ fillEdge(color('earth.snow'), () => { c.beginPath(); c.ellipse(px, -0.02, 0.1, 0.055, 0, 0, TAU); }); }
  /* the head, tipped down a little to look */
  c.save(); c.translate(-0.24, -0.74); c.rotate(look * 0.22);
  fillEdge(color(base), () => { c.beginPath(); c.moveTo(-0.3, -0.04); c.lineTo(-0.26, -0.3); c.lineTo(-0.1, -0.2); c.lineTo(0.1, -0.2); c.lineTo(0.26, -0.3); c.lineTo(0.3, -0.04); c.quadraticCurveTo(0.34, 0.2, 0, 0.22); c.quadraticCurveTo(-0.34, 0.2, -0.3, -0.04); c.closePath(); });
  c.fillStyle = color('earth.peach', 'light'); c.beginPath(); c.moveTo(-0.22, -0.1); c.lineTo(-0.21, -0.24); c.lineTo(-0.12, -0.17); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0.22, -0.1); c.lineTo(0.21, -0.24); c.lineTo(0.12, -0.17); c.closePath(); c.fill();
  c.strokeStyle = color(stripe); c.lineWidth = 0.04; c.lineCap = 'round'; for (const sx of [-0.05, 0.05, 0]){ c.beginPath(); c.moveTo(sx, -0.2); c.lineTo(sx, sx ? -0.1 : -0.06); c.stroke(); }
  c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(0, 0.12, 0.14, 0.09, 0, 0, TAU); c.fill();
  for (const ex of [-0.13, 0.13]){ c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(ex, -0.02, 0.07, 0.085, 0, 0, TAU); c.fill(); c.fillStyle = INK(); c.beginPath(); c.ellipse(ex - 0.015 + (look ? -0.01 : 0), -0.0 + look * 0.025, 0.036, 0.055, 0, 0, TAU); c.fill(); }
  c.fillStyle = color('earth.brick'); c.beginPath(); c.moveTo(-0.025, 0.07); c.lineTo(0.025, 0.07); c.lineTo(0, 0.1); c.closePath(); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 0.014; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0.1); c.lineTo(0, 0.13); c.moveTo(-0.07, 0.15); c.quadraticCurveTo(-0.035, 0.18, 0, 0.13); c.quadraticCurveTo(0.035, 0.18, 0.07, 0.15); c.stroke();
  c.strokeStyle = alpha('earth.snow', 0.9); c.lineWidth = 0.012; for (const d of [-1, 1]) for (const wy of [0.1, 0.15]){ c.beginPath(); c.moveTo(d * 0.14, wy); c.lineTo(d * 0.34, wy - 0.03 + (wy - 0.12) * 0.8); c.stroke(); }
  c.restore();
  c.restore();
}

/* ---------- little effects (flat, no edge) ---------- */
export function puff(c, x, y, r, a = 0.7){
  c.save(); c.fillStyle = alpha('earth.snow', a);
  for (const [dx, dy, k] of [[0, 0, 1], [-0.9, 0.15, 0.7], [0.9, 0.2, 0.75], [-0.3, -0.6, 0.6], [0.45, -0.55, 0.55]]){ c.beginPath(); c.arc(x + dx * r, y + dy * r, r * 0.5 * k, 0, TAU); c.fill(); }
  c.restore();
}
export function sparkle4(c, x, y, r, name = 'sky.sun'){
  c.save(); c.fillStyle = color(name); c.beginPath();
  for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4 - Math.PI / 2, rad = i % 2 ? r * 0.3 : r; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
  c.closePath(); c.fill(); c.restore();
}
export function speedLines(c, x, y, len, n = 3, gap = 16, a = 0.7){
  c.save(); c.strokeStyle = alpha('earth.snow', a); c.lineWidth = 6; c.lineCap = 'round';
  for (let i = 0; i < n; i++){ c.beginPath(); c.moveTo(x - (i % 2) * 18, y + (i - (n - 1) / 2) * gap); c.lineTo(x - len + (i % 2) * 10, y + (i - (n - 1) / 2) * gap); c.stroke(); }
  c.restore();
}
/* the split sign hung from a flag: a small card with the time against the ghost */
export function splitSign(c, x, y, text, sub, font = 'Fredoka, Outfit, sans-serif'){
  c.save(); c.font = `700 44px ${font}`; const tw = c.measureText(text).width, w = tw + 96, h = 78;
  c.translate(x, y);
  c.fillStyle = alpha('shade.shadow', 0.16); rr(c, -w / 2 + 4, 8, w, h, h / 2); c.fill();
  c.fillStyle = color('shade.card'); rr(c, -w / 2, 0, w, h, h / 2); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 4; c.stroke();
  c.fillStyle = color('shade.card'); c.beginPath(); c.moveTo(-14, h - 3); c.lineTo(14, h - 3); c.lineTo(0, h + 22); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-15, h + 1); c.lineTo(0, h + 23); c.lineTo(15, h + 1); c.stroke(); c.fillStyle = color('shade.card'); c.fillRect(-12, h - 5, 24, 7);
  /* a little ghost: a see-through cube with two eyes */
  const gx = -w / 2 + 44, gy = h / 2;
  c.fillStyle = color('shade.light'); rr(c, gx - 18, gy - 19, 36, 38, 9); c.fill();
  c.fillStyle = alpha('earth.snow', 0.55); rr(c, gx - 14, gy - 15, 14, 8, 4); c.fill();
  c.fillStyle = INK(); c.beginPath(); c.arc(gx - 6, gy - 2, 3.4, 0, TAU); c.arc(gx + 7, gy - 2, 3.4, 0, TAU); c.fill();
  c.fillStyle = INK(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, -w / 2 + 76, h / 2 + 3);
  c.restore();
}

/* a hand slot cut into a box, drawn where a climber's hand is (a dark stadium with a lit lip under it) */
export function grip(c, x, y, w = 104){
  const h = w * 0.34;
  c.save(); c.translate(x, y);
  c.fillStyle = color('room.woodLight'); c.globalAlpha = 0.9; rr(c, -w / 2, -h / 2 + h * 0.2, w, h, h / 2); c.fill(); c.globalAlpha = 1;
  c.fillStyle = color('earth.bark', 'shade'); rr(c, -w / 2, -h / 2, w, h, h / 2); c.fill();
  c.fillStyle = color('earth.bark'); c.globalAlpha = 0.6; rr(c, -w * 0.42, h * 0.05, w * 0.84, h * 0.38, h / 4); c.fill(); c.globalAlpha = 1;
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
/* the climbing net up the treehouse trunk: x0 its left, gy the ground, w wide, hgt high */
export function climbNet(c, x0, gy, w, hgt, k){
  c.save(); c.strokeStyle = color('thing.orange'); c.lineCap = 'round';
  c.lineWidth = Math.max(3, 9 * k); c.beginPath(); c.moveTo(x0, gy); c.lineTo(x0, gy - hgt); c.moveTo(x0 + w, gy); c.lineTo(x0 + w, gy - hgt); c.stroke();
  c.lineWidth = Math.max(2, 6 * k);
  const cols = 6, rows = Math.max(3, Math.round(hgt / (62 * k)));
  for (let q = 1; q < cols; q++){ c.beginPath(); c.moveTo(x0 + w * q / cols, gy); c.lineTo(x0 + w * q / cols, gy - hgt); c.stroke(); }
  for (let r = 0; r <= rows; r++){ const y = gy - hgt * r / rows; c.beginPath(); c.moveTo(x0, y); for (let q = 1; q <= cols; q++) c.quadraticCurveTo(x0 + w * (q - 0.5) / cols, y + 10 * k, x0 + w * q / cols, y); c.stroke(); }
  c.fillStyle = color('thing.orange', 'shade'); for (let r = 0; r <= rows; r++) for (let q = 0; q <= cols; q++){ c.beginPath(); c.arc(x0 + w * q / cols, gy - hgt * r / rows, 6 * k, 0, TAU); c.fill(); }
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
/* a butterfly fluttering (a surprise): flap -1..1 */
export function butterfly(c, x, y, s, flap){
  c.save(); c.translate(x, y);
  const o = 0.35 + 0.65 * Math.abs(flap);
  for (const d of [-1, 1]){ c.fillStyle = color('autumn.amber'); c.beginPath(); c.ellipse(d * s * 0.5 * o, -s * 0.2, s * 0.5 * o, s * 0.45, 0, 0, TAU); c.fill(); c.fillStyle = color('autumn.straw'); c.beginPath(); c.ellipse(d * s * 0.4 * o, s * 0.28, s * 0.32 * o, s * 0.3, 0, 0, TAU); c.fill(); }
  c.fillStyle = color('fur.charcoal'); c.fillRect(-s * 0.06, -s * 0.5, s * 0.12, s);
  c.restore();
}

/* ---------- the ups and downs, the beam and the vine (2026-12-08, decision 0127) ---------- */
/* wooden stairs from (x0, y0) to (x1, y1) (either way up), with a rail: whole steps about 46 k high */
export function stairs(c, x0, y0, x1, y1, k, n){
  const rise = Math.abs(y1 - y0), up = y1 < y0, w = (x1 - x0) / n, d = 30 * k;
  /* the treads' heights (the runner's feet use the same steps: ninja-course-stages.js stepLevel) */
  const yq = (q) => up ? y0 - (q + 1) * (rise / n) : y0 + q * (rise / n);
  /* the staircase as one solid block of wood: stepped on top, a straight underside */
  c.fillStyle = color('room.wood', 'shade'); c.beginPath(); c.moveTo(x0, y0 + d);
  for (let q = 0; q < n; q++){ c.lineTo(x0 + q * w, yq(q)); c.lineTo(x0 + (q + 1) * w, yq(q)); }
  c.lineTo(x1, y1 + d); c.closePath(); c.fill();
  for (let q = 0; q < n; q++){
    const y = yq(q), x = x0 + q * w;
    c.fillStyle = color('room.wood'); rr(c, x - 1 * k, y - 4 * k, w + 2 * k, 16 * k, 4 * k); c.fill();
    c.fillStyle = color('room.wood', 'light'); c.fillRect(x, y - 4 * k, w, 4 * k);
  }
  /* the rail along the far side (a rope on posts) */
  c.save(); c.strokeStyle = color('autumn.hay'); c.lineCap = 'round'; c.lineWidth = Math.max(3, 7 * k);
  const top = (u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 82 * k];
  c.beginPath(); for (let q = 0; q <= 8; q++){ const [x, y] = top(q / 8); q ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  c.lineWidth = Math.max(2, 4 * k); for (let q = 0; q <= 4; q++){ const [x, y] = top(q / 4); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 82 * k); c.stroke(); }
  c.restore();
}
/* the safety net under a gap (the beam, the vine): a soft bag of rope from x0 to x1, hung y below the walkway */
export function safetyNet(c, x0, x1, y0, y1, k, drop = 150){
  c.save(); c.strokeStyle = alpha('autumn.straw', 0.9); c.lineWidth = Math.max(2, 3 * k);
  const yAt = (u) => y0 + (y1 - y0) * u + 40 * k;
  for (let r = 1; r <= 3; r++){ c.beginPath(); for (let q = 0; q <= 24; q++){ const u = q / 24; c.lineTo(x0 + (x1 - x0) * u, yAt(u) + Math.sin(Math.PI * u) * drop * k * r / 3); } c.stroke(); }
  for (let q = 1; q < 14; q++){ const u = q / 14; c.beginPath(); c.moveTo(x0 + (x1 - x0) * u, yAt(u)); c.lineTo(x0 + (x1 - x0) * u, yAt(u) + Math.sin(Math.PI * u) * drop * k); c.stroke(); }
  c.restore();
}
/* the balance beam: a narrow round log from x0 to x1 at y (its top), with a teal pad at each end (an object colour, 0078) */
export function balanceBeam(c, x0, x1, y, k){
  const h = 22 * k;
  c.fillStyle = alpha('shade.shadow', 0.12); c.fillRect(x0, y + h + 6 * k, x1 - x0, 8 * k);
  c.fillStyle = color('earth.bark'); rr(c, x0, y - 2 * k, x1 - x0, h, h / 2); c.fill();
  c.fillStyle = color('earth.bark', 'light'); c.globalAlpha = 0.6; rr(c, x0 + 6 * k, y, x1 - x0 - 12 * k, 6 * k, 3 * k); c.fill(); c.globalAlpha = 1;
  c.fillStyle = color('earth.bark', 'shade'); c.fillRect(x0 + 4 * k, y + h * 0.6, x1 - x0 - 8 * k, h * 0.3);
  for (const x of [x0, x1]){ c.fillStyle = color('thing.teal'); rr(c, x - 14 * k, y - 8 * k, 28 * k, h + 14 * k, 8 * k); c.fill(); c.fillStyle = color('thing.teal', 'light'); c.fillRect(x - 10 * k, y - 6 * k, 6 * k, h + 8 * k); }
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
/* leaves blown along by the breeze that carries a runner who fell behind (the shared picture, 0127) */
export function breeze(c, x, y, k, t){
  for (let q = 0; q < 4; q++){
    const u = (t * 1.6 + q / 4) % 1, lx = x - 80 * k - u * 220 * k, ly = y - (60 + 50 * q) * k + Math.sin(u * 9 + q) * 14 * k;
    c.save(); c.globalAlpha = Math.sin(u * Math.PI) * 0.9; c.fillStyle = color(q % 2 ? 'meadow.fresh' : 'autumn.amber');
    c.beginPath(); c.ellipse(lx, ly, 12 * k, 6 * k, u * 6 + q, 0, TAU); c.fill(); c.restore();
  }
}
