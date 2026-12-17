/* The bear cub that pops up from behind cover (Bop the Bears, 2026-12-17: the owner picked look B, "Autumn stumps", from three mock-ups and
   swapped the code-drawn hedgehog for the painted bear cub; mock-ups in the project files, orlis/hedgehog-hollow/new-looks/).
   The bear is the shared painted bear: 'bear-awake' (eyes open) and 'bear-peek' (a wink), the same pictures Sleepy Bear draws. In the kit so
   the game's cover can draw it too (0151).

   popBear(c, x, top, s, o)   x its middle, top the top of its ears, s its size (the picture is BEAR_TALL * s tall; its face is FACE_AT * s
                               below the top).
     o.mood    'up' | 'peek' | 'giggle' | 'dizzy'   (peek and giggle wink; dizzy tilts and squashes a little)
     o.gold    true: the golden bear (tinted gold, with a crown)
     o.squash  0..1 a squash for the bop
   bearCrown(c, x, top, s)    the golden bear's crown, sitting on its head.
   Returns false when the bear's pictures aren't here (then a plain code bear is drawn, so the game still plays). */
import { color, alpha } from '../games/assets/palette.js';
import { aiOn, drawPic, drawTinted } from './art-slots.js';

const TAU = Math.PI * 2;
export const BEAR_TALL = 1.45;    /* the picture's height, as a share of s */
export const FACE_AT = 0.36;      /* the middle of its face below the top of its ears, as a share of s */

export function bearCrown(c, x, top, s){
  c.save(); c.translate(x, top + s * 0.02);
  c.beginPath(); c.moveTo(-0.16 * s, 0); c.lineTo(-0.18 * s, -0.16 * s); c.lineTo(-0.08 * s, -0.07 * s); c.lineTo(0, -0.2 * s);
  c.lineTo(0.08 * s, -0.07 * s); c.lineTo(0.18 * s, -0.16 * s); c.lineTo(0.16 * s, 0); c.closePath();
  c.fillStyle = color('ui.gold'); c.fill(); c.strokeStyle = color('shade.ink'); c.lineWidth = 0.014 * s; c.lineJoin = 'round'; c.stroke();
  for (const [dx, col] of [[-0.09, 'touch.cherry'], [0, 'touch.lagoon'], [0.09, 'touch.cherry']]){ c.fillStyle = color(col); c.beginPath(); c.arc(dx * s, -0.045 * s, 0.025 * s, 0, TAU); c.fill(); }
  c.restore();
}

function codeBear(c, s, gold){
  const fur = gold ? color('ui.gold') : color('fur.brown'), light = color('earth.peach');
  c.fillStyle = fur;
  for (const sx of [-1, 1]){ c.beginPath(); c.arc(sx * 0.3 * s, 0.12 * s, 0.11 * s, 0, TAU); c.fill(); }
  c.beginPath(); c.ellipse(0, 0.38 * s, 0.38 * s, 0.33 * s, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(0, 1.0 * s, 0.42 * s, 0.45 * s, 0, 0, TAU); c.fill();
  c.fillStyle = light; c.beginPath(); c.ellipse(0, 0.48 * s, 0.14 * s, 0.1 * s, 0, 0, TAU); c.fill();
  c.fillStyle = color('shade.ink'); for (const sx of [-1, 1]){ c.beginPath(); c.arc(sx * 0.12 * s, 0.32 * s, 0.03 * s, 0, TAU); c.fill(); }
}

export function popBear(c, x, top, s, { mood = 'up', gold = false, squash = 0 } = {}){
  const id = mood === 'peek' || mood === 'giggle' ? 'bear-peek' : 'bear-awake';
  const h = s * BEAR_TALL, sq = squash * 0.12 + (mood === 'dizzy' ? 0.06 : 0), rot = mood === 'dizzy' ? 0.12 : mood === 'giggle' ? -0.08 : 0;
  c.save();
  if (!aiOn(id)){
    c.translate(x, top); c.rotate(rot); c.scale(1 + sq, 1 - sq); codeBear(c, s, gold); c.restore();
    if (gold) bearCrown(c, x, top, s);
    return false;
  }
  /* turned and squashed about its face, so the face stays where a hand bops it */
  c.translate(x, top + s * FACE_AT); c.rotate(rot); c.scale(1 + sq, 1 - sq); c.translate(0, -s * FACE_AT);
  if (gold) drawTinted(c, id, color('ui.gold'), 0, h / 2, h); else drawPic(c, id, 0, h / 2, h);
  c.restore();
  if (gold) bearCrown(c, x, top, s);
  return true;
}

/* a soft sparkle ring for the golden bear while it is up (drawn behind it) */
export function goldGlow(c, x, top, s, t){
  const cy = top + s * 0.55, r = s * (0.85 + 0.05 * Math.sin(t * 5));
  const g = c.createRadialGradient ? c.createRadialGradient(x, cy, s * 0.2, x, cy, r) : null;
  if (!g) return;
  g.addColorStop(0, alpha('ui.gold', 0.45)); g.addColorStop(1, alpha('ui.gold', 0));
  c.fillStyle = g; c.fillRect(x - r, cy - r, r * 2, r * 2);
}
