/* Last Known Position - little things drawn many times over (grass, pebbles, flowers, stones): each kind is painted once for each
   size it comes in and then laid down as a picture, one drawing call a thing where its shapes took up to nine; and nothing is drawn
   that the camera doesn't show. */
import { sprite } from '../../../kit/index.js';

const STEP = Math.log(1.25), ALL = { x0: -Infinity, y0: -Infinity, x1: Infinity, y1: Infinity, zoom: 1 };
let cam = ALL;
/* Where c is looking now: what part of the world it shows, and how close up (the opening films a corner of the ground, large). Once a frame, before the stamps. */
export function look(c){
  const m = c.getTransform?.(), i = m?.inverse?.(); if (!i || !c.canvas) { cam = ALL; return; }
  const at = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => { const x = u * c.canvas.width, y = v * c.canvas.height; return [i.a * x + i.c * y + i.e, i.b * x + i.d * y + i.f]; }), xs = at.map(p => p[0]), ys = at.map(p => p[1]);
  cam = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), zoom: Math.hypot(m.a, m.b) };
}
/* is any of a thing reaching r from (x, y) in view? */
export const inView = (x, y, r) => x + r > cam.x0 && x - r < cam.x1 && y + r > cam.y0 && y - r < cam.y1;

/* The thing at (x, y), s pixels big. key: whatever else makes it look different; box: how far it reaches left, up, right and down of
   (x, y), in its own size; paint(g, s) draws it at (0, 0), s pixels big. */
export function stamp(c, key, x, y, s, [l, u, r, d], paint){
  if (!inView(x, y, Math.max(l, u, r, d) * s)) return;
  /* (painted a little bigger than it's shown, never smaller, so it stays sharp) */
  const size = Math.ceil(Math.log(s * cam.zoom) / STEP), big = Math.exp(size * STEP), k = s / big, ox = l * big + 1, oy = u * big + 1;
  const im = sprite('lkp-' + key + '|' + size, ox + r * big + 1, oy + d * big + 1, (g) => { g.translate(ox, oy); paint(g, big); });
  if (im) c.drawImage(im, x - ox * k, y - oy * k, im.width * k, im.height * k);
  else { c.save(); c.translate(x, y); paint(c, s); c.restore(); }
}

/* n dots of one colour, filled at once: at(i) gives each one's [x, y, r]. */
export function dots(c, col, n, at){
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n; i++){ const [x, y, r] = at(i), q = Math.max(0.1, r); c.moveTo(x + q, y); c.arc(x, y, q, 0, 6.2832); }
  c.fill();
}
