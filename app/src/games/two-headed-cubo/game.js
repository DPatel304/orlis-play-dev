/* Two-Headed Cubo (LABS; its brief: docs/two-headed-cubo/README.md): two children share one floppy Cubo and race another pair to get out of the house: dressed, breakfast, and down the path to the car.

   WHO IS WHAT (the owner, 2026-12-28): of a pair, the child on the left is the left arm, the left leg and the left head, the child on the right the right ones, each in their colour. A child with no
   partner (one or three playing, or a partner who walked off) is both sides at once. With one or two children there is one Cubo and no race: they do it together.
   AN ARM goes where its child's two hands go while they are held TOGETHER, on a loose spring; hands apart, it hangs limp. It is sticky: what it touches stays on, and comes off where it belongs.
   A LEG kicks when its child JUMPS. To walk, the legs take turns: the same leg twice only wobbles, and both at once sits the Cubo down.
   THE LIST: three jobs in each of the three stages, one after another, and each job has a half for each side. When the three are ticked, they walk on.
   Nothing is lost: toast nobody catches drops back into the toaster.

   With the MOUSE there are no body points: the pointer is the joined hands and a click is a jump. */
import { clamp, color, createFx, HOP, Juice, JumpWatch, L, lerp, MAX_PLAYERS, PAGE_S, PLAYER_COLORS, pose, sfx } from '../../../kit/index.js';
import { arms, BOWL, CAR, car, checklist, clip, cover, cubo, divider, FLOOR, furniture, headTop, HIP, mouth, onBody, scene, SHOULDER, shirt, thing, TOASTER, visitor, WIDE } from './art.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- (places are shares of the picture's height, x from the middle of the pair's part) */
export const ROUND = 90, FINALE = 75, DRIVE = 3, SPEED = 0.9, FIRST = 3;     /* s; s the last pair drives before the round ends; and the extra points of the pair that is away first */
export const REACH = 0.46, LONGEST = 0.42, GRAB = 0.07, GOAL = 0.085;       /* a torso length of the child's reach, the longest a noodle arm gets, how near a hand picks a thing up, and how near it lets go */
export const JOIN = 0.5, PART = 0.8;                              /* the hands are together this near each other, and stay so until they are this far apart (torso lengths) */
export const HALL = 6, STRIDE = 0.22, TOGETHER = 0.22, SIT = 0.9;  /* jumps from one place to the next; a step down the path; two legs this close (s) are one jump, and how long they sit there */
export const POP = 2.4;                                          /* s a slice of toast is in the air */
const OUT = -0.1;                                                /* where they stand on the path: the things are ahead of them */

/* how: 'touch' it, 'carry' it to its place, 'jump', or 'catch' what the other side's jump throws up. `each` is a side's half of it (s: -1 or 1), `whole` a thing they do together, `walk` the jumps before it, `times` how often each has to jump */
export const STAGES = [
  [ { icon: 'shirt', how: 'touch', whole: { kind: 'shirt', x: 0, y: 0.3 }, each: (s) => ({ x: s * 0.15, y: 0.3 }) },
    { icon: 'hat', how: 'carry', to: 'head', each: (s) => ({ kind: 'hat', id: s < 0 ? 'sun-hat' : 'beanie', x: s * 0.3, y: 0.44 }) },
    { icon: 'boot', how: 'jump', each: (s) => ({ kind: 'boot', side: s, x: s * 0.2, y: FLOOR }) } ],
  [ { icon: 'pear', how: 'carry', to: 'bowl', each: (s) => ({ kind: 'fruit', pic: s < 0 ? 'strawberry' : 'pear', size: 0.1, x: s * 0.28, y: 0.42 }) },
    { icon: 'toast', how: 'catch', each: (s) => ({ kind: 'toast', x: s * TOASTER.x, y: TOASTER.y }) },
    { icon: 'mouth', how: 'carry', to: 'mouth' } ],
  [ { icon: 'playroom-teddy', how: 'touch', whole: { kind: 'teddy', pic: 'playroom-teddy', size: 0.29, x: 0.2, y: FLOOR - 0.145, stands: true }, each: () => ({ x: 0.2, y: FLOOR - 0.17, half: 0.12 }) },
    { icon: 'leaf-pile', how: 'jump', times: 3, walk: 4, whole: { kind: 'leaves', pic: 'leaf-pile', size: 0.17, x: OUT, y: FLOOR - 0.06, front: true } },
    { icon: 'present', how: 'carry', to: 'car', walk: 4, whole: { kind: 'stump', pic: 'stump', size: 0.2, x: -0.35, y: FLOOR - 0.1 }, each: (s) => ({ kind: 'present', pic: 'present', size: 0.1, x: -0.35 + s * 0.045, y: 0.665 }) } ]
];
export const JOBS = STAGES.flat().length;
export const SURPRISES = [[12, 'squirrel'], [24, 'bird'], [36, 'ball'], [48, 'squirrel'], [60, 'bird'], [FINALE, 'honk']];
const SOUND = { squirrel: 'chitter', bird: 'chirp', ball: 'boing' }, VISIT = 4;
const CAR_X = 0.24, SIDES = [0, 1], sign = (s) => s ? 1 : -1;

