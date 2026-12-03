/* A game's cover at full-screen size (decision 0095): the picture that the tile zooms into, that waits there while the camera starts (the loading screen), and that softens into
   the How to play screen's background. One call makes everything that picture needs:

     fullCover(g, { w, h })  ->  { art, cover, w, h } | null
        art    a canvas: the game's art with no title
        cover  a canvas: the same with the game's own title lettering (covers.js's TITLES, in the game's colour) and its foot shade, exactly as on the tile and in Discover
   (both w x h; the screen's own shape, so nothing is cropped or stretched)

   A built-in game draws its own art at that size (covers.js). A game made in Create draws its world and pieces. Any other game (one downloaded, one with no painted art) uses the art its
   tile already shows - the saved picture - or, failing that, the generated art in its look's colours, with the title on it as every cover has. So every game that launches through
   launch.begin has one. The last two are kept (they are 8 MB each at 1920 x 1080), so Play again and the next pick of the same game cost nothing. */
import { makeCover, hasArt, generatedArt } from './covers.js';
import { shotImage, looks } from './shots.js';
import { madeCoverLayers } from '../create/made-game.js';

const keep = [];
const keyOf = (g, w, h) => `${g.id}@${(g.store && g.store.version) || ''}@${g.name}@${w}x${h}@${g.made ? JSON.stringify(g.made.creation && g.made.creation.picks || '') + (g.made.creation && g.made.creation.updatedAt || '') : ''}`;

export function fullCover(g, { w = 1920, h = 1080 } = {}){
  if (!g || typeof document === 'undefined') return null;
  const key = keyOf(g, w, h), hit = keep.find(k => k.key === key);
  if (hit) return hit.made;
  let made = null;
  try {
    if (g.made && g.made.creation){
      made = madeCoverLayers({ ...g.made.creation, name: g.name }, w, h);
    } else if (hasArt(g.id)){
      made = makeCover(g, { w, h });
    } else {
      /* the art its tile shows (when it has decoded by now), else the generated art in its look's colours */
      const im = shotImage(g);
      made = makeCover(g, { art: im || generatedArt(looks(g), w, h), accent: g.accent, w, h });
    }
  } catch { made = null; }
  if (!made) return null;
  const out = { art: made.art, cover: made.cover, w, h };
  keep.push({ key, made: out }); while (keep.length > 2) keep.shift();
  return out;
}
export const forgetCovers = () => { keep.length = 0; };
