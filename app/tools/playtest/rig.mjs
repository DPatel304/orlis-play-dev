/* The playtest rig: scripted bodies that play Orlis games the way a child or a grown-up would.
   (Used by tools/playtest.mjs in Node and by tools/playtest-shots.mjs in the browser. No Node-only imports here.)

   WHAT IS HERE
   - Person: a body in the picture. Child (6-8) or adult, with its own size in the frame, reach, speed, reaction time, jitter and
     attention. It has two hands that move at human speed (child up to 2.5 m/s, adult 2 m/s, mapped to the picture's scale),
     can walk sideways, bend, squat, hop, lean and lift its knees. All 33 landmarks are made from that.
   - World: the people in one room; they bump into each other (same row) or stand in front (children in front of grown-ups).
   - detect(): what a camera model would report: landmarks with noise, visibility lost off the edge and behind someone in front.
   - Feeder: feeds the detections through the REAL tracker (pose._assign: who is a player, who joins, who is a "watcher", the
     one-per-person merging, the smoothing) and tells you who is in which place.
   - BRAINS: how each game is played (chase balloons, freeze, sweep leaves, carry blocks, paint, do the animal's move,
     bat the ball, steer, copy the card).

   UNITS. Picture positions are fractions of the picture (x of the width, y of the height), as the games use them. Where a
   distance matters (reach, speed) it is in "H" units (picture heights; 1 W = 16/9 H) and metres are mapped with the person's
   own picture scale (picture height of the person / real height). */
import { planPutt } from './putt-plan.mjs';
import { plan as planBump } from '../../src/games/puffy-bump/bump.js';
import { pace } from '../../src/games/robot-rope/turns.js';
import { L } from '../../src/tracking/pose-shared.js';
import { switchOn } from '../../src/tracking/switches.js';
import { danceAt } from '../../src/games/mirror-me/round.js';
import { POSES as SAP_POSES } from '../../src/games/strike-a-pose/poses.js';

