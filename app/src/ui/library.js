/* The Library: the games downloaded from the Store, kept on this PC, so they
   play with no server in reach. Each is kept whole - its manifest and its
   code - in the app's own storage (IndexedDB), and started as the app
   starts, in the sandbox (sandbox.js): sealed off from the app, the account
   and the internet. Then the game joins the home screen.

   Only in the Windows app; elsewhere there's no Library and the games are
   all built in.

   Only what the family's own server handed out is kept (decision 0090): each
   record notes which server it came from, and a record from another server
   (or a game file that arrived some other way - there is no way to open one
   here) is not started or listed. Every game started here, Store, preview,
   draft or one being made, goes through sandboxed() and nothing else. */
import { GAMES, LABS } from '../games/index.js';
import { KIT, MIN_KIT, runsKit } from '../kit.js';
import { readOrlis, sha256 } from './orlis-file.js';
import { sandboxed, onSlowGame } from './sandbox.js';
import { account } from './account.js';
import { newer } from './store.js';
import { cleanMoods } from './moods.js';
import { feedCopyWins, markSlow } from './built-in-sources.js';

const DB = 'orlis-library', STORE = 'games';
const text = (u8) => new TextDecoder().decode(u8);
/* the server this app is signed in to (null: not known, as in a browser or before sign-in) */
const serverId = () => (account.state && account.state.server && account.state.server.id) || null;
/* may this kept game be started here? (a record noting another server is not this family's) */
export const fromHere = (rec, sid = serverId()) => !(rec && rec.server && sid && rec.server !== sid);

