/* The little theatre Pip's Way Home is played in (the owner's pick, 2026-12-22): the stage and its curtains, the paper puppets, and the places painted
   behind them. Everything on the stage is in STAGE units: SW wide (stageWide()) and 1080 high, seen at VIEW of the screen's size through the opening.

   A puppet is a character drawn once with a white paper edge and kept as a picture for each pose and face, so a frame only lays pictures down. */
import { color, alpha, tone, newCanvas, snowPine, clamp } from '../../../kit/index.js';
import * as A from './art.js';

const VIEW = 0.8, TOP = 60, SIDE = 0.13;     /* the opening: its scale, its top, and each curtain's share of the width when open */
export const LIP = 924;                      /* the front edge of the stage, on the screen */
export const FEET = 900;                     /* where the puppets stand (stage units) */
export const stageWide = (LW) => LW * (1 - 2 * SIDE) / VIEW;
/* a stage point on the screen (logical units) */
export const onScreen = (LW, x, y) => [LW * SIDE + x * VIEW, TOP + y * VIEW];
export const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

/* ---------- pictures made once ---------- */
let kept = new Map(), sharp = 0;
/* once a frame: how many canvas pixels one unit is; a new size starts the pictures again */
function sharpness(c){ const m = c.getTransform ? c.getTransform() : null, px = m && m.a > 0 ? m.a : 1; if (px !== sharp){ kept = new Map(); sharp = px; } }
/* the picture for `key`, w x h units; null where there is no canvas (the tests' Node) */
function picture(key, w, h, paint){
  const id = key + (A.iceOn() ? '' : ':plain');
  if (!kept.has(id)){ const cv = newCanvas(w * sharp, h * sharp); if (!cv) return null; const g = cv.getContext('2d'); g.scale(sharp, sharp); paint(g, cv, sharp); kept.set(id, cv); }
  return kept.get(id);
}
/* between acts (the curtains are shut): let the last act's puppets go, so they never pile up in memory */
export function strike(){ for (const k of kept.keys()) if (!k.startsWith('curtain')) kept.delete(k); }
function lay(c, key, x, y, w, h, paint){
  const cv = picture(key, w, h, paint);
  if (cv) c.drawImage(cv, x, y, w, h); else { c.save(); c.translate(x, y); paint(c); c.restore(); }
}

