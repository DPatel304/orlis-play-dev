/* Live games (the owner, 2026-12-17: "Orlis Play does updates only when the actual non-gaming portion is updated. If a game is updated or
   added, that should be handled within the home screen and not require any restart").

   Orlis Play's own games come to the family's server from the games feed (server/src/games-feed.js), marked `auto` in the Store list. Here
   the TV takes them by itself:
     - a new one is downloaded, checked and started in the sandbox (library.install), then it is early in Home's first row (home-model.js
       newMarks), with a short "New game" toast;
     - a newer version of one it has is swapped in when nobody is playing it (library.autoUpdate, 0081);
     - one the owner took out of the Store is taken off this TV too (not while it is being played);
     - a game built into the app that changed since the app was built: the feed's copy plays in its place, in its spot on Home, with no toast
       (built-in-sources.js feedCopyWins; never in development, where your own folder's games always play). When the app catches up, or the
       copy is taken out, the built-in one is back.
   It never runs before Home is up, and never holds anything up: start-up plays from the games already on the PC, and all of this happens in
   the background (the owner: no long loading screen). The TV hears of a change at once: one request held open at the server
   (GET /api/store/wait), answered only when the Store changes; nothing is sent while nothing happens. */
import { account } from './account.js';
import { week } from './week.js';
import { library, isBuiltIn } from './library.js';
import { feedCopyWins, otherKit } from './built-in-sources.js';
import { appMode } from './mode.js';
import { newer } from './store.js';
import { toast } from '../toolbox/toast.js';

/* What to do with this Store list: the auto games to fetch, the ones to update, the ones to take off. Pure (tested).
   overHere: the built-in games now playing from a feed copy;  wins(entry): may the feed's copy of this built-in game play (feedCopyWins);
   later(entry): the newest copy needs the next app update (otherKit): the copy here plays on until then, never the older built-in game */
export function plan(list, installed, autoHere = new Set(), { overHere = new Set(), wins = feedCopyWins, later = otherKit } = {}){
  const all = (Array.isArray(list) ? list : []).filter(e => e && e.auto && typeof e.id === 'string');
  const auto = all.filter(e => !isBuiltIn(e.id) || wins(e));
  const listed = new Set([...auto, ...all.filter(e => later(e))].map(e => e.id));
  return {
    fetch: auto.filter(e => !installed.has(e.id)),
    update: auto.filter(e => installed.has(e.id) && newer(e.version, installed.get(e.id))),
    remove: [...new Set([...autoHere, ...overHere])].filter(id => installed.has(id) && !listed.has(id))
  };
}

let busy = null;
/* Take what the Store list says, in the background. opts: playing(id) -> true while that game is in a round; changed(names) after Home's
   games changed (names of games that arrived). */
export function takeLive(opts = {}){
  if (busy) return busy;
  const list = week.store && week.store.games;
  if (!list || !account.signedIn || appMode.creator()) return Promise.resolve([]);
  const playing = opts.playing || (() => false);
  busy = (async () => {
    const p = plan(list, library.installed, library.autoHere ? library.autoHere() : new Set(), { overHere: library.overHere ? library.overHere() : new Set() });
    const came = [];
    let swapped = 0;
    for (const e of p.fetch){
      /* (a built-in game's newer copy: the same game in its spot, not a new one) */
      if (isBuiltIn(e.id)){ if (playing(e.id)) continue; try { await library.install({ ...e }); swapped++; } catch {} continue; }
      try { const g = await library.install({ ...e }); if (g) came.push(g.name || e.name); } catch { /* (it is tried again at the next change) */ }
    }
    let gone = 0;
    for (const id of p.remove){ if (playing(id)) continue; try { await library.remove(id); gone++; } catch {} }
    let updated = [];
    if (p.update.length) updated = await library.autoUpdate(list, { busy: playing }).catch(() => []);
    if (came.length || gone || swapped || updated.length){ try { if (opts.changed) opts.changed(came); } catch {} }
    return came;
  })().finally(() => { busy = null; });
  return busy;
}

/* Listen for the Store changing, and take what changed. Started once, after Home is up. */
let running = false;
export function watchLive(opts = {}){
  if (running) return;
  running = true;
  (async () => {
    let n = 0;
    /* (first, what the Store already had while this TV was off: a moment after Home is up) */
    await new Promise(r => setTimeout(r, 3000));
    try { await takeLive(opts); } catch {}
    while (true){
      if (!account.needed || !account.signedIn || account.waiting || appMode.creator()){ await new Promise(r => setTimeout(r, 15000)); continue; }
      const s = account.state;
      try {
        const r = await fetch(`${s.server.url.replace(/\/$/, '')}/api/store/wait?since=${n}`, { headers: { Authorization: `Bearer ${s.token}` }, signal: AbortSignal.timeout(60000) });
        const got = r.ok ? await r.json().catch(() => null) : null;
        /* (an older server, with no live games: ask again much later) */
        if (r.status === 404 || (r.ok && !(got && Number.isFinite(got.n)))){ await new Promise(r => setTimeout(r, 10 * 60 * 1000)); continue; }
        if (!r.ok) throw new Error(String(r.status));
        await new Promise(r => setTimeout(r, 500));                    /* (never more than two asks a second, whatever the server does) */
        if (got.n === n) continue;
        const first = n === 0; n = got.n;
        if (first) continue;                                            /* (the first answer only says where the number is now) */
        const moved = await week.refresh({ force: true }).catch(() => false), came = await takeLive(opts);
        if (moved && !came.length && opts.changed) opts.changed([]);     /* (another family's game came or went: Home is drawn again) */
      } catch {
        await new Promise(r => setTimeout(r, 15000));                   /* (server out of reach: try again shortly) */
      }
    }
  })();
}

/* the toast for games that just arrived */
export function sayArrived(names){
  if (!names || !names.length) return;
  toast(names.length === 1 ? `New game: ${names[0]}` : `${names.length} new games`, { ms: 4000 });
}
