/* How somebody who knows a Cubo Putt hole would putt from { x, z } at t s: { aim, power }, for the tests and the playtest rig. It tries the sensible putts and keeps the one that ends nearest. */
import { ahead, putt, roll } from '../../src/games/cubo-putt/course.js';
export function planPutt(hole, { x, z }, t){
  const head = ahead(hole, x, z), last = (hole.way || []).at(-1); let best = null;
  for (let p = 2; p <= 20; p++) for (const off of [0, -0.05, 0.05, -0.12, 0.12]){
    const b = putt(p / 20, head + off, x, z); let u = 0; while (!b.done && u < 15){ roll(b, hole, 1 / 20, () => {}, t + u); u += 1 / 20; }
    const d = Math.hypot(b.x - hole.cup[0], b.z - hole.cup[1]), far = b.done === 'in' ? -50 + Math.abs(off) : b.done === 'stop' ? d + (b.z > -11 && last ? 5 : 0) : 99; if (!best || far < best.far) best = { far, aim: head + off, power: p / 20 };
  }
  return best;
}
