/* The All games page's sections and how focus moves in them, with no DOM (so they can be tested): decision 0098.

   While a season is on (0150), the season's games come first, as their own section; then each world theme's games (Outer World), as theirs.
   Sections, in the same fixed order as Home's mood rows: Get moving, Play as a team, Head to head, Wind down, then Made by us. Each is a heading, a count and its tiles wrapping PER_LINE across.
   A section with no games is left out (and so is its mood button). The games are the family's installed and built-in ones (hidden ones left out), the latest played first, then by name;
   Made by us holds the family's made games. A game with several moods is in several sections.

   Focus is one of
     { sec, idx }        a tile: section number, place in it
     { chip: i }         the i-th mood button (the strip under the title; it jumps to its section)
     { top: 'back' | 'face' }   the Back pill and Cubo's face, top right
   Up and Down go between lines and on across sections (the same column when it can; the last tile of a shorter line); up from the first line reaches the mood buttons, up from them the top
   right; down goes back. Left and Right stay in the section (or the strip). */
import { MOODS, MOOD_TITLES, MADE_TITLE } from './moods.js';
import { moodItems } from './home-model.js';

export const PER_LINE = 6;
export const SECTION_IDS = [...MOODS, 'made'];

export function sectionsOf({ pool = [], made = [], played = {}, last = null, season = null, worlds = [] } = {}){
  /* the family's made games with moods (from their recipe, 0098's madeMoods) are in the mood sections too, as well as in Made by us */
  const by = moodItems({ pool: pool.concat(made), played, last });
  const out = [];
  /* while a season is on (0150), its games lead the page (Home's season tile opens here): season { title, games } from season-games.js */
  if (season && season.games && season.games.length) out.push({ id: 'season', title: season.title, items: season.games.map(g => ({ kind: 'game', g })) });
  /* the world themes (season-games.js worldSections): { id, title, games }, each its own section, id 'world' */
  for (const w of worlds) if (w && w.games && w.games.length) out.push({ id: 'world', world: w.id, title: w.title, items: w.games.map(g => ({ kind: 'game', g })) });
  for (const m of MOODS) if (by[m].length) out.push({ id: m, title: MOOD_TITLES[m], items: by[m] });
  const mine = made.map(g => ({ kind: 'game', g, made: true }));
  if (mine.length) out.push({ id: 'made', title: MADE_TITLE, items: mine });
  return out;
}

/* how many lines a section's tiles make */
export const linesOf = (n) => Math.ceil(n / PER_LINE);

/* One step of focus. `col`: the column kept while going up and down (null: this tile's own). Returns the new focus, or null (nowhere to go). */
export function gridStep(sections, pos, dir, col = null){
  if (!sections.length || !pos) return null;
  if (pos.top){
    if (dir === 'left') return pos.top === 'face' ? { top: 'back', from: pos.from } : null;
    if (dir === 'right') return pos.top === 'back' ? { top: 'face', from: pos.from } : null;
    if (dir === 'down') return { chip: Math.min(pos.from || 0, sections.length - 1) };
    return null;
  }
  if (pos.chip !== undefined){
    if (dir === 'left') return pos.chip > 0 ? { chip: pos.chip - 1 } : null;
    if (dir === 'right') return pos.chip < sections.length - 1 ? { chip: pos.chip + 1 } : null;
    if (dir === 'down') return { sec: pos.chip, idx: 0 };
    if (dir === 'up') return { top: 'back', from: pos.chip };
    return null;
  }
  const { sec, idx } = pos, n = sections[sec].items.length, line = Math.floor(idx / PER_LINE), c = col == null ? idx % PER_LINE : col;
  if (dir === 'left') return idx > 0 ? { sec, idx: idx - 1 } : null;
  if (dir === 'right') return idx < n - 1 ? { sec, idx: idx + 1 } : null;
  if (dir === 'down'){
    if (line + 1 < linesOf(n)) return { sec, idx: Math.min((line + 1) * PER_LINE + c, n - 1) };
    if (sec + 1 < sections.length) return { sec: sec + 1, idx: Math.min(c, sections[sec + 1].items.length - 1) };
    return null;
  }
  if (dir === 'up'){
    if (line > 0) return { sec, idx: (line - 1) * PER_LINE + c };
    if (sec > 0){ const m = sections[sec - 1].items.length; return { sec: sec - 1, idx: Math.min((linesOf(m) - 1) * PER_LINE + c, m - 1) }; }
    return { chip: sec };
  }
  return null;
}

/* Home's world doors (the owner, 2026-12-15, "option 5"): one door per section of the All games page (sectionsOf), at most `max`, the season first, then the moods, Made by us, then the world
   themes while there is room. Each opens the All games page with only its section (all-games.js `only`). A player who may make games and has made none gets a Made by us door that opens Create.
     sections  sectionsOf();  isNew  (id) -> is the game new this week (its door counts them);  canMake  may this player make games
   Each door: { key (the section: 'season', a mood, 'made' or 'world:<id>'), sec (its colour's id), title, n (games), fresh (new games), games (the first four), make }
   Its picture is ONE cover, games[0] (the owner, 2026-12-16, "go with one picture": four covers felt busy): the first of its games that no door before it leads
   with, so two doors never show the same game (Pop Party is in Get moving and in Head to head). */
export function doorItems(sections = [], { isNew = () => false, canMake = false, max = 6 } = {}){
  const door = (s) => ({ key: s.id === 'world' ? 'world:' + s.world : s.id, sec: s.id, title: s.title, n: s.items.length,
    fresh: s.items.filter(i => i.g && isNew(i.g.id)).length, games: s.items.map(i => i.g).filter(Boolean).slice(0, 4) });
  const by = (id) => sections.filter(s => s.id === id);
  const order = [...by('season'), ...MOODS.flatMap(by), ...by('made')];
  const out = order.map(door);
  if (!by('made').length && canMake) out.push({ key: 'made', sec: 'made', title: MADE_TITLE, n: 0, fresh: 0, games: [], make: true });
  for (const w of by('world')) if (out.length < max) out.push(door(w));
  const led = new Set();
  return out.slice(0, max).map(d => {
    const k = d.games.findIndex(g => !led.has(g.id));
    const games = k > 0 ? [d.games[k], ...d.games.filter((_, j) => j !== k)] : d.games;
    if (games[0]) led.add(games[0].id);
    return { ...d, games };
  });
}
