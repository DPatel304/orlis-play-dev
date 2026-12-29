/* The home page's rows and focus, with no DOM (so they can be tested): decisions 0055 and 0058 (after 0045's one page), made calmer by 0097 and given fixed mood rows by 0098.

   Home's rows, top to bottom, the same for every family and every visit (0098; never by the time of day). A mood row with no games, and a row with nothing in it, is left out:
     play    "Play"          as 0097, ending with an "All games" tile (opens the All games page).
     fresh   "New for you"   as 0097.
     move, team, versus, calm   "Get moving", "Play as a team", "Head to head", "Wind down": the family's games with that mood (moods.js), the latest played first, then by name.
     made    "Made by us"    the family's made games, then open "+ Make a game" slots (it was 0097's "Create" row, renamed and moved last).
   (0097's description of the rows follows; its Create row is now `made`.)

   Play has up to three rows, top to bottom (0097; the old "Featured", "My library" and "Made by us" rows are gone, merged into these):
     play    "Play"          the game last played first, tagged "Play again"; then all the family's games (built in and installed from the Store), the
                             one played most recently first, the never-played last. No game twice (playItems()).
     fresh   "New for you"   two picks from the server's Featured rotation and the owner's pins (a game the family has not got, or has not played, first;
                             else games not played for a while), then the Discover tile (newForYou() makes the picks, homeRows() the row).
     create  "Create"        only for a grown-up who may create: the family's made games first (with the maker's face), then open "Make a game" slots,
                             three tiles at least (madeItems(), 0098). An open slot opens the Create page.
   A last, "Testing", comes only while a creator has put a game on this TV to try.
   There are no tabs and no logo on Home: Create and Discover are reached by their tiles, the profile by Cubo's face (tabsFor() still serves the Create page's own tabs).
   The Discover page (0055) uses the same rows and tiles: a row per category, from discoverRows().

   Focus is { row, col }. Left and right stay in the row; up and down change row, landing on the column last used there
   (clamped to the row's length). Up from the first row goes to the profile face (home.js). */

import { MOODS, MOOD_TITLES, MADE_TITLE, moodGames, moodsOf } from './moods.js';
import { giftRow } from './gift-rules.js';
import { SEASON_TITLES } from './season-games.js';
export const TITLES = { waiting: 'Waiting for your OK', gifts: '', play: 'Play', ways: '', bento: '', fresh: 'New for you', made: MADE_TITLE, ...MOOD_TITLES, testing: 'Testing', families: 'From other families', updates: 'Updates', grownups: 'Grown-ups' };
/* the fixed order of Home's rows (0098) */
export const ROW_ORDER = ['gifts', 'play', 'ways', 'fresh', ...MOODS, 'made', 'testing'];
/* the family's make slots (decision 0056): with this many made games none is open */
export const MAKE_SLOTS = 3;
/* how many picks "New for you" holds before its Discover tile */
export const FRESH_PICKS = 2;
/* the least tiles in the Made by us row (made games and open slots together) */
export const CREATE_MIN = 3;
/* how many rows keep the big hero: all of Home's (the page scrolls under it, 0097); Discover keeps it for its first row only */
export const PLAY_BIG = Infinity;

/* Where each row sits (0097, the owner's "active row bigger"; the numbers are from 0100's square tiles): a row's `y` is where its TILES begin (units of the screen's height / 100). The focused row `f`
   at FOCUS_Y, at full size; the rows above it scroll up, off screen; the row below it only peeks at the bottom edge (PEEK_Y: its small title and the top of its small tiles); any further rows are below
   the screen. Works for any number of rows. The tiles are square: 26.7 units, six across at 1920 x 1080 (288 px). */
export const FOCUS_Y = 43.5, ROW_STEP = 46.5, PEEK_Y = 90;
/* The first tile never covers its row's title (0098, measured again for 0100). Units of the screen's height. A row's title has its own band, `band` tall, above its tiles (the Play row, the first, has
   no title and no band). A lit tile rises `lift`, grows by `grow` (at its top edge: it grows about its bottom middle) and wears a `ring`; its gentle bob adds `bob`. What is above where it rests is
   therefore `reach`, and the words (`text` tall, at the top of the band) must end above that. `peekBand`: the band of a row that is not the focused one (its tiles are small and do not rise). */
export const LAYOUT = { band: 9.5, text: 3, lift: 0.93, grow: 2.67, ring: 0.46, bob: 0.5, tileW: 26.7, rowH: 26.7, peekBand: 4.6,
  get reach(){ return this.lift + this.grow + this.ring + this.bob; },
  get clearance(){ return this.band - this.reach - this.text; } };
/* does the row show its title on Home (0100)? The first row, Play, has none: it is simply the first thing there. Every other row keeps a small title above its tiles. */
export const titled = (row) => !!row && row.id !== 'play' && row.id !== 'gifts' && row.id !== 'ways' && row.id !== 'bento';
export const rowY =(k, f) => k <= f ? FOCUS_Y - ROW_STEP * (f - k) : PEEK_Y + ROW_STEP * (k - f - 1);
/* is the row in view at all (the focused one, and the one that peeks under it)? */
export const rowShown = (k, f) => k === f || k === f + 1;