export const W = 1920, H = 1080, A = 16 / 9;
const LEAN_SIGN = 1;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
export function mulberry32(seed){
  let a = seed | 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const gauss = (r) => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const between = (r, a, b) => a + (b - a) * r();
/* how the playtest's people scrub Sky Painter: the share of targets scrubbed with both hands, how long they stay on a target (s); `--sky --hard`: a hard-working team */
export const SKY = { two: 0.6, hold: [1.2, 2.5], amp: [0.11, 0.07], rate: { child: 6.5, adult: 5 } };
/* how the playtest's people play Sandcastle Guard: 'first' (a family's first tries) or 'practised' (`--practised`) */
export const GUARD = { skill: 'first' };

/* ------------------------------------------------------------------------------------------------------------------ the bodies */
/* Proportions are fractions of the person's height, measured from the top of the head. */
export const KINDS = {
  adult: {
    realM: 1.75, pic: 0.74, feetY: 0.93,                       /* 74% of the picture's height, standing a little back (feet higher in the frame) */
    nose: 0.065, shoulder: 0.185, hip: 0.52, knee: 0.74, ankle: 0.955, shw: 0.115, hipw: 0.085, arm: 0.31,
    vmax: 2.0, walk: 0.8, wn: 0.0016,                          /* hand speed cap (m/s), walking speed (m/s), jitter of the goal (H) */
    spring: { w: 10, z: 1.0 }, delay: [0.4, 0.8], hopM: 0.15, jumpM: 0.22, hopGainM: 0.15,
    lapseEvery: [35, 70], lapseLen: [0.6, 1.5], wander: 0, closeP: 0,
    fidget: 0.0012
  },
  child: {
    realM: 1.2, pic: 0.444, feetY: 0.97,                       /* about 60% of an adult's height, standing lower in the frame */
    nose: 0.09, shoulder: 0.22, hip: 0.55, knee: 0.765, ankle: 0.955, shw: 0.117, hipw: 0.09, arm: 0.30,
    vmax: 2.5, walk: 0.9, wn: 0.0055,
    spring: { w: 16, z: 0.5 }, delay: [0.25, 0.6], hopM: 0.16, jumpM: 0.20, hopGainM: 0.2,
    lapseEvery: [8, 20], lapseLen: [1, 3], wander: 0.45, closeP: 0.5,
    fidget: 0.004
  }
};

class Hand {
  constructor(person, side){
    this.p = person; this.side = side;                          /* 'l' is the screen-left one (the player's own left) */
    this.x = 0.5; this.y = 0.8; this.vx = 0; this.vy = 0;       /* picture fractions, velocities in picture fractions per second */
    this.q = []; this.n = { x: 0, y: 0 }; this.speedH = 0;
    this.path = 0;                                              /* H-units travelled, for the effort count */
  }
  /* the hands hang at the sides */
  restPoint(){
    const S = this.p.shoulderOf(this.side), P = this.p;
    return { x: S.x + (this.side === 'l' ? -1 : 1) * 0.045 * P.h * P.k / A, y: S.y + P.armLen * P.k * 0.92 };
  }
  push(e, now){ e.t = now; this.q.push(e); if (this.q.length > 60) this.q.shift(); }
  goal(x, y, now){ this.push({ m: 'goal', x, y }, now); }
  vel(vxH, vyH, now){ this.push({ m: 'vel', vx: vxH, vy: vyH }, now); }
  release(now){ this.push({ m: 'rest' }, now); }
  cmd(now){
    const due = now - this.p.delay;
    let c = null;
    for (let i = this.q.length - 1; i >= 0; i--) if (this.q[i].t <= due){ c = this.q[i]; break; }
    return c || { m: 'rest' };
  }
  step(dt, now, rng){
    const P = this.p, K = P.kind, c = this.cmd(now), S = P.shoulderOf(this.side), vmaxH = K.vmax * P.ppm * P.k;
    /* H-unit coordinates: x * A */
    let px = this.x * A, py = this.y, vx = this.vx * A, vy = this.vy;
    /* the goal wobbles a little (a child's more) */
    const tau = 0.35; this.n.x += (-this.n.x / tau) * dt + K.wn * Math.sqrt(2 * dt / tau) * gauss(rng);
    this.n.y += (-this.n.y / tau) * dt + K.wn * Math.sqrt(2 * dt / tau) * gauss(rng);
    if (c.m === 'vel'){
      const tv = 0.07 + (K === KINDS.adult ? 0.04 : 0), k = Math.min(1, dt / tv);
      vx += (c.vx - vx) * k; vy += (c.vy - vy) * k;
    } else {
      let gx, gy;
      if (c.m === 'goal'){ gx = c.x * A + this.n.x; gy = c.y + this.n.y; }
      else { const r = this.restPoint(); gx = r.x * A + this.n.x * 0.5; gy = r.y + this.n.y * 0.5; }
      const w = K.spring.w, z = K.spring.z;
      vx += (w * w * (gx - px) - 2 * z * w * vx) * dt; vy += (w * w * (gy - py) - 2 * z * w * vy) * dt;
    }
    const sp = Math.hypot(vx, vy);
    if (sp > vmaxH){ vx *= vmaxH / sp; vy *= vmaxH / sp; }
    px += vx * dt; py += vy * dt;
    /* the arm only goes so far from the shoulder */
    const R = P.armLen * P.k * (py < S.y ? 1.08 : 1.0), sx = S.x * A, dx = px - sx, dy = py - S.y, d = Math.hypot(dx, dy);
    if (d > R){
      const ux = dx / d, uy = dy / d; px = sx + ux * R; py = S.y + uy * R;
      const out = vx * ux + vy * uy; if (out > 0){ vx -= out * ux; vy -= out * uy; }
    }
    this.path += Math.hypot(px - this.x * A, py - this.y) / Math.max(1e-6, P.ppm * P.k) * 1;      /* (in metres) */
    this.x = px / A; this.y = py; this.vx = vx / A; this.vy = vy; this.speedH = Math.hypot(vx, vy);
  }
}

/* A person in the room. */
export class Person {
  constructor(spec, rng, idx){
    const K = KINDS[spec.kind];
    this.spec = spec; this.kind = K; this.name = spec.kind; this.isChild = spec.kind === 'child'; this.idx = idx; this.rng = rng;
    this.layer = spec.layer ?? (this.isChild ? 1 : 0);
    this.h = spec.h ?? K.pic;
    this.feetY = spec.feetY ?? K.feetY;                          /* where the feet stand in the picture (a body further back stands higher) */
    this.role = spec.role || null;                               /* 'sofa' | 'passer': a watcher, never driven by a game */
    this.seat = spec.role === 'sofa';                                    /* height in the picture (H) */
    this.realM = spec.realM ?? K.realM;
    this.ppm = this.h / this.realM;                              /* picture heights per metre */
    this.armLen = K.arm * this.h * (spec.build && spec.build.arm ? spec.build.arm : 1);       /* shoulder to wrist (H) */
    this.x = spec.x; this.homeX = spec.x;                        /* hip centre, before the "closer" scale */
    this.k = 1; this.kGoal = 1;
    this.lift = 0; this.liftV = 0;                               /* jump height (m) */
    this.cmd = { crouch: 0, bend: 0, lean: 0, kl: 0, kr: 0, tip: 0, hold: false };     /* tip: up on tiptoe (m) */
    this.cur = { crouch: 0, bend: 0, lean: 0, kl: 0, kr: 0, tip: 0 };
    this.walkGoal = null; this.walkSpeedMul = 1; this.cmdQ = []; this.evQ = []; this._wantWalk = null; this.now = 0;
    this.reactScale = spec.react ?? 1; this.delay = between(rng, ...K.delay) * this.reactScale; this.delayT = 0;
    this.lapse = null; this.attnNext = between(rng, ...K.lapseEvery) * (this.isChild ? 0.6 : 1);
    this.closeNext = this.isChild ? between(rng, 20, 45) : 1e9; this.closeUntil = 0;
    this.L = new Hand(this, 'l'); this.R = new Hand(this, 'r');
    this.amp = { jump: 1, squat: 1, lean: 1, march: 1, tiptoe: 1 }; this.state = 'idle'; this.slot = -1; this.present = false; this.inScene = true;
    this.breath = rng() * 6; this.fid = { x: 0, y: 0 };
    this.stats = { frames: 0, on: 0, idle: 0, wait: 0, lapse: 0, armsUp: 0, bent: 0, hops: 0, closeTime: 0, offFrame: 0 };
    this.J = null; this.mem = {};
    this.build = spec.build || null;                             /* { sh, hip, legs, arm }: a body built differently (shoulders, hips, leg and arm length x this); none by default */
    this._joints(0);
  }
  /* screen position of a point given in the person's own frame (before the "closer" scale) */
  T(x, y){ return { x: 0.5 + (x - 0.5) * this.k, y: 0.5 + (y - 0.5) * this.k }; }
  /* inverse of T for x */
  untx(sx){ return 0.5 + (sx - 0.5) / this.k; }
  _joints(now){
    const P = this, K = this.kind, c = this.cur, h = this.h, liftH = (this.lift + c.tip) * this.ppm;
    const top = this.feetY - h - liftH, yOf = (f) => top + f * h;
    const crouchDrop = c.crouch * 0.30 * h, bendSh = c.bend * 0.26 * h, bendHead = c.bend * 0.30 * h, bendHip = c.bend * 0.05 * h;
    const lean = c.lean * 0.22 * h / A;
    const hipY = yOf(K.hip) + crouchDrop + bendHip, shY = yOf(K.shoulder) + crouchDrop + bendSh, noseY = yOf(K.nose) + crouchDrop + bendHead;
    const fx = this.fid.x, fy = this.fid.y;
    const bd = this.build, hw = K.hipw * h / A * (bd && bd.hip ? bd.hip : 1), sw = K.shw * h / A * (bd && bd.sh ? bd.sh : 1), hx = this.x + fx;
    const shX = hx + lean, hdX = hx + lean * 1.25;
    const legF = bd && bd.legs ? bd.legs : 1, kneeRest = (legF === 1 ? yOf(K.knee) : yOf(K.hip + (K.knee - K.hip) * legF)) + crouchDrop * 0.5, ankRest = legF === 1 ? yOf(K.ankle) : yOf(K.hip + (K.ankle - K.hip) * legF);
    const lift = (kl) => ({ ky: kneeRest - kl * (kneeRest - hipY) * 0.5, ay: ankRest - kl * 0.16 * h });
    let kl = lift(c.kl), kr = lift(c.kr);
    /* seated on a sofa: the thighs point at the camera, so the knees are nearly level with the hips; the shins hang straight down */
    if (this.seat){ const ky = hipY + 0.035 * h, ay = ky + 0.21 * h; kl = { ky, ay }; kr = { ky, ay }; }
    const j = {
      nose: this.T(hdX, noseY + fy), lEye: this.T(hdX - 0.02 * h / A, noseY - 0.012 * h + fy), rEye: this.T(hdX + 0.02 * h / A, noseY - 0.012 * h + fy),
      lEar: this.T(hdX - 0.045 * h / A, noseY - 0.004 * h + fy), rEar: this.T(hdX + 0.045 * h / A, noseY - 0.004 * h + fy),
      lSh: this.T(shX - sw, shY + fy), rSh: this.T(shX + sw, shY + fy),
      lHip: this.T(hx - hw, hipY), rHip: this.T(hx + hw, hipY),
      lKnee: this.T(hx - hw * 1.05, kl.ky), rKnee: this.T(hx + hw * 1.05, kr.ky),
      lAnk: this.T(hx - hw * 1.1, kl.ay), rAnk: this.T(hx + hw * 1.1, kr.ay),
      topY: this.T(hdX, top).y, hipY: this.T(hx, hipY).y, shY: this.T(shX, shY).y
    };
    this.J = j;
    return j;
  }
  shoulderOf(side){ return side === 'l' ? this.J.lSh : this.J.rSh; }
  get sx(){ return this.T(this.x, 0.5).x; }
  /* the middle of the body on the screen (the games' "centre": between hips and shoulders) */
  centre(){ const j = this.J; return { x: (j.lSh.x + j.rSh.x + j.lHip.x + j.rHip.x) / 4, y: (j.shY + j.hipY) / 2 }; }
  torso(){ const j = this.J; return Math.hypot(((j.lHip.x + j.rHip.x) - (j.lSh.x + j.rSh.x)) / 2, (j.hipY - j.shY)); }
  /* ---- reaching: can this body get a hand to (tx, ty) where it stands? */
  /* where the shoulders are when standing straight (no bend, squat or hop) */
  restShY(){ const K = this.kind; return this.T(0.5, this.feetY - this.h + K.shoulder * this.h).y; }
  /* can this body get a hand to (tx, ty) where it stands? rest: judge from standing straight (what it could do if it bent or hopped) */
  nearestSide(tx){ return Math.abs(tx - this.J.lSh.x) < Math.abs(tx - this.J.rSh.x) ? 'l' : 'r'; }
  reach(tx, ty, rest = false, hand = null){
    const S = (hand || this.nearestSide(tx)) === 'l' ? this.J.lSh : this.J.rSh;
    const sy = rest ? this.restShY() : S.y;
    const dx = (tx - S.x) * A, dy = ty - sy, d = Math.hypot(dx, dy), R = this.armLen * this.k;
    const Ru = dy < 0 ? R * 1.08 : R, side = S === this.J.lSh ? 'l' : 'r';
    if (d <= Ru) return { kind: 'ok', d, side, S };
    /* too high or too low for this body however it stands (hop, tiptoe, bend, squat) and wherever it walks: not reachable at all */
    const sy0 = this.restShY(), top = sy0 - R * 1.08 - this.kind.hopGainM * this.ppm * this.k, bottom = sy0 + R + 0.56 * this.h * this.k;
    if (ty < top - 0.004 || ty > bottom) return { kind: 'no', d, side, S };
    const extra = d - Ru;
    const horiz = Math.abs(dx) > Ru * 0.55;
    if (dy < -R * 0.3 && !horiz && extra <= this.kind.hopGainM * this.ppm * this.k) return { kind: 'hop', d, extra, side, S };
    if (dy > R * 0.5 && !horiz && extra <= 0.56 * this.h * this.k) return { kind: 'bend', d, extra, side, S };
    return { kind: 'walk', d, extra, side, S, dx };
  }
  /* the cheapest way to get a hand to (tx, ty): bend or squat for low things, hop for high ones, walk for far ones (and moves the hand) */
  approach(tx, ty, now, { allowHop = true, hand = null } = {}){
    const side = hand || this.nearestSide(tx), r = this.reach(tx, ty, true, side), Hd = side === 'l' ? this.L : this.R;
    if (r.kind === 'walk'){ const R = this.armLen * this.k; this.walkTo(this.sx + (tx - Math.sign(tx - r.S.x) * 0.55 * R / A) - r.S.x); }
    else if (r.kind === 'hop' && allowHop && this.lift <= 0.001){
      const dd = Math.hypot((tx - Hd.x) * A, ty - Hd.y);
      if (dd < 0.18) this.hop(this.kind.hopM);
    }
    const need = ty - (this.restShY() + this.armLen * this.k * 0.97);
    if (need > 0 && r.kind !== 'walk'){
      this.cmd.bend = clamp(need / (0.26 * this.h * this.k), 0, 1);
      this.cmd.crouch = clamp((need - 0.26 * this.h * this.k) / (0.30 * this.h * this.k), 0, 1);
    }
    Hd.goal(tx, ty, now);
    return r;
  }
  walkTo(sx){ const g = this.untx(clamp(sx, 0.07, 0.93)); if (this._wantWalk != null && Math.abs(this._wantWalk - g) < 0.004) return; this._wantWalk = g; this.defer(() => { this.walkGoal = g; }); }
  /* everything a person does comes a reaction time after they decide to do it */
  defer(fn){ this.evQ.push({ at: this.now + this.delay, fn }); }
  hop(m){ if (this.lift > 0.001 || this._hopWant) return; this._hopWant = true; this.defer(() => { this._hopWant = false; if (this.lift > 0.001) return; this.liftV = Math.sqrt(2 * 9.81 * m); this.lift = 1e-4; this.stats.hops++; }); }
  other(side){ return side === 'l' ? this.R : this.L; }
  releaseHands(now){ this.L.release(now); this.R.release(now); }
  /* fidgets and attention, then movement, then hands */
  update(dt, now, world){
    const K = this.kind, rng = this.rng;
    this.now = now;
    while (this.evQ.length && this.evQ[0].at <= now) this.evQ.shift().fn();
    /* the body's own moves (squat, bend, lean, knees) arrive a reaction time after they are asked for, like the hands' goals */
    this.cmdQ.push({ t: now, ...this.cmd }); while (this.cmdQ.length > 2 && this.cmdQ[1].t <= now - this.delay) this.cmdQ.shift();
    const dc = this.cmdQ[0].t <= now - this.delay || this.cmdQ.length === 1 ? this.cmdQ[0] : { crouch: 0, bend: 0, lean: 0, kl: 0, kr: 0, tip: 0 };
    /* reaction time wanders between its limits */
    this.delayT -= dt; if (this.delayT <= 0){ this.delayT = between(rng, 1, 3); this.delayTarget = between(rng, ...K.delay) * this.reactScale; }
    this.delay += ((this.delayTarget ?? this.delay) - this.delay) * Math.min(1, dt);
    /* attention: sometimes they stop for a while */
    if (this.lapse && now >= this.lapse.end){ this.lapse = null; this.attnNext = now + between(rng, ...K.lapseEvery); }
    else if (!this.lapse && now >= this.attnNext && !world.noLapse){
      const dur = between(rng, ...K.lapseLen);
      this.lapse = { end: now + dur, start: now };
      if (rng() < K.wander){ this.walkTo(this.sx + (rng() < 0.5 ? -1 : 1) * between(rng, 0.05, 0.12)); }
      if (this.isChild && rng() < K.closeP * 0.6) { this.closeUntil = Math.max(this.closeUntil, now + dur + between(rng, 1, 3)); this.kGoal = between(rng, 1.3, 1.5); }
    }
    /* sometimes a child just drifts closer to the screen */
    if (this.isChild && now >= this.closeNext){ if (rng() < K.closeP){ this.closeUntil = now + between(rng, 3, 6); this.kGoal = between(rng, 1.3, 1.5); } this.closeNext = now + between(rng, 30, 60); }
    if (this.closeUntil && now >= this.closeUntil){ this.closeUntil = 0; this.kGoal = 1; }
    if (!this.isChild && !this.closeUntil && rng() < dt * 0.05) this.kGoal = between(rng, 0.97, 1.03);
    this.k += (this.kGoal - this.k) * Math.min(1, dt * 1.2);
    if (this.k > 1.12) this.stats.closeTime += dt;
    /* walking */
    if (this.walkGoal != null){
      const dxs = (this.walkGoal - this.x), sp = K.walk * this.ppm * 0.5625 * this.walkSpeedMul;      /* m/s -> picture widths a second */
      if (Math.abs(dxs) < 0.004) this.walkGoal = null; else this.x += Math.sign(dxs) * Math.min(Math.abs(dxs), sp * dt);
    }
    /* body fidget and breathing (the camera sees a person is never quite still) */
    this.breath += dt * (this.isChild ? 2.2 : 1.6);
    this.fid.x += (-this.fid.x / 0.8) * dt + K.fidget * 0.4 * Math.sqrt(dt) * gauss(rng) * 4;
    this.fid.y = Math.sin(this.breath) * 0.0012 * (this.isChild ? 1.3 : 1);
    /* the jump */
    if (this.lift > 0){ this.liftV -= 9.81 * dt; this.lift += this.liftV * dt; if (this.lift <= 0){ this.lift = 0; this.liftV = 0; } }
    /* body modifiers ease toward what's asked */
    const c = this.cur, g = dc.hold ? this.cur : dc, ks = (this.isChild ? 9 : 6) * (this.cmd.fast || 1);      /* (fast: quick legs, running in place, ease at once) */
    for (const key of ['crouch', 'bend', 'lean', 'kl', 'kr', 'tip']) c[key] += (g[key] - c[key]) * Math.min(1, dt * ks);
    this._joints(now);
    this.L.step(dt, now, rng); this.R.step(dt, now, rng);
    /* the effort counters */
    const st = this.stats; st.frames++; st[this.state] = (st[this.state] || 0) + 1;
    const shY = this.J.shY;
    if (this.L.y < shY - 0.02 || this.R.y < shY - 0.02) st.armsUp++;
    if (this.cur.bend > 0.35 || this.cur.crouch > 0.35) st.bent++;
  }
  /* the 33 landmarks as the screen sees them (before noise) */
  landmarks(){
    const j = this.J, lm = Array.from({ length: 33 }, () => ({ x: j.nose.x, y: j.nose.y, z: 0, v: 0.95 }));
    const set = (i, p, dx = 0, dy = 0) => { lm[i] = { x: p.x + dx, y: p.y + dy, z: 0, v: 0.95 }; };
    set(L.NOSE, j.nose); set(1, j.lEye, 0.006, 0); set(L.L_EYE, j.lEye); set(3, j.lEye, -0.006, 0); set(4, j.rEye, 0.006, 0); set(L.R_EYE, j.rEye); set(6, j.rEye, -0.006, 0);
    set(7, j.lEar); set(8, j.rEar); set(9, j.nose, -0.006, 0.03 * this.h); set(10, j.nose, 0.006, 0.03 * this.h);
    set(L.L_SHOULDER, j.lSh); set(L.R_SHOULDER, j.rSh);
    for (const [side, E, Wr, iW, iE] of [['l', null, this.L, L.L_WRIST, L.L_ELBOW], ['r', null, this.R, L.R_WRIST, L.R_ELBOW]]){
      const S = side === 'l' ? j.lSh : j.rSh, wx = Wr.x, wy = Wr.y;
      const sxH = S.x * A, syH = S.y, wxH = wx * A, wyH = wy, d = Math.hypot(wxH - sxH, wyH - syH), half = this.armLen * this.k / 2;
      const off = Math.sqrt(Math.max(0, half * half - (d / 2) * (d / 2)));
      const ux = (wxH - sxH) / (d || 1), uy = (wyH - syH) / (d || 1);
      let nx = -uy, ny = ux; if (ny < 0){ nx = -nx; ny = -ny; }                    /* the elbow hangs low */
      if ((side === 'l' ? -1 : 1) * nx < 0 && Math.abs(nx) > 0.2) { nx = -nx; ny = -ny; if (ny < 0){ nx = -nx; ny = -ny; } }
      const ex = (sxH + wxH) / 2 + nx * off, ey = (syH + wyH) / 2 + ny * off;
      /* palmK (only with the world's `palm` option, for the Exact hands rig): the hand (the palm's centre, the place a game's target is aimed at) is
         palmK forearms beyond the wrist the tracker reports, along the forearm */
      let tx = wx, ty = wy;
      if (this.palmK){ const fx = wxH - ex, fy = wyH - ey, fd = Math.hypot(fx, fy) || 1; tx = wx - (fx / fd) * this.palmK * fd / A; ty = wy - (fy / fd) * this.palmK * fd; }
      lm[iE] = { x: ex / A, y: ey, z: 0, v: 0.95 }; lm[iW] = { x: tx, y: ty, z: 0, v: 0.95 };
      for (const q of side === 'l' ? [17, 19, 21] : [18, 20, 22]) lm[q] = { x: wx + (side === 'l' ? -0.004 : 0.004), y: wy + 0.012, z: 0, v: 0.9 };
    }
    set(L.L_HIP, j.lHip); set(L.R_HIP, j.rHip); set(L.L_KNEE, j.lKnee); set(L.R_KNEE, j.rKnee); set(L.L_ANKLE, j.lAnk); set(L.R_ANKLE, j.rAnk);
    set(29, j.lAnk, 0, 0.012); set(30, j.rAnk, 0, 0.012); set(31, j.lAnk, -0.004, 0.03 * this.h); set(32, j.rAnk, 0.004, 0.03 * this.h);
    return lm;
  }
}

/* Camera placement (Camera placement tips): the same bodies seen from a camera at height `h` (metres), pitched `tilt` degrees DOWN (negative: up),
   `d` metres from the people (horizontal; default: where the plain picture has them), with a vertical field of view `fov` (degrees, default 45).
   The plain picture is taken as a level camera at the person's own distance; each landmark is read back to metres (across, and up from the floor, in the
   person's own plane) and projected again through a pinhole camera at the new pose, so legs shorten and heads grow when the camera looks down from
   above, and the other way when it looks up from below. Changes the landmarks in place; with no pose given nothing is called (the plain picture). */
export function cameraProject(lm, person, cam){
  const fl = 0.5 / Math.tan((cam.fov ?? 45) * Math.PI / 360), ppm = person.ppm, z0 = fl / ppm;
  const d = cam.d ?? z0, t = (cam.tilt ?? 0) * Math.PI / 180, hc = cam.h ?? (person.feetY - 0.5) / ppm, s = Math.sin(t), c = Math.cos(t);
  for (const k of lm){
    const X = (k.x - 0.5) * A / ppm, Y = (person.feetY - k.y) / ppm - hc;
    const zc = -Y * s + d * c, yc = Y * c + d * s;
    if (zc < 0.05){ k.x = 0.5; k.y = -1; continue; }                 /* (behind the camera: out of the picture) */
    k.x = 0.5 + fl * X / zc / A; k.y = 0.5 - fl * yc / zc;
  }
}

/* The people in a room. */
export class World {
  constructor(specs, seed, { jitter = 0.0018, noLapse = false, palm = 0, camera = null } = {}){
    this.seed = seed; this.t = 0; this.jitter = jitter; this.noLapse = noLapse; this.palm = palm;
    this.camera = camera;                                  /* { h, tilt, d, fov }: see cameraProject (none: the picture as it always was) */
    this.rng = mulberry32(seed * 7919 + 13);
    /* watchers (a person on the sofa behind, someone walking across the back) are in the picture but never play: the tracker sees them,
       no game drives them, and nothing is scored for them. */
    this.watchers = specs.filter(s => s.role).map((s, i) => new Person(s, mulberry32(seed * 7001 + i * 17 + 3), 100 + i));
    specs = specs.filter(s => !s.role);
    this.persons = specs.map((s, i) => new Person(s, mulberry32(seed * 104729 + i * 31 + 5), i));
    this.persons.sort((a, b) => a.x - b.x);
    this.persons.forEach((p, i) => { p.idx = i; });
    if (palm) for (const p of this.everyone) p.palmK = palm;
  }
  get everyone(){ return this.persons.concat(this.watchers); }
  /* one frame: brains first (they set goals), then bodies */
  step(dt, brain, ctx){
    this.t += dt;
    for (const p of this.persons){
      p.cmd.crouch = p.cmd.bend = p.cmd.lean = p.cmd.kl = p.cmd.kr = p.cmd.tip = 0; p.cmd.hold = false; p.cmd.fast = 1;
      const lap = p.lapse;
      if (lap){ p.releaseHands(this.t); p.state = 'lapse'; }
      else if (brain && ctx) brain.act(ctx, p, this.t, dt);
      else { p.releaseHands(this.t); p.state = 'idle'; }
    }
    for (const p of this.persons) p.update(dt, this.t, this);
    for (const w of this.watchers) this._watcher(w, dt);
    this._separate();
  }
  /* the sofa person sits almost still and now and then raises an arm; the passer-by walks across the back at about 1.2 m/s, out of
     the picture, and back again some seconds later */
  _watcher(w, dt){
    const t = this.t, m = w.mem;
    w.cmd.crouch = w.cmd.bend = w.cmd.lean = w.cmd.kl = w.cmd.kr = 0; w.cmd.hold = false;
    if (w.role === 'sofa'){
      if (m.armUntil == null){ m.armUntil = 0; m.armNext = 6 + w.rng() * 10; m.side = 'l'; }
      if (t >= m.armNext){ m.armUntil = t + 0.8 + w.rng() * 1.5; m.armNext = t + 10 + w.rng() * 25; m.side = w.rng() < 0.5 ? 'l' : 'r'; }
      const H = m.side === 'l' ? w.L : w.R, O = m.side === 'l' ? w.R : w.L;
      if (t < m.armUntil) H.goal(w.shoulderOf(m.side).x + (m.side === 'l' ? -0.01 : 0.01), w.J.topY - w.armLen * w.k * 0.3, t); else H.release(t);
      O.release(t);
      /* shifts about on the cushions now and then */
      if (w.rng() < dt * 0.1) w.fid.x += (w.rng() - 0.5) * 0.01;
    } else {
      w.releaseHands(t);
      if (m.dir == null){ m.dir = w.rng() < 0.5 ? 1 : -1; m.wait = 1 + w.rng() * 6; w.inScene = false; w.x = m.dir > 0 ? -0.1 : 1.1; }
      if (!w.inScene){ m.wait -= dt; if (m.wait <= 0){ w.inScene = true; w.walkGoal = m.dir > 0 ? 1.12 : -0.12; w.walkSpeedMul = 1.5; } }
      else {
        w.x += 0;                                              /* (walking is Person.update's: toward walkGoal) */
        if (Math.abs(w.x - w.walkGoal) < 0.02 || w.walkGoal == null){ w.inScene = false; m.dir = -m.dir; m.wait = 4 + w.rng() * 10; w.x = m.dir > 0 ? -0.1 : 1.1; w.walkGoal = null; }
      }
    }
    w.update(dt, t, this);
  }
  /* people in the same row can't walk through each other; a child standing in front of a grown-up can overlap them */
  _separate(){
    for (let it = 0; it < 2; it++) for (let a = 0; a < this.persons.length; a++) for (let b = a + 1; b < this.persons.length; b++){
      const p = this.persons[a], q = this.persons[b];
      if (p.layer !== q.layer) continue;
      const min = (p.kind.shw * p.h + q.kind.shw * q.h) / A * 1.7 + 0.015, d = q.x - p.x;
      if (Math.abs(d) < min){ const push = (min - Math.abs(d)) / 2 * (d >= 0 ? 1 : -1); p.x -= push; q.x += push; }
    }
    for (const p of this.persons) p.x = clamp(p.x, 0.06, 0.94);
  }
  /* what a pose camera reports: landmarks (noise, lost behind someone in front, lost off the edge of the picture) */
  detect(){
    const out = [];
    for (const p of this.everyone){
      if (!p.inScene) continue;
      const lm = p.landmarks();
      if (this.camera) cameraProject(lm, p, this.camera);
      const hid = (x, y) => this.everyone.some(q => q !== p && q.layer > p.layer && q.inScene && Math.abs(x - q.sx) < q.kind.shw * q.h * q.k / A * 1.25 && y > q.J.topY - 0.01 && y < q.J.hipY + 0.02);
      for (let i = 0; i < lm.length; i++){
        const k = lm[i];
        k.x += gauss(this.rng) * this.jitter; k.y += gauss(this.rng) * this.jitter;
        let v = 0.94 + (this.rng() - 0.6) * 0.08;
        if (k.x < 0 || k.x > 1 || k.y < 0 || k.y > 1) v = 0.08 + this.rng() * 0.1;
        else if (hid(k.x, k.y)){ v = 0.25 + this.rng() * 0.15; k.x += gauss(this.rng) * 0.012; k.y += gauss(this.rng) * 0.012; }
        k.v = v; k.visibility = v;
      }
      out.push({ person: p, lm });
    }
    return out;
  }
}

/* ------------------------------------------------------------------------------------------------------------------ line-ups */
export const LINEUPS = {
  '1c': [{ kind: 'child', x: 0.5 }],
  '1a': [{ kind: 'adult', x: 0.5 }],
  /* two (a grown-up and a child) and three (two grown-ups and a child), for the results screens */
  '2m': [{ kind: 'adult', x: 0.35 }, { kind: 'child', x: 0.62 }],
  '3m': [{ kind: 'adult', x: 0.25 }, { kind: 'child', x: 0.5 }, { kind: 'adult', x: 0.75 }],
  '2a': [{ kind: 'adult', x: 0.32 }, { kind: 'adult', x: 0.68 }],
  '4a': [{ kind: 'adult', x: 0.14 }, { kind: 'adult', x: 0.38 }, { kind: 'adult', x: 0.62 }, { kind: 'adult', x: 0.86 }],
  '4c': [{ kind: 'child', x: 0.2 }, { kind: 'child', x: 0.4 }, { kind: 'child', x: 0.6 }, { kind: 'child', x: 0.8 }],
  /* the family: two grown-ups at the ends, a child in front of each (lower, overlapping a little) */
  '4m': [{ kind: 'adult', x: 0.24 }, { kind: 'child', x: 0.35 }, { kind: 'child', x: 0.66 }, { kind: 'adult', x: 0.77 }]
};
/* the same, with a watcher or two: s = a person seated on the sofa behind (35-45% of a standing adult, mostly still, sometimes an arm up),
   p = someone walking across the back of the room. */
const SOFA = { kind: 'adult', role: 'sofa', x: 0.5 }, PASSER = { kind: 'adult', role: 'passer', x: 0.5 };
LINEUPS['1c+s'] = [...LINEUPS['1c'], SOFA]; LINEUPS['1c+p'] = [...LINEUPS['1c'], PASSER];
LINEUPS['1a+s'] = [...LINEUPS['1a'], SOFA]; LINEUPS['1a+p'] = [...LINEUPS['1a'], PASSER];
LINEUPS['4m+s'] = [...LINEUPS['4m'], SOFA]; LINEUPS['4m+p'] = [...LINEUPS['4m'], PASSER]; LINEUPS['4m+sp'] = [...LINEUPS['4m'], SOFA, PASSER];
LINEUPS['s'] = [SOFA]; LINEUPS['p'] = [PASSER]; LINEUPS['sp'] = [SOFA, PASSER];
/* Your family's bodies instead of the made-up ones (tools/family-bodies.mjs; playtest.mjs --family): their height in the picture, where their
   feet stand and their arm length, by kind. Null: the rig's own. */
let FAMILY = null;
export function useFamily(prof){
  FAMILY = prof || null;
  for (const k of ['adult', 'child']) if (FAMILY && FAMILY[k] && FAMILY[k].arm) KINDS[k].arm = FAMILY[k].arm;
}
export function makeWorld(lineup, seed, opts = {}){
  const rng = mulberry32(seed * 31 + 7);
  const react = opts.react ?? 1;
  const adultPic = KINDS.adult.pic + (rng() - 0.5) * 0.03;
  const specs = LINEUPS[lineup].map((s) => {
    if (s.role){
      /* watchers: about 40% of a standing adult's size (the sofa person seated, further back), the passer-by a little smaller and further back still */
      const f = s.role === 'sofa' ? 0.40 + (rng() - 0.5) * 0.10 : 0.40 + (rng() - 0.5) * 0.10;
      return { ...s, x: s.role === 'sofa' ? 0.3 + rng() * 0.4 : 0.5, layer: -1, react: 1, h: adultPic * f, realM: 1.75, feetY: s.role === 'sofa' ? 0.80 : 0.72 };
    }
    const x = clamp(s.x + (rng() - 0.5) * 0.06, 0.1, 0.9), F = FAMILY && FAMILY[s.kind];
    if (F) return { ...s, x, react, h: F.pic * (1 + (rng() - 0.5) * 0.06), feetY: F.feetY, realM: KINDS[s.kind].realM };
    if (s.kind === 'child'){
      const ratio = clamp(0.60 + gauss(rng) * 0.03, 0.54, 0.68);          /* "about 60% of an adult's height in the picture" */
      return { ...s, x, react, h: adultPic * ratio, realM: 1.2 + (rng() - 0.5) * 0.16 };
    }
    return { ...s, x, react, h: adultPic + (rng() - 0.5) * 0.02, realM: 1.75 + (rng() - 0.5) * 0.12 };
  });
  return new World(specs, seed, opts);
}

/* ------------------------------------------------------------------------------------------------------------------ the tracker */
export function resetPose(pose){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    Object.assign(p, { present: false, lostFor: 99, watching: 0, at: null, lm: null, raw: null, filt: null, seg: null, head: null, app: null, goneAt: null, zoomAt: 0, shape: null, steady: null, calm: null, clm: null, band: null, bandL: null, palm: null, wr: null,
      hands: { left: { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 }, right: { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 } }, centre: { x: 0.5, y: 0.5 }, scale: 0.3 });
  });
  pose._cands = []; pose.personCount = 0; pose.seenCount = 0; pose._hold = []; pose.holdLog = 0; pose.swapLog = 0;
  pose._bandLearning = false; pose._bandEv = null; pose._bandNow = null; pose._handInfo = null; pose.hander = null; pose.skip = 1;
}

