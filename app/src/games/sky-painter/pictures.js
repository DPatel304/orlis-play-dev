/* Sky Painter's twenty pictures: what hides under the cover. Flat, friendly and calm, in the style of the first three (the whale, the hot-air balloon, the
   butterfly): one base colour per object, its shade and light by rule, no outline (a dot of ink only for an eye). Palette by name only; things use object
   and scenery colours, never a player's colour (0078: `fav.*` is for hands alone), and nothing is brighter than a touchable (0069).

   Each picture is { id, name, say, icon, sky, extent, draw, go, sound }:
     draw(c, x, y, s, t, a)   the picture, centred about (x, y), s its scale (1 = a screen 900 high); t the game's clock; a seconds since it came alive (0: still).
                              It may add what the animation needs (a rocket's flame, a train's smoke) when a > 0.
     go(a)                    where the picture has got to a seconds after it came alive: { dx, dy, rot, sc } (dx, dy in drawing units, times s)
     sound(sfx)               what it says as it comes alive (the sound kit's own sounds, and the few small ones this game added to it)
     extent                   [top, bottom] of the drawing, in drawing units about (x, y), for fitting it on the paper; wide: half its width
     sky                      the palette name of the top of the sky behind it (the rest of the scene is the same for every picture)
   `paint(c, W, H, pic, t, a, fit)` draws a picture the way the game does (the transform from go(a) applied). */
import { color, alpha, tone, clamp } from '../../../kit/index.js';

const TAU = Math.PI * 2;

/* the shapes, in drawing units about (x, y) at scale s: a small set of pens so each picture reads as its parts */
function pens(c, x, y, s){
  const P = {
    /* an ellipse, flat */
    e(cx, cy, rx, ry, col, rot = 0){ c.fillStyle = col; c.beginPath(); c.ellipse(x + cx * s, y + cy * s, Math.abs(rx) * s, Math.abs(ry) * s, rot, 0, TAU); c.fill(); },
    /* a rounded box from its top-left corner */
    r(x0, y0, w, h, col, rad = 0){ c.fillStyle = col; c.beginPath(); c.roundRect(x + x0 * s, y + y0 * s, w * s, h * s, rad * s); c.fill(); },
    /* a polygon from flat [x, y, x, y ...] */
    p(pts, col){ c.fillStyle = col; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c[i ? 'lineTo' : 'moveTo'](x + pts[i] * s, y + pts[i + 1] * s); c.closePath(); c.fill(); },
    /* a smooth blob through the points (closed) */
    blob(pts, col){
      const n = pts.length / 2, q = (i) => [x + pts[(i % n) * 2] * s, y + pts[(i % n) * 2 + 1] * s];
      c.fillStyle = col; c.beginPath(); let a = q(n - 1), b = q(0); c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      for (let i = 0; i < n; i++){ b = q(i); const d = q(i + 1); c.quadraticCurveTo(b[0], b[1], (b[0] + d[0]) / 2, (b[1] + d[1]) / 2); }
      c.closePath(); c.fill();
    },
    /* a rounded line through the points */
    ln(pts, col, w){
      c.strokeStyle = col; c.lineWidth = w * s; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
      for (let i = 0; i < pts.length; i += 2) c[i ? 'lineTo' : 'moveTo'](x + pts[i] * s, y + pts[i + 1] * s); c.stroke();
    },
    /* a curve: from (x0, y0) by control (qx, qy) to (x1, y1) */
    cv(x0, y0, qx, qy, x1, y1, col, w){
      c.strokeStyle = col; c.lineWidth = w * s; c.lineCap = 'round'; c.beginPath();
      c.moveTo(x + x0 * s, y + y0 * s); c.quadraticCurveTo(x + qx * s, y + qy * s, x + x1 * s, y + y1 * s); c.stroke();
    },
    /* a round thing with its shade on the lower right and a light spot upper left */
    ball(cx, cy, rx, ry, col, rot = 0, wash = 0){
      P.e(cx, cy, rx, ry, col, rot);
      if (wash) P.e(cx, cy, rx, ry, alpha('earth.snow', wash), rot);
      c.save(); c.beginPath(); c.ellipse(x + cx * s, y + cy * s, rx * s, ry * s, rot, 0, TAU); c.clip();
      c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(x + (cx + rx * 0.45) * s, y + (cy + ry * 0.4) * s, rx * s, ry * s, rot, 0, TAU); c.fill();
      c.restore();
      c.fillStyle = alpha('earth.snow', 0.45); c.beginPath(); c.ellipse(x + (cx - rx * 0.35) * s, y + (cy - ry * 0.45) * s, rx * 0.28 * s, ry * 0.16 * s, rot - 0.5, 0, TAU); c.fill();
    },
    /* an eye: ink with a white spark */
    eye(cx, cy, r){ P.e(cx, cy, r, r * 1.1, color('shade.ink')); P.e(cx - r * 0.3, cy - r * 0.38, r * 0.34, r * 0.34, color('earth.snow')); },
    /* a smile */
    smile(cx, cy, w, h = w * 0.5){ c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(2, w * 0.14 * s); c.lineCap = 'round'; c.beginPath(); c.moveTo(x + (cx - w) * s, y + cy * s); c.quadraticCurveTo(x + cx * s, y + (cy + h * 2) * s, x + (cx + w) * s, y + cy * s); c.stroke(); },
    /* a four-point sparkle */
    star(cx, cy, r, col){ c.fillStyle = col; const X = x + cx * s, Y = y + cy * s, R = r * s; c.beginPath(); c.moveTo(X, Y - R); c.quadraticCurveTo(X, Y, X + R, Y); c.quadraticCurveTo(X, Y, X, Y + R); c.quadraticCurveTo(X, Y, X - R, Y); c.quadraticCurveTo(X, Y, X, Y - R); c.fill(); },
    cheek(cx, cy, r = 14){ c.fillStyle = alpha('earth.brick', 0.4); c.beginPath(); c.ellipse(x + cx * s, y + cy * s, r * s, r * 0.6 * s, 0, 0, TAU); c.fill(); },
    /* soft ground shadow */
    ground(cx, cy, rx){ c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.ellipse(x + cx * s, y + cy * s, rx * s, rx * 0.09 * s, 0, 0, TAU); c.fill(); }
  };
  return P;
}
const wag = (t, k = 1) => Math.sin(t * 6 * k);

