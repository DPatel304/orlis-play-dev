/* A player the camera can't see during a round (Dharmesh, 2026-12-29, 0276): for GRACE seconds nothing changes on screen, then they are drawn grey and resting until they are seen again.
   This only decides what is drawn: who can score or miss is still `present`. Outside a round (pose.admit is null) nobody is away, only present or not. */
import { pose } from './pose.js';
import { PLAYER_COLORS } from './pose-shared.js';
import { color } from '../games/assets/palette.js';

export const GRACE = 3;
/* seconds since player i of this round went out of sight (0 while seen, or not in the round) */
function awayFor(i){
  const p = pose.players[i];
  if (!p || p.present || !pose.admit?.has(i)) return 0;
  return p.goneAt == null ? Infinity : p.lostFor + (pose.clock() - p.goneAt) / 1000;
}
/* on screen: seen, or away from a round they are in */
export const shown = (i) => !!pose.players[i]?.present || awayFor(i) > 0;
/* away too long: grey */
export const unseen = (i) => awayFor(i) > GRACE;
export const seatColour = (i) => (unseen(i) ? color('fav.grey') : PLAYER_COLORS[i]);