/* Feeds a World through the real tracker. `lib` is { sizeOf, seated, CLOSE, WATCH_AFTER, headOf }.
   assist: anyone the tracker would not let in (or drops) is let in anyway, so a game can still be judged; the time they
   would have been out is counted in person.notClose. */
const VIDEO = { videoWidth: 1920, videoHeight: 1080 };
export class Feeder {
  /* frames: (dets) => a picture ({ data, width, height }) for the tracker to read clothes from (the clothes switch; see crossing.mjs), or none (the default) */
  /* metrics: a TrackMetrics (tools/playtest/metrics.mjs) to feed each look to, with the truth of who is who (none by default: nothing changes) */
  /* bands: (dets) => the cut-out source for this look (Track coloured wristbands; see tools/playtest/bandcmp.mjs); tamper: (dets, t) => changes what the model
     "reports" (a wrist lost in a swing); truth: true to measure where the hands are against where the bodies' hands really are (this.err);
     hander: (world) => a hand model for the Exact hands rig (tools/playtest/palmcmp.mjs) - then `_hands` runs each look, as `_update` runs it. */
  constructor(pose, lib, { assist = true, cap = 4, clock = null, frames = null, metrics = null, bands = null, tamper = null, truth = false, hander = null } = {}){
    this.pose = pose; this.lib = lib; this.assist = assist; this.t = 0; this.frames = frames; this.metrics = metrics;
    this.bands = bands; this.tamper = tamper; this.truth = truth; this.hander = hander; this.handMsSpent = 0; this.handLooks = 0;
    this.err = { n: 0, sum2: 0, max: 0, lostN: 0, lostSum2: 0, big: 0 };
    pose.cap = cap;
    pose.clock = () => this.t * 1000;
    this.ejectedWhileAssist = 0;
  }
  step(world, dt){
    const { pose, lib } = this;
    this.t += dt;
    const dets = world.detect();
    if (this.tamper) this.tamper(dets, this.t);
    const sizes = dets.map(d => lib.sizeOf(d.lm)), biggest = Math.max(0, ...sizes);
    const stay = lib.STAY ?? lib.CLOSE;
    dets.forEach((d, i) => {
      const p = d.person;
      if (p.role){ p.sizeRatio = biggest ? sizes[i] / biggest : 1; return; }
      const close = sizes[i] >= stay * biggest, sat = lib.seated(d.lm);
      p.sizeRatio = biggest ? sizes[i] / biggest : 1;
      p.notClose = close ? 0 : (p.notClose || 0) + dt;
      p.notPlaying = (!sat && close) ? 0 : (p.notPlaying || 0) + dt;
      if (p.notPlaying > lib.WATCH_AFTER && !p.wouldEject){ p.wouldEject = true; p.ejections = (p.ejections || 0) + 1; }
      if (p.notPlaying === 0) p.wouldEject = false;
      const inFrame = d.lm[L.NOSE].v > 0.5;
      if (!inFrame || d.lm[L.L_WRIST].v < 0.3 || d.lm[L.R_WRIST].v < 0.3) p.stats.offFrame++;
    });
    if (this.hander && switchOn('hands')){
      try { pose.hander = this.hander(world, dets); const t0 = performance.now(); pose._hands(VIDEO, 8, this.t * 1000, 0); this.handMsSpent += performance.now() - t0; this.handLooks++; } catch (e){ /* (as `_update`: carry on) */ }
    }
    pose._assign(dets.map(d => d.lm), dt, this.frames ? this.frames(dets) : undefined, this.bands ? this.bands(dets) : undefined);
    /* a watcher the tracker lets in is the thing to catch: count the frames someone in the picture beside it is a player */
    for (const d of dets){
      const p = d.person; if (!p.role) continue;
      p.frames = (p.frames || 0) + 1;
      /* a player whose head is nearer this watcher than anyone else in the picture is the watcher, let in */
      const dh = (q, o) => Math.hypot((q.head.x - o.J.nose.x) * A, q.head.y - o.J.nose.y);
      if (pose.players.some(q => q.present && q.head && dets.every(e => e.person === p || dh(q, p) < dh(q, e.person)) && dh(q, p) < 0.3 * p.h)) p.playerFrames = (p.playerFrames || 0) + 1;
    }
    if (this.assist){
      for (const d of dets){
        const p = d.person;
        if (p.role) continue;
        if (this._slotOf(p) >= 0){ p.noSlotFor = 0; continue; }
        /* give the tracker its chance first: a second to let someone in, half a second to pick someone up again */
        p.noSlotFor = (p.noSlotFor || 0) + dt;
        if (p.noSlotFor < (p.everIn ? 0.5 : 1.0)) continue;
        const free = pose.players.findIndex((q, i) => !q.present && i < pose.cap);
        if (free < 0) continue;
        const lm = d.lm, q = pose.players[free];
        const hip = { x: (lm[L.L_HIP].x + lm[L.R_HIP].x) / 2, y: (lm[L.L_HIP].y + lm[L.R_HIP].y) / 2 };
        q.lm = null; pose._apply(q, lm, dt); q.head = lib.headOf(lm); q.at = null;
        pose._track(q, { x: hip.x, y: hip.y }, dt);
        q.present = true; q.lostFor = 0; q.watching = 0; p.forced = (p.forced || 0) + 1; p.noSlotFor = 0;
      }
      /* keep forced-in players in, whatever the tracker thinks of their size */
      for (const q of pose.players) if (q.present) q.watching = Math.min(q.watching, lib.WATCH_AFTER * 0.5);
    }
    pose.at(this.t * 1000);
    pose.personCount = pose.players.filter(p => p.present).length;
    this._map(world);
    if (this.truth) this._truth(world, dets);
    if (this.metrics) try { this.metrics.step(this.t, dt, pose, dets.map(d => d.lm), new Map(dets.map(d => [d.lm, d.person.role ? -1 : d.person.idx]))); } catch (e){ /* (a measure never stops a run) */ }
  }
  /* where the hands are, against where they really are (the world's hand; with `palm`, the palm's centre): picture heights */
  _truth(world, dets){
    const pose = this.pose, e = this.err;
    for (const p of world.persons){
      if (!p.inScene || p.slot < 0) continue;
      const q = pose.players[p.slot];
      if (!q || !q.present) continue;
      for (const [h, T, flag] of [[q.hands.left, p.L, p._dropL], [q.hands.right, p.R, p._dropR]]){
        const d = Math.hypot((h.x - T.x) * A, h.y - T.y);
        e.n++; e.sum2 += d * d; if (d > e.max) e.max = d; if (d > 0.03) e.big++;
        if (flag){ e.lostN++; e.lostSum2 += d * d; }
      }
    }
  }
  _slotOf(person){ return person.slot >= 0 && this.pose.players[person.slot] && this.pose.players[person.slot].present && this._near(person, this.pose.players[person.slot]) ? person.slot : -1; }
  _near(person, q){ const c = person.centre(); return Math.hypot((q.centre.x - c.x) * A, q.centre.y - c.y) < 0.35 * Math.max(person.h, 0.3); }
  /* who is in which place: the nearest body, once each */
  _map(world){
    const pose = this.pose, pairs = [];
    world.persons.forEach(p => { if (!p.inScene) return; const c = p.centre(); pose.players.forEach((q, i) => { if (!q.present) return; pairs.push({ p, i, d: Math.hypot((q.centre.x - c.x) * A, q.centre.y - c.y) }); }); });
    pairs.sort((a, b) => a.d - b.d);
    const usedP = new Set(), usedI = new Set();
    for (const { p, i, d } of pairs){ if (usedP.has(p) || usedI.has(i) || d > 0.4) continue; usedP.add(p); usedI.add(i); if (p.slot !== i && p.slot >= 0) p.slotChanges = (p.slotChanges || 0) + 1; p.slot = i; }
    for (const p of world.persons) if (!usedP.has(p)){ p.slot = -1; }
    for (const p of world.persons){ p.present = p.slot >= 0; if (p.present) p.everIn = true; }
  }
}

/* ------------------------------------------------------------------------------------------------------------------ the moves (shared by Animal Gym, Save the Harvest, the story) */
/* One person doing a move in rhythm. Returns true while it asks the body for something. */
export function doMove(p, move, now, dt){
  const K = p.kind, ch = p.isChild, ph = (p.mem.movePh = (p.mem.movePh || 0) + dt * (ch ? between(p.rng, 0.9, 1.15) : 0.85 + 0.1 * Math.sin(now))), cyc = ph;
  const per = (a, b) => ch ? a : b;       /* [child period, adult period] */
  const sh = p.J.shY, headTop = p.J.topY;
  if (move === 'reach'){
    const T = per(0.9, 1.4), u = (cyc % T) / T;
    const up = u < 0.55;
    const gy = up ? headTop - p.armLen * p.k * 0.45 : sh + p.armLen * p.k * 0.5;
    p.L.goal(p.J.lSh.x - 0.015, gy, now); p.R.goal(p.J.rSh.x + 0.015, gy, now);
  } else if (move === 'climb'){
    /* climbing a wall (Ninja Course): the hands reach up in turn, one well above the head while the other comes down, a reach every half cycle */
    const T = per(1.0, 1.3), u = (cyc % T) / T, left = u < 0.5;
    const up = headTop - p.armLen * p.k * 0.55, down = sh + p.armLen * p.k * 0.4;
    p.L.goal(p.J.lSh.x - 0.015, left ? up : down, now); p.R.goal(p.J.rSh.x + 0.015, left ? down : up, now);
  } else if (move === 'flap'){
    const T = per(0.55, 0.8), u = (cyc % T) / T, up = u < 0.5;
    const gy = up ? sh - p.armLen * p.k * 0.8 : sh + p.armLen * p.k * 0.55;
    p.L.goal(p.J.lSh.x - p.armLen * p.k * 0.85 / A, gy, now); p.R.goal(p.J.rSh.x + p.armLen * p.k * 0.85 / A, gy, now);
  } else if (move === 'squat'){
    const T = per(1.2, 2.0), u = (cyc % T) / T;
    p.cmd.crouch = u < 0.5 ? 0.85 * p.amp.squat : 0;
    p.L.goal(p.J.lSh.x - 0.04, sh + p.armLen * p.k * 0.6, now); p.R.goal(p.J.rSh.x + 0.04, sh + p.armLen * p.k * 0.6, now);
  } else if (move === 'march'){
    const T = per(0.9, 1.3), u = (cyc % T) / T;
    p.cmd.kl = u < 0.5 ? p.amp.march : 0; p.cmd.kr = u >= 0.5 ? p.amp.march : 0;
    p.L.release(now); p.R.release(now);
  } else if (move === 'lean'){
    const T = per(1.3, 2.0), u = (cyc % T) / T;
    p.cmd.lean = (Math.sin(u * 2 * Math.PI) > 0 ? 0.9 : -0.9) * p.amp.lean;
    p.L.release(now); p.R.release(now);
  } else if (move === 'tiptoe'){
    /* reaching for something high: up on the toes (4 to 6 cm) with the arms up, then down */
    const T = per(1.6, 2.2), u = (cyc % T) / T;
    p.cmd.tip = u < 0.5 ? (ch ? 0.05 : 0.06) * p.amp.tiptoe : 0;
    const up = u < 0.5, gy = up ? headTop - p.armLen * p.k * 0.5 : sh + p.armLen * p.k * 0.5;
    p.L.goal(p.J.lSh.x - 0.015, gy, now); p.R.goal(p.J.rSh.x + 0.015, gy, now);
  } else if (move === 'bend'){
    /* picking something off the floor: bend over, back up */
    const T = per(1.4, 2.0), u = (cyc % T) / T;
    p.cmd.bend = u < 0.5 ? 0.9 : 0;
    p.L.goal(p.J.lSh.x - 0.02, sh + p.armLen * p.k * 1.0, now); p.R.goal(p.J.rSh.x + 0.02, sh + p.armLen * p.k * 1.0, now);
  } else if (move === 'run' || move === 'jog'){
    /* running (or jogging) on the spot: the knees take turns, a step every half cycle, a little bounce on each (tools/playtest/run-check.mjs measures
       the Tiny Dash detector on this). The cadence wanders a few percent as a real runner's does. steps a second and the lift, per body and move. */
    const run = move === 'run', hz = (run ? per(3.6, 3.2) : per(2.7, 2.4)) * (1 + 0.07 * Math.sin(now * 1.3 + p.idx) + 0.04 * Math.sin(now * 3.1)), lift = (run ? 1 : 0.65) * p.amp.march;
    p.mem.runPh = (p.mem.runPh || 0) + dt * hz * Math.PI;
    const s = Math.sin(p.mem.runPh);
    p.cmd.fast = 4; p.cmd.kl = lift * Math.max(0, s); p.cmd.kr = lift * Math.max(0, -s);
    p.cmd.tip = (ch ? 0.012 : 0.018) * (run ? 1 : 0.6) * Math.abs(Math.cos(p.mem.runPh));
    p.L.release(now); p.R.release(now);
  } else if (move === 'runsway'){
    /* Tiny Dash: running in place with the shoulders rocking over the planted foot, a step at a time (what the lean detector must not take for a lean) */
    doMove(p, 'run', now, dt);
    p.cmd.lean = 0.3 * p.amp.lean * Math.sin(p.mem.runPh);
  } else if (move === 'runjump'){
    /* running in place with a jump every 2.2 s (Tiny Dash: a jump while running; the stricter threshold must still see these) */
    doMove(p, 'run', now, dt);
    const n = Math.floor((p.mem.movePh || 0) / 2.2);
    if (p.mem.rjN !== n){ p.mem.rjN = n; p.hop(K.jumpM * (0.8 + 0.3 * p.rng()) * p.amp.jump); }
  } else if (move === 'runbounce'){
    /* running in place with a big bounce on each step (a heavy-footed child: 3 to 4 cm, about twice the rig's usual) */
    doMove(p, 'run', now, dt);
    p.cmd.tip = (ch ? 0.036 : 0.04) * Math.abs(Math.cos(p.mem.runPh));
  } else if (move === 'armsup'){
    /* both arms straight up (Tiny Dash's turbo): the wrists well above the head */
    const gy = headTop - p.armLen * p.k * 0.6;
    p.L.goal(p.J.lSh.x - 0.015, gy, now); p.R.goal(p.J.rSh.x + 0.015, gy, now);
  } else if (move === 'wiggle'){
    /* both hands up, wiggling (Sandcastle Guard): the arms and the body go from side to side together */
    const s = Math.sin(2 * Math.PI * cyc / per(0.7, 0.9)), gy = headTop - p.armLen * p.k * 0.2, sx = 0.35 * s * p.armLen * p.k / A; p.cmd.lean = 0.35 * s * p.amp.lean;
    p.L.goal(p.J.lSh.x - 0.015 + sx, gy, now); p.R.goal(p.J.rSh.x + 0.015 + sx, gy, now);
  } else if (move === 'sidestep'){
    /* a step to the side (Tiny Dash's milk): out a few centimetres, then back, every 2.4 s (3 s for a grown-up); the hips move, the shoulders go with them */
    const T = per(2.4, 3.0), u = (cyc % T) / T, home = p.mem.stepHome == null ? (p.mem.stepHome = p.sx) : p.mem.stepHome;
    p.walkTo(home + (u < 0.5 ? 0.05 : 0));
    p.L.release(now); p.R.release(now);
  } else if (move === 'sway'){
    /* swaying from foot to foot: the weight goes over one foot, the other heel lifts a little (3 cm), the body leans */
    const T = per(1.4, 1.8), ph = 2 * Math.PI * cyc / T, s = Math.sin(ph);
    p.cmd.lean = 0.6 * s * p.amp.lean; p.cmd.kl = 0.18 * Math.max(0, s); p.cmd.kr = 0.18 * Math.max(0, -s);
    p.L.release(now); p.R.release(now);
  } else if (move === 'tuckjump'){
    /* a jump with the knees tucked up, one leg leaving a moment before the other (50 ms) and landing a moment after: the unevenness of a real jump */
    const T = per(1.1, 1.6), n = Math.floor(cyc / T), u = (cyc % T);
    if (p.mem.jumpN !== n){ p.mem.jumpN = n; p.hop(K.jumpM * (0.7 + 0.6 * p.rng()) * p.amp.jump); }
    p.cmd.fast = 4; p.cmd.kl = u > 0.03 && u < 0.38 ? 0.7 : 0; p.cmd.kr = u > 0.08 && u < 0.43 ? 0.7 : 0;
    p.L.goal(p.J.lSh.x - 0.03, sh + p.armLen * p.k * 0.5, now); p.R.goal(p.J.rSh.x + 0.03, sh + p.armLen * p.k * 0.5, now);
  } else if (move === 'clap'){
    /* a clap in rhythm (Choo Choo Crew): the hands out at the sides of the chest, then snapped together, a clap every period */
    const T = per(0.9, 1.2), u = (cyc % T) / T, gy = sh + p.armLen * p.k * 0.3, cx = (p.J.lSh.x + p.J.rSh.x) / 2, out = Math.abs(p.J.rSh.x - p.J.lSh.x) * 0.9;
    if (u < 0.6){ p.L.goal(cx - out, gy, now); p.R.goal(cx + out, gy, now); } else { p.L.goal(cx - 0.004, gy, now); p.R.goal(cx + 0.004, gy, now); }
  } else if (move === 'crank'){
    /* the wheels on the bus (Tumble Town): the hands roll round each other in front of the chest, opposite each other on a small circle, a turn a period */
    const T = per(0.7, 0.9), a = 2 * Math.PI * cyc / T, cx = (p.J.lSh.x + p.J.rSh.x) / 2, cy = sh + p.armLen * p.k * 0.35, rx = p.armLen * p.k * 0.22 / A, ry = p.armLen * p.k * 0.22;
    p.L.goal(cx + rx * Math.cos(a), cy + ry * Math.sin(a), now); p.R.goal(cx - rx * Math.cos(a), cy - ry * Math.sin(a), now);
  } else if (move === 'jump'){
    const T = per(1.1, 1.6);
    const n = Math.floor(cyc / T);
    if (p.mem.jumpN !== n){ p.mem.jumpN = n; p.hop(K.jumpM * (0.7 + 0.6 * p.rng()) * p.amp.jump); }
    p.L.goal(p.J.lSh.x - 0.03, sh + p.armLen * p.k * 0.5, now); p.R.goal(p.J.rSh.x + 0.03, sh + p.armLen * p.k * 0.5, now);
  }
}