/* the pacing checker's timeline (src/games/pacing.js): a pair goes at its own speed; this is about where they are */
export function timeline(){
  const acts = Array.from({ length: 22 }, (_, k) => ({ t: 4 + k * 4, move: k > 3 && k % 2 || k > 12 ? 'jump' : 'clap', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: [['get-dressed', 0, 25, 'warm'], ['breakfast', 25, 50, 'build'], ['to-the-car', 50, FINALE, 'peak'], ['hurry', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'clap', extra: ['jump'] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'two-headed-cubo', name: 'Two-Headed Cubo', moods: ['team', 'versus'], unit: 'jobs', stars: 1, accent: color('thing.teal'), secs: ROUND, noHands: true,
  theme: 'autumn', moves: ['clap', 'jump'],
  create(n){ return new TwoHeaded(n); },
  timeline, cover
};

/* a spring that overshoots: p follows `to`, v its speed */
const spring = (p, v, to, k, damp, dt) => { v += ((to - p) * k - v * damp) * dt; return [p + v * dt, v]; };
const follow = (o, to, k, damp, dt) => { for (const a of ['x', 'y']) [o[a], o['v' + a]] = spring(o[a], o['v' + a], to[a], k, damp, dt); };
const ease = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-dt * rate));
const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;

class TwoHeaded {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS);
    this.seen = Array(MAX_PLAYERS).fill(false); this.order = [];
    this.kids = this.seen.map(() => ({ size: null, hand: null, jumped: false }));
    this.pairs = Array.from({ length: this.players > 2 ? 2 : 1 }, (_, n) => this._pair(n));
    if (this.pairs.length < 2) this.teamTotal = () => this.pairs[0].score;      /* (one Cubo: everybody did it together) */
    this.watch = new JumpWatch(HOP);
    this.t = 0; this.idle = 0; this.over = this.fin = this.hidePlayers = false; this.clicks = pose.mouse.clicks || 0;
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this.reduced = reducedMotion();
  }
  _pair(n){
    const rest = (s) => ({ x: sign(s) * 0.2, y: 0.8, vx: 0, vy: 0 });
    /* job: which of the three; left: the jumps before it; leg: the one that went last; slide: how far the next room has come in, walked: how far down the path (each follows its `To`) */
    return { n, score: 0, stage: 0, job: 0, jobs: this._jobs(0), left: 0, leg: null, sit: 0, slide: 1, slideTo: 1, walked: 0, walkTo: 0, home: null,
      b: { x: 0, to: 0, vx: 0, lean: 0, vl: 0, nod: 0, vn: 0, down: 0, boots: [false, false], hats: [null, null], shirt: false, face: {},
        feet: SIDES.map(s => ({ x: sign(s) * 0.07, up: 0, since: 9 })), hands: SIDES.map(s => ({ ...rest(s), bend: rest(s), hold: null })) } };
  }
  /* a stage's three jobs, each where it is met (`at`, down the path) */
  _jobs(stage){
    let at = 0;
    return STAGES[stage].map(o => { at += (o.walk || 0) * STRIDE; return { ...o, at, half: [false, false], jumps: [0, 0], since: 0, things: SIDES.map(s => o.each && { ...o.each(sign(s)), state: 'wait', since: 0, rot: 0 }) }; });
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }

  /* ---------- who is in which pair ---------- (left to right as they stood when they came in; before anybody is seen, by seat) */
  _seats(n){ const o = this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); return o.slice(n * 2, n * 2 + 2); }
  /* the child of the left side and of the right */
  _who(n){
    const [a, b = a] = this._seats(n), swap = (i, other) => !this.order.length || this._here(i) || !this._here(other) ? i : other;
    return [swap(a, b) ?? n * 2, swap(b, a) ?? n * 2];
  }
  get part(){ return this.W / this.pairs.length; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.t += dt;
    this._move(dt, W, H, true);
    for (const [at, kind] of SURPRISES) if (this.t >= at && this.t - dt < at){ if (kind === 'honk') sfx.honk?.(); else sfx[SOUND[kind]]?.(); }
    if (this.t >= ROUND || this.pairs.every(p => p.home != null && this.t - p.home > DRIVE)) this.over = true;
  }
  _move(dt, W, H, playing){
    this.W = W; this.H = H; this._read(dt);
    for (const p of this.pairs){ this._body(p, dt, playing); if (playing) this._work(p, dt); }
    this.j.step(dt); this.fx ||= createFx({ scale: H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt);
  }

  /* ---------- the children ---------- */
  _read(dt){
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    const mouse = pose.mouse, clicked = mouse.active && (mouse.clicks || 0) > this.clicks, jumps = this.watch.step(dt, pose.players, this.players), A = this.W / this.H;
    this.clicks = mouse.clicks || 0;
    this.kids.forEach((k, i) => {
      const p = pose.players[i], lm = p?.lm; k.jumped = this._here(i) && (mouse.active ? clicked : jumps.includes(i));
      if (!this._here(i) || (!lm && !mouse.active)){ k.hand = null; return; }
      if (mouse.active){ k.hand = { x: (mouse.x - 0.5) * A - this.pairs[0].b.x, y: mouse.y - (FLOOR - SHOULDER) }; return; }
      const [l, r] = [p.hands.left, p.hands.right], cx = (lm[L.L_SHOULDER].x + lm[L.R_SHOULDER].x) / 2, cy = (lm[L.L_SHOULDER].y + lm[L.R_SHOULDER].y) / 2, T = Math.max(0.05, p.scale / 2.4);       /* (the tracker's scale is 2.4 torsos) */
      k.size = k.size == null ? T : ease(k.size, T, 1 / 1.5, dt);
      const together = Math.hypot((l.x - r.x) * A, l.y - r.y) / k.size < (k.hand ? PART : JOIN);
      k.hand = together ? { x: ((l.x + r.x) / 2 - cx) * A / k.size * REACH, y: ((l.y + r.y) / 2 - cy) / k.size * REACH } : null;
    });
  }

  /* ---------- the floppy body ---------- */
  _body(p, dt, playing){
    const { b } = p, who = this._who(p.n), alone = who[0] === who[1], free = playing && p.home == null;
    if (free){
      if (!alone) for (const s of SIDES){ if (this.kids[who[s]].jumped) this._jump(p, s); }
      else if (this.kids[who[0]].jumped) for (const s of p.left ? [p.leg === 0 ? 1 : 0] : SIDES) this._jump(p, s);        /* (alone, the legs take turns by themselves) */
    }
    const was = b.vx; [b.x, b.vx] = spring(b.x, b.vx, b.to, 70, 9, dt);
    [b.lean, b.vl] = spring(b.lean, b.vl, clamp((was - b.vx) * 1.6, -0.4, 0.4), 60, 3.2, dt); b.lean = clamp(b.lean, -0.45, 0.45);
    [b.nod, b.vn] = spring(b.nod, b.vn, -b.vl * 0.12, 90, 3, dt); b.nod = clamp(b.nod, -0.5, 0.5);
    const sat = this.t < p.sit; b.down = ease(b.down, sat ? 0.07 : 0, 14, dt);
    b.feet.forEach((f, s) => {
      f.since += dt; const stride = p.stage === 2 || p.slide < 1 ? (p.leg === s ? 0.05 : -0.05) : 0;
      f.x = ease(f.x, b.to + sign(s) * (sat ? 0.17 : f.since < 0.35 && !p.left ? 0.17 : 0.07) + (sat ? 0 : stride), 16, dt);
      f.up = ease(f.up, f.since < 0.25 ? 0.1 : 0, 22, dt);
    });
    const mid = onBody(b, 0, SHOULDER - HIP), mirrored = alone && p.stage < 2 && !pose.mouse.active;
    b.hands.forEach((h, s) => {
      const from = onBody(b, sign(s) * WIDE, SHOULDER - HIP), k = this.kids[who[s]].hand;
      /* (alone, indoors, the two arms do the same on both sides; outside the things are all ahead, and both go there) */
      const g = k ? { x: mid.x + (mirrored ? sign(s) * Math.abs(k.x) : k.x), y: mid.y + k.y } : { x: from.x + sign(s) * 0.05, y: from.y + 0.2 };
      const far = Math.max(1, Math.hypot(g.x - from.x, g.y - from.y) / LONGEST), to = { x: lerp(from.x, g.x, 1 / far), y: Math.min(FLOOR - 0.03, lerp(from.y, g.y, 1 / far)) };
      follow(h, to, 130, 9, dt);
      follow(h.bend, { x: (from.x + h.x) / 2 + sign(s) * 0.03, y: (from.y + h.y) / 2 + 0.05 }, 70, 4, dt);
    });
  }
  /* side s jumped: a kick, a step, or their half of a jumping job */
  _jump(p, s){
    const { b } = p, f = b.feet[s], job = p.jobs[p.job]; f.since = 0; sfx.step?.(s);
    if (p.left){
      if (this.t < p.sit) return;
      const both = b.feet[1 - s].since < TOGETHER;
      if (both || p.leg === s){       /* (both legs in the air: down they sit; the same leg again: a wobble) */
        b.vl += sign(s) * 4; sfx.boing?.(both ? 0 : 1); if (both) p.sit = this.t + SIT; return;
      }
      p.leg = s; p.left--; b.vl += sign(s) * 2.2;
      if (p.slideTo < 1) p.slideTo = 1 - p.left / HALL; else p.walkTo += STRIDE;
      return;
    }
    b.vl += sign(s) * 1.5;
    if (job.how === 'jump' && !job.half[s]){
      if (job.icon === 'boot') b.boots[s] = true;
      else { job.bump = 1; job.whole = { ...job.whole, flat: 1 - 0.12 * (job.jumps[0] + job.jumps[1] + 1) }; this.fx?.confetti(this._px(p, b.x), this.H * 0.8, 22, 1); sfx.whoosh?.(); }
      if (++job.jumps[s] >= (job.times || 1)) this._half(p, s);
    }
    const slice = job.how === 'catch' && job.things[1 - s];
    if (slice && slice.state === 'wait'){ slice.state = 'fly'; slice.since = 0; sfx.pop?.(0.8); }
  }

  /* ---------- the jobs ---------- */
  /* where side s takes what it holds: its own head or bowl, the other one's mouth (its own, for a child alone), the car */
  _goal(p, s){
    const { to } = p.jobs[p.job], who = this._who(p.n);
    return to === 'head' ? headTop(p.b, s) : to === 'mouth' ? mouth(p.b, who[0] === who[1] ? s : 1 - s) : to === 'bowl' ? { x: sign(s) * BOWL.x, y: BOWL.y - 0.05 } : { x: CAR_X - 0.02, y: FLOOR - CAR * 0.55 };
  }
  _work(p, dt){
    const { b } = p;
    p.slide = Math.min(p.slideTo, p.slide + dt / (PAGE_S * 1.2)); p.walked = ease(p.walked, p.walkTo, 9, dt);
    for (const job of p.jobs){
      job.since += dt; job.bump = Math.max(0, (job.bump || 0) - dt * 3);
      for (const o of job.things) if (o){
        o.since += dt;
        if (o.state !== 'fly') continue;
        const u = o.since / POP, side = Math.sign(o.x); o.y = TOASTER.y - Math.sin(u * Math.PI) * 0.34; o.x = side * (TOASTER.x + 0.05 * Math.sin(u * Math.PI)); o.rot = u * 9;
        if (u >= 1) Object.assign(o, { state: 'wait', x: side * TOASTER.x, y: TOASTER.y, rot: 0 });
      }
    }
    /* (in the car the road goes by, and they can wave until the others are out too) */
    if (p.home != null){ b.face = { eyes: 'happy' }; p.walkTo += dt * SPEED; b.to = CAR_X - 0.04; return; }
    const job = p.jobs[p.job];
    b.hands.forEach((h, s) => {
      const o = h.hold;
      if (o){ o.x = h.x; o.y = h.y; o.rot = clamp(h.vx * 0.5, -0.9, 0.9); }
      if (p.left || p.slide < 1 || job.half[s] || job.how === 'jump') return;
      if (o){
        const g = this._goal(p, s); if (!near(h, g, GOAL)) return;
        h.hold = null; o.state = 'done';
        if (job.to === 'head') b.hats[s] = { id: o.id, rot: clamp(h.vx * 0.4, -0.45, 0.45) };       /* (it stays as crooked as it was put on) */
        if (job.to === 'mouth') sfx.crunch?.();
        this._half(p, s); return;
      }
      const q = job.things[s]; if (!q || (job.how === 'catch') !== (q.state === 'fly') || !near(q, h, q.half ? q.half + 0.03 : GRAB)) return;
      if (job.how === 'touch'){ job.bump = 1; sfx.boing?.(2); this._half(p, s); return; }
      h.hold = q; q.state = 'held'; sfx.pat?.(); if (job.how === 'catch') this._half(p, s);
    });
  }
  /* side s has done its half; with both, the job is ticked */
  _half(p, s){
    const job = p.jobs[p.job], x = this._px(p, p.b.x + sign(s) * 0.2); job.half[s] = true; sfx.gather?.(p.score % 6);
    this.fx?.sparkle(x, this.H * 0.55, 'ui.gold', 10);
    if (!job.half[1 - s]) return;
    job.since = 0; p.score++; this.j.score(this._px(p, p.b.x), this.H * 0.4, 1, { color: PLAYER_COLORS[this._who(p.n)[s]] });
    if (job.icon === 'shirt') p.b.shirt = true;
    if (p.job < 2){ p.job++; p.left = p.jobs[p.job].walk || 0; }
    else if (p.stage < 2){
      Object.assign(p, { stage: p.stage + 1, job: 0, left: HALL, slide: 0, slideTo: 0 }); p.jobs = this._jobs(p.stage); p.b.to = p.stage === 2 ? OUT : 0;
      sfx.hooray?.(); this.fx?.confetti(this._px(p, 0), this.H * 0.35, 26, 1);
    } else this._away(p);
    p.leg = null;
  }
  _away(p){
    if (this.pairs.length > 1 && this.pairs.every(q => q.home == null)) p.score += FIRST;
    p.home = this.t; sfx.honk?.(); sfx.fanfare?.(); this.fx?.confetti(this._px(p, 0), this.H * 0.35, 50, 1.3);
  }
  _px(p, x){ return (p.n + 0.5) * this.part + x * this.H; }

  /* ---------- the end ---------- */
  finish(W, H){ this.W = W; this.H = H; this.fin = true; for (const p of this.pairs) this.fx?.confetti(this._px(p, 0), H * 0.35, 40, 1.3); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.idle += dt; this._move(dt, W, H, false); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H;
    for (const p of this.pairs){
      c.save(); clip(c, p.n * this.part, this.part, H); c.translate(this._px(p, 0), 0); this._drawPair(c, p, H); c.restore();
    }
    if (this.pairs.length > 1) divider(c, W, H);
    this.fx?.draw(c); this.j.draw(c, H);
  }
  _drawPair(c, p, H){
    const { b } = p, w = this.part, t = this.t + this.idle, who = this._who(p.n), s = p.slide, show = !this.hidePlayers, driving = p.home != null, job = p.jobs[p.job], busy = !p.left && s >= 1 && !driving;
    /* the finished room goes by and the next one comes in, a jump at a time, with the Cubo in the middle */
    if (s < 1){ c.save(); c.translate(-s * w, 0); scene(c, p.stage - 1, w, H, 0, t); furniture(c, p.stage - 1, H, 2); c.restore(); }
    c.save(); c.translate((1 - s) * w, 0); if (s < 1) clip(c, -w / 2, w, H);
    scene(c, p.stage, w, H, p.walked, t); furniture(c, p.stage, H, p.stage === 1 ? p.jobs[0].half : 0);
    for (const q of p.jobs) if (!q.whole?.front) this._drawJob(c, H, p, q, busy && q === job);
    c.restore();
    const goer = SURPRISES.find(([at, kind]) => SOUND[kind] && this.t > at && this.t < at + VISIT); if (goer) visitor(c, w, H, goer[1], (this.t - goer[0]) / VISIT, t);
    const bump = driving ? Math.abs(Math.sin(t * 14)) * 0.006 : 0, carX = p.stage === 2 && s >= 1 && (driving ? CAR_X : CAR_X + p.jobs[2].at - p.walked);
    if (carX !== false && !driving) car(c, H, carX);
    if (show){
      const up = p.left ? (p.leg == null ? SIDES : [1 - p.leg]) : busy && (job.how === 'jump' || job.how === 'catch') ? SIDES.filter(n => job.how === 'jump' ? !job.half[n] : job.things[1 - n].state === 'wait') : [];
      c.save(); if (driving) c.translate(0, -(0.07 + bump) * H); cubo(c, H, b, who, t, !driving, this.t >= p.sit ? up : []); c.restore();
    }
    if (driving) car(c, H, carX, bump);
    if (p.stage === 2 && s >= 1) for (const q of p.jobs) if (q.whole.front) this._drawJob(c, H, p, q, false);
    if (show){
      c.save(); if (driving) c.translate(0, -(0.07 + bump) * H);
      if (busy) b.hands.forEach((h, n) => { if (h.hold && !job.half[n]) thing(c, H, { glow: true }, ...Object.values(this._goal(p, n)), 0, true); });
      for (const h of b.hands) if (h.hold) thing(c, H, h.hold, h.x, h.y, h.hold.rot);
      arms(c, H, b, who); c.restore();
    }
    checklist(c, H, p.jobs, driving ? 3 : p.job, t);
  }
  /* a job's things where they are now; on: it is the one to do */
  _drawJob(c, H, p, job, on){
    const dx = job.at - p.walked, { whole } = job, done = job.half[0] && job.half[1];
    if (whole?.kind === 'shirt'){ if (!done) shirt(c, H, 0, whole.y * H, 1.3, (job.half[0] - job.half[1]) * 0.25 + job.bump * 0.1); }
    else if (whole){
      const u = done && whole.kind === 'teddy' ? job.since : 0;       /* (off it goes) */
      if (u < 1.2) thing(c, H, whole, whole.x + dx + job.bump * 0.03 + u * 0.7, whole.y - u * 1.2 + u * u * 0.9, u * 7, on && whole.kind === 'teddy');
    }
    job.things.forEach((o, s) => {
      if (!o || job.half[s] || o.state === 'held' || o.state === 'done' || o.kind === 'toast' && o.state === 'wait') return;
      if (o.kind) thing(c, H, o, o.x + dx, o.y, o.rot, on); else if (on && whole.kind === 'shirt') thing(c, H, { glow: true }, o.x, o.y, 0, true);
    });
  }

  /* ---------- the shell's side ---------- (no words or move cards in play: what glows is what to do) */
  howTo(){ return { move: 'clap', text: 'You are one arm and one leg!', steps: [{ move: 'clap', text: 'Hands together: move your arm!' }, { move: 'jump', text: 'Jump: move your leg! Take turns to walk.' }] }; }
  hud(){ return { score: this.pairs.flatMap(p => this._seats(p.n).map(i => [i, p.score])).sort((a, b) => a[0] - b[0]).map(r => r[1]), showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.pairs.flatMap(p => this._seats(p.n).map(i => ({ i, label: `Player ${i + 1}`, value: p.score, color: PLAYER_COLORS[i] }))).filter(r => this.seen[r.i]).sort((a, b) => a.i - b.i); }
  /* the seats of the pair that won; -1 for a tie, null with one Cubo */
  winner(){
    if (this.pairs.length < 2) return null;
    const [p, q] = this.pairs; return p.score === q.score ? -1 : this._seats(p.score > q.score ? 0 : 1);
  }
  value(){ return Math.max(...this.pairs.map(p => p.score)); }

  /* for the playtest rig: what child i should do now: { hand: { x, y } for the joined hands, from the middle of their shoulders in torso lengths, jump: true } */
  help(i){
    const p = this.pairs.find(q => this._seats(q.n).includes(i)); if (!p || p.home != null) return {};
    const { b } = p, who = this._who(p.n), mine = SIDES.filter(s => who[s] === i), job = p.jobs[p.job], mid = onBody(b, 0, SHOULDER - HIP);
    if (p.left) return { jump: this.t >= p.sit && mine.some(s => p.leg == null ? s === 0 : s !== p.leg) };
    if (p.slide < 1) return {};
    if (job.how === 'jump') return { jump: mine.some(s => !job.half[s]) };
    const s = mine.findLast(n => !job.half[n]), out = { jump: job.how === 'catch' && mine.some(n => job.things[1 - n].state === 'wait') };
    const aim = s == null ? null : b.hands[s].hold ? this._goal(p, s) : job.how === 'catch' && job.things[s].state !== 'fly' ? null : job.things[s];
    if (aim) out.hand = { x: (aim.x - mid.x) / REACH, y: (aim.y - mid.y) / REACH };
    return out;
  }
}
