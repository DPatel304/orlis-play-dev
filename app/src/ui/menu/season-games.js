/* The season's games (0150): a short, hand-picked list for each season. They fill Home's trending games (home-model.js trendingGames) when the family
   has played too little to fill them, in this order.
   Only the family's games show (what is on this PC, hidden ones left out), so the lists can name games still in LABS: they show once those reach Home.
   The owner can change a list here at any time; a game can be in more than one season. */
import { SEASONS } from '../../toolbox/home-theme.js';

export const SEASON_GAMES = {
  winter: ['snowman-rescue', 'sky-painter', 'glow-beats', 'pop-party', 'pips-way-home', 'tumble-town'],
  spring: ['apple-catch', 'sky-painter', 'pop-party', 'strike-a-pose', 'paint-plane', 'tiny-dash'],
  summer: ['white-water', 'keep-it-up', 'ptero-flight', 'big-swing', 'lost-alien-ship'],
  autumn: ['leaf-pile', 'save-the-harvest', 'apple-catch', 'tumble-town', 'pop-party']
};
/* The three Featured games for each season (the owner, 2026-12-15: "pop party, sky painter, and rapid riders can be featured games. I'll pick 3 featured games for each
   theme"): the first one on this PC is Home's big game when BIG_PICK is not here. Change a list here to change what Home features. Spring and Summer are the owner's picks; the other seasons have the
   same three until the owner picks theirs. */
export const SEASON_FEATURED = {
  winter: ['pop-party', 'sky-painter', 'white-water'],
  spring: ['pop-party', 'apple-catch'],                         /* (the owner, 2026-12-16: "spring: pop party, apple catch") */
  summer: ['keep-it-up', 'big-swing'],                          /* (the owner, 2026-12-16: "summer: keep it up, big swing") */
  autumn: ['pop-party', 'sky-painter', 'white-water']
};
/* The game in the box's big spot, whatever the season, also when it is the game last played (the owner, 2026-12-29, 0287); the season's Featured games follow it. null gives them the spot back. */
export const BIG_PICK = 'turbo-cubo';
/* the games that can have the big spot: only these have a big cover picture (after a change here run tools/cover-pictures.mjs) */
export const BIG_GAMES = [...new Set([BIG_PICK, ...Object.values(SEASON_FEATURED).flat()])].filter(Boolean);
/* The owner's picks for Home's trending games (0289): they lead them in this order, whatever the season (the big game is left out). Now the games for the playtest with
   friends on 2026-12-30, in playing order, then the spares (the owner, 2026-12-29, 0286). An empty list leaves them to the family's own games. */
export const ROW_PICKS = ['pop-party', 'robot-rope', 'telephone-dance', 'two-headed-cubo', 'turbo-cubo',
  'crowd-cubo', 'museum-heist', 'paint-plane', 'crumbs', 'sandcastle-guard', 'glow-beats'];
/* the family's games among `ids`, in that order, each once */
const listed = (ids, pool) => [...new Set(ids)].map(id => pool.find(g => g && g.id === id)).filter(Boolean);
export const rowPicks = (pool = []) => listed(ROW_PICKS, pool);
/* the family's games among the big pick and the season's Featured three, in order (none for no season) */
export function featuredGames(season, pool = []){
  return SEASONS.includes(season) ? listed([BIG_PICK, ...(SEASON_FEATURED[season] || [])], pool) : [];
}
export const SEASON_TITLES = { winter: 'Winter games', spring: 'Spring games', summer: 'Summer games', autumn: 'Autumn games' };

/* the family's games for a season, in the list's order (each once); none for no season */
export function seasonGames(season, pool = []){
  return SEASONS.includes(season) ? listed(SEASON_GAMES[season], pool) : [];
}

/* World themes (the owner, 2026-12-13: Dino Valley and Strange Planet made one "Outer World"): a place, not a time of year, so a world never takes over
   Home's backdrop the way a season does; its games are a section of their own in All games, after the season's. More worlds (the Playroom, Candy Town)
   can join here. */
export const WORLD_GAMES = { outer: ['ptero-flight', 'lost-alien-ship', 'last-known-position'] };
export const WORLD_TITLES = { outer: 'Outer World' };

/* every world with at least two of the family's games (one game is no group): [{ id, title, games }] in WORLD_GAMES' order */
export function worldSections(pool = []){
  const by = new Map(pool.filter(Boolean).map(g => [g.id, g]));
  return Object.entries(WORLD_GAMES).map(([id, ids]) => ({ id, title: WORLD_TITLES[id], games: [...new Set(ids)].map(i => by.get(i)).filter(Boolean) })).filter(w => w.games.length >= 2);
}
