/* Live games (the owner, 2026-12-17: "Orlis Play does updates only when the actual non-gaming portion is updated. If a game is updated or
   added, that should be handled within the home screen and not require any restart").

   Once Home is up, the TV hears of a change at the family's server at once: one request held open there (GET /api/store/wait), answered only when
   something changes. Then our own games' list is read again (own-games.js): a new game is on Home, a newer version of one kept here comes in the
   background, and one taken out goes. It never runs before Home is up, and never holds anything up. */
import { account } from './account.js';
import { week } from './week.js';
import { refreshOwn, updateOwn } from './own-games.js';
import { appMode } from './mode.js';
import { toast } from '../toolbox/toast.js';

const wait = (ms) => new Promise(r => setTimeout(r, ms));
/* changed(names): Home's games changed; names: the ones that are new */
let running = false;
export async function watchLive({ changed = () => {} } = {}){
  if (running) return;
  running = true;
  const look = async () => { const came = await refreshOwn().catch(() => null); updateOwn(); return came; };
  await wait(3000);                                                       /* (a moment after Home is up) */
  for (let n = 0; ;){
    if (!account.needed || !account.signedIn || account.waiting || appMode.creator()){ await wait(15000); continue; }
    const s = account.state;
    try {
      const r = await fetch(`${s.server.url.replace(/\/$/, '')}/api/store/wait?since=${n}`, { headers: { Authorization: `Bearer ${s.token}` }, signal: AbortSignal.timeout(60000) });
      const got = r.ok ? await r.json().catch(() => null) : null;
      /* (an older server, with no live games: ask again much later) */
      if (r.status === 404 || (r.ok && !Number.isFinite(got?.n))){ await wait(10 * 60 * 1000); continue; }
      if (!r.ok) throw new Error(String(r.status));
      await wait(500);                                                    /* (never more than two asks a second, whatever the server does) */
      if (got.n === n) continue;
      const first = n === 0; n = got.n;
      const moved = !first && await week.refresh({ force: true }).catch(() => false);      /* (the first answer only says where the number is now) */
      const came = await look();
      if (came || moved) changed(came || []);
    } catch { await wait(15000); }                                        /* (server out of reach: try again shortly) */
  }
}

/* the toast for games that just arrived */
export function sayArrived(names){
  if (names.length) toast(names.length === 1 ? `New game: ${names[0]}` : `${names.length} new games`, { ms: 4000 });
}
