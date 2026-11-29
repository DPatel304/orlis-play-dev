/* Two cameras (Settings > Testing > "Two cameras"): which pictures the pose model looks at. Running the model is the cost; the two cameras
   capture at 30 a second all the time, which is nearly free. This file decides, each time the tracker is called, whether the model looks at
   camera A's newest picture, at B's, or at neither. At most ONE look per call (so B's looks fall between A's, never on the same tick). Pure
   numbers: no camera, no picture.

   R is the rate a single camera would be looked at (30 a second, or 30 / skip when the machine is slow: budget.js nextSkip).
   Four modes, in this order of priority:
     slow     the machine is struggling (looks over budget, or the frame rate falling): strict alternation A, B, A, B at R in all, which costs
              what one camera does (each camera R/2).
     hard     people overlap, someone is partly hidden or missing in A, or A's points are not sure: B looks as often as A (R each, twice the
              cost of one camera) for as long as it is hard, and HARD_HOLD_MS after.
     easy     everyone is clearly apart and A is sure of every point, for EASY_AFTER_MS: B looks only EASY_RATE (5) a second.
     default  A at R, B at half of it (R/2), staggered: B's first look is half a gap after A's.
   Wristbands (bands.js) are not the model: when on, both cameras are searched for bands on every new picture, whatever the mode (bands: true).
   Somebody nobody can see (nobody in view for a few seconds, budget.js isIdle): A only, a few looks a second, as for one camera.                  */
export const FRAME_MS = 1000 / 30;
export const EASY_RATE = 5;
export const PARK_RATE = 2;
export const EASY_AFTER_MS = 1500;
export const HARD_HOLD_MS = 1000;
export const SLOW_LEAVE_MS = 2000;
export const SLOW_FPS = 22;
export const SLOW_LOOK_MS = 32 * 0.9 / 1.5;       /* a look slower than this, at one and a half looks a frame, would not fit in 32 ms (budget.js SLOW_MS) */
export const OK_LOOK_MS = 32 * 0.7 / 1.5;
export const MODES = ['default', 'easy', 'hard', 'slow'];
const WINDOW_MS = 2000;
const STALL_MS = 150;                              /* a camera with no new picture for this long is skipped in the alternation */
const IDLE_GAP_MS = 250;                           /* (budget.js IDLE_EVERY_MS) */

const vis = (k) => (k && (k.v ?? k.visibility ?? 1)) || 0;
/* the thirteen points that say whether a body is seen: nose, shoulders, elbows, wrists, hips, knees, ankles */
export const KEY_POINTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const A = 16 / 9;

/* What a look says about the scene: hard (people overlap, someone is partly hidden or missing, points are unsure) or easy (everyone clearly
   apart and sure). people: landmark lists in A's picture; expected: how many players are in the game. */
export function sceneSignals(people, expected = 0, { sizeOf = null } = {}){
  const n = people.length;
  const size = (lm) => { const sx = (lm[11].x + lm[12].x) / 2, sy = (lm[11].y + lm[12].y) / 2, hx = (lm[23].x + lm[24].x) / 2, hy = (lm[23].y + lm[24].y) / 2; return Math.hypot((hx - sx) * A, hy - sy); };
  const sz = sizeOf || size;
  const hip = (lm) => ({ x: (lm[23].x + lm[24].x) / 2, y: (lm[23].y + lm[24].y) / 2 });
  let hidden = 0, confSum = 0, confN = 0, minGap = Infinity, overlap = false;
  for (const lm of people){
    if (!lm || lm.length < 29) continue;
    let low = 0; for (const i of KEY_POINTS){ const v = vis(lm[i]); confSum += v; confN++; if (v < 0.5) low++; }
    if (low / KEY_POINTS.length > 0.25) hidden++;
  }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++){
    const a = people[i], b = people[j];
    if (!a || !b || a.length < 29 || b.length < 29) continue;
    const ha = hip(a), hb = hip(b), s = Math.max(sz(a), sz(b), 0.02), gap = Math.hypot((ha.x - hb.x) * A, ha.y - hb.y) / s;
    minGap = Math.min(minGap, gap);
    const xs = (lm) => { const v = lm.map(k => k.x); return [Math.min(...v), Math.max(...v)]; };
    const [a0, a1] = xs(a), [b0, b1] = xs(b), over = Math.min(a1, b1) - Math.max(a0, b0);
    if (gap < 1.6 && over > 0.3 * Math.min(a1 - a0, b1 - b0)) overlap = true;
  }
  const missing = expected > n;
  const meanConf = confN ? confSum / confN : 0;
  const hard = overlap || missing || hidden > 0 || (n > 0 && meanConf < 0.7);
  const easy = !hard && n > 0 && meanConf >= 0.85 && minGap >= 1.6;
  return { hard, easy, n, expected, hidden, overlap, missing, meanConf, minGap: Number.isFinite(minGap) ? minGap : null };
}

