/* The season's games (0150): a short, hand-picked list for each season, for the season tile in Home's bento row and the season's section at the top of All games.
   Only the family's games show (what is on this PC, hidden ones left out), so the lists can name games still in LABS: they show once those reach Home.
   The owner can change a list here at any time; a game can be in more than one season. */
import { SEASONS } from './home-theme.js';

export const SEASON_GAMES = {
  winter: ['snowman-rescue', 'sky-painter', 'glow-beats', 'pop-party', 'pips-way-home', 'tumble-town'],
  spring: ['apple-catch', 'sky-painter', 'pop-party', 'paint-plane', 'tiny-dash'],
  summer: ['white-water', 'keep-it-up', 'ptero-flight', 'big-swing', 'lost-alien-ship'],
  autumn: ['leaf-pile', 'save-the-harvest', 'apple-catch', 'tumble-town', 'pop-party']
};
export const SEASON_TITLES = { winter: 'Winter games', spring: 'Spring games', summer: 'Summer games', autumn: 'Autumn games' };

/* the family's games for a season, in the list's order (each once); none for no season */
export function seasonGames(season, pool = []){
  if (!SEASONS.includes(season)) return [];
  const by = new Map(pool.filter(Boolean).map(g => [g.id, g]));
  return [...new Set(SEASON_GAMES[season])].map(id => by.get(id)).filter(Boolean);
}
