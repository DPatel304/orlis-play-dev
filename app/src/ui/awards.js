/* A small award for every child on the results stage (decision 0195): measured from the camera's landmarks during the round, so it is always true.
   track() adds one frame of a child's pose; awardsFor() hands out one award each, the first award to whoever did most of it, the next to whoever did most
   of that among the rest, and so on. A child the camera never saw gets none. */
export const AWARDS = [['motion', 'Super mover'], ['reach', 'Highest reach'], ['jump', 'Big jumper'], ['feet', 'Fast feet']];

const STEP_MAX = 0.2;      /* (a jump of more than a fifth of the picture in one frame is the tracker losing someone, not a move) */
const mid = (lm, a, b) => (lm[a].y + lm[b].y) / 2;

export function track(stats, seat, lm){
  if (!lm || !lm[28]) return;
  const s = stats.get(seat);
  if (!s){ stats.set(seat, { motion: 0, reach: 0, jump: 0, feet: 0, hip: mid(lm, 23, 24), last: lm }); return; }
  const d = (i) => Math.min(STEP_MAX, Math.hypot(lm[i].x - s.last[i].x, lm[i].y - s.last[i].y));
  s.motion += d(15) + d(16); s.feet += d(27) + d(28);
  s.reach = Math.max(s.reach, mid(lm, 11, 12) - Math.min(lm[15].y, lm[16].y));
  const hip = mid(lm, 23, 24); s.hip += (hip - s.hip) * 0.02; s.jump = Math.max(s.jump, s.hip - hip);      /* (the hips' slow average is where they stand) */
  s.last = lm;
}

/* seat -> the award's words */
export function awardsFor(stats, seats){
  const out = {}, left = seats.filter(i => stats.has(i));
  for (const [key, words] of AWARDS){
    if (!left.length) break;
    const best = left.reduce((a, b) => stats.get(b)[key] > stats.get(a)[key] ? b : a);
    out[best] = words; left.splice(left.indexOf(best), 1);
  }
  return out;
}
