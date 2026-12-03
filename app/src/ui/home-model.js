/* The home page's rows and focus, with no DOM (so they can be tested): decisions 0055 and 0058 (after 0045's one page), made calmer by 0097.

   Play has up to three rows, top to bottom (0097; the old "Featured", "My library" and "Made by us" rows are gone, merged into these):
     play    "Play"          the game last played first, tagged "Play again"; then all the family's games (built in and installed from the Store), the
                             one played most recently first, the never-played last. No game twice (playItems()).
     fresh   "New for you"   two picks from the server's Featured rotation and the owner's pins (a game the family has not got, or has not played, first;
                             else games not played for a while), then the Discover tile (newForYou() makes the picks, homeRows() the row).
     create  "Create"        only for a grown-up who may create: the family's made games first (with the maker's face), then open "Make a game" slots,
                             three tiles at least (createItems()). An open slot opens the Create page.
   A last, "Testing", comes only while a creator has put a game on this TV to try.
   There are no tabs and no logo on Home: Create and Discover are reached by their tiles, the profile by Cubo's face (tabsFor() still serves the Create page's own tabs).
   The Discover page (0055) uses the same rows and tiles: a row per category, from discoverRows().

   Focus is { row, col }. Left and right stay in the row; up and down change row, landing on the column last used there
   (clamped to the row's length). Up from the first row goes to the profile face (home.js). */

export const TITLES = { waiting: 'Waiting for your OK', play: 'Play', fresh: 'New for you', create: 'Create', testing: 'Testing', updates: 'Updates' };
/* how many picks "New for you" holds before its Discover tile */
export const FRESH_PICKS = 2;
/* the least tiles in the Create row (made games and open slots together) */
export const CREATE_MIN = 3;
/* how many rows keep the big hero: all of Home's (the page scrolls under it, 0097); Discover keeps it for its first row only */
export const PLAY_BIG = Infinity;

/* Where each row sits (0097, the owner's "active row bigger"): the focused row `f` at FOCUS_Y (units of the screen's height), at full size; the rows above it scroll up, off screen;
   the row below it only peeks at the bottom edge (PEEK_Y: its title and the top of its small tiles); any further rows are below the screen. Works for any number of rows. */
export const FOCUS_Y = 52.4, ROW_STEP = 24.8, PEEK_Y = 83.4;
export const rowY = (k, f) => k <= f ? FOCUS_Y - ROW_STEP * (f - k) : PEEK_Y + ROW_STEP * (k - f - 1);
/* is the row in view at all (the focused one, and the one that peeks under it)? */
export const rowShown = (k, f) => k === f || k === f + 1;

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

/* The Create row's tiles (0097): the family's made games first (each a game object, see create/made-game.js), then open slots ('slot') up to CREATE_MIN tiles;
   with that many made games or more, all of them and one open slot after. */
export function createItems({ made = [], min = CREATE_MIN } = {}){
  const items = made.map(g => ({ kind: 'game', g, made: true }));
  const open = Math.max(1, min - items.length);
  for (let i = 0; i < open; i++) items.push({ kind: 'slot' });
  return items;
}

/* The rows: play (playItems()), fresh (newForYou() picks, then the Discover tile when `discover`), create (createItems(), or null for a profile that does not create),
   testing: games a creator is trying on this TV. A row with nothing in it is not shown. */
export function homeRows({ play = [], fresh = [], discover = false, create = null, testing = [] } = {}){
  const rows = [];
  if (play.length) rows.push({ id: 'play', title: TITLES.play, items: play });
  if (fresh.length || discover) rows.push({ id: 'fresh', title: TITLES.fresh, items: [...fresh, ...(discover ? [{ kind: 'discover' }] : [])] });
  if (create && create.length) rows.push({ id: 'create', title: TITLES.create, items: create });
  if (testing.length) rows.push({ id: 'testing', title: TITLES.testing, items: testing.map(d => ({ kind: 'test', d })) });
  return rows;
}

