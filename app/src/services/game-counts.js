/* How each game does on this TV, for the owner's Game counts page (ui/profiles/counts-screen.js) and Home's "Your family's favorites":
     started    a round began (GO), Play again's too        finished  it reached its results        again  Play again was picked
   and the game's heart (toolbox/hearts.js). Totals for each game, kept on this TV and sent nowhere: no child, no profile, no camera, no times.
   (If anonymous totals are ever sent, gameCounts() is the whole of what there is to send.) */
import { hearted, heartedIds } from '../toolbox/hearts.js';

const KEYS = { started: 'orlis.started', finished: 'orlis.finished', again: 'orlis.again' };

const read = (key) => { try { const m = JSON.parse(localStorage.getItem(key) || '{}'); return m && typeof m === 'object' ? m : {}; } catch { return {}; } };
/* { id: n } for one of them */
export const countsOf = (what) => read(KEYS[what]);
/* how often each game was played here, for Home: with the plays from before these counts (orlis.plays, read and no longer written; kept apart, as nobody knows how many of those were finished) */
export function playsMap(){
  const m = read('orlis.plays');
  for (const [id, n] of Object.entries(countsOf('started'))) m[id] = (m[id] || 0) + n;
  return m;
}
export function count(what, id){
  const m = countsOf(what); m[id] = (m[id] || 0) + 1;
  try { localStorage.setItem(KEYS[what], JSON.stringify(m)); } catch { /* (a full disk loses a number, never the round) */ }
}
/* every game with a count or a heart, the most started first: [{ id, started, finished, again, heart }] */
export function gameCounts(){
  const kinds = Object.keys(KEYS), maps = kinds.map(countsOf);
  return [...new Set([...maps.flatMap(Object.keys), ...heartedIds()])]
    .map(id => ({ id, ...Object.fromEntries(kinds.map((k, i) => [k, maps[i][id] || 0])), heart: hearted(id) }))
    .sort((a, b) => b.started - a.started);
}
