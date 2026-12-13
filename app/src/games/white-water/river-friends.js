/* MOCK-UPS of the river's new friends for White Water (the owner: "the croc looks really weird, mock up a few more looks, then add a hippo").
   Nothing in the game uses this file yet. Four crocodile looks (crocA..crocD) and three hippo looks (hippoA..hippoC).
   Drawn like the raft and the boinkables: seen from above and a little in front, SOLID, a thin ink edge (they are characters), palette names only, never a player colour.
   Friendly for 3-7 year olds: big round eyes, round snouts, no teeth (only little round nubs), and the water line cuts across each one (half in the water, ripples round it).
   Each drawer: (c, x, y, s, { t, pose }) paints one friend centred on (x, y); s is its width in pixels (about); pose 0..1 is how excited it is (a boink: wobble, wider smile, bigger yawn).
   Every drawer saves and restores the canvas state. */
import { color, alpha } from '../../../kit/index.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const edge = (c, w) => { c.strokeStyle = INK(); c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };
const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), rot, 0, TAU); };
const LW = 0.013;

/* a filled, inked oval */
function blob(c, x, y, rx, ry, fill, rot = 0, lw = LW){ ell(c, x, y, rx, ry, rot); c.fillStyle = fill; c.fill(); edge(c, lw); }
/* a soft shade patch and a shine, clipped to the oval they sit on */
function shaded(c, x, y, rx, ry, fill, { rot = 0, lw = LW, shade = 'shade.shadow', sa = 0.16, shine = true } = {}){
  blob(c, x, y, rx, ry, fill, rot, lw);
  c.save(); ell(c, x, y, rx, ry, rot); c.clip();
  c.fillStyle = alpha(shade, sa); ell(c, x + rx * 0.25, y + ry * 0.55, rx * 1.05, ry * 0.7, rot); c.fill();
  if (shine){ c.fillStyle = alpha('earth.snow', 0.32); ell(c, x - rx * 0.35, y - ry * 0.55, rx * 0.32, ry * 0.14, rot - 0.5); c.fill(); }
  c.restore();
}
/* a big round friendly eye: white, a dark pupil looking (lx, ly), a shine. wink: a happy arc instead */
function eye(c, x, y, r, { lx = 0, ly = 0, wink = 0, closed = 0, lid = 0 } = {}){
  if (wink || closed){
    c.strokeStyle = INK(); c.lineWidth = LW * 1.7; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y + r * 0.35, r * 0.62, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); return;
  }
  blob(c, x, y, r, r, color('earth.snow'), 0, LW * 0.8);
  const px = x + lx * r * 0.32, py = y + ly * r * 0.32, pr = r * 0.56;
  c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fillStyle = INK(); c.fill();
  c.beginPath(); c.arc(px - pr * 0.3, py - pr * 0.34, pr * 0.34, 0, TAU); c.fillStyle = color('earth.snow'); c.fill();
  if (lid > 0){ c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = c.__lid || color('meadow.fresh'); c.fillRect(x - r, y - r, r * 2, r * 2 * lid); c.restore(); }
}
/* the ripples round a floating friend: two white rings and a soft dark shadow underneath */
function ripples(c, cx, cy, rx, ry, t){
  const p = (t * 0.6) % 1;
  ell(c, cx + 0.02, cy + ry * 0.25, rx * 0.92, ry * 0.8); c.fillStyle = alpha('sea.shade', 0.28); c.fill();
  for (let k = 0; k < 2; k++){
    const q = (p + k * 0.5) % 1, g = 1 + q * 0.22;
    c.strokeStyle = alpha('earth.snow', 0.75 * (1 - q)); c.lineWidth = LW * 0.9; ell(c, cx, cy, rx * g, ry * g); c.stroke();
  }
}
/* the water line: everything above it is solid, below it the body is seen through the water. A white foam scallop sits on the line. */
function waterSplit(c, yw, x0, x1, t, draw){
  const wave = (x) => yw + 0.009 * Math.sin(x * 16 + t * 2.2);
  for (const up of [true, false]){
    c.save(); c.beginPath();
    if (up){ c.moveTo(x0, -2); c.lineTo(x1, -2); } else { c.moveTo(x0, 2); c.lineTo(x1, 2); }
    for (let x = x1; x >= x0 - 1e-6; x -= 0.02) c.lineTo(x, wave(x));
    c.closePath(); c.clip();
    if (!up) c.globalAlpha *= 0.5;
    draw();
    c.restore();
  }
  c.strokeStyle = alpha('earth.snow', 0.92); c.lineWidth = LW * 1.1; c.lineCap = 'round'; c.beginPath();
  for (let x = x0; x <= x1 + 1e-6; x += 0.02){ const y = wave(x) + 0.004; x === x0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
  c.strokeStyle = alpha('earth.snow', 0.45); c.lineWidth = LW * 0.8; c.beginPath();
  for (let x = x0 + 0.04; x <= x1 - 0.04; x += 0.02){ const y = wave(x + 0.3) + 0.03; x === x0 + 0.04 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
}
/* rising bubbles */
function bubbles(c, x, y, rise, t, n = 3){
  for (let k = 0; k < n; k++){
    const q = (t * 0.45 + k / n) % 1, bx = x + Math.sin(t * 2 + k * 2) * 0.012 * (k + 1) + k * 0.012, by = y - q * rise, r = 0.017 + 0.012 * ((k * 5) % 3) / 2;
    c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fillStyle = alpha('earth.snow', 0.5 * Math.min(1, (1 - q) * 3)); c.fill();
    c.strokeStyle = alpha('earth.snow', 0.95 * Math.min(1, (1 - q) * 3)); c.lineWidth = LW * 0.7; c.stroke();
  }
}
/* the start of every drawer: moves to (x, y), scales so the picture (about 1 wide) is s pixels, a little bob and the boink wobble */
function begin(c, x, y, s, t, pose, bob = 0.012){
  c.save(); c.translate(x, y + Math.sin(t * 1.7) * s * bob);
  const w = pose * 0.07 * Math.sin(t * 26);
  c.scale(s * (1 + w), s * (1 - w)); c.rotate(Math.sin(t * 1.1) * 0.025);
}
/* the flower on a lily pad or tummy */
function flower(c, x, y, r, petal = 'touch.bubblegum'){
  for (let k = 0; k < 5; k++){ const a = k / 5 * TAU - Math.PI / 2; blob(c, x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, r * 0.7, r * 0.7, color(petal), 0, LW * 0.7); }
  blob(c, x, y, r * 0.55, r * 0.55, color('touch.sunflower'), 0, LW * 0.7);
}
const rosy = (c, x, y, r) => { c.fillStyle = alpha('touch.bubblegum', 0.38); ell(c, x, y, r, r * 0.62); c.fill(); };

/* ================================================================================================================================ the crocodiles */
const G = () => color('meadow.fresh'), GS = () => color('meadow.fresh', 'shade'), GL = () => color('meadow.fresh', 'light');
/* one croc eye dome: a green bump with a big eye in it */
function crocEye(c, x, y, r, o){ shaded(c, x, y, r * 1.18, r * 1.12, G(), { shine: false }); c.__lid = G(); eye(c, x, y + r * 0.02, r * 0.86, o); }

/* Croc A: only the head pokes up: big eyes on top, a round snout, two nostril nubs, a grin, and the back bumps trailing behind like stepping stones. A lily pad with a flower sits on its head. */
export function crocA(c, x, y, s, { t = 0, pose = 0 } = {}){
  begin(c, x, y, s, t, pose);
  const yw = 0.17, hx = 0.3;
  ripples(c, 0, yw + 0.02, 0.62, 0.17, t);
  waterSplit(c, yw, -0.9, 0.9, t, () => {
    /* the back bumps, little stepping stones */
    for (let k = 0; k < 4; k++){
      const bx = hx - 0.36 - k * 0.17, r = 0.09 - k * 0.012, by = 0.115 + k * 0.012 + Math.sin(t * 2 + k) * 0.006;
      shaded(c, bx, by, r * 1.15, r * 0.9, G(), {});
      c.fillStyle = GS(); ell(c, bx, by - r * 0.1, r * 0.4, r * 0.28); c.fill();
    }
    /* the head */
    shaded(c, hx, 0.02, 0.27, 0.2, G(), {});
    /* the snout: a lighter round muzzle */
    shaded(c, hx, 0.085, 0.19, 0.115, GL(), { shine: false, sa: 0.1 });
    c.fillStyle = INK(); for (const d of [-1, 1]){ ell(c, hx + d * 0.065, 0.045, 0.014, 0.018); c.fill(); }
    /* the grin: a smile with two little round nubs */
    c.strokeStyle = INK(); c.lineWidth = LW * 1.5; c.beginPath(); c.moveTo(hx - 0.13, 0.095); c.quadraticCurveTo(hx, 0.17 + pose * 0.03, hx + 0.13, 0.095); c.stroke();
    c.fillStyle = color('earth.snow'); for (const d of [-1, 1]){ c.beginPath(); c.arc(hx + d * 0.075, 0.138, 0.0105, 0, TAU); c.fill(); c.lineWidth = LW * 0.6; c.stroke(); }
    rosy(c, hx - 0.205, 0.075, 0.03); rosy(c, hx + 0.205, 0.075, 0.03);
    /* the eyes */
    const look = Math.sin(t * 0.8);
    crocEye(c, hx - 0.115, -0.115, 0.075, { lx: look, ly: 0.3 }); crocEye(c, hx + 0.115, -0.115, 0.075, { lx: look, ly: 0.3 });
    /* the lily pad hat with a flower */
    c.save(); c.translate(hx, -0.205 + Math.sin(t * 2.1) * 0.004); c.rotate(-0.08);
    ell(c, 0, 0, 0.115, 0.04); c.fillStyle = color('meadow.deep'); c.fill(); edge(c, LW);
    c.fillStyle = alpha('earth.snow', 0.28); ell(c, -0.04, -0.012, 0.04, 0.01); c.fill();
    flower(c, 0.015, -0.035, 0.032);
    c.restore();
  });
  bubbles(c, hx + 0.25, yw, 0.12, t, 2);
  c.restore();
}

/* Croc B: a chubby baby croc floating on its back: a round pale tummy with a flower on it, little arms and legs up, a tail curled in the water. */
export function crocB(c, x, y, s, { t = 0, pose = 0 } = {}){
  begin(c, x, y, s, t, pose, 0.02);
  const yw = 0.2, wag = Math.sin(t * 3) * 0.03;
  ripples(c, 0, 0.1, 0.46, 0.4, t);
  waterSplit(c, yw, -0.8, 0.8, t, () => {
    /* the tail curling at the bottom */
    c.beginPath(); c.moveTo(-0.07, 0.3); c.bezierCurveTo(-0.07, 0.43, 0.02 + wag, 0.5, 0.14 + wag, 0.47); c.bezierCurveTo(0.08 + wag, 0.43, 0.07, 0.42, 0.07, 0.3); c.closePath(); c.fillStyle = G(); c.fill(); edge(c, LW);
    /* the legs and arms, up in the air, paddling a little */
    for (const [lx, ly, ph, rot] of [[-0.3, 0.2, 0, -0.5], [0.3, 0.2, 2, 0.5], [-0.33, -0.06, 1, 0.5], [0.33, -0.06, 3, -0.5]]){
      const pad = Math.sin(t * 4 + ph) * 0.02;
      shaded(c, lx, ly + pad, 0.065, 0.1, G(), { rot, shine: false });
      c.fillStyle = GL(); for (const f of [-1, 0, 1]){ c.beginPath(); c.arc(lx + f * 0.028 * Math.cos(rot), ly + pad - 0.1 * Math.cos(rot) + f * 0.028 * Math.sin(rot), 0.015, 0, TAU); c.fill(); }
    }
    /* the round body and the pale tummy */
    shaded(c, 0, 0.1, 0.3, 0.33, G(), {});
    blob(c, 0, 0.12, 0.21, 0.25, color('meadow.haze'), 0, LW * 0.9);
    c.strokeStyle = alpha('meadow.deep', 0.25); c.lineWidth = LW * 0.8; for (const yy of [0.02, 0.1]){ c.beginPath(); c.arc(0, yy - 0.25, 0.25, Math.PI * 0.32, Math.PI * 0.68); c.stroke(); }
    flower(c, 0.0, 0.13 + Math.sin(t * 2) * 0.004, 0.04, 'touch.bubblegum');
    /* the head: round, face looking up at us */
    shaded(c, 0, -0.27, 0.24, 0.205, G(), {});
    shaded(c, 0, -0.2, 0.15, 0.09, GL(), { shine: false, sa: 0.08 });
    c.fillStyle = INK(); for (const d of [-1, 1]){ ell(c, d * 0.05, -0.235, 0.012, 0.016); c.fill(); }
    c.strokeStyle = INK(); c.lineWidth = LW * 1.5; c.beginPath(); c.moveTo(-0.1, -0.19); c.quadraticCurveTo(0, -0.12 + pose * 0.03, 0.1, -0.19); c.stroke();
    rosy(c, -0.17, -0.21, 0.03); rosy(c, 0.17, -0.21, 0.03);
    crocEye(c, -0.095, -0.34, 0.07, { lx: 0, ly: -0.2 }); crocEye(c, 0.095, -0.34, 0.07, { lx: 0, ly: -0.2 });
  });
  bubbles(c, 0.28, yw - 0.05, 0.2, t, 3);
  c.restore();
}

/* Croc C: a long croc swimming along, tail wiggling, little legs paddling, one eye winking, a flower tucked behind the eye. Head to the right. */
export function crocC(c, x, y, s, { t = 0, pose = 0 } = {}){
  begin(c, x, y, s, t, pose, 0.008);
  const yw = 0.075, N = 24, pts = [];
  for (let k = 0; k < N; k++){ const u = k / (N - 1); pts.push({ u, x: 0.33 - u * 0.95, y: Math.sin(u * 6 - t * 4.2) * (0.012 + 0.07 * u * u) }); }
  const rad = (u) => 0.1 * (0.35 + 0.65 * Math.sin(Math.min(1, (1 - u) * 1.9 + 0.12) * Math.PI / 2 * 0.98 + 0.03)) * (u < 0.12 ? 0.9 : 1);
  ripples(c, -0.1, 0.05, 0.6, 0.16, t);
  waterSplit(c, yw, -0.9, 0.9, t, () => {
    /* legs */
    for (const [u, side, ph] of [[0.16, -1, 0], [0.16, 1, 2], [0.4, -1, 3], [0.4, 1, 1]]){
      const p = pts[Math.round(u * (N - 1))], sw = Math.sin(t * 5 + ph) * 0.03;
      shaded(c, p.x + sw, p.y + side * 0.115, 0.055, 0.035, G(), { rot: side * 0.5 + sw * 3, shine: false });
    }
    /* the body: a chain of round discs, outline first so it is one clean shape */
    for (const p of pts){ c.beginPath(); c.arc(p.x, p.y, rad(p.u) + LW * 0.9, 0, TAU); c.fillStyle = INK(); c.fill(); }
    for (const p of pts){ c.beginPath(); c.arc(p.x, p.y, rad(p.u), 0, TAU); c.fillStyle = G(); c.fill(); }
    for (const p of pts){ c.beginPath(); c.arc(p.x + 0.004, p.y + rad(p.u) * 0.38, rad(p.u) * 0.62, 0, TAU); c.fillStyle = alpha('shade.shadow', 0.05); c.fill(); }
    /* the back bumps */
    for (let k = 1; k < N - 3; k += 2){ const p = pts[k]; ell(c, p.x, p.y, 0.022 * (1 - p.u * 0.5), 0.034 * (1 - p.u * 0.4)); c.fillStyle = GS(); c.fill(); }
    /* the head: a round snout going right */
    const hx = 0.45;
    shaded(c, hx - 0.03, 0, 0.17, 0.12, G(), {});
    shaded(c, hx + 0.1, 0.0, 0.1, 0.075, GL(), { shine: false, sa: 0.08 });
    c.fillStyle = INK(); for (const d of [-1, 1]){ ell(c, hx + 0.165, d * 0.032, 0.012, 0.014); c.fill(); }
    c.strokeStyle = INK(); c.lineWidth = LW * 1.4; c.beginPath(); c.moveTo(hx + 0.04, 0.055 + 0.0); c.quadraticCurveTo(hx + 0.13, 0.085 + pose * 0.02, hx + 0.18, 0.04); c.stroke();
    rosy(c, hx + 0.03, 0.075, 0.025);
    crocEye(c, hx - 0.06, -0.09, 0.08, { lx: 0.7, ly: 0 });
    shaded(c, hx - 0.06, 0.09, 0.094, 0.09, G(), { shine: false }); eye(c, hx - 0.06, 0.09, 0.07, { wink: 1 });
    flower(c, hx - 0.15, -0.075, 0.026, 'touch.bubblegum');
  });
  /* a wake behind the head and little bubbles */
  c.strokeStyle = alpha('earth.snow', 0.8); c.lineWidth = LW; c.lineCap = 'round';
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(0.66, d * 0.04); c.quadraticCurveTo(0.58, d * 0.14, 0.38, d * 0.21 + 0.02); c.stroke(); }
  bubbles(c, 0.62, -0.02, 0.15, t, 2);
  c.restore();
}

/* Croc D: lounging in a stripy swim ring with sunglasses on, arms resting on the ring, tail dangling in the water. */
export function crocD(c, x, y, s, { t = 0, pose = 0 } = {}){
  begin(c, x, y, s, t, pose, 0.02);
  const yw = 0.34, rcx = 0, rcy = 0.14;
  ripples(c, 0, 0.24, 0.5, 0.3, t);
  waterSplit(c, yw, -0.9, 0.9, t, () => {
    /* the tail dangling out the bottom */
    c.beginPath(); c.moveTo(-0.07, 0.3); c.bezierCurveTo(-0.07, 0.42, 0.0, 0.5, 0.12 + Math.sin(t * 2.5) * 0.03, 0.52); c.bezierCurveTo(0.09, 0.45, 0.07, 0.4, 0.07, 0.3); c.closePath(); c.fillStyle = G(); c.fill(); edge(c, LW);
    /* the body in the hole of the ring */
    shaded(c, 0, 0.1, 0.22, 0.24, G(), {});
    blob(c, 0, 0.12, 0.14, 0.17, color('meadow.haze'), 0, LW * 0.8);
    /* the ring: eight stripes, thick tube */
    const R1x = 0.46, R1y = 0.34, R0x = 0.25, R0y = 0.17, n = 8;
    for (let k = 0; k < n; k++){
      const a0 = k / n * TAU, a1 = (k + 1) / n * TAU;
      c.beginPath(); c.ellipse(rcx, rcy, R1x, R1y, 0, a0, a1); c.ellipse(rcx, rcy, R0x, R0y, 0, a1, a0, true); c.closePath();
      c.fillStyle = k % 2 ? color('earth.snow') : color('thing.orange'); c.fill();
    }
    ell(c, rcx, rcy, R1x, R1y); edge(c, LW * 1.1); ell(c, rcx, rcy, R0x, R0y); edge(c, LW * 1.1);
    c.save(); ell(c, rcx, rcy, R1x, R1y); c.clip(); ell(c, rcx, rcy, R0x, R0y); c.rect(1, -1, -2, 2); c.clip('evenodd');
    c.strokeStyle = alpha('earth.snow', 0.45); c.lineWidth = 0.025; ell(c, rcx - 0.01, rcy - 0.01, (R1x + R0x) / 2, (R1y + R0y) / 2); c.beginPath(); c.ellipse(rcx, rcy, (R1x + R0x) / 2, (R1y + R0y) / 2, 0, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
    c.restore();
    /* the arms resting on the ring, up front */
    for (const d of [-1, 1]){ shaded(c, d * 0.3, 0.02, 0.1, 0.055, G(), { rot: d * -0.35 + Math.sin(t * 2 + d) * 0.05, shine: false }); }
    /* the head, tipped back, big grin, sunglasses */
    shaded(c, 0, -0.2, 0.25, 0.19, G(), {});
    shaded(c, 0, -0.14, 0.16, 0.095, GL(), { shine: false, sa: 0.08 });
    c.fillStyle = INK(); for (const d of [-1, 1]){ ell(c, d * 0.05, -0.17, 0.012, 0.016); c.fill(); }
    c.strokeStyle = INK(); c.lineWidth = LW * 1.5; c.beginPath(); c.moveTo(-0.11, -0.115); c.quadraticCurveTo(0, -0.04 + pose * 0.03, 0.11, -0.115); c.stroke();
    rosy(c, -0.2, -0.14, 0.032); rosy(c, 0.2, -0.14, 0.032);
    for (const d of [-1, 1]) shaded(c, d * 0.105, -0.3, 0.076, 0.07, G(), { shine: false });
    /* sunglasses */
    for (const d of [-1, 1]){
      const gx = d * 0.105, gy = -0.3;
      ell(c, gx, gy, 0.078, 0.062); c.fillStyle = INK(); c.fill(); edge(c, LW * 0.8);
      c.fillStyle = alpha('earth.snow', 0.7); ell(c, gx - 0.025, gy - 0.02, 0.025, 0.012, -0.5); c.fill();
      c.fillStyle = alpha('touch.lagoon', 0.5); ell(c, gx + 0.015, gy + 0.018, 0.04, 0.016, -0.4); c.fill();
    }
    c.strokeStyle = INK(); c.lineWidth = LW * 1.6; c.beginPath(); c.moveTo(-0.03, -0.31); c.quadraticCurveTo(0, -0.33, 0.03, -0.31); c.stroke();
    c.beginPath(); c.moveTo(-0.18, -0.31); c.lineTo(-0.23, -0.29); c.moveTo(0.18, -0.31); c.lineTo(0.23, -0.29); c.stroke();
  });
  bubbles(c, 0.36, yw + 0.1, 0.2, t, 2);
  c.restore();
}

/* ================================================================================================================================ the hippos */
const H = () => color('shade.light'), HS = () => color('shade.light', 'shade'), HL = () => color('shade.light', 'light'), PINK = () => color('beach.umbrella');
function ear(c, x, y, d, t){
  const w = Math.sin(t * 7 + d) * 0.12;
  c.save(); c.translate(x, y); c.rotate(d * (0.35 + w));
  shaded(c, 0, 0, 0.075, 0.09, H(), { shine: false });
  ell(c, 0, 0.005, 0.045, 0.058); c.fillStyle = color('touch.bubblegum', 'light'); c.fill();
  c.restore();
}
function nostrils(c, x, y, gap){ c.fillStyle = alpha('shade.shadow', 0.65); for (const d of [-1, 1]){ ell(c, x + d * gap, y, 0.017, 0.023); c.fill(); } }

/* Hippo A: just the head pokes out: ears wiggling, eyes on top, a wide pink muzzle half in the water, bubbles blowing from the nostrils. */
export function hippoA(c, x, y, s, { t = 0, pose = 0 } = {}){
  begin(c, x, y, s, t, pose);
  const yw = 0.2;
  ripples(c, 0, yw + 0.02, 0.5, 0.15, t);
  waterSplit(c, yw, -0.9, 0.9, t, () => {
    ear(c, -0.27, -0.27, -1, t); ear(c, 0.27, -0.27, 1, t + 0.7);
    shaded(c, 0, -0.02, 0.37, 0.31, H(), { shade: 'shade.mid', sa: 0.14 });
    for (const d of [-1, 1]){ eye(c, d * 0.165, -0.16, 0.062, { lx: Math.sin(t * 0.9), ly: 0.2 }); }
    rosy(c, -0.31, -0.03, 0.035); rosy(c, 0.31, -0.03, 0.035);
    shaded(c, 0, 0.09, 0.285, 0.185, PINK(), { shade: 'shade.mid', sa: 0.1, shine: false });
    nostrils(c, 0, 0.035, 0.085);
    c.strokeStyle = INK(); c.lineWidth = LW * 1.5; c.beginPath(); c.moveTo(-0.14, 0.115); c.quadraticCurveTo(0, 0.185 + pose * 0.03, 0.14, 0.115); c.stroke();
  });
  bubbles(c, 0.085, 0.02, 0.22, t, 3); bubbles(c, -0.085, 0.02, 0.18, t + 0.4, 2);
  c.restore();
}

/* Hippo B: a big round hippo giving a huge yawn: wide soft pink mouth, little round nubs, a pink tongue, eyes squeezed shut, ears up. */
export function hippoB(c, x, y, s, { t = 0, pose = 0 } = {}){
  begin(c, x, y, s, t, pose, 0.01);
  const yw = 0.28, open = 0.82 + 0.18 * Math.sin(t * 1.3) + pose * 0.1;
  ripples(c, 0, yw + 0.02, 0.58, 0.19, t);
  waterSplit(c, yw, -0.9, 0.9, t, () => {
    /* the round back behind */
    shaded(c, 0, 0.2, 0.4, 0.2, H(), { shade: 'shade.mid', sa: 0.14 });
    ear(c, -0.3, -0.32, -1, t); ear(c, 0.3, -0.32, 1, t + 0.7);
    shaded(c, 0, -0.04, 0.42, 0.35, H(), { shade: 'shade.mid', sa: 0.14 });
    /* happy closed eyes with a tear of yawning */
    for (const d of [-1, 1]) eye(c, d * 0.19, -0.2, 0.06, { closed: 1 });
    c.beginPath(); c.arc(0.255, -0.15, 0.011, 0, TAU); c.fillStyle = color('sea.sunlit'); c.fill(); edge(c, LW * 0.6);
    rosy(c, -0.34, -0.06, 0.04); rosy(c, 0.34, -0.06, 0.04);
    /* the muzzle top, the mouth, the tongue, the nubs */
    const mh = 0.1 + 0.11 * open;
    shaded(c, 0, -0.065, 0.3, 0.09, PINK(), { shade: 'shade.mid', sa: 0.08, shine: false });
    nostrils(c, 0, -0.085, 0.09);
    ell(c, 0, 0.03 + mh * 0.5, 0.265, mh); c.fillStyle = color('touch.cherry', 'shade'); c.fill(); edge(c, LW * 1.2);
    c.save(); ell(c, 0, 0.03 + mh * 0.5, 0.265, mh); c.clip();
    c.fillStyle = color('touch.bubblegum'); ell(c, 0, 0.03 + mh * 1.25, 0.17, mh * 0.8); c.fill();
    c.fillStyle = alpha('earth.snow', 0.3); ell(c, -0.04, 0.03 + mh * 1.1, 0.06, mh * 0.18, -0.2); c.fill();
    c.restore();
    shaded(c, 0, -0.065, 0.3, 0.09, PINK(), { shade: 'shade.mid', sa: 0.08, shine: false });
    nostrils(c, 0, -0.085, 0.09);
    c.fillStyle = color('earth.snow'); for (const d of [-1, 1]){ blob(c, d * 0.145, 0.0, 0.026, 0.024, color('earth.snow'), 0, LW * 0.7); blob(c, d * 0.15, 0.03 + mh * 0.95, 0.024, 0.022, color('earth.snow'), 0, LW * 0.7); }
  });
  bubbles(c, 0.4, yw + 0.04, 0.2, t, 2);
  c.restore();
}

/* Hippo C: a happy hippo head with a little yellow bird sitting on top; its eyes look up at the bird. */
export function hippoC(c, x, y, s, { t = 0, pose = 0 } = {}){
  begin(c, x, y, s, t, pose);
  const yw = 0.2, hop = Math.abs(Math.sin(t * 2.6)) * 0.03 * (0.4 + pose);
  ripples(c, 0, yw + 0.02, 0.5, 0.15, t);
  waterSplit(c, yw, -0.9, 0.9, t, () => {
    ear(c, -0.28, -0.26, -1, t); ear(c, 0.28, -0.26, 1, t + 0.7);
    shaded(c, 0, -0.02, 0.37, 0.31, H(), { shade: 'shade.mid', sa: 0.14 });
    for (const d of [-1, 1]) eye(c, d * 0.165, -0.15, 0.062, { lx: -d * 0.1, ly: -0.9 });
    rosy(c, -0.31, -0.01, 0.035); rosy(c, 0.31, -0.01, 0.035);
    shaded(c, 0, 0.09, 0.285, 0.185, PINK(), { shade: 'shade.mid', sa: 0.1, shine: false });
    nostrils(c, 0, 0.035, 0.085);
    c.strokeStyle = INK(); c.lineWidth = LW * 1.5; c.beginPath(); c.moveTo(-0.15, 0.11); c.quadraticCurveTo(0, 0.19 + pose * 0.03, 0.15, 0.11); c.stroke();
    /* the little bird, on the top of its head */
    c.save(); c.translate(0.02, -0.3 - hop); c.rotate(Math.sin(t * 2.6) * 0.06);
    c.beginPath(); c.moveTo(-0.035, -0.07); c.quadraticCurveTo(-0.02, -0.13, 0.0, -0.1); c.quadraticCurveTo(0.01, -0.14, 0.03, -0.09); c.strokeStyle = INK(); c.lineWidth = LW; c.stroke();
    shaded(c, 0, -0.01, 0.1, 0.085, color('touch.sunflower'), { shine: true, sa: 0.1 });
    shaded(c, -0.045, 0.005, 0.045, 0.035, color('touch.sunflower', 'shade'), { rot: -0.4 + Math.sin(t * 9) * 0.1 * pose, shine: false, sa: 0 });
    c.beginPath(); c.moveTo(0.075, -0.035); c.lineTo(0.135, -0.012); c.lineTo(0.075, 0.012); c.closePath(); c.fillStyle = color('touch.tangerine'); c.fill(); edge(c, LW * 0.8);
    c.beginPath(); c.arc(0.045, -0.035, 0.013, 0, TAU); c.fillStyle = INK(); c.fill();
    c.beginPath(); c.arc(0.041, -0.039, 0.0045, 0, TAU); c.fillStyle = color('earth.snow'); c.fill();
    c.fillStyle = alpha('touch.bubblegum', 0.45); ell(c, 0.035, -0.0, 0.017, 0.011); c.fill();
    for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * 0.025, 0.075); c.lineTo(d * 0.03, 0.098); c.strokeStyle = INK(); c.lineWidth = LW; c.stroke(); }
    c.restore();
  });
  bubbles(c, 0.085, 0.03, 0.2, t, 2);
  c.restore();
}

export const FRIENDS = [
  ['crocA', crocA, 'Croc A'], ['crocB', crocB, 'Croc B'], ['crocC', crocC, 'Croc C'], ['crocD', crocD, 'Croc D'],
  ['hippoA', hippoA, 'Hippo A'], ['hippoB', hippoB, 'Hippo B'], ['hippoC', hippoC, 'Hippo C'],
];