/* ---------------------------------------------------------------- the first three (as they always were) */
const WHALE = () => color('sky.high', 'shade');
function cel(c, path, col, shade = alpha('shade.shadow', 0.2), ox = 0.6, oy = 0.5, r = 1){
  c.fillStyle = col; path(); c.fill();
  c.save(); path(); c.clip(); c.fillStyle = shade; c.beginPath(); c.ellipse(ox, oy, r, r, 0, 0, TAU); c.fill(); c.restore();
}
/* one smooth, round shape with two soft tail lobes (the fifth thing, once an outline, is kept so the menu's cover can still call this: it is never used) */
export function whale(c, x, y, s, _unused, t){
  const WH = WHALE(), WS = tone(WH, 'shade');
  const body = () => { c.beginPath(); c.moveTo(-268, -62); c.bezierCurveTo(-200, -34, -150, -142, 30, -142); c.bezierCurveTo(180, -142, 272, -72, 272, 8);
    c.bezierCurveTo(272, 96, 160, 128, 20, 128); c.bezierCurveTo(-130, 128, -250, 50, -300, -34); c.closePath(); };
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = WH; c.beginPath(); c.moveTo(-262, -44); c.bezierCurveTo(-250, -120, -290, -168, -340, -166); c.bezierCurveTo(-366, -160, -352, -104, -322, -78);
  c.bezierCurveTo(-364, -84, -396, -56, -388, -34); c.bezierCurveTo(-366, 4, -300, 0, -262, -44); c.closePath(); c.fill();
  cel(c, body, WH, WS, 90, 180, 262);
  c.save(); body(); c.clip(); c.fillStyle = color('shade.line'); c.beginPath(); c.ellipse(50, 128, 250, 74, -0.06, 0, TAU); c.fill(); c.restore();
  c.save(); c.translate(20, 62); c.rotate(0.5 + Math.sin(t * 3) * 0.15); c.fillStyle = tone(WS, 'shade'); c.beginPath(); c.ellipse(24, 14, 66, 30, 0, 0, TAU); c.fill(); c.restore();
  c.fillStyle = alpha('earth.snow', 0.3); c.beginPath(); c.ellipse(-50, -92, 62, 17, -0.24, 0, TAU); c.fill();
  c.fillStyle = color('shade.ink'); c.beginPath(); c.arc(176, -14, 17, 0, TAU); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(171, -20, 6, 0, TAU); c.fill();
  c.strokeStyle = color('shade.ink'); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(214, 12, 28, 0.5, 2.2); c.stroke();
  c.fillStyle = alpha('earth.brick', 0.4); c.beginPath(); c.ellipse(140, 24, 24, 14, 0, 0, TAU); c.fill();
  c.fillStyle = color('touch.lagoon', 'light');
  for (const [dx, dy, r] of [[50, -166, 15], [18, -204, 21], [84, -210, 25]]){ c.beginPath(); c.arc(dx, dy - Math.abs(Math.sin(t * 2)) * 10, r, 0, TAU); c.fill(); }
  c.restore();
}
export function hotAir(c, x, y, s, _unused){
  const env = () => { c.beginPath(); c.moveTo(x, y + 180 * s); c.bezierCurveTo(x - 260 * s, y + 20 * s, x - 200 * s, y - 230 * s, x, y - 230 * s); c.bezierCurveTo(x + 200 * s, y - 230 * s, x + 260 * s, y + 20 * s, x, y + 180 * s); c.closePath(); };
  const basket = () => { c.beginPath(); c.roundRect(x - 50 * s, y + 250 * s, 100 * s, 70 * s, 10 * s); };
  c.fillStyle = color('touch.cherry'); env(); c.fill();
  c.save(); env(); c.clip();
  c.fillStyle = color('touch.sunflower'); for (const dx of [-120, 0, 120]){ c.beginPath(); c.ellipse(x + dx * s, y - 20 * s, 36 * s, 260 * s, 0, 0, TAU); c.fill(); }
  c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(x + 160 * s, y + 40 * s, 170 * s, 300 * s, 0, 0, TAU); c.fill();
  c.restore();
  c.strokeStyle = color('earth.bark'); c.lineWidth = 4 * s;
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * 70 * s, y + 140 * s); c.lineTo(x + d * 45 * s, y + 252 * s); c.stroke(); }
  c.fillStyle = color('earth.clay', 'shade'); basket(); c.fill();
  c.fillStyle = alpha('shade.shadow', 0.2); c.fillRect(x + 15 * s, y + 252 * s, 35 * s, 66 * s);
}
export function butterfly(c, x, y, s, t){
  const flap = 0.55 + 0.45 * Math.abs(Math.cos(t * 9));
  const wing = (d, big) => () => { c.beginPath(); c.ellipse(x + d * (big ? 120 : 95) * s * flap, y + (big ? -60 : 70) * s, (big ? 135 : 95) * s * flap, (big ? 110 : 80) * s, d * (big ? -0.5 : 0.4), 0, TAU); };
  for (const d of [-1, 1]){
    cel(c, wing(d, true), color('touch.grape'), alpha('shade.shadow', 0.2), x + d * 170 * s, y - 10 * s, 120 * s);
    cel(c, wing(d, false), color('touch.bubblegum'), alpha('shade.shadow', 0.2), x + d * 130 * s, y + 110 * s, 80 * s);
    c.fillStyle = color('touch.sunflower'); c.beginPath(); c.arc(x + d * 130 * s * flap, y - 70 * s, 28 * s, 0, TAU); c.fill();
    c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + d * 100 * s * flap, y + 75 * s, 16 * s, 0, TAU); c.fill();
  }
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.ellipse(x, y + 10 * s, 18 * s, 120 * s, 0, 0, TAU); c.fill();
  c.beginPath(); c.arc(x, y - 120 * s, 26 * s, 0, TAU); c.fill();
  c.strokeStyle = color('fur.charcoal'); c.lineWidth = 5 * s; c.lineCap = 'round';
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * 8 * s, y - 140 * s); c.quadraticCurveTo(x + d * 40 * s, y - 210 * s, x + d * 70 * s, y - 220 * s); c.stroke(); }
  c.fillStyle = color('earth.snow'); for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * 10 * s, y - 124 * s, 6 * s, 0, TAU); c.fill(); }
}

