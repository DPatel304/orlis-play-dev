/* The home page's rows and focus, with no DOM (so they can be tested): decisions 0055 and 0058 (after 0045's one page).

   Play has two rows, top to bottom:
     featured  "Featured"     left to right (0058): the game last played on this PC, tagged "Play again" (skipped when nothing has been played,
                              or it is already in a slot); then the owner's slots #1 to #3 - a game on this PC is a normal tile that plays (a
                              built-in one counts as on this PC), one that is not is a Get tile (with download progress); a slot the owner left
                              empty holds a game from the weekly rotation; then the Discover tile, which opens the Discover page
                              (featuredItems() makes the games, homeRows() the row)
     games     "My library"   the games on this PC (owner, 2026-11-24: was "Your games")
   A third, "Made by us" (0056, 0057), holds the games the family made in Create (with the maker's face on each tile); there is no row until there is one.
   A last, "Testing", comes only while a creator has put a game on this TV to try.
   The top tabs (Play, Create) are not rows: tabsFor() says whether they show, and the page keeps their focus.
   The Discover page (0055) uses the same rows and tiles: a row per category, from discoverRows().

   Focus is { row, col }. Left and right stay in the row; up and down change row, landing on the column last used there
   (clamped to the row's length). Up from the first row goes to the tabs (home.js), when there are tabs. */

export const TITLES = { waiting: 'Waiting for your OK', featured: 'Featured', games: 'My library', made: 'Made by us', testing: 'Testing', updates: 'Updates' };
export const FEATURED_MAX = 3;
export const SLOT_COUNT = 3;
/* the least games in Featured before its Discover tile: empty slots are filled from the family's own games up to this many (0058, then the owner's 2026-12-02 look) */
export const FEATURED_MIN = 5;
/* how many rows keep the big hero (Play's two; Discover keeps it for its first row only) */
export const PLAY_BIG = 2;

/* The games in Featured, before the Discover tile (decision 0058), as row items:
     last   the game last played on this PC (an id), or null          -> { kind: 'game', g, again: true }   (the "Play again" tile)
     slots  the server's three slots, in order: [{ id, name, builtIn, rotating, ...store entry }]  (week.featuredSlots())
     have   (id) -> the game object if it is on this PC (built in or downloaded), else null
     stand  (slot) -> a stand-in game for a slot's game that is not on this PC (it knows its Discover entry), else null (nothing to get: skipped)
   fill   the family's own games (game objects, library order), used to fill the row up to `min` (FEATURED_MIN) games: never one already in the row.
   The Play again tile goes first, unless nothing was played, the game is not on this PC any more, or it is in a slot (no game twice). */
export function featuredItems({ last = null, slots = [], have = () => null, stand = () => null, fill = [], min = FEATURED_MIN } = {}){
  const out = [];
  const list = slots.slice(0, SLOT_COUNT);
  const again = last && !list.some(s => s && s.id === last) ? have(last) : null;
  if (again) out.push({ kind: 'game', g: again, again: true });
  list.forEach((s, i) => {
    if (!s) return;
    const g = have(s.id);
    if (g) out.push({ kind: 'game', g, slot: i + 1, rotating: !!s.rotating });
    else { const st = stand(s); if (st) out.push({ kind: 'get', g: st, slot: i + 1, rotating: !!s.rotating }); }
  });
  /* never thin (owner, 2026-12-02): slots left empty are filled with the family's own games, in library order, none twice, up to `min` games in the row */
  const shown = new Set(out.map(it => it.g && it.g.id));
  for (const g of fill){
    if (out.length >= min) break;
    if (!g || shown.has(g.id)) continue;
    shown.add(g.id); out.push({ kind: 'game', g, filler: true });
  }
  return out;
}

/* pool: the games on this PC (shown in the order given); featuredItems: the Featured row's games (featuredItems() above; the older `featured`, a list of
   Discover games to get, is still taken and made into Get tiles); discover: whether Discover has a page to open (the Discover tile); made: the family's
   own games from Create (each a game object, see create/made-game.js); testing: games a creator is trying on this TV. */
export function homeRows({ pool = [], featured = [], featuredItems: lead = null, discover = false, made = [], testing = [] } = {}){
  const rows = [];
  const fresh = lead || featured.slice(0, FEATURED_MAX).map(g => ({ kind: 'get', g }));
  if (fresh.length || discover) rows.push({ id: 'featured', title: TITLES.featured, items: [...fresh, ...(discover ? [{ kind: 'discover' }] : [])] });
  if (pool.length) rows.push({ id: 'games', title: TITLES.games, items: pool.map(g => ({ kind: 'game', g })) });
  if (made.length) rows.push({ id: 'made', title: TITLES.made, items: made.map(g => ({ kind: 'game', g, made: true })) });
  if (testing.length) rows.push({ id: 'testing', title: TITLES.testing, items: testing.map(d => ({ kind: 'test', d })) });
  return rows;
}

/* The Discover page's rows: the owner's games waiting for an OK (to try), then games to update, then a row per category (store.js layout()'s rows: { name, sub, list }). Every tile is a "get". */
export function discoverRows({ waiting = [], updates = [], rows = [] } = {}){
  const out = [];
  if (waiting.length) out.push({ id: 'waiting', title: TITLES.waiting, items: waiting.map(g => ({ kind: 'try', g })) });
  if (updates.length) out.push({ id: 'updates', title: TITLES.updates, items: updates.map(g => ({ kind: 'get', g, update: true })) });
  for (const r of rows) if (r.list && r.list.length) out.push({ id: 'cat:' + r.name, title: r.name, items: r.list.map(g => ({ kind: 'get', g })) });
  return out;
}

/* Which tabs show along the top (decisions 0055, 0057): Play and Create, for everyone in the Player app - children make games too; none for a profile
   still waiting to be let in, or in the Creator app. modeTabs: appMode.tabs(). (`kid` is still accepted and means nothing.) */
export function tabsFor({ waiting = false, creatorApp = false, modeTabs = ['home', 'store', 'create'] } = {}){
  if (waiting || creatorApp || !modeTabs.includes('create') || !modeTabs.includes('home')) return [];
  return ['play', 'create'];
}

/* where focus starts: back on the game picked this session (coming home from a round), else the first tile of the first row, so Home
   opens on Featured with My library peeking in below it (owner, 2026-11-24; it used to open on the game played last, in "Your games").
   A game can be in two rows now (Featured and My library): `sessionRow` (the row id it was picked in) says which one to return to, else the first.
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
