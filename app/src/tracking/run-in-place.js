/* Running in place, for the games that want it (Tiny Dash: the runners dash down the aisle as fast as you run on the spot).

   Per player it gives { run, steps, stopped, ... } (see RunWatch.out):
     run      0..1, how hard they are running: the cadence of their steps and how high the legs lift
     steps    steps a second (one step = one leg lifting; two legs, two steps)
     stopped  true while they are not running; it turns true within about half a second of the legs stopping

   WHAT IS LOOKED AT. Only the body points the games already get (p.lm: hips, knees and, if they are in the picture, ankles, with their
   confidences) and the body size (p.scale). Never the camera's picture. Heights are in body sizes (pose's `scale`), like jump.js, so a
   child and a grown-up with the same cadence and the same lift for their size give the same `run`.

   HOW. Running is the legs taking turns: while one is up the other is down. So the signal is the DIFFERENCE between the two legs' lifts
   (how far each knee, and each ankle when seen, hangs below its own hip). A difference cancels everything the two legs do together:
     - jumping (both feet leave the floor together, the body goes up),
     - squatting and ducking (both knees and both hips go down together),
     - the camera shaking, or the body drifting up and down in the picture,
   and the part of the difference that stays the same for a while (one foot a little forward) is taken away, so standing on the spot or
   swaying from foot to foot slowly gives nothing. A step is counted each time that difference swings from one leg being up by STEP
   (body sizes) to the other being up by STEP (a hysteresis: noise smaller than STEP counts for nothing). From the times of the steps in a
   streak come the cadence; from the size of the swing, the lift.
   Two steps are enough to say "running" a little (CONF), four to be sure; and one big first lift is a maybe (PROV), so a run is seen
   within about 0.2 s of the first leg lifting and firmly by the second step; two steps alone score low enough, and a jump's uneven landings
   (the legs level between them) start a new streak each, so they do not make a runner. The streak ends when no step comes for about
   1.25 steps' time (0.42 to 0.62 s), or sooner when both legs have been level for QUIET seconds.

   WHAT IT IGNORES, ON PURPOSE (like jump.js): while the torso is changing size (bending, walking toward the camera or away: SHAPE, SETTLE)
   nothing counts. A player whose knees cannot be seen has ok false and run 0 (nothing to look at); one whose feet are cut off by the
   frame is judged on the knees and hips alone (a little less lift in the picture, the same thresholds).

   Slow marching (under about 2 steps a second) is walking, not running: run stays near 0 (the streak needs a step every 0.62 s at the
   outside). A game that wants the slow march too uses the Animal Gym 'march' count (animal-gym.js triesOf).

   Used like JumpWatch: one RunWatch per round, step(dt, players, n) each frame with pose.players, read out[i]. Nothing here draws or
   remembers anything beyond the round. */
import { L } from './pose-shared.js';

/* how far apart the two legs' lifts must swing (body sizes) to count as a step: a hand's width above the noise, and a lift a child's legs make */
export const STEP = 0.04;
/* the swing that means "all the way up" (run's lift part), and the one below which there is no lift to speak of (body sizes) */
export const LIFT_LO = 0.04, LIFT_HI = 0.14;
/* cadence (steps a second): at CAD_LO a walk-pace march, at CAD_HI a hard run in place */
export const CAD_LO = 1.3, CAD_HI = 3.3;
/* the least cadence that is a run at all, and the longest gap between two steps in one streak (seconds) */
export const RATE_MIN = 1.6, GAP_MAX = 0.65, MIN_GAP = 0.1;
/* how sure after the 1st, 2nd, 3rd, 4th+ step of a streak (the first alone says nothing) */
export const CONF = [0, 0, 0.45, 0.8, 1];
/* the streak ends this long after the last step (clamped; scaled by the step gap), or this long after the legs were last apart by half a STEP */
export const TIMEOUT = [0.36, 0.52], TIMEOUT_K = 1.05, QUIET = 0.2, HELD = 0.9;
/* two steps with the legs level for longer than this between them are not one run's steps (a jump: off the floor on one side, down on the other, with both legs up and level in the air between) */
export const QUIET_MAX = 0.18;
/* a swing in which both legs rose together (the legs' mean lift reached more than this many times the swing between them, plus TOGETHER_PLUS body sizes) is a jump's or a hop's, not a step */
export const TOGETHER = 1.6, TOGETHER_PLUS = 0.02;
const LEVEL_C_TAU = 1.5;
/* before a second step has come, one big first lift (a runner's first stride) is a maybe: `run` is up to PROV for the PROV_SECS after it, scaled by how high the leg went;
   stopped stays true, and a lone lift that no step follows fades away */