/* ------------------------------------------------------------------------------------------------------------------ the brains */
const onScreen = (b) => b.x > 0.03 && b.x < 0.97 && b.y > 0.05 && b.y < 0.97;
/* where something that moves will be after `s` seconds, given what we have seen of it */
function lead(p, key, obj, s){
  const m = p.mem[key] || (p.mem[key] = new Map()), prev = m.get(obj);
  m.set(obj, { x: obj.x, y: obj.y, t: p.mem.now });
  if (!prev || p.mem.now === prev.t) return { x: obj.x, y: obj.y, vx: 0, vy: 0 };
  const dt = p.mem.now - prev.t, vx = (obj.x - prev.x) / dt, vy = (obj.y - prev.y) / dt;
  const f = p.isChild ? 0.6 : 1;
  return { x: obj.x + vx * s * f, y: obj.y + vy * s * f, vx, vy };
}
function idleStance(p, now, laneX){
  p.releaseHands(now);
  if (laneX != null && Math.abs(laneX - p.sx) > 0.03 && p.rng() < 0.01) p.walkTo(laneX);
}

export const BRAINS = {
  /* ------------------------------------------------------------ Pop Party: chase the balloons */
  'pop-party': {
    act(ctx, p, now){
      const g = ctx.inst; p.mem.now = now;
      const cands = [];
      for (const b of g.balloons){
        if (b.dead || !onScreen(b)) continue;
        if (b.giant) continue;
        const l = lead(p, 'bl', b, p.delay + 0.15);
        const r = p.reach(l.x, l.y);
        if (r.kind === 'no') continue;                        /* above (or below) what this body can ever reach */
        const walk = r.kind === 'walk' ? Math.max(0, Math.abs(l.x - p.sx) - p.armLen * 0.9 / A) : 0;
        const walkT = walk / (p.kind.walk * p.ppm * 0.5625);
        const handD = Math.hypot((l.x - (r.side === 'l' ? p.L.x : p.R.x)) * A, l.y - (r.side === 'l' ? p.L.y : p.R.y));
        let cost = walkT + handD / (p.kind.vmax * p.ppm * 0.6) + (r.kind === 'hop' ? 0.6 : r.kind === 'bend' ? 0.3 : 0);
        if (r.kind === 'walk' && walk > 0.28) continue;               /* too far to bother */
        cost -= Math.min(0.5, b.worth * 0.08);
        /* the others: don't crowd someone who is closer */
        for (const q of ctx.world.persons) if (q !== p && !q.lapse && q.tgt === b && Math.abs(q.sx - l.x) < Math.abs(p.sx - l.x)) cost += 0.8;
        cands.push({ b, l, r, cost });
      }
      const an = g.animal && g.animal.popT < 0 ? g.animal : null;
      if (an && an.x > 0.05 && an.x < 0.95){ const r = p.reach(an.x, an.y); if (r.kind !== 'no' && (r.kind !== 'walk' || Math.abs(an.x - p.sx) < 0.3)) cands.push({ b: an, l: { x: an.x, y: an.y }, r, cost: 0.6 + (r.kind === 'walk' ? 0.8 : 0) }); }
      /* the giant: slap it, in and out */
      const gb = g.balloons.find(b => b.giant && !b.dead && b.y - b.r < 0.7);
      if (gb){
        const dx = (gb.x - p.sx) * A, dy = gb.y - p.J.shY, side = gb.x < p.sx ? -1 : 1;
        const toward = Math.hypot(dx, dy) || 1;
        const inside = { x: gb.x - Math.sign(dx || 1) * 0, y: gb.y }, hit = Math.hypot(dx, dy) < p.armLen * p.k + gb.r * 0.8;
        if (hit){
          const phase = Math.floor(now * 2.2) % 2 === 0;
          const nx = dx / toward, ny = dy / toward;
          const ix = p.sx + (nx * Math.max(0, toward - gb.r * 0.6)) / A, iy = p.J.shY + ny * Math.max(0, toward - gb.r * 0.6);
          const ox = p.sx + (nx * Math.max(0, toward - gb.r * 1.05)) / A, oy = p.J.shY + ny * Math.max(0, toward - gb.r * 1.05);
          const hnd = side < 0 ? 'l' : 'r';
          const Hd = hnd === 'l' ? p.L : p.R;
          Hd.goal(phase ? ix : ox, phase ? iy : oy, now); p.other(hnd).release(now);
          p.state = 'on'; p.tgt = gb; return;
        }
      }
      cands.sort((a, b) => a.cost - b.cost);
      const stick = p.tgt && !p.tgt.dead && cands.find(c => c.b === p.tgt);
      const pick = (stick && now < (p.mem.until || 0)) ? stick : cands[0];
      if (!pick){ p.tgt = null; p.state = 'idle'; idleStance(p, now, 0.5 + (p.idx - (ctx.world.persons.length - 1) / 2) * 0.2); return; }
      if (p.tgt !== pick.b){ p.tgt = pick.b; p.mem.until = now + 0.6 + p.rng() * 0.5; }
      p.state = 'on';
      const side = pick.r.side;
      p.approach(pick.l.x, pick.l.y, now, { hand: side });
      p.other(side).goal(p.shoulderOf(side === 'l' ? 'r' : 'l').x, p.J.shY + p.armLen * p.k * 0.5, now);
    }
  },

  /* ------------------------------------------------------------ Sleepy Bear: dance, then freeze */
  'sleepy-bear': {
    act(ctx, p, now, dt){
      const g = ctx.inst;
      if (g.phase === 'dance'){
        p.mem.froze = null;
        p.state = 'on';
        p.mem.dt = (p.mem.dt || 0) + dt * (p.isChild ? 1.25 : 1);
        const t = p.mem.dt, A1 = p.isChild ? 1.1 : 0.9;
        p.cmd.lean = Math.sin(t * 5) * 0.8;
        const sh = p.J.shY, R = p.armLen * p.k;
        p.L.goal(p.J.lSh.x - 0.03 + Math.sin(t * 6) * 0.05, sh - R * 0.5 + Math.cos(t * 5.2) * R * 0.5 * A1, now);
        p.R.goal(p.J.rSh.x + 0.03 + Math.sin(t * 6 + 1) * 0.05, sh - R * 0.5 + Math.sin(t * 5.2) * R * 0.5 * A1, now);
        if (p.rng() < dt * 0.4) p.hop(p.kind.hopM * 0.6);
      } else {
        /* the music stopped: stop where you are (a reaction time later, then the arms slow down), and hold still. A child can't help giggling and shifting now and then. */
        if (p.mem.froze == null) p.mem.froze = now;
        p.state = 'on';
        p.cmd.hold = true; p.L.vel(0, 0, now); p.R.vel(0, 0, now);
        if (p.isChild){
          if (!p.mem.nextTwitch || p.mem.nextTwitch < now - 20) p.mem.nextTwitch = now + between(p.rng, 1, 5);
          if (now > p.mem.nextTwitch){ p.mem.twitchEnd = now + 0.3; p.mem.nextTwitch = now + between(p.rng, 3, 9); p.mem.twDir = p.rng() < 0.5 ? -1 : 1; }
          if (p.mem.twitchEnd && now < p.mem.twitchEnd){ p.cmd.hold = false; p.cmd.lean = p.mem.twDir * 0.7; }
        } else if (p.rng() < dt * 0.04){ p.mem.twitchEnd = now + 0.25; p.mem.twDir = p.rng() < 0.5 ? -1 : 1; }
        if (!p.isChild && p.mem.twitchEnd && now < p.mem.twitchEnd){ p.cmd.hold = false; p.cmd.lean = p.mem.twDir * 0.3; }
      }
    }
  },


  /* ------------------------------------------------------------ Leaf Pile: sweep leaves to the pile, then jump in */
  'leaf-pile': {
    act(ctx, p, now, dt){
      const g = ctx.inst;
      p.mem.now = now;
      if (g.ready){
        p.state = 'on';
        if (!p.mem.jumpAt){ p.mem.jumpAt = now + p.rng() * 0.6; }
        if (now >= p.mem.jumpAt && !p.mem.jumped){ p.mem.jumped = true; p.hop(p.kind.jumpM * (0.7 + 0.6 * p.rng())); }
        const sh = p.J.shY; p.L.goal(p.J.lSh.x - 0.03, sh - 0.05, now); p.R.goal(p.J.rSh.x + 0.03, sh - 0.05, now);
        return;
      }
      p.mem.jumped = false; p.mem.jumpAt = 0;
      /* the leaf I'm after */
      const dirOf = (L) => Math.sign(0.5 - L.x) || 1;
      if (!p.leaf || p.leaf.inPile || p.leaf.air || now > p.mem.leafUntil){
        let best = null, bc = 1e9;
        for (const L of g.leaves){
          if (L.inPile || L.air || L.y < 0.4 || L.x < 0.03 || L.x > 0.97) continue;
          if (Math.abs(L.x - 0.5) < 0.05) continue;
          const startX = L.x - dirOf(L) * 0.09;
          const dwalk = Math.max(0, Math.abs(startX - p.sx) * A - p.armLen * p.k * 0.8);
          let cost = dwalk * 2.2 + Math.abs(L.y - p.J.shY - p.armLen * p.k) * 0.5 + Math.abs(L.x - 0.5) * 0.4;
          for (const q of ctx.world.persons) if (q !== p && q.leaf === L) cost += 0.8;
          if (dwalk > 0.5) continue;
          if (cost < bc){ bc = cost; best = L; }
        }
        p.leaf = best; p.mem.leafUntil = now + 4; p.mem.stroke = null;
      }
      const Lf = p.leaf;
      if (!Lf){ p.state = 'idle'; idleStance(p, now, 0.5 + (p.idx - (ctx.world.persons.length - 1) / 2) * 0.2); return; }
      p.state = 'on';
      const dir = dirOf(Lf), sx0 = Lf.x - dir * 0.10, y0 = clamp(Lf.y, 0.4, 0.92), hand = p.nearestSide(sx0);
      const Hd = hand === 'l' ? p.L : p.R;
      p.other(hand).release(now);
      const needWalk = p.reach(sx0, y0, true, hand).kind === 'walk';
      let st = p.mem.stroke;
      if (!st || st.leaf !== Lf){ st = p.mem.stroke = { leaf: Lf, phase: 'approach', at: now, spd: between(p.rng, 0.65, 0.9) }; }
      p.approach(sx0, y0, now, { hand });
      if (st.phase === 'approach'){
        const d = Math.hypot((sx0 - Hd.x) * A, y0 - Hd.y);
        if (d < 0.05 && now - st.at > 0.1 && !needWalk){ st.phase = 'sweep'; st.at = now; }
        else if (now - st.at > 1.8){ st.at = now; }
      } else if (st.phase === 'sweep'){
        const vmaxH = p.kind.vmax * p.ppm * p.k;
        Hd.vel(dir * vmaxH * st.spd, (y0 - Hd.y) * 4, now);
        if (now - st.at > 0.55 || Math.abs(Hd.x - Lf.x) > 0.12 && Math.sign(Hd.x - Lf.x) === dir){ st.phase = 'back'; st.at = now; }
      } else {
        p.approach(sx0, y0 - 0.03, now, { hand });
        if (now - st.at > 0.35){ st.phase = 'approach'; st.at = now; st.spd = between(p.rng, 0.65, 0.9); }
      }
    }
  },

  /* ------------------------------------------------------------ Stack It High: both hands on a big block, carry it, set it down */
  'stack-it-high': {
    act(ctx, p, now){
      const g = ctx.inst, slot = p.slot, m = p.mem; m.now = now;
      if (slot < 0){ p.state = 'idle'; p.releaseHands(now); return; }
      const gs = (X) => X / A, K = p.kind;
      /* how far each hand can be from the middle of a block: a shoulder's width and most of an arm */
      const maxHalf = K.shw * p.h * p.k + 0.8 * p.armLen * p.k;
      /* (places are the yard's; the view climbs with the tower by `up`) */
      const up = g.yard.up, both = (cx, cy, half) => { p.approach(gs(cx - half), cy + up, now, { hand: 'l' }); p.approach(gs(cx + half), cy + up, now, { hand: 'r' }); };
      const okAt = (cx, cy, half) => p.reach(gs(cx - half), cy + up).kind !== 'no' && p.reach(gs(cx + half), cy + up).kind !== 'no';
      const held = g.blocks.find(b => b.held === slot);
      if (held){
        p.state = 'on';
        const half = Math.min(held.w / 2 + 0.01, maxHalf);
        if (m.heldId !== held.id){ m.heldId = held.id; m.site = null; m.rel = null; m.still = 0; m.since = now; m.alt = false; }
        /* where to put it: on one tower, a little off as children do (looked at again each second until it is there) */
        /* (a place stays chosen while it still works, so the block is not chasing a new one every second) */
        if (m.site && !m.site.any && now > m.site.until && !m.rel){
          const l = g.yard.land(held, m.site.X);
          if (l.stable && okAt(m.site.X, l.bottom - held.h / 2 - 0.04, half)){ m.site.ty = l.bottom - held.h / 2 - 0.04; m.site.until = now + 1; } else m.site = null;
        }
        if (!m.site || (now > m.site.until && !m.rel)){
          let best = null;
          for (const off of [0, 1, -1, 2, -2].map(k => k * 0.05 + (p.rng() - 0.5) * 0.08)){
            const X = Math.min(g.A - held.w / 2 - 0.05, Math.max(held.w / 2 + 0.05, g.A / 2 + off)), l = g.yard.land(held, X);
            if (!l.stable) continue;
            const ty = l.bottom - held.h / 2 - 0.04;
            if (!okAt(X, ty, half)) continue;
            const score = -l.bottom + Math.abs(off) * 0.15 + p.rng() * 0.05;      /* higher is better */
            if (!best || score > best.score) best = { X, ty, score };
          }
          m.site = best ? { ...best, until: now + 1 } : { X: held.X, ty: held.Y, until: now + 1, any: true };
        }
        const s = m.site;
        p.walkTo(gs(s.X));
        const near = Math.hypot(held.X - s.X, held.Y - s.ty) < 0.07;
        m.still = near ? m.still + 1 / 30 : 0;
        if (!m.rel && (m.still > 0.4 || s.any || now - m.since > 8)) m.rel = now;
        if (!m.rel){ both(s.X, s.ty, half); return; }
        /* let go: hands apart if they can get that far, else down below it (the places are fixed when it starts: the block follows the hands) */
        if (m.relAt !== m.rel){
          m.relAt = m.rel; m.relX = held.X; m.relY = held.Y;
          m.wide = Math.min(maxHalf, held.w / 2 + 0.12);
          m.drop = [0.2, 0.14, 0.1, 0.06].map(d => held.Y + held.h / 2 + d).find(v => okAt(held.X, v, half)) || null;
          m.apartOk = 2 * m.wide > held.w + 0.16;
        }
        const t = now - m.rel, first = (m.apartOk && !m.alt) || !m.drop ? 'apart' : 'drop';
        const apart = () => both(m.relX, m.relY, m.wide), down = () => (m.drop ? both(m.relX, m.drop, half) : p.releaseHands(now));
        if (t < 2) (first === 'apart' ? apart : down)();
        else if (t < 4) (first === 'apart' ? down : apart)();
        else { m.rel = null; m.site = { X: held.X, ty: held.Y, until: now + 1, any: true }; m.alt = !m.alt; m.since = now; }
        return;
      }
      /* (what I just put down is left alone for a while: no taking it up again to put it back) */
      if (m.heldId != null){ m.skip = m.skip || {}; m.skip[m.heldId] = now + 30; }
      m.heldId = null; m.site = null; m.rel = null;
      /* a block to take: untouched ones first, then the ones standing alone; not one that would not let me */
      m.skip = m.skip || {};
      let best = null;
      for (const b of g.blocks){
        if (!g.yard.liftable(b) || (m.skip[b.id] || 0) > now || b.supports.length) continue;
        const half = Math.min(b.w / 2 + 0.01, maxHalf);
        if (!okAt(b.X, b.Y, half)) continue;
        const walk = Math.max(0, Math.abs(b.X - p.sx * g.A) - p.armLen * p.k * 0.8);
        if (walk > 1.2) continue;
        const cost = walk * 2 + (b.used ? 3 : 0) + p.rng() * 0.1;
        if (!best || cost < best.cost) best = { b, cost, half };
      }
      if (!best){ p.tgt = null; p.state = 'idle'; m.tgtId = null; idleStance(p, now, 0.5); return; }
      if (m.tgtId !== best.b.id){ m.tgtId = best.b.id; m.tryAt = now; }
      if (now - m.tryAt > 8){ m.skip[best.b.id] = now + 20; m.tgtId = null; }
      p.tgt = best.b; p.state = 'on';
      p.walkTo(gs(best.b.X));
      both(best.b.X, best.b.Y, best.half);
    }
  },

  /* ------------------------------------------------------------ Sky Painter: sweep the blank parts, a place at a time (0093: no tough patches).
     Normal play (the playtest probe, `node tools/playtest.mjs --sky`): about 6 times in 10 both hands scrub side by side (the owner's pitch: scrub with both
     hands), the rest one hand; nobody stands in one place longer than a few seconds. */
  'sky-painter': {
    act(ctx, p, now, dt){
      const g = ctx.inst; p.mem.now = now;
      const [gx, gy] = [48, 27];
      if (g.alive || g.fin){ p.state = 'wait'; p.releaseHands(now); return; }
      if (!p.mem.tgt || now > p.mem.until){
        let best = null, bc = 1e9;
        {
          /* pick an unpainted spot we can get a hand to (near us first), with a little randomness */
          for (let n = 0; n < 40; n++){
            const cx = Math.floor(p.rng() * gx), cy = Math.floor(p.rng() * gy);
            if (g.cells[cy * gx + cx] || g.out[cy * gx + cx]) continue;     /* (the picture is where the paper is: nobody scrubs the cover above everyone's reach) */
            const tx = (cx + 0.5) / gx, ty = (cy + 0.5) / gy, r = p.reach(tx, ty);
            if (r.kind === 'no') continue;
            const walk = Math.max(0, Math.abs(tx - p.sx) * A - p.armLen * p.k * 0.8);
            const cost = walk * 1.5 + (r.kind === 'hop' ? 0.4 : 0) + (r.kind === 'bend' ? 0.25 : 0) + p.rng() * 0.2 + Math.hypot((tx - p.L.x) * A, ty - p.L.y) * 0.2;
            if (walk > 0.7) continue;
            if (cost < bc){ bc = cost; best = { tx, ty }; }
          }
        }
        if (best){ p.mem.tgt = best; p.mem.until = now + between(p.rng, ...SKY.hold); p.mem.ph = 0; p.mem.two = p.rng() < SKY.two; }
        else { p.mem.tgt = null; p.state = 'idle'; p.mem.until = now + 0.5; idleStance(p, now, 0.5); return; }
      }
      const t = p.mem.tgt; if (!t){ p.state = 'idle'; return; }
      p.state = 'on';
      p.mem.ph += dt * (p.isChild ? SKY.rate.child : SKY.rate.adult);
      const wob = Math.sin(p.mem.ph) * SKY.amp[0], wob2 = Math.cos(p.mem.ph * 0.8) * SKY.amp[1];
      if (p.mem.two){
        /* both hands, side by side, scrubbing out of step (a hand-width apart: well within one spot) */
        p.approach(clamp(t.tx - 0.03 + wob, 0.02, 0.98), clamp(t.ty + wob2 * 1.6, 0.02, 0.98), now, { hand: 'l' });
        p.approach(clamp(t.tx + 0.03 - wob * 0.8, 0.02, 0.98), clamp(t.ty - wob2 * 1.3, 0.02, 0.98), now, { hand: 'r' });
      } else {
        const side = p.reach(t.tx, t.ty).side;
        p.approach(clamp(t.tx + wob, 0.02, 0.98), clamp(t.ty + wob2 * 1.6, 0.02, 0.98), now, { hand: side });
        p.other(side).release(now);
      }
    }
  },



  /* ------------------------------------------------------------ Tiny Dash (the playroom, the 3:00 round): run on the spot and meet each thing as Cubo calls it: jump, duck, lean. Treats need no move (run, or
     lean, through them); the train ride's stars come by themselves; the float's stars are leaned for */
  'tiny-dash': {
    act(ctx, p, now, dt){
      const g = ctx.inst, slot = p.slot, m = p.mem; m.now = now;
      if (slot < 0 || slot >= g.players){ p.state = 'idle'; p.releaseHands(now); return; }
      if (m.home == null) m.home = p.sx;
      const zone = g.zone.id, ch = p.isChild;
      p.state = 'on';
      /* what is coming at me (the game's own list: kind, handle, seconds away, the way, the state), nearest first */
      const cue = g.cueFor(slot).filter(c => c.state === 0 || c.handle === 'lean' || c.handle === 'collect');
      const near = (h, a, b) => cue.find(c => c.handle === h && c.dtA > a && c.dtA < b);
      /* skill: a child misses a call now and then (they were looking elsewhere), a grown-up seldom; each call is decided once, with its own timing */
      const dec = (c) => { const key = c.handle + '@' + c.k + '@' + Math.round((g.t + c.dtA) * 10); if (!(key in m.dec)) m.dec[key] = { go: p.rng() < (ch ? 0.9 : 0.97), early: (p.rng() - 0.5) * (ch ? 0.5 : 0.3) }; return m.dec[key]; };
      m.dec = m.dec || {};
      /* running: all the zones but the slide, the two rests (the train, the float) and the finish - a child's legs tire over the round */
      const runZone = ['start', 'rug', 'bridge', 'city', 'bed', 'shelf', 'dash'].includes(zone);
      const go = zone !== 'start' || g.t > 2.2 + p.delay;
      const tired = ch && g.t > 110 && Math.floor(g.t / 9 + p.idx) % 3 === 0;
      if (runZone && go && !(near('duck', -0.7, 0.7) && true)) doMove(p, tired ? 'jog' : 'run', now, dt); else p.releaseHands(now);
      /* the sway of running in place: the shoulders rock over each planted foot */
      if (runZone && go && p.mem.runPh != null) p.cmd.lean = 0.25 * p.amp.lean * Math.sin(p.mem.runPh);
      /* jump: when it is coming, a little before (the body's reaction time and the detector's delay come on top) */
      for (const c of cue){
        if (c.handle !== 'jump' || c.state !== 0) continue;
        const d = dec(c);
        if (!d.go || m.jumped === c.k + Math.round((g.t + c.dtA) * 10)) continue;
        if (c.dtA < p.delay + 0.75 + d.early){ m.jumped = c.k + Math.round((g.t + c.dtA) * 10); p.hop(p.kind.jumpM * (0.8 + 0.3 * p.rng()) * p.amp.jump); }
      }
      /* duck: down for the whole of the window (the bridge: 1 s; the fringe, a slat, the mobile: 0.6 s) */
      const du = near('duck', -0.75, p.delay + 0.75);
      if (du){ const d = dec(du); if (d.go){ p.cmd.crouch = 0.9 * p.amp.squat; p.cmd.hold = false; p.L.goal(p.J.lSh.x - 0.03, p.J.shY + p.armLen * p.k * 0.5, now); p.R.goal(p.J.rSh.x + 0.03, p.J.shY + p.armLen * p.k * 0.5, now); } }
      /* lean: the way it says, held until it has passed (a tower), or toward the star line (the train) */
      const ic = cue.find(c => c.handle === 'lean' && c.dtA > -0.4 && c.dtA < p.delay + 1.0);
      if (ic){ const d = dec(ic); if (d.go) p.cmd.lean = ic.dir * 0.9 * p.amp.lean; }
      /* the float's stars (a line to the left or the right): lean toward them; the train's come into the lane by themselves */
      const st = cue.find(c => c.handle === 'collect' && c.off && c.dtA > -1.5 && c.dtA < p.delay + 1.3);
      if (st) { const d = dec(st); if (d.go) p.cmd.lean = st.off * 0.9 * p.amp.lean; }
      /* treats in block city a step to the side: lean into them (when no tower asks for a lean) */
      const tr = !ic && cue.find(c => c.handle === 'treat' && c.off && c.dtA > -0.3 && c.dtA < p.delay + 0.9);
      if (tr){ const d = dec(tr); if (d.go) p.cmd.lean = tr.off * 0.9 * p.amp.lean; }
      /* the toy box: arms up and a hop for joy */
      if (zone === 'finish' && g.t - g.zone.t0 > 2.8){ doMove(p, 'reach', now, dt); }
    }
  },
  /* ------------------------------------------------------------ Ninja Course (0265): jump the logs, duck the bars, both arms up for the vines, faster and faster. Each call is decided once: a child
     misses one in ten, a grown-up seldom, each a little early or late */
  'ninja-course': {
    act(ctx, p, now, dt){
      const g = ctx.inst, slot = p.slot, m = p.mem; m.now = now;
      if (slot < 0 || slot >= g.players){ p.state = 'idle'; p.releaseHands(now); return; }
      p.state = 'on'; if (m.round !== g){ m.round = g; m.dec = new Map(); }        /* (the practice round has the same trail: decided afresh) */
      const ch = p.isChild, cue = g.cueFor(slot).filter(c => c.dtA > -0.3 && c.x - g.R[slot].at < 2.6);      /* (2.6 u: the edge of the screen) */
      const dec = (c) => { if (!m.dec.has(c.x)) m.dec.set(c.x, { go: p.rng() < (ch ? 0.9 : 0.97), off: (p.rng() - 0.5) * (ch ? 0.3 : 0.2) }); return m.dec.get(c.x); };
      /* (seen coming, so each move is meant early enough for the body's own delay) */
      const next = (move, a) => cue.find(c => c.move === move && c.dtA < a + dec(c).off && dec(c).go);
      const j = next('jump', p.delay + 0.45), du = next('duck', p.delay + 0.6), up = next('reach', p.delay + 0.9);
      if (j && !dec(j).done){ dec(j).done = true; p.hop(p.kind.jumpM * (0.8 + 0.3 * p.rng()) * p.amp.jump); }
      p.cmd.hold = false;
      if (du) p.cmd.crouch = 0.9 * p.amp.squat;
      if (up){ const y = p.J.topY - p.armLen * p.k * 0.45; p.L.goal(p.J.lSh.x - 0.015, y, now); p.R.goal(p.J.rSh.x + 0.015, y, now); } else p.releaseHands(now);
    }
  },
  /* ------------------------------------------------------------ Keep It Up: get under the ball */
  'keep-it-up': {
    act(ctx, p, now, dt){
      const g = ctx.inst; p.mem.now = now;
      /* the ball I'm after: the one nearest to where I stand that is coming down (or will be) */
      /* (anyone can bat any ball, whenever: there is no waiting for someone else, so every ball is one to go for) */
      let best = null, bc = 1e9;
      for (const b of g.balls){
        if (b.gone || b.fade || b.arrive) continue;
        const sy = p.restShY() + p.armLen * p.k * 0.2;           /* the height I like to hit it at: about chest high */
        /* when will it be at that height going down? a ball that never gets that high (a low bounce) is met lower down, bending for it */
        const gr = b.gr || 0.5;
        let yHit = clamp(sy, 0.3, 0.8), disc = b.vy * b.vy + 2 * gr * (yHit - b.y);
        for (let k = 0; disc < 0 && k < 8; k++){ yHit = Math.min(0.88, yHit + 0.06); disc = b.vy * b.vy + 2 * gr * (yHit - b.y); }
        if (disc < 0) continue;
        const tt = (-b.vy + Math.sqrt(disc)) / gr;
        const x = clamp(b.x + b.vx * tt * 0.8, 0.05, 0.95);
        const walkNeed = Math.max(0, Math.abs(x - p.sx) * A - p.armLen * p.k * 0.9);
        const walkT = walkNeed / (p.kind.walk * p.ppm);
        const handT = 0.25;
        if (walkT > tt + 0.3) continue;
        let cost = Math.abs(x - p.sx) * 2 + tt * 0.3;
        for (const q of ctx.world.persons) if (q !== p && !q.lapse && q.tgt === b && Math.abs(q.sx - x) < Math.abs(p.sx - x) - 0.03) cost += 1.5;
        if (cost < bc){ bc = cost; best = { b, x, tt, yHit }; }
      }
      if (!best){ p.tgt = null; p.state = 'idle'; idleStance(p, now, null); return; }
      p.tgt = best.b; p.state = 'on';
      const side = best.x < p.sx ? 'l' : 'r';
      const r = p.reach(best.x, best.yHit);
      if (r.kind === 'walk') p.walkTo(best.x);
      p.approach(best.x, best.yHit - 0.02, now, { hand: r.side, allowHop: false });
      p.other(r.side).release(now);
    }
  },

  /* ------------------------------------------------------------ River Row: paddle side to side, both hands together, the hands' middle swinging across the body */

  /* ------------------------------------------------------------ White Water (all rapids): the team paddles one raft, each their own oar, and they all lean toward the next gem or boinkable (the crocodile too), clear of rocks and logs */
  'white-water': {
    act(ctx, p, now, dt){
      const g = ctx.inst; p.mem.now = now; p.state = 'on'; p.cmd.hold = false;
      const keen = (p.isChild ? 1.1 : 0.85) * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(now * 0.4 + p.idx * 2.3)));
      p.mem.padPh = (p.mem.padPh || p.idx * 0.9) + dt * keen * (p.isChild ? 1.0 : 0.75) * 2 * Math.PI / 1.3;
      const x = Math.sin(p.mem.padPh), reach = p.armLen * p.k * (0.5 + 0.35 * keen) / A, cx = (p.J.lSh.x + p.J.rSh.x) / 2;
      const gy = p.J.shY + p.armLen * p.k * (0.45 + 0.25 * Math.cos(p.mem.padPh));
      p.L.goal(cx + x * reach - 0.02, gy, now); p.R.goal(cx + x * reach + 0.02, gy, now);
      /* the lean: toward where the next treasure is (a child a little keener than a grown-up, each a little late and a little off) */
      const aim = g && typeof g.aim === 'function' ? g.aim() : 0.5, err = (aim - g.x) / 0.1, mine = Math.max(-1, Math.min(1, err));
      p.mem.leanNow = (p.mem.leanNow || 0) + (mine - (p.mem.leanNow || 0)) * Math.min(1, dt * (p.isChild ? 3 : 2.2));
      p.cmd.lean = p.mem.leanNow * 0.9 * p.amp.lean;
      if (ctx.cue) p.cmd.lean = ctx.cue === 'lean' ? Math.sin(now * 1.8) * 0.9 * p.amp.lean : 0;      /* (the loading screen shows the paddling first, and then the lean) */
    }
  },

  /* ------------------------------------------------------------ Glow Beats (the fly-in design, 2026-12-09): ONE shared set of pads on eight fixed screen spots; each person's hands go to the pads of the next move and reach them on the beat
     (a human's timing: a reaction time and a wobble of its own for each pad). A two-handed move: the left (or upper) pad for the left hand, the other for the right. A pad on the far side of the person: lean toward it and
     step (approach). A double snake hold: each hand goes to its head on its beat and stays on it until the hold ends. */
  'glow-beats': {
    act(ctx, p, now, dt){
      const LEADK = 0.12, g = ctx.inst, seat = p.slot >= 0 ? p.slot : p.idx; p.mem.now = now; p.state = 'on'; p.cmd.hold = false;
      const mine = g.padsFor(seat).filter(pad => pad.hold || !pad.by.has(seat)).sort((a, b) => a.beatT - b.beatT), jit = p.mem.jit || (p.mem.jit = new Map());
      const cx = (p.J.lSh.x + p.J.rSh.x) / 2, want = { l: null, r: null }, groups = new Map();
      const leadOf = (pad) => { if (!jit.has(pad)) jit.set(pad, (p.rng() - 0.5) * (p.isChild ? 0.34 : 0.2) + (p.isChild ? 0.05 : 0)); return p.delay + LEADK + jit.get(pad); };
      /* a hold that is due (or being held): one hand stays on its head until its end */
      const holdSides = new Set();
      for (const pad of mine) if (pad.hold && g.t >= pad.beatT - leadOf(pad)){ let sd = pad.x < cx ? 'l' : 'r'; if (holdSides.has(sd)) sd = sd === 'l' ? 'r' : 'l'; if (!holdSides.has(sd)){ holdSides.add(sd); want[sd] = pad; } }
      for (const pad of mine){ if (pad.hold) continue; const k = pad.ev.beat; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(pad); }
      for (const list of groups.values()){
        list.sort((a, b) => a.x - b.x || a.y - b.y);
        const sides = list.length > 1 ? ['l', 'r'] : [list[0].x < cx ? 'l' : 'r'];
        list.forEach((pad, j) => { let sd = sides[Math.min(j, sides.length - 1)]; if (holdSides.has(sd)) sd = sd === 'l' ? 'r' : 'l'; if (!want[sd] && !holdSides.has(sd)) want[sd] = pad; });
      }
      let busy = 0, lean = 0;
      for (const side of ['l', 'r']){
        const Hd = side === 'l' ? p.L : p.R, cand = want[side];
        if (!cand){ Hd.release(now); continue; }
        if (g.t >= cand.beatT - leadOf(cand)){
          if (Math.abs(cand.x - cx) > p.armLen * p.k * 1.1 / A) lean = Math.sign(cand.x - cx);
          p.approach(cand.x, cand.y, now, { hand: side });          /* (a bend or a squat for the low spots, a hop for the high ones, a step or a lean for the far ones; the game's own clock: the pads' times are in it) */
          busy++;
        } else Hd.release(now);
      }
      p.cmd.lean = lean * 0.9 * p.amp.lean;
      if (!busy) p.state = 'idle';
    }
  },

  /* ------------------------------------------------------------ Big Swing: hold the bat by the back shoulder, and as your ball comes in swing the hands across the body (a human's timing:
     a reaction time and a wobble of its own for each ball; a child sometimes swings far too early or not at all) */
  'big-swing': {
    act(ctx, p, now, dt){
      const g = ctx.inst, seat = p.slot >= 0 ? p.slot : p.idx; p.mem.now = now; p.state = 'on'; p.cmd.hold = false;
      const b = g && typeof g.nextBall === 'function' ? g.nextBall(seat) : null, jit = p.mem.jit || (p.mem.jit = new Map());
      if (b && !jit.has(b)) jit.set(b, (p.rng() - 0.5) * (p.isChild ? 0.7 : 0.35) + (p.isChild && p.rng() < 0.12 ? 2 : 0));
      const cx = (p.J.lSh.x + p.J.rSh.x) / 2, reach = p.armLen * p.k * 0.75 / A, gy = p.J.shY + p.armLen * p.k * 0.45;
      const swingAt = b ? b.tA - p.delay - 0.15 + jit.get(b) : Infinity;
      const side = b && g.t >= swingAt && g.t < swingAt + 0.6 ? -1 : 1;
      p.L.goal(cx + side * reach - 0.02, gy, now); p.R.goal(cx + side * reach + 0.02, gy, now);
      if (!b) p.state = 'idle';
    }
  },

  /* ------------------------------------------------------------ Treasure Trail: at a fork each person picks a way (most follow the gold clue, some don't) and leans to it, or steps toward its door and jumps;
     on the trail between forks they do the trail's move with Pebble (hop, duck, reach, run) */
  'pips-way-home': {
    act(ctx, p, now, dt){
      const g = ctx.inst; p.mem.now = now; p.cmd.hold = false;
      const ask = g && typeof g.asks === 'function' ? g.asks() : null, m = p.mem.tt || (p.mem.tt = { key: '', way: -1, home: null, at: 0 });
      if (!ask){
        m.key = ''; p.cmd.lean = (p.mem.leanNow || 0) * 0.5; p.mem.leanNow = p.cmd.lean;
        /* on the trail between places: do the trail's move with the friend - jump the cracks, duck the icicles, reach for the fish, run (waddle), lean round the snowmen
           (most children each time, a grown-up now and then) */
        const mv = g && typeof g.moveSoon === 'function' ? g.moveSoon() : (g && typeof g.hopSoon === 'function' && g.hopSoon() ? 'hop' : null);
        const was = m.mv; m.lastMv = was; m.mv = mv;
        if (mv){
          /* (joining in is decided afresh for each thing on the trail: a child most times, a grown-up about half) */
          if (m.lastMv !== mv) m.hops = p.rng() < (p.isChild ? 0.85 : 0.55);
          if (m.hops){
            p.state = 'on';
            /* (one hop per thing on the trail: a new hop each time the game starts asking again; doMove's own rhythm would skip every other one) */
            if (mv === 'hop'){ if (m.lastMv !== 'hop') p.hop(p.kind.jumpM * (0.8 + 0.4 * p.rng()) * p.amp.jump); p.L.goal(p.J.lSh.x - 0.03, p.J.shY + p.armLen * p.k * 0.5, now); p.R.goal(p.J.rSh.x + 0.03, p.J.shY + p.armLen * p.k * 0.5, now); }
            else if (mv === 'duck'){ p.cmd.crouch = 0.9 * p.amp.squat; p.L.goal(p.J.lSh.x - 0.03, p.J.shY + p.armLen * p.k * 0.5, now); p.R.goal(p.J.rSh.x + 0.03, p.J.shY + p.armLen * p.k * 0.5, now); }
            else if (mv === 'reach') doMove(p, 'armsup', now, dt);
            else if (mv === 'lean-left' || mv === 'lean-right'){ const d = mv === 'lean-left' ? -1 : 1; p.mem.leanNow = (p.mem.leanNow || 0) + (d * 0.85 - (p.mem.leanNow || 0)) * Math.min(1, dt * 4); p.cmd.lean = p.mem.leanNow * p.amp.lean; p.releaseHands(now); }
            else doMove(p, 'run', now, dt);
            return;
          }
        }
        idleStance(p, now, null); p.state = 'idle'; return;
      }
      m.mv = null; const key = g.choices + ':' + ask.node;
      if (m.key !== key){ m.key = key; m.home = p.sx; m.at = g.t + p.delay + (p.isChild ? 0.6 : 0.3) + p.rng() * 0.8; const open = (ask.open || [true, true, true]).slice(0, ask.ways).map((o, i) => o ? i : -1).filter(i => i >= 0); m.way = open[Math.floor(p.rng() * open.length) % open.length]; }
      if (g.t < m.at){ idleStance(p, now, null); return; }
      const d = ask.ways === 3 ? m.way - 1 : m.way ? 1 : -1; p.state = 'on';
      if (ask.move === 'lean'){ p.mem.leanNow = (p.mem.leanNow || 0) + (d * 0.85 - (p.mem.leanNow || 0)) * Math.min(1, dt * (p.isChild ? 3.5 : 2.5)); p.cmd.lean = p.mem.leanNow * p.amp.lean; p.releaseHands(now); }
      else if (ask.ways === 3){ const to = 0.5 + d * 0.3; p.cmd.lean = 0; p.walkTo(to); if (Math.abs(p.sx - to) < 0.04) doMove(p, 'jump', now, dt); else p.releaseHands(now); }
      else { p.cmd.lean = 0; p.walkTo(m.home + d * 0.09); if (Math.abs(p.sx - (m.home + d * 0.09)) < 0.03) doMove(p, 'jump', now, dt); else p.releaseHands(now); }
    }
  },

  /* ------------------------------------------------------------ Apple Catch: each child leans toward their own next falling apple (a basket each, in their own lane); a child a little keener than a grown-up, each a little late */
  /* ------------------------------------------------------------ Garden Grow: wave both arms over the head to make rain, reach up tall in the reach window, sway side
     to side in the lean window (a child notices a card a second late), and now and then a child rests their arms for a few seconds */
  'garden-grow': {
    act(ctx, p, now, dt){
      const g = ctx.inst, m = p.mem, card = g.needs(), late = p.isChild ? 1 : 0.6;
      p.state = 'on'; p.cmd.hold = false; p.cmd.lean = 0;
      if (card !== m.card){ m.card = card; m.cardAt = now; }
      const fresh = now - (m.cardAt || 0) < late;
      const want = fresh ? (m.was || 'wave') : (card || 'wave');
      if (!fresh) m.was = want;
      if (m.restUntil && now < m.restUntil){ idleStance(p, now, null); return; }
      if (p.isChild && p.rng() < dt * 0.04) m.restUntil = now + between(p.rng, 1.5, 3.5);
      if (want === 'reach'){ doMove(p, 'reach', now, dt); return; }
      if (want === 'lean'){ idleStance(p, now, null); p.cmd.lean = Math.sin(now * 2.4 + p.idx) * 0.9 * p.amp.lean; return; }
      m.dt = (m.dt || 0) + dt * (p.isChild ? 1.2 : 1);
      const t = m.dt, sh = p.J.shY, R = p.armLen * p.k;
      p.L.goal(p.J.lSh.x - 0.04 + Math.sin(t * 5) * 0.07, sh - R * 0.7 + Math.cos(t * 5) * R * 0.15, now);
      p.R.goal(p.J.rSh.x + 0.04 + Math.sin(t * 5 + 0.6) * 0.07, sh - R * 0.7 + Math.sin(t * 5) * R * 0.15, now);
    }
  },

  /* ------------------------------------------------------------ Sandcastle Guard: a new thing to do every few seconds. A family's FIRST tries (GUARD.skill 'first'): mostly digging, some rolling,
     wiggling when the card shows it, gazing about, and a crab on the turret noticed late or not at all. 'practised': shakes a crab off at once (a friend's after 3 s), digs while the beach near the castle is clear, else rolls */
  'sandcastle-guard': {
    act(ctx, p, now, dt){
      const g = ctx.inst, seat = p.slot >= 0 ? p.slot : p.idx, tw = g.turretOf(seat), m = p.mem, r = p.rng, first = GUARD.skill === 'first'; m.now = now; p.cmd.hold = false; p.state = 'on';
      if (!tw){ p.releaseHands(now); return; }
      const sat = g.sitters(tw)[0] || g.sitters(g.gate)[0] || (first ? null : g.crabs.find(c => c.mood === 'sit' && c.age > 3));
      if (sat !== m.sat){ m.sat = sat; m.seeAt = sat && r() < (first ? 0.75 : 1) ? now + (first ? between(r, 1.5, 5) : between(r, 0.4, 1.2)) : null; }
      if (ctx.cue) m.want = { squat: 'dig', roll: 'crank', wiggle: 'wiggle' }[ctx.cue];      /* (the loading screen's preview shows the move being named) */
      else if (sat && m.seeAt != null && now >= m.seeAt) m.want = 'wiggle';
      else if (!m.want || now >= (m.until || 0)){
        m.until = now + between(r, 3, 6);
        const near = g.crabs.filter(c => c.mood === 'walk' && c.y > 0.35 && c.to === tw), k = r(), card = g.needs(seat);
        m.want = !first ? (tw.level < 10 && near.length < 2 ? 'dig' : near.length ? 'crank' : 'dig')
          : card && k < 0.6 ? { squat: 'dig', roll: 'crank', wiggle: 'wiggle' }[card] : k < 0.45 ? 'dig' : k < 0.7 ? 'crank' : k < 0.76 ? 'wiggle' : 'rest';
      }
      if (m.want === 'dig'){
        const T = GUARD.skill === 'keen' ? 1.5 : p.isChild ? 2.2 : 2.8, u = ((m.digPh = (m.digPh || 0) + dt) % T) / T, low = u < 0.45, y = low ? p.J.shY + p.armLen * p.k * 0.7 : p.J.topY - p.armLen * p.k * 0.4;
        p.cmd.crouch = low ? 0.85 * p.amp.squat : 0; p.L.goal(p.J.lSh.x - 0.02, y, now); p.R.goal(p.J.rSh.x + 0.02, y, now); return;
      }
      p.cmd.crouch = 0;
      if (m.want === 'rest') p.releaseHands(now); else doMove(p, m.want, now, dt);
    }
  },

  /* ------------------------------------------------------------ Bop the Bears (id hedgehog-hollow): reach out and bop the bears that are up (a child goes for the nearest
     one it can reach, and leaves one that somebody nearer is already going for) */
  'hedgehog-hollow': {
    act(ctx, p, now){
      const g = ctx.inst; p.mem.now = now;
      const seat = p.slot >= 0 ? p.slot : p.idx;
      const cands = [];
      for (const t of (g.targets ? g.targets() : [])){
        if (t.bear.hitBy && t.bear.hitBy.has(seat)) continue;
        /* a hand only has to get to the edge of the face nearest the shoulders (the bop reaches t.r round it) */
        const dy = p.J.shY - t.y, aimY = t.y + Math.sign(dy) * Math.min(Math.abs(dy), t.r * 0.6);
        const r = p.reach(t.x, aimY);
        if (r.kind === 'no') continue;
        if (r.kind === 'walk' && Math.abs(t.x - p.sx) > 0.3) continue;
        const handD = Math.hypot((t.x - (r.side === 'l' ? p.L.x : p.R.x)) * A, aimY - (r.side === 'l' ? p.L.y : p.R.y));
        let cost = handD + (r.kind === 'walk' ? Math.abs(t.x - p.sx) : 0) + (r.kind === 'hop' ? 0.5 : r.kind === 'bend' ? 0.2 : 0) - (t.gold ? 0.3 : 0);
        for (const q of ctx.world.persons) if (q !== p && !q.lapse && q.tgt === t.bear && Math.abs(q.sx - t.x) < Math.abs(p.sx - t.x)) cost += 0.8;
        cands.push({ t, r, cost, aimY });
      }
      cands.sort((a, b) => a.cost - b.cost);
      const pick = cands[0];
      if (!pick){ p.tgt = null; p.state = 'idle'; idleStance(p, now, 0.5 + (p.idx - (ctx.world.persons.length - 1) / 2) * 0.2); return; }
      p.tgt = pick.t.bear; p.state = 'on';
      const side = pick.r.side;
      p.approach(pick.t.x, pick.aimY, now, { hand: side });
      p.other(side).goal(p.shoulderOf(side === 'l' ? 'r' : 'l').x, p.J.shY + p.armLen * p.k * 0.5, now);
    }
  },

  'apple-catch': {
    act(ctx, p, now, dt){
      const g = ctx.inst, seat = p.slot >= 0 ? p.slot : p.idx; p.mem.now = now; p.state = 'on'; p.cmd.hold = false;
      idleStance(p, now, null);
      /* the lean sets WHERE the basket is in the lane: lean as far as the basket must be from the lane's middle (a little extra, as a child would) */
      const ok = g && typeof g.aim === 'function' && g.holders().includes(seat);
      const aim = ok ? g.aim(seat) : 0.5, b = ok ? g.basket(seat) : { lo: 0.2, hi: 0.8 }, mid = (b.lo + b.hi) / 2;
      const mine = ok ? Math.max(-1, Math.min(1, (aim - mid) / ((b.hi - b.lo) / 2) * 1.1)) : 0;
      p.mem.leanNow = (p.mem.leanNow || 0) + (mine - (p.mem.leanNow || 0)) * Math.min(1, dt * (p.isChild ? 3.5 : 2.5));
      p.cmd.lean = p.mem.leanNow * 0.9 * p.amp.lean;
    }
  },

  /* ------------------------------------------------------------ Cosmic Cubo (a Scroll game): step under the next thing coming down, step aside from a grey drop
     now and then, and reach up with both arms when the Rainbow Burst is ready (a child notices a second or two late). Each body stays near where it stood: a child
     in a living room steps about, it does not run across the room */
  /* (the rig's cmd.lean is the body's own lean; on the mirrored picture that is the other way) */
  'paint-plane': {
    act(ctx, p, now, dt){
      const g = ctx.inst, seat = p.slot, m = p.mem; m.now = now; p.cmd.lean = 0;
      if (seat < 0 || seat >= g.players){ idleStance(p, now, null); return; }
      p.state = 'on';
      /* lean to steer: lean toward the next thing to paint (or away from a grey drop), upright when under it */
      if (m.next == null || now >= m.next){
        m.next = now + (p.isChild ? 0.55 : 0.4) + p.rng() * 0.35;
        let x = g.aimFor(seat);
        const d = g.dropNear(seat);
        if (d && p.rng() < (p.isChild ? 0.45 : 0.8)) x = g.pods[seat].x + (d.x <= g.pods[seat].x ? 0.12 : -0.12);
        const th = g.thingNear ? g.thingNear(seat) : null;
        if (th && p.rng() < (p.isChild ? 0.6 : 0.85)) x = g.pods[seat].x + (th.x <= g.pods[seat].x ? 0.15 : -0.15);
        m.goal = x;
      }
      const err = (m.goal ?? g.pods[seat].x) - g.pods[seat].x;
      const want = Math.abs(err) < 0.015 ? 0 : clamp(err * 12, -1, 1) * 0.9 * LEAN_SIGN;
      m.leanNow = (m.leanNow || 0) + (want - (m.leanNow || 0)) * Math.min(1, dt * (p.isChild ? 3 : 5));
      p.cmd.lean = m.leanNow * p.amp.lean;
      if (g.superReady(seat)){ if (m.readyAt == null) m.readyAt = now + (p.isChild ? 1.2 : 0.7) + p.rng() * 1.2; }
      else m.readyAt = null;
      if (m.readyAt != null && now >= m.readyAt) doMove(p, 'reach', now, dt); else p.releaseHands(now);
    }
  },

  /* ------------------------------------------------------------ Pterry Flight: wings out, tilt to steer */
  'ptero-flight': {
    act(ctx, p, now, dt){
      const g = ctx.inst; p.state = 'on';
      const sh = p.J.shY, R = p.armLen * p.k;
      /* where is the wonder, relative to my heading? */
      let bank = 0, pitch = 0;
      let near = null, bd = 1e9;
      for (const w of g.wonders){ if (w.got) continue; const d = Math.hypot(w.x - g.x, w.z - g.z); if (d < bd){ bd = d; near = w; } }
      if (near){
        const ang = Math.atan2(near.x - g.x, near.z - g.z) - g.head, a = Math.atan2(Math.sin(ang), Math.cos(ang));
        bank = clamp(a * 1.6, -1, 1);
      } else bank = Math.sin(now * 0.4 + p.idx) * 0.3;
      /* about level: climb if low, dive if high */
      pitch = clamp((2.8 - g.alt) * 0.5, -0.7, 0.7);
      /* (the loading screen names each move: straight, tipping, and up and down) */
      if (ctx.cue) [bank, pitch, p.mem.bank] = [0, ctx.cue === 'flap' ? Math.sin(now * 4) : 0, ctx.cue === 'tip' ? clamp(Math.sin(now * 2.1) * 3, -1, 1) : 0];
      p.mem.bank = (p.mem.bank ?? 0) + (bank - (p.mem.bank ?? 0)) * Math.min(1, dt * 2);
      /* arms spread: the wrist heights make the bank and pitch (steerOf: bank = (right y - left y) / scale / 0.5) */
      const s = p.torso() * 2.4, my = sh - pitch * s * 0.5 * 0.9, dy = p.mem.bank * s * 0.5;
      const lx = p.J.lSh.x - R * 0.97 / A, rx = p.J.rSh.x + R * 0.97 / A;
      const lyT = my - dy / 2, ryT = my + dy / 2;
      p.L.goal(lx, clamp(lyT, sh - R * 0.98, sh + R * 0.98), now); p.R.goal(rx, clamp(ryT, sh - R * 0.98, sh + R * 0.98), now);
    }
  },

  /* ------------------------------------------------------------ Save the Harvest: whatever the wheel says, do that move */
  'save-the-harvest': {
    act(ctx, p, now, dt){
      const g = ctx.inst;
      if (g.phase !== 'move'){ p.state = 'wait'; p.mem.armed = true; p.releaseHands(now); return; }
      if (p.mem.armed !== false){ p.mem.armed = false; p.mem.startAt = now + 0.2 + p.rng() * 0.4; p.mem.movePh = 0; }
      if (now < p.mem.startAt){ p.state = 'wait'; p.releaseHands(now); return; }
      p.state = 'on';
      let move = { apple: 'reach', pear: 'jump', berry: 'squat', raven: 'flap' }[g.kind];
      if (g.kind === 'pear' && g.reachOk) move = 'reach';       /* the words say "Hop or reach up high!": a person who can't hop reaches */
      doMove(p, move, now, dt);
    }
  },

  /* ------------------------------------------------------------ Lost Alien Ship: in the wires room each body reaches for the plugs by its own hands (the left one with the left hand), a little late;
     in the fuel room and the finale they hop every so often (children keener); in the antenna room everyone leans toward home, each a little late and a little off. */
  'lost-alien-ship': {
    act(ctx, p, now, dt){
      const g = ctx.inst, seat = p.slot >= 0 ? p.slot : p.idx, a = g.asks(); p.mem.now = now; p.state = 'on'; p.cmd.hold = false;
      if (a.room === 'wires'){
        p.cmd.lean = 0;
        const mine = a.plugs.filter(q => q.owner === seat);
        if (!mine.length){ p.releaseHands(now); p.state = 'idle'; return; }
        if (p.mem.seenAt == null || p.mem.set !== g.set){ p.mem.set = g.set; p.mem.seenAt = now + p.delay + (p.isChild ? 0.6 : 0.3) + p.rng() * 0.6; }
        if (now < p.mem.seenAt){ p.releaseHands(now); return; }
        /* (a plug's x, y are where this body's own hand goes for its character's hand to touch it; side: which of the character's hands) */
        const q = mine[0], side = q.side != null ? (q.side < 0 ? 'l' : 'r') : q.x < p.sx ? 'l' : 'r';
        p.approach(q.x, q.y, now, { hand: side });
        if (mine[1]){ const q2 = mine[1], s2 = q2.side != null ? (q2.side < 0 ? 'l' : 'r') : q2.x < p.sx ? 'l' : 'r'; if (s2 !== side) p.approach(q2.x, q2.y, now, { hand: s2 }); }
        return;
      }
      if (a.room === 'antenna'){
        p.releaseHands(now);
        const err = Math.max(-1, Math.min(1, (a.home - a.aim) / 0.25 + Math.sign(a.home) * 0.6));
        p.mem.leanNow = (p.mem.leanNow || 0) + (err - (p.mem.leanNow || 0)) * Math.min(1, dt * (p.isChild ? 2.5 : 2));
        p.cmd.lean = p.mem.leanNow * 0.95 * p.amp.lean;
        return;
      }
      p.cmd.lean = 0;
      const every = p.isChild ? 0.8 : 1.1;
      if (now >= (p.mem.hopAt || 0)){ p.mem.hopAt = now + every * (0.8 + 0.5 * p.rng()); p.hop(p.kind.jumpM * (0.8 + 0.4 * p.rng()) * p.amp.jump); }
      p.L.goal(p.J.lSh.x - 0.03, p.J.shY + p.armLen * p.k * 0.5, now); p.R.goal(p.J.rSh.x + 0.03, p.J.shY + p.armLen * p.k * 0.5, now);
    }
  },

  /* ------------------------------------------------------------ Snowman Rescue: when it is time to roll, the child whose turn it is hops (the others sometimes hop too, children keener);
     when it is time to choose, the child whose turn it is leans toward the way with the part the snowman needs (a child picks the other way now and then); when the cloud comes,
     everyone waves both hands high, side to side (children faster). Each a little late. */
  'snowman-rescue': {
    act(ctx, p, now, dt){
      const g = ctx.inst, seat = p.slot >= 0 ? p.slot : p.idx, a = g.asks(); p.mem.now = now; p.state = 'on'; p.cmd.hold = false;
      const mine = a.active === seat;
      if (p.mem.phase !== a.phase || p.mem.turn !== g.turn){ p.mem.phase = a.phase; p.mem.turn = g.turn; p.mem.at = now + p.delay + (p.isChild ? 0.5 : 0.3) + p.rng() * 0.8; p.mem.wrong = p.rng() < (p.isChild ? 0.2 : 0.1); p.mem.hopped = false; }
      const ready = now >= p.mem.at;
      if (a.phase === 'wave'){
        const f = p.isChild ? 2.6 : 2.0, sw = Math.sin(now * f * Math.PI * 2 + p.idx) * 0.07;
        if (ready){ p.L.goal(p.J.lSh.x - 0.04 + sw, p.J.shY - p.armLen * p.k * 0.55, now); p.R.goal(p.J.rSh.x + 0.04 + sw, p.J.shY - p.armLen * p.k * 0.55, now); }
        p.cmd.lean = 0; return;
      }
      p.L.goal(p.J.lSh.x - 0.03, p.J.shY + p.armLen * p.k * 0.9, now); p.R.goal(p.J.rSh.x + 0.03, p.J.shY + p.armLen * p.k * 0.9, now);
      if (a.phase === 'roll'){ p.cmd.lean = 0; if (ready && !p.mem.hopped && (mine || p.rng() < (p.isChild ? 0.02 : 0.005))){ p.mem.hopped = true; p.hop(p.kind.jumpM * (0.8 + 0.4 * p.rng()) * p.amp.jump); } return; }
      if (a.phase === 'choose' && mine && ready){
        const want = (p.mem.wrong ? -1 : 1) * a.side;
        p.mem.leanNow = (p.mem.leanNow || 0) + (want - (p.mem.leanNow || 0)) * Math.min(1, dt * (p.isChild ? 3 : 2.5));
        p.cmd.lean = p.mem.leanNow * 0.95 * p.amp.lean; return;
      }
      p.mem.leanNow = (p.mem.leanNow || 0) * Math.max(0, 1 - dt * 4); p.cmd.lean = p.mem.leanNow * p.amp.lean;
      if (!mine) p.state = 'idle';
    }
  },

  /* ------------------------------------------------------------ Tumble Town (3D, no timer): crank your arms at the winch, run on the spot, raise both arms when it asks, whoever is up
     (a child notices a moment late), when it is your shot lean to curve the ball in the flight (a way picked each shot, a little late, then held), and hop now and then in the crash to rumble the town.
     Everybody rests while Cubo walks between the stations */
  'tumble-town': {
    act(ctx, p, now, dt){
      const g = ctx.inst, seat = p.slot >= 0 ? p.slot : p.idx, m = p.mem; m.now = now; p.cmd.hold = false; p.cmd.lean = 0;
      if (!g.shot || (g.upSeat() !== seat && g.phase() === 'fly')){ p.state = 'idle'; p.releaseHands(now); return; }      /* (everybody winds and jumps; only the one who is up steers) */
      p.state = 'on';
      const ph = g.phase(), sk = g.shot.k;
      if (m.ttShot !== sk){ m.ttShot = sk; m.upAt = null; m.leanTo = (p.rng() < 0.5 ? -1 : 1) * (0.5 + 0.5 * p.rng()); m.leanAt = null; m.jumpAt = null; m.crankPh = p.isChild ? 0.35 : 0.45; p.mem.movePh = m.crankPh; }
      if (ph === 'crank') doMove(p, 'crank', now, dt);
      else if (ph === 'run') doMove(p, 'run', now, dt);
      else if (ph === 'arms'){
        if (m.upAt == null) m.upAt = now + p.delay + (p.isChild ? 0.45 : 0.25) + p.rng() * 0.4;
        if (now >= m.upAt) doMove(p, 'armsup', now, dt); else p.releaseHands(now);
      } else if (ph === 'fling') doMove(p, 'armsup', now, dt);
      else if (ph === 'fly'){
        p.releaseHands(now);
        if (m.leanAt == null) m.leanAt = now + p.delay + 0.6 + p.rng() * 1.5;
        /* aims: leans to bring the ring back to the middle (it drifts off on its own), a little late and not always perfectly (leanTo's size is how hard this child leans) */
        const ring = g.shot && g.shot.flight ? g.shot.flight.ring.x : 0, want = ring > 0.9 ? Math.abs(m.leanTo) : ring < -0.9 ? -Math.abs(m.leanTo) : 0;
        m.leanNow = (m.leanNow || 0) + ((now >= m.leanAt ? want : 0) - (m.leanNow || 0)) * Math.min(1, dt * 2.5);
        p.cmd.lean = m.leanNow * 0.9 * p.amp.lean;
      } else if (ph === 'crash' || ph === 'settled'){
        /* a hop every few seconds: it rumbles the town near the front of the chain */
        p.releaseHands(now); if (m.jumpAt == null) m.jumpAt = now + 2 + p.rng() * 2;
        if (now >= m.jumpAt){ m.jumpAt = now + 3 + p.rng() * 4; p.hop(p.kind.jumpM * (0.8 + 0.4 * p.rng()) * p.amp.jump); }
      } else { m.upAt = null; p.releaseHands(now); }
    }
  },

  /* ------------------------------------------------------------ Robot Rope: hop as the rope comes down, a child less exactly; now and then one is missed, or hopped far too soon */
  'robot-rope': {
    act(ctx, p, now){
      const g = ctx.inst, left = g.untilRope(), m = p.mem; p.state = 'on';
      /* the arms straight, a little out from the sides, and flung out in a jump (each goal is past the arm's reach, so the elbow never folds: the Cubos draw every bend bigger, armsBigger) */
      const out = now < m.rrUp ? 1.2 : 0.15, far = p.armLen * p.k * 1.3;
      for (const [hand, sh, way] of [[p.L, p.J.lSh, -1], [p.R, p.J.rSh, 1]]) hand.goal(sh.x + way * Math.sin(out) * far / A, sh.y + Math.cos(out) * far, now);
      if (left == null) return;
      /* a plain rope they time well enough; a trick now and then fools them into jumping where a plain one would have come, else they wait and go when they see it really drop */
      if (m.rrBeat !== g.next){
        const b = g.turns[m.rrBeat = g.next], r = p.rng(), wild = (p.rng() - 0.5) * (p.isChild ? 0.45 : 0.2); m.rrWent = false;
        m.rrAt = b.kind === 'plain' ? (r < (p.isChild ? 0.12 : 0.04) ? Infinity : b.t - 0.3 + wild) : r < (p.isChild ? 0.35 : 0.15) ? b.from + pace(b.from) - 0.3 : Math.max(b.t - 0.3, b.drop + 0.25) + wild / 2;
      }
      if (!m.rrWent && g.t > m.rrAt - p.delay){ m.rrWent = true; m.rrUp = now + 0.7; p.hop(p.kind.jumpM * (0.8 + 0.3 * p.rng()) * p.amp.jump); }
    }
  },

  /* ------------------------------------------------------------ Choo Choo Crew: roll the arms, duck as a low bridge reaches their carriage, both arms up for a bell. A child looks less far ahead, and misses one now and then */
  /* ------------------------------------------------------------ Puff Up: down and up again at a child's own pace, a breather while their balloon flies */
  'puff-up': {
    act(ctx, p, now, dt){
      const k = ctx.inst.kids[p.slot >= 0 ? p.slot : p.idx]; p.mem.now = now; p.cmd.hold = false; p.cmd.crouch = 0; p.state = 'on';
      if (!k || k.fly < 0) doMove(p, 'squat', now, dt); else p.releaseHands(now);
    }
  },
  /* ------------------------------------------------------------ Goalie Rush: a glove to where the ball coming their way will be, in their own torso lengths from the shoulders; a child is slower, and misses more */
  'goalie-rush': {
    act(ctx, p, now){
      const g = ctx.inst, b = g.ballFor(p.slot >= 0 ? p.slot : p.idx), m = p.mem; p.cmd.hold = false; p.state = 'on';
      if (b !== m.grBall){ m.grBall = b; m.grMiss = p.rng() < (p.isChild ? 0.22 : 0.08); m.grAt = b && b.from + (p.isChild ? 0.35 : 0.25) + p.rng() * 0.3; }
      if (!b || m.grMiss || g.t < m.grAt) return p.releaseHands(now);
      const T = p.armLen * p.k * 1.08, right = b.side > 0, [ax, up] = b.reach, x = (p.J.lSh.x + p.J.rSh.x) / 2 + b.side * ax * T / A;
      if (b.both) (right ? p.L : p.R).goal(p.J.lSh.x + p.J.rSh.x - x, p.J.shY - up * T, now); else (right ? p.L : p.R).release(now);
      (right ? p.R : p.L).goal(x, p.J.shY - up * T, now);
    }
  },
  /* ------------------------------------------------------------ Racket Rally: the hand on the ball's side waits outside it, then swings through as it arrives (a child's timing is looser); a grown-up aims away from Cubo */
  'racket-rally': {
    act(ctx, p, now){
      const g = ctx.inst, b = g.ballFor(p.slot >= 0 ? p.slot : p.idx), m = p.mem; p.cmd.hold = false; p.state = 'on';
      if (b !== m.rrBall || b?.at !== m.rrAt){ m.rrBall = b; m.rrAt = b?.at; m.rrOff = (p.rng() - 0.5) * (p.isChild ? 0.3 : 0.12) + (p.rng() < (p.isChild ? 0.15 : 0.05) ? 1 : 0); m.rrSwung = false; }
      if (!b) return;
      const T = p.torso(), [a, up] = b.reach, right = b.side > 0, cx = (p.J.lSh.x + p.J.rSh.x) / 2, go = g.now > b.at - p.delay - 0.27 + m.rrOff;
      if (go && !m.rrSwung){ m.rrSwung = true; m.rrWay = !p.isChild && g.cubo.x * b.side < -0.5 ? 1.7 : -0.3; }
      const x = go ? (m.rrWay > 0 ? a * 1.7 : -a * 0.3) : m.rrWay > 0 && p.isChild === false && g.cubo.x * b.side < -0.5 ? a * 0.3 : a * 1.35;
      (right ? p.R : p.L).goal(cx + x * T / A, p.J.shY - (up * 0.8 - (go ? 0 : 0.25)) * T, now); (right ? p.L : p.R).release(now);
    }
  },
  /* each child is one arm (both hands together, where the game says) and one leg (a jump); they do their part a moment after they see it is their turn */
  'two-headed-cubo': {
    act(ctx, p, now){
      const m = p.mem, { hand, jump } = ctx.inst.help(p.slot >= 0 ? p.slot : p.idx), T = p.torso(); p.cmd.hold = false; p.state = 'on';
      if (ctx.cue !== m.cue){ m.cue = ctx.cue; m.thHop = null; m.thNext = now + 0.5; }      /* (the loading screen shows the hands first, and then the hops) */
      /* (hands that are together stay so a moment longer, in case there is more to do) */
      if (hand && !(now < m.thEnd)) m.thAt = now + p.delay;
      if (hand) m.thEnd = now + 0.6;
      if (hand && now >= m.thAt){ const x = (p.J.lSh.x + p.J.rSh.x) / 2 + hand.x * T / A, y = p.J.shY + hand.y * T; p.L.goal(x - 0.004, y, now); p.R.goal(x + 0.004, y, now); }
      else if (!(now < m.thEnd)) p.releaseHands(now);
      if (!jump || ctx.cue === 'hold') m.thHop = null; else m.thHop ??= Math.max(now + p.delay, m.thNext || 0) + p.rng() * 0.2;
      if (m.thHop != null && now >= m.thHop){ p.hop(p.kind.jumpM * (0.8 + 0.3 * p.rng()) * p.amp.jump); m.thNext = now + (p.isChild ? 0.9 : 0.75); m.thHop = null; }
    }
  },
  /* ------------------------------------------------------------ Cubo Kart: both hands on a wheel, turned to where the road goes (a child looks less far ahead); arms up for a present */
  'turbo-cubo': {
    act(ctx, p, now, dt){
      const g = ctx.inst, seat = p.slot >= 0 ? p.slot : p.idx, k = g.karts[seat], m = p.mem; m.now = now; p.cmd.hold = false; p.state = 'on'; if (!k) return;
      if (g.count > 0) return doMove(p, 'run', now, dt);                    /* (the countdown: revving up) */
      /* (the loading screen names each move: arms up only when it is that one's turn) */
      if (k.item && (ctx.cue ? ctx.cue === 'armsup' && k.held >= 0 : k.held > (p.isChild ? 1.4 : 1))) return doMove(p, 'armsup', now, dt);
      /* hands out in front, a little apart, and a lean the way the road goes */
      const x = (p.J.lSh.x + p.J.rSh.x) / 2, y = p.J.shY + p.armLen * p.k * 0.3, r = p.armLen * p.k * 0.4 / A;
      p.L.goal(x - r, y, now); p.R.goal(x + r, y, now);
      m.leanNow = (m.leanNow || 0) + (g.wantFor(seat, p.delay) * (p.isChild ? 0.85 : 1) * LEAN_SIGN - (m.leanNow || 0)) * Math.min(1, dt * (p.isChild ? 4 : 6)); p.cmd.lean = m.leanNow * p.amp.lean;
    }
  },
  /* ------------------------------------------------------------ Big Sticky: run on the spot, and lean towards the best thing near; a child runs less hard and leans late */
  'big-sticky': {
    act(ctx, p, now, dt){
      const seat = p.slot >= 0 ? p.slot : p.idx, m = p.mem; doMove(p, 'run', now, dt); p.state = 'on';
      if (!(now < m.bsNext)){ m.bsNext = now + (p.isChild ? 0.45 : 0.25); m.bsWant = ctx.inst.wantFor(seat, p.isChild ? 0.5 : 0.35); }
      m.bsLean = (m.bsLean || 0) + ((m.bsWant || 0) * LEAN_SIGN * (p.isChild ? 0.8 : 1) - (m.bsLean || 0)) * Math.min(1, dt * (p.isChild ? 4 : 6)); p.cmd.lean = ctx.cue === 'run' ? 0 : m.bsLean * p.amp.lean;
    }
  },
  /* ------------------------------------------------------------ Cubo Putt: lean until the line points the right way, then both hands back (further for a longer putt) and through */
  'cubo-putt': {      /* (they know the holes: lean till the view is right, draw back to the strength, and through; the small ones less exactly) */
    act(ctx, p, now){
      const m = p.mem, g = ctx.inst, me = p.slot >= 0 ? p.slot : p.idx, k = g.kids[me], mine = g.up === me && !g.ball && !g.show && g.rest <= 0 && g.arrive >= 2.8 && !g.over; p.cmd.hold = false; p.state = 'on';
      if (!mine){ m.cpWant = m.cpBack = null; p.cmd.lean = 0; return p.releaseHands(now); }
      if (!m.cpWant){ const sloppy = (much) => (p.rng() - 0.5) * much * (p.isChild ? 2 : 1); m.cpWant = planPutt(g.hole, k, g.now + 1.5); m.cpWant.aim += sloppy(0.05); m.cpWant.power = clamp(m.cpWant.power + sloppy(0.08), 0, 1); m.cpFar = 0.3 + 0.6 * m.cpWant.power; }
      const off = m.cpWant.aim - k.aim; if (m.cpBack == null && Math.abs(off) > 0.02){ p.cmd.lean = LEAN_SIGN * Math.sign(off) * clamp(Math.abs(off) * 2, 0.15, 0.9); return p.releaseHands(now); }
      p.cmd.lean = 0; m.cpBack ??= now + p.delay; const T = p.torso(), x = (p.J.lSh.x + p.J.rSh.x) / 2, to = (far) => { for (const [h, d] of [[p.L, -0.01], [p.R, 0.01]]) h.goal(x + far * T / A + d, p.J.shY + Math.sqrt(Math.max(0.04, 1 - far * far)) * T * 0.9, now); }, u = now - m.cpBack;
      if (u < 0) p.releaseHands(now); else if (u < 1.3){ if (u > 0.5) m.cpFar = clamp(m.cpFar + (m.cpWant.power - (k.power || 0)) * 0.03, 0.3, 1.1); to(-m.cpFar); } else if (u < 2) to(0.35); else m.cpBack = null;
    }
  },
  /* ------------------------------------------------------------ Puffy Bump: lean after the nearest one and back from the ends, a hop now and then; a child thinks slower */
  'puffy-bump': {
    act(ctx, p, now, dt){
      const g = ctx.inst, m = p.mem, seat = p.slot >= 0 ? p.slot : p.idx, k = g.kid(seat); p.cmd.hold = false; p.state = 'on'; p.releaseHands(now);
      /* (too close to a neighbour: the game shows the two stepping apart, and they do) */
      const side = g.close ? g.close.indexOf(seat) : -1; if (side >= 0){ if (p.walkGoal == null) p.walkTo(p.x + (side ? 0.05 : -0.05)); p.cmd.lean = 0; return; }
      if (!k){ m.pbGo = m.pbLean = p.cmd.lean = 0; return; }
      if (!(now < m.pbNext)){ m.pbNext = now + (p.isChild ? 0.4 : 0.25) + p.rng() * 0.2; m.pbGo = planBump(g.ice, k, p.rng, 1); if (ctx.cue === 'lean') m.pbGo.jump = false; if (ctx.cue === 'jump'){ m.pbGo = { ...planBump(g.ice, k, () => 0, 1.15), lean: Math.abs(k.s + k.vs * 0.7) > 0.12 ? -0.45 * Math.sign(k.s + k.vs * 0.7) : 0 }; m.pbNext = now + (m.pbGo.jump ? 1 : 0); } if (m.pbGo.jump) p.hop(p.kind.jumpM * p.amp.jump); }
      m.pbLean = (m.pbLean || 0) + ((m.pbGo?.lean || 0) * LEAN_SIGN - (m.pbLean || 0)) * Math.min(1, dt * (p.isChild ? 6 : 9)); p.cmd.lean = m.pbLean * p.amp.lean;
    }
  },
  /* ------------------------------------------------------------ Crumbs: both arms swing the broom from side to side */
  'crumbs': {
    act(ctx, p, now){
      p.cmd.hold = false; p.state = 'on';
      const s = Math.sin(now * Math.PI * (p.isChild ? 1.5 : 1.9) + p.idx), far = p.armLen * p.k * 0.95, x = (p.J.lSh.x + p.J.rSh.x) / 2;
      for (const h of [p.L, p.R]) h.goal(x + s * far / A, p.J.shY + p.armLen * p.k * 0.45, now);
    }
  },
  'move-train': {
    act(ctx, p, now, dt){
      const g = ctx.inst, seat = p.slot >= 0 ? p.slot : p.idx, m = p.mem, ask = g.asks(seat, p.delay + (p.isChild ? 0.35 : 0.5)); m.now = now; p.cmd.hold = false; p.cmd.crouch = 0; p.state = 'on';
      if (ask !== m.mtAsk){ m.mtAsk = ask; m.mtMiss = p.rng() < (p.isChild ? 0.12 : 0.04); }
      if (ask === 'duck' && !m.mtMiss){ p.cmd.crouch = 0.9 * p.amp.squat; p.releaseHands(now); }
      else if (ask === 'reach' && !m.mtMiss) doMove(p, 'armsup', now, dt);
      else doMove(p, 'crank', now, dt);
    }
  }
};
/* ------------------------------------------------------------ Strike a Pose: make the shape on the coming wall, from a moment after its shape card shows (a child a little later than a grown-up),
   and hold it till the wall has gone by. The arms point each wrist where the shape's hand is (the rig's elbow then bends itself); a lean shape leans; a shape
   that wants a leg out gets the knee lifted, which is as close as these bodies come, so leg shapes are often missed (as by a real child who only does the arms). */
