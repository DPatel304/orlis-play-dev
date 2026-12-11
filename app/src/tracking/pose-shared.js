/* What every game may know about the camera's players, without the camera
   engine itself: the names of the body's points, the skeleton between them,
   and the four players' colours. (pose.js re-exports these; a downloaded
   game carries its own copy - see app/kit/runtime.) */

/* Landmark indices we actually use. MediaPipe gives 33; naming the handful
   that matter keeps the game code readable. */
export const L = {
  NOSE:0, L_EYE:2, R_EYE:5,
  L_SHOULDER:11, R_SHOULDER:12, L_ELBOW:13, R_ELBOW:14, L_WRIST:15, R_WRIST:16,
  L_HIP:23, R_HIP:24, L_KNEE:25, R_KNEE:26, L_ANKLE:27, R_ANKLE:28
};

/* Drawn skeleton: pairs of landmark indices. */
import { color } from '../games/assets/palette.js';
export const BONES = [
  [11,12],[11,13],[13,15],[12,14],[14,16],
  [11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]
];

/* Up to four can play at once, each in their own colour - the games are
   made for four. PLAYING is how many places the camera fills (it was 2
   while we play-tested with our own children; now all four). Lower it to
   seat fewer. */
export const MAX_PLAYERS = 4;
export const PLAYING = 4;
/* The player colours are favourites (0040), by default the first four; player-colours.js re-fills this one array in place when it is known
   who is playing (U8), so every game that reads PLAYER_COLORS[i] gets that player's avatar colour. */
export const DEFAULT_PLAYER_FAVS = ['sky', 'green', 'yellow', 'pink'];   /* the four wristband colours (decision 0073) */
/* The colours a child can pick for their Cubo (decision 0108): the four above and purple. In a round the chosen profile keeps its colour and the others take the nearest free one (player-colours.js). */
export const PLAYER_FAVS = [...DEFAULT_PLAYER_FAVS, 'purple'];
export const PLAYER_COLORS = DEFAULT_PLAYER_FAVS.map(n => color('fav.' + n));

/* Where a head is: the nose, or between the eyes, or the ears; failing
   all those, just above the shoulders. */
export function headOf(lm){
  const seen = (k) => lm[k] && (lm[k].v ?? lm[k].visibility ?? 1) > 0.5;
  const mid = (a, b) => ({ x: (lm[a].x + lm[b].x) / 2, y: (lm[a].y + lm[b].y) / 2 });
  if (seen(L.NOSE)) return { x: lm[L.NOSE].x, y: lm[L.NOSE].y };
  if (seen(L.L_EYE) && seen(L.R_EYE)) return mid(L.L_EYE, L.R_EYE);
  if (seen(7) && seen(8)) return mid(7, 8);
  const sh = mid(L.L_SHOULDER, L.R_SHOULDER);
  return { x: sh.x, y: sh.y - sizeOf(lm) * 0.35 };
}

/* Torso length: shoulders to hips. Bigger is closer to the camera. */
export function sizeOf(lm){
  const sx = (lm[L.L_SHOULDER].x + lm[L.R_SHOULDER].x) / 2, sy = (lm[L.L_SHOULDER].y + lm[L.R_SHOULDER].y) / 2;
  const hx = (lm[L.L_HIP].x + lm[L.R_HIP].x) / 2, hy = (lm[L.L_HIP].y + lm[L.R_HIP].y) / 2;
  return Math.hypot((hx - sx) * 16 / 9, hy - sy);
}