/* May this profile make games from Home (0097)? A grown-up in the Player app, let in, with Create among the mode's pages. (Children play; 0097 replaces 0057's
   "kids can create" for Home's Create row.) */
export const mayCreate = ({ waiting = false, kid = false, creatorApp = false, modeTabs = ['home', 'store', 'create'] } = {}) => !waiting && !kid && !creatorApp && modeTabs.includes('create');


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
   `last` is still accepted and no longer used. */
export function startFocus(rows, { session = null, sessionRow = null, last = null } = {}){
  const find = (id, only) => { for (let r = 0; r < rows.length; r++){ if (only && rows[r].id !== only) continue; const c = rows[r].items.findIndex(it => it.kind === 'game' && it.g && it.g.id === id); if (c >= 0) return { row: r, col: c }; } return null; };
  return (session && ((sessionRow && find(session, sessionRow)) || find(session))) || { row: 0, col: 0 };
}

/* One step of focus. mem: the column last used in each row (kept by the caller). Returns { row, col } or null (nowhere to go). */
export function step(rows, pos, dir, mem = {}){
  const { row, col } = pos;
  if (dir === 'left') return col > 0 ? { row, col: col - 1 } : null;
  if (dir === 'right') return col < rows[row].items.length - 1 ? { row, col: col + 1 } : null;
  if (dir === 'up') return row > 0 ? { row: row - 1, col: Math.min(mem[row - 1] ?? col, rows[row - 1].items.length - 1) } : null;
  if (dir === 'down') return row < rows.length - 1 ? { row: row + 1, col: Math.min(mem[row + 1] ?? col, rows[row + 1].items.length - 1) } : null;
  return null;
}

/* The hero for whatever is focused (decision 0046): no title (the lit tile shows the name; `name` is for screen readers), one line, how many
   play (`players`: { lo, hi } or null, drawn as one figure or two; no time), and `cta` (what picking it does: it names the tile for screen readers
   and the hand's "Wave to ..."; there is no Play button). cap: how many players this PC can seat. */
export function heroOf(item, { blurb = '', cap = 4 } = {}){
  const none = { name: '', line: '', players: null, cta: null };
  if (!item) return none;
  if (item.kind === 'try'){
    const g = item.g, by = g.discover && g.discover.by;
    return { name: g.name, line: `${by ? `Sent by ${by}. ` : ''}Play it for 20 seconds with Try it, then approve it on the management page.`, players: null, cta: { label: 'Try it', icon: 'play' } };
  }
  if (item.kind === 'game' || item.kind === 'get'){
    const g = item.g, lo = Math.min(g.minPlayers || 1, cap), hi = Math.min(g.maxPlayers || 4, cap);
    const players = g.passive ? null : { lo, hi };
    return { name: g.name, line: blurb || (g.passive ? "A story" : ""), players, cta: item.kind === 'get' ? { label: item.update ? 'Update' : 'Get', icon: 'get' } : { label: 'Play', icon: 'play' } };
  }
  if (item.kind === 'slot') return { name: 'Make a game', line: 'Pick a few things, and your family can play it on the big screen.', players: null, cta: { label: 'Make a game', icon: 'pencil' } };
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
export function howYouPlay(g, { cap = 4 } = {}){
  if (!g || g.passive) return [];
  const lo = Math.min(g.minPlayers || 1, cap), hi = Math.min(g.maxPlayers || 4, cap);
  const items = [{ id: 'players', icon: 'people', lo, hi, text: playersText(lo, hi), label: lo === hi ? `${hi} player${hi > 1 ? 's' : ''}` : `${lo} to ${hi} players` }];
  if (padsOf(g).hi === 1) items.push({ id: 'tablet', icon: 'tabletgrip', text: padsOf(g).lo >= 1 ? 'PlayPad' : 'PlayPad optional' });
  return items;
}