BRAINS['strike-a-pose'] = {
  act(ctx, p, now){
    const g = ctx.inst, id = g && g.nextShape, at = g && g.nextAt, m = p.mem; p.cmd.hold = false;
    if (!id || at == null){ p.state = 'idle'; p.releaseHands(now); m.sapId = null; return; }
    if (m.sapId !== at){ m.sapId = at; m.sapGo = at - (p.isChild ? 1.6 : 1.9) + p.rng() * 0.5; m.sapTry = p.rng() < (p.isChild ? 0.9 : 0.96); }
    if (!m.sapTry || g.t < m.sapGo){ p.state = 'wait'; p.releaseHands(now); return; }
    p.state = 'on';
    makePose(p, SAP_POSES[id], now);
  }
};
BRAINS['crumb-clash'] = BRAINS.crumbs; BRAINS['two-headed-cubo-2d'] = BRAINS['two-headed-cubo-painted'] = BRAINS['two-headed-cubo']; BRAINS['turbo-cubo-painted'] = BRAINS['turbo-cubo'];
/* a body in one of the figures' shapes: the arms point each wrist where the shape's hand is, a lean leans, a leg out is a knee lifted */
function makePose(p, P, now){
  const R = p.armLen * p.k, rad = Math.PI / 180;
  for (const [side, arm] of [['l', P.armL], ['r', P.armR]]){
    const S = p.shoulderOf(side), ux = Math.sin(arm[0] * rad) + Math.sin(arm[1] * rad), uy = Math.cos(arm[0] * rad) + Math.cos(arm[1] * rad);
    (side === 'l' ? p.L : p.R).goal(S.x + ux * R * 0.49 / A, S.y + uy * R * 0.49, now);
  }
  p.cmd.lean = P.lean ? Math.tan(P.lean * rad) * 1.5 * p.amp.lean : 0;
  if (P.legL && Math.abs(P.legL[0]) > 20) p.cmd.kl = 0.6;
  if (P.legR && Math.abs(P.legR[0]) > 20) p.cmd.kr = 0.6;
}
/* ------------------------------------------------------------ Telephone Dance: on their turn, what they saw, from memory (a move now and then swapped for one they make up); everyone at the party */
BRAINS['telephone-dance'] = {
  act(ctx, p, now){
    const g = ctx.inst, f = g.ask(p.slot >= 0 ? p.slot : p.idx), m = p.mem; p.cmd.hold = false; p.cmd.lean = p.cmd.kl = p.cmd.kr = p.cmd.crouch = 0;
    if (!f){ p.state = 'wait'; p.releaseHands(now); return; }
    const beat = Math.floor(g.t); p.state = 'on';                                 /* (a move is a second) */
    if (m.tdBeat !== beat){ m.tdBeat = beat; m.tdOwn = p.rng() < (p.isChild ? 0.3 : 0.15) ? { armL: [-170 * p.rng(), -170 * p.rng()], armR: [170 * p.rng(), 170 * p.rng()], lean: 0, up: 0 } : null; }
    const want = m.tdOwn || f; makePose(p, want, now);
    if (want.up > 0.2) p.hop(p.kind.hopM); else p.cmd.crouch = Math.max(0, -want.up) * 0.9;
  }
};
/* ------------------------------------------------------------ Dance Like Cubo: dance as he does, then the cut-out's shape, a moment after it is held up */
BRAINS['mirror-me'] = {
  act(ctx, p, now){
    const g = ctx.inst, P = g && g.target, m = p.mem; p.cmd.hold = false;
    if (m.mmPose !== P){ m.mmPose = P; m.mmGo = now + (p.isChild ? 0.5 : 0.3) + p.rng() * 0.5; }
    p.cmd.lean = p.cmd.kl = p.cmd.kr = 0;
    if (g && g.cur && !g.frozen){ p.state = 'on'; makePose(p, danceAt(g.cur.dance, g.t * 2 + p.idx * 0.1), now); return; }
    if (!P || now < m.mmGo){ p.state = 'wait'; p.releaseHands(now); return; }
    p.state = 'on'; makePose(p, P, now);
  }
};
/* ------------------------------------------------------------ Museum Heist on Skates: what the game asks of their seat, a moment late; now and then a child sleeps through a thing to steer round or duck, or fidgets at the guard */
BRAINS['museum-heist'] = {
  act(ctx, p, now, dt){
    const g = ctx.inst, a = g.ask(p.slot >= 0 ? p.slot : p.idx), m = p.mem, key = a && a.do + (a.dir || ''); Object.assign(p.cmd, { hold: false, lean: 0, crouch: 0 }); p.state = a ? 'on' : 'wait';
    if (m.mhKey !== key){ m.mhKey = key; m.mhAt = now + (p.isChild ? 0.25 : 0.15) + p.rng() * 0.25; m.mhMiss = !ctx.cue && p.rng() < (p.isChild ? 0.12 : 0.04); }
    if (!a || now < m.mhAt || (m.mhMiss && /lean|duck|freeze/.test(a.do))){ p.releaseHands(now); if (m.mhMiss && a?.do === 'freeze') doMove(p, 'wiggle', now, dt); return; }
    p.releaseHands(now);
    if (a.do === 'freeze') p.cmd.hold = true;
    if (a.do === 'lean') p.cmd.lean = 0.9 * a.dir * p.amp.lean;
    if (a.do === 'duck') p.cmd.crouch = 0.9 * p.amp.squat;
    if (a.do === 'jump' && now >= (m.mhHop || 0)){ m.mhHop = now + 0.9 + p.rng() * 0.3; p.hop(p.kind.jumpM * p.amp.jump); }
  }
};
/* ------------------------------------------------------------ Cubo's Board Game: hop when it is your roll (everyone at once for who goes first), a little late */
BRAINS['cubo-board'] = {
  act(ctx, p, now){
    const g = ctx.inst, seat = p.slot >= 0 ? p.slot : p.idx, m = p.mem, turn = g.phase === 'first' || (g.phase === 'roll' && g.mover === seat), key = g.phase + g.mover; p.cmd.hold = false;
    p.releaseHands(now); p.state = turn ? 'on' : 'idle';
    if (m.cbKey !== key){ m.cbKey = key; m.cbAt = now + p.delay + 0.4 + p.rng() * 0.6; }
    if (turn && g.rolled[seat] == null && now >= m.cbAt){ m.cbAt = now + 1.2; p.hop(p.kind.jumpM * p.amp.jump); }
  }
};
/* ------------------------------------------------------------ Ice Hop: a step to the called ice, a moment after its card comes up; a child now and then goes to the wrong one */
BRAINS['ice-hop'] = {
  act(ctx, p, now){
    const g = ctx.inst, m = p.mem; p.cmd.hold = false; p.releaseHands(now);
    if (m.ihHome == null) m.ihHome = p.sx;
    if (!g || !g.called){ p.state = 'wait'; return; }
    if (m.ihTurn !== g.turn){ m.ihTurn = g.turn; m.ihGo = now + (p.isChild ? 0.45 : 0.3) + p.rng() * 0.4; m.ihTo = p.rng() < (p.isChild ? 0.12 : 0.03) ? -g.turn.at : g.turn.at; }
    if (now < m.ihGo) return;
    p.state = 'on'; p.walkTo(m.ihHome + m.ihTo * Math.abs(p.J.rSh.x - p.J.lSh.x) * 1.15);
  }
};
/* ------------------------------------------------------------ Basketball Shootout: both hands hold the ball at the chest, push it up over the head to shoot, and come down for the next.
   They wait until the gliding hoop will be ahead of them as the ball comes down (g.hoopX at that time), and misjudge when that is: a grown-up a little, a child a lot; and a child often just shoots */
