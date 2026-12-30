/* Square covers for the tiles of Home and All games (decision 0100): a game's cover art drawn square. Since 2026-12-14 (the owner: "make the titles consistent", mock-up D) the art carries no
   painted title: the tile shows the game's name itself, in the app's font, bottom left, the same on every tile (ui/menu/home.css .htile.covered .hname), so it is never cut off.

     squareSize()            the pixel size to draw them at: twice the tile's size on screen (1:1 tile about 290 px at 1920 x 1080, so 576), and more as the screen grows, so 4K stays crisp
     squareOf(g)             { cover, generated } | null: the cover as an address (a picture file, or a JPEG data: URL), if it is made yet
     makeSquare(g)           make it now (drawn once, kept in memory by game, version, name and size)
     makeSquares(games, cb)  make the missing ones one at a time between frames, cb(g) as each is ready; { stop() }

   A built-in game shows its cover picture (covers.js coverPics: drawn once by tools/cover-pictures.mjs, cut close on its hero, 0174), nothing to draw; with the Art picker showing other versions
   its art is drawn here instead (by its game's code, loaded then); a game made in Create draws its world (made-game.js); any other uses the art its tile already saved (shots.js) cut to fill, else the
   generated art in its look's colours (no painted title: the tile names it). A generated stand-in gives way to the real picture once that has been saved. */
import { makeCover, hasArt, generatedArt, coverPics, liveArt, liveNow, drawCover } from '../../toolbox/covers.js';
import { shotImage, looks } from '../../toolbox/shots.js';
import { madeCover } from '../../create/made-game.js';

/* Home's tile, in units of the screen's height / 100 (ui/menu/home.css --tile): 26.7 units is 288 px at 1080 high, so six fit across with 1.5-unit gaps */
export const TILE_U = 26.7;
const screenH = () => (typeof innerHeight === 'number' && innerHeight > 0 ? innerHeight : 1080);
const ratio = () => (typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1);
export function squareSize(){
  const px = TILE_U * screenH() * ratio() / 100 * 2;
  return Math.max(384, Math.min(1536, Math.round(px / 32) * 32));
}

const kept = new Map();
const keyOf = (g, size) => `${g.id}@${(g.store && g.store.version) || ''}@${g.name}@${size}`;
const url = (cv) => { try { return cv.toDataURL('image/jpeg', 0.86); } catch { return null; } };

export function squareOf(g, size = squareSize()){
  if (!g) return null;
  if (g.made && g.made.creation){
    const u = madeCover(g.made.creation, size, size);
    return u ? { cover: u, generated: false } : null;
  }
  const p = coverPics(g.id);
  if (p) return { cover: p.square, generated: false };
  const e = kept.get(keyOf(g, size));
  if (!e) return null;
  return e.generated && !hasArt(g.id) && shotImage(g) ? null : e;      /* (the real picture has arrived: make it again) */
}

export function makeSquare(g, size = squareSize()){
  if (!g || typeof document === 'undefined') return null;
  if (g.made && g.made.creation) return squareOf(g, size);
  const had = squareOf(g, size); if (had) return had;
  let made = null, generated = false;
  try {
    if (hasArt(g.id)){
      if (!liveNow(g.id)){ liveArt(g.id); return null; }      /* (drawn live: makeSquares waits for its code) */
      made = drawCover(g, { w: size, h: size, close: true });      /* (cut close on the game's hero, 0174) */
    } else {
      const im = shotImage(g);
      generated = !im;
      made = makeCover(g, { art: im || generatedArt(looks(g), size, size), accent: g.accent, w: size, h: size });
    }
  } catch { made = null; }
  const cover = made && url(made.art);        /* (the art without its painted title: the tile names the game) */
  if (!cover) return null;
  const e = { cover, generated };
  kept.set(keyOf(g, size), e);
  return e;
}
export const forgetSquares = () => kept.clear();

export function makeSquares(games, onReady = () => {}, { size = squareSize(), gap = 120 } = {}){
  const todo = games.filter(g => g && !squareOf(g, size));
  let stopped = false, timer = null;
  const next = () => {
    timer = null;
    if (stopped || !todo.length) return;
    const g = todo[0];
    if (hasArt(g.id) && !liveNow(g.id)){ liveArt(g.id).then(next, () => { stopped = true; }); return; }
    todo.shift();
    try { if (makeSquare(g, size)) onReady(g); } catch { /* (a cover that cannot be drawn leaves the tile's gradient) */ }
    timer = setTimeout(next, gap);
  };
  timer = setTimeout(next, 0);
  return { stop(){ stopped = true; if (timer) clearTimeout(timer); } };
}
/* has a tile's picture file loaded (Home waits a moment for the ones on screen, 0188)? Asking starts loading it */
const opened = new Map();
export function pictureReady(src){
  if (!src || src.startsWith('data:') || typeof Image === 'undefined') return true;
  if (!opened.has(src)){ const im = new Image(); im.src = src; opened.set(src, im); }
  return opened.get(src).complete;
}
