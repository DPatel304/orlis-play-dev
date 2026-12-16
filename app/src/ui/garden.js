/* THE GARDEN PIECES (kit2d, shared; first used by Garden Grow, 2026-12-14). The flowers are the shared painted pieces in src/art/pilot/ (flower-sprout, flower-bud, flower-open: painted
   in 2D first, 0158; their grey parts are recoloured into the object colours by drawRecoloured), with a code flower as the fallback (the Node
   tests, ?art=code, or a picture not loaded yet). The cloud is the base cloud; the rain and petals are code (effects, like every game's). */
import { color, alpha } from '../games/assets/palette.js';
import { aiOn, drawPic, drawRecoloured } from './art-slots.js';

export const FLOWER_SLOTS = ['flower-sprout', 'flower-bud', 'flower-open'];
/* a stage's height, as a share of the flower's full height */
export const STAGE_H = [0.46, 0.8, 1];

/* a flower standing with its foot at (x, y), h pixels tall when open. stage 0 sprout, 1 bud, 2 open; col a palette name (the petals and bud);
   o: { pop (0..1, the little grow-bounce after a stage change), sway (radians), glow (0..1, the golden shine), turn (-1..1, facing the sun) } */
export function flower(c, x, y, stage, h, col, o = {}){
  const k = 1 + (o.pop || 0) * 0.22, sh = h * STAGE_H[stage] * k, sway = o.sway || 0;
  c.save(); c.translate(x, y); c.rotate(sway);
  if (o.glow > 0 && stage === 2){
    c.fillStyle = alpha('touch.sunflower', 0.3 * o.glow); c.beginPath(); c.arc(0, -sh * 0.8, sh * 0.26, 0, Math.PI * 2); c.fill();
  }
  const id = FLOWER_SLOTS[stage];
  const drawn = aiOn(id) && drawRecoloured(c, id, color(col), 0, -sh / 2, sh) !== false;
  if (!drawn) codeFlower(c, stage, sh, col, o.turn || 0);
  c.restore();
}

/* the code flower (the layout the paintings started from): a stem, two leaves, then a bud or six round petals round a yellow middle */
export function codeFlower(c, stage, h, col, turn = 0){
  const top = -h * (stage === 0 ? 0.5 : 0.66), tx = turn * h * 0.06;
  c.lineCap = 'round'; c.strokeStyle = color('meadow.leaf'); c.lineWidth = Math.max(3, h * 0.06);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0, top * 0.5, tx, top); c.stroke();
  c.fillStyle = color('meadow.grass');
  const ly = stage === 0 ? top : -h * 0.3, lw = stage === 0 ? h * 0.24 : h * 0.15;
  for (const s of [-1, 1]){ c.beginPath(); c.ellipse(s * lw * 0.9, ly, lw, lw * 0.4, s * -0.45, 0, Math.PI * 2); c.fill(); }
  if (stage === 1){
    c.fillStyle = color(col); c.beginPath(); c.ellipse(tx, top - h * 0.1, h * 0.11, h * 0.16, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = color('meadow.grass'); c.beginPath(); c.ellipse(tx, top, h * 0.12, h * 0.06, 0, 0, Math.PI); c.fill();
  } else if (stage === 2){
    const r = h * 0.15, cy = top - r * 0.6;
    c.fillStyle = color(col);
    for (let k = 0; k < 6; k++){ const a = k / 6 * Math.PI * 2; c.beginPath(); c.arc(tx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.74, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = color('touch.sunflower'); c.beginPath(); c.arc(tx, cy, r * 0.62, 0, Math.PI * 2); c.fill();
    c.fillStyle = alpha('earth.snow', 0.5); c.beginPath(); c.arc(tx - r * 0.2, cy - r * 0.2, r * 0.2, 0, Math.PI * 2); c.fill();
  }
}

/* a raindrop (s: its half-width, px), blue, or gold in the finale */
export function drop(c, x, y, s, gold){
  c.fillStyle = gold ? alpha('touch.sunflower', 0.95) : alpha('touch.lagoon', 0.85);
  c.beginPath(); c.moveTo(x, y - s * 1.6); c.quadraticCurveTo(x + s, y - s * 0.2, x, y + s * 0.6); c.quadraticCurveTo(x - s, y - s * 0.2, x, y - s * 1.6); c.fill();
}
/* a little splash ring where rain lands on a flower */
export function splash(c, x, y, r, a){
  c.strokeStyle = alpha('touch.lagoon', 0.6 * a); c.lineWidth = Math.max(2, r * 0.18);
  c.beginPath(); c.ellipse(x, y, r, r * 0.35, 0, 0, Math.PI * 2); c.stroke();
}
/* a child's rain cloud: the base cloud (a code cloud before it loads), its underside tinted grey-blue the more it rains, a soft ring of the
   child's colour under it so each child finds their own */
export function rainCloud(c, x, y, w, rain, col){
  const h = w * 0.55;
  /* (stronger and wider since the playtest, 2026-12-16: on a pale sky a child could not tell which cloud was theirs) */
  c.fillStyle = alpha(col, 0.5 + 0.3 * rain); c.beginPath(); c.ellipse(x, y + h * 0.38, w * 0.44, h * 0.14, 0, 0, Math.PI * 2); c.fill();
  if (!(aiOn('cloud-puffy') && drawPic(c, 'cloud-puffy', x, y, h) !== false)){
    c.fillStyle = color('earth.snow');
    for (const [dx, dy, r] of [[-0.28, 0.06, 0.2], [0, -0.06, 0.28], [0.28, 0.06, 0.2]]){ c.beginPath(); c.arc(x + dx * w, y + dy * w, r * w * 0.6, 0, Math.PI * 2); c.fill(); }
  }
  if (rain > 0.05){ c.fillStyle = alpha('sky.high', 0.35 * rain); c.beginPath(); c.ellipse(x, y + h * 0.18, w * 0.38, h * 0.16, 0, 0, Math.PI * 2); c.fill(); }
}
/* a petal blowing in the breeze */
export function petal(c, x, y, s, col, rot){
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = color(col); c.beginPath(); c.ellipse(0, 0, s, s * 0.55, 0, 0, Math.PI * 2); c.fill(); c.restore();
}
