/* A child's lean as -1..1, for the games steered by leaning (first Rocket Race's, a game since retired): the shoulders against the hips in the child's own shoulder widths. */
import { pose } from './pose.js';
import { shoulders } from './paddle.js';

const LEAN_FULL = 0.5, LEAN_DEAD = 0.07;       /* shoulder widths: all the way over, and still standing straight */
const vis = (k) => !!k && (k.v ?? k.visibility ?? 1) > 0.4;
/* How far the torso leans sideways, in shoulder widths (+ to the screen's right): the middle of the shoulders against the middle of the hips. null when the hips are not seen. */
export function torsoLean(lm){
  const sw = shoulders(lm);
  if (!sw || !vis(lm[23]) || !vis(lm[24])) return null;
  return ((lm[11].x + lm[12].x) / 2 - (lm[23].x + lm[24].x) / 2) / sw;
}
/* a lean in shoulder widths as -1..1 (the dead zone is nothing, LEAN_FULL is all the way) */
export const leanUnit = (v) => Math.sign(v) * Math.max(0, Math.min(1, (Math.abs(v) - LEAN_DEAD) / (LEAN_FULL - LEAN_DEAD)));
/* with no hips in view, the shoulders' shift from where they have been standing; with the mouse, its side of the screen */
export function leanOf(p, st, dt){
  if (p.lm){
    const tl = torsoLean(p.lm), sh = shoulders(p.lm);
    if (tl != null) return leanUnit(tl);
    if (sh){ const sx = (p.lm[11].x + p.lm[12].x) / 2; if (st.home == null) st.home = sx; st.home += (sx - st.home) * Math.min(1, dt * 0.3); return leanUnit((sx - st.home) / sh); }
    return 0;
  }
  return pose.mouse && pose.mouse.active ? leanUnit((pose.mouse.x - 0.5) * 1.2) : 0;
}
