/* Counting tries of a move (stretch up, flap, squat, lift the knees, lean) from the camera's landmarks, in the child's own size. With no landmarks (the mouse, in testing) a fast hand counts as a try. */
import { L } from '../../../kit/index.js';

/* thresholds, in body sizes (pose's scale) */
export const T = { reachUp: 0.15, flapUp: 0.05, flapDown: 0.1, squatDown: 0.13, squatUp: 0.06, kneeUp: 0.2, lean: 0.1, handFast: 0.5 };

const seen = (p, i) => p.lm && p.lm[i] && (p.lm[i].v ?? 1) > 0.4 ? p.lm[i] : null;

/* tries this frame by player p at the given move; st is that player's own memory for it */
export function triesOf(move, p, st, dt){
  if (!p || !p.present) return 0;
  const s = p.scale || 0.3;
  if (!p.lm){
    /* no landmarks (the mouse): a fast hand is a try, at most a few a second */
    st.cool = Math.max(0, (st.cool || 0) - dt);
    const h = p.hands || {}, fast = Math.max((h.left && h.left.speed) || 0, (h.right && h.right.speed) || 0) > T.handFast;
    if (fast && st.cool <= 0){ st.cool = 0.45; return 1; }
    return 0;
  }
  const nose = seen(p, L.NOSE), lw = seen(p, L.L_WRIST), rw = seen(p, L.R_WRIST), ls = seen(p, L.L_SHOULDER), rs = seen(p, L.R_SHOULDER);
  const lh = seen(p, L.L_HIP), rh = seen(p, L.R_HIP), lk = seen(p, L.L_KNEE), rk = seen(p, L.R_KNEE);
  if (move === 'reach'){
    if (!nose) return 0;
    const up = [lw, rw].some(w => w && (nose.y - w.y) / s > T.reachUp);
    if (up && !st.up){ st.up = true; return 1; }
    if (!up) st.up = false;
    return 0;
  }
  if (move === 'flap'){
    if (!ls || !rs) return 0;
    const shy = (ls.y + rs.y) / 2;
    const up = [lw, rw].some(w => w && (shy - w.y) / s > T.flapUp);
    const down = [lw, rw].every(w => !w || (w.y - shy) / s > T.flapDown);
    if (up && !st.up){ st.up = true; return 1; }
    if (down) st.up = false;
    return 0;
  }
  if (move === 'squat'){
    if (!p.centre) return 0;
    const y = p.centre.y;
    if (st.base == null) st.base = y;
    if (!st.down) st.base += (y - st.base) * Math.min(1, dt * 0.4);      /* standing height follows slowly */
    const low = (y - st.base) / s;
    if (!st.down && low > T.squatDown){ st.down = true; return 0; }
    if (st.down && low < T.squatUp){ st.down = false; return 1; }
    return 0;
  }
  if (move === 'march'){
    let n = 0;
    for (const [k, h, key] of [[lk, lh, 'l'], [rk, rh, 'r']]){
      if (!k || !h) continue;
      const lifted = (k.y - h.y) / s < T.kneeUp;
      if (lifted && !st[key]){ st[key] = true; n++; }
      if (!lifted) st[key] = false;
    }
    return n;
  }
  if (move === 'lean'){
    if (!ls || !rs || !lh || !rh) return 0;
    const dx = ((ls.x + rs.x) / 2 - (lh.x + rh.x) / 2) / s;
    const side = dx > T.lean ? 1 : dx < -T.lean ? -1 : 0;
    if (side && side !== st.side){ st.side = side; return 1; }
    return 0;
  }
  return 0;      /* (jumps come from the jump watch) */
}