export class Schedule {
  constructor({ R = 30 } = {}){
    this.R = R; this.mode = 'default'; this.reset(0);
  }
  reset(now){
    this.mode = 'default'; this.since = now; this.hardAt = -1e9; this.easyFor = 0; this.slowOkAt = null; this.easyAt = null;
    this.lastA = -1e9; this.lastB = -1e9; this.lastLook = -1e9; this.turn = 'A'; this.tick = -1;
    this.nextA = now; this.nextB = now; this.parked = false; this.log = []; this.bandLooks = { A: 0, B: 0 }; this.fresh = true;
    this.hist = { A: [], B: [] }; this.seen = { A: now, B: now };
  }
  /* the rate a single camera would be looked at */
  setRate(R){ this.R = Math.max(1, R); }
  /* the target looks a second, per camera, in a mode */
  rates(mode = this.mode){
    const R = this.R;
    if (this.parked) return { A: R, B: Math.min(PARK_RATE, R) };       /* B cannot be used (it sees nothing of the play area, or the views disagree): a look now and then to notice it come right */
    return mode === 'slow' ? { A: R / 2, B: R / 2 } : mode === 'hard' ? { A: R, B: R } : mode === 'easy' ? { A: R, B: Math.min(EASY_RATE, R) } : { A: R, B: R / 2 };
  }
  /* what it costs against looking at one camera at R: the target looks in all over R */
  cost(mode = this.mode){ const r = this.rates(mode); return (r.A + r.B) / this.R; }

  /* Where the mode stands, given the signals of this moment: slow (the machine is struggling), scene (sceneSignals of A's latest look, or null). */
  update(now, { slow = false, scene = null } = {}){
    const was = this.mode;
    /* slow wins at once, and is left only after SLOW_LEAVE_MS of not being slow */
    if (slow){ this.slowOkAt = null; this.mode = 'slow'; }
    else if (this.mode === 'slow'){
      if (this.slowOkAt == null) this.slowOkAt = now;
      if (now - this.slowOkAt >= SLOW_LEAVE_MS){ this.mode = 'default'; this.slowOkAt = null; this.easyAt = null; }
    }
    if (this.mode !== 'slow'){
      if (scene && scene.hard) this.hardAt = now;
      if (now - this.hardAt < HARD_HOLD_MS || (scene && scene.hard)) { this.mode = 'hard'; this.easyAt = null; }
      else if (scene && scene.easy){
        if (this.easyAt == null) this.easyAt = now;
        this.mode = now - this.easyAt >= EASY_AFTER_MS ? 'easy' : 'default';
      } else { this.easyAt = null; this.mode = 'default'; }
    }
    if (this.mode !== was){ this.log.push({ t: now, from: was, to: this.mode }); this.since = now; if (this.log.length > 50) this.log.shift(); this.onMode(now, was); }
    return this.mode;
  }
  /* a change of mode: the pacing carries on from where it was, except entering slow, which starts the alternation fairly */
  onMode(now, was){
    if (this.mode === 'slow'){ this.turn = this.lastA <= this.lastB ? 'A' : 'B'; }
    else if (was === 'slow'){ this.nextA = Math.max(this.nextA, now); this.nextB = Math.max(this.nextB, this.lastA + 500 / this.rates().A); }
  }