/* The grid below the bento box (the owner, 2026-12-14: "when you scroll down it shows the 'all games' view with smaller tiles and 3 rows visible with the 4th row partially visible").
   Below the box every row is drawn the same size (GRID_SCALE of a tile's full size: no row grows), GRID_STEP apart, the first one in view at GRID_TOP; two rows are whole and a third
   shows its title and the top of its tiles at the bottom edge (the owner, 2026-12-14, "it still looks busy ... 2 fully visible rows and the third row is partially visible"; mock-up B: the rows the
   focus is not on fade back, clean-home.css). The page scrolls only when the focus would leave the two whole rows: `first` is the first row in view (row 0 is the box itself).
     gridFirst(f)     -> the first row in view with the focus on row f (f >= 1)
     gridY(k, f)      -> row k's y (where its tiles begin; units of the screen's height): off the top above `first`, off the bottom past the fourth
     gridShown(k, f)  -> is row k in view (whole or the partial last) */
/* (2026-12-15, the owner: "scrolling down still looks pretty busy. Can we reduce it to one visible row and one partial row and add more space?" - one whole row, the focus's, and the
   title and top of the next; more room above for a bigger row title; GRID_SCALE as mock-up C, 2026-12-14) */
/* (2026-12-15 later, the owner: "The row title should be 3x as big" and must not overlap: mock-up A, the title on its own line above the row; then mock-up C, "the spotlight":
   every row the same size and only the tile you are on GRID_LIT times as big (clean-home.css). The next row's title and the tops of its tiles peek at the bottom edge.) */
export const GRID_TOP = 36, GRID_STEP = 60, GRID_SCALE = 1.08, GRID_ROWS = 2, GRID_LIT = 1.5;
export const gridFirst = (f) => Math.max(1, f - (GRID_ROWS - 2));
export const gridY = (k, f) => GRID_TOP + GRID_STEP * (k - gridFirst(f));
export const gridShown = (k, f) => k >= gridFirst(f) && k < gridFirst(f) + GRID_ROWS;

/* The Play row's games (0097): `pool` the family's games on this PC (game objects, library order), `played` { id: when it was last played } (a number; larger is later),
   `last` the id of the game last played (it leads, tagged "Play again", even with no time kept for it). Then the games played, the latest first; then the never-played,
   in library order. A game is in the row once. */
export function playItems({ pool = [], played = {}, last = null } = {}){
  const at = (g) => (g.id === last ? Infinity : (played[g.id] > 0 ? played[g.id] : 0));
  const seen = new Set(), games = pool.filter(g => g && !seen.has(g.id) && seen.add(g.id));
  const idx = new Map(games.map((g, i) => [g.id, i]));
  games.sort((a, b) => (at(b) - at(a)) || (idx.get(a.id) - idx.get(b.id)));
  const lead = games.length > 0 && at(games[0]) === Infinity;
  return games.map((g, i) => (lead && i === 0 ? { kind: 'game', g, again: true } : { kind: 'game', g }));
}

/* The bento box (0156; the owner, 2026-12-13: "Bento should fill the screen", picked from mock-ups, no All games tile, tiles of fixed shapes so a child always finds the same spot).
   The owner, 2026-12-14: "bento looks a bit busy, I think we can get rid of the middle column" (mock-up option A), with "Find new games" at the top of the third column.
   A fixed template of four columns and three rows; what is in each spot changes, the spots never do:
       big  big  top  tall       big   the game last played (Play again), else the first of the family's games
       big  big  f1   tall       top, f1  featured: the season's games (the first of `featured` is top), then the family's other games in the Play row's order; Home passes discover: false
                                 (2026-12-14, no store), but with discover the top spot is a Find new games tile
       m1   m2   wide wide       tall  Surprise me (a game picked at random);  m1, m2  more of the family's games, the latest played first
                                 wide  `wide` (a game: Cubo's Board Game, the owner, 2026-12-14: "Change make a game with the board game"), else Make a game for a
                                       player who may make one, else one more of the family's games
                                       (`challenge`, this week's Family challenge, takes the wide spot before either)
   Every game is also in the grid below the box (home.js, gridY).
     play      playItems() (the first may be Play again);  featured  the season's games (game objects);  discover, make: are there those pages;  wide  a game for the wide spot, or null */
/* The doors Home (the owner, 2026-12-15, picked from five mock-ups: "option 5" with Cubo on the left, mock-up A; docs/home/doors/): the box keeps its big games up top and its bottom row
   is a row of world doors, one per group of games (all-games-model.js doorItems), in place of the rows you scrolled down to and the All games tile. The box is 60 narrow columns
   (so 4, 5 or 6 doors share the bottom row evenly) and three rows:
       big  big  top  top        big   the first Featured game (the season's, season-games.js), else the family's next game
       big  big  m1   f1         top   this week's Family challenge, else `wide` (Cubo's Board Game), else the next Featured game
       d1   d2   d3 ... dN       m1    Continue playing (the game last played), else the next game;  f1  the next Featured game
                                 d1..dN  the doors (`doors`), each 60 / N columns wide
     play  playItems() (the first may be Play again);  featured  the season's games (game objects);  wide  a game for the top spot, or null;  challenge  the Family challenge, or null */
