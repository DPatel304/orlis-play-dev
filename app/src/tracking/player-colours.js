/* U8: your avatar's colour is your player colour (0040, 0042). Pills, hands, lanterns and score pops read PLAYER_COLORS[i]; this is the one
   place that decides what that is, knowing who is playing.

     resolveColours(wanted, n, chosen)
                                  wanted[i]: the favourite name player i asked for (their avatar's colour), or null for a guest.
                                  chosen: the seat of the profile picked in "Who's playing?" (0108), or -1.
                                  Returns a favourite name per player, all different, all of the five player colours (blue, green, yellow, pink,
                                  purple): the chosen profile's seat keeps its colour first; then whoever comes first keeps theirs; a later
                                  child whose colour is taken gets the nearest free one of the five; a guest gets the next free one.
     setPlayerColours(wanted, chosen)
                                  resolves, then re-fills PLAYER_COLORS in place (every importer sees it) and returns the names. */
import { color } from '../games/assets/palette.js';
import { PLAYER_COLORS, MAX_PLAYERS, DEFAULT_PLAYER_FAVS } from './pose-shared.js';
import { FAVS, nearestFav } from '../toolbox/look.js';

export function resolveColours(wanted = [], n = MAX_PLAYERS, chosen = -1){
  const out = Array(n).fill(null), taken = new Set();
  const asked = Array.from({ length: n }, (_, i) => (FAVS.includes(wanted[i]) ? wanted[i] : null));
  /* the profile chosen in "Who's playing?" is served first, so it always keeps its own colour (0108); then the seats in order */
  const order = Array.from({ length: n }, (_, i) => i);
  if (chosen >= 0 && chosen < n) order.sort((a, b) => (b === chosen) - (a === chosen) || a - b);
  /* first come, first kept */
  order.forEach(i => { const w = asked[i]; if (w && !taken.has(w)){ out[i] = w; taken.add(w); } });
  /* a clash: the nearest of the five that is free */
  order.forEach(i => {
    const w = asked[i];
    if (!w || out[i]) return;
    const free = FAVS.filter(f => !taken.has(f));
    out[i] = nearestFav(color('fav.' + w), free); taken.add(out[i]);
  });
  /* a guest: the next free one, from their own place's colour on */
  out.forEach((v, i) => {
    if (v) return;
    const order = [...DEFAULT_PLAYER_FAVS.slice(i % DEFAULT_PLAYER_FAVS.length), ...FAVS];
    out[i] = order.find(f => !taken.has(f)); taken.add(out[i]);
  });
  return out;
}

export function setPlayerColours(wanted, chosen = -1){
  const names = resolveColours(wanted, MAX_PLAYERS, chosen);
  names.forEach((nm, i) => { PLAYER_COLORS[i] = color('fav.' + nm); });
  return names;
}
