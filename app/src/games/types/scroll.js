/* The Scroll game type (a gentle vertical scroller; decision 0121; first built as Twinkle Sky, now Cosmic Cubo: docs/paint-plane/README.md, decision 0124).

   The sky slides down; each child's flyer sits along the bottom of the screen, right above where the child stands (free: step or lean and it
   follows, so children spread out by themselves and may cross). It fires stars upward by itself. Waves of things drift down in shapes (a line,
   a V, a zig-zag, a snake, a ring, a pair over each flyer); a star that lands pops one (or, for a sturdier thing, takes two). Some things drip
   soft drops: a flyer that meets one gets a squash and a boing, and loses nothing. Gift stars float down: fly into one for a triple shot or a
   star buddy, or (kind 'power') one step up: faster, faster still, then three shots. Each child's Super Star charges from their own stars that land (superStar.hits of them, counted from superStar.from: about
   two or three a round); once charged, both arms up fires it, and it pops everything on screen.
   Near the end a big friend arrives (the boss) whose shared bar only the children's shots fill: full, the finale shower; not full
   when a surprise of kind 'leave' comes, he gets away (0274). Each child keeps their own score (0088: the shell
   shows faces only in play when two or more play; the winner on the results stage).

   A Scroll game is data plus art, given to createScrollGame:
     { id, name, moods, unit, accent, secs, zones, beats: { first, every, last }, waveAt(k, t) -> { shape, kind, n },
       kinds: { [kind]: { hp, pts, r, vy, drips?, cheers? } }, gifts: [{ at, kind }], superStar: { from, hits, plan: [the seconds the checker reads] },
       boss: { at, hits (a number, or one for each number of players), superPoints, fan: { every: [first, last], spread } }, shower: { from, gap, kind }, surprises: [{ at, kind }], words: [{ at, text, moment? }],
       celebrate, hint, howTo, art, short? (false: a full 3:00 round with rests, 0070), beats.skip?(t) (no wave: a calm stretch), busy?, finishLine?, hideClock?,
       steer? ('side': the flyer sits above where the child stands; 'lean': it glides while they lean, tracking/lean.js), pod?: { y, k, hit } (the flyers' line and size, over POD), superWord?, superHint? (the Super Star's own name on screen; null: none), quiet? (no hint words in play), shotR? (the shots' size),
       dropTint? (a palette name); lives? (with knockOut: pops each child has; the last one and their pencil is out for the round, and when all are out the round is over: inst.over); scorePops? (false: points show as a small burst of colour, not a number); boss.leave? (once happy he floats up and away, so nothing overlaps him),
       heat? { secs, drop, speed, more, rate, shots, spark } (tougher for a child who is doing well, 0274: each child's heat goes 0 to 1 in secs of flying from fireBack.from on, and falls by drop when they are popped; at 1 the waves over them come speed quicker with `more` extra in them, and sparks at them come rate more often, `shots` more at once and spark faster),
       surprises of kind 'refill' (everyone gets a heart, and a child who is out comes back in),
       fireBack? { from, every: [min, max], ease? (the gaps times this, by how many are playing), vy, aim, max } (the things shoot blobs down at the nearest flyer: owner, 2026-12-09),
       kinds[k].hold? { y, secs, burst } (a mid-boss: it stops at y and sways, each dot scores, a Rainbow Burst takes burst hit points, after secs it cheers up anyway), kinds[k].fire? (it shoots this many times as often), kinds[k].move? (swoop | zig | loop | strafe | dive; a wave may give its own move),
       knockOut? { secs, safe } (a flyer hit by a blob or a drop, or flying into a thing, pops into confetti and flies back in secs later,
       keeping its score and charge; then safe seconds of blinking when nothing hits it. A Cosmic Cubo exception to "a knock is a soft boing", 0132) }
   A kind with ground: true sits on the scrolling ground (Cosmic Cubo's houses): it does not bob, and once done it stays where it is and scrolls
   on with the ground (th.done, th.by the seat whose shot finished it, th.doneAt when), so the art can draw it finished.
   The art draws: sky(g, c, W, H), thing(g, c, th, x, y, r), pop(c, x, y, r, u, p) (p.kind, p.seat), drop(c, x, y, r), splash(c, x, y, r, u), shot(c, x, y, r, fill, rot),
   gift(c, x, y, r, kind, t), pod(c, x, y, k, o), buddy(c, x, y, r, t), superStar(c, x, y, r, rot), boss(g, c, x, y, s), front(g, c, W, H) (optional).
   Positions are fractions of the picture (x of the width, y of the height); sizes and distances are in picture heights. Body points only
   (the hips' middle, from reach.js, and both wrists over the head, from tracking/arms-up.js); never the camera's picture. */
import { Juice, clamp, spreadOut } from '../common.js';
import { color } from '../assets/palette.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../../tracking/pose.js';
import { reaches } from '../reach.js';
import { ArmsUpWatch } from '../../tracking/arms-up.js';
import { LeanWatch } from '../../tracking/lean.js';
import { L } from '../../tracking/pose-shared.js';
import { MomentSlot } from '../moments.js';
import { sfx } from '../../audio/sound.js';
import { createFx } from '../../toolbox/juice.js';
import { awaySign } from '../../toolbox/avatar-art.js';
import { shown, unseen } from '../../tracking/away.js';

const TAU = Math.PI * 2;
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* the flyers: their line, size (picture heights; smaller with three or four), how the body's x maps to the screen (GAIN about the middle:
   a child need not walk to the edge of the room to reach the edge of the sky), and how fast the flyer follows (seconds) */
export const POD = { y: 0.84, k: [0.15, 0.15, 0.13, 0.12], gain: 1.6, edge: 0.08, tau: 0.12, hit: 0.055, apart: 0.09, over: 1.15 };      /* apart: two flyers are at least this far from each other */
/* the shots: one every FIRE.every seconds, how fast they climb (heights a second), their size; the triple's spread (widths a second) */
export const FIRE = { every: 0.3, vy: 1.5, r: 0.018, spread: 0.22, tripleFor: 8, buddyFor: 10 };
/* the stacking power-up (gift kind 'power', owner 2026-12-09, decision 0134): each one a child catches takes them a step up, kept all round
   (a knock-out keeps it too): the gap between shots is FIRE.every times POWER.gap[step]; from step POWER.triple on, three shots at a time */
