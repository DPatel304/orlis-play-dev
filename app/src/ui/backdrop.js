/* The Orlis backdrop (decision 0117): the ONE plain, branded screen every game passes through on its way in and on its way out.

   Owner, 2026-12-07: Ready, Set, GO over a blurred picture of the game "flips" to a game that looks different, and the tile zoom and the shrink home were not generic enough. So no game is
   previewed any more: whatever is on screen fades to this backdrop, How to play and Ready... Set... GO! happen on it, and after GO it fades into the game. Leaving a game (Home, Back to
   Create) fades to it and then into the next screen. The same for every game: the built-in ones, LABS, sandboxed, downloaded and those made in Create.

   The picture: a soft wash from pale Orlis blue to pale Orlis violet (style.css --blue and --violet, 20 per cent over white), a few large, very faint rounded squares (the logo's own shape), and the logo
   (the two squares and "Orlis Play") small at the top centre, clear of Cubo, the hint line, the lettering and the avatars. It never moves, so it is a safe screen to hold while the camera
   starts and the main thread is blocked (0089).

     orlisBackdrop({ w, h })  ->  a canvas (w x h), made once per size and kept */
import { tok } from './brand.js';
import { color as pal, alpha as palAlpha } from '../games/assets/palette.js';
/* the brand's own colours, from style.css (--blue, --violet, --ink); the palette's nearest where there is no page */
const colours = () => ({ blue: tok('--blue', pal('fav.sky')), violet: tok('--violet', pal('fav.purple')), ink: tok('--ink', pal('shade.ink')), white: pal('earth.snow') });
export const BACKDROP = {
  wash: 0.2,                                    /* the wash: Orlis blue (top left) to Orlis violet (bottom right), this strong over white */
  glow: 0.55,                                   /* a soft white light in the middle */
  logoY: 92, logoSize: 46,                      /* the logo's middle line and its lettering size in a 1080-high picture */
  /* the faint squares: [x, y (fractions of the picture), size (of its height), turn (degrees), blue or violet, opacity] */
  squares: [
    [0.06, 0.20, 0.30, -12, 'b', 0.10], [0.92, 0.12, 0.26, 14, 'v', 0.10], [0.88, 0.86, 0.36, -8, 'b', 0.08],
    [0.10, 0.90, 0.24, 10, 'v', 0.09], [0.50, 1.04, 0.30, 4, 'v', 0.05], [0.70, 0.40, 0.14, 20, 'b', 0.05], [0.28, 0.48, 0.12, -18, 'v', 0.05],
  ],
};
const FONT = '"Outfit", system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

function rounded(c, x, y, w, h, r){
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/* the logo's two squares (brand.js twoSquares, the same 100 x 100 drawing), s pixels across, its top left at (x, y) */
function twoSquares(c, x, y, s, C){
  const k = s / 100;
  c.save(); c.translate(x, y); c.scale(k, k);
  c.fillStyle = C.blue; rounded(c, 4, 40, 56, 56, 15); c.fill();
  c.translate(66, 34); c.rotate(10 * Math.PI / 180); c.translate(-66, -34);
  c.fillStyle = C.violet; rounded(c, 40, 8, 52, 52, 14); c.fill();
  c.restore();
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
  /* the logo, small, top centre */
  const fs = B.logoSize * k, mark = fs * 1.25, gap = fs * 0.32, cy = B.logoY * k;
  c.save();
  c.font = `800 ${Math.round(fs)}px ${FONT}`; c.textBaseline = 'middle';
  const wOrlis = c.measureText ? c.measureText('Orlis ').width : fs * 2.6, wPlay = c.measureText ? c.measureText('Play').width : fs * 2.1;
  const total = mark + gap + wOrlis + wPlay, x0 = (w - total) / 2;
  twoSquares(c, x0, cy - mark / 2, mark, C);
  const tx = x0 + mark + gap;
  c.fillStyle = C.ink; c.fillText('Orlis ', tx, cy);
  const pg = c.createLinearGradient(tx + wOrlis, 0, tx + wOrlis + wPlay, 0); pg.addColorStop(0, C.blue); pg.addColorStop(1, C.violet);
  c.fillStyle = pg; c.fillText('Play', tx + wOrlis, cy);
  c.restore();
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
    /* (kept only once the logo's lettering is in its own font: a picture made before Outfit has loaded is made again next time) */
    let fontIn = true; try { fontIn = !document.fonts || document.fonts.check(`800 ${Math.round(BACKDROP.logoSize * h / 1080)}px "Outfit"`); } catch { fontIn = true; }
    if (fontIn) kept.set(key, cv); while (kept.size > 2) kept.delete(kept.keys().next().value);
    return cv;
  } catch { return null; }
}