export const BENTO_SLOTS = ['big', 'top', 'm1', 'mw', 'f1', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'];
export const BOX_COLS = 60;
/* The big tiles are the owner's Featured picks (the owner, 2026-12-17: "The big bento tiles should be reserved for featured games that I select"): the family's other games
   fill a spot only when too few Featured games are on this PC, and a new game (`fresh`: ids) never does: it is in the first row under the box. */
export function bentoItems({ play = [], featured = [], wide = null, challenge = null, doors = [], fav = null, keepCont = true, two = false, surprise = false, fresh = [], pin = null } = {}){
  const games = play.filter(i => i && i.kind === 'game' && i.g && !(wide && !challenge && i.g.id === wide.id));
  if (!games.length) return [];
  const out = [], used = new Set();
  const take = (item, slot, more = {}) => { out.push({ ...item, slot, ...more }); if (item.g) used.add(item.g.id); };
  /* Continue playing: the game last played, tagged (the owner, 2026-12-15), in the big spot (the owner, 2026-12-16: "the big one should be the 'continue playing' tile");
     the first Featured game then sits under the wide spot */
  /* (keepCont false: Continue playing leads the row under the box instead, homeGroups' cont; the box is then the Featured games only) */
  const cont = keepCont && games[0].again && games.length > 1 ? games[0] : null;
  if (cont) take({ kind: 'game', g: cont.g, cont: true }, 'big');
  if (!keepCont && games[0].again && games.length > 1 && games[0].g.id !== pin) used.add(games[0].g.id);   /* (it is in the row under the box: not twice on one screen, except `pin`, the owner's big pick, 0287) */
  const byId = new Map(games.map(i => [i.g.id, i]));
  const isNew = new Set(fresh), picked = new Set(featured.filter(Boolean).map(g => g.id));
  const next = () => [...featured.map(g => g && byId.get(g.id)).filter(Boolean), ...games.filter(i => !isNew.has(i.g.id) || picked.has(i.g.id))].find(i => !used.has(i.g.id)) || null;
  const first = next(); if (first) take({ kind: 'game', g: first.g, ...(first.again && keepCont ? { again: true } : {}) }, cont ? 'm1' : 'big');
  if (challenge) out.push({ kind: 'challenge', slot: 'top', ch: challenge });
  else if (wide) take({ kind: 'game', g: wide }, 'top');
  else { const n = next(); if (n) take({ kind: 'game', g: n.g }, 'top'); }
  /* (two: the box is two games, the second wide under the wide spot, and no fourth tile: the owner, 2026-12-16, "two games") */
  if (!cont){ const n = next(); if (n) take({ kind: 'game', g: n.g }, two ? 'mw' : 'm1'); }
  if (two) return out.sort((a, b) => BENTO_SLOTS.indexOf(a.slot) - BENTO_SLOTS.indexOf(b.slot));
  /* Favorites (the owner, 2026-12-16): a tile of its own under the wide spot, while the family has any; it goes down to the Favorites row */
  /* (Surprise me under the wide spot, where Favorites was: the owner, 2026-12-16, "the favorites becomes 'surprise me' and opens a random game") */
  if (surprise) out.push({ kind: 'surprise', slot: 'f1' });
  else if (fav && fav.length) out.push({ kind: 'fav', slot: 'f1', games: fav.slice(0, 4) });
  else { const n = next(); if (n) take({ kind: 'game', g: n.g }, 'f1'); }
  /* the doors, sharing the bottom row evenly */
  const ds = doors.slice(0, 6), span = ds.length ? Math.floor(BOX_COLS / ds.length) : 0;
  ds.forEach((d, k) => out.push({ ...d, kind: 'door', slot: 'd' + (k + 1), cells: [k * span + 1, (k + 1) * span, 3, 3] }));
  return out.sort((a, b) => BENTO_SLOTS.indexOf(a.slot) - BENTO_SLOTS.indexOf(b.slot));
}

/* The spots of the box on its grid (60 columns, rows 1-3; as clean-home.css places them), and moving the highlight there with the remote: one cell over from the lit tile's edge, on the
   column (or row) it came in on when the tile is wider (or taller) than one. Returns the index of the tile there, or null at the box's edge (down from its bottom row: the rows below; up: nothing;
   left: Cubo). */
const SPOT = { big: [1, 30, 1, 2], top: [31, 60, 1, 1], m1: [31, 45, 2, 2], mw: [31, 60, 2, 2], f1: [46, 60, 2, 2] };
export function bentoCells(item){
  if (item && item.cells) return item.cells;
  const s = item && SPOT[item.slot];
  return s || null;
}
export function bentoMove(items, at, dir, anchor = null){
  const cur = bentoCells(items[at]); if (!cur) return null;
  const [c0, c1, r0, r1] = cur, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const col = clamp(anchor && anchor.c != null ? anchor.c : c0, c0, c1), row = clamp(anchor && anchor.r != null ? anchor.r : r0, r0, r1);
  const [c, r] = dir === 'down' ? [col, r1 + 1] : dir === 'up' ? [col, r0 - 1] : dir === 'left' ? [c0 - 1, row] : [c1 + 1, row];
  const k = items.findIndex(it => { const x = bentoCells(it); return x && c >= x[0] && c <= x[1] && r >= x[2] && r <= x[3]; });
  return k >= 0 ? { idx: k, anchor: dir === 'up' || dir === 'down' ? { c, r: null } : { c: null, r } } : null;
}

/* The two picks in "New for you" (0097), as row items, before the Discover tile:
     slots   the server's Featured slots, in order (the owner's pins, an empty slot filled from the weekly rotation): [{ id, name, builtIn, rotating, ...store entry }]
     have    (id) -> the game object if it is on this PC, else null
     stand   (slot) -> a stand-in game for a slot's game that is not on this PC (a Get tile), else null (nothing to get)
     pool    the family's games on this PC; played { id: when }; last: the game last played (it leads the Play row, so it is not offered again)
   Order of choice: a featured game the family has not got (a Get), or has but never played, in the slot order; then a game on this PC never played; then a featured
   game already played; then the games played longest ago. Fewer than two to offer: fewer picks (just Discover if nothing).
     play    the Play row's items: a pick is never the game right above it (the same column of the Play row) when another will do. */
export function newForYou({ slots = [], have = () => null, stand = () => null, pool = [], played = {}, last = null, count = FRESH_PICKS, play = [] } = {}){
  const cands = [], seen = new Set();
  const add = (item) => { if (item.g && !seen.has(item.g.id) && item.g.id !== last){ seen.add(item.g.id); cands.push(item); } };
  const never = (id) => !(played[id] > 0) && id !== last;
  const feats = slots.slice(0, 3).map((s, i) => {
    if (!s) return null;
    const g = have(s.id);
    if (g) return { rank: never(s.id) ? 1 : 3, item: { kind: 'game', g, slot: i + 1, rotating: !!s.rotating } };
    const st = stand(s);
    return st ? { rank: 0, item: { kind: 'get', g: st, slot: i + 1, rotating: !!s.rotating } } : null;
  }).filter(Boolean);
  const tier = (r) => feats.filter(f => f.rank === r).forEach(f => add(f.item));
  tier(0); tier(1);
  pool.filter(g => never(g.id)).forEach(g => add({ kind: 'game', g, filler: true }));
  tier(3);
  pool.filter(g => !never(g.id)).sort((a, b) => (played[a.id] || 0) - (played[b.id] || 0)).forEach(g => add({ kind: 'game', g, filler: true }));
  const out = [];
  for (let i = 0; i < count && cands.length; i++){
    const above = play[i] && play[i].g && play[i].g.id, k = cands.findIndex(c => c.g.id !== above);
    out.push(cands.splice(k < 0 ? 0 : k, 1)[0]);
  }
  return out;
}

/* The gifts row's tiles (0106, 0107), the very top of Home while a week's presents are unopened: one tile for each present left, each on the cover of its game ('gift' with that game, or a
   'get' one when the family does not have it: `get: true`), and the "any game" present on a plain Orlis tile (`any: true`, no game). Nothing is said in words.
     gifts   the week's gifts, as the server sent them ([{ n, item, slot, game, opened }]); owned: the ids in the family's wardrobe
     have    (id) -> the game object if it is on this PC, else null;  stand  (id) -> a stand-in game for one in Discover that is not here (a Get tile), else null (no tile for that present)
   The row is empty (so not shown) once every present is opened. */
export function giftItems({ gifts = [], owned = [], have = () => null, stand = () => null } = {}){
  const out = [];
  for (const gift of giftRow(gifts, owned)){
    if (gift.any){ out.push({ kind: 'gift', any: true, gift }); continue; }
    const g = have(gift.game);
    if (g){ out.push({ kind: 'gift', g, gift }); continue; }
    const st = stand(gift.game);
    if (st) out.push({ kind: 'gift', g: st, gift, get: true });
  }
  return out;
}

/* The Made by us row's tiles (0098; 0097's Create row): the family's made games first (each a game object, see create/made-game.js), then open slots ('slot') up to CREATE_MIN
   tiles. `open` false (this player may not make games) shows the made games only. When the family's slots are full (MAKE_SLOTS made games) a last "full" tile (`full: true`) shows how to make another: remove one in Create. */
export function madeItems({ made = [], min = CREATE_MIN, open = true, slots = MAKE_SLOTS } = {}){
  const items = made.map(g => ({ kind: 'game', g, made: true }));
  if (open && made.length < slots) for (let i = 0, n = Math.max(1, min - items.length); i < n; i++) items.push({ kind: 'slot' });
  else if (open) items.push({ kind: 'slot', full: true });      /* (full: one tile that says so and opens Create, where a game can be removed) */
  return items;
}

/* The mood rows' items for Home (0098): { move: [...], team: [...], versus: [...], calm: [...] }, each the family's games with that mood (`pool`, hidden ones already left out, installed and built in,
   and made ones with moods), the most recently played first, then by name. */
export function moodItems({ pool = [], played = {}, last = null, unique = false } = {}){
  const out = {};
  /* unique (the bento Home, the owner 2026-12-15: "show each game in only one row", keeping every mood row): each game goes to the one of its moods whose row has the fewest
     so far, the games with the fewest moods placed first, so no row is emptied; a family-made game is only in Made by us */
  let home = null;
  if (unique){
    home = new Map(); const n = Object.fromEntries(MOODS.map(m => [m, 0]));
    const seen = new Set(), gs = pool.filter(g => g && !g.made && !seen.has(g.id) && seen.add(g.id) && moodsOf(g).length);
    gs.map((g, i) => ({ g, i, ms: moodsOf(g) })).sort((a, b) => (a.ms.length - b.ms.length) || (a.i - b.i)).forEach(({ g, ms }) => {
      const m = ms.reduce((best, x) => n[x] < n[best] ? x : best, ms[0]); n[m]++; home.set(g.id, m);
    });
  }
  for (const m of MOODS){
    let gs = moodGames(m, { pool, played, last });
    if (home) gs = gs.filter(g => home.get(g.id) === m);
    out[m] = gs.map(g => ({ kind: 'game', g, ...(g.made ? { made: true } : {}) }));
  }
  return out;
}

/* Favorites (the owner, 2026-12-16: "swap 'made by us' with favorites"): the family's hearted games (hearts: ids, latest first), then its most played games on this TV, most plays first (then the latest played), up to `max`.
   plays { id: n } counts every round started from Home; a family that played before the count existed has only `played` { id: when }: each of those counts once. */
export function favouriteGames({ pool = [], plays = {}, played = {}, max = 10, hearts = [] } = {}){
  const n = (g) => plays[g.id] || (played[g.id] ? 1 : 0);
  /* hearted games first (ui/hearts.js, 2026-12-16), the latest hearted first, played or not; then the most played */
  const loved = hearts.map(id => pool.find(g => g && g.id === id && !g.discover)).filter(Boolean);
  const seen = new Set(loved.map(g => g.id));
  return loved.concat(pool.filter(g => g && !g.discover && !seen.has(g.id) && seen.add(g.id) && n(g) > 0)
    .sort((a, b) => (n(b) - n(a)) || ((played[b.id] || 0) - (played[a.id] || 0)) || String(a.name).localeCompare(String(b.name))))
    .slice(0, max);
}

/* "Jump back in" (the owner, 2026-12-16, "one job each": the box is the owner's hand-picked games, the row under it the family's own, filled by itself, the rows below every
   game by mood): Continue playing first, then the games played most recently, then the family's favourites (most played), then `fallback` (the season's games, for a family
   with little or no history), each once, none that is in the box (`skip`), at most `max`.
     cont  the game last played or null;  played { id: when };  fav  favouriteGames()'s list;  fallback  games;  skip  ids in the box;  hearts  hearted ids, latest first */
/* New games (the owner, 2026-12-17: "in the first row, it should be 'continue playing' in the first position, then any new games, followed by commonly played family games"):
   `fresh`, the games new on this TV (newMarks), come right after Continue playing, before the family's own.
   `picks`, the owner's own (season-games.js ROW_PICKS, 0286), come before those, on top of `max`, and stay in the row when the box shows them too. */
export function jumpBackIn({ cont = null, pool = [], played = {}, fav = [], fallback = [], skip = [], max = 10, recent = 4, hearts = [], pinned = 4, fresh = [], picks = [] } = {}){
  const out = [], seen = new Set(skip.filter(id => !picks.some(g => g.id === id)));
  const add = (g, more = {}) => { if (g && !g.discover && !seen.has(g.id) && out.length < max + picks.length){ seen.add(g.id); out.push({ kind: 'game', g, ...(g.made ? { made: true } : {}), ...more }); } };
  /* hearted games (ui/hearts.js, 2026-12-16: "hearted games pinned near the front"): up to `pinned` right after Continue playing, the rest after the recent ones */
  const loved = hearts.map(id => pool.find(g => g && g.id === id)).filter(Boolean);
  if (cont) add(cont, { cont: true });
  picks.forEach(g => add(g));
  fresh.forEach(g => add(g, { fresh: true }));
  loved.slice(0, pinned).forEach(g => add(g));
  pool.filter(g => g && played[g.id] > 0).sort((a, b) => played[b.id] - played[a.id]).slice(0, recent).forEach(g => add(g));
  loved.slice(pinned).forEach(g => add(g));
  fav.forEach(g => add(g));
  fallback.forEach(g => add(g));
  return out;
}

/* Home's section rows (the owner, 2026-12-16): the season's games, a row per mood, Favorites (in Made by us's old place), then each world. Each game is in only one of the group rows
   (the season and the worlds keep theirs; the moods share the rest, moodItems' unique), so the rows are every game once; Favorites may repeat a game, as it is the family's own shortcut.
     season { title, games } or null;  worlds [{ id, title, games }];  pool, played, last: for the mood rows;  fav: favouriteGames()'s list;  titles: { moodId: title } */
export function homeGroups({ season = null, worlds = [], pool = [], played = {}, last = null, fav = [], titles = {}, favTitle = 'Favorites', cont = null } = {}){
  const out = [], claimed = new Set(), game = (g) => ({ kind: 'game', g, ...(g.made ? { made: true } : {}) });
  if (season && season.games && season.games.length){ out.push({ key: 'season', title: season.title, items: season.games.map(game) }); season.games.forEach(g => claimed.add(g.id)); }
  const ws = worlds.filter(w => w && w.games && w.games.length).map(w => { const gs = w.games.filter(g => !claimed.has(g.id)); gs.forEach(g => claimed.add(g.id)); return { key: 'world:' + w.id, title: w.title, items: gs.map(game) }; });
  const moods = moodItems({ pool: pool.filter(g => g && !claimed.has(g.id)), played, last, unique: true });
  for (const m of MOODS) if (moods[m] && moods[m].length) out.push({ key: m, title: titles[m] || TITLES[m] || m, items: moods[m] });
  if (fav.length) out.push({ key: 'fav', title: favTitle, items: fav.map(game) });
  for (const w of ws) if (w.items.length) out.push(w);
  /* Continue playing leads the first row, the one on Home under the box (the owner, 2026-12-16: "Make the first tile in that row 'continue playing' and then the rest
     will be featured games I will pick"): the game last played, tagged, then that row's own games (season-games.js SEASON_GAMES) without it */
  if (cont && out.length) out[0] = { ...out[0], items: [{ kind: 'game', g: cont, cont: true }, ...out[0].items.filter(i => !(i.g && i.g.id === cont.id))] };
  return out;
}

/* The bento row (0150): while a season is on, a row of wider tiles right under Play, each a way in: the season's games (opens All games, where they lead), All games (it moves here from the
   end of Play), the week's gifts while any is unopened (it goes up to the gifts row), and Make a game for a player who may make one. No season: no row, and Home is as before.
     season  the season (home-theme.js) or null;  games  the family's games for it (season-games.js; no tile when there are none);  gifts  how many presents are left;  all, make: is there the page */
export function waysItems({ season = null, games = [], gifts = 0, all = false, make = false } = {}){
  if (!season) return [];
  const out = [];
  if (games.length) out.push({ kind: 'season', season, n: games.length, games });
  if (all) out.push({ kind: 'all', wide: true });
  if (gifts > 0) out.push({ kind: 'giftbox', n: gifts });
  if (make) out.push({ kind: 'slot', wide: true });
  return out;
}

/* The rows (0098), in the fixed order of ROW_ORDER: play (playItems(), then the All games tile when `all`), fresh (newForYou() picks, then the Discover tile when `discover`), the four mood rows
   (`moods`: moodItems()), made (madeItems(), or null), testing: games a creator is trying on this TV. A row with nothing in it is not shown. */
export function homeRows({ play = [], fresh = [], discover = false, all = false, moods = {}, made = null, testing = [], gifts = [], ways = [], bento = null, groups = [], settings = false } = {}){
  const rows = [];
  /* the bento Home (0156): the box first (its doors open each group of games), then only what is not a group: the gifts while any is left, Testing, and the Grown-ups row */
  if (bento && bento.length){
    rows.push({ id: 'bento', title: TITLES.bento, items: bento });
    /* the groups of games as rows under the box, each a title over its games (the owner picked "section rows", 2026-12-16: a group must not look like a game, so no group tiles) */
    for (const g of groups) if (g && g.items && g.items.length) rows.push({ id: 'grp:' + g.key, title: g.title, items: g.items, group: g.key });
    if (gifts.length) rows.push({ id: 'gifts', title: 'Gifts', items: gifts });
    if (testing.length) rows.push({ id: 'testing', title: TITLES.testing, items: testing.map(d => ({ kind: 'test', d })) });
    /* the Grown-ups row, last (the owner, 2026-12-15: Cubo's face top right goes; "move those things into the settings tile"): one Settings tile, which opens the profile sheet */
    if (settings) rows.push({ id: 'grownups', title: TITLES.grownups, items: [{ kind: 'settings' }] });
    return rows;
  }
  const allInWays = ways.some(it => it.kind === 'all');      /* (the bento row has the All games tile: Play does not end with one too) */
  if (gifts.length) rows.push({ id: 'gifts', title: TITLES.gifts, items: gifts });
  if (play.length) rows.push({ id: 'play', title: TITLES.play, items: [...play, ...(all && !allInWays ? [{ kind: 'all' }] : [])] });
  if (play.length && ways.length) rows.push({ id: 'ways', title: TITLES.ways, items: ways });
  if (fresh.length || discover) rows.push({ id: 'fresh', title: TITLES.fresh, items: [...fresh, ...(discover ? [{ kind: 'discover' }] : [])] });
  for (const m of MOODS) if (moods[m] && moods[m].length) rows.push({ id: m, title: TITLES[m], items: moods[m] });
  if (made && made.length) rows.push({ id: 'made', title: TITLES.made, items: made });
  if (testing.length) rows.push({ id: 'testing', title: TITLES.testing, items: testing.map(d => ({ kind: 'test', d })) });
  return rows;
}

/* May this player make games from Home's Made by us row (0098; 0097 had grown-ups only)? Anyone in the Player app who is let in, with Create among the mode's pages, unless the
   current profile's "Can make games" is switched off (`canMake`, default true). The open slots open the picture maker (Create). */
export const mayCreate = ({ waiting = false, creatorApp = false, modeTabs = ['home', 'store', 'create'], canMake = true } = {}) => !waiting && !creatorApp && modeTabs.includes('create') && canMake !== false;

/* The Discover page's rows: the owner's games waiting for an OK (to try), then games to update, then a row per category (store.js layout()'s rows: { name, sub, list }). Every tile is a "get". */
export function discoverRows({ waiting = [], updates = [], rows = [] } = {}){
  const out = [];
  if (waiting.length) out.push({ id: 'waiting', title: TITLES.waiting, items: waiting.map(g => ({ kind: 'try', g })) });
  if (updates.length) out.push({ id: 'updates', title: TITLES.updates, items: updates.map(g => ({ kind: 'get', g, update: true })) });
  for (const r of rows) if (r.list && r.list.length) out.push({ id: 'cat:' + r.name, title: r.name, items: r.list.map(g => ({ kind: 'get', g })) });
  return out;
}

/* Which tabs show along the top of the Create page (decisions 0055, 0057; not on Home any more, 0097): Play and Create, for everyone in the Player app - children make games too; none for a profile
   still waiting to be let in, or in the Creator app. modeTabs: appMode.tabs(). (`kid` is still accepted and means nothing.) */
export function tabsFor({ waiting = false, creatorApp = false, modeTabs = ['home', 'store', 'create'] } = {}){
  if (waiting || creatorApp || !modeTabs.includes('create') || !modeTabs.includes('home')) return [];
  return ['play', 'create'];
}

/* where focus starts: back on the game picked this session (coming home from a round), else the first tile of the first row, so Home
   opens on Play, on Play again (0097; it used to open on the game played last, in "Your games").
   A game can be in two rows now (Play and New for you): `sessionRow` (the row id it was picked in) says which one to return to, else the first.
   `all` (coming back from the All games page, 0098): the All games tile first. `last` is still accepted and no longer used. */
export function startFocus(rows, { session = null, sessionRow = null, last = null, all = false } = {}){
  const find = (id, only) => { for (let r = 0; r < rows.length; r++){ if (only && rows[r].id !== only) continue; const c = rows[r].items.findIndex(it => it.kind === 'game' && it.g && it.g.id === id); if (c >= 0) return { row: r, col: c }; } return null; };
  if (all){
    for (let r = 0; r < rows.length; r++){ const c = rows[r].items.findIndex(it => it.kind === 'all' || (it.kind === 'door' && (all === true || it.key === all))); if (c >= 0) return { row: r, col: c }; }
    /* the group rows (2026-12-16): back from a group's page on its row; back up from All games below Home, on the last group row (the one just above it) */
    const gr = rows.map((x, r) => x.group ? r : -1).filter(r => r >= 0);
    const at = all === true ? gr[gr.length - 1] : gr.find(r => rows[r].group === all);
    if (at != null && at >= 0) return { row: at, col: 0 };
  }
  return (session && ((sessionRow && find(session, sessionRow)) || find(session))) || { row: 0, col: 0 };
}

/* One step of focus. Up and down keep the column (the owner, 2026-12-21: "the cursor should stay in the same position"; every row's tiles are the same size, so the same column is the
   same place on screen once the row slides to it); up into the bento box goes back to the tile it was left from (mem: the column last used in each row, kept by the caller).
   Returns { row, col } or null (nowhere to go). */
export function step(rows, pos, dir, mem = {}){
  const { row, col } = pos;
  if (dir === 'left') return col > 0 ? { row, col: col - 1 } : null;
  if (dir === 'right') return col < rows[row].items.length - 1 ? { row, col: col + 1 } : null;
  const r = row + (dir === 'up' ? -1 : dir === 'down' ? 1 : NaN);
  return rows[r] ? { row: r, col: Math.min(rows[r].id === 'bento' ? mem[r] ?? 0 : col, rows[r].items.length - 1) } : null;
}

/* A whole row up or down (a controller's L and R, 0101): the first tile of the row above or below; null at the first or last row. */
export function jumpRow(rows, pos, dir){
  const r = pos.row + (dir === 'up' ? -1 : 1);
  return r >= 0 && r < rows.length && rows[r].items.length ? { row: r, col: 0 } : null;
}

/* The hero for whatever is focused (decision 0046): no title (the lit tile shows the name; `name` is for screen readers), one line, how many
   play (`players`: { lo, hi } or null, drawn as one figure or two; no time), and `cta` (what picking it does: it names the tile for screen readers
   and the hand's "Wave to ..."; there is no Play button). cap: how many players this PC can seat. */
export function heroOf(item, { blurb = '', cap = 4 } = {}){
  const none = { name: '', line: '', players: null, cta: null };
  if (!item) return none;
  if (item.kind === 'try'){
    const g = item.g, by = g.discover && g.discover.by;
    return { name: g.name, line: `${by ? `Sent by ${by}. ` : ''}${g.discover && g.discover.note ? `${g.discover.note}. ` : ''}Play it for 20 seconds with Try it, then approve it on the management page.`, players: null, cta: { label: 'Try it', icon: 'play' } };
  }
  if (item.kind === 'gift' && item.any) return { name: 'Any game', line: '', players: null, cta: { label: 'Open', icon: 'play' } };
  if (item.kind === 'fav') return { name: 'Favorites', line: 'The games your family plays most', players: null, cta: { label: 'Open', icon: 'play' } };
  if (item.kind === 'game' || item.kind === 'get' || item.kind === 'gift'){
    const g = item.g, lo = Math.min(g.minPlayers || 1, cap), hi = Math.min(g.maxPlayers || 4, cap);
    const players = g.passive ? null : { lo, hi };
    return { name: g.name, line: blurb || (g.passive ? "A story" : g.made && g.made.shared ? 'Made by an Orlis family' : ""), players, cta: item.kind === 'get' || item.get ? { label: item.update ? 'Update' : 'Get', icon: 'get' } : { label: 'Play', icon: 'play' } };
  }
  if (item.kind === 'slot' && item.full) return { name: 'Slots full', line: 'Remove a game in Create to make a new one.', players: null, cta: { label: 'Open Create', icon: 'pencil' } };
  if (item.kind === 'slot') return { name: 'Make a game', line: 'Pick a few things, and your family can play it on the big screen.', players: null, cta: { label: 'Make a game', icon: 'pencil' } };
  if (item.kind === 'season') return { name: SEASON_TITLES[item.season] || 'Season games', line: '', players: null, cta: { label: 'Open', icon: 'play' } };
  if (item.kind === 'challenge') return { name: 'Family challenge', line: item.ch.text, players: null, cta: { label: 'Play', icon: 'play' } };
  if (item.kind === 'surprise') return { name: 'Surprise me', line: 'Cubo picks a game', players: null, cta: { label: 'Play', icon: 'play' } };
  if (item.kind === 'giftbox') return { name: item.n === 1 ? '1 gift to open' : `${item.n} gifts to open`, line: '', players: null, cta: { label: 'Open', icon: 'play' } };
  if (item.kind === 'door') return { name: item.title, line: item.make ? 'Make your own game' : (item.n === 1 ? '1 game' : `${item.n} games`), players: null, cta: { label: 'Open', icon: 'play' } };
  if (item.kind === 'all') return { name: 'All games', line: 'Every game your family can play, in one place', players: null, cta: { label: 'Open', icon: 'play' } };
  if (item.kind === 'discover') return { name: 'Discover', line: 'Every game your family can get', players: null, cta: { label: 'Open', icon: 'play' } };
  if (item.kind === 'test') return { name: item.d.name, line: item.d.asking ? 'On this TV, asking to publish' : 'On this TV to try', players: null, cta: { label: 'Try it', icon: 'play' } };
  return none;
}

/* Is the hero big (the page at rest) or a banner (scrolled)? Only the first `big` rows keep it big (Play: its two; Discover: the first). */
export const bigHero = (pos, rows, big = 1) => !rows.length || pos.row < big;

/* The "how you play" row (decisions 0052, trimmed by the owner 2026-11-23): only the players (people icon and number) and, when a tablet
   plays a part, PlayPad / PlayPad optional (0054). A story (`passive`) shows no row. Read from `seats` ({ pads: [lo, hi] }), `requiredPads`, and the counts. */
export const padsOf = (g) => { const p = g && g.seats && Array.isArray(g.seats.pads) ? g.seats.pads : null; return p ? { lo: Math.max(p[0] | 0, (g.requiredPads | 0) > 0 || Array.isArray(g.requiredPads) ? 1 : 0), hi: p[1] | 0 } : { lo: 0, hi: 0 }; };
/* does the game need a tablet? (the mark on its tile) */
export const needsTablet = (g) => { const p = padsOf(g); return !!g && !g.passive && p.hi === 1 && p.lo >= 1; };
export const playersText = (lo, hi) => lo === hi ? String(hi) : `${lo}–${hi}`;
/* how many play, in words, for How to play's name pill (0200): "1–4 players", "2 players", "1 player"; '' for a story */
export function playersLine(g, { cap = 4 } = {}){
  const p = howYouPlay(g, { cap }).find(x => x.id === 'players');
  return !p ? '' : p.lo === p.hi ? p.label : `${p.text} players`;
}
export function howYouPlay(g, { cap = 4 } = {}){
  if (!g || g.passive) return [];
  const lo = Math.min(g.minPlayers || 1, cap), hi = Math.min(g.maxPlayers || 4, cap);
  const items = [{ id: 'players', icon: 'people', lo, hi, text: playersText(lo, hi), label: lo === hi ? `${hi} player${hi > 1 ? 's' : ''}` : `${lo} to ${hi} players` }];
  if (padsOf(g).hi === 1) items.push({ id: 'tablet', icon: 'tabletgrip', text: padsOf(g).lo >= 1 ? 'PlayPad' : 'PlayPad optional' });
  return items;
}

/* New games (they come early in the first row; no tag: 0280): a game is new for a week after it first shows on this TV, until someone plays it.
   seen: { id: first-seen time } as stored (localStorage). The first time there is no record at all, every game here is marked as old
   (time 0), so a fresh install does not make everything new. Returns the record to store again and the set of new ids (`fresh`). */
export const NEW_DAYS = 7;
export function newMarks({ ids = [], seen = null, played = {}, now = Date.now(), days = NEW_DAYS } = {}){
  const first = !seen || typeof seen !== 'object';
  const out = first ? {} : { ...seen };
  for (const id of ids) if (!(id in out)) out[id] = first ? 0 : now;
  const fresh = new Set(ids.filter(id => out[id] > 0 && now - out[id] < days * 864e5 && !(played[id] > 0)));
  return { seen: out, fresh };
}

/* A game's play count on Home's info line (the owner, 2026-12-16: "track number of plays"): rounds started on this TV, or null for none. */
export function playsLine(n){
  n = Math.max(0, Math.floor(Number(n) || 0));
  if (!n) return null;
  return { text: n === 1 ? '1 play' : `${n} plays`, label: n === 1 ? 'Played once on this TV' : `Played ${n} times on this TV` };
}