  /* One call of the tracker at `now` (ms). avail: { A, B } - is there a new picture waiting from each camera (true) or not. idle: nobody has been in
     view for a few seconds. Gives 'A', 'B' or null: the camera whose newest picture the model should look at. Never two in one call. */
  plan(now, avail, { idle = false } = {}){
    if (this.fresh){ this.fresh = false; this.nextA = now; this.nextB = now + FRAME_MS / 2; }
    if (now === this.lastLook) return null;
    if (avail.A) this.seen.A = now;
    if (avail.B) this.seen.B = now;
    const rt = this.rates(), minGapMs = (cam) => 1000 / Math.max(0.5, rt[cam]);
    let pick = null;
    if (idle){
      if (avail.A && now - this.lastA >= IDLE_GAP_MS - 1e-6) pick = 'A';
    } else if (this.mode === 'slow'){
      /* strict alternation: the camera whose turn it is, if it has a picture and the total gap has passed; a camera that has no picture for 150 ms
         (frozen, or just late) lets the other have the turn so that one stalled camera does not stall both */
      const gap = 1000 / Math.max(0.5, this.R);
      if (now - this.lastLook >= gap - 1e-6){
        const mine = this.turn, other = mine === 'A' ? 'B' : 'A';
        if (avail[mine]) pick = mine;
        else if (avail[other] && now - this.seen[mine] > STALL_MS) pick = other;
      }
    } else {
      const tolA = 0.3 * minGapMs('A'), tolB = 0.3 * minGapMs('B');
      const dueA = avail.A && now >= this.nextA - tolA, dueB = avail.B && now >= this.nextB - tolB;
      if (dueA && dueB){
        /* the camera that is the more overdue (as a share of its own gap); A on a tie: B's look falls in the next call, between A's */
        const oa = (now - this.nextA) / minGapMs('A'), ob = (now - this.nextB) / minGapMs('B');
        pick = ob > oa + 0.5 ? 'B' : 'A';
      } else if (dueA) pick = 'A';
      else if (dueB) pick = 'B';
    }
    if (!pick) return null;
    this.took(pick, now);
    return pick;
  }
  took(cam, now){
    const rt = this.rates(), g = 1000 / Math.max(0.5, rt[cam]);
    this.lastLook = now;
    /* the next ideal time moves on by one gap (so the rate holds however the calls fall), but never to nearer than a third of a gap from now */
    if (cam === 'A'){ this.lastA = now; this.nextA = Math.max(this.nextA + g, now + g * 0.3); }
    else { this.lastB = now; this.nextB = Math.max(this.nextB + g, now + g * 0.3); }
    if (this.mode === 'slow') this.turn = cam === 'A' ? 'B' : 'A';
    const h = this.hist[cam]; h.push(now); while (h.length && now - h[0] > WINDOW_MS) h.shift();
  }
  /* looks a second per camera over the last two seconds */
  measured(now){
    const out = {};
    for (const cam of ['A', 'B']){
      const h = this.hist[cam]; while (h.length && now - h[0] > WINDOW_MS) h.shift();
      out[cam] = h.length < 2 ? 0 : (h.length - 1) * 1000 / Math.max(1, Math.min(WINDOW_MS, h[h.length - 1] - h[0]));
    }
    return out;
  }
  /* Wristbands: both cameras are searched on every new picture (cheap, no model). Counts them. */
  bandsOn(cam){ this.bandLooks[cam]++; }
}

/* the slow signal from the frame budget (budget.js nextSkip's skip, the smoothed inference ms of a look, the frame rate): the same signals the
   one-camera tracker has, with one and a half looks a frame in mind */
export function isSlow({ skip = 1, inferMs = 0, fps = 30, wasSlow = false } = {}){
  if (skip > 1 || fps > 0 && fps < SLOW_FPS) return true;
  return wasSlow ? inferMs > OK_LOOK_MS : inferMs > SLOW_LOOK_MS;
}
