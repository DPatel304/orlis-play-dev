/* Ducking, held (Tiny Dash: the cart rolling over, the hanging signs). Animal Gym already counts a squat when it is over (games/animal-gym.js
   triesOf('squat'): the body's middle drops by T.squatDown = 0.13 body sizes, and comes back up past T.squatUp = 0.06); this is the same measure
   and the same two numbers, but it says where the player is NOW, because a duck is a thing held while something passes over.

   Per player: out[i] = { down, depth, ok, since }.
     down   the body's middle is down by DOWN body sizes from where they stand (turns off at UP, a hysteresis)
     depth  how far down, in body sizes (0 when standing)
     since  how long they have been down (0 when up)
   Where they stand follows the body slowly while they are up (FOLLOW a second), and not at all while they are down, so a slow lean or step
   does not read as a duck and a long duck does not become the new standing height. Running in place (a bounce of 0.02 to 0.04 body sizes) and a
   hop (up, not down) never reach DOWN. Reads p.centre and p.scale (the tracker's numbers from body points). Never the camera's picture. */
export const DOWN = 0.13, UP = 0.06, FOLLOW = 0.4;
/* A body that walks toward the camera grows in the picture and its middle slides down it, which looks like a duck: while the torso has grown by more than SHAPE from where it was a moment ago (and for
   SETTLE seconds after), no duck can start and where they stand follows the body at once. (A body that shrinks - bending to duck, backing off - is not vetoed: bending is a duck; nor is a body
   that is straightening up out of a bend, which grows far faster than anyone walks.) */
export const SHAPE = 0.08, SETTLE = 0.6;
/* ...but only a SLOW growth: straightening up from a bend grows the torso by 100% or more in half a second (RISING per second and more), a walk toward the camera by well under that */
export const RISING = 0.8;

export class DuckWatch {
  constructor(){ this.out = []; this.st = []; }
  step(dt, players, n = players.length){
    for (let i = 0; i < n; i++){
      const p = players[i], o = this.out[i] || (this.out[i] = { down: false, depth: 0, ok: false, since: 0 });
      if (!p || !p.present || !p.centre){ o.down = false; o.depth = 0; o.ok = false; o.since = 0; this.st[i] = null; continue; }
      const y = p.centre.y, s = p.scale || 0.3;
      let st = this.st[i]; if (!st) st = this.st[i] = { base: y, shape: s, unsure: 0, prev: s, rate: 0 };
      o.ok = true;
      st.rate += ((s - st.prev) / Math.max(dt, 1e-3) / Math.max(st.prev, 1e-3) - st.rate) * Math.min(1, dt / 0.1); st.prev = s;
      if (st.rate >= RISING) st.shape = s;                     /* (a quick change, straightening up: that is no walk, and leaves nothing to wait out) */
      st.shape += (s - st.shape) * Math.min(1, dt / 0.6);
      st.unsure = s / st.shape - 1 > SHAPE && st.rate < RISING ? SETTLE : Math.max(0, st.unsure - dt);
      if (!o.down){ if (st.unsure > 0) st.base = y; else st.base += (y - st.base) * Math.min(1, dt * FOLLOW); }
      const low = (y - st.base) / s;
      o.depth = Math.max(0, low);
      if (!o.down && low > DOWN && st.unsure <= 0){ o.down = true; o.since = 0; }
      else if (o.down && low < UP){ o.down = false; o.since = 0; }
      if (o.down) o.since += dt;
    }
    return this.out;
  }
}
