/* The Family challenge (the owner, 2026-12-15: "family challenge on the bottom right long one"): one shared goal a week, in Home's box's long
   bottom-right spot; gone on 2026-12-16 for the week's stats, back on 2026-12-24 (0246), off Home again since 2026-12-29 (0289): it only counts, and boosts Cubo's level. Everyone's rounds add up to it, so it's the family against the goal, not child against child. A new one each Monday
   (local time), in turn from CHALLENGES; progress is kept on this TV (orlis.challenge) and starts again at 0 with each new week.
   A challenge is either a game's own count (`game` + `unit`, everyone's total in that game's rounds) or any rounds at all (`rounds: true`).
   The goals are first guesses (about six to eight rounds' worth): tune them here. */
import { isFamilyHidden } from './family-hidden.js';

export const CHALLENGES = [
  { id: 'apples', game: 'apple-catch', goal: 500, text: 'Catch 500 apples together' },
  { id: 'rounds', rounds: true, goal: 15, text: 'Play 15 games together' },
  { id: 'bounces', game: 'keep-it-up', goal: 300, text: 'Keep it up 300 times together' },
  { id: 'flowers', game: 'garden-grow', goal: 300, text: 'Grow 300 flowers together' },
  { id: 'blocks', game: 'stack-it-high', goal: 50, text: 'Build 50 blocks of tower together' },
  { id: 'fruit', game: 'save-the-harvest', goal: 400, text: 'Save 400 fruit together' }
];

const KEY = 'orlis.challenge';
const DAY = 864e5;
/* a Monday, the first week of the turn */
const FIRST = new Date(2024, 0, 1).getTime();

/* the Monday (local midnight) that starts the week `now` is in */
export function weekStart(now = Date.now()){
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7).getTime();
}

/* (every challenge's game comes with Orlis; a grown-up can hide one) */
const shown = (id) => !isFamilyHidden(id);
/* this week's challenge, from those the family can play (`has(id)`: is that game on Home; a rounds challenge always can be):
   { ...challenge, week, ends, n, done } */
export function challengeNow({ now = Date.now(), has = shown, list = CHALLENGES, store = storage() } = {}){
  const week = weekStart(now);
  /* the turn goes through the whole list, so the week's challenge stays the same when a game comes or goes; a week whose game isn't here is a rounds week */
  if (!list.length) return null;
  const k = Math.round((week - FIRST) / (7 * DAY));
  let c = list[((k % list.length) + list.length) % list.length];
  if (!c.rounds && !has(c.game)) c = list.find(x => x.rounds) || null;
  if (!c) return null;
  const saved = read(store);
  const n = saved && saved.week === week && saved.id === c.id ? Math.max(0, Number(saved.n) || 0) : 0;
  const ends = new Date(week + 7.5 * DAY);
  return { ...c, week, ends: new Date(ends.getFullYear(), ends.getMonth(), ends.getDate()).getTime(), n: Math.min(n, c.goal), done: n >= c.goal };
}

/* a finished round adds to this week's challenge: `gameId` and everyone's `total` in it. Returns the challenge after, or null if it didn't count. */
export function countRound({ gameId, total = 0, now = Date.now(), has, list, store = storage() } = {}){
  const c = challengeNow({ now, has, list, store });
  if (!c || c.done) return null;
  const add = c.rounds ? 1 : c.game === gameId ? Math.max(0, Math.round(Number(total) || 0)) : 0;
  if (!add) return null;
  const n = Math.min(c.goal, c.n + add);
  try { store.setItem(KEY, JSON.stringify({ week: c.week, id: c.id, n })); } catch {}
  return { ...c, n, done: n >= c.goal };
}

/* "3 days left", "Last day" */
export function daysLeft(c, now = Date.now()){
  const d = Math.max(1, Math.ceil((c.ends - now) / DAY));
  return d === 1 ? 'Last day' : `${d} days left`;
}

function storage(){ try { return localStorage; } catch { return null; } }
function read(store){ try { return JSON.parse(store.getItem(KEY) || 'null'); } catch { return null; } }