export const POWER = { max: 3, gap: [1, 0.6, 0.4, 0.4], triple: 3 };
/* things arrive: they slide down at their kind's vy and reach ARRIVE.y on their beat (they come into view about two seconds before: the cue) */
export const ARRIVE = { y: 0.42, top: -0.1, bottom: 1.12 };
/* a shot only lands on a thing that has come this far down: before, four flyers popped whole waves over the top edge, and the sky looked empty */
export const SEEN = 0.05;
/* things that come close slide apart, at most this fast (heights a second), to this many times their sizes put together */
export const APART = { vy: 0.35, gap: 1.35 };
/* drops: dripped by a sturdy thing every DRIP.every seconds while it is on screen and not yet cheered; how fast they fall; their size */
export const DRIP = { every: 3.2, vy: 0.3, r: 0.022 };
/* fire back (spec.fireBack): the defaults */
export const FIREBACK = { from: 15, every: [2.6, 4.2], vy: 0.42, aim: 0.18, max: 3 };
/* knocked out (spec.knockOut): the defaults */
export const KNOCK = { secs: 2, safe: 1.5, touch: 0.6, drops: true };   /* touch: how much of a thing's size counts for flying into it; drops: false, a falling drop only boings (aimed blobs still pop) */
/* a bump: how long the squash lasts */
export const BUMP = { secs: 0.7 };
/* gift stars: how fast they fall, their size */
export const GIFT = { vy: 0.16, r: 0.045 };
/* the Super Star: how fast it rises, where it bursts, the share of the boss's bar it fills, its size */
export const SUPER = { vy: 1.3, burstY: 0.42, boss: 0.12, r: 0.09, out: 2 };      /* out: how fast its ring goes out (heights a second) */
/* the boss: where he waits, how long he takes to come in, his size (heights), the points a landed star is worth */
/* steering by leaning (spec.steer 'lean'): a lean of LEAN.full body widths or more moves the flyer LEAN.speed widths a second; under LEAN.dead
   it stays where it is. Far gentler than tracking/lean.js's own scale (0.3 to 0.85 body widths, wide enough to ignore a runner's sway): nobody
   runs here, and on the TV a child's natural sideways lean (about 10-15 degrees) is only 0.25-0.35 body widths, which that scale reads as
   almost nothing (owner: "lean to steer doesn't seem to be working at all"). When the hips drop out of sight the shoulders are read against
   where the hips were last seen (they do not move in a lean), slowly following the shoulders so a child who walks is not read as leaning. */
export const LEAN = { speed: 1.2, dead: 0.1, full: 0.4, hipFollow: 3, tiltK: 1.4 };
export const leanAmount = (raw) => { const a = Math.abs(raw); return a <= LEAN.dead ? 0 : Math.sign(raw) * Math.min(1, (a - LEAN.dead) / (LEAN.full - LEAN.dead)); };
/* the boss: where he waits, how long he takes to come in, his size (heights), the points a landed star is worth */
export const BOSS = { y: 0.36, enter: 2.5, s: 0.2 };

export function createScrollGame(spec){
  const game = {
    id: spec.id, moods: spec.moods || ['move'], unit: spec.unit || 'points', ...(spec.bestId && { bestId: spec.bestId }), name: spec.name, stars: spec.stars || 1, accent: spec.accent,
    secs: spec.secs, moves: [spec.steer === 'lean' ? 'lean' : 'side', 'reach'], noHands: true, type: 'scroll', finishLine: !!spec.finishLine, fps: spec.fps,
    cover: spec.cover, create(n){ return new ScrollGame(spec, n); },
    timeline(){ return timelineOf(spec); }
  };
  return game;
}

/* the beats: a wave reaches the flyers' sky every `every` seconds from `first` to `last` */
export const beatsOf = (spec) => { const out = []; for (let t = spec.beats.first; t <= spec.beats.last + 1e-9; t += spec.beats.every) if (!(spec.beats.skip && spec.beats.skip(t))) out.push(+t.toFixed(3)); return out; };
/* the calm stretches' drifting things (spec.busy: [{ t0, t1, every, kind, each? (one for each flyer) }]): when each one arrives (they ask for no move) */
export const busyOf = (spec) => { const out = []; for (const b of spec.busy || []) for (let t = b.t0 + b.every; t < b.t1 - 0.5; t += b.every) out.push({ t: +t.toFixed(3), kind: b.kind, each: b.each }); return out; };
/* the Super Star's asks for the pacing checker: when a child who lands their stars at the usual rate has it charged (superStar.plan, measured
   with the playtest rig), each moved onto the nearest beat */
export const superAsks = (spec) => { const out = [], b = beatsOf(spec); for (const t of spec.superStar.plan){ const near = b.reduce((a, x) => Math.abs(x - t) < Math.abs(a - t) ? x : a, b[0]); if (!out.includes(near)) out.push(near); } return out; };

/* The pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079): each beat asks for the step (cued 2 s ahead: the wave comes
   into view), except the beats where the Super Star is ready (arms up, cued when it charges); every scheduled surprise is a surprise. */
