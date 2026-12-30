/* Moods (decision 0098): the fixed categories every game belongs to, the same every time you play and the same for every family. Never by time of day.
   A game says which it is in `moods` (a list, in this order): built-in games on the game object, Store games in the manifest (the owner can adjust it when approving),
   games made from pictures from their recipe where it maps. The server holds the same set (server/src/orlis-file.js MOODS). */

export const MOODS = ['move', 'team', 'versus', 'calm'];
export const MOOD_TITLES = { move: 'Get moving', team: 'Play as a team', versus: 'Head to head', calm: 'Wind down' };
/* What you do in a game: each is one kind (`kind` in its orlis.json), shown as rows of their own once there are enough games (home-model.js groupRows) */
export const KINDS = { dance: 'Dance', race: 'Races', sport: 'Sports', jump: 'Jump and dodge', pop: 'Pop and catch', build: 'Build and make', adventure: 'Adventures' };
export const kindOf = (g) => { const k = g && (g.kind || (g.store && g.store.kind)); return KINDS[k] ? k : null; };
/* the made-by-us section is not a mood: it is every game made here */
export const MADE_TITLE = 'Made by us';

/* a list of moods, cleaned: only the fixed ones, once each, in the fixed order */
export const cleanMoods = (list) => (Array.isArray(list) ? MOODS.filter(m => list.includes(m)) : []);
/* is it a whole, valid list (nothing outside the set, no repeats)? */
export const validMoods = (list) => Array.isArray(list) && list.every(m => MOODS.includes(m)) && new Set(list).size === list.length;
/* a game's moods (a game with none is in no mood row, only in the page's other places) */
export const moodsOf = (g) => cleanMoods(g && (g.moods || (g.store && g.store.moods)));

/* The games with one mood, for a Home row or an All games section: the family's games (the caller leaves out hidden ones), the most recently played first, then the rest by name.
   `played` { id: when } (larger is later); `last` the id of the game last played (it counts as the latest). Stable: the same input gives the same order. */
export function moodGames(mood, { pool = [], played = {}, last = null } = {}){
  const at = (g) => (g.id === last ? Infinity : (played[g.id] > 0 ? played[g.id] : 0));
  const seen = new Set();
  return pool.filter(g => g && !seen.has(g.id) && seen.add(g.id) && moodsOf(g).includes(mood))
    .sort((a, b) => (at(b) - at(a)) || String(a.name).localeCompare(String(b.name)) || String(a.id).localeCompare(String(b.id)));
}

/* Moods for a game made from pictures, from its recipe (create/recipe.js picks): "Together" is a team game, "Who wins?" head to head; a Collect or Dodge job moves the whole body.
   A Keep up or Stack job adds nothing by itself. Where nothing maps: none. */
export function madeMoods(creation){
  const picks = (creation && creation.picks) || {};
  const jobs = (picks.things || []).map(t => t && t.job);
  const out = [];
  if (jobs.some(j => j === 'collect' || j === 'dodge')) out.push('move');
  if (picks.mode === 'versus') out.push('versus'); else if (picks.mode === 'together') out.push('team');
  return cleanMoods(out);
}