function db(){
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function tx(mode, fn){
  const d = await db();
  return new Promise((ok, no) => {
    const t = d.transaction(STORE, mode), s = t.objectStore(STORE);
    const r = fn(s);
    t.oncomplete = () => { d.close(); ok(r && 'result' in r ? r.result : undefined); };
    t.onerror = () => { d.close(); no(t.error); };
  });
}

/* A game's code, started in the sandbox - only if this app runs its kit:
   its own or an older one back to MIN_KIT (0140; one too old needs downloading again). */
async function start(rec){
  if (!runsKit(rec.manifest.kit || 1)) throw Object.assign(new Error('built for another kit'), { stale: true });
  const g = await sandboxed(rec);
  /* what the Store said about it, for the home screen */
  g.store = { version: rec.version, blurb: rec.manifest.blurb, icon: rec.manifest.icon, cover: rec.manifest.cover || '', moods: cleanMoods(rec.manifest.moods), kind: rec.manifest.kind };
  g.moods = cleanMoods(rec.manifest.moods);
  return g;
}
/* The games built into this app (read once, before any download is placed). A built-in game always wins: a copy of it downloaded
   from the Store in the past (Pop Party was a Store game once) is never placed over it, and is deleted as the app starts. Without
   this an old download kept playing the old game after the app updated (owner, 2026-12-01: Pop Party stayed 3:00 on build 294). */
export const BUILT_IN = new Set([...GAMES, ...LABS].map(g => g.id));   /* (LABS too: a test game built in is never placed twice) */
export const isBuiltIn = (id) => BUILT_IN.has(id);
/* The one exception (the owner, 2026-12-17: a game updated "should be handled within the home screen and not require any restart"): the games
   feed's copy of a built-in game that changed since this app was built plays in its place, in the same spot on Home (built-in-sources.js
   feedCopyWins: never in development, and only beside the kit library it was packed for). Once the app has that game, its own copy plays again. */
const ORIGINAL = new Map([...GAMES, ...LABS].map(g => [g.id, g]));
const listOf = (id) => (LABS.some(x => x.id === id) ? LABS : GAMES);
function place(g, { over = false } = {}){
  if (isBuiltIn(g.id) && !over) return;              /* (load and install already skip these; this is the last guard) */
  const list = isBuiltIn(g.id) ? listOf(g.id) : GAMES;
  const at = list.findIndex(x => x.id === g.id);
  if (at >= 0) list[at] = g; else list.unshift(g);
}
/* the built-in copy back in its spot */
function unplace(id){
  const list = listOf(id), at = list.findIndex(x => x.id === id), g = ORIGINAL.get(id);
  if (at >= 0 && g) list[at] = g;
}

/* A game's file from the Store: downloaded, checked against what the
   server listed, and opened. */
async function fetchRec(entry, progress = () => {}){
  const s = account.state;
  progress(0.05);
  /* (a game waiting for the owner's OK comes from the waiting ones; one being tested, from the family's drafts) */
  const path = entry.draft ? `/api/drafts/${encodeURIComponent(entry.id)}/file` : entry.submission ? `/api/submissions/${encodeURIComponent(entry.submission)}/file` : `/api/store/${encodeURIComponent(entry.id)}/file`;
  const r = await fetch(s.server.url.replace(/\/$/, '') + path, { headers: { Authorization: `Bearer ${s.token}` } });
  if (!r.ok) throw new Error(r.status === 401 ? 'Please sign in again.' : 'The download didn\'t work. Try again.');
  const bytes = new Uint8Array(await r.arrayBuffer());
  progress(0.6);
  if (await sha256(bytes) !== entry.sha256) throw new Error('The download came through damaged. Try again.');
  const parts = await readOrlis(bytes);
  if (!parts['manifest.json'] || !parts['game.js']) throw new Error('That game file is missing its parts.');
  const manifest = JSON.parse(text(parts['manifest.json']));
  if (manifest.id !== entry.id) throw new Error('That game file isn\'t the one asked for.');
  if ((manifest.kit || 1) > KIT) throw new Error('This game needs a newer Orlis Play. Check for updates first.');
  if ((manifest.kit || 1) < MIN_KIT) throw new Error('This game was made for an older Orlis Play, and needs updating by its maker.');
  return { id: manifest.id, version: manifest.version, sha256: entry.sha256, manifest, code: text(parts['game.js']), at: Date.now(), server: serverId(),
    /* (one of Orlis Play's own, from the games feed: it came by itself, and goes if the owner takes it out of the Store; ui/live-games.js) */
    ...(entry.auto ? { auto: true } : {}) };
}

/* What autoUpdate uses to reach the Store and the sandbox (a test swaps these for stubs). */
const io = {
  fetchRec, start,
  save: (rec) => tx('readwrite', st => st.put(rec)),
  drop: (id) => tx('readwrite', st => st.delete(id))
};

export const library = {
  /* id -> version, of what's installed */
  installed: new Map(),
  /* the installed games that came by themselves from the games feed (ui/live-games.js) */
  _auto: new Set(),
  autoHere(){ return new Set(this._auto); },
  /* the built-in games playing from the feed's newer copy (place's `over`) */
  _over: new Set(),
  overHere(){ return new Set(this._over); },
  failed: [],
  /* the games whose automatic update (0081) failed this run, or is waiting for a round to end: Discover's Update tiles show these only */
  updateFailed: new Set(),
  io,
  _idle: [],
  _running: null,

  /* As the app starts: every installed game, back on the home screen. */
  async load(){
    if (typeof indexedDB === 'undefined') return;
    let all = [];
    try { all = await tx('readonly', s => s.getAll()); } catch { return; }
    const sid = serverId();
    for (const rec of all || []){
      /* from another server: not this family's Store, so not started, not listed (and left alone in case the family goes back) */
      if (!fromHere(rec, sid)){ this.failed.push(rec.id); continue; }
      /* (a game kept before records noted their server: it came from this one) */
      if (!rec.server && sid){ rec.server = sid; try { await tx('readwrite', st => st.put(rec)); } catch {} }
      /* a download of a game that is now built in: gone, the built-in one plays (unless it is the feed's newer copy of it, still newer than this app's) */
      const over = isBuiltIn(rec.id) && rec.over && feedCopyWins(rec.manifest);
      if (isBuiltIn(rec.id) && !over){ try { await tx('readwrite', st => st.delete(rec.id)); } catch {} continue; }
      try { place(await start(rec), { over }); this.installed.set(rec.id, rec.version); if (rec.auto) this._auto.add(rec.id); if (over) this._over.add(rec.id); }
      catch (e){
        this.failed.push(rec.id);
        /* (made for an older kit: gone, so the Store offers it fresh) */
        if (e.stale) try { await tx('readwrite', st => st.delete(rec.id)); } catch {}
      }
    }
  },

  /* From the Store: download, check it's the very file the server listed,
     open it, start it, and keep it. */
  async install(entry, progress = () => {}){
    /* a built-in game is never downloaded over itself */
    const over = isBuiltIn(entry.id) && !!entry.auto && feedCopyWins(entry);
    if (isBuiltIn(entry.id) && !over){ progress(1); return listOf(entry.id).find(x => x.id === entry.id); }
    const rec = await io.fetchRec(entry, progress);
    if (over && !feedCopyWins(rec.manifest)) throw new Error('That copy is not the one listed.');
    if (over) rec.over = true;
    const g = await io.start(rec);
    progress(0.9);
    await io.save(rec);
    place(g, { over });
    this.installed.set(rec.id, rec.version);
    if (rec.auto) this._auto.add(rec.id);
    if (over) this._over.add(rec.id);
    progress(1);
    return g;
  },

  /* Downloaded games update themselves (0081). For every installed game the Store lists in a newer version, one at a time and in the
     background: fetch, check and start the new copy first; only then replace the old one (in storage and in GAMES). Any failure (the
     download, the hash, the kit, starting) keeps the old copy and leaves the game in updateFailed, so Discover's Update tile shows.
     A game being played (busy(id)) is swapped only once the round is over (roundEnded()). Offline, signed out or no list: nothing.
     opts: busy(id) -> true while that game is in a round; updated(game) after each swap. Answers the ids updated. */
  autoUpdate(list, opts = {}){
    if (this._running) return this._running;
    if (!Array.isArray(list) || !list.length) return Promise.resolve([]);
    const busy = opts.busy || (() => false);
    const todo = list.filter(e => e && !e.draft && !e.submission && !e.trial && (!isBuiltIn(e.id) || (this._over.has(e.id) && feedCopyWins(e))) && this.installed.has(e.id) && newer(e.version, this.installed.get(e.id)));
    if (!todo.length) return Promise.resolve([]);
    const run = (async () => {
      const done = [];
      for (const e of todo){
        try {
          const rec = await io.fetchRec(e);
          const over = isBuiltIn(e.id);
          if (over){ if (!feedCopyWins(rec.manifest)) throw new Error('not the copy listed'); rec.over = true; }
          const g = await io.start(rec);
          /* (fetched, checked and started: now only the swap is left, once nobody is playing this game) */
          while (busy(e.id)){ this.updateFailed.add(e.id); await new Promise(r => this._idle.push(r)); }
          await io.save(rec);
          place(g, { over });
          this.installed.set(rec.id, rec.version);
          this.updateFailed.delete(e.id);
          done.push(e.id);
          try { if (opts.updated) opts.updated(g); } catch {}
        } catch { this.updateFailed.add(e.id); }
      }
      return done;
    })();
    this._running = run.finally(() => { this._running = null; });
    return this._running;
  },
  /* a round ended (or the player left the game): a swap that was waiting can go on */
  roundEnded(){
    const w = this._idle; this._idle = [];
    w.forEach(r => r());
  },

  /* For the Store's banner and game pages: a game not downloaded yet,
     playing itself - fetched and checked just the same, started in the
     sandbox, and not kept. (A game already here is used as it is.) */
  async preview(entry){
    if (!entry.submission && !entry.draft && this.installed.get(entry.id) === entry.version){
      const here = GAMES.find(x => x.id === entry.id);
      if (here) return here;
    }
    return start(await fetchRec(entry));
  },

  /* A Store game's files, fetched and checked, not started or kept: for
     starting a new game from it in Create. */
  async source(entry){
    const rec = await fetchRec(entry);
    return { manifest: rec.manifest, code: rec.code };
  },

  /* A game being made in Create, as it is now: started in the sandbox just
     like a Store game, and not kept. */
  tryOut({ code, manifest }){
    return start({ id: manifest.id, version: manifest.version, manifest, code });
  },

  async remove(id){
    await io.drop(id);
    this.installed.delete(id); this._auto.delete(id);
    /* (the feed's copy of a built-in game: the built-in one back in its spot) */
    if (this._over.has(id)){ this._over.delete(id); unplace(id); return; }
    if (isBuiltIn(id)) return;
    const at = GAMES.findIndex(x => x.id === id);
    if (at >= 0) GAMES.splice(at, 1);
  }
};

/* A built-in game's feed copy too slow in the sealed worker here (sandbox.js onSlowGame: a 3D game under 25 frames a second): that version is
   noted (built-in-sources.js markSlow) and, once the round is over, the built-in copy is back in its spot (2026-12-17: the built-in copy is
   the fallback). */
onSlowGame((id, version) => {
  if (!library._over.has(id)) return;
  markSlow(id, version);
  library._idle.push(() => { library.remove(id).catch(() => {}); });
});
