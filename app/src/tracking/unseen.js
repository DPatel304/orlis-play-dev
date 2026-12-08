/* Quiet unseen joints (owner, 2026-12-07: "up close to the laptop camera it can be a little glitchy").

   Close to the camera, the picture holds the head and shoulders but not the hips, knees or feet. MediaPipe still gives every one of
   the 33 points: the ones it can't see are guesses, low in confidence (visibility) or placed past the edge of the picture, and a fresh
   guess every look makes them shiver and jump. The One Euro filter (pose.js) used to treat a guess like a point it could see: and
   because a jumping guess looks FAST, the filter's speed term (BETA) let it through almost unsmoothed.

   So each point gets a SURENESS from 0 to 1: its visibility from VIS_LO (a guess) to VIS_HI (seen), times how far inside the picture
   it is (1 inside, falling to 0 by EDGE beyond the edge). Then the filter's rest cutoff is scaled from FLOOR (a guess) to 1 (seen),
   and its speed term by sureness itself, so a guess drifts slowly instead of following every jump. A point that is clearly seen and
   in the picture has sureness 1 and is filtered exactly as before: nothing changes at TV distance, where the whole body is in view.
   When a hidden point comes back into view its sureness rises with its visibility and the filter catches up at its usual speed.

   Plain numbers only, so pose.js (the usual filter) and steady.js (Steadier hands) both use it and tests can call it directly. */
export const VIS_LO = 0.3, VIS_HI = 0.65, EDGE = 0.06, FLOOR = 0.12;

const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;

/* How sure we are of one landmark ({ x, y, v } or { visibility }), 0 to 1. */
export function sureness(k){
  const v = k.v ?? k.visibility ?? 1;
  const seen = clamp01((v - VIS_LO) / (VIS_HI - VIS_LO));
  const out = Math.max(0, -k.x, k.x - 1, -k.y, k.y - 1);      /* how far past the picture's edge (0 inside) */
  return seen * clamp01(1 - out / EDGE);
}

/* The filter settings for a point that sure: { cutoff, beta } from the usual ones. */
export function quieted(s, minCutoff, beta){
  return { cutoff: minCutoff * (FLOOR + (1 - FLOOR) * s), beta: beta * s };
}