export function timelineOf(spec){
  const moments = [], cues = [], ups = superAsks(spec);
  for (const t of beatsOf(spec)){ const move = ups.includes(t) ? 'reach' : (spec.steer === 'lean' ? 'lean' : 'side'); moments.push({ t, move, kind: 'action' }); cues.push({ t: t - 2, move }); }
  for (const s of spec.surprises) moments.push({ t: s.at, move: s.kind, kind: 'surprise' });
  moments.push({ t: spec.celebrate, move: 'celebrate', kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  for (const b of busyOf(spec)) moments.push({ t: b.t, move: 'watch', kind: 'busy', dur: 2 });
  moments.sort((a, b) => a.t - b.t);
  return { secs: spec.secs, short: spec.short !== false, zones: spec.zones.map(z => ({ ...z })), moments, moves: { main: spec.steer === 'lean' ? 'lean' : 'side', extra: ['reach'] }, cues };
}

/* where a wave's things start, relative to (cx, 0): [dx, dy] for each, in widths and heights (dy up is negative: they come in later) */
export function shapeOf(shape, n, cx, A = 16 / 9){
  const out = [];
  if (shape === 'line'){ for (let i = 0; i < n; i++) out.push([0.12 + 0.76 * (n === 1 ? 0.5 : i / (n - 1)) - cx, 0]); }
  else if (shape === 'v'){ for (let i = 0; i < n; i++){ const k = Math.ceil(i / 2), d = i % 2 ? -1 : 1; out.push([d * k * 0.07, -k * 0.07]); } }
  else if (shape === 'zig'){ for (let i = 0; i < n; i++) out.push([0.12 + 0.76 * (n === 1 ? 0.5 : i / (n - 1)) - cx, i % 2 ? -0.08 : 0]); }
  else if (shape === 'snake'){ for (let i = 0; i < n; i++) out.push([Math.sin(i * 0.9) * 0.1, -i * 0.085]); }
  else if (shape === 'ring'){ for (let i = 0; i < n; i++){ const a = i / n * TAU; out.push([Math.cos(a) * 0.09 / A * 1.6, Math.sin(a) * 0.09 - 0.09]); } }
  else for (let i = 0; i < n; i++) out.push([(i - (n - 1) / 2) * 0.06, 0]);
  return out;
}

class ScrollGame {
  constructor(spec, players){
    this.spec = spec; this.art = spec.art; this.pod = { ...POD, ...(spec.pod || {}) };
    this.players = players;
    this.secs = spec.secs;
    this.rand = rng(spec.seed || 41);
    this.t = 0; this.over = false;
    this.score = Array.from({ length: MAX_PLAYERS }, () => 0);
    this.popped = Array.from({ length: MAX_PLAYERS }, () => 0);
    this.reach = reaches(MAX_PLAYERS); this.armsUp = new ArmsUpWatch(); this.leanW = new LeanWatch(); this.steer = spec.steer || 'side';
    this.lives = spec.lives || 0; this.soloLives = spec.soloLives || 0; this.fireBack = spec.fireBack ? { ...FIREBACK, ...spec.fireBack } : null; this.knock = spec.knockOut ? { ...KNOCK, ...spec.knockOut } : null;
    this.pods = Array.from({ length: MAX_PLAYERS }, (_, i) => ({ x: 0.5, seen: false, fire: i * 0.07, bump: 0, out: 0, safe: 0, knocks: 0, lives: spec.lives || 0, power: 0, heat: 0, triple: 0, buddy: 0, charge: 0, supers: 0, glow: 0, up: 0, over: 0, tilt: 0, lastX: 0.5 }));
    this.things = []; this.shots = []; this.drops = []; this.gifts = []; this.supers = []; this.pops = []; this.splashes = [];
    this.beats = beatsOf(spec); this.waved = new Set(); this.fired = new Set(); this.nid = 0; this.shotN = 0; this.turn = 0;
    this.boss = null; this.cheer = 0; this.showerN = 0; this.celebrated = null;
    this.say = { icon: '', text: spec.quiet ? '' : spec.hint(1), t: 0 };
    this.shotR = spec.shotR || FIRE.r;
    this.j = new Juice(); this.moment = new MomentSlot(); this.fx = null;
    this.reduced = reducedMotion();
    this.hidePlayers = false; this.superSaid = false;
    this.dims = { W: 1920, H: 1080 };
  }

  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _present(){ const out = []; for (let i = 0; i < this.players; i++) if (this._here(i)) out.push(i); return out; }
  podK(){ return this.pod.k[clamp(this.players, 1, 4) - 1]; }

  step(dt, W, H){
    this.t += dt; this.say.t += dt; this.dims = { W, H };
    const t = this.t, A = W / H;
    if (t >= this.secs) this.over = true;
    this.j.step(dt); this.moment.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 7, reduced: this.reduced });
    this.fx.step(dt);
    const here = this._present();
    if (t < 1 && here.length && !this.spec.quiet) this.say.text = this.spec.hint(here.length);
    this.armsUp.step(dt, pose.players, this.players);
    if (this.steer === 'lean') this.leanW.step(dt, pose.players, this.players);
    for (let i = 0; i < this.players; i++){ const p = pose.players[i]; if (p && p.present) this.reach[i].step(dt, p, pose.mouse.active); }
    this._pods(dt, here);
    this._events(here, W, H);
    this._waves(here, A);
    this._fire(dt, here);
    this._move(dt, A, W, H);
    this._bossStep(dt, here, W, H);
    this._shower(here);
  }

  /* each flyer follows its child: the hips' middle, spread about the middle of the picture by POD.gain */
  _pods(dt, here){
    const k = 1 - Math.exp(-dt / POD.tau);
    const wants = here.map((i) => {
      const pd = this.pods[i], r = this.reach[i];
      const bx = pose.mouse.active && i === 0 ? pose.mouse.x : r.ready ? r.x : pose.players[i].centre.x;
      const there = clamp(0.5 + (bx - 0.5) * POD.gain, POD.edge, 1 - POD.edge);
      if (!pd.seen){ pd.x = there; pd.seen = true; pd.want = there; }
      /* leaning: the flyer glides while the child leans (the mouse still puts it where it points); stepping: it sits above where they stand */
      let want = there;
      if (this.steer === 'lean' && !(pose.mouse.active && i === 0)){ pd.want = clamp((pd.want ?? pd.x) + leanAmount(this._leanRaw(i, dt)) * LEAN.speed * dt, POD.edge, 1 - POD.edge); want = pd.want; }
      return want;
    });
    /* they may pass each other, but never sit on top of each other (a flyer passes only when its child means it: well past the other, not a wobble) */
    spreadOut(wants, POD.apart, POD.edge, 1 - POD.edge, here.map((i, n) => wants[n] + clamp(this.pods[i].x - wants[n], -0.03, 0.03)));
    here.forEach((i, n) => {
      const pd = this.pods[i];
      pd.lastX = pd.x; pd.x += (wants[n] - pd.x) * k;
      pd.tilt += (clamp((pd.x - pd.lastX) / Math.max(dt, 1e-3) * 0.6, -0.3, 0.3) - pd.tilt) * Math.min(1, dt * 8);
      if (pd.out > 0){ pd.out -= dt; if (pd.out <= 0){ pd.out = 0; pd.safe = this.knock.safe; } } else pd.safe = Math.max(0, pd.safe - dt);
      pd.bump = Math.max(0, pd.bump - dt); if (this.spec.heat && this.t >= this.fireBack.from && pd.out <= 0) pd.heat = Math.min(1, pd.heat + dt / this.spec.heat.secs);
      pd.triple = Math.max(0, pd.triple - dt); pd.buddy = Math.max(0, pd.buddy - dt);
      const ready = this._ready(i);
      pd.glow += ((ready ? 1 : 0) - pd.glow) * Math.min(1, dt * 4);
      const a = this.armsUp.out[i], up = !!(a && a.up);
      pd.up += ((up ? 1 : 0) - pd.up) * Math.min(1, dt * 10);
      if (ready && a && a.fired) this._super(i);
    });
    this._rise(dt, here);
  }
  /* a flyer's height in the picture: where two would be on top of each other, one flies over the other (OVER of their size higher) until they are past */
  _podY(i){ return this.pod.y - this.pods[i].over; }
  _rise(dt, here){
    const lift = this.podK() * POD.over;
    here.forEach((i, n) => {
      const to = here.slice(0, n).reduce((m, j) => { const near = clamp((POD.apart - Math.abs(this.pods[i].x - this.pods[j].x)) / 0.04, 0, 1); return near ? Math.max(m, this.pods[j].over + lift * near) : m; }, 0);
      this.pods[i].over += (to - this.pods[i].over) * Math.min(1, dt * 10);
    });
  }
  /* how far child i leans, in body widths. Two cues, the stronger one wins (owner, 2026-12-09, on the TV: "lean to steer doesn't seem to work at all"):
     - the shoulders against the hips (LeanWatch's smoothed reading; with the hips out of sight, the shoulders against where the hips were last seen,
       or, if they never were, where the shoulders stood);
     - the tilt of the shoulder line: leaning sideways drops the shoulder you lean toward. This needs no hips at all, and the camera model often
       pulls its guess of the hips along with the shoulders, which hides the first cue. LEAN.tiltK turns the tilt (rise over run) into body widths
       (a torso about 1.4 shoulder widths long, so a lean of angle a moves the shoulders 1.4 sin a widths and tilts the line by tan a).
     A step sideways moves hips and shoulders together and keeps the shoulders level: neither cue. */
  _leanRaw(i, dt){
    const ln = this.leanW.out[i], pd = this.pods[i], p = pose.players[i], lm = p && p.lm;
    const pt = (k) => lm && lm[k] && (lm[k].v ?? lm[k].visibility ?? 1) >= 0.4 ? lm[k] : null;
    const ls = pt(L.L_SHOULDER), rs = pt(L.R_SHOULDER);
    let hip = 0;
    if (ln && ln.ok){ const lh = pt(L.L_HIP), rh = pt(L.R_HIP); if (lh && rh) pd.hipX = (lh.x + rh.x) / 2; hip = ln.raw; }
    else if (ls && rs){
      const sm = (ls.x + rs.x) / 2, span = Math.max(Math.abs(rs.x - ls.x) * 16 / 9, 0.2 * (p.scale || 0.3));
      if (pd.hipX == null) pd.hipX = sm;
      pd.hipX += (sm - pd.hipX) * Math.min(1, dt / LEAN.hipFollow);
      const raw = (sm - pd.hipX) * 16 / 9 / span;
      pd.leanV = (pd.leanV || 0) + (raw - (pd.leanV || 0)) * Math.min(1, dt / 0.09);
      hip = pd.leanV;
    } else pd.leanV = 0;
    let tilt = 0;
    if (ls && rs){
      const [a, b] = ls.x <= rs.x ? [ls, rs] : [rs, ls], run = Math.max((b.x - a.x) * 16 / 9, 0.02);
      const raw = clamp((b.y - a.y) / run, -1, 1) * LEAN.tiltK;      /* the right-hand shoulder lower: a lean to the picture's right */
      pd.tiltV = (pd.tiltV || 0) + (raw - (pd.tiltV || 0)) * Math.min(1, dt / 0.09);
      tilt = pd.tiltV;
    } else pd.tiltV = 0;
    return Math.abs(tilt) > Math.abs(hip) ? tilt : hip;
  }
  /* the Super Star: one big smiling star rises from the flyer and bursts mid-sky */
  _ready(i){ return this.pods[i].charge >= 0.999 && this.t < this.secs - 0.5; }
  /* a star of this child's landed: it charges their Super Star (from superStar.from: the warm-up teaches the step only) */
  _charge(seat, w = 1){ if (this.t >= this.spec.superStar.from && !this.supers.some(s => s.seat === seat && !s.burst)) this.pods[seat].charge = Math.min(1, this.pods[seat].charge + w / this._hitsNeeded()); }
  /* landed stars a charge takes: a number, or one for each number of players (a child alone has every target to themselves) */
  _hitsNeeded(){ return this._team(this.spec.superStar.hits); }
  /* a number, or the one for how many are playing */
  _team(v){ return Array.isArray(v) ? v[clamp(this._present().length, 1, v.length) - 1] : v; }
  _super(i){
    const pd = this.pods[i];
    pd.charge = 0; pd.supers++;
    this.supers.push({ seat: i, x: pd.x, y: this._podY(i) - this.podK() * 0.6, t: 0 });
    sfx.whoosh?.(); sfx.sparkles?.();
    if (!this.superSaid){ this.superSaid = true; if (this.spec.superWord !== null) this.moment.say(this.spec.superWord || 'Super Star!', { warn: false }); }
  }
  _burst(s, W, H){
    s.ring = 0; s.past = new Set();
    for (const d of this.drops){ this.pops.push({ x: d.x, y: d.y, r: d.r * 1.4, u: 0, kind: 'drop' }); }
    this.drops = [];
    this.fx.confetti(s.x * W, SUPER.burstY * H, 40, 1.2); this.j.kick(6); sfx.tada?.(1);
  }
  /* its ring goes out over the whole sky, and each thing goes as the ring gets to it */
  _ring(s, dt, W, H){
    s.ring += SUPER.out * dt;
    const at = (o) => !s.past.has(o) && Math.hypot((o.x - s.x) * W / H, o.y - SUPER.burstY) < s.ring && s.past.add(o);
    let pts = 0;
    for (const th of this.things){
      if (th.done || th.y < -0.05 || th.y > 1 || !at(th)) continue;
      const hold = this.spec.kinds[th.kind].hold;
      if (hold && th.hp > (hold.burst || 8)){ th.hp -= hold.burst || 8; th.flash = 1; pts += hold.burst || 8; continue; }
      pts += this._pop(th, s.seat, W, H, true);
    }
    if (this.boss && this.boss.state === 'on' && at(this.boss)){ this.cheer = Math.min(1, this.cheer + SUPER.boss); pts += this.spec.boss.superPoints || 5; this.boss.flash = 1; }
    this.score[s.seat] += pts;
  }

  /* the words, the gifts and the surprises */
  _events(here, W, H){
    const sp = this.spec;
    sp.words.forEach((w, n) => {
      if (this.t < w.at || this.fired.has('w' + n)) return;
      this.fired.add('w' + n);
      if (w.at <= 0) return;
      if (w.moment) this.moment.say(w.text); else this.say = { icon: '', text: w.text, t: 0 };
    });
    sp.gifts.forEach((g, n) => {
      if (this.t < g.at || this.fired.has('g' + n)) return;
      this.fired.add('g' + n);
      /* over each child in turn (a gift for everyone: one per child, spread out) */
      const seats = here.length ? here : [0];
      const xs = spreadOut(seats.map(i => clamp(this.pods[i].x + (this.rand() - 0.5) * 0.1, 0.1, 0.9)), 0.11, 0.1, 0.9);
      for (const x of xs) this.gifts.push({ x, y: ARRIVE.top, kind: g.kind, t: 0 });
      sfx.giftIn?.();
    });
    sp.surprises.forEach((s, n) => {
      if (this.t < s.at || this.fired.has('s' + n)) return;
      this.fired.add('s' + n);
      if (s.kind === 'boss') this._bossIn();
      else if (s.kind === 'giggle' && this.boss){ this.boss.giggle = 1.6; sfx.happy?.(); }
      else if (s.kind === 'leave' && this.boss && this.boss.state === 'on'){ this.boss.state = 'away'; this.boss.giggle = 9; sfx.whoosh?.(); }
      else if (s.kind === 'refill') this._refill(here, W, H);
      else if (s.kind === 'golden'){ const k = this.spec.kinds[s.thing]; for (const i of (here.length ? here : [0])) this._thing(s.thing, clamp(this.pods[i].x + (this.rand() - 0.5) * 0.12, 0.08, 0.92), this.t + 2.6, 0, k); sfx.goldenAppears?.(); }
      else if (s.kind === 'snake'){ this._wave({ shape: s.shape || 'snake', kind: s.thing || 'balloon', n: s.n || 9 }, here, this.t + 2.4, 16 / 9); sfx.twinkle?.(); }
      else if (s.kind === 'rainbow'){ sfx.rainbow?.(); }
    });
    (this.busy || (this.busy = busyOf(sp))).forEach((b, n) => {
      if (this.fired.has('b' + n)) return;
      const k = sp.kinds[b.kind], lead = (ARRIVE.y - ARRIVE.top) / k.vy;
      if (this.t < b.t - lead) return;
      this.fired.add('b' + n);
      const seats = here.length ? here : [0];
      /* (one for each flyer in Cosmic Cubo's calm stretches: shared, a child of four waited half a minute for theirs) */
      for (const i of b.each ? seats : [seats[n % seats.length]]) this._thing(b.kind, clamp(this.pods[i].x + (this.rand() - 0.5) * 0.3, 0.08, 0.92), b.t, 0, k);
    });
    if (this.t >= sp.celebrate && this.celebrated == null && this.boss?.state !== 'away'){
      this.celebrated = this.t;
      for (const [x, y] of [[0.22, 0.35], [0.5, 0.25], [0.78, 0.35]]) this.fx.confetti(W * x, H * y, 50, 1.4);
      this.j.kick(8); sfx.hooray?.();
    }
  }
  /* a calm stretch brings everyone a heart, and a child who is out comes back in with it (as Ninja Course's flags do) */
  _refill(here, W, H){
    for (const i of here){
      const pd = this.pods[i], most = pd.solo ? this.soloLives : this.lives;
      if (pd.done){ pd.done = false; pd.out = 0.45; } else if (pd.lives >= most) continue;
      pd.lives++; this.j.burst(pd.x * W, this.pod.y * H, color('ui.gold'), 14, 0.9);
    }
    sfx.gold?.();
  }

  /* the waves: each beat's wave is made so its middle reaches ARRIVE.y on its beat */
  _waves(here, A){
    const sp = this.spec;
    this.beats.forEach((at, k) => {
      if (this.waved.has(k)) return;
      const w = sp.waveAt(k, at, this); if (!w){ this.waved.add(k); return; }
      const kind = sp.kinds[w.kind], lead = (ARRIVE.y - ARRIVE.top) / kind.vy;
      if (this.t < at - lead) return;
      this.waved.add(k);
      /* a wave for each flyer (one for two in the warm-up), spread over the beat: four would clear one before anybody saw it */
      const waves = this.spec.heat && w.shape !== 'pair' ? Math.max(1, Math.ceil(here.length / (at < this.fireBack.from ? 2 : 1))) : 1;
      for (let i = 0; i < waves; i++) this._wave(w, here, at + i * this.spec.beats.every / waves, A);
    });
  }
  _wave(w, here, at, A){
    /* the better the child it comes over is doing, the quicker the wave and the more there are in it (spec.heat) */
    const kindAt = (i) => { const k = this.spec.kinds[w.kind]; return { ...k, vy: k.vy * (1 + this._hot(i, 'speed')) }; };
    const seats = here.length ? here : [0];
    if (w.shape === 'pair'){
      for (const i of seats){ for (const d of [-1, 1]) this._thing(w.kind, clamp(this.pods[i].x + d * 0.045, 0.06, 0.94), at, 0, kindAt(i), null, w.move); }
      return;
    }
    /* centred over the next child in turn, so everybody gets waves */
    const seat = seats[this.turn++ % seats.length], cx = clamp(this.pods[seat].x, 0.18, 0.82), n = w.n + (this.spec.kinds[w.kind].hold ? 0 : Math.round(this._hot(seat, 'more')));      /* (one mid-boss, always) */
    for (const [dx, dy] of shapeOf(w.shape, n, cx, A)) this._thing(w.kind, clamp(cx + dx, 0.05, 0.95), at, dy, kindAt(seat), w.shape === 'snake' ? cx : null, w.move);
  }
  _thing(kind, x, at, dy, k, snakeX = null, move = null){
    const y = ARRIVE.y - k.vy * (at - this.t) + dy;
    this.things.push({ id: this.nid++, kind, x, x0: x, y, vy: k.vy, r: k.r, hp: k.hold ? this._team(k.hp) : k.hp, pts: k.pts, t: 0, flash: 0, done: false, happy: false, drip: DRIP.every * (0.3 + this.rand() * 0.7), snakeX, nudge: 0, ph: this.rand() * TAU, move: move || k.move || null });
  }
  /* how a thing moves across as it comes down (spec kinds[k].move, or a wave's move): swoop (a wide swing), zig (sharp side to side), loop
     (loop-the-loops), strafe (right across the sky and back), dive (slow, then quick toward the nearest flyer) */
  _path(th, dt, here){
    const t = th.t, ph = th.ph;
    switch (th.move){
      case 'swoop': return th.x0 + Math.sin(t * 1.8 + ph) * 0.13;
      case 'zig': { const u = (t * 0.7 + ph) % 2; return th.x0 + (u < 1 ? u * 2 - 1 : 3 - u * 2) * 0.11; }
      case 'loop': th.y += Math.cos(t * 2.6 + ph) * 0.22 * dt; return th.x0 + Math.sin(t * 2.6 + ph) * 0.07;
      case 'strafe': return 0.5 + Math.sin(t * 0.8 + ph) * 0.4;
      case 'dive': { if (th.y > 0.3 && here.length){ let best = here[0]; for (const i of here) if (Math.abs(this.pods[i].x - th.x0) < Math.abs(this.pods[best].x - th.x0)) best = i; th.x0 += clamp(this.pods[best].x - th.x0, -0.25 * dt, 0.25 * dt); } return th.x0; }
      default: return th.x0 + Math.sin(t * 1.3 + ph) * 0.012;
    }
  }

  /* points gained show as the shared pop-up (0092), or with scorePops: false as a small burst of the child's colour and gold, bigger for more
     (Cosmic Cubo, owner 2026-12-09: "The plus 1 and plus 3 are annoying ... Just a small colorful burst?") */
  _scored(x, y, pts, seat, level){
    if (this.spec.scorePops !== false){ this.j.score(x, y, pts, { color: PLAYER_COLORS[seat], level }); return; }
    this.j.burst(x, y, PLAYER_COLORS[seat], 4 + level * 3, 0.35 + level * 0.12);
    this.j.burst(x, y, color('ui.gold'), 1 + level * 2, 0.3 + level * 0.1);
  }

  /* every present flyer fires on its own */
  _fire(dt, here){
    for (const i of here){
      const pd = this.pods[i];
      pd.fire -= dt;
      if (pd.fire > 0 || this.t >= this.secs) continue;
      if (pd.out > 0){ pd.fire = FIRE.every; continue; }
      pd.fire += FIRE.every * POWER.gap[pd.power];
      const y = this._podY(i) - this.podK() * 0.62;
      this.shots.push({ seat: i, x: pd.x, y, vx: 0, rot: this.rand() * TAU, n: this.shotN++ });
      if (pd.triple > 0 || pd.power >= POWER.triple) for (const d of [-1, 1]) this.shots.push({ seat: i, x: pd.x, y, vx: d * FIRE.spread, rot: this.rand() * TAU, n: this.shotN++ });
      if (pd.buddy > 0) this.shots.push({ seat: i, x: pd.x + this.podK() * 0.9 / (this.dims.W / this.dims.H), y: y - this.podK() * 0.5, vx: 0, rot: 0, n: this.shotN++ });
    }
  }

  /* no thing drifts over another: when two come close each is nudged half the way out (`nudge`, added to its path); one that holds its place in the sky stays, and the other goes all the way */
  _apart(dt, A){
    const on = this.things.filter(th => !th.done && !th.happy && !th.flee && !this.spec.kinds[th.kind].ground), holds = (th) => th.held != null;
    for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++){
      const a = on[i], b = on[j], reach = (a.r + b.r) * APART.gap, dy = Math.abs(a.y - b.y); if (dy >= reach) continue;
      const dx = (b.x - a.x) * A, need = Math.sqrt(reach * reach - dy * dy) - Math.abs(dx); if (need <= 0) continue;
      const step = Math.min(need / 2, APART.vy * dt) / A * (dx < 0 ? -1 : 1);
      if (!holds(a)) a.nudge -= holds(b) ? step * 2 : step;
      if (!holds(b)) b.nudge += holds(a) ? step * 2 : step;
    }
  }
  /* (and none in front of the boss) */
  _offBoss(dt, A){
    const b = this.boss; if (!b || b.state !== 'on') return;
    for (const th of this.things){ const dx = (th.x - b.x) * A; if (Math.abs(th.y - b.y) < BOSS.s + th.r && Math.abs(dx) < BOSS.s * 0.8 + th.r) th.nudge += APART.vy * 2 * dt / A * (dx < 0 ? -1 : 1); }
  }
  _move(dt, A, W, H){
    const k = this.podK(), here = this._present();
    this._apart(dt, A); this._offBoss(dt, A);
    for (const th of this.things){
      th.t += dt; th.flash = Math.max(0, th.flash - dt * 4);
      if (th.happy){ th.y -= 0.2 * dt; th.x += Math.sin(th.t * 2 + th.ph) * 0.02 * dt; if (th.y < -0.2) th.gone = true; continue; }
      if (th.flee){ th.y -= 0.35 * dt; if (th.y < -0.3) th.gone = true; continue; }
      const kind = this.spec.kinds[th.kind];
      th.y += th.vy * dt * (th.move === 'dive' ? (th.y < 0.3 ? 0.5 : 2.2) : 1);
      if (kind.hold && th.y >= kind.hold.y){
        /* a mid-boss: it stops at hold.y and sways across the sky; every dot that lands scores; after hold.secs it cheers up anyway (nothing is lost) */
        th.y = kind.hold.y; th.held = (th.held || 0) + dt; th.x = clamp(0.5 + Math.sin(th.held * 0.55 + th.ph) * 0.3, 0.12, 0.88);
        if (th.held >= kind.hold.secs && !th.done){ if (kind.cheers) this._pop(th, th.lastSeat ?? 0, W, H, true); else { th.done = true; th.flee = true; sfx.whoosh?.(); } }
      } else if (th.move && th.snakeX == null) th.x = clamp(this._path(th, dt, here), 0.04, 0.96);
      else th.x = th.snakeX != null ? clamp(th.x0 + Math.sin(th.y * 9 + th.ph * 0) * 0.04, 0.04, 0.96) : kind.ground ? th.x0 : th.x0 + Math.sin(th.t * 1.3 + th.ph) * 0.012;
      if (th.held == null) th.x = clamp(th.x + th.nudge, 0.04, 0.96);
      if (th.y > ARRIVE.bottom) th.gone = true;
      if (this.fireBack && !kind.ground && !th.done && th.y > 0.04 && th.y < 0.6 && this.t >= this.fireBack.from && this.t < this.secs - 1){
        const often = (kind.fire || 1) * (1 + this._hot(this._nearest(th.x, here), 'rate'));
        if (th.fb == null) th.fb = this._fbGap() * (0.25 + this.rand() * 0.35) / often;
        th.fb -= dt; if (th.fb <= 0){ th.fb = this._fbGap() / often; this._shoot(th.x, th.y + th.r * 0.9, here, !!kind.fire); }
      }
      if (kind.drips && !th.done && th.y > 0.02 && th.y < 0.7){ th.drip -= dt; if (th.drip <= 0){ th.drip = DRIP.every; this.drops.push({ x: th.x, y: th.y + th.r * 1.1, r: DRIP.r, vy: DRIP.vy }); } }
    }
    for (const s of this.shots){
      s.y -= FIRE.vy * dt; s.x += s.vx * dt; s.rot += dt * 6;
      if (s.y < -0.05 || s.x < -0.05 || s.x > 1.05){ s.gone = true; continue; }
      for (const th of this.things){
        if (th.done || th.happy || th.y < SEEN) continue;
        if (Math.hypot((th.x - s.x) * A, th.y - s.y) < th.r + this.shotR){ s.gone = true; this._hit(th, s.seat, W, H); break; }
      }
      if (!s.gone && this.boss && this.boss.state === 'on'){
        /* (each lands somewhere on him, from his feet to his forehead) */
        const b = this.boss, dx = (s.x - b.x) * A / BOSS.s, land = b.y + BOSS.s * (0.75 - 1.3 * (s.n * 0.618 % 1));
        if (Math.abs(dx) < 1.5 && s.y < land && s.y > land - BOSS.s * 0.5){ s.gone = true; this._splat(s.seat, clamp(dx, -0.45, 0.45), land - b.y); this._bossHit(s.seat); }
      }
    }
    for (const d of this.drops){
      d.y += d.vy * dt; d.x += (d.vx || 0) * dt;
      if (d.y > 1.05 || d.x < -0.05 || d.x > 1.05){ d.gone = true; continue; }
      for (const i of here){
        const pd = this.pods[i];
        if (this.knock && (d.aimed || this.knock.drops !== false)){ if (pd.out <= 0 && pd.safe <= 0 && Math.hypot((pd.x - d.x) * A, this._podY(i) - d.y) < this.pod.hit + d.r){ d.gone = true; this._knockOut(i, W, H, d.aimed ? 'blob' : 'drop'); break; } continue; }
        if (Math.hypot((pd.x - d.x) * A, this._podY(i) - d.y) < this.pod.hit + d.r && pd.bump <= 0){ d.gone = true; pd.bump = BUMP.secs; this.splashes.push({ x: d.x, y: d.y, r: d.r, u: 0 }); sfx.boing?.(1); this.j.burst(d.x * W, d.y * H, color(this.spec.dropTint || 'sea.sunlit'), 6, 0.5); break; }
      }
    }
    if (this.knock) for (const i of here){
      const pd = this.pods[i]; if (pd.out > 0 || pd.safe > 0) continue;
      for (const th of this.things){
        if (th.done || th.happy || this.spec.kinds[th.kind].ground) continue;
        if (Math.hypot((pd.x - th.x) * A, this._podY(i) - th.y) < this.pod.hit + th.r * this.knock.touch){
          if (this.t >= this.fireBack.from) this._knockOut(i, W, H, 'thing');
          else if (pd.bump <= 0){ pd.bump = BUMP.secs; th.done = th.flee = true; sfx.boing?.(1); }      /* still learning to steer: only a boing, and it swims back up (0274) */
          break;
        }
      }
    }
    for (const g of this.gifts){
      g.t += dt; g.y += GIFT.vy * dt; g.x += Math.sin(g.t * 2) * 0.01 * dt;
      if (g.y > 1.05){ g.gone = true; continue; }
      for (const i of here){
        const pd = this.pods[i];
        if (pd.out <= 0 && Math.hypot((pd.x - g.x) * A, this._podY(i) - g.y) < k * 0.7 + GIFT.r){ g.gone = true; if (g.kind === 'power') pd.power = Math.min(POWER.max, pd.power + 1); else if (g.kind === 'triple') pd.triple = FIRE.tripleFor; else pd.buddy = FIRE.buddyFor; this.j.burst(g.x * W, g.y * H, color('ui.gold'), 12, 0.9); sfx.gold?.(); break; }
      }
    }
    for (const s of this.supers){
      s.t += dt; s.y -= SUPER.vy * dt;
      if (s.y <= SUPER.burstY && !s.burst){ s.burst = true; this._burst(s, W, H); }
      if (s.burst){ this._ring(s, dt, W, H); if (s.ring > 2) s.gone = true; }
    }
    for (const p of this.pops){ p.u += dt * (p.seat == null ? 2.2 : 1.3); if (p.u >= 1) p.gone = true; }
    for (const p of this.splashes){ p.u += dt * 2.5; if (p.u >= 1) p.gone = true; }
    const live = (a) => a.filter(o => !o.gone);
    this.things = live(this.things); this.shots = live(this.shots); this.drops = live(this.drops); this.gifts = live(this.gifts); this.supers = live(this.supers); this.pops = live(this.pops); this.splashes = live(this.splashes);
  }
  /* fire back: the gap before a thing's next blob, and a blob aimed down at the nearest flyer (sideways speed capped by aim; at most max on screen per flyer) */
  _fbGap(){ const [a, b] = this.fireBack.every; return (a + this.rand() * (b - a)) * this._team(this.fireBack.ease || 1); }
  _shoot(x, y, here, big = false){
    const fb = this.fireBack, best = this._nearest(x, here); if (best == null) return;
    const room = here.filter(i => this.pods[i].out <= 0).reduce((n, i) => n + fb.max + Math.round(this._hot(i, 'shots')), big ? 2 : 0);
    if (this.drops.filter(d => d.aimed).length < room) this._spark(x, y, best);
  }
  /* the flyer still in the air nearest to x, or null; and what a child's heat adds of spec.heat[what] */
  _nearest(x, here){ return here.filter(i => this.pods[i].out <= 0).reduce((a, i) => a == null || Math.abs(this.pods[i].x - x) < Math.abs(this.pods[a].x - x) ? i : a, null); }
  _hot(i, what){ return i == null ? 0 : (this.spec.heat?.[what] || 0) * this.pods[i].heat; }
  _spark(x, y, to, side = 0){
    const fb = this.fireBack, vy = fb.vy * (1 + this._hot(to, 'spark')), tFly = Math.max(0.3, (this.pod.y - y) / vy);
    this.drops.push({ x, y, r: DRIP.r, vy, vx: clamp((this.pods[to].x - x) / tFly, -fb.aim, fb.aim) + side, aimed: true, to, x0: x });
    sfx.pop?.(0.4);
  }
  /* knocked out: the flyer pops into confetti in the child's colour and flies back in a moment later; nothing is taken away */
  _knockOut(i, W, H, why = 'blob'){
    const pd = this.pods[i];
    pd.out = this.knock.secs; pd.knocks++; if (this.spec.heat) pd.heat = Math.max(0, pd.heat - this.spec.heat.drop);
    /* lives (spec.lives, owner 2026-12-09, decision 0138): each pop takes one; the last one and that child's pencil is done for the round (it does
       not come back). When every child here is done, the round is over (the shell's own "Finished!" and results). */
    /* a child playing alone (the only one here when popped) gets spec.soloLives instead, topped up once (Cosmic Cubo, the playtest 2026-12-11: with three a lone child was out at about 84 s of 180) */
    if (this.lives && this.soloLives > this.lives && !pd.solo && this._present().length <= 1){ pd.solo = true; pd.lives += this.soloLives - this.lives; }
    if (this.lives){ pd.lives = Math.max(0, pd.lives - 1); if (!pd.lives){ pd.out = 1e9; /* (out for good: a long finite wait, not Infinity, so the state stays a plain number) */ pd.done = true; pd.charge = 0; if (this._present().every(j => this.pods[j].done)) this.over = true; } } pd.bump = 0; (pd.why || (pd.why = {}))[why] = (pd.why[why] || 0) + 1;
    this.fx.confetti(pd.x * W, this._podY(i) * H, 28, 0.9); this.j.burst(pd.x * W, this._podY(i) * H, PLAYER_COLORS[i], 14, 0.8);
    this.splashes.push({ x: pd.x, y: this._podY(i), r: DRIP.r * 2, u: 0 }); sfx.boing?.(0.6);
  }
  _hit(th, seat, W, H){
    th.hp--; th.flash = 1; th.lastSeat = seat; this._charge(seat);
    if (this.spec.kinds[th.kind].hold)this.score[seat] += 1;
    if (th.hp > 0){ sfx.pat?.(); return; }
    this._pop(th, seat, W, H, false);
  }
  /* a thing popped (a balloon) or cheered (a cloud: it turns happy and floats away); its points to the child whose star it was */
  _pop(th, seat, W, H, quiet){
    const kind = this.spec.kinds[th.kind];
    th.done = true; th.by = seat; th.doneAt = this.t;
    if (kind.cheers){ th.happy = true; sfx.twinkle?.(); this.pops.push({ x: th.x, y: th.y, r: th.r, u: 0, kind: th.kind, seat, cheer: true }); }
    else { if (!kind.ground) th.gone = true; this.pops.push({ x: th.x, y: th.y, r: th.r, u: 0, kind: th.kind, seat, th: kind.ground ? th : null }); sfx.pop?.(0.7); }
    this.popped[seat]++;
    if (!quiet){ this.score[seat] += th.pts; this._scored(th.x * W, (th.y - th.r * 1.5) * H, th.pts, seat, th.pts >= 3 ? 2 : 1); }
    return th.pts;
  }

  /* ---------- the boss ---------- */
  _bossIn(){ this.boss = { x: 0.5, y: -0.3, state: 'in', t: 0, flash: 0, giggle: 0, fan: 1, hits: this._team(this.spec.boss.hits) }; sfx.grumble?.(); }
  /* paint on the boss (dx, dy from his middle, in his sizes and in heights): it stays on him a moment */
  _splat(seat, dx, dy){ this.pops.push({ x: dx, y: dy, r: BOSS.s * 0.17, u: 0, seat, on: this.boss }); }
  _bossHit(seat){
    const b = this.boss;
    this.cheer = Math.min(1, this.cheer + 1 / b.hits); b.flash = 1; this._charge(seat, this.spec.superStar.bossWeight ?? 1);
    this.score[seat] += 1;
  }
  _bossStep(dt, here, W, H){
    const b = this.boss; if (!b) return;
    const sp = this.spec.boss;
    b.t += dt; b.flash = Math.max(0, b.flash - dt * 5); b.giggle = Math.max(0, b.giggle - dt);
    if (b.state === 'in'){ b.y = -0.3 + (BOSS.y + 0.3) * Math.min(1, b.t / BOSS.enter); if (b.t >= BOSS.enter) b.state = 'on'; }
    if (b.state === 'on'){
      b.x = 0.5 + Math.sin(b.t * 0.5) * 0.12;
      /* only their shots fill his bar; the fuller it is, the more often he throws a fan of three sparks, at each child in turn */
      b.fan -= dt; if (b.fan <= 0){
        const { every: [slow, quick], spread } = sp.fan, up = here.filter(i => this.pods[i].out <= 0);
        b.fan = slow + (quick - slow) * this.cheer;
        if (up.length){ const to = up[this.turn++ % up.length]; for (const d of [-1, 0, 1]) this._spark(b.x, b.y + BOSS.s * 0.7, to, d * spread); }
      }
      if (this.cheer >= 1 && !this.fired.has('beam')) this._beam(W, H);
    }
    if (b.state === 'away') b.y -= 0.35 * dt;
    if (b.state === 'happy'){
      const since = this.t - b.beamAt;
      if (sp.leave){
        /* beaten: a last shower of everyone's paint shakes him, then he whirls off into the sky, smaller and smaller, and is a twinkle */
        if (since < 1.5){ b.giggle = 1; if (since > b.wet * 0.1 && here.length){ const a = b.wet++ * 2.4; this._splat(here[b.wet % here.length], Math.cos(a) * 0.4, Math.sin(a) * BOSS.s * 0.6); sfx.pat?.(); } }
        else if (b.away < 1){ b.away = Math.min(1, b.away + dt / 1.6); b.y -= 0.16 * dt; if (b.away === 1){ this.j.burst(b.x * W, b.y * H, color('ui.gold'), 24, 1.2); sfx.twinkle?.(); b.y = -1; } }
      } else { b.y += ((BOSS.y - 0.04) - b.y) * Math.min(1, dt * 2); b.x += (0.5 - b.x) * Math.min(1, dt * 2); }
    }
  }
  _beam(W, H){
    if (this.fired.has('beam') || !this.boss) return;
    this.fired.add('beam'); this.cheer = 1; this.boss.state = 'happy'; this.boss.beamAt = this.t; this.boss.wet = this.boss.away = 0;
    for (const d of this.drops) this.pops.push({ x: d.x, y: d.y, r: d.r * 1.4, u: 0, kind: 'drop' });
    this.drops = [];
    this.fx.confetti(this.boss.x * W, this.boss.y * H, 60, 1.6); this.j.kick(8); sfx.fanfare?.();
  }
  /* the finale shower: golden things over everybody once the boss is happy */
  _shower(here){
    const sh = this.spec.shower;
    if (!this.boss || this.boss.state !== 'happy' || this.t >= this.secs - 2) return;
    const from = this.boss.beamAt + 1;
    while (this.t >= from + this.showerN * sh.gap){
      const k = this.showerN++, u = (k * 0.618 + 0.13) % 1, kind = this.spec.kinds[sh.kind];
      this.things.push({ id: this.nid++, kind: sh.kind, x: 0.08 + 0.84 * u, x0: 0.08 + 0.84 * u, y: ARRIVE.top - (k % 3) * 0.05, vy: kind.ground ? kind.vy : kind.vy * 1.2, r: kind.r, hp: kind.hp, pts: kind.pts, t: 0, flash: 0, done: false, happy: false, drip: 99, snakeX: null, nudge: 0, ph: this.rand() * TAU });
    }
  }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const k = this.podK() * H, art = this.art;
    art.sky(this, c, W, H);
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    if (this.boss) art.boss(this, c, this.boss.x * W, this.boss.y * H, BOSS.s * H);
    for (const th of this.things) art.thing(this, c, th, th.x * W, th.y * H, th.r * H);
    for (const p of this.pops) art.pop(c, p.on ? p.on.x * W + p.x * BOSS.s * H : p.x * W, (p.on ? p.on.y + p.y : p.y) * H, p.r * H, p.u, p);
    for (const d of this.drops) art.drop(c, d.x * W, d.y * H, d.r * H);
    for (const g of this.gifts) art.gift(c, g.x * W, g.y * H, GIFT.r * H, g.kind, g.t);
    for (const s of this.shots) art.shot(c, s.x * W, s.y * H, this.shotR * H, PLAYER_COLORS[s.seat], s.rot);
    if (!this.hidePlayers){
      for (let i = 0; i < this.players; i++) if (shown(i)){
        const pd = this.pods[i], b = pd.bump > 0 ? Math.sin((1 - pd.bump / BUMP.secs) * Math.PI) : 0;
        if (pd.out > 0 && pd.out > 0.45) continue;
        const inY = pd.out > 0 ? (pd.out / 0.45) * k * 1.6 : 0;
        if (pd.safe > 0 && Math.floor(pd.safe * 8) % 2) { c.save(); c.globalAlpha *= 0.35; }
        art.pod(c, pd.x * W, this._podY(i) * H + b * k * 0.12 + inY, k, { seat: i, tint: PLAYER_COLORS[i], up: pd.up, tilt: pd.tilt + (pd.bump > 0 ? Math.sin(pd.bump * 25) * 0.15 : 0), boing: b * 0.6, glow: pd.glow, charge: pd.charge, triple: pd.triple > 0, power: pd.power, lives: this.lives ? pd.lives : null, maxLives: pd.solo ? this.soloLives : this.lives, t: this.t });
        if (pd.safe > 0 && Math.floor(pd.safe * 8) % 2) c.restore();
        if (unseen(i)) awaySign(c, pd.x * W, this._podY(i) * H - k * 0.55, H * 0.07, PLAYER_COLORS[i]);
        if (pd.buddy > 0) art.buddy(c, (pd.x * W) + k * 0.9, this.pod.y * H - k * 0.5 + Math.sin(this.t * 4) * k * 0.06, k * 0.22, this.t);
      }
    }
    for (const p of this.splashes) art.splash(c, p.x * W, p.y * H, p.r * H, p.u);
    for (const s of this.supers) art.superStar(c, s.x * W, (s.burst ? SUPER.burstY : s.y) * H, (s.burst ? s.ring : SUPER.r) * H, s.t * 2, s);
    if (art.front) art.front(this, c, W, H);
    this.j.draw(c, H);
    this.fx && this.fx.draw(c);
    if (shook) c.restore();
  }

  holdStep(dt, W, H){
    this.j.step(dt); this.fx && this.fx.step(dt); this.t += dt * 0.0;
    for (const th of this.things) if (th.happy){ th.y -= 0.2 * dt; }
    for (const p of this.pops){ p.u += dt * 2.2; } this.pops = this.pops.filter(p => p.u < 1);
  }
  resultsView(on){ this.hidePlayers = !!on; }

  howTo(){ return { move: this.steer === 'lean' ? 'lean' : 'side', text: this.spec.hint(this._present().length || 1), icon: '', quiet: !!this.spec.quiet, side: Math.sign(this.leanW?.lean?.[0] || 0) }; }
  /* a game with no words has no move cards either: a child who stands still is shown the move, and arms up while their Super Star is ready (0298) */
  get needs(){ return this.spec.quiet ? (i) => (this.over ? null : this._ready(i) ? 'armsup' : this.steer === 'lean' ? 'lean' : 'side') : undefined; }
  hud(){
    const b = this.boss, goal = b && (b.state === 'on' || b.state === 'happy' && this.t - b.beamAt < 1.5) ? clamp(this.cheer, 0, 1) : null;
    const ready = this._present().some(i => this._ready(i));
    const words = ready && !this.fired.has('upSaid') && this.spec.superHint !== null ? (this.fired.add('upSaid'), this.say = { icon: '', text: this.spec.superHint || 'Arms up for a Super Star!', t: 0 }) : this.say;
    return { score: this.score, showLives: false, goal, words: { ...words }, moment: this.moment.spec, ...(this.spec.hideClock ? { hideClock: true } : {}) };
  }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !pose.players[i].present) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  /* one team (the playtest of every game, 2026-12-16): no winner and no per-player stands; the stand shows the paint the whole family landed */
  winner(){ return null; }
  teamTotal(){ return this.score.slice(0, this.players).reduce((a, b) => a + b, 0); }
  summary(n){ return this.boss && this.boss.state === 'happy' ? this.spec.summary(n) : null; }
  headline(){ return this.boss ? this.spec.headline?.(this.boss.state === 'happy') ?? null : null; }
  value(){ return Math.max(...this.score.slice(0, this.players)); }

  /* ---------- for the playtest rig and the tests ---------- */
  /* what a flyer should line up under: the nearest thing coming down over the sky ahead of it, and any drop about to reach it */
  aimFor(i){
    const pd = this.pods[i];
    let best = null, bd = 9;
    for (const th of this.things){ if (th.done || th.happy || th.y < 0.05 || th.y > 0.7) continue; const d = Math.abs(th.x - pd.x) + (0.7 - th.y) * 0.3; if (d < bd){ bd = d; best = th; } }
    if (!best && this.boss && this.boss.state === 'on') return this.boss.x + (i - 1.5) * 0.05;
    return best ? best.x : pd.x;
  }
  /* (the rig: a grey thing coming down onto this flyer) */
  thingNear(i){ const pd = this.pods[i]; return this.things.find(th => !th.done && !th.happy && !this.spec.kinds[th.kind].ground && th.y > this.pod.y - 0.3 && th.y < this.pod.y + 0.02 && Math.abs(th.x - pd.x) < th.r + 0.04) || null; }
  dropNear(i){ const pd = this.pods[i]; return this.drops.find(d => d.y > this.pod.y - 0.25 && d.y < this.pod.y && Math.abs(d.x - pd.x) < 0.05) || null; }
  superReady(i){ return this._ready(i); }
  /* the screen x a flyer settles at for a body at picture x bx (the rig walks there) */
  bodyFor(x){ return 0.5 + (x - 0.5) / POD.gain; }
}