/* ---------------------------------------------------------------- the seventeen new ones */
function rocket(c, x, y, s, t, a){
  const P = pens(c, x, y, s), sway = a ? Math.sin(a * 22) * 2 : 0;
  if (a){                                   /* the blast: a long flame that flickers, and puffs of smoke behind */
    const L = 90 + Math.min(1, a * 2) * 130 + Math.sin(a * 40) * 18;
    P.blob([-46, 150, -30, 150 + L * 0.7, 0, 150 + L, 30, 150 + L * 0.7, 46, 150, 0, 140], color('touch.tangerine'));
    P.blob([-26, 150, -14, 150 + L * 0.55, 0, 150 + L * 0.72, 14, 150 + L * 0.55, 26, 150, 0, 142], color('touch.sunflower'));
    for (let i = 0; i < 6; i++){ const u = (a * 1.6 + i / 6) % 1; P.e(Math.sin(i * 2.3) * 40 * u, 190 + u * 260, 22 + u * 34, 22 + u * 34, alpha('earth.snow', 0.7 * (1 - u))); }
  }
  c.save(); c.translate(x + sway * s, y); const Q = pens(c, 0, 0, s);
  for (const d of [-1, 1]) Q.p([d * 62, 40, d * 138, 150, d * 138, 196, d * 62, 140], color('touch.cherry'));          /* fins */
  Q.blob([0, -240, 62, -150, 78, -20, 70, 130, 0, 150, -70, 130, -78, -20, -62, -150], color('earth.snow'));
  c.save(); c.beginPath(); c.moveTo(0, -240 * s); c.bezierCurveTo(70 * s, -170 * s, 80 * s, -40 * s, 70 * s, 130 * s); c.lineTo(-70 * s, 130 * s); c.bezierCurveTo(-80 * s, -40 * s, -70 * s, -170 * s, 0, -240 * s); c.clip();
  c.fillStyle = alpha('shade.shadow', 0.18); c.fillRect(24 * s, -260 * s, 90 * s, 440 * s);
  c.fillStyle = color('touch.cherry'); c.beginPath(); c.moveTo(0, -250 * s); c.lineTo(90 * s, -120 * s); c.lineTo(-90 * s, -120 * s); c.closePath(); c.fill();     /* the nose */
  c.fillStyle = color('touch.sunflower'); c.fillRect(-90 * s, 78 * s, 180 * s, 20 * s);
  c.restore();
  Q.e(0, -40, 40, 40, color('earth.snow')); Q.e(0, -40, 31, 31, color('touch.lagoon', 'shade')); Q.e(-8, -50, 17, 17, color('touch.lagoon'));
  Q.e(-12, -56, 6, 6, color('earth.snow'));
  Q.r(-34, 126, 68, 28, color('shade.mid'), 6);
  c.restore();
}
function rainbow(c, x, y, s, t, a){
  const P = pens(c, x, y, s), cols = ['touch.cherry', 'touch.tangerine', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'touch.grape'];
  const k = a ? 1 + Math.sin(a * 5) * 0.025 : 1;
  cols.forEach((n, i) => { c.strokeStyle = color(n); c.lineWidth = 40 * s; c.lineCap = 'butt'; c.beginPath(); c.arc(x, y + 150 * s, (330 - i * 36) * k * s, Math.PI, 0); c.stroke(); });
  c.strokeStyle = alpha('earth.snow', 0.25); c.lineWidth = 8 * s; c.beginPath(); c.arc(x, y + 150 * s, (330 - 1 * 36) * k * s, Math.PI * 1.1, Math.PI * 1.5); c.stroke();
  for (const d of [-1, 1]){                                       /* a cloud at each end */
    const cx = d * (312 - 20) * k;
    P.e(cx, 150, 100, 46, color('earth.snow')); P.e(cx - d * 56, 128, 56, 46, color('earth.snow')); P.e(cx + d * 12, 108, 62, 54, color('earth.snow')); 
  }
  if (a) for (let i = 0; i < 9; i++){ const ph = a * 2.4 + i * 0.7, r = 0.6 + 0.4 * Math.abs(Math.sin(ph)); P.star(-300 + i * 75, 20 - Math.sin(i * 1.7) * 120, 16 * r, i % 2 ? color('ui.gold') : color('earth.snow')); }
}
function turtle(c, x, y, s, t, a){
  const P = pens(c, x, y, s), pad = a ? Math.sin(a * 9) : Math.sin(t * 2) * 0.3;
  const skin = color('meadow.lawn'), skinS = tone(skin, 'shade');
  for (const [fx, fy, d] of [[-100, 70, -1], [90, 70, 1]]) P.e(fx + d * 30 * pad * 0.3, fy + 40 + pad * 10 * d, 44, 20, skinS, 0.5 * d + pad * 0.4 * d);       /* back flippers */
  P.e(-210, 20 + pad * 4, 52, 26, skin, 0.3);                                                                                       /* tail side is the left */
  P.blob([195, 14, 235, -30, 290, -40, 330, -4, 330, 30, 290, 52, 228, 50], skin);                                                  /* neck and head */
  P.e(290, 6, 44, 38, skin);
  P.eye(306, -6, 8); P.cheek(318, 24, 10); P.smile(302, 22, 14, 7);
  P.ball(0, 0, 240, 150, color('meadow.deep'));                                                                                     /* the shell */
  c.save(); c.beginPath(); c.ellipse(x, y, 240 * s, 150 * s, 0, 0, TAU); c.clip();
  c.strokeStyle = color('meadow.leaf'); c.lineWidth = 9 * s; c.lineCap = 'round';
  for (const [x0, y0, x1, y1] of [[-170, -60, -60, -100], [-60, -100, 60, -100], [60, -100, 170, -60], [-100, 20, 0, -30], [0, -30, 100, 20], [-60, -100, -100, 20], [60, -100, 100, 20], [-100, 20, -150, 100], [100, 20, 150, 100], [0, -30, 0, 70], [-100, 20, 0, 70], [100, 20, 0, 70]]){ c.beginPath(); c.moveTo(x + x0 * s, y + y0 * s); c.lineTo(x + x1 * s, y + y1 * s); c.stroke(); }
  c.fillStyle = alpha('meadow.far', 0.35); c.beginPath(); c.ellipse(x - 70 * s, y - 70 * s, 70 * s, 26 * s, -0.4, 0, TAU); c.fill();
  c.restore();
  P.e(-110, 128, 54, 24, skin, 0.15 - pad * 0.3); P.e(120, 128, 54, 24, skin, -0.15 + pad * 0.3);                                   /* front flippers */
  if (a) for (let i = 0; i < 5; i++){ const u = (a * 1.3 + i / 5) % 1; c.strokeStyle = alpha('earth.snow', 0.6 * (1 - u)); c.lineWidth = 4 * s; c.beginPath(); c.arc(x - 230 * s - u * 80 * s, y + 130 * s - i * 14 * s, (10 + u * 14) * s, 0, TAU); c.stroke(); }
}
function dinosaur(c, x, y, s, t, a){
  const P = pens(c, x, y, s), b = a ? Math.abs(Math.sin(a * 7)) * 8 : Math.sin(t * 2) * 2, body = color('meadow.fresh'), dk = tone(body, 'shade');
  P.ground(0, 215 + 0, 280);
  P.blob([-250, 150, -200, 110, -130, 70, -60, 40, -20, 60, -30, 120, -80, 150, -160, 168], body);                                    /* tail root */
  P.blob([-400, 160 + wag(t, 0.7) * 6, -330, 138, -240, 118, -240, 160, -330, 172], body);                                           /* tail tip */
  for (const [px, py] of [[-96, 120], [126, 120]]){ P.r(px - 28, py, 56, 96, dk, 24); }                                               /* far legs */
  P.ball(0, 30 - b, 200, 118, body);                                                                                                 /* body */
  P.e(0, 82 - b, 150, 40, color('earth.path'));                                                                                      /* belly */
  P.ln([140, 0 - b, 190, -90 - b, 218, -150 - b + wag(t, 0.6) * 4], body, 70);                                                       /* the long neck */
  P.ball(250, -170 - b + wag(t, 0.6) * 4, 62, 48, body);                                                                             /* head */
  P.eye(268, -184 - b + wag(t, 0.6) * 4, 9); P.cheek(268, -150 - b + wag(t, 0.6) * 4, 11); P.smile(284, -150 - b + wag(t, 0.6) * 4, 14, 6);
  for (let i = 0; i < 5; i++){ const px = -120 + i * 70, py = -76 - Math.sin(i * 0.75 + 0.2) * 14 - b; P.p([px - 24, py + 24, px, py - 30, px + 24, py + 24], color('touch.sunflower', 'shade')); }
  for (const [px, py] of [[-150, 110], [60, 110]]){ P.r(px - 30, py, 60, 106, body, 26); P.e(px, py + 106, 38, 16, dk); }
  P.e(-60, 20 - b, 22, 22, tone(body, 'light')); P.e(10, -20 - b, 16, 16, tone(body, 'light')); P.e(70, 30 - b, 20, 20, tone(body, 'light'));
}
function iceCream(c, x, y, s, t, a){
  const P = pens(c, x, y, s), w = a ? Math.sin(a * 6) * 0.05 : 0;
  c.save(); c.translate(x, y + 180 * s); c.rotate(w); c.translate(-x, -(y + 180 * s));
  P.p([-110, 0, 110, 0, 0, 230], color('earth.peach', 'shade'));                                                                      /* the cone */
  c.save(); c.beginPath(); c.moveTo(x - 110 * s, y); c.lineTo(x + 110 * s, y); c.lineTo(x, y + 230 * s); c.closePath(); c.clip();
  c.strokeStyle = color('earth.clay'); c.lineWidth = 6 * s;
  for (let i = -6; i <= 6; i++){ c.beginPath(); c.moveTo(x + i * 36 * s, y - 20 * s); c.lineTo(x + (i * 36 + 150) * s, y + 260 * s); c.stroke(); c.beginPath(); c.moveTo(x + i * 36 * s, y - 20 * s); c.lineTo(x + (i * 36 - 150) * s, y + 260 * s); c.stroke(); }
  c.fillStyle = alpha('shade.shadow', 0.15); c.fillRect(x + 30 * s, y, 100 * s, 240 * s);
  c.restore();
  P.ball(0, -40, 124, 82, color('touch.bubblegum'), 0, 0.42);                                                                          /* the pink scoop, with a frilly skirt */
  for (let i = -3; i <= 3; i++) P.ball(i * 36, 18, 24, 22, color('touch.bubblegum'), 0, 0.42);
  P.ball(0, -138, 98, 78, color('fur.brown'));                                                                                           /* the chocolate scoop */
  for (let i = -2; i <= 2; i++) P.ball(i * 40, -78, 22, 20, color('fur.brown'));
  P.cv(-70, -170, 0, -140, 70, -170, alpha('earth.path', 0.5), 10);
  for (let i = 0; i < 12; i++){ const sx = -70 + (i * 37) % 140, sy = -180 + (i * 53) % 90; P.r(sx - 7, sy - 2, 16, 5, [color('touch.cherry'), color('touch.mint'), color('touch.sunflower'), color('touch.lagoon')][i % 4], 3); }
  P.ball(0, -232 + (a ? -Math.abs(Math.sin(a * 6)) * 14 : 0), 24, 24, color('touch.cherry')); P.cv(4, -254, 24, -292, 50, -288, color('earth.bark'), 5);
  c.restore();
  if (a) for (let i = 0; i < 6; i++) P.star(-150 + i * 60, -300 + Math.sin(a * 3 + i) * 20, 12, i % 2 ? color('ui.gold') : color('earth.snow'));
}
function castle(c, x, y, s, t, a){
  const P = pens(c, x, y, s), wall = color('earth.sand'), roof = color('touch.cherry'), up = a ? Math.min(1, a / 0.8) : 0;
  const tower = (cx, w, top, h, rf) => {
    P.r(cx - w / 2, top, w, h, wall); P.r(cx + w * 0.12, top, w * 0.38, h, alpha('shade.shadow', 0.14));
    P.p([cx - w / 2 - 14, top, cx, top - rf, cx + w / 2 + 14, top], roof); P.p([cx + 2, top, cx, top - rf, cx + w / 2 + 14, top], tone(roof, 'shade'));
    P.r(cx - 12 + (a ? 0 : 0), top + 36, 24, 44, a ? color('sky.sunGlow') : color('shade.mid'), 12);
  };
  P.r(-190, -30, 380, 220, wall); P.r(60, -30, 130, 220, alpha('shade.shadow', 0.12));                                                  /* the keep */
  for (let i = -4; i <= 3; i++) P.r(i * 48 + 4, -62, 36, 36, wall, 3);                                                                   /* battlements */
  tower(-210, 96, -120, 310, 100); tower(210, 96, -120, 310, 100); tower(0, 110, -190, 230, 130);
  P.r(-52, 76, 104, 114, color('earth.plumRoof'), 52); P.r(-52, 128, 104, 62, color('earth.plumRoof'));
  P.r(-4, 76, 8, 114, tone(color('earth.plumRoof'), 'shade'));
  P.ln([-52, 120, 52, 120], tone(color('earth.plumRoof'), 'shade'), 5);
  for (const dx of [-120, 120]) P.r(dx - 14, 20, 28, 46, a ? color('sky.sunGlow') : color('shade.mid'), 14);
  P.ground(0, 192, 330);
  for (const cx of [-210, 210, 0]){ const top = cx ? -120 : -190, rf = cx ? 100 : 130, fy = top - rf, w = Math.sin(t * 5 + cx) * 6 + (a ? Math.sin(a * 12 + cx) * 6 : 0);
    P.ln([cx, fy, cx, fy - 60], color('earth.bark'), 5); P.p([cx, fy - 60, cx + 54 + w, fy - 44, cx, fy - 28], cx ? color('touch.sunflower') : color('touch.cherry')); }
  if (a) for (let i = 0; i < 8; i++) P.star(-240 + i * 70 + Math.sin(a * 2 + i) * 10, -260 - Math.abs(Math.sin(a * 3 + i * 0.8)) * 70, 16, i % 2 ? color('ui.gold') : color('earth.snow'));
}
function octopus(c, x, y, s, t, a){
  const P = pens(c, x, y, s), body = color('thing.orange'), dk = tone(body, 'shade'), sw = a ? 2.4 : 1;
  for (let i = 0; i < 8; i++){                                                                                                       /* eight curly arms */
    const u = (i - 3.5) / 3.5, bx = u * 105, ph = Math.sin(t * 3 * sw + i), top = 70;
    const pts = [bx, top, bx + u * 40 + ph * 14, top + 70, bx + u * 150 - ph * 18, top + 125, bx + u * 190 + ph * 22 + u * 12, top + 100 + Math.abs(u) * 20];
    P.ln(pts, i % 2 ? body : dk, 48 - Math.abs(u) * 8);
    P.e(pts[6], pts[7], 24, 24, i % 2 ? body : dk);
    P.e(bx + u * 40 + ph * 14, top + 70, 8, 8, alpha('earth.peach', 0.7));
  }
  P.ball(0, -50, 180, 150, body);                                                                                                    /* the big head */
  P.e(-70, -110, 40, 18, alpha('earth.snow', 0.28), -0.5);
  P.e(-70, -26, 40, 46, color('earth.snow')); P.e(70, -26, 40, 46, color('earth.snow'));
  P.eye(-62, -20, 22); P.eye(78, -20, 22);
  P.cheek(-110, 36, 22); P.cheek(120, 36, 22);
  P.smile(4, 34, 30, 12);
  for (const [dx, dy, r] of [[-120, -150, 12], [-70, -170, 8], [128, -130, 10]]) P.e(dx, dy, r, r, alpha('earth.snow', 0.55));
  if (a) for (let i = 0; i < 6; i++){ const u = (a * 1.1 + i / 6) % 1; c.strokeStyle = alpha('earth.snow', 0.75 * (1 - u)); c.lineWidth = 4 * s; c.beginPath(); c.arc(x + (Math.sin(i * 2.1) * 140) * s, y + (-200 - u * 160) * s, (10 + (i % 3) * 7) * s, 0, TAU); c.stroke(); }
}
function sailboat(c, x, y, s, t, a){
  const P = pens(c, x, y, s), rock = Math.sin((a || 0) * 3 + t) * 0.04;
  c.save(); c.translate(x, y + 140 * s); c.rotate(rock); c.translate(-x, -(y + 140 * s));
  P.p([-190, 70, 190, 70, 140, 160, -140, 160], color('earth.brick'));                                                                  /* hull */
  P.p([-190, 70, 190, 70, 184, 92, -184, 92], color('earth.snow')); P.p([100, 70, 190, 70, 140, 160, 90, 160], alpha('shade.shadow', 0.18));
  P.r(-6, -210, 12, 290, color('earth.bark'));
  P.p([20, -200, 20, 50, 190, 50], color('earth.snow'));
  P.p([-20, -140, -20, 50, -150, 50], color('touch.sunflower'));
  P.p([20, 50, 190, 50, 160, 20, 20, 20], alpha('shade.shadow', 0.12));
  P.p([20, -200, 100, -120, 20, -120], color('touch.cherry'));
  const w = Math.sin(t * 5) * 5; P.p([6, -210, 66 + w, -226, 6, -246], color('touch.cherry'));
  P.e(0, 70, 3, 3, color('earth.snow'));
  c.restore();
  for (let k = 0; k < 3; k++){
    const wy = 130 + k * 34, col = k % 2 ? 'sea.far' : 'sea.sunlit';
    c.strokeStyle = color(col); c.lineWidth = 30 * s; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i <= 40; i++){ const u = i / 40, px = (-300 + u * 600 + k * 24), py = wy + Math.sin(u * 14 + t * 2 + k * 2) * 9; c[i ? 'lineTo' : 'moveTo'](x + px * s, y + py * s); }
    c.stroke();
  }
}
function train(c, x, y, s, t, a){
  const P = pens(c, x, y, s), spin = (a || 0) * 14 + t * 2, wheel = (cx, cy, r) => { P.e(cx, cy, r, r, color('fur.charcoal')); P.e(cx, cy, r * 0.6, r * 0.6, color('touch.sunflower', 'shade')); P.e(cx, cy, r * 0.12, r * 0.12, color('fur.charcoal'));
    for (let i = 0; i < 4; i++){ const an = spin + i * TAU / 4; P.ln([cx, cy, cx + Math.cos(an) * r * 0.58, cy + Math.sin(an) * r * 0.58], color('fur.charcoal'), 5); } };
  P.ground(0, 205, 380);
  P.r(-360, 150, 700, 14, color('earth.bark'));                                                                                          /* the rail */
  P.r(-110, -90, 330, 190, color('touch.cherry'), 14); P.r(80, -90, 140, 190, alpha('shade.shadow', 0.15), 14);                           /* the boiler's cab */
  P.r(-132, -118, 270, 36, color('fur.charcoal'), 8);                                                                                      /* the cab roof */
  P.r(-90, -60, 76, 70, color('shade.paper'), 10); P.r(-88, -58, 72, 66, color('sea.sunlit'), 8); P.e(-70, -42, 12, 12, alpha('earth.snow', 0.6));
  P.r(-110, 98, 330, 40, color('fur.charcoal'));
  P.r(-340, -10, 290, 118, color('touch.cherry'), 50);                                                                                     /* the long boiler */
  P.r(-340, 40, 290, 14, color('touch.sunflower')); P.r(-340, 30, 290, 6, color('touch.sunflower', 'shade'));
  P.e(-342, 48, 26, 56, color('fur.charcoal'));
  P.r(-300, -78, 60, 76, color('fur.charcoal'), 8); P.r(-312, -96, 84, 28, color('fur.charcoal'), 10);                                      /* the chimney */
  P.e(-170, -36, 26, 26, color('touch.sunflower', 'shade')); P.r(-182, -64, 24, 10, color('touch.sunflower', 'shade'), 5);                  /* the dome */
  P.ln([-30, 150, 190, 150], color('fur.charcoal'), 8);
  wheel(-250, 146, 52); wheel(-110, 156, 36); wheel(-20, 156, 36); wheel(150, 138, 62);
  P.r(220, 20, 70, 120, color('touch.sunflower'), 8); P.r(290, 120, 24, 14, color('fur.charcoal'));                                          /* the coal car's start */
  const n = a ? 7 : 4;
  for (let i = 0; i < n; i++){ const u = ((a || 0) * 1.0 + t * 0.5 + i / n) % 1; P.e(-270 + u * 70 - Math.sin(i) * 10, -130 - u * 190, 26 + u * 40, 24 + u * 34, alpha('earth.snow', 0.85 * (1 - u))); }
}
function owl(c, x, y, s, t, a){
  const P = pens(c, x, y, s), fl = a ? Math.sin(a * 16) : 0, body = color('earth.clay', 'shade'), light = color('earth.peach'), blink = (Math.floor(t * 1.2) % 4 === 0 && (t * 1.2) % 1 < 0.14) ? 0.12 : 1;
  P.r(-300, 150, 600, 36, color('earth.bark'), 18); P.r(-300, 168, 600, 18, tone(color('earth.bark'), 'shade'), 9);                          /* the branch */
  for (const [lx, ly] of [[-250, 150], [190, 150]]){ P.e(lx, ly - 20, 56, 28, color('meadow.leaf')); P.e(lx + 24, ly - 40, 40, 20, color('meadow.fresh')); }
  const open = a ? Math.min(1, a / 0.5) : 0;
  for (const d of [-1, 1]) P.blob([d * 150, -50, d * 150 + d * (60 + open * 190), -30 - open * 60 - fl * 10, d * 150 + d * (50 + open * 180), 90 - open * 40, d * 130, 110], tone(body, 'shade'));      /* the wings */
  P.ball(0, 30, 170, 170, body);
  P.blob([0, -40, 100, 0, 120, 80, 70, 160, 0, 190, -70, 160, -120, 80, -100, 0], light);                                                   /* the chest */
  for (let r = 0; r < 3; r++) for (let q = -1; q <= 1; q++) P.cv(q * 44 - 16, 70 + r * 36, q * 44, 90 + r * 36, q * 44 + 16, 70 + r * 36, tone(light, 'shade'), 5);
  P.p([-150, -120, -110, -190, -62, -134], body); P.p([150, -120, 110, -190, 62, -134], body);                                              /* ear tufts */
  P.blob([-130, -140, 0, -170, 130, -140, 150, -60, 0, -34, -150, -60], body);                                                                /* the head */
  for (const d of [-1, 1]){ P.e(d * 64, -98, 62, 62 * blink + 4, color('earth.snow')); P.e(d * 64, -98, 62, 62 * blink + 4, alpha('earth.peach', 0.4)); if (blink > 0.5){ P.eye(d * 64 - d * 4, -94, 26); } else P.ln([d * 64 - 40, -98, d * 64 + 40, -98], color('shade.ink'), 6); }
  P.p([-18, -80, 18, -80, 0, -38], color('touch.tangerine'));
  P.e(-66, 196, 40, 12, color('touch.tangerine')); P.e(66, 196, 40, 12, color('touch.tangerine'));
}
function elephant(c, x, y, s, t, a){
  const P = pens(c, x, y, s), body = color('space.rock'), dk = tone(body, 'shade'), lg = tone(body, 'light'), up = a ? Math.min(1, a / 0.6) : 0, sw = Math.sin(t * 2) * 6;
  P.ground(0, 200, 300);
  for (const [lx] of [[-110], [100]]){ P.r(lx - 40, 100, 80, 110, dk, 28); }
  P.ball(-20, 20, 250, 150, body);
  P.blob([-250, 20, -280, 40, -290, 150 + Math.sin(t * 3) * 10, -270, 150, -262, 60], dk);                                                  /* tail */
  for (const [lx] of [[-170], [140]]){ P.r(lx - 42, 90, 84, 120, body, 30); P.e(lx, 206, 48, 14, dk); }
  P.ball(210, -70, 120, 112, body);                                                                                                         /* head */
  P.blob([110, -140, 60, -200, 0, -150, -6, -40, 70, 30, 120, -20], lg);                                                                  /* the ear */
  P.blob([104, -120, 66, -160, 30, -126, 30, -50, 70, -6, 104, -40], alpha('earth.brick', 0.28));
  const ty = 40 - up * 150;                                                                                                                /* the trunk: down, or lifted to trumpet */
  P.ln([300, -40, 332, 24 - up * 40, 330 + up * 20, ty + 40, 312 + up * 40, ty - 10 - up * 40], body, 52);
  P.e(312 + up * 40, ty - 24 - up * 40, 22, 20, body);
  P.p([260, 20, 300, 76, 270, 70], color('earth.snow')); P.p([232, 24, 250, 80, 222, 72], color('earth.snow'));
  P.eye(256, -92, 12); P.cheek(246, -44, 16); P.e(212 + sw, -112, 5, 5, alpha('earth.snow', 0.0));
  for (let i = 0; i < 4; i++) P.e(-160 + i * 120, 10 + (i % 2) * 40, 16, 12, alpha('shade.shadow', 0.1));
}
function penguin(c, x, y, s, t, a){
  const P = pens(c, x, y, s), tilt = a ? Math.sin(a * 8) * 0.12 : Math.sin(t * 2) * 0.02, ink = color('fur.charcoal');
  P.ground(0, 218, 190);
  c.save(); c.translate(x, y + 210 * s); c.rotate(tilt); c.translate(-x, -(y + 210 * s));
  const f = a ? Math.sin(a * 12) * 12 : 0;
  P.e(-60, 208 + f * 0.1, 56, 20, color('touch.tangerine')); P.e(60, 208 - f * 0.1, 56, 20, color('touch.tangerine'));
  P.blob([-150, -30, -138, -150, -80, -210, 0, -228, 80, -210, 138, -150, 150, -30, 150, 100, 110, 190, 0, 210, -110, 190, -150, 100], ink);
  P.blob([0, -110, 100, -30, 118, 70, 80, 168, 0, 196, -80, 168, -118, 70, -100, -30], color('earth.snow'));
  P.e(70, 60, 40, 140, alpha('shade.shadow', 0.1), -0.2);
  P.blob([-140, -20, -190 - f, 40, -180 - f, 120, -140, 70], ink); P.blob([140, -20, 190 + f, 40, 180 + f, 120, 140, 70], ink);                  /* flippers */
  P.e(-52, -132, 36, 40, color('earth.snow')); P.e(52, -132, 36, 40, color('earth.snow')); P.eye(-46, -128, 14); P.eye(46, -128, 14);
  P.p([-26, -108, 26, -108, 0, -66], color('touch.tangerine')); P.p([-20, -100, 20, -100, 0, -90], color('touch.tangerine', 'light'));
  P.cheek(-90, -88, 16); P.cheek(90, -88, 16);
  P.r(-118, -40, 236, 26, color('touch.cherry'), 12); P.r(70, -20, 36, 110, color('touch.cherry'), 12);                                      /* a scarf */
  c.restore();
}
function snail(c, x, y, s, t, a){
  const P = pens(c, x, y, s), body = color('earth.path', 'shade'), w = Math.sin(t * 3 + (a || 0) * 4) * 8, crawl = a ? Math.sin(a * 5) * 10 : 0;
  P.ground(0, 160, 310);
  P.e(-60, 138, 260, 50, color('meadow.soft', 'shade'), 0);                                                                                 /* a leaf under it */
  P.blob([-240, 150, -200 - crawl, 100, -140, 94, 100, 96, 230, 90, 280, 40, 300, -40, 340, -80, 330, 60, 310, 150, 230, 160, -60, 168], body);   /* the body */
  P.e(300, -80, 12, 90, body, 0.1 + w * 0.004); P.e(336, -76, 12, 82, body, -0.2 - w * 0.004);                                               /* eye stalks */
  P.e(300 + w * 0.5, -168, 20, 20, body); P.e(346 - w * 0.5, -154, 20, 20, body); P.eye(304 + w * 0.5, -168, 8); P.eye(350 - w * 0.5, -154, 8);
  P.smile(318, 70, 16, 7); P.cheek(280, 40, 14);
  P.ball(-20, -30, 170, 160, color('thing.orange'));                                                                                        /* the shell */
  P.e(-20, -30, 124, 118, color('thing.orange', 'light')); P.e(-20, -30, 82, 78, color('thing.orange')); P.e(-20, -30, 44, 40, color('thing.orange', 'light'));
  c.strokeStyle = color('thing.orange', 'shade'); c.lineWidth = 9 * s; c.lineCap = 'round'; c.beginPath();
  for (let k = 0; k <= 60; k++){ const u = k / 60, an = u * 3.4 * TAU, r = 4 + u * 140; c[k ? 'lineTo' : 'moveTo'](x + (-20 + Math.cos(an) * r) * s, y + (-30 + Math.sin(an) * r * 0.93) * s); } c.stroke();
  if (a) for (let i = 0; i < 4; i++) P.star(-230 + i * 40, 150 - i * 4, 8, alpha('earth.snow', 0.8));
}
function cupcake(c, x, y, s, t, a){
  const P = pens(c, x, y, s), bob = a ? Math.abs(Math.sin(a * 5)) * 16 : 0;
  c.save(); c.translate(0, -bob * s);
  P.p([-160, 40, 160, 40, 118, 220, -118, 220], color('thing.teal'));
  c.save(); c.beginPath(); c.moveTo(x - 160 * s, y + 40 * s); c.lineTo(x + 160 * s, y + 40 * s); c.lineTo(x + 118 * s, y + 220 * s); c.lineTo(x - 118 * s, y + 220 * s); c.closePath(); c.clip();
  c.fillStyle = alpha('earth.snow', 0.28);
  for (let i = -5; i <= 5; i++) c.fillRect(x + (i * 32 - 7) * s, y + 40 * s, 14 * s, 190 * s);
  c.fillStyle = alpha('shade.shadow', 0.16); c.fillRect(x + 50 * s, y + 40 * s, 120 * s, 190 * s);
  c.restore();
  P.blob([-180, 50, -150, 10, -120, 20, -90, -20, 0, -20, 90, -20, 120, 20, 150, 10, 180, 50, 150, 74, 0, 76, -150, 74], color('earth.path'));      /* cake top */
  P.ball(0, -30, 150, 62, color('touch.bubblegum'), 0, 0.4);                                                                                   /* frosting swirl */
  P.ball(0, -100, 112, 54, color('touch.bubblegum'), 0, 0.4); P.ball(0, -160, 72, 44, color('touch.bubblegum'), 0, 0.4);
  P.cv(-90, -30, 0, -2, 90, -30, alpha('earth.snow', 0.5), 8); P.cv(-60, -100, 0, -78, 60, -100, alpha('earth.snow', 0.5), 7);
  for (let i = 0; i < 14; i++){ const sx = -118 + (i * 53) % 236, sy = -140 + (i * 31) % 150 + (Math.abs(sx) > 70 ? 36 : 0); P.r(sx - 8, sy, 18, 6, [color('touch.sunflower'), color('touch.mint'), color('touch.lagoon'), color('earth.snow')][i % 4], 3); }
  P.ball(0, -224, 26, 26, color('touch.cherry')); P.cv(2, -246, 18, -278, 50, -266, color('earth.bark'), 5);
  c.restore();
  if (a) for (let i = 0; i < 18; i++){ const u = (a * 0.9 + i * 0.23) % 1, sx = Math.sin(i * 7.3) * 220; P.r(sx - 8, -330 + u * 520, 18, 6, [color('touch.sunflower'), color('touch.mint'), color('touch.lagoon'), color('touch.cherry')][i % 4], 3); }
}
function robot(c, x, y, s, t, a){
  const P = pens(c, x, y, s), body = color('toy.steel'), dk = tone(body, 'shade'), on = (Math.floor(t * 2.5) % 2 === 0) || a, arm = a ? Math.sin(a * 9) * 0.5 : Math.sin(t * 2) * 0.1;
  P.ground(0, 218, 220);
  P.r(-96, 140, 62, 70, dk, 12); P.r(34, 140, 62, 70, dk, 12); P.r(-112, 196, 94, 26, color('fur.charcoal'), 12); P.r(18, 196, 94, 26, color('fur.charcoal'), 12);
  for (const d of [-1, 1]){ c.save(); c.translate(x + d * 170 * s, y - 20 * s); c.rotate(d * (0.15 + arm * d)); const Q = pens(c, 0, 0, s); Q.r(-24, 0, 48, 130, dk, 20); Q.ball(0, 138, 36, 32, color('touch.sunflower', 'shade')); c.restore(); }
  P.ball(0, 30, 170, 130, body, 0);
  P.r(-120, -20, 240, 110, color('earth.snow'), 22); P.r(-110, -10, 220, 90, alpha('shade.light', 0.35), 16);
  for (const [bx, col] of [[-70, 'touch.cherry'], [0, 'touch.sunflower'], [70, 'touch.mint']]){ P.e(bx, 24, 22, 22, color(col)); P.e(bx - 6, 18, 7, 7, alpha('earth.snow', 0.6)); }
  P.r(-100, 60, 200, 10, dk, 5);
  P.r(-24, -128, 48, 26, dk, 8);
  P.r(-150, -300, 300, 180, body, 56); P.r(40, -300, 110, 180, alpha('shade.shadow', 0.14), 56);                                                // the head
  P.r(-104, -250, 208, 90, color('fur.charcoal'), 40);
  for (const d of [-1, 1]){ P.e(d * 50, -206, 30, on ? 30 : 6, color('touch.sunflower')); if (on) P.e(d * 50 - 8, -216, 9, 9, color('earth.snow')); }
  P.smile(0, -170, 22, 8);
  P.r(-10, -350, 20, 54, dk, 6); P.ball(0, -366, 24, 24, color(on ? 'touch.cherry' : 'touch.cherry'));
  if (on) P.e(0, -366, 44, 44, alpha('touch.cherry', 0.22));
  P.r(-176, -230, 30, 70, dk, 12); P.r(146, -230, 30, 70, dk, 12);
}
function treeHouse(c, x, y, s, t, a){
  const P = pens(c, x, y, s), sway = Math.sin(t * 1.4) * 3 + (a ? Math.sin(a * 6) * 5 : 0);
  P.ground(0, 240, 330);
  P.blob([-60, 240, -40, 100, -50, -80, -30, -150, 30, -150, 50, -80, 40, 100, 70, 240], color('earth.bark'));                                  /* the trunk */
  P.e(30, 40, 30, 190, alpha('shade.shadow', 0.14));
  const crown = (cx, cy, r, n) => { P.ball(cx + sway * 0.4, cy, r, r * 0.82, color(n)); };
  crown(-170, -120, 130, 'meadow.leaf'); crown(180, -110, 140, 'meadow.leaf'); crown(0, -220, 160, 'meadow.fresh'); crown(-80, -60, 100, 'meadow.grass'); crown(110, -50, 90, 'meadow.fresh');
  P.e(-60, -270, 60, 20, alpha('earth.snow', 0.2), -0.3);
  P.r(-110, 36, 230, 14, color('earth.bark', 'shade'), 4);                                                                                       /* the floor */
  P.r(-100, -80, 210, 120, color('earth.sand'), 6); for (let i = 0; i < 5; i++) P.r(-100 + i * 42, -80, 3, 120, alpha('earth.bark', 0.4));        /* planks */
  P.p([-130, -78, 0, -170, 130, -78], color('touch.cherry')); P.p([0, -170, 130, -78, 20, -78], tone(color('touch.cherry'), 'shade'));
  P.r(-70, -50, 62, 62, color('earth.bark', 'shade'), 8); P.r(-64, -44, 50, 50, a ? color('sky.sunGlow') : color('sky.mid'), 6);
  P.ln([-64, -19, -14, -19], color('earth.bark', 'shade'), 3); P.ln([-39, -44, -39, 6], color('earth.bark', 'shade'), 3);
  P.r(36, -20, 50, 60, color('earth.clay', 'shade'), 22);
  P.r(-6, 50, 12, 26, color('earth.bark'));
  for (let i = 0; i < 6; i++){ P.r(-150, 52 + i * 30, 56, 7, color('earth.bark', 'shade'), 3); }                                              /* a ladder */
  P.ln([-148, 50, -148, 240], color('earth.bark', 'shade'), 7); P.ln([-96, 50, -96, 240], color('earth.bark', 'shade'), 7);
  const sw = a ? Math.sin(a * 5) * 0.5 : Math.sin(t * 1.6) * 0.14;                                                                                  /* the rope swing */
  c.save(); c.translate(x + 150 * s, y + 40 * s); c.rotate(sw); const Q = pens(c, 0, 0, s); Q.ln([0, 0, 0, 130], color('earth.bark'), 5); Q.r(-30, 130, 60, 12, color('earth.bark', 'shade'), 5); c.restore();
  P.ln([0, -170, 0, -230], color('earth.bark'), 5); P.p([0, -230, 60 + sway, -214, 0, -198], color('touch.sunflower'));
  if (a) for (let i = 0; i < 3; i++){ const u = (a * 0.6 + i / 3) % 1; P.p([220 + u * 140, -250 - u * 100 + i * 26, 242 + u * 140, -258 - u * 100 + i * 26, 230 + u * 140, -238 - u * 100 + i * 26], color('touch.mint', 'light')); }
}
function ladybug(c, x, y, s, t, a){
  const P = pens(c, x, y, s), open = a ? Math.min(1, a / 0.5) : 0, fl = a ? Math.sin(a * 22) : 0;
  P.e(0, 190, 320, 50, color('meadow.fresh'), 0); P.e(-40, 188, 150, 18, alpha('shade.shadow', 0.12));
  P.ln([-100, 100, -190, 150, -200, 190], color('fur.charcoal'), 12); P.ln([100, 100, 190, 150, 200, 190], color('fur.charcoal'), 12);
  P.ln([-110, 20, -220, 20, -250, 70], color('fur.charcoal'), 12); P.ln([110, 20, 220, 20, 250, 70], color('fur.charcoal'), 12);
  P.ln([-80, 130, -120, 200, -90, 220], color('fur.charcoal'), 12); P.ln([80, 130, 120, 200, 90, 220], color('fur.charcoal'), 12);
  if (open) for (const d of [-1, 1]) P.e(d * (110 + open * 150), -40 - open * 40 - fl * 20, 130 * open + 20, 70, alpha('earth.snow', 0.55), d * (0.6 + fl * 0.2));       /* the thin wings */
  P.ball(0, -150, 80, 62, color('fur.charcoal'));                                                                                                 /* head */
  P.eye(-30, -150, 14); P.e(-30, -150, 18, 22, color('earth.snow')); P.eye(-30, -148, 12); P.e(30, -150, 18, 22, color('earth.snow')); P.eye(30, -148, 12);
  P.ln([-30, -200, -60 - open * 12, -270, -100, -280], color('fur.charcoal'), 8); P.ln([30, -200, 60 + open * 12, -270, 100, -280], color('fur.charcoal'), 8);
  P.e(-100, -280, 10, 10, color('fur.charcoal')); P.e(100, -280, 10, 10, color('fur.charcoal'));
  const spread = open * 70;
  for (const d of [-1, 1]){ c.save(); c.translate(x, y - 100 * s); c.rotate(d * open * 0.6); const Q = pens(c, 0, 0, s);
    Q.ball(d * (84 + spread * 0.3), 90, 110, 150, color('touch.cherry'), d * 0.05);
    for (const [px, py, r] of [[34, 50, 22], [58, 138, 18], [24, 180, 14]]) Q.e(d * (px + 80 - 24 + spread * 0.3), py + 20, r, r, color('fur.charcoal'));
    c.restore(); }
  P.ln([0, -100, 0, 200], color('fur.charcoal'), 8);
}

