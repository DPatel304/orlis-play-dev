/* The Orlis backdrop (decisions 0117, 0228): the one plain ground every game loads on, with the game's name over it (ui/launch.js); it then fades into the game's own world.
   A soft wash from pale Orlis blue to pale Orlis violet (style.css --blue and --violet, 20 per cent over white) and a few large, very faint rounded squares (the logo's own shape). No logo:
   it is How to play's ground, not a screen of its own. It never moves, so it is a safe screen to hold while the camera starts and the main thread is blocked (0089).

     orlisBackdrop({ w, h })  ->  a canvas (w x h), made once per size and kept */
import { tok } from './brand.js';
import { color as pal, alpha as palAlpha } from '../games/assets/palette.js';
/* the brand's own colours, from style.css (--blue, --violet); the palette's nearest where there is no page */
const colours = () => ({ blue: tok('--blue', pal('fav.sky')), violet: tok('--violet', pal('fav.purple')), white: pal('earth.snow') });
export const BACKDROP = {
  wash: 0.2,                                    /* the wash: Orlis blue (top left) to Orlis violet (bottom right), this strong over white */
  glow: 0.55,                                   /* a soft white light in the middle */
  /* the faint squares: [x, y (fractions of the picture), size (of its height), turn (degrees), blue or violet, opacity] */
  squares: [
    [0.06, 0.20, 0.30, -12, 'b', 0.10], [0.92, 0.12, 0.26, 14, 'v', 0.10], [0.88, 0.86, 0.36, -8, 'b', 0.08],
    [0.10, 0.90, 0.24, 10, 'v', 0.09], [0.50, 1.04, 0.30, 4, 'v', 0.05], [0.70, 0.40, 0.14, 20, 'b', 0.05], [0.28, 0.48, 0.12, -18, 'v', 0.05],
  ],
};

function rounded(c, x, y, w, h, r){
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/* paint the backdrop into c (w x h) */
export function paintBackdrop(c, w, h){
  const k = h / 1080, B = BACKDROP, C = colours();
  c.fillStyle = C.white; c.fillRect(0, 0, w, h);
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, C.blue); g.addColorStop(1, C.violet);
  c.save(); c.globalAlpha = B.wash; c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
  const r = c.createRadialGradient(w / 2, h * 0.52, 0, w / 2, h * 0.52, Math.max(w, h) * 0.55);
  r.addColorStop(0, palAlpha('earth.snow', B.glow)); r.addColorStop(1, palAlpha('earth.snow', 0));
  c.fillStyle = r; c.fillRect(0, 0, w, h);
  for (const [x, y, s, turn, col, a] of B.squares){
    const S = s * h;
    c.save(); c.globalAlpha = a; c.translate(x * w, y * h); c.rotate(turn * Math.PI / 180);
    c.fillStyle = col === 'b' ? C.blue : C.violet; rounded(c, -S / 2, -S / 2, S, S, S * 0.26); c.fill();
    c.restore();
  }
}

const kept = new Map();
export function orlisBackdrop({ w = 1920, h = 1080 } = {}){
  if (typeof document === 'undefined') return null;
  const key = `${w}x${h}`;
  if (kept.has(key)) return kept.get(key);
  try {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext && cv.getContext('2d'); if (!c) return null;
    paintBackdrop(c, w, h);
    kept.set(key, cv); while (kept.size > 2) kept.delete(kept.keys().next().value);
    return cv;
  } catch { return null; }
}
