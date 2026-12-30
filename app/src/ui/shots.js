/* Each game's cover for its tile - its own art (its wide picture, covers.js) or, for a game
   without any, a picture of it playing - with its title on; and the art
   alone, for its banner when it has no trailer. Made once and kept (in
   memory, and between launches; by game and version, so a new version gets
   a new cover). */
import { loadGame } from '../games/index.js';
import { loadArt } from '../toolbox/art-slots.js';
import { makeCover, hasArt, svgImage, generatedArt, artImage } from '../toolbox/covers.js';

const KEY = 'orlis.covers3', MAX = 24;
const V = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';
const keyOf = (g) => `${g.id}@${(g.store && g.store.version) || V}`;
let saved = null;
const load = () => { if (saved) return saved; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { saved = {}; } return saved; };
const keep = () => { try { const ks = Object.keys(saved); while (ks.length > MAX) delete saved[ks.shift()]; localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
const images = new Map();
export const looks = (g) => (g.store && g.store.icon && g.store.icon.cols) || [g.accent || '#8b7cff', '#4cc3e8'];

/* the cover (title on), as a data: URL, if there is one yet */
export function shotOf(g){ const s = load()[keyOf(g)]; return (s && s.cover) || null; }
/* the art alone (no painted title), as a data: URL, if there is one yet: the home tiles' picture, which carry the game's name as words over it */
export function artOf(g){ const s = load()[keyOf(g)]; return (s && s.art) || null; }
/* A cover for a game, always (a promise of it): its saved one, else one made now (a built-in game's own art, or a generated one in its
   look's colours), so a picture never comes up empty. Only a built-in game's is kept; a creator's real cover is made later (makeShots),
   and a generated stand-in must not block it. */
export async function coverOf(g){
  const had = shotOf(g); if (had) return had;
  try {
    if (hasArt(g.id)){ const made = makeCover(g, { art: await artImage(g.id) }); return made && put(g, made, true) ? shotOf(g) : null; }
    const made = makeCover(g, { art: generatedArt(looks(g)), accent: g.accent });
    return made ? made.cover.toDataURL('image/jpeg', 0.8) : null;
  } catch { return null; }
}
/* the art alone, as an image, for painting a banner */
export function shotImage(g){
  const s = load()[keyOf(g)], url = s && s.art; if (!url) return null;
  if (!images.has(url)){ const im = new Image(); im.src = url; images.set(url, im); }
  const im = images.get(url);
  return im.complete && im.naturalWidth ? im : null;
}
function put(g, made, withArt){
  try {
    load()[keyOf(g)] = { cover: made.cover.toDataURL('image/jpeg', 0.8), art: withArt ? made.art.toDataURL('image/jpeg', 0.75) : null };
    keep();
    return true;
  } catch { return false; }
}
/* A Discover entry's cover, for its tile: one already made (it's been here
   before, or played), else made now from its art (built-in games) or its
   cover picture (a creator's: it comes with the entry, and is drawn a
   moment later - onReady(url) then). null: no cover yet (its tile keeps its
   icon art). */
export function coverFor(entry, onReady = () => {}){
  const g = { id: entry.id, name: entry.name, accent: entry.icon && entry.icon.cols && entry.icon.cols[0], store: { version: entry.version } };
  const had = shotOf(g);
  if (had) return had;
  if (hasArt(g.id) || entry.cover){
    (hasArt(g.id) ? artImage(g.id) : svgImage(entry.cover)).then(im => {
      const made = im && makeCover(g, { art: im, accent: g.accent });
      if (made && put(g, made, true)) onReady(shotOf(g));
    });
    return null;
  }
  /* no cover of its own: a generated one, in its look's colours, so every tile reads the same way */
  const gen = makeCover(g, { art: generatedArt((entry.icon && entry.icon.cols) || [g.accent || '#8b7cff', '#4cc3e8']), accent: g.accent });
  return gen && put(g, gen, true) ? shotOf(g) : null;
}
/* Make the missing ones, one at a time, between frames; onShot(game) as
   each is ready. Gives back a stop(). A game with a cover picture of its own
   (a creator's, downloaded or still in Discover) gets its cover from that;
   a downloaded one without gets it from its banner, once it's played. */
export function makeShots(games, onShot){
  const mine = (g) => g.store && g.store.cover;
  /* (a game with nothing of its own to make a cover from: one is generated) */
  const plain = (g) => !(g.store && g.store.cover) && (g.sandboxed || g.discover);
  const todo = games.filter(g => !hasArt(g.id) && !shotOf(g) && (mine(g) || plain(g) || (!g.sandboxed && !g.discover)));
  let stopped = false;
  const next = () => {
    if (stopped || !todo.length) return;
    const g = todo.shift();
    if (mine(g)){
      svgImage(g.store.cover).then(im => {
        const made = im && makeCover(g, { art: im, accent: g.accent });
        if (made && put(g, made, true)) onShot(g);
        if (!stopped) setTimeout(next, 120);
      });
      return;
    }
    if (!plain(g)){
      /* (a picture of it playing: the game's code and the trailer's, loaded for it) */
      Promise.all([import('../toolbox/trailer.js'), loadGame(g), loadArt()]).then(([{ still }]) => { const s = still(g), made = s && makeCover(g, { still: s, accent: g.accent }); if (made && put(g, made, true)) onShot(g); })
        .catch(() => {}).then(() => { if (!stopped) setTimeout(next, 120); });
      return;
    }
    const made = makeCover(g, { art: generatedArt(looks(g)), accent: g.accent });
    if (made && put(g, made, true)) onShot(g);
    setTimeout(next, 120);
  };
  setTimeout(next, 400);
  return () => { stopped = true; };
}