export const PROV = 0.2, PROV_SECS = 0.3, PROV_AFTER = 1.2;      /* (and only when no step came in the PROV_AFTER seconds before: a slow march's lone steps are not starts) */
/* the level the legs sit at when still follows in this many seconds, but only while they are level (it stays put during a step) */
const LEVEL_TAU = 0.4;
/* with the feet cut off the knees alone say it: they move about 80% as far as knees and ankles together, so their difference is scaled up to match */
const KNEE_GAIN = 1.25;
const SMOOTH = 0.02;       /* seconds: the difference is smoothed a touch (the tracker has already smoothed the points) */
const ENV_TAU = 0.6;       /* seconds: how long the lift's peak is remembered */
const SHAPE = 0.08, SETTLE = 0.8;      /* as jump.js: a torso that changes size by more than 8% is not a body in place; nothing counts for 0.8 s after */
const RUN_UP = 0.04, RUN_DOWN = 0.05;  /* seconds: how fast `run` follows its target going up and coming down */
const VIS = 0.4, VIS_FEET = 0.6;       /* the same cut-offs as the games: a point is seen above 0.4 (feet: both ankles above 0.6) */

const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const seen = (lm, i, v = VIS) => lm && lm[i] && (lm[i].v ?? lm[i].visibility ?? 1) >= v ? lm[i] : null;

/* where the legs are: how far each knee (and ankle) hangs below its hip, in body sizes; null if the hips or knees cannot be seen */
function legsOf(p, wasFeet){
  const lm = p.lm; if (!lm) return null;
  const s = p.scale || 0.3;
  const lh = seen(lm, L.L_HIP), rh = seen(lm, L.R_HIP), lk = seen(lm, L.L_KNEE), rk = seen(lm, L.R_KNEE);
  if (!lh || !rh || !lk || !rk) return null;
  /* the feet count if both ankles are well seen (and, once counted, until either is poorly seen: no flicker) */
  const la = seen(lm, L.L_ANKLE, wasFeet ? VIS : VIS_FEET), ra = seen(lm, L.R_ANKLE, wasFeet ? VIS : VIS_FEET);
  const feet = !!(la && ra);
  const l = feet ? ((lk.y - lh.y) + (la.y - lh.y)) / 2 : lk.y - lh.y;
  const r = feet ? ((rk.y - rh.y) + (ra.y - rh.y)) / 2 : rk.y - rh.y;
  return { l: l / s, r: r / s, feet };
}

export class RunWatch {
  constructor(){
    this.st = [];
    /* per player: { run, steps, stopped, ok, feet, stepped, total } */
    this.out = [];
  }

  /* players: pose.players, n: how many are playing. Fills this.out and returns it. */
  step(dt, players, n = players.length){
    for (let i = 0; i < n; i++) this._one(i, dt, players[i]);
    return this.out;
  }

  _blank(i){
    const o = this.out[i] || (this.out[i] = {});
    o.run = 0; o.steps = 0; o.stopped = true; o.ok = false; o.feet = false; o.stepped = false; o.total = o.total || 0;
    return o;
  }

  _one(i, dt, p){
    if (!p || !p.present || !p.lm){ this.st[i] = null; this._blank(i).total = 0; return; }
    let s = this.st[i];
    const sc = p.scale || 0.3;
    if (!s){
      s = this.st[i] = { t: 0, slope: 0, still: 0, level: 0, cLevel: 0, dpk: 0, cpk: 0, dhp: 0, env: 0, side: 0, ev: [], last: -9, quiet: 9, qmax: 0, shape: sc, unsure: 0, run: 0, feet: false, started: false };
    }
    s.t += dt;
    const o = this.out[i] || (this.out[i] = { total: 0 });
    o.stepped = false;
    /* is the torso changing size? (as jump.js) */
    s.shape += (sc - s.shape) * Math.min(1, dt / 0.6);
    s.unsure = Math.abs(sc / s.shape - 1) > SHAPE ? SETTLE : Math.max(0, s.unsure - dt);
    const g = legsOf(p, s.feet);
    if (!g){ this._lose(s, o, dt); return; }
    s.feet = g.feet; o.ok = true; o.feet = g.feet;
    /* the difference between the legs: + while the left is up */
    const d = (g.r - g.l) * (g.feet ? 1 : KNEE_GAIN);
    /* and the mean of the two: how far both legs are up together (the level it sits at follows slowly) */
    const c = (g.l + g.r) / 2 * (g.feet ? 1 : KNEE_GAIN);
    if (!s.started){ s.started = true; s.level = d; s.cLevel = c; s.dhp = 0; s.dpk = s.cpk = 0; }
    s.cLevel += (c - s.cLevel) * Math.min(1, dt / LEVEL_C_TAU);
    const up = s.cLevel - c;
    const raw = d - s.level;
    const was = s.dhp;
    s.dhp += (raw - s.dhp) * Math.min(1, dt / SMOOTH);
    const dh = s.dhp, ad = Math.abs(dh);
    /* standing still: the legs level (or nearly) and not moving; the stop is seen from this */
    s.slope += ((dh - was) / Math.max(dt, 1e-3) - s.slope) * Math.min(1, dt / 0.08);
    if (ad < STEP * 1.25 && Math.abs(s.slope) < 0.12) s.still += dt; else s.still = 0;
    if (ad < STEP * 0.5){ s.quiet += dt; if (s.quiet > s.qmax) s.qmax = s.quiet; } else s.quiet = 0;
    /* the level they sit at follows only while the legs are level */
    if (ad < STEP) s.level += (d - s.level) * Math.min(1, dt / LEVEL_TAU);
    s.env = Math.max(ad, s.env * Math.exp(-dt / ENV_TAU));
    if (ad > s.dpk) s.dpk = ad;
    if (up > s.cpk) s.cpk = up;
    /* a step: the swing to the other leg */
    const side = dh > STEP ? 1 : dh < -STEP ? -1 : 0;
    if (side && side !== s.side){
      s.side = side;
      if (s.unsure <= 0 && s.t - s.last >= MIN_GAP) this._event(s, o);
    }
    this._finish(s, o, dt);
  }

