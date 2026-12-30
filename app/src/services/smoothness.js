/* How smoothly a round ran, from every frame's time in milliseconds. Kept for the owner (not on the results screen any more: the family's screen is not the place for it) and shown quietly in
   Settings > Testing > "Last round", so games and machines can be compared without any tools: the average rate, and how bad the slowest 5% of frames were (a stutter shows there). */
export function smoothness(ms, mode){
  if (!ms || ms.length < 60) return '';
  const sorted = ms.slice().sort((a, b) => a - b);
  const avg = ms.reduce((a, b) => a + b, 0) / ms.length;
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  return `Smoothness: ${Math.round(1000 / avg)} frames a second on average, the slowest 5% over ${Math.round(p95)} ms${mode ? ` (${mode})` : ''}`;
}

/* Sentences strung into one results line: each ends in one full stop (or its own ! or ?), never "..". */
export function joinLine(...parts){
  let out = '';
  for (const p of parts){
    const t = String(p == null ? '' : p).trim();
    if (!t) continue;
    out = out ? out + (/[.!?…]$/.test(out) ? ' ' : '. ') + t : t;
  }
  return out.replace(/(?<!\.)\.\.(?!\.)/g, '.');
}

/* The last round's smoothness, kept in memory for Settings (the owner's "Last round ran at N frames a second"): { game, fps, line } or empty before a round. */
export const lastRound = { game: '', fps: 0, line: '' };
export function rememberRound({ game = '', ms = [], mode = '', extra = '' } = {}){
  const line = joinLine(smoothness(ms, mode), extra);
  const avg = ms && ms.length >= 60 ? ms.reduce((a, b) => a + b, 0) / ms.length : 0;
  lastRound.game = line ? game : ''; lastRound.fps = line && avg > 0 ? Math.round(1000 / avg) : 0; lastRound.line = line;
  return lastRound;
}
