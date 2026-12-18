/* The pop-out layer of a lit tile (decision 0100): the pieces of a game's cover that step out of the tile, built from the game's cover recipe (cover-art.js `popoutOf`). Off since 0181: Home loads this, with the recipes, only if it is switched back on.

     popLayer(id)  ->  { el, pieces } | null     null: the game has no pop-out (hidden games, Store games and made games simply grow)

   `el` is a layer that sits over the tile, not clipped by it (the tile's own picture is clipped; this is a child of the tile, after it), drawn at the tile's size: each piece is a small canvas drawn once
   at the screen's own resolution and placed by the recipe's poses, in the page's units (var(--u), a hundredth of the screen's height), so the layer needs no measuring. The motion is plain CSS
   (clean-home.css): the pieces move from their tucked pose to their stepped-out pose, with a short stagger, over about 0.25 s when the tile is lit (`.htile.on`), and back when it is not; the browser
   runs it, so a busy page cannot stall it. Home builds the layer when a tile is first lit and drops it a little after the tile loses the light; with Calmer motion it builds none. */
import { popoutOf, closeOf, closePose } from './cover-art.js';
export { popoutOf };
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
  const crop = closeOf(id);
  const tile = TILE_U * screenH() * ratio() / 100;           /* the tile's width in device pixels */
  const q = 1.5;                                             /* a little over the tile's own pixels: the pieces are drawn bigger than the tile when stepped out */
  const pieces = rec.pieces.map((p) => {
    const cv = document.createElement('canvas');
    cv.className = 'pp' + (p.vacate ? ' vac' : '');
    cv.width = Math.max(8, Math.round(p.w * tile * q)); cv.height = Math.max(8, Math.round(p.h * tile * q));
    let c = null; try { c = cv.getContext && cv.getContext('2d'); } catch { c = null; }
    if (c){ try { p.draw(c, cv.width, cv.height); } catch { /* (a piece that cannot be drawn is left empty) */ } }
    const pw = p.w * TILE_U, ph = p.h * TILE_U, o = p.out, t = closePose(p.tucked, crop);     /* (tucked where it sits in the close-up the tile shows, 0174) */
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

/* The title and the pop-out never meet (owner, 2026-12-04; 0098's "a focused first tile never covers its title", now also for the pieces): the first tile's pieces (balloons, a ball, wings) step out over
   the row's small title, which sits above the tile's left edge. Where they would, the title slides right until it is clear of every piece it would touch, and slides back when the tile loses the light.
   `titleShift(id, { width })` is in page units: how far the title must move (0: clear already). It uses the recipe's stepped-out poses, the lit tile's rise and growth and the bob, so it needs no measuring
   (the test DOM has no layout), and it is generous: each piece's whole picture box, turned and grown as its pose says, counts. width: the title's text width (units). */
export const TITLE = { top: -9.5, text: 3.4, gap: 1.6, lift: 0.93, grow: 1.1, bob: 0.5 };      /* (clean-home.css .hlab: top -9.5 above the tile, 2.8 font; .htile.on: rise .93, scale 1.1 about the bottom middle) */
export function pieceBoxes(rec){
  const W = TILE_U;
  return rec.pieces.map((p) => {
    const o = p.out, pw = p.w * W, ph = p.h * W, ax = o.x * W, ay = o.y * W;       /* the anchor's place on the tile (units) */
    const c = Math.cos(o.rot), s = Math.sin(o.rot);
    const xs = [], ys = [];
    for (const [cx, cy] of [[0, 0], [pw, 0], [0, ph], [pw, ph]]){
      const dx = (cx - p.ax * pw) * o.scale, dy = (cy - p.ay * ph) * o.scale;
      xs.push(ax + dx * c - dy * s); ys.push(ay + dx * s + dy * c);
    }
    /* the lit tile grows about its bottom middle and rises (the layer is its child) */
    const gx = (x) => W / 2 + (x - W / 2) * TITLE.grow, gy = (y) => W + (y - W) * TITLE.grow - TITLE.lift - TITLE.bob;
    return { l: gx(Math.min(...xs)), r: gx(Math.max(...xs)), t: gy(Math.min(...ys)), b: gy(Math.max(...ys)) };
  });
}
export function titleShift(id, { width = 20 } = {}){
  const rec = popoutOf(id);
  if (!rec) return 0;
  const y0 = TITLE.top, y1 = TITLE.top + TITLE.text;               /* the words' band, from the tile's top (units; up is negative) */
  const boxes = pieceBoxes(rec).filter(b => b.t < y1 && b.b > y0);
  let shift = 0;
  for (let again = true, n = 0; again && n < 12; n++){            /* (sliding past one piece can meet the next: go on until clear) */
    again = false;
    for (const b of boxes) if (b.l < shift + width + TITLE.gap && b.r > shift){ shift = b.r + TITLE.gap; again = true; }
  }
  return +shift.toFixed(2);
}
