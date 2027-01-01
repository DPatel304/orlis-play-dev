/* Rapid Riders' crocodile, Croc E (the owner's pick): a long body and tail, a real croc snout, big eye bumps, SOLID above the water line, a thin ink edge, palette names only, no teeth (a smile line only). Head to the right.
   crocE(c, x, y, s, { t, pose }) paints it centred near (x, y); s is its width in pixels (about 1.25 s long with the tail). It saves and restores the canvas. */
import { color, alpha } from '../../../kit/index.js';

const TAU = Math.PI * 2, LW = 0.013;
const INK = () => color('shade.ink');
const edge = (c, w) => { c.strokeStyle = INK(); c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };
const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), rot, 0, TAU); };
const G = () => color('meadow.fresh'), GS = () => color('meadow.fresh', 'shade'), GL = () => color('meadow.fresh', 'light');
const SNOW = () => color('earth.snow');
function blob(c, x, y, rx, ry, fill, rot = 0, lw = LW){ ell(c, x, y, rx, ry, rot); c.fillStyle = fill; c.fill(); edge(c, lw); }
function shaded(c, x, y, rx, ry, fill, { rot = 0, lw = LW, sa = 0.16, shine = true } = {}){
  blob(c, x, y, rx, ry, fill, rot, lw);
  c.save(); ell(c, x, y, rx, ry, rot); c.clip();
  c.fillStyle = alpha('shade.shadow', sa); ell(c, x + rx * 0.25, y + ry * 0.55, rx * 1.05, ry * 0.7, rot); c.fill();
  if (shine){ c.fillStyle = alpha('earth.snow', 0.32); ell(c, x - rx * 0.35, y - ry * 0.55, rx * 0.32, ry * 0.14, rot - 0.5); c.fill(); }
  c.restore();
}
function eye(c, x, y, r, { lx = 0, ly = 0, lid = 0, wink = 0 } = {}){
  if (wink){ c.strokeStyle = INK(); c.lineWidth = LW * 1.7; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + r * 0.35, r * 0.62, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); return; }
  blob(c, x, y, r, r, SNOW(), 0, LW * 0.8);
  const px = x + lx * r * 0.32, py = y + ly * r * 0.32, pr = r * 0.56;
  c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fillStyle = INK(); c.fill();
  c.beginPath(); c.arc(px - pr * 0.3, py - pr * 0.34, pr * 0.34, 0, TAU); c.fillStyle = SNOW(); c.fill();
  if (lid > 0){ /* a sleepy green lid coming down, with a soft lash line */
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = G(); c.fillRect(x - r, y - r, r * 2, r * 2 * lid); c.restore();
    c.strokeStyle = INK(); c.lineWidth = LW * 1.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r, y - r + r * 2 * lid); c.lineTo(x + r, y - r + r * 2 * lid); c.stroke();
    blob(c, x, y, r, r, 'rgba(0,0,0,0)', 0, LW * 0.8);
  }
}
function ripples(c, cx, cy, rx, ry, t){
  const p = (t * 0.6) % 1;
  ell(c, cx + 0.02, cy + ry * 0.25, rx * 0.92, ry * 0.8); c.fillStyle = alpha('sea.shade', 0.28); c.fill();
  for (let k = 0; k < 2; k++){ const q = (p + k * 0.5) % 1, g = 1 + q * 0.22; c.strokeStyle = alpha('earth.snow', 0.75 * (1 - q)); c.lineWidth = LW * 0.9; ell(c, cx, cy, rx * g, ry * g); c.stroke(); }
}
/* above the water line it is solid, below it the croc is seen through the water (still mostly there). A foam line sits on the water line. */
function waterSplit(c, yw, x0, x1, t, draw){
  const wave = (x) => yw + 0.008 * Math.sin(x * 16 + t * 2.2);
  for (const up of [true, false]){
    c.save(); c.beginPath();
    if (up){ c.moveTo(x0, -2); c.lineTo(x1, -2); } else { c.moveTo(x0, 2); c.lineTo(x1, 2); }
    for (let x = x1; x >= x0 - 1e-6; x -= 0.02) c.lineTo(x, wave(x));
    c.closePath(); c.clip(); if (!up) c.globalAlpha *= 0.62; draw(); c.restore();
  }
  c.strokeStyle = alpha('earth.snow', 0.92); c.lineWidth = LW * 1.1; c.lineCap = 'round'; c.beginPath();
  for (let x = x0; x <= x1 + 1e-6; x += 0.02){ const y = wave(x) + 0.004; x === x0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
}
function bubbles(c, x, y, rise, t, n = 3){
  for (let k = 0; k < n; k++){
    const q = (t * 0.45 + k / n) % 1, bx = x + Math.sin(t * 2 + k * 2) * 0.012 * (k + 1) + k * 0.012, by = y - q * rise, r = 0.015 + 0.01 * ((k * 5) % 3) / 2;
    c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fillStyle = alpha('earth.snow', 0.5 * Math.min(1, (1 - q) * 3)); c.fill();
    c.strokeStyle = alpha('earth.snow', 0.95 * Math.min(1, (1 - q) * 3)); c.lineWidth = LW * 0.7; c.stroke();
  }
}
function begin(c, x, y, s, t, pose){ c.save(); c.translate(x, y + Math.sin(t * 1.7) * s * 0.008); const w = pose * 0.07 * Math.sin(t * 26); c.scale(s * (1 + w), s * (1 - w)); c.rotate(Math.sin(t * 1.1) * 0.02); }

/* the shared long croc. It draws, in order: ripples, the water cut, the tail+body chain, scutes, legs, the head with its real snout, eyes, mouth.
   o: { yw, amp (tail wag), lid, eyeLook, mouth:'smile'|'cheeky'|'happy', belly (pale tummy up), splash, behind(pts), onBody(pts, rad), onHead(), tilt, hx } */
function crocWhole(c, t, pose, o = {}){
  const yw = o.yw ?? 0.07, N = 26, hx = o.hx ?? 0.37, amp = o.amp ?? 1, pts = [];
  for (let k = 0; k < N; k++){ const u = k / (N - 1); pts.push({ u, x: 0.3 - u * 0.95, y: Math.sin(u * 6 - t * 4) * (0.01 + 0.075 * u * u) * amp }); }
  const rad = (u) => 0.012 + 0.108 * Math.pow(1 - u * 0.93, 0.95) * (u < 0.1 ? 0.92 : 1);
  ripples(c, -0.1, 0.07, 0.62, 0.17, t);
  waterSplit(c, yw, -0.86, 0.9, t, () => {
    c.save(); if (o.tilt){ c.translate(0.05, yw); c.rotate(o.tilt); c.translate(-0.05, -yw); }
    if (o.behind) o.behind(pts, rad);
    /* far legs, tucked behind */
    for (const [u, ph] of [[0.15, 0], [0.42, 2]]){ const p = pts[Math.round(u * (N - 1))], sw = Math.sin(t * 5 + ph) * 0.025; shaded(c, p.x - 0.03 + sw, p.y - rad(u) * 0.55, 0.05, 0.04, GS(), { rot: 0.3, shine: false, sa: 0 }); }
    /* the scutes: round bumps along the back, behind the body so they peek out */
    for (let k = 1; k < N - 4; k += 2){ const p = pts[k], r = rad(p.u); blob(c, p.x, p.y - r * 0.92, 0.03 * (1 - p.u * 0.5), 0.032 * (1 - p.u * 0.5), GS(), 0, LW); }
    /* the body: ink chain first, then green, so it is one clean shape */
    for (const p of pts){ c.beginPath(); c.arc(p.x, p.y, rad(p.u) + LW * 0.9, 0, TAU); c.fillStyle = INK(); c.fill(); }
    for (const p of pts){ c.beginPath(); c.arc(p.x, p.y, rad(p.u), 0, TAU); c.fillStyle = G(); c.fill(); }
    if (o.belly){ for (const p of pts.slice(0, N - 6)){ c.beginPath(); c.arc(p.x, p.y - rad(p.u) * 0.12, rad(p.u) * 0.72, 0, TAU); c.fillStyle = color('meadow.haze'); c.fill(); } }
    else { for (const p of pts){ c.beginPath(); c.arc(p.x + 0.004, p.y + rad(p.u) * 0.42, rad(p.u) * 0.6, 0, TAU); c.fillStyle = alpha('shade.shadow', 0.06); c.fill(); }
      for (let k = 1; k < N - 5; k++){ const p = pts[k]; ell(c, p.x, p.y - rad(p.u) * 0.55, 0.05 * (1 - p.u * 0.5), 0.013); c.fillStyle = alpha('earth.snow', 0.26); c.fill(); } }
    /* near legs, paddling, with round toes */
    for (const [u, ph] of [[0.17, 1], [0.44, 3]]){
      const p = pts[Math.round(u * (N - 1))], sw = Math.sin(t * 5 + ph) * 0.03, r = rad(u), lx = p.x + sw, ly = p.y + r * 0.8;
      shaded(c, lx, ly, 0.055, 0.05, G(), { rot: 0.4, shine: false });
      c.fillStyle = GL(); for (const f of [-1, 0, 1]){ c.beginPath(); c.arc(lx + 0.04 + f * 0.001 + (f * 0.002), ly + f * 0.027 + 0.02, 0.013, 0, TAU); c.fill(); }
    }
    if (o.onBody) o.onBody(pts, rad);
    /* ---- the head: skull + a long rounded snout, outlined as one shape ---- */
    c.save(); c.translate(hx, 0); if (o.headRot) c.rotate(o.headRot);
    const snout = () => { c.beginPath(); c.moveTo(0.0, -0.075); c.lineTo(0.25, -0.066); c.quadraticCurveTo(0.35, -0.06, 0.35, 0.005); c.quadraticCurveTo(0.35, 0.075, 0.25, 0.082); c.lineTo(0.0, 0.115); c.closePath(); };
    snout(); c.fillStyle = INK(); c.fill(); c.lineWidth = LW * 2.2; c.strokeStyle = INK(); c.lineJoin = 'round'; c.stroke();
    ell(c, 0, 0.0, 0.165 + LW, 0.13 + LW); c.fillStyle = INK(); c.fill();
    snout(); c.fillStyle = G(); c.fill(); ell(c, 0, 0, 0.165, 0.13); c.fillStyle = G(); c.fill();
    /* the pale lower jaw and a soft shade */
    c.save(); snout(); c.clip(); c.fillStyle = GL(); ell(c, 0.2, 0.1, 0.22, 0.062); c.fill(); c.fillStyle = alpha('earth.snow', 0.28); ell(c, 0.19, -0.057, 0.12, 0.012); c.fill(); c.restore();
    c.save(); ell(c, 0, 0, 0.165, 0.13); c.clip(); c.fillStyle = alpha('shade.shadow', 0.12); ell(c, 0.05, 0.11, 0.2, 0.08); c.fill(); c.restore();
    /* nostril bump at the very tip, a croc giveaway */
    /* (a green ridge with two small ink slits, so it never reads as a third eye) */
    c.beginPath(); c.moveTo(0.27, -0.064); c.quadraticCurveTo(0.305, -0.096, 0.34, -0.05); c.fillStyle = G(); c.fill(); c.strokeStyle = INK(); c.lineWidth = LW * 1.3; c.lineCap = 'round'; c.stroke();
    c.fillStyle = INK(); for (const nx of [0.297, 0.322]){ c.save(); c.translate(nx, -0.068); c.rotate(-0.5); ell(c, 0, 0, 0.0095, 0.005); c.fill(); c.restore(); }
    /* the mouth: a long smile line along the snout with a cheek curl, NO teeth */
    const m = o.mouth || 'smile', lift = m === 'cheeky' ? 0.045 : m === 'happy' ? 0.055 : 0.03;
    c.strokeStyle = INK(); c.lineWidth = LW * 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.335, 0.03); c.quadraticCurveTo(0.2, 0.058 + pose * 0.01, 0.075, 0.052); c.quadraticCurveTo(0.03, 0.045, 0.0, 0.052 - lift); c.stroke();
    if (m === 'cheeky'){ c.beginPath(); c.moveTo(0.0, 0.052 - lift); c.lineTo(-0.012, 0.052 - lift - 0.012); c.stroke(); }
    if (m === 'cheeky'){ /* tongue poking out of the corner */
      c.beginPath(); c.moveTo(0.19, 0.056); c.quadraticCurveTo(0.19, 0.115, 0.235, 0.105); c.quadraticCurveTo(0.255, 0.075, 0.245, 0.052); c.closePath(); c.fillStyle = color('touch.bubblegum'); c.fill(); edge(c, LW * 0.8);
      c.beginPath(); c.moveTo(0.218, 0.062); c.lineTo(0.218, 0.092); c.strokeStyle = alpha('touch.cherry', 0.55); c.lineWidth = LW * 0.6; c.stroke();
    }
    c.fillStyle = alpha('touch.bubblegum', 0.42); ell(c, 0.065, 0.085, 0.035, 0.022); c.fill();
    /* eye bumps on top of the skull: a far one (smaller) and a near one */
    const ly = o.eyeLook ?? 0.3;
    const dome = (x, y, r) => { shaded(c, x, y, r * 1.2, r * 1.15, G(), { shine: false }); eye(c, x, y + r * 0.04, r * 0.88, { lx: 0.7, ly, lid: o.lid || 0, wink: 0 }); };
    if (o.eyeDraw) o.eyeDraw(dome); else { /* the far eye peeks up just ahead (to the right); the near, bigger one sits back and in front */ dome(0.04, -0.118, 0.056); dome(-0.06, -0.106, 0.072); }
    if (o.onHead) o.onHead();
    c.restore();
    c.restore();
  });
  if (o.after) o.after();
}

