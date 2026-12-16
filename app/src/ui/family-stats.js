/* Family stats (the owner, 2026-12-16: "Let's put stats where the challenges are"): this week on this TV, in Home's box where the Family challenge was:
   minutes played, games played, and the family's biggest count in one game ("380 balloons popped"). A new week each Monday (local time), as the
   challenge's (family-challenge.js weekStart). Kept on this TV (orlis.weekStats). */
import { weekStart } from './family-challenge.js';

const KEY = 'orlis.weekStats';

/* a finished round adds to this week: its game, how long it ran (`secs`) and everyone's `total` in it */
export function countWeek({ gameId, secs = 0, total = 0, now = Date.now(), store = storage() } = {}){
  if (!gameId) return null;
  const w = weekStats({ now, store });
  const games = { ...w.games };
  games[gameId] = (games[gameId] || 0) + Math.max(0, Math.round(Number(total) || 0));
  const next = { week: w.week, secs: w.secs + Math.max(0, Math.round(Number(secs) || 0)), rounds: w.rounds + 1, games };
  try { store.setItem(KEY, JSON.stringify(next)); } catch {}
  return next;
}

/* this week so far: { week, secs, rounds, games: { gameId: total } } (all 0 in a new week) */
export function weekStats({ now = Date.now(), store = storage() } = {}){
  const week = weekStart(now);
  let saved = null; try { saved = JSON.parse(store.getItem(KEY) || 'null'); } catch {}
  if (!saved || saved.week !== week) return { week, secs: 0, rounds: 0, games: {} };
  return { week, secs: Math.max(0, Number(saved.secs) || 0), rounds: Math.max(0, Number(saved.rounds) || 0), games: saved.games && typeof saved.games === 'object' ? saved.games : {} };
}

/* the words on the tile: { big: "42 minutes played", line: "12 games · 380 balloons popped" }; `words(gameId, n)` says a game's count ("380 balloons popped") */
export function statsWords(st, words = (id, n) => `${n}`){
  if (!st || !st.rounds) return { big: 'A new week', line: 'Play a game to start the count' };
  const min = Math.round(st.secs / 60);
  const big = min < 1 ? 'Just getting started' : `${min} minute${min === 1 ? '' : 's'} played`;
  const best = Object.entries(st.games).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])[0];
  const parts = [`${st.rounds} game${st.rounds === 1 ? '' : 's'}`];
  if (best) parts.push(words(best[0], best[1]));
  return { big, line: parts.join(' · ') };
}

function storage(){ try { return localStorage; } catch { return null; } }
