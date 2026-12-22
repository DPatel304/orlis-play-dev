/* The small number helpers every part of the app uses (one copy, 2026-12-18 audit; games get them through the kit). */
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
/* xs (shares of the width) pushed apart, in their own order (or `by`'s: where they stand now, so two that aim at the same spot don't keep swapping), to at least `gap` from each other, and kept within lo..hi (closed up evenly when there isn't room) */
export function spreadOut(xs, gap, lo, hi, by = xs){
  const order = xs.map((x, i) => i).sort((a, b) => by[a] - by[b] || a - b), pos = order.map(i => xs[i]), n = pos.length - 1;
  if (n < 1) return xs;
  for (let it = 0; it < 24; it++) for (let k = 0; k < n; k++){ const d = pos[k + 1] - pos[k]; if (d < gap){ const m = (gap - d) / 2; pos[k] -= m; pos[k + 1] += m; } }
  for (let k = 1; k <= n; k++) pos[k] = Math.max(pos[k], pos[k - 1] + gap);        /* (whatever is left over: pushed on to the right) */
  if (pos[n] - pos[0] > hi - lo){ const k0 = pos[0], f = (hi - lo) / (pos[n] - pos[0]); for (let k = 0; k <= n; k++) pos[k] = lo + (pos[k] - k0) * f; }
  const shift = pos[0] < lo ? lo - pos[0] : pos[n] > hi ? hi - pos[n] : 0;
  order.forEach((i, k) => { xs[i] = pos[k] + shift; });
  return xs;
}