BRAINS['basketball-shootout'] = {
  act(ctx, p, now){
    const g = ctx.inst, m = p.mem, seat = p.slot >= 0 ? p.slot : p.idx; Object.assign(p.cmd, { hold: false, lean: 0, crouch: 0 }); p.state = 'on';
    if (m.bsUp && g.shots[seat] !== m.bsShots){ m.bsUp = false; m.bsNext = now + (p.isChild ? 0.8 : 0.7) + p.rng() * 0.5; m.bsErr = (p.rng() + p.rng() - 1) * (p.isChild ? 0.8 : 0.3); m.bsHasty = p.rng() < (p.isChild ? 0.5 : 0.1); m.bsSide = (p.rng() + p.rng() - 1) * (p.isChild ? 0.03 : 0.012); }      /* (it has left their hands, or a new round began) */
    if (!m.bsUp && now >= (m.bsNext || 0) && (m.bsHasty || Math.abs(g.hoopX(seat, g.t + p.delay + 1.2 + (m.bsErr || 0))) < 0.1)){ m.bsUp = true; m.bsShots = g.shots[seat]; }
    for (const [hand, sh, way] of [[p.L, p.J.lSh, 1], [p.R, p.J.rSh, -1]]) hand.goal(sh.x + way * 0.01 + (m.bsSide || 0), p.J.shY + p.armLen * p.k * (m.bsUp ? -1.2 : 0.3), now);
  }
};
/* ------------------------------------------------------------ Bowling Bash: one arm swings from hanging to the shoulder, out to the side the pins are on (a child judges it worse, and now and then swings anyhow), and hangs again */
BRAINS['bowling-bash'] = {
  act(ctx, p, now){
    const g = ctx.inst, m = p.mem, seat = p.slot >= 0 ? p.slot : p.idx, T = p.armLen * p.k, mine = g.up === seat && g.trip === 'home' && !g.done; Object.assign(p.cmd, { hold: false, lean: 0, crouch: 0 }); p.state = mine ? 'on' : 'idle';
    if (!mine) m.bbNext = null; else if (m.bbNext == null){ m.bbNext = now + (p.isChild ? 0.9 : 0.6) + p.rng() * 0.6; m.bbSide = (p.rng() + p.rng() - 1) * (p.isChild ? 0.5 : 0.25); }
    p.L.release(now); if (mine && now >= m.bbNext) p.R.goal(p.J.rSh.x + (m.bbSide - 0.22) * T / A, p.J.shY + T * 0.05, now); else p.R.release(now);
  }
};
/* ------------------------------------------------------------ Cubo in the Crowd: a hider leans toward the nearest cupcake and copies the crowd's dance a moment late (a child forgets it more often); the
   spotter doesn't know who is who: they watch, then hold a hand on somebody standing near the last cupcake that went, or just on somebody */
