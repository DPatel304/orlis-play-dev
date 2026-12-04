/* Climbing, for the Course type (Ninja Course's box wall, decision 0103): hands reaching up in turn, like pulling yourself up a wall.

   Per player: out[i] = { pull, pulls, hand, rate, up, ok }.
     pull   true for the one look in which a pull is counted (the game moves the climber up on it)
     pulls  how many pulls so far this round (resets when the player is lost)
     hand   which hand made the last pull: 'l' (the player's own left, the one on the right of the picture, as the tracker names it: the L_ points) or 'r'; null before the first
     rate   pulls a second over about the last two seconds (0 when standing still)
     up     which wrists are high right now: { l, r }
     ok     both wrists and the nose are seen

   A hand is HIGH when its wrist is above the nose by HIGH body sizes (p.scale, so a child's reach counts like a grown-up's) and is let go (LOW) again once it comes back down
   to within LOW of the nose, a hysteresis so a wobbling hand does not count twice. A PULL is a hand going HIGH while the other hand is not high (or is still on its way down, APART below it), and it is not the same hand as the
   last pull: hands take turns. Two arms flung up together are not a pull (that is the whistle and the "arms up" pause), the same arm waving up and down is not a pull, and a hand
   cannot pull twice inside MIN_GAP seconds. A short break (a wrist lost for a frame) does not end anything; a player who is not there starts over.
   Built on the same body points as Pop Party's reach (reach.js) and the arms-up detector (arms-up.js): p.lm, p.scale, p.present. Never the camera's picture. */
import { L } from './pose-shared.js';

/* a hand that is still above the head while the other comes up must be this far (body sizes) below it for the pull to count: one hand climbing past the other */
export const HIGH = 0.12, LOW = 0.0, APART = 0.2, MIN_GAP = 0.15, VIS = 0.4, RATE_WINDOW = 2;
const seen = (lm, i) => lm && lm[i] && (lm[i].v ?? lm[i].visibility ?? 1) >= VIS ? lm[i] : null;

/* which wrists are above the head by `high` body sizes (true / false each), or null when they cannot be seen */
export function wristsOf(p, high = HIGH){
  const lm = p && p.lm; if (!lm) return null;
  const n = seen(lm, L.NOSE), lw = seen(lm, L.L_WRIST), rw = seen(lm, L.R_WRIST);
  if (!n || !lw || !rw) return null;
  const s = p.scale || 0.3;
  return { l: (n.y - lw.y) / s, r: (n.y - rw.y) / s };
}

export class ClimbWatch {
  constructor(){ this.out = []; this.st = []; }
  step(dt, players, n = players.length){
    for (let i = 0; i < n; i++){
      const p = players[i], o = this.out[i] || (this.out[i] = { pull: false, pulls: 0, hand: null, rate: 0, up: { l: false, r: false }, ok: false });
      o.pull = false;
      if (!p || !p.present){ o.ok = false; o.up.l = o.up.r = false; o.pulls = 0; o.hand = null; o.rate = 0; this.st[i] = null; continue; }
      const s = this.st[i] || (this.st[i] = { l: false, r: false, last: null, since: 9, times: [] });
      s.since += dt;
      const w = wristsOf(p);
      o.ok = !!w;
      if (!w){ continue; }                                      /* (a wrist lost for a moment: keep what we knew) */
      /* the hysteresis: HIGH to come up, LOW to be down again */
      const was = { l: s.l, r: s.r };
      if (w.l > HIGH) s.l = true; else if (w.l < LOW) s.l = false;
      if (w.r > HIGH) s.r = true; else if (w.r < LOW) s.r = false;
      o.up.l = s.l; o.up.r = s.r;
      /* a hand that has just gone up while the other is not up, and is not the hand that pulled last */
      for (const h of ['l', 'r']){
        const other = h === 'l' ? 'r' : 'l';
        if (s[h] && !was[h] && (!s[other] || w[other] < w[h] - APART) && s.last !== h && s.since >= MIN_GAP){
          s.last = h; s.since = 0; o.pull = true; o.pulls++; o.hand = h; s.times.push(0);
        }
      }
      /* both hands up together lets the next single hand count (the turn starts again) */
      if (s.l && s.r && !(was.l && was.r)) s.last = null;
      /* the rate: pulls over the last RATE_WINDOW seconds */
      for (let k = 0; k < s.times.length; k++) s.times[k] += dt;
      while (s.times.length && s.times[0] > RATE_WINDOW) s.times.shift();
      o.rate = s.times.length / RATE_WINDOW;
    }
    return this.out;
  }
}
