/* The Store: the games this server hands out, as .orlis files under
   "games/" in its file store (files.js - on the laptop, the "games" folder
   in its data folder). Only files this server put there itself are in the
   Store (provenance.js, decision 0090): a game approved by the owner, one a
   family published to itself, or one of its starters carries the server's
   seal. A file dropped into the folder by hand has none, and is not listed
   or handed out. Take one out and it's gone. A newer version of a game
   replaces the older one by being newer.

   The server comes with some games of its own (its "starter" games, built
   into it); the first time it runs, it puts them in the folder. They're
   only put back if they're missing or older, so a game removed on purpose
   is noticed by its file being gone - see STARTERS_DONE. */
import { readOrlis, manifestOf, sha256 } from './orlis-file.js';
import { Fail, Raw } from './http.js';

/* how long a TV's waiting request is held before it is answered with no change (it asks again at once) */
export const WAIT_MS = 45 * 1000;
export const newer = (a, b) => {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++){ if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
  return false;
};

/* store(files, starters): the Store, kept in the file store (files.js)
   under "games/". (Async to make: the starter games go in first.) */
export const DIR = 'games/';
const DONE = 'games/.starters', PULLED = 'games/.pulled', LIST = 'games/.list', FILES = 'game-files/';
/* a game from the games feed (games-feed.js) is kept as games/+<id>.orlis: a "+" is never in a game's id, so no other way in makes one */
export const FEED_PREFIX = DIR + '+';
const fromFeed = (key) => key.startsWith(FEED_PREFIX);
export async function store(files, starters = [], prov){
  /* the starter games, put in (or brought up to date) on start */
  const doneText = await files.get(DONE);
  const had = doneText ? new Set(doneText.toString('utf8').split('\n').filter(Boolean)) : new Set();
  for (const { name, data } of starters){
    try {
      const m = manifestOf(readOrlis(data));
      const target = DIR + name;
      const old = await files.get(target);
      const there = old ? (() => { try { return manifestOf(readOrlis(old)); } catch { return null; } })() : null;
      const key = `${m.id}@${m.version}`;
      /* new to this server, or an update to one it has - but not one the
         owner took out after it was put in */
      if ((!there && !had.has(m.id)) || (there && newer(m.version, there.version))) await files.put(target, prov.seal('store', '', data));
      had.add(m.id); had.add(key);
    } catch (e){ console.error(`starter game ${name} skipped: ${e.message}`); }
  }
  await files.put(DONE, Buffer.from([...had].join('\n')));
  /* A server that has only just made its secret (the first start after decision 0090, or a new one) takes what is already in its
     Store folder as its own, once: those were put there by the owner before there were seals. After that, nothing is adopted. */
  let adopted = 0;
  if (prov.fresh){
    for (const f of await files.list(DIR)){
      if (!f.key.toLowerCase().endsWith('.orlis')) continue;
      try {
        const data = await files.get(f.key);
        if (data && !prov.sealed('store', '', data)){ await files.put(f.key, prov.seal('store', '', data)); adopted++; }
      } catch {}
    }
  }

  /* Something changed in the Store (a game from the feed, one approved, one taken out): a number that goes up, and the TVs waiting on
     GET /api/store/wait hear at once (services/live-games.js), so a new game shows on Home with no restart. */
  let n = 1, waiting = [];
  const bump = () => { n++; const w = waiting; waiting = []; for (const fn of w) fn(); };
  /* games the owner took out of the Store: id -> the version taken out. The feed does not put that version back; a newer one comes. */
  const pulledText = await files.get(PULLED);
  const pulled = new Map(pulledText ? pulledText.toString('utf8').split('\n').filter(Boolean).map(l => l.split('@')) : []);
  const savePulled = () => files.put(PULLED, Buffer.from([...pulled].map(([id, v]) => `${id}@${v}`).join('\n')));

  /* what's in it now: each file read again only when it's changed */
  let cache = new Map();          /* key -> { modified, size, entry } */
  async function games(){
    const seen = new Map(), listed = await files.list(DIR);
    for (const f of listed){
      if (!f.key.toLowerCase().endsWith('.orlis')) continue;
      let c = cache.get(f.key);
      if (!c || c.modified !== f.modified || c.size !== f.size){
        try {
          const data = await files.get(f.key); if (!data) continue;
          /* (not sealed by this server: put there by hand, or by another server: not a Store game) */
          if (!prov.sealed('store', '', data)) throw new Error('not put here by this server');
          const m = manifestOf(readOrlis(data));
          c = { modified: f.modified, size: f.size, entry: { ...m, bytes: data.length, sha256: sha256(data), added: new Date(f.modified).toISOString(), file: f.key,
            /* (from the games feed: the TVs take it by themselves and show it on Home, services/live-games.js) */
            ...(fromFeed(f.key) ? { auto: true } : {}) } };
        } catch (e){ c = { modified: f.modified, size: f.size, entry: null, error: e.message }; }
        cache.set(f.key, c);
      }
      if (!c.entry) continue;
      const prev = seen.get(c.entry.id);
      if (!prev || newer(c.entry.version, prev.version)) seen.set(c.entry.id, c.entry);
    }
    const now = new Set(listed.map(f => f.key));
    for (const k of cache.keys()) if (!now.has(k)) cache.delete(k);
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
  }
  /* a game going into the Store (approved) */
  async function add(id, bytes){ await files.put(`${DIR}${id}.orlis`, prov.seal('store', '', bytes)); bump(); }
  /* A game from the games feed (games-feed.js, already checked: signed list, matching hash, a valid file): put in when it is new or newer than
     what the feed put in before, and not a version the owner took out. Answers true if it went in. */
  async function offer(bytes){
    const m = manifestOf(readOrlis(bytes));
    const key = `${FEED_PREFIX}${m.id}.orlis`;
    if (pulled.has(m.id) && !newer(m.version, pulled.get(m.id))) return false;
    const old = await files.get(key);
    const there = old ? (() => { try { return manifestOf(readOrlis(old)); } catch { return null; } })() : null;
    if (there && !newer(m.version, there.version)) return false;
    await files.put(key, prov.seal('store', '', bytes));
    if (pulled.delete(m.id)) await savePulled();
    bump();
    return true;
  }
  /* a game the feed no longer lists: its feed copy goes (or, from DIR, a deleted family's game: forget.js) */
  async function drop(id, from = FEED_PREFIX){ if (await files.del(`${from}${id}.orlis`)) bump(); }
  /* what the feed put in, id -> version (to know what to ask for) */
  async function fromFeedNow(){
    const out = new Map();
    for (const g of await games()) if (g.auto) out.set(g.id, g.version);
    return out;
  }
  /* the feed's list as it was signed ({ list, sig }), passed on to the TVs, which check the signature themselves (app/src/services/own-games.js) */
  let feedList = JSON.parse((await files.get(LIST))?.toString('utf8') || 'null');
  async function setFeedList(l){
    if (feedList && feedList.list === l.list) return;
    feedList = l; await files.put(LIST, Buffer.from(JSON.stringify(l))); bump();
  }
  /* the songs, pictures and models the feed's games are played with, each once, by its hash (games-feed.js) */
  const hasFile = new Set((await files.list(FILES)).map(f => f.key.slice(FILES.length)));
  async function putFile(sha, data){ await files.put(FILES + sha, data); hasFile.add(sha); }
  async function dropFiles(keep){ for (const sha of [...hasFile]) if (!keep.has(sha)){ await files.del(FILES + sha); hasFile.delete(sha); } }
  const pub = ({ file, ...g }) => g;

  return {
    dir: files.where(DIR), games, add, bump, offer, drop, fromFeedNow, setFeedList, hasFile, putFile, dropFiles, adopted,
    pulled: (id) => pulled.get(id) || null,
    /* reach: { of(gameId) -> 'everyone' | 'family', canSee(account, game) }
       - a family's own games are for that family until the owner shares them */
    routes: (who, owner, log = { add(){} }, reach = { of: () => 'everyone', canSee: () => true, mine: () => false }, week = null, made = () => []) => [
      ['GET', '/api/store', async ({ headers, ip }) => {
        const a = headers['x-orlis-manage'] !== undefined ? owner(headers, ip) : who(headers);
        const all = a.role === 'owner';
        const seen = (await games()).filter(g => all || reach.canSee(a, g));
        /* (this week's featured, for the Play page: the owner's pins, then turns) */
        const pins = week ? week.pins() : [];
        const list = seen.map(g => ({ ...pub(g), reach: reach.of(g.id), mine: reach.mine(a, g.id), pinned: pins.includes(g.id) }));
        /* "featured": the Discover ids, for older apps; "featuredSlots": Home's Featured row, slot 1 to 3 (weekly.js, decision 0058) */
        return { games: list, featured: week ? week.featured(seen.map(g => g.id)) : [], featuredSlots: week ? week.featuredSlots(list) : [], made: made(a) };
      }],
      /* Orlis Play's own games: the signed list, and the ones the owner took out ({ list: null } for a family that keeps to the approved release, 0262) */
      ['GET', '/api/own-games', async ({ headers }) => (feedList && reach.canSee(who(headers), { auto: true }) ? { ...feedList, out: [...pulled.keys()] } : { list: null })],
      ['GET', '/api/game-files/:sha', async ({ headers, params }) => {
        const data = reach.canSee(who(headers), { auto: true }) && hasFile.has(params.sha) && await files.get(FILES + params.sha);
        if (!data) throw new Fail(404, 'no_file', 'No such file.');
        return new Raw(data, params.sha);
      }],
      /* a TV holds this open until the Store changes (or WAIT_MS passes): { n } */
      ['GET', '/api/store/wait', async ({ headers, query }) => {
        who(headers);
        const since = Number(query && query.get('since')) || 0;
        if (since !== n) return { n };
        await new Promise((ok) => { const t = setTimeout(() => { waiting = waiting.filter(f => f !== go); ok(); }, WAIT_MS); const go = () => { clearTimeout(t); ok(); }; waiting.push(go); });
        return { n };
      }],
      ['GET', '/api/store/:id/file', async ({ headers, params }) => {
        const a = who(headers);
        const g = (await games()).find(x => x.id === params.id && (a.role === 'owner' || reach.canSee(a, x)));
        const data = g && await files.get(g.file);
        if (!data) throw new Fail(404, 'no_game', 'That game isn\'t in the Store.');
        return new Raw(data, `${g.id}-${g.version}.orlis`);
      }],
      /* the owner takes a game out of the Store (every version of it; a
         starter game isn't put back) */
      ['DELETE', '/api/store/:id', async ({ headers, params, ip }) => {
        const me = owner(headers, ip);
        const was = (await games()).find(g => g.id === params.id);
        let n = 0;
        for (const [f, c] of cache) if (c.entry && c.entry.id === params.id){ try { if (await files.del(f)) n++; } catch {} }
        if (!n) throw new Fail(404, 'no_game', 'That game isn\'t in the Store.');
        cache = new Map();
        /* (a game from the feed stays out: that version is not put back, only a newer one) */
        if (was && was.auto){ pulled.set(was.id, was.version); await savePulled(); }
        bump();
        log.add(me, 'removed', { gameId: params.id, name: was && was.name, version: was && was.version, note: was && was.by ? `by ${was.by}` : null });
        return { ok: true };
      }]
    ]
  };
}