/* a wake of two white lines trailing from the snout, and a few bubbles */
function wake(c, t){
  c.strokeStyle = alpha('earth.snow', 0.8); c.lineWidth = LW; c.lineCap = 'round';
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(0.74, d * 0.02 + 0.07); c.quadraticCurveTo(0.68, d * 0.12 + 0.08, 0.5, d * 0.17 + 0.1); c.stroke(); }
}

/* Croc E: today's croc, redrawn solid and smaller: the party hat, a proper long snout and a cheeky grin with the tongue poking out. */
export function crocE(c, x, y, s, { t = 0, pose = 0 } = {}){
  begin(c, x, y, s, t, pose);
  crocWhole(c, t, pose, { mouth: 'cheeky', onHead(){
    c.save(); c.translate(-0.005, -0.2); c.rotate(-0.16 + Math.sin(t * 2) * 0.03);
    c.beginPath(); c.moveTo(-0.055, 0.03); c.lineTo(0.0, -0.13); c.lineTo(0.055, 0.03); c.closePath(); c.fillStyle = color('thing.teal'); c.fill(); edge(c, LW);
    c.save(); c.clip(); c.fillStyle = color('touch.sunflower'); for (const yy of [-0.085, -0.035]){ c.beginPath(); c.moveTo(-0.08, yy + 0.02); c.lineTo(0.08, yy - 0.02); c.lineTo(0.08, yy + 0.0); c.lineTo(-0.08, yy + 0.04); c.closePath(); c.fill(); } c.restore();
    c.beginPath(); c.moveTo(-0.055, 0.03); c.lineTo(0.0, -0.13); c.lineTo(0.055, 0.03); c.closePath(); edge(c, LW);
    blob(c, 0, -0.135, 0.02, 0.02, SNOW(), 0, LW * 0.8);
    ell(c, 0, 0.03, 0.058, 0.016); c.fillStyle = color('touch.sunflower'); c.fill(); edge(c, LW * 0.8);
    c.restore();
  } });
  bubbles(c, 0.8, 0.03, 0.2, t, 2);
  wake(c, t);
  c.restore();
}