  /* the legs cannot be seen: nothing to go on */
  _lose(s, o, dt){
    s.ev.length = 0; s.side = 0; s.last = -9; s.started = false;
    s.run += (0 - s.run) * Math.min(1, dt / RUN_DOWN);
    o.ok = false; o.feet = false; o.run = 0; o.steps = 0; o.stopped = true; s.run = 0;
  }

  _event(s, o){
    const gap = s.t - s.last;
    /* the swing that has just ended: did both legs rise together in it? then it was no step: this streak is over */
    const together = s.cpk > TOGETHER * s.dpk + TOGETHER_PLUS;
    s.dpk = s.cpk = 0;
    if (together){ s.ev.length = 0; s.last = s.t; s.fresh = false; return; }
    s.fresh = gap > PROV_AFTER;
    if (gap > GAP_MAX || s.qmax > QUIET_MAX) s.ev.length = 0;      /* too long since the last, or the legs sat level between them: a new streak */
    s.qmax = 0;
    s.ev.push(s.t); if (s.ev.length > 7) s.ev.shift();
    s.last = s.t;
    o.stepped = true; if (s.ev.length >= 2) o.total++;
  }

  _finish(s, o, dt){
    const ev = s.ev, n = ev.length;
    /* the cadence from the last few steps of the streak */
    let rate = 0, cv = 0, gap = 0.5;
    if (n >= 2){
      const span = ev[n - 1] - ev[0]; rate = span > 1e-3 ? (n - 1) / span : 0;
      gap = span / (n - 1);
      if (n >= 4){
        let m = 0, v = 0; const gs = [];
        for (let k = 1; k < n; k++) gs.push(ev[k] - ev[k - 1]);
        m = gs.reduce((a, b) => a + b, 0) / gs.length; v = gs.reduce((a, b) => a + (b - m) * (b - m), 0) / gs.length;
        cv = Math.sqrt(v) / Math.max(1e-3, m);
      }
    }
    const since = s.t - s.last;
    const timeout = Math.min(TIMEOUT[1], Math.max(TIMEOUT[0], TIMEOUT_K * gap));
    /* (a step that is still going on is not over, up to HELD seconds past the timeout: a leg held up, flat; or the swing to the other leg
       under way - moving fast toward the other side. A leg coming back slowly to level is neither: that is stopping.) */
    const swinging = s.side !== 0 && Math.sign(s.slope) === -s.side && Math.abs(s.slope) > 0.25;
    const held = since < HELD && ((Math.abs(s.dhp) > STEP && Math.abs(s.slope) < 0.1) || swinging);
    const going = n >= 2 && rate >= RATE_MIN && (since < timeout || held) && !(s.still > QUIET && since > QUIET) && s.unsure <= 0;
    if (!going && (since >= timeout && !held)) ev.length = 0;      /* the streak is over */
    /* how hard: the cadence, and how high the legs go, sure of itself after a few steps */
    const rateN = clamp01((rate - CAD_LO) / (CAD_HI - CAD_LO));
    const liftN = clamp01((s.env - LIFT_LO) / (LIFT_HI - LIFT_LO));
    const reg = n >= 4 ? Math.max(0.35, Math.min(1, 1.5 - 3 * cv)) : 1;
    const maybe = !going && n === 1 && s.fresh && since < PROV_SECS && s.unsure <= 0;
    const target = going ? CONF[Math.min(n, 4)] * rateN * (0.5 + 0.5 * liftN) * reg : maybe ? PROV * liftN : 0;
    s.run += (target - s.run) * Math.min(1, dt / (target > s.run ? RUN_UP : RUN_DOWN));
    if (!going && !maybe && s.run < 0.01) s.run = 0;
    o.run = s.run; o.steps = going ? rate : 0; o.stopped = !going;
  }
}