/* a picture's coming alive: where it has got to (dx, dy in drawing units times s) */
const ease = (a, k = 1) => 1 - Math.pow(1 - clamp(a / k, 0, 1), 2);

export const PICS = [
  { id: 'whale', air: true, wide: 390, name: 'whale', say: 'a whale', icon: 'whale', sky: 'sky.mid', extent: [-245, 128],
    draw: (c, x, y, s, t, a) => whale(c, x, y, s, false, t), go: (a) => ({ dx: 40 + a * 300, dy: -Math.sin(a * 2) * 28 }), sound: (f) => { f.splash?.(); f.warble?.(0.3); } },
  { id: 'balloon', air: true, wide: 260, name: 'hot-air balloon', say: 'a hot-air balloon', icon: 'balloonemoji', sky: 'sky.mid', extent: [-230, 320],
    draw: (c, x, y, s, t, a) => hotAir(c, x, y, s, false), go: (a, t) => ({ dx: Math.sin(t * 0.8) * 8 + a * 70, dy: -a * a * 70 }), sound: (f) => { f.whoosh?.(); f.rise?.(0.3); } },
  { id: 'butterfly', air: true, wide: 260, name: 'butterfly', say: 'a butterfly', icon: 'butterfly', sky: 'meadow.far', extent: [-225, 150],
    draw: (c, x, y, s, t, a) => butterfly(c, x, y, s, a ? t : 0), go: (a) => ({ dx: a * 190 + Math.sin(a * 3) * 48, dy: -a * 70 + Math.sin(a * 5) * 18 }), sound: (f) => { f.chirp?.(2); f.flyaway?.(); } },
  { id: 'rocket', air: true, wide: 140, name: 'rocket', say: 'a rocket', icon: 'rocket', sky: 'dusk.high', extent: [-250, 196], draw: rocket,
    go: (a) => ({ dy: -(a * a * 330 + a * 24) }), sound: (f) => { f.liftoff?.(); } },
  { id: 'rainbow', air: true, wide: 350, name: 'rainbow', say: 'a rainbow', icon: 'rainbow', sky: 'sky.low', extent: [-190, 230], draw: rainbow,
    go: (a) => ({ dy: -ease(a, 1.2) * 40, sc: 1 + ease(a, 1.2) * 0.08 }), sound: (f) => { f.rainbow?.(); } },
  { id: 'turtle', air: true, wide: 330, name: 'turtle', say: 'a turtle', icon: 'turtle', sky: 'sea.sunlit', extent: [-160, 190], draw: turtle,
    go: (a) => ({ dx: a * a * 150 + a * 40, dy: Math.sin(a * 3) * 10 }), sound: (f) => { f.splash?.(); f.pat?.(); } },
  { id: 'dinosaur', wide: 400, name: 'dinosaur', say: 'a dinosaur', icon: 'dinosaur', sky: 'meadow.far', extent: [-240, 216], draw: dinosaur,
    go: (a) => ({ dx: a * a * 90 + a * 20, dy: -Math.abs(Math.sin(a * 5)) * 10 }), sound: (f) => { f.grumble?.(); } },
  { id: 'icecream', air: true, wide: 140, name: 'ice-cream cone', say: 'an ice-cream cone', icon: 'icecream', sky: 'sky.low', extent: [-300, 230], draw: iceCream,
    go: (a) => ({ dy: -ease(a, 1.5) * 24 + Math.sin(a * 6) * 6 }), sound: (f) => { f.boing?.(2); f.tada?.(2); } },
  { id: 'castle', wide: 330, name: 'castle', say: 'a castle', icon: 'castle', sky: 'sky.mid', extent: [-330, 192], draw: castle,
    go: (a) => ({ sc: 1 + ease(a, 1) * 0.06 }), sound: (f) => { f.toot?.(); f.hooray?.(); } },
  { id: 'octopus', air: true, wide: 270, name: 'octopus', say: 'an octopus', icon: 'octopus', sky: 'sea.sunlit', extent: [-200, 230], draw: octopus,
    go: (a) => ({ dx: Math.sin(a * 2.2) * 120, dy: -a * a * 70 - a * 20 }), sound: (f) => { f.pop?.(0.4); f.spray?.(); f.pop?.(0.8, 2); } },
  { id: 'sailboat', wide: 330, name: 'sailboat', say: 'a sailboat', icon: 'sailboat', sky: 'sky.mid', extent: [-246, 200], draw: sailboat,
    go: (a) => ({ dx: a * a * 140 + a * 40 }), sound: (f) => { f.honk?.(); } },
  { id: 'train', wide: 360, name: 'train', say: 'a train', icon: 'train', sky: 'sky.mid', extent: [-290, 206], draw: train,
    go: (a) => ({ dx: a * a * 170 }), sound: (f) => { f.choo?.(); } },
  { id: 'owl', wide: 300, name: 'owl', say: 'an owl', icon: 'owl', sky: 'dusk.high', extent: [-190, 200], draw: owl,
    go: (a) => ({ dy: -a * a * 120 - a * 10, dx: a * 30 }), sound: (f) => { f.hoot?.(); } },
  { id: 'elephant', wide: 330, name: 'elephant', say: 'an elephant', icon: 'elephant', sky: 'meadow.far', extent: [-200, 214], draw: elephant,
    go: (a) => ({ dx: -a * a * 70 - a * 10 }), sound: (f) => { f.trumpet?.(); } },
  { id: 'penguin', wide: 190, name: 'penguin', say: 'a penguin', icon: 'penguin', sky: 'sea.sunlit', extent: [-230, 230], draw: penguin,
    go: (a) => ({ dx: a * a * 90 + a * 30, dy: -Math.abs(Math.sin(a * 6)) * 8 }), sound: (f) => { f.quack?.(); f.quack?.(); } },
  { id: 'snail', wide: 340, name: 'snail', say: 'a snail', icon: 'snail', sky: 'meadow.far', extent: [-220, 190], draw: snail,
    go: (a) => ({ dx: a * 55 }), sound: (f) => { f.warble?.(0.2); f.nibble?.(); } },
  { id: 'cupcake', air: true, wide: 190, name: 'cupcake', say: 'a cupcake', icon: 'cupcake', sky: 'sky.low', extent: [-260, 224], draw: cupcake,
    go: (a) => ({ dy: -Math.abs(Math.sin(a * 5)) * 16 }), sound: (f) => { f.tada?.(0); f.sparkles?.(); } },
  { id: 'robot', wide: 200, name: 'robot', say: 'a robot', icon: 'robot', sky: 'dusk.high', extent: [-390, 226], draw: robot,
    go: (a) => ({ dx: a * a * 70, dy: -Math.abs(Math.sin(a * 8)) * 8 }), sound: (f) => { f.trill?.(); } },
  { id: 'treehouse', wide: 330, name: 'tree house', say: 'a tree house', icon: 'roundtree', sky: 'meadow.far', extent: [-400, 244], draw: treeHouse,
    go: (a) => ({ sc: 1 + ease(a, 1.5) * 0.05 }), sound: (f) => { f.rustle?.(); f.chirp?.(1); } },
  { id: 'ladybug', air: true, wide: 270, name: 'ladybug', say: 'a ladybug', icon: 'ladybug', sky: 'meadow.far', extent: [-290, 230], draw: ladybug,
    go: (a) => ({ dx: a * a * 80, dy: -a * a * 130 - a * 14 }), sound: (f) => { f.flyaway?.(); f.chirp?.(3); } }
];
export const PIC_IDS = PICS.map(p => p.id);
export const picOf = (id) => PICS.find(p => p.id === id) || PICS[0];
/* the colour at the top of the sky behind a picture */
export const skyOf = (id) => picOf(id).sky;

/* Paint a picture where the game puts it: fit = { s, x, y } (the scale and the point it is drawn about), t the game's clock, a seconds since it came alive */
export function paint(c, W, H, id, t, a, fit){
  const p = picOf(id), g = a > 0 ? p.go(a, t) : { dx: 0, dy: 0 }, s = fit.s;
  c.save();
  if (g.sc || g.rot){ c.translate(fit.x + (g.dx || 0) * s, fit.y + (g.dy || 0) * s); if (g.rot) c.rotate(g.rot); if (g.sc) c.scale(g.sc, g.sc); c.translate(-(fit.x + (g.dx || 0) * s), -(fit.y + (g.dy || 0) * s)); }
  p.draw(c, fit.x + (g.dx || 0) * s, fit.y + (g.dy || 0) * s, s, t, a);
  c.restore();
}
