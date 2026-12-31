/* A putt, read from the body: both hands drawn away from where they hang, then back through. Everything is in the child's own torso lengths, so a small child's putt counts as much as a grown-up's.
   Either side works, so it does not matter which hand they write with; drawing slowly back down again is no putt. Pure, for the tests. */
import { clamp } from '../../../kit/index.js';

export const PUTT = { on: 0.26, full: 0.85, through: 0.5, quick: 0.6 };      /* how far the hands must go to count, how far is a full putt, what is left of that when they are through, how long they may take from the top (s) */
export const newPutter = () => ({ away: 0, top: 0, topAt: 0, side: -1, calm: false, t: 0 });
export const powerOf = (away) => clamp((away - PUTT.on) / (PUTT.full - PUTT.on), 0, 1);

/* how far the hands are from hanging: { away, side }, or null. To the side counts from the first inch; up, only from the chest on (a child turned sideways swings towards us, and all we see is their hands rise) */
export function handsAway(p){
  const lm = p?.lm; if (!lm || !p.hands?.left || !p.hands.right) return null;
  const torso = Math.max(0.05, p.scale / 2.4), sx = (lm[11].x + lm[12].x) / 2, sy = (lm[11].y + lm[12].y) / 2;      /* (the tracker's scale is 2.4 torsos) */
  const dx = ((p.hands.left.x + p.hands.right.x) / 2 - sx) * 16 / 9 / torso, up = 1 - ((p.hands.left.y + p.hands.right.y) / 2 - sy) / torso;
  return { away: Math.hypot(dx, Math.max(0, up - 0.6)), side: Math.abs(dx) < 0.1 ? 0 : Math.sign(dx) };
}
/* feed it every frame; the putt's power 0..1 the moment the hands come through, else null */
export function putterStep(s, hands, dt){
  s.t += dt; if (!hands) return null;
  s.away = hands.away; if (s.away < PUTT.on * 0.8 && s.top < PUTT.on) s.calm = true;
  if (s.away >= s.top || s.t - s.topAt > PUTT.quick){ s.top = s.away; s.topAt = s.t; if (hands.side && s.away > PUTT.on * 0.6) s.side = hands.side; }
  if (!s.calm || s.top < PUTT.on || s.away > s.top * PUTT.through) return null;
  const power = powerOf(s.top); s.top = s.away; s.topAt = s.t; s.calm = false; return power;
}
