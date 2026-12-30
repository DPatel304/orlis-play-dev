/* One list of games (the owner, 2026-12-14: "get rid of the concept of a store and show all games as one"). Home and All games show every game the family can play,
   the ones on this PC and the ones on the family's Orlis server alike. A game not on this PC yet is a stand-in that knows its server entry (`discover`); it wears a small
   download mark, and the first time it is picked it is downloaded (library.install), with its progress on the tile, and then it starts. A game file is only its code
   and its description (about 25 to 45 KB packed; the art is the app's own), so this takes well under a second on a home connection.

   A grown-up can hide any game from Home and All games (Settings > Games > Choose games): kept on this PC, see family-hidden.js. */
import { library, isBuiltIn } from './library.js';
import { week } from './week.js';
import { color } from '../games/assets/palette.js';
import { cleanMoods } from './moods.js';

/* A server game not on this PC yet: a stand-in for it (its name, colour, cover and moods, from the server's list). With no moods of its own it goes in Get moving,
   so it still shows somewhere (every Orlis game is a moving game). */
export const standIn = (e) => {
  const moods = cleanMoods(e.moods);
  return { id: e.id, name: e.name, theme: e.theme || null, accent: (e.icon && e.icon.cols && e.icon.cols[0]) || color('fav.purple'),
    moods: moods.length ? moods : ['move'],
    store: { icon: e.icon, blurb: e.blurb, version: e.version, cover: e.cover || '', moods, kind: e.kind }, discover: e };
};

/* The server's games that are not on this PC and not already in `pool`, as stand-ins, filtered by `show` (the same hiding rules as the games that are here). */
export function notHereGames({ pool = [], show = () => true, entries = (week.store && week.store.games) || [] } = {}){
  const here = new Set(pool.map(g => g.id));
  return entries.filter(e => e && e.id && e.version && !e.draft && !e.submission && !library.installed.has(e.id) && !here.has(e.id) && !isBuiltIn(e.id))
    .map(standIn).filter(show);
}

/* Picked: a stand-in is downloaded first (its progress on the tile `el`: --got and data-got, and the "getting" class), then the real game is answered.
   A game already here is answered as it is. Throws with a message a family can read when the download fails. */
export async function getFirst(g, el = null){
  if (!g || !g.discover) return g;
  if (el) el.classList.add('getting');
  try {
    return await library.install(g.discover, (p) => { if (!el) return; const pct = `${Math.round(p * 100)}%`; el.style.setProperty('--got', pct); el.dataset.got = pct; });
  } finally {
    if (el){ el.classList.remove('getting'); el.style.removeProperty('--got'); delete el.dataset.got; }
  }
}
