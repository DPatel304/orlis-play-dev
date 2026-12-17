/* Things kids touch pop against the calm scenes (the owner, 2026-12-14: "Things kids touch: yes"). A piece a child catches, hits or
   aims at gets a soft warm glow behind it and a soft shadow under it, and its painted colours are a little richer. Scenery never pops:
   the calm backgrounds stay calm, so the things to touch are the brightest things on the screen.

     popBehind(c, x, y, h, w)       the glow and the shadow for a piece centred on (x, y), h tall and w wide (draw the piece after it)
     drawPop(c, id, x, y, h, o)     a painted piece (an art slot) with its glow, shadow and richer colours; o as drawPic's, plus
                                    { back: false } to leave out the glow and shadow. Returns false when the picture isn't here.

   The glow and the shadow are baked once (draw-cache sprites) and laid down scaled; the richer picture is made once per slot. Palette
   names only (sky.sun for the glow, shade.shadow for the shadow). */
import { alpha } from '../games/assets/palette.js';
import { sprite } from './draw-cache.js';
import { pic } from './art-slots.js';
import { drawLog } from './draw-log.js';

const S = 128;
const glowSprite = () => sprite('pop|glow', S, S, (g) => {
  const r = S / 2, gr = g.createRadialGradient(r, r, r * 0.22, r, r, r);
  gr.addColorStop(0, alpha('sky.sun', 0.85)); gr.addColorStop(0.55, alpha('sky.sun', 0.35)); gr.addColorStop(1, alpha('sky.sun', 0));
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
});
const shadowSprite = () => sprite('pop|shadow', S, S / 4, (g) => {
  const gr = g.createRadialGradient(S / 2, S / 8, 0, S / 2, S / 8, S / 2);
  gr.addColorStop(0, alpha('shade.shadow', 0.3)); gr.addColorStop(0.6, alpha('shade.shadow', 0.14)); gr.addColorStop(1, alpha('shade.shadow', 0));
  g.save(); g.scale(1, 0.25); g.translate(0, S * 0.25); g.fillStyle = gr; g.fillRect(0, -S * 0.25, S, S); g.restore();
});

/* the glow behind and the shadow under a piece centred on (x, y), h tall, w wide; o.alpha fades both */
export function popBehind(c, x, y, h, w = h, o = {}){
  const glow = glowSprite(), shadow = shadowSprite();
  if (!glow && !shadow) return false;
  c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha;
  const R = Math.max(w, h) * 0.85;
  if (glow) c.drawImage(glow, x - R, y - R, R * 2, R * 2);
  if (shadow){ const sw = w * 0.85; c.drawImage(shadow, x - sw / 2, y + h * 0.48, sw, h * 0.16); }
  c.restore();
  return true;
}

/* the painted picture with its colours a little richer, made once per slot (the picture itself where the canvas has no filters) */
const rich = new Map();
function richer(id){
  const im = pic(id); if (!im) return null;
  const k = rich.get(id); if (k && k.src === im) return k.cv;
  if (typeof document === 'undefined') return im;
  const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
  const g = cv.getContext && cv.getContext('2d'); if (!g || !('filter' in g)) return im;
  g.filter = 'saturate(1.3) contrast(1.06)'; g.drawImage(im, 0, 0);
  rich.set(id, { src: im, cv });
  return cv;
}

/* a painted piece that pops: centred on (x, y), h tall; o: drawPic's { rot, flip, sx, sy, alpha, w } and { back: false } */
export function drawPop(c, id, x, y, h, o = {}){
  const im = richer(id); if (!im) return false;
  const w = o.w || h * im.width / im.height;
  if (o.back !== false) popBehind(c, x, y, h * (o.sy || 1), w * Math.abs(o.sx || 1), o);
  if (drawLog.on) drawLog.piece(c, id, x, y, w, h, o, 'touch');
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
  if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.drawImage(im, -w / 2, -h / 2, w, h);
  c.restore();
  return true;
}
