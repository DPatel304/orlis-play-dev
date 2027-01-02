/* The games feed (the owner, 2026-12-17: "If a game is updated or added, that should be handled within the home screen and not require any
   restart"). Every few minutes the server asks GitHub for games.json, the list of Orlis Play's own games as CI last packed them
   (.github/workflows/games-feed.yml, app/kit/build-feed.mjs). The list must be signed with Orlis Play's update key (the same key the app and
   this server update themselves with: only CI has it), or nothing in it is taken. For each game that is new, or newer than the one the feed put
   in before, it downloads the file, checks its hash against the signed list and that it is a whole, valid game, and puts it in the Store
   (store.offer). The signed list goes to the TVs with it (store.setFeedList), which hear at once (GET /api/store/wait), show every game on it on Home, and
   download one when it is picked (app/src/services/own-games.js). A game the owner takes out of the Store stays out until a newer version comes. A game no longer on the list
   (removed, or back in LABS) leaves the Store, so its old copy never shows on a TV again.

   Going online to ask is all it does on the internet, as with its own updates (update.js); nobody on the internet can reach it. Off with
   ORLIS_NO_GAMES_FEED set, and when run from the code (tests) unless asked for. */
import { genuine, PUBKEY } from './update.js';
import { readOrlis, manifestOf, sha256 } from './orlis-file.js';

export const FEED = 'https://github.com/DPatel304/orlis-play-dev/releases/download/games/';
/* A file of the feed. GitHub holds 1000 files a release: once "games" is nearly full, a new file goes to one of 16 more, games-0 to games-f, by its name's hash (games-feed.yml, Publish) */
export async function fromFeed(name, how, { fetchImpl = fetch, feed = FEED } = {}){
  const file = '/' + encodeURIComponent(name), r = await fetchImpl(feed.slice(0, -1) + file, how);
  return r.status === 404 && /\.(orlis|bin)$/.test(name) ? fetchImpl(`${feed.slice(0, -1)}-${sha256(name)[0]}${file}`, how) : r;
}
export const EVERY = 2 * 60 * 1000;          /* how often it asks */
export const MAX_BYTES = 8 * 1024 * 1024;    /* the most a game file may be */

export function gamesFeed({ shop, log = console.log, fetchImpl = fetch, feed = FEED, pub = PUBKEY, every = EVERY, status = {} }){
  let timer = null, first = null, busy = false, seen = null;      /* (seen: the signature of the last list taken whole) */
  const get = async (name) => {
    const r = await fromFeed(name, { redirect: 'follow', signal: AbortSignal.timeout(60 * 1000) }, { fetchImpl, feed });
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  };
  /* one look: answers the ids put in */
  async function look(){
    if (busy) return [];
    busy = true;
    const took = []; let whole = true;
    try {
      const sig = (await get('games.json.sig')).toString('utf8');
      if (sig === seen){ status.state = 'ok'; status.error = null; status.at = new Date().toISOString(); return took; }      /* (nothing new: the list, over a megabyte at 500 games, is not fetched) */
      const list = await get('games.json');
      if (!genuine(list, sig, pub)){ status.state = 'not signed'; log('games feed: games.json is not signed with the Orlis Play key; nothing taken'); return took; }
      const all = JSON.parse(list.toString('utf8')), files = Object.values(all.files || {}).filter(f => /^[0-9a-f]{64}$/.test(f.sha256) && f.bytes <= MAX_BYTES);
      const games = (all.games || []).filter(g => g && typeof g.id === 'string' && typeof g.version === 'string' && typeof g.file === 'string');
      /* the songs, pictures and models first, so a game is never here without them */
      for (const { sha256: sha } of files) if (!shop.hasFile.has(sha)){
        const data = await get(sha + '.bin');
        if (sha256(data) !== sha) throw new Error(`${sha}.bin does not match the signed list`);
        await shop.putFile(sha, data);
      }
      const have = await shop.fromFeedNow();
      for (const g of games){
        if (have.get(g.id) && !newer(g.version, have.get(g.id))) continue;
        const pulled = shop.pulled(g.id);
        if (pulled && !newer(g.version, pulled)) continue;
        if (!/^[a-z0-9][a-z0-9-]{1,40}-[\d.]+\.orlis$/.test(g.file) || !(g.bytes > 0 && g.bytes <= MAX_BYTES)) continue;
        try {
          const data = await get(g.file);
          if (data.length > MAX_BYTES || sha256(data) !== g.sha256) throw new Error('its file does not match the signed list');
          const m = manifestOf(readOrlis(data));
          if (m.id !== g.id || m.version !== g.version) throw new Error('its file is not the game the list names');
          if (await shop.offer(data)){ took.push(g.id); log(`games feed: ${m.name} ${m.version} is in the Store`); }
        } catch (e){ whole = false; log(`games feed: ${g.id} ${g.version} skipped: ${e.message}`); }
      }
      if (games.length) for (const id of have.keys()) if (!games.some(g => g.id === id)){ await shop.drop(id); log(`games feed: ${id} is no longer on Home; taken out of the Store`); }
      await shop.setFeedList({ list: list.toString('utf8'), sig });      /* (last: every file it names that could be had is here) */
      await shop.dropFiles(new Set(files.map(f => f.sha256)));
      status.state = 'ok'; status.error = null; status.at = new Date().toISOString(); status.games = games.length; if (whole) seen = sig;
    } catch (e){ status.state = 'out of reach'; status.error = String(e.message || e); }
    finally { busy = false; }
    return took;
  }
  return {
    look,
    start(){ if (!timer){ first = setTimeout(look, 20 * 1000); timer = setInterval(look, every); } return this; },
    stop(){ clearTimeout(first); clearInterval(timer); timer = null; }
  };
}
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