BRAINS['crowd-cubo'] = {
  act(ctx, p, now){
    const g = ctx.inst, m = p.mem, seat = p.slot >= 0 ? p.slot : p.idx, h = g.hiders.find(o => o.seat === seat), T = p.armLen * p.k; Object.assign(p.cmd, { hold: false, lean: 0 }); p.state = 'on';
    p.cmd.crouch = 0; if (g.phase !== 'hunt') return p.releaseHands(now);
    /* (the loading screen names each move: walk to and fro, jump, duck, and then tag a hider) */
    if (ctx.cue !== m.cue){ m.cue = ctx.cue; m.since = now; if (m.cue === 'tag'){ m.ccOn = g.hiders[0].me; m.ccFrom = now + 0.6; m.ccTill = now + 9; } }
    if (m.cue && m.cue !== 'tag'){
      const u = now - m.since; p.releaseHands(now); if (m.cue === 'lean') p.cmd.lean = u < 1.6 ? 0.95 : -0.95; if (m.cue === 'duck' && u % 1.1 < 0.6) p.cmd.crouch = 0.9 * p.amp.squat;
      if (m.cue === 'jump' && u > (m.ccHops || 0) * 1.1){ m.ccHops = (m.ccHops || 0) + 1; p.hop(p.kind.hopM * p.amp.jump); } return;
    }
    /* walk to something: a lean, and a jump or a duck when it is further up or down the snow */
    const go = (to, me, near) => {
      const dx = to ? to.x - me.x : 0, dd = to ? to.d - me.d : 0; p.cmd.lean = Math.abs(dx) > near ? Math.sign(dx) * 0.95 : 0;
      if (dd < -0.09 && now > (m.ccHop || 0)){ p.cmd.lean = 0; p.hop(p.kind.hopM * p.amp.jump); m.ccHop = now + 1.3; }
      if (dd > 0.09 && now > (m.ccLow || 0) + 0.7){ p.cmd.lean = 0; m.ccLow = now + 0.5; }
      if (now < (m.ccLow || 0)) p.cmd.crouch = 0.9 * p.amp.squat;
    };
    if (h){
      /* to the nearest cupcake */
      p.releaseHands(now); return go(g.nearest(h.me), h.me, 0.02);
    }
    const near = g.ate && g.t - g.ate.t < 4 && p.rng() < 0.97 ? g.ate : null;
    if (!m.ccOn || now > m.ccTill){ const pool = near ? g.crowd.filter(w => Math.abs(w.x - near.x) < 0.09 && Math.abs(w.d - near.d) < 0.35) : g.crowd; m.ccOn = pool.length ? pool[Math.floor(p.rng() * pool.length)] : null; m.ccFrom = now + (near ? 0.3 : 3 + 3 * p.rng()); m.ccTill = m.ccFrom + 9; }
    if (!m.ccOn || now < m.ccFrom) return p.releaseHands(now);
    /* the spotter: one hand points at who they suspect, and once that one has had the ring for a moment the other goes above the head */
    const q = g._at(m.ccOn), x = q.x / g.W, y = (q.y - q.s * 0.45) / g.H, tor = p.torso(), side = m.ccSide || (m.ccSide = x < 0.5 ? 'l' : 'r'), S = side === 'l' ? p.J.lSh : p.J.rSh, way = side === 'l' ? -1 : 1, [P, O] = side === 'l' ? [p.L, p.R] : [p.R, p.L];
    if (g.glass.tagged > g.t - 0.5){ m.ccOn = m.ccSide = null; return p.releaseHands(now); }
    if (g.glass.on !== m.ccOn) m.ccSure = now;
    P.goal(S.x + ((x - 0.5) / 0.85 + way * 0.15) * tor / A, p.J.shY + (y - 0.71) / 0.68 * tor, now);
    if (now - m.ccSure > 0.4) O.goal((side === 'l' ? p.J.rSh : p.J.lSh).x, p.J.topY - tor * 0.3, now); else O.release(now);
  }
};
/* ------------------------------------------------------------ Boo Who: point an arm at a ghost (the arm wanders, a child's more), change arms now and then, and duck under the flying books, a child sometimes late or not at all */
BRAINS['boo-who'] = {
  act(ctx, p, now, dt){
    const g = ctx.inst, m = p.mem, seat = p.slot >= 0 ? p.slot : p.idx, tor = p.torso(), kid = p.isChild, to = g.ask(seat); p.state = 'on'; Object.assign(p.cmd, { hold: false, lean: 0, crouch: 0 });
    if (to?.do === 'duck' && m.bwFlock !== g.flock){ m.bwFlock = g.flock; m.bwDuck = p.rng() < (kid ? 0.85 : 0.97) ? now + p.rng() * (kid ? 0.7 : 0.35) : 1e9; m.bwLow = 0; }
    if (to?.do === 'duck' && now > m.bwDuck) m.bwLow = now + 0.6;
    if (now < m.bwLow) p.cmd.crouch = 0.9 * p.amp.squat;
    if (to?.do === 'point' && to.key !== m.bwKey && !(now < m.bwSee)){ m.bwKey = to.key; m.bwSee = now + (kid ? 0.5 : 0.3); m.bwAt = to; m.bwSide = to.x < 0.42 ? 'l' : to.x > 0.58 ? 'r' : m.bwSide || 'r'; }
    if (to?.do === 'point' && to.key === m.bwKey) m.bwAt = to;
    if (!m.bwAt || !to && !g.flight) return p.releaseHands(now);
    /* the wander: a slow drift about the target, as docs/boo-who/README.md measured it */
    for (const k of ['bwX', 'bwY']) m[k] = (m[k] || 0) * Math.exp(-dt * 1.5) + (p.rng() - 0.5) * Math.sqrt(dt) * (kid ? 0.32 : 0.09);
    const l = m.bwSide === 'l', S = l ? p.J.lSh : p.J.rSh, [P, O] = l ? [p.L, p.R] : [p.R, p.L]; O.release(now);
    P.goal(S.x + ((m.bwAt.x + m.bwX - 0.5) / 0.85 + (l ? -1 : 1) * 0.15) * tor / A, p.J.shY + (m.bwAt.y + m.bwY - 0.71) / 0.68 * tor, now);
  }
};
/* ------------------------------------------------------------ Cubo Boxing: gloves up on guard, a punch at each pad as it comes out and back again, quick punches in the last round, and down for the giant glove, a child sometimes too late */
BRAINS['cubo-boxing'] = {
  act(ctx, p, now){
    const g = ctx.inst, m = p.mem, want = g.wants(p.slot >= 0 ? p.slot : p.idx), kid = p.isChild, tor = p.torso(), mid = (p.J.lSh.x + p.J.rSh.x) / 2; p.cmd.hold = false; p.cmd.crouch = 0; p.state = 'on';
    const to = (P, a, u) => P.goal(mid + a * tor / A, p.J.shY - u * tor, now); to(p.L, -0.3, 0.1); to(p.R, 0.3, 0.1);
    if (want?.duck){ if (m.cbSwing !== want.at){ m.cbSwing = want.at; m.cbDuck = p.rng() < (kid ? 0.8 : 0.95) ? now + p.rng() * (kid ? 0.5 : 0.25) : 1e9; } m.cbLow = now > m.cbDuck ? now + 0.15 : 0; }
    if (now < m.cbLow){ p.cmd.crouch = 0.9 * p.amp.squat; return; }
    if (!want || want.duck) return;
    if (want.flurry){ const beat = now * (kid ? 2.4 : 3) + p.idx * 0.3, left = Math.floor(beat) % 2; if (beat % 1 < 0.5) to(left ? p.L : p.R, left ? -0.8 : 0.8, 0.2); return; }
    if (m.cbPad !== want.at){ m.cbPad = want.at; m.cbAt = now + p.rng() * (kid ? 0.35 : 0.15); m.cbMiss = p.rng() < (kid ? 0.12 : 0.05); }
    if (now > m.cbAt && !m.cbMiss && (now - m.cbAt) % 0.9 < 0.5) to(want.reach[0] < 0 ? p.L : p.R, ...want.reach);
  }
};
/* Pterry Flight 3D flies exactly as Pterry Flight (games/pterry-sky.js extends it) */
BRAINS['pterry-sky'] = BRAINS['ptero-flight'];   /* (since 0136 the 3D game is 'ptero-flight' itself; the old id is kept for old commands) */
