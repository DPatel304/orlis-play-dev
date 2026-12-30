/* What each game built into this app is (the owner, 2026-12-17: "If a game is updated or added, that should be handled within the home screen
   and not require any restart"): the app's build notes, for every built-in game that packs for the shared kit library, the same `source` hash
   the games feed gives its copy (app/kit/build-feed.mjs sourceOf), and the hash of the kit library it is built with (vite.config.js).
   In development (npm run dev, tauri dev) there is nothing noted, so the games in your own folder are always the ones that play. */
import BUILT from 'virtual:orlis-built-in';
import { newer } from './store.js';

let now = BUILT || { dev: true };

/* A feed copy of a 3D game that ran too slowly in the sealed worker on this TV (services/sandbox.js onSlowGame): that version is not used again here,
   and the built-in copy plays. Kept on this TV; a newer version of the game is tried afresh. */
const SLOW_KEY = 'orlis.slowCopies';
const slowList = () => { try { const o = JSON.parse(localStorage.getItem(SLOW_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
export const isSlow = (id, version) => !!version && slowList()[id] === version;
export function markSlow(id, version){ try { const o = slowList(); o[id] = String(version); localStorage.setItem(SLOW_KEY, JSON.stringify(o)); } catch {} }
export const builtInSources = () => now;
/* (tests only) */
export const setBuiltInSources = (b) => { now = b || { dev: true }; };

/* Was this feed copy packed for another kit library than this app's? */
export const otherKit = (entry, b = now) => !!(b && b.lib && entry && entry.lib && entry.lib !== b.lib);

/* May the games feed's copy of a built-in game play in its place? Only when this is a real build (never in development), the copy was packed
   for the very kit library this app has, and it is a different game from the one built in, and not an older one (`at`: when this app's code
   was merged; the feed can fall behind the app, and its old copy must not take a newer game's place).
   Once the app is updated to that game, the copies match again and the built-in one plays. entry: a Store entry or a manifest. */
export function feedCopyWins(entry, b = now){
  if (!b || b.dev || !entry || typeof entry.id !== 'string') return false;
  if (isSlow(entry.id, entry.version)) return false;
  if (b.at && newer(b.at, entry.version)) return false;
  const mine = b.codes && b.codes[entry.id];
  return !!(mine && b.lib && entry.lib === b.lib && typeof entry.source === 'string' && entry.source !== mine);
}
