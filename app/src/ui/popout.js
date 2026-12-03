/* The pop-out layer of a lit tile (decision 0100): the pieces of a game's cover that step out of the tile, built from the game's cover recipe (covers.js `popoutOf`).

     popLayer(id)  ->  { el, pieces } | null     null: the game has no pop-out (hidden games, Store games and made games simply grow)

   `el` is a layer that sits over the tile, not clipped by it (the tile's own picture is clipped; this is a child of the tile, after it), drawn at the tile's size: each piece is a small canvas drawn once
   at the screen's own resolution and placed by the recipe's poses, in the page's units (var(--u), a hundredth of the screen's height), so the layer needs no measuring. The motion is plain CSS
   (clean-home.css): the pieces move from their tucked pose to their stepped-out pose, with a short stagger, over about 0.25 s when the tile is lit (`.htile.on`), and back when it is not; the browser
   runs it, so a busy page cannot stall it. Home builds the layer when a tile is first lit and drops it a little after the tile loses the light; with Calmer motion it builds none. */
import { popoutOf } from './covers.js';
import { TILE_U } from './squares.js';

const SECS = 0.25;                 /* the pop-out's length: clean-home.css .popl .pp */
const screenH = () => (typeof innerHeight === 'number' && innerHeight > 0 ? innerHeight : 1080);
const ratio = () => (typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1);
const n = (x) => +x.toFixed(4);

export function popLayer(id){
  const rec = popoutOf(id);
  if (!rec || typeof document === 'undefined') return null;
  const el = document.createElement('span');
  el.className = 'popl'; el.setAttribute('aria-hidden', 'true');
  const tile = TILE_U * screenH() * ratio() / 100;           /* the tile's width in device pixels */
  const q = 1.5;                                             /* a little over the tile's own pixels: the pieces are drawn bigger than the tile when stepped out */
  const pieces = rec.pieces.map((p) => {
    const cv = document.createElement('canvas');
    cv.className = 'pp' + (p.vacate ? ' vac' : '');
    cv.width = Math.max(8, Math.round(p.w * tile * q)); cv.height = Math.max(8, Math.round(p.h * tile * q));
    let c = null; try { c = cv.getContext && cv.getContext('2d'); } catch { c = null; }
    if (c){ try { p.draw(c, cv.width, cv.height); } catch { /* (a piece that cannot be drawn is left empty) */ } }
    const pw = p.w * TILE_U, ph = p.h * TILE_U, o = p.out, t = p.tucked;
    const st = cv.style;
    st.setProperty('width', `calc(var(--u)*${n(pw)})`); st.setProperty('height', `calc(var(--u)*${n(ph)})`);
    st.setProperty('left', `calc(var(--u)*${n(o.x * TILE_U - p.ax * pw)})`); st.setProperty('top', `calc(var(--u)*${n(o.y * TILE_U - p.ay * ph)})`);
    st.setProperty('transform-origin', `${n(p.ax * 100)}% ${n(p.ay * 100)}%`);
    st.setProperty('--t1', `translate(0px, 0px) scale(${n(o.scale)}) rotate(${n(o.rot)}rad)`);
    st.setProperty('--t0', `translate(calc(var(--u)*${n((t.x - o.x) * TILE_U)}), calc(var(--u)*${n((t.y - o.y) * TILE_U)})) scale(${n(t.scale)}) rotate(${n(t.rot)}rad)`);
    st.setProperty('--d', `${n((p.delay || 0) * SECS)}s`);
    el.appendChild(cv);
    return { el: cv, phase: piecePhase(p) };
  });
  return { el, pieces, vacate: !!rec.vacate };
}
/* each piece's own phase in the gentle bob (so they do not rise and fall together) */
const piecePhase = (p) => (p.out.x * 7.3 + p.out.y * 3.1) % 6.2832;