/* ---------- the puppets ---------- */
const WHO = {
  pip: A.pip, mum: A.penguin, hare: A.hare, walrus: A.walrus, whale: A.whale, snowman: A.snowman, seal: A.seal, sled: (x, y, s) => A.sled(x, y, s / 150),
  floe: (x, y, s) => A.iceSheet(x - s * 0.6, x + s * 0.6, y - s * 0.02, 46)
};
const EDGE = 8;
/* one puppet: p { who, x, y (up from the floor), s (size), pose, face, dir, tilt, squash (0..1), rise (0..1: how much of it shows above `base`), spout, hat, sneeze } */
export function puppet(c, p, base){
  const s = p.s, hw = s * 1.45, up = s * 1.55, down = s * 0.45, o = { pose: p.pose, face: p.face, spout: p.spout, hat: p.hat, sneeze: p.sneeze };
  if (p.rise <= 0) return;
  const draw = (g) => { A.begin(g, hw * 2); WHO[p.who](hw, up, s, o); };
  const paint = (g, cv, px) => {
    if (!cv){ draw(g); return; }
    draw(g);
    const edge = newCanvas(cv.width, cv.height), e = edge.getContext('2d');      /* the white paper edge: the drawing's shape in white, laid all round */
    e.drawImage(cv, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = color('earth.snow'); e.fillRect(0, 0, cv.width, cv.height);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over';
    for (let i = 0; i < 20; i++) g.drawImage(edge, Math.cos(i / 20 * Math.PI * 2) * EDGE * px, Math.sin(i / 20 * Math.PI * 2) * EDGE * px);
    g.restore();
  };
  c.save();
  if (p.rise < 1){ c.beginPath(); c.rect(p.x - hw, base - up - 200, hw * 2, up + 200); c.clip(); }
  c.translate(p.x, base - (p.y || 0) + (1 - (p.rise ?? 1)) * up); c.rotate(p.tilt || 0); c.scale((p.dir || 1) * (1 + (p.squash || 0) * 0.15), 1 - (p.squash || 0) * 0.45);
  lay(c, [p.who, Math.round(s), ...Object.values(o)].join('|'), -hw, -up, hw * 2, up + down, paint);
  c.restore();
}

/* ---------- the places ---------- */
/* a row of paper waves, rocking from side to side */
export function waves(c, SW, y, t, col, dir = 1){
  const n = 9, w = SW / (n - 1), off = Math.sin(t * 0.9) * w * 0.3 * dir - w;
  c.beginPath(); c.moveTo(off, 1080); c.lineTo(off, y);
  for (let i = 0; i <= n + 1; i++) c.quadraticCurveTo(off + (i + 0.5) * w, y + 46, off + (i + 1) * w, y);
  c.lineTo(off + (n + 2) * w, 1080); c.closePath();
  c.fillStyle = color(col); c.fill(); c.strokeStyle = color('earth.snow'); c.lineWidth = 9; c.lineJoin = 'round'; c.stroke();
}
/* a big paper wave to jump over, curling to the left; (x, y) the middle of its foot */
export function bigWave(c, x, y){
  c.beginPath(); c.moveTo(x - 170, y); c.quadraticCurveTo(x - 60, y - 20, x - 40, y - 100); c.quadraticCurveTo(x - 90, y - 130, x - 110, y - 80); c.quadraticCurveTo(x - 110, y - 190, x + 10, y - 170); c.quadraticCurveTo(x + 90, y - 130, x + 190, y); c.closePath();
  c.fillStyle = color('sea.far'); c.fill(); c.strokeStyle = color('earth.snow'); c.lineWidth = 9; c.lineJoin = 'round'; c.stroke();
}
/* the land behind an act: 'sea', 'snow' or 'night'; scroll: how far the show has travelled (the sled ride); lights: the northern lights, 0..1; pines: trees at the back */
export function place(c, SW, kind, t, { scroll = 0, lights = 1, pines = true } = {}){
  A.begin(c, SW);
  A.polarSky(t, { night: kind === 'night', lights });
  A.farIce(kind === 'sea' ? 560 : 540, { sea: kind === 'sea', night: kind === 'night' });
  if (kind === 'sea'){ waves(c, SW, 660, t, 'sea.sunlit', -1); return; }
  if (kind === 'night'){ const g = c.createLinearGradient(0, 600, 0, 940); g.addColorStop(0, color('sky.mid')); g.addColorStop(1, color('sky.low')); c.fillStyle = g; c.beginPath(); c.moveTo(0, 640); c.quadraticCurveTo(SW * 0.6, 560, SW, 600); c.lineTo(SW, 1080); c.lineTo(0, 1080); c.fill(); }
  else A.snowGround(610);
  const span = SW + 500;                    /* pines at the back, going by when the sled runs */
  if (pines) for (const [u, y, k] of [[0.02, 690, 0.9], [0.16, 660, 0.6], [0.72, 665, 0.7], [0.93, 700, 1]]) snowPine(c, (((u * span - scroll * 0.6) % span) + span) % span - 200, y, k);
}
export function snowfall(c, SW, t, a = 1){
  const r = A.rnd(6); c.fillStyle = alpha('earth.snow', 0.9 * a);
  for (let i = 0; i < 46; i++){ const x = r() * SW, v = 60 + r() * 70, y = (r() * 960 + t * v) % 960; c.beginPath(); c.arc(x + Math.sin(t + i) * 24, y, 4 + r() * 5, 0, Math.PI * 2); c.fill(); }
}

/* ---------- the theatre ---------- */
/* draw(SW) paints the show, in stage units, through the opening */
export function stage(c, LW, draw){
  sharpness(c);
  const x0 = LW * SIDE - 10, SW = stageWide(LW);
  c.fillStyle = color('shade.shadow'); c.fillRect(0, 0, LW, 1080);
  c.save(); c.beginPath(); c.rect(x0, TOP, LW - 2 * x0, LIP - TOP); c.clip();
  c.translate(LW * SIDE, TOP); c.scale(VIEW, VIEW); draw(SW); c.restore();
}
/* the wooden boards the puppets stand on, under everything on the stage */
export function boards(c, SW){
  c.fillStyle = color('room.wood'); c.fillRect(-20, 930, SW + 40, 160); c.strokeStyle = color('room.woodDark'); c.lineWidth = 4;
  for (let x = -60; x <= SW + 60; x += 130){ c.beginPath(); c.moveTo(SW / 2 + (x - SW / 2) * 0.94, 930); c.lineTo(x, 1090); c.stroke(); }
}
const CLOTH = 'thing.scarlet', FOLDS = 10;
/* the curtains, open 0 (shut) .. 1 (drawn back; the cloth gathers), the frill along the top and the dark in front of the stage */
export function curtains(c, LW, open){
  const full = LW / 2 + 12, w = full + (LW * SIDE - full) * smooth(open), dark = tone(color(CLOTH), 'shade'), h = LIP + 6;
  const cloth = (g) => { for (let i = 0; i < FOLDS; i++){ const x = i * full / FOLDS, fw = full / FOLDS + 1, gr = g.createLinearGradient(x, 0, x + fw, 0); gr.addColorStop(0, dark); gr.addColorStop(0.45, color(CLOTH)); gr.addColorStop(1, dark); g.fillStyle = gr; g.fillRect(x, 0, fw, h); }
    g.fillStyle = color('ui.gold'); g.fillRect(0, h - 26, full, 10); };
  for (const d of [0, 1]){ c.save(); if (d){ c.translate(LW, 0); c.scale(-1, 1); } c.scale(w / full, 1); lay(c, 'curtain:cloth:' + Math.round(LW), 0, 0, full, h, cloth); c.restore(); }
  c.fillStyle = color('shade.shadow'); c.fillRect(0, LIP, LW, 1080 - LIP);
  lay(c, 'curtain:frill:' + Math.round(LW), 0, 0, LW, 150, (g) => {
    const n = 12, sw = LW / n;
    for (let i = 0; i < n; i++){ const x = i * sw, gr = g.createLinearGradient(0, 0, 0, 130); gr.addColorStop(0, dark); gr.addColorStop(1, color(CLOTH));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + sw, 0); g.lineTo(x + sw, 64); g.quadraticCurveTo(x + sw / 2, 150, x, 64); g.closePath(); g.fill();
      g.strokeStyle = color('ui.gold'); g.lineWidth = 8; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + sw / 2, 150, x + sw, 64); g.stroke(); }
  });
}
