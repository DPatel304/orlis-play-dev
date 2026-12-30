/* Help in play, in a game that has no move cards (0293): inst.needs(seat) says which move child `seat` should be doing now, or null, and a small Cubo of their own does it beside their feet when
   the move is new to them, or when they have stood still for STUCK seconds while it is wanted. It goes when they move, or when the move is no longer wanted.

     step(dt, players, n, needs)   once a frame       draw(c, W, H, players, lookOf)
   Shell only. (A game with a part of the screen for each child draws its own: turbo-cubo/view3d.js.) */
import { IdleWatch } from '../session/idle.js';
import { drawHelper } from '../games/figure.js';

export const STUCK = 4, SHOWN = 1.2;      /* s: standing still for so long is stuck; help stays this long at least */
const TALL = 0.2, FEET = 0.97, BESIDE = 0.1;           /* how tall, where it stands (shares of the screen's height), and how far to the side of the child, clear of the Cubo they play (of its width) */

export class Helper {
  /* first: the move the round starts with, which the loading screen has just taught */
  constructor(first = null){ this.first = first; this.kids = []; }
  step(dt, players, n, needs){
    for (let i = 0; i < n; i++){
      const p = players[i], k = this.kids[i] ||= { watch: new IdleWatch(), known: new Set([this.first]), want: null, move: null, age: 0 }, want = p?.present ? needs(i) : null;
      k.watch.step(dt, [p], 1);
      if (want !== k.want){ k.want = want; k.move = null; k.watch.still = 0; }
      if (!want) continue;
      if (!k.move){ const fresh = !k.known.has(want); k.known.add(want); k.age = 0; if (fresh || k.watch.still > STUCK) k.move = want; continue; }
      k.age += dt; if (k.age > SHOWN && k.watch.still < 0.3){ k.move = null; k.watch.still = 0; }
    }
  }
  draw(c, W, H, players, lookOf){
    this.kids.forEach((k, i) => { if (!k.move) return; const x = players[i].centre?.x ?? 0.5; drawHelper(c, k.move, Math.min(0.92, Math.max(0.08, x + (x < 0.5 ? -BESIDE : BESIDE))) * W, FEET * H, TALL * H, k.age, lookOf(i)); });
  }
}
