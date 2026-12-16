/* The season's games (0150): a short, hand-picked list for each season. They are the row on Home under the box, after the Continue playing tile (the owner, 2026-12-16:
   "the rest will be featured games I will pick"), in this order: change a list here to change that row.
   Only the family's games show (what is on this PC, hidden ones left out), so the lists can name games still in LABS: they show once those reach Home.
   The owner can change a list here at any time; a game can be in more than one season. */
import { SEASONS } from './home-theme.js';

export const SEASON_GAMES = {
  winter: ['snowman-rescue', 'sky-painter', 'glow-beats', 'pop-party', 'pips-way-home', 'tumble-town'],
  spring: ['apple-catch', 'sky-painter', 'pop-party', 'strike-a-pose', 'paint-plane', 'tiny-dash'],
  summer: ['white-water', 'keep-it-up', 'ptero-flight', 'big-swing', 'lost-alien-ship'],
  autumn: ['leaf-pile', 'save-the-harvest', 'apple-catch', 'tumble-town', 'pop-party']
};
/* The three Featured games for each season (the owner, 2026-12-15: "pop party, sky painter, and rapid riders can be featured games. I'll pick 3 featured games for each
   theme"): Home's box shows the first two, in this order: the big spot and the wide one under the Family challenge (the owner, 2026-12-16, "two games"); a third is used only when one of the two is not on this PC. Change a list here to change what Home features. Spring and Summer are the owner's picks; the other seasons have the
   same three until the owner picks theirs. */
export const SEASON_FEATURED = {
  winter: ['pop-party', 'sky-painter', 'white-water'],
  spring: ['pop-party', 'apple-catch', 'strike-a-pose'],        /* (the owner, 2026-12-15: "Spring: Pop Party, Apple Catch, Toy Works") */
  summer: ['keep-it-up', 'big-swing', 'white-water'],          /* (the owner, 2026-12-15: "summer: keep it up, big swing, and rapid riders") */
  autumn: ['pop-party', 'sky-painter', 'white-water']
};
/* the family's games among the season's Featured three, in order (none for no season) */
export function featuredGames(season, pool = []){
  if (!SEASONS.includes(season)) return [];
  const by = new Map(pool.filter(Boolean).map(g => [g.id, g]));
  return [...new Set(SEASON_FEATURED[season] || [])].map(id => by.get(id)).filter(Boolean);
}
export const SEASON_TITLES = { winter: 'Winter games', spring: 'Spring games', summer: 'Summer games', autumn: 'Autumn games' };

/* the family's games for a season, in the list's order (each once); none for no season */
export function seasonGames(season, pool = []){
  if (!SEASONS.includes(season)) return [];
  const by = new Map(pool.filter(Boolean).map(g => [g.id, g]));
  return [...new Set(SEASON_GAMES[season])].map(id => by.get(id)).filter(Boolean);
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
