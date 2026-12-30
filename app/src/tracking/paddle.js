/* Reading a paddle stroke: the hands' middle sweeping from one side of the body to the other, against the child's own size, so a small child paddling well beats a
   grown-up paddling gently (first River Row's, a game since retired). */
/* Everything is in SHOULDER WIDTHS (each player's own size). The hands' middle is read against the middle of the shoulders: + is the screen's right. */
export const STROKE = { on: 0.3, min: 0.62, gap: 0.3, kick: 0.4, first: 0.6 };
/* a glide: the boat's push from strokes, 0..1, drops off at DRAG a second; the push is the glide plus the any-movement flow */
export const GLIDE = { drag: 1.1, cap: 1 };
export const FLOW_SHARE = 0.3;
export const SIDE = { lo: 0.8, full: 4 }, ANY = { lo: 0.5, full: 2.2 };
export const POINT_MAX = 8;
export const ramp = (v, r) => { const u = Math.max(0, Math.min(1, (v - r.lo) / (r.full - r.lo))); return u * u * (3 - 2 * u); };
const vis = (k) => !!k && (k.v ?? k.visibility ?? 1) > 0.4;
const POINTS = [0, 11, 12, 15, 16, 23, 24];
export function shoulders(lm){
  if (!lm || !vis(lm[11]) || !vis(lm[12])) return null;
  const w = Math.hypot(lm[11].x - lm[12].x, lm[11].y - lm[12].y);
  return w > 0.02 ? w : null;
}
/* the hands' middle, or null: the wrists seen, else the hands the tracker keeps */
export function handsMid(p){
  if (p.lm){ const a = vis(p.lm[15]) ? p.lm[15] : null, b = vis(p.lm[16]) ? p.lm[16] : null; if (a && b) return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; if (a || b){ const q = a || b; return { x: q.x, y: q.y }; } return null; }
  const h = p.hands; return h && h.left && h.right ? { x: (h.left.x + h.right.x) / 2, y: (h.left.y + h.right.y) / 2 } : null;
}
/* How far the hands' middle is to the side of the body's middle, in shoulder widths (+ to the screen's right). Without the shoulders (or a mouse) a fixed span stands in. */
export function swingOf(p, size){
  const m = handsMid(p); if (!m) return null;
  if (p.lm){ const sw = shoulders(p.lm); if (sw && vis(p.lm[11]) && vis(p.lm[12])) return (m.x - (p.lm[11].x + p.lm[12].x) / 2) / sw; return (m.x - p.centre.x) / size; }
  return (m.x - 0.5) / 0.18;       /* the mouse: its side of the screen, 0.18 of the width is about one shoulder width of travel */
}
/* How the body moved between two frames: { side: the hands' sideways speed, any: the two fastest points } in shoulder widths a second. `prev` is { pts, mid } of the last frame. */
export function readFlow(p, prev, dt, size){
  const none = { side: 0, any: 0 };
  if (!p || !p.present) return none;
  const d = Math.max(dt, 1 / 120), m = handsMid(p);
  if (!p.lm){
    const h = p.hands || {}, v = Math.min(POINT_MAX, Math.max((h.left && h.left.speed) || 0, (h.right && h.right.speed) || 0) / size);
    return { side: m && prev && prev.mid ? Math.min(POINT_MAX, Math.abs(m.x - prev.mid.x) / d / size) : v * 0.7, any: v };
  }
  if (!prev || !prev.pts) return none;
  const sp = [];
  for (const k of POINTS){ const a = p.lm[k], b = prev.pts[k]; if (vis(a) && b) sp.push(Math.min(POINT_MAX, Math.hypot(a.x - b.x, a.y - b.y) / d / size)); }
  sp.sort((a, b) => b - a);
  const any = sp.length ? (sp.slice(0, 2).reduce((a, b) => a + b, 0) / Math.min(2, sp.length)) : 0;
  return { side: m && prev.mid ? Math.min(POINT_MAX, Math.abs(m.x - prev.mid.x) / d / size) : 0, any };
}
/* A paddler's stroke counter: feed the swing each frame; it says how big a stroke just happened (0 for none). Pure, for the tests. */
export function newPaddler(){ return { side: 0, ext: 0, last: -9, t: 0 }; }
export function paddleStep(st, swing, dt){
  st.t += dt;
  if (swing == null) return 0;
  let out = 0;
  const s = swing >= STROKE.on ? 1 : swing <= -STROKE.on ? -1 : 0;
  if (s !== 0){
    if (s !== st.side){
      /* arriving on a side: from the other side it is a full stroke (if the sweep was big enough), from the middle a half one */
      const span = st.side !== 0 ? Math.abs(st.ext) + Math.abs(swing) : 0;
      if (st.t - st.last >= STROKE.gap){
        if (st.side !== 0 && span >= STROKE.min){ out = Math.min(1, 0.7 + 0.3 * span / 1.6); st.last = st.t; }
        else if (st.side === 0 && st.t - st.last > 0.9){ out = STROKE.first; st.last = st.t; }
      }
      st.side = s; st.ext = swing;
    } else if (Math.abs(swing) > Math.abs(st.ext)) st.ext = swing;
  } else if (Math.abs(swing) < STROKE.on * 0.5 && st.side !== 0 && st.t - st.last > 0.9){ st.side = 0; st.ext = 0; }      /* settled in the middle: the next side is a fresh start */
  return out;
}
