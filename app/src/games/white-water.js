/* White Water (LABS, a team game; its brief: docs/white-water/README.md): the whole team rides ONE round raft down a sunny river. Everybody is in charge of ONE paddle, and then you
   lean together to turn.

   THE SEATS are the children, left to right as they stand: one child sits in the middle and paddles either side (River Row's sweep); two children, one each side; three or four,
   two on the left (front, back) and the rest on the right. Each rider is in their own colour (helmet, vest, paddle blade) and their paddle follows THEIR OWN child's sweep, with
   a splash, so every child can see "that's me".
   PADDLE = SPEED. Each child's strokes (River Row's reading: the hands' middle swinging to either side of the body, in the child's OWN shoulder widths, capped, with a glide)
   drive their own oar. The raft's speed is the team's push AVERAGED, not added up: one child alone at full effort goes as fast as four, and a grown-up cannot out-paddle a child.
   A slow current always carries the raft: nobody ever stops. A child who steps out of view just stops paddling (the others carry on).
   LEAN TOGETHER = STEER. The raft slides and turns across the river with the team's AVERAGE torso lean (Rocket Race's reading, smoothed): everybody leaning the same way turns it
   crisply, leaning different ways cancels out. The raft tilts, every rider leans as its own child does, and chevrons ahead of the bow and a bent wake show the turn.
   THINGS ON THE RIVER (cued as they float in from the top, about 2 to 4 s ahead): gems and gold coins and rubber ducks to steer through, pairs of slalom buoys to pass
   between (a bonus), rocks and logs to steer round. Bumping one is never a loss: a soft BOING, the raft spins a little and bounces off, the riders wobble, nothing is taken away.
   Treasures go to a rider on their side of the raft (the one with the fewest so far); the team's total fills one goal bar with three stars (like Bunny Blanket), and the results are one shared stand ("We did it!").

   The round (90 s, a short round, 0079; no song of its own, the Orlis music plays, like Bunny Blanket):
     0:00  CALM START   gems and a few rubber ducks on a gentle river, a family of ducks swims across (0:07), a frog hops over the lily pads (0:17)
     0:25  THE BEND     "Lean to turn!" slalom buoys swing left and right ("Lean left!", "Lean right!") with a trail of gems between them; a friendly whale (0:38)
     0:50  THE RAPIDS   "Rapids!" white water, the raft bounces and sprays, rocks and logs to steer round with a gem trail on each side; a big wave (1:00)
     1:03  THE POOL     a calm breather: gems and ducks, friendly fish jumping, a rainbow (1:10)
     1:15  THE FALLS    "Hold on!" the river tips over a little waterfall: a big splash, everybody cheers; then a shower of gold coins to the finish dock (1:25), the celebration
   Nothing is lost: a rock never takes a point away, and the river carries the raft to the dock whatever happens. winner() is null: it is one team. */
import { color, alpha } from './assets/palette.js';
import { Juice } from './common.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../tracking/pose.js';
import { MomentSlot } from './moments.js';
import { sfx } from '../audio/sound.js';
import { createFx } from '../ui/juice.js';
import { crew } from '../ui/crew.js';
/* the child's own Orlis character (their profile's look, else the generic one in their colour), for their rider's head */
const lookOf = (i) => { try { return crew.lookOf(i); } catch (e){ return null; } };
import { FAVS } from '../ui/look.js';
import { torsoLean, leanUnit } from './rocket-race.js';
import { newPaddler, paddleStep, swingOf, readFlow, shoulders, handsMid, ramp, STROKE, GLIDE, FLOW_SHARE, SIDE, ANY } from './rowing-race.js';
import { riverWorld, duck, frog, whale, fishJump, dock, mist, rainbow, lilyPad, riverLine, finishMark, splash, ripple } from '../kit2d/rowing.js';
import { raft, seatsFor, bladeNow, raftWake, noseWave, steerChevrons, gem, coin, rubberDuck, buoy, gateLine, log, boulder, fallLip, plunge, ring, gateStar } from '../kit2d/raft.js';

export const ROUND = 90;
/* the stages: the calm start, the bend, the rapids, the pool, the falls (the finale) */
export const STAGES = [0, 25, 50, 63, 75];
export const FINALE = STAGES[4];
export const ZONES = [
  { id: 'calm-start', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'the-bend', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'rapids-and-pool', t0: 50, t1: FINALE, kind: 'zone', energy: 'peak' },
  { id: 'the-falls', t0: FINALE, t1: ROUND, kind: 'finale', energy: 'finale' }
];
/* a beat every BEAT.every s: what the team is asked (cued BEAT.lead s ahead by the gems and buoys floating into view). The paddle is always on; the bend asks for the lean, the
   falls for arms up. */
export const BEAT = { first: 4, every: 4, lead: 2, last: 84 };
export const BEATS = []; for (let t = BEAT.first; t <= BEAT.last; t += BEAT.every) BEATS.push(t);
export const moveAt = (t) => (t >= 28 && t <= 48 ? 'lean' : t === 76 ? 'reach' : 'sweep');
/* the surprises (none of them asks for a move) */
export const SCHEDULE = [
  { at: 7, kind: 'ducks' },
  { at: 17, kind: 'frog' },
  { at: 27, kind: 'bend' },
  { at: 38, kind: 'whale' },
  { at: 50, kind: 'rapids' },
  { at: 60, kind: 'wave' },
  { at: 70, kind: 'rainbow' },
  { at: 80, kind: 'falls' },
  { at: ROUND - 5, kind: 'celebrate' }
];
/* Big moments (0092), a second or two before the stage, and the hints in the small bubble */
export const WORDS = [
  { at: 0, text: 'Paddle together!', icon: '' },
  { at: 8, text: 'Catch the gems!', icon: '' },
  { at: STAGES[1] - 1.5, text: 'Lean to turn!', moment: true },
  { at: 27.6, text: 'Lean left!', moment: true },
  { at: 31.6, text: 'Lean right!', moment: true },
  { at: 38, text: 'A friendly whale!', icon: '' },
  { at: STAGES[2] - 1.5, text: 'Rapids!', moment: true },
  { at: 55, text: 'Steer round the rocks!', icon: '' },
  { at: STAGES[3] - 1, text: 'A calm pool', moment: true },
  { at: 70, text: 'Look, a rainbow!', icon: '' },
  { at: FINALE, text: 'Hold on!', moment: true },
  { at: ROUND - 5, text: 'Hooray!', icon: '' }
];
export const SAY_MIN = 1.6;

/* ---------- the goal ---------- */
/* the team's goal bar fills at this many points (its three stars at a third, two thirds and full); a gem is 1, a rubber duck 2, a slalom gate 3 */
export const GOAL = 75;
export const MILESTONES = [GOAL / 3, GOAL * 2 / 3, GOAL];
export const POINTS = { gem: 1, coin: 1, duck: 2, gate: 3 };
/* the way down the river (drawing only: how far, no numbers): a slim river line up the right edge, the finish flag at its top, one raft marker */
export const TRACK = { x: 0.955, y0: 0.22, y1: 0.84, w: 0.016, r: 0.09 };

/* ---------- the raft and the river (screen shares: x of W, y of H) ---------- */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
export const SIZE = 0.46, RAFT_Y = 0.7, X_MIN = 0.2, X_MAX = 0.8, STOP_Y = 0.46;
/* the river's speed (screens of height a second): the current's V0 plus V1 at the team's full push; the rapids are faster, the pool slower */
export const SPEED = { v0: 0.21, v1: 0.15, rapids: 0.28, pool: 0.15, spawnY: -0.14 };
/* the steering: at the full lean the raft slides STEER.vx (screens of width) a second, and takes STEER.rate to answer; the lean of the team is the average of the children here */
export const STEER = { vx: 0.46, rate: 6, gain: 1.25, tilt: 0.3 };
/* the finale: the lip arrives LIP_AT, the shower follows the drop, the dock slides in at DOCK_AT and the raft glides to it from GLIDE_AT */
export const LIP_AT = 76.5, DOCK_AT = 85.3, DOCK_SECS = 3.5, DOCK_Y = 0.2, GLIDE_AT = 86.2, GLIDE_SECS = 3.2, SHOWER_GAP = 0.34, SHOWER_FROM = 0.9;
export const LANDED = +(GLIDE_AT + GLIDE_SECS).toFixed(3);
export const GATE_GAP = 0.3, GATE_T = [26.5, 30.5, 34.5, 38.5, 42.5, 46.5], GATE_X = [0.3, 0.7, 0.3, 0.7, 0.36, 0.5];

/* The course: everything that floats in from the top, each at the time it appears (it is a river, the rest follows from the raft's speed). Pure, for the tests.
   { at, kind: 'gem' | 'duck' | 'rock' | 'log' | 'gate' | 'lip', x (share of W), gem: 0..2, len (a log, share of W) } */
export function buildCourse(){
  const out = [], add = (at, o) => out.push({ at: +at.toFixed(3), ...o });
  /* the calm start: gems on a gentle wiggle, a rubber duck off to one side now and then */
  const ducks1 = [6.5, 12.5, 18.5, 23.5];
  for (let t = 2, k = 0; t < 25; t += 1.5, k++){
    const x = 0.5 + 0.15 * Math.sin(t * 0.45);
    if (ducks1.some(d => Math.abs(d - t) < 1.1)) continue;
    add(t, { kind: 'gem', x, gem: k % 3 });
  }
  ducks1.forEach((t, k) => add(t, { kind: 'duck', x: [0.32, 0.68, 0.38, 0.62][k] }));
  /* the bend: slalom buoys swing left and right, with a trail of gems through them */
  GATE_T.forEach((t, k) => add(t, { kind: 'gate', x: GATE_X[k] }));
  const pathX = (t) => {
    if (t <= GATE_T[0]) return 0.5 + (GATE_X[0] - 0.5) * ease((t - (GATE_T[0] - 3)) / 3);
    for (let k = 0; k + 1 < GATE_T.length; k++) if (t <= GATE_T[k + 1]) return GATE_X[k] + (GATE_X[k + 1] - GATE_X[k]) * ease((t - GATE_T[k]) / (GATE_T[k + 1] - GATE_T[k]));
    return GATE_X[GATE_X.length - 1];
  };
  for (let t = 24.5, k = 0; t <= 49.5; t += 0.85, k++) if (!GATE_T.some(g => Math.abs(g - t) < 0.3)) add(t, { kind: 'gem', x: pathX(t), gem: k % 3 });
  /* the rapids: a rock (or a log) in the middle of the river with a trail of gems on each side of it, so the team picks a side */
  for (let m = 0; m < 9; m++){
    const t = 51 + 2.7 * m, c = 0.5 + 0.2 * Math.sin(m * 1.9 + 0.5), isLog = m % 3 === 2, off = isLog ? 0.24 : 0.2;
    if (isLog) add(t, { kind: 'log', x: c, len: 0.2 }); else add(t, { kind: 'rock', x: c, big: m % 2 });
    for (const [d, i] of [[-1, 0], [1, 1]]) for (const dt of [-0.55, 0, 0.55]){
      if (dt === 0 && m % 3 === 1 && i === 0) add(t, { kind: 'duck', x: clamp(c + d * off, 0.22, 0.78) });
      else add(t + dt, { kind: 'gem', x: clamp(c + d * off, 0.22, 0.78), gem: (m + i) % 3 });
    }
    if (m % 2 === 0) add(t + 1.35, { kind: 'rock', x: m % 4 === 0 ? 0.2 : 0.8, big: 0 });
  }
  /* the pool: gems on a lazy S and a couple of ducks, the river slows down for a breather */
  for (let t = 63.5, k = 0; t < 75; t += 1.2, k++){
    if (Math.abs(t - 67) < 0.7 || Math.abs(t - 72) < 0.7) continue;
    add(t, { kind: 'gem', x: 0.5 + 0.22 * Math.sin(t * 0.6), gem: k % 3 });
  }
  add(67, { kind: 'duck', x: 0.62 }); add(72, { kind: 'duck', x: 0.38 });
  /* the falls: the lip of the little waterfall; the coin shower after it is made as the raft goes over */
  add(LIP_AT, { kind: 'lip', x: 0.5 });
  return out.sort((a, b) => a.at - b.at);
}
export const COURSE = buildCourse();
/* the most points the course could give (the shower is about SHOWER_MAX coins) */
export const SHOWER_MAX = 11;
export const MAX_POINTS = COURSE.reduce((a, o) => a + (POINTS[o.kind] || 0), 0) + SHOWER_MAX;

/* ---------- movement ---------- */
export { newPaddler, paddleStep, swingOf };
/* a child's lean as -1..1 (Rocket Race's reading: the shoulders against the hips in the child's own shoulder widths; with no hips in view, the shoulders' shift from where they have been
   standing; with the mouse, its side of the screen) */
export function leanOf(p, st, dt){
  if (p.lm){
    const tl = torsoLean(p.lm), sh = shoulders(p.lm);
    if (tl != null) return leanUnit(tl);
    if (sh){ const sx = (p.lm[11].x + p.lm[12].x) / 2; if (st.home == null) st.home = sx; st.home += (sx - st.home) * Math.min(1, dt * 0.3); return leanUnit((sx - st.home) / sh); }
    return 0;
  }
  return pose.mouse && pose.mouse.active ? leanUnit((pose.mouse.x - 0.5) * 1.2) : 0;
}
/* the team's steer, -1..1: the average lean of the children here (a child out of view does not count), made a little stronger so that all of them leaning is the full turn */
export const steerOf = (leans) => leans.length ? clamp(leans.reduce((a, b) => a + b, 0) / leans.length * STEER.gain, -1, 1) : 0;
/* who a gem goes to: the rider nearest to it. `riders` [{ i, x, y }] pixels */
export function nearestRider(riders, x, y){
  let best = null, bd = Infinity;
  for (const r of riders){ const d = Math.hypot(r.x - x, r.y - y); if (d < bd){ bd = d; best = r.i; } }
  return best;
}

/* who a treasure goes to, fairly: the riders on its side of the raft, the one with the fewest so far (the one nearest if they are level), so the back seats are not left out;
   `riders` [{ i, x, y }] pixels, `scores` by player, `rx` the raft's middle x */
export function shareTo(riders, scores, x, y, rx){
  const side = x < rx ? -1 : 1, mine = riders.filter(r => (r.x < rx ? -1 : 1) === side), pool = mine.length ? mine : riders;
  let best = null;
  for (const r of pool){ const d = Math.hypot(r.x - x, r.y - y); if (!best || scores[r.i] < scores[best.i] - 0.5 || (Math.abs(scores[r.i] - scores[best.i]) <= 0.5 && d < best.d)) best = { i: r.i, d }; }
  return best ? best.i : null;
}

const COLOUR_WORDS = { sky: 'Blue', orange: 'Orange', green: 'Green', purple: 'Purple', pink: 'Pink', yellow: 'Yellow', teal: 'Teal', red: 'Red' };
export function nameOf(i){
  let nm = null; try { nm = crew.nameOf(i); } catch (e){ nm = null; }
  if (nm) return nm;
  const fav = FAVS.find(f => color('fav.' + f) === PLAYER_COLORS[i]);
  return COLOUR_WORDS[fav] || `Player ${i + 1}`;
}
const fmt = (n) => Math.round(n).toLocaleString('en-US');

export default {
  id: 'white-water', moods: ['team', 'move'], unit: 'treasures', done: ['collected', 'treasures'], name: 'White Water', stars: 1, accent: color('thing.orange'),
  secs: ROUND, moves: ['sweep', 'lean', 'reach'],
  create(n){ return new WhiteWater(n); },
  timeline(){ return timeline(); }
};

/* The pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079), made from the schedule above: a beat every 4 s (the paddle is always on, the bend asks for
   the lean, the falls for arms up), each cued 2 s ahead by what floats into view; every scheduled surprise is a surprise; the falls run to the end with the celebration. */
export function timeline(){
  const moments = [], cues = [];
  for (const t of BEATS){ const move = moveAt(t); moments.push({ t, move, kind: 'action' }); cues.push({ t: +(t - BEAT.lead).toFixed(3), move }); }
  for (const s of SCHEDULE) moments.push({ t: s.at, move: s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'sweep', extra: ['lean', 'reach'] }, cues };
}

class WhiteWater {
  constructor(players){
    this.players = players;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.seen = each(() => false);                     /* has the camera seen them: only they have a seat */
    this.score = each(() => 0);                        /* the treasures that went to each rider */
    this.shown = each(() => 0);                        /* the odometer's number */
    this.glide = each(() => 0); this.flow = each(() => 0); this.thrust = each(() => 0);
    this.mv = each(() => ({ side: 0, any: 0 }));
    this.prev = each(() => null);
    this.size = each(() => 0.15);
    this.pad = each(() => newPaddler());
    this.sideOf = each(() => 0);
    this.swing = each(() => 0);                        /* the hands' middle, smoothed, in shoulder widths */
    this.ang = each(() => 0);                          /* -1..1: where the paddle is (follows the swing) */
    this.lean = each(() => 0);                         /* -1..1, smoothed: how far the child leans */
    this.leanSt = each(() => ({ home: null }));
    this.splashes = each(() => []);                    /* { k, x, y } blade splashes, in raft units */
    this.order = [];                                   /* the children in seat order, left to right */
    this.seenKey = '';
    this.t = 0; this.over = false; this.fired = new Set();
    this.x = 0.5; this.vx = 0; this.steer = 0; this.spin = 0; this.spinV = 0; this.bumpK = 0; this.slow = 0; this.wob = 0; this.hop = 0;
    this.tilt = 0; this.bob = 0; this.dy = 0; this.lift = 0; this.cheer = 0;
    this.v = SPEED.v0; this.push = 0; this.scroll = 0; this.total = 0; this.gems = 0; this.gates = 0; this.stars = 0; this.shownTotal = 0;
    this.items = []; this.next = 0; this.flyers = []; this.rings = []; this.stars3 = [];
    this.fall = null; this.showerAt = null; this.showerN = 0; this.lipY = null; this.lipPassed = false;
    this.say = { icon: '', text: WORDS[0].text, t: 0 }; this.pending = null; this.moment = new MomentSlot();
    this.j = new Juice(); this.fx = null; this.rand = rng(31); this.reduced = reducedMotion();
    this.sfxAt = -9; this.flash = 0; this.rapids = 0; this.mistK = 0; this.rain = 0; this.pads = 1; this.poolK = 0; this.dockU = 0; this.landedAt = null; this.celebrated = null;
    this.anchor = {}; this.hidePlayers = false; this.ry = RAFT_Y; this.avgThrust = 0; this.boingAt = -9;
  }

  _seats(){ const s = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) s.push(i); return s; }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  stageAt(t = this.t){ return t < STAGES[1] ? 'calm' : t < STAGES[2] ? 'bend' : t < STAGES[3] ? 'rapids' : t < FINALE ? 'pool' : 'falls'; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.dt = dt; this.W = W; this.H = H;
    this.t += dt; if (this.say) this.say.t += dt;
    this.moment.step(dt); this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 9, reduced: this.reduced });
    this.fx.step(dt);
    if (this.t >= ROUND) this.over = true;
    this.stage = this.stageAt();
    const finale = this.t >= GLIDE_AT;
    const hereList = [];

    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      const p = pose.players[i], here = this._here(i);
      if (here){ this.seen[i] = true; hereList.push(i); }
      const sh = here && p.lm ? shoulders(p.lm) : null;
      if (sh) this.size[i] += (clamp(sh, 0.05, 0.4) - this.size[i]) * 0.15;
      else if (here && !p.lm) this.size[i] = clamp(p.scale * 0.5, 0.05, 0.4);
      const m = readFlow(here ? p : null, this.prev[i], dt, this.size[i]);
      this.prev[i] = here ? { pts: p.lm ? p.lm.map(k => ({ x: k.x, y: k.y, v: k.v ?? k.visibility })) : null, mid: handsMid(p) } : null;
      /* the paddle: the hands' side-to-side swing, smoothed; a stroke is a sweep across (River Row's reading) */
      const sw = here ? swingOf(p, this.size[i]) : null;
      this.swing[i] += ((sw == null ? 0 : sw) - this.swing[i]) * Math.min(1, dt * 14);
      const a = clamp(this.swing[i] / 0.9, -1, 1);
      this.ang[i] += (a - this.ang[i]) * Math.min(1, dt * 16);
      const stroke = here && !finale ? paddleStep(this.pad[i], this.swing[i], dt) : (this.pad[i].t += dt, 0);
      const sideNow = this.ang[i] > 0.35 ? 1 : this.ang[i] < -0.35 ? -1 : 0;
      if (here && sideNow !== 0 && sideNow !== this.sideOf[i]) this._splash(i, sideNow, W, H);
      this.sideOf[i] = sideNow;
      if (stroke > 0) this.glide[i] = Math.min(GLIDE.cap, this.glide[i] + STROKE.kick * stroke);
      this.glide[i] *= Math.exp(-dt * GLIDE.drag);
      const sm = this.mv[i], k = Math.min(1, dt * 8);
      sm.side += (m.side - sm.side) * k; sm.any += (m.any - sm.any) * k;
      if (!here){ sm.side = 0; sm.any = 0; }
      const flowWant = here ? 0.55 * ramp(sm.side, SIDE) + 0.45 * ramp(sm.any, ANY) : 0;
      this.flow[i] += (flowWant - this.flow[i]) * Math.min(1, dt * 5);
      const want = clamp((1 - FLOW_SHARE) * this.glide[i] + FLOW_SHARE * this.flow[i], 0, 1);
      this.thrust[i] += (want - this.thrust[i]) * Math.min(1, dt * 5);
      /* the lean (Rocket Race's reading) */
      this.lean[i] += ((here ? leanOf(p, this.leanSt[i], dt) : 0) - this.lean[i]) * Math.min(1, dt * (here ? 5 : 2));
      const sp = this.splashes[i]; for (const q of sp) q.k += dt / 0.55; this.splashes[i] = sp.filter(q => q.k < 1);
    }
    /* the seats: the children in the order they stand, settled when someone new is first seen */
    const key = this._seats().join(',');
    if (key !== this.seenKey){ this.seenKey = key; this.order = this._seats().sort((p, q) => (pose.players[p].centre?.x ?? 0.5) - (pose.players[q].centre?.x ?? 0.5) || p - q); }
    this.here = hereList;
    this._raft(dt, W, H);
    this._events(W, H);
    this._world(dt, W, H);
    this._finale(dt, W, H);
    for (let i = 0; i < MAX_PLAYERS; i++) this.shown[i] += (this.score[i] - this.shown[i]) * Math.min(1, dt * 7);
    this.shownTotal += (this.total - this.shownTotal) * Math.min(1, dt * 7);
    for (const f of this.flyers) f.k += dt / 0.45; this.flyers = this.flyers.filter(f => f.k < 1);
    for (const r of this.rings) r.k += dt / r.len; this.rings = this.rings.filter(r => r.k < 1);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt / 0.55);
  }

  /* the raft: sliding across the river with the team's lean, turning, tilting, bouncing off what it hits */
  _raft(dt, W, H){
    const t = this.t, glide = t >= GLIDE_AT;
    const leans = this.here.map(i => this.lean[i]);
    this.steer += ((glide ? 0 : steerOf(leans)) - this.steer) * Math.min(1, dt * STEER.rate);
    const rap = this.rapids;
    const want = this.steer * STEER.vx + Math.sin(t * 1.7) * 0.025 * rap;
    this.vx += (want - this.vx) * Math.min(1, dt * STEER.rate);
    this.x += this.vx * dt;
    if (this.x < X_MIN){ this.x = X_MIN; this.vx = Math.abs(this.vx) * 0.25; }
    if (this.x > X_MAX){ this.x = X_MAX; this.vx = -Math.abs(this.vx) * 0.25; }
    if (glide){ const u = ease((t - GLIDE_AT) / GLIDE_SECS); this.x += (0.5 - this.x) * Math.min(1, dt * 1.6); this.ry = RAFT_Y + (STOP_Y - RAFT_Y) * u; }
    else this.ry = RAFT_Y;
    /* a knock's spin springs back */
    this.spin += this.spinV * dt; this.spinV += (-this.spin * 70 - this.spinV * 6) * dt;
    this.bumpK = Math.max(0, this.bumpK - dt / 0.6); this.wob = Math.max(0, this.wob - dt / 1.6); this.slow = Math.max(0, this.slow - dt / 0.7); this.hop = Math.max(0, this.hop - dt / 0.8);
    this.bob += dt * (2.2 + 4.5 * rap);
    this.dy = Math.sin(this.bob) * (0.003 + 0.007 * rap) + Math.sin(this.bob * 1.9) * 0.004 * rap;
    const rollRap = Math.sin(this.bob * 0.9) * (0.012 + 0.03 * rap);
    this.tilt = clamp(this.vx / STEER.vx, -1, 1) * STEER.tilt + this.spin + rollRap;
    /* the falls' lift and the big wave's hop */
    let lift = 0, cheer = 0;
    if (this.fall){
      const f = this.fall.t = this.fall.t + dt, u = f;
      lift = u < 0.55 ? 0.1 * ease(u / 0.55) : u < 0.8 ? 0.1 - 0.15 * ease((u - 0.55) / 0.25) : u < 1.5 ? -0.05 * (1 - ease((u - 0.8) / 0.7)) : 0;
      cheer = ease((u - 0.1) / 0.3) * (u < 3.6 ? 1 : clamp(1 - (u - 3.6) / 0.6, 0, 1));
      if (u >= 0.55 && !this.fall.hit){ this.fall.hit = true; this._plunge(W, H); }
    }
    if (this.hop > 0) lift += 0.06 * Math.sin((1 - this.hop) * Math.PI);
    this.lift = lift; this.cheer = Math.max(cheer, this.celebrated != null && this.t < this.celebrated + 3 ? 0.9 : 0, this.landedAt != null ? 1 : 0);
  }
  _plunge(W, H){
    sfx.splash?.(); sfx.whoosh?.(); this.j.kick(14); this.flash = 0.6; this.moment.say('Wheee!', { warn: false });
    const S = SIZE * H, x = this.x * W, y = this.ry * H;
    this.rings.push({ x, y: y + S * 0.1, r: S * 1.4, k: 0, len: 0.9 }, { x, y: y + S * 0.1, r: S * 0.9, k: 0, len: 0.7 });
    if (this.fx){ this.fx.confetti(x, y - S * 0.2, 24, 1.1); for (const d of [-1, 1]) this.fx.dust(x + d * S * 0.3, y, d, 'earth.snow', 6); }
    this.j.burst(x, y, color('earth.snow'), 22, 1.2);
    this.showerAt = this.t + SHOWER_FROM; this.showerN = 0;
  }

  _splash(i, side, W, H){
    const j = this.order.indexOf(i); if (j < 0) return;
    const seats = seatsFor(this.order.length), seat = seats[j], tip = bladeNow(seat, side * 0.8);
    this.splashes[i].push({ k: 0, x: tip.x, y: tip.y, side: seat.side === 0 ? tip.side : seat.side });
    if (this.splashes[i].length > 4) this.splashes[i].shift();
    if (this.t - this.sfxAt > 0.3){ this.sfxAt = this.t; sfx.splash?.(); }
    if (this.fx && !this.reduced){ const q = this._at(tip.x, tip.y, W, H); this.fx.dust(q.x, q.y, tip.side || side, 'earth.snow', 3); }
  }
  /* a point in the raft's own units on the screen (pixels) */
  _at(ux, uy, W, H){
    const S = SIZE * H, cs = Math.cos(this.tilt), sn = Math.sin(this.tilt), px = ux * S, py = uy * S;
    return { x: this.x * W + px * cs - py * sn, y: (this.ry + this.dy) * H + px * sn + py * cs };
  }
  _riders(W, H){
    const seats = seatsFor(this.order.length);
    return this.order.map((i, j) => ({ i, ...this._at(seats[j].x, seats[j].y, W, H) }));
  }

  _say(text, icon = ''){
    if (!this.say || this.say.t >= SAY_MIN){ this.say = { icon, text, t: 0 }; this.pending = null; }
    else this.pending = { icon, text };
  }

  /* what happens at each time: banners, surprises, the eases of the set pieces */
  _events(W, H){
    const t = this.t, fire = (key) => { if (this.fired.has(key)) return false; this.fired.add(key); return true; };
    for (let n = 1; n < WORDS.length; n++) if (t >= WORDS[n].at && fire('w' + n)){ const w = WORDS[n]; if (w.moment) this.moment.say(w.text); else this._say(w.text, w.icon); }
    if (this.pending && this.say && this.say.t >= SAY_MIN){ this.say = { ...this.pending, t: 0 }; this.pending = null; }
    for (let n = 0; n < SCHEDULE.length; n++){
      const s = SCHEDULE[n];
      if (t < s.at || !fire('s' + n)) continue;
      this.anchor[s.kind] = this.scroll;
      if (s.kind === 'ducks') sfx.quack?.();
      else if (s.kind === 'frog') sfx.plop?.();
      else if (s.kind === 'bend') sfx.whoosh?.();
      else if (s.kind === 'whale'){ sfx.chime?.(1); this.whaleX = this.rand() < 0.5 ? 0.11 : 0.89; }
      else if (s.kind === 'rapids'){ sfx.whoosh?.(); this.j.kick(4); this.flash = 0.35; }
      else if (s.kind === 'wave'){ sfx.whoosh?.(); this.hop = 1; this.j.kick(6); this.flash = 0.25; this._spray(W, H, 10); }
      else if (s.kind === 'rainbow') sfx.rainbow?.();
      else if (s.kind === 'celebrate') this._celebrate(W, H);
    }
    const lerpTo = (cur, want, rate, dt) => cur + (want - cur) * Math.min(1, rate * dt);
    const d = this.dt || 1 / 60;
    this.rapids = lerpTo(this.rapids, t >= STAGES[2] - 0.5 && t < STAGES[3] ? 1 : 0, 2.2, d);
    this.mistK = lerpTo(this.mistK, (t >= STAGES[2] && t < STAGES[3]) || (this.lipY != null && this.lipY > -0.1 && !this.landedAt) ? 1 : 0, 0.9, d);
    this.rain = lerpTo(this.rain, t >= 70 && t < 80 ? 1 : 0, 1.4, d);
    this.pads = lerpTo(this.pads, t < 30 ? 1 : 0, 1.2, d);
    this.poolK = lerpTo(this.poolK, t >= STAGES[3] && t < FINALE ? 1 : 0, 1.4, d);
  }
  _celebrate(W, H){
    if (this.celebrated != null) return;
    this.celebrated = this.t;
    for (const [x, y] of [[0.22, 0.4], [0.5, 0.3], [0.78, 0.4]]) this.fx.confetti(W * x, H * y, 50, 1.4);
    this.j.kick(6); sfx.hooray?.();
  }
  _spray(W, H, n){
    if (!this.fx || this.reduced) return;
    const S = SIZE * H, x = this.x * W, y = (this.ry - 0.2) * H;
    for (const d of [-1, 1]) this.fx.dust(x + d * S * 0.36, y + S * 0.2, d, 'earth.snow', Math.ceil(n / 2));
  }

  /* the river: it slides past as fast as the team's push (averaged), and the things on it float down */
  _world(dt, W, H){
    const t = this.t;
    let sum = 0, n = 0; for (const i of this.here){ sum += this.thrust[i]; n++; }
    this.avgThrust = n ? sum / n : 0;
    this.push += (this.avgThrust - this.push) * Math.min(1, dt * 2.5);
    this.dockU = t >= DOCK_AT ? ease((t - DOCK_AT) / DOCK_SECS) : 0;
    const f = t >= GLIDE_AT ? 1 - 0.85 * ease((t - GLIDE_AT) / (GLIDE_SECS * 0.8)) : 1;
    this.v = (SPEED.v0 + SPEED.v1 * this.push) * (1 + SPEED.rapids * this.rapids) * (1 - SPEED.pool * this.poolK) * (1 - 0.45 * ease(this.slow)) * f;
    const dy = this.v * dt; this.scroll += dy;
    /* what floats in */
    while (this.next < COURSE.length && COURSE[this.next].at <= t){ this._spawn(COURSE[this.next]); this.next++; }
    if (this.showerAt != null) while (this.showerAt <= t && this.showerAt < DOCK_AT - 0.5){
      this.items.push({ kind: 'coin', x: 0.5 + 0.28 * Math.sin(this.showerN * 0.62), y: SPEED.spawnY, r: 0.026, state: 0, k: 0 }); this.showerN++; this.showerAt += SHOWER_GAP;
    }
    const S = SIZE * H, rx = this.x * W, ry = (this.ry + this.dy) * H, aspect = W / H;
    for (const o of this.items){
      o.y += dy;
      if (o.kind === 'lip'){ this.lipY = o.y; if (o.y >= RAFT_Y - 0.02 && !this.lipPassed){ this.lipPassed = true; this.fall = { t: 0, hit: false }; sfx.whoosh?.(); this._say('Wheee!'); } continue; }
      if (o.state === 2 || o.state === 1) { o.k += dt; continue; }
      const px = o.x * W, py = o.y * H;
      if (o.kind === 'gate'){
        if (py >= ry){ o.state = 2; o.k = 0; const ok = Math.abs(rx - px) < (GATE_GAP / 2) * W - 0.12 * S; o.ok = ok; if (ok) this._passGate(o, W, H); else o.miss = true; }
        continue;
      }
      if (o.kind === 'rock' || o.kind === 'log'){
        const hw = o.kind === 'log' ? (o.len * W) / 2 + 0.26 * S : 0.28 * S + o.r * H, hl = o.kind === 'log' ? 0.34 * S + o.thick * H / 2 : 0.34 * S + o.r * H * 0.8;
        if (!o.hit && o.y < 1 && ((px - rx) / hw) ** 2 + ((py - ry) / hl) ** 2 < 1){ o.hit = true; this._bump(o, px, py, W, H); }
        continue;
      }
      /* a treasure: the raft collects it when it touches it (a gentle pull as it comes near, so a child is rewarded for being nearly there) */
      if (py > ry - 0.38 * H && py < ry && Math.abs(px - rx) < 0.2 * W) o.x += (this.x - o.x) * Math.min(1, dt * 1.3);
      const rad = o.r * H, tx = (px - rx) / (0.36 * S + rad), ty = (py - ry) / (0.44 * S + rad);
      if (tx * tx + ty * ty < 1) this._collect(o, px, py, W, H);
    }
    this.items = this.items.filter(o => o.y < 1.2 && !(o.state === 1 && o.k > 0.6));
  }
  _spawn(c){
    const o = { kind: c.kind, x: c.x, y: SPEED.spawnY, r: 0.026, state: 0, k: 0, gem: c.gem || 0 };
    if (c.kind === 'duck') o.r = 0.04;
    else if (c.kind === 'rock'){ o.r = c.big ? 0.056 : 0.045; o.y = SPEED.spawnY - 0.04; o.tint = c.big ? 1 : 0; }
    else if (c.kind === 'log'){ o.len = c.len; o.thick = 0.05; o.ang = (c.x - 0.5) * 0.3; o.y = SPEED.spawnY - 0.04; }
    else if (c.kind === 'gate'){ o.r = 0.03; o.y = SPEED.spawnY - 0.03; }
    this.items.push(o);
  }
  _collect(o, px, py, W, H){
    o.state = 1; o.k = 0;
    const riders = this._riders(W, H), who = riders.length ? shareTo(riders, this.score, px, py, this.x * W) : null, pts = POINTS[o.kind] || 1;
    this.total += pts; if (who != null) this.score[who] += pts;
    if (o.kind === 'duck') this.ducks = (this.ducks || 0) + 1; else this.gems++;
    const r = riders.find(q => q.i === who) || { x: this.x * W, y: this.ry * H };
    this.flyers.push({ x: px, y: py, tx: r.x, ty: r.y, k: 0, kind: o.kind, gem: o.gem });
    if (this.fx){ this.fx.sparkle(px, py, o.kind === 'duck' ? 'toy.yellow' : 'ui.gold', o.kind === 'duck' ? 10 : 7); }
    this.j.score(r.x, r.y - SIZE * H * 0.2, pts, { color: who != null ? PLAYER_COLORS[who] : null });
    if (o.kind === 'duck') sfx.quack?.(); else sfx.chime?.(1);
    this._stars();
  }
  _passGate(o, W, H){
    const pts = POINTS.gate; this.total += pts; this.gates++;
    const riders = this._riders(W, H);
    for (const r of riders) this.score[r.i] += pts / riders.length;
    this.rings.push({ x: o.x * W, y: o.y * H, r: GATE_GAP * W * 0.5, k: 0, len: 0.8, gold: true });
    if (this.fx) this.fx.sparkle(o.x * W, o.y * H, 'ui.gold', 14);
    this.j.score(o.x * W, o.y * H - SIZE * H * 0.3, pts, { color: null });
    sfx.gold?.(); this._stars();
  }
  _stars(){
    const n = MILESTONES.filter(m => this.total >= m).length;
    if (n > this.stars){ this.stars = n; sfx.fanfare?.(); this.j.kick(5); if (this.fx) this.fx.confetti(this.W * 0.5, this.H * 0.12, 24, 1); if (n === 3 && !this.said3){ this.said3 = true; this._say('Three stars!', ''); } }
  }
  /* a knock: a soft boing, the raft spins a little and slides off, the riders wobble; nothing is lost */
  _bump(o, px, py, W, H){
    const dir = Math.sign(this.x * W - px) || (this.rand() < 0.5 ? -1 : 1);
    this.vx += dir * 0.5; this.spinV += dir * 5; this.bumpK = 1; this.wob = 1; this.slow = 1;
    sfx.boing?.(1); this.j.kick(3);
    if (this.t - this.boingAt > 2){ this.boingAt = this.t; this.j.pop?.(px, py - SIZE * H * 0.2, 'Boing!', color('ui.gold'), 1); }
    this.rings.push({ x: px, y: py, r: SIZE * H * 0.7, k: 0, len: 0.6 });
    if (this.fx) this.fx.dust(px, py, dir, 'earth.snow', 5);
  }

  /* the finale: the dock slides in, the raft glides to it and the river stops */
  _finale(dt, W, H){
    const t = this.t;
    if (t >= LANDED && !this.fired.has('landed')){
      this.fired.add('landed'); this.landedAt = t;
      this.moment.say('We made it!', { warn: false });
      sfx.hooray?.(); sfx.fanfare?.(); this.j.kick(8);
      for (const x of [0.25, 0.75]) this.fx.confetti(W * x, H * 0.3, 40, 1.2);
    }
  }

  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const t = this.t;
    riverWorld(c, W, H, this.scroll, { t, rapids: this.rapids, pads: this.pads, dusk: 0, lanes: [] });
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    this._creatures(c, W, H);
    this._things(c, W, H, false);
    if (!this.hidePlayers) this._raftDraw(c, W, H);
    this._things(c, W, H, true);
    this._structures(c, W, H);
    for (const r of this.rings) ring(c, r.x, r.y, r.r, r.k, r.gold ? 'ui.gold' : 'earth.snow');
    for (const f of this.flyers) this._flyer(c, f, H);
    this.j.draw(c, H);
    if (this.fx) this.fx.draw(c);
    if (shook) c.restore();
    rainbow(c, W, H, this.rain);
    mist(c, W, H, this.mistK * (this.landedAt ? 0 : 1), t);
    if (this.flash > 0){ c.save(); c.globalAlpha = this.flash * 0.3; c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, H); c.restore(); }
    if (!this.hidePlayers) this._track(c, W, H);
  }

  _slide(kind, from = -0.2){ const a = this.anchor[kind]; return a == null ? null : from + (this.scroll - a); }

  _creatures(c, W, H){
    const t = this.t, S = SCHEDULE;
    /* the duck family swims across in the calm start */
    const ys = this._slide('ducks', 0.1);
    if (ys != null && t < S[0].at + 20){
      const u = clamp((t - S[0].at) / 10, 0, 1.2), y = Math.min(1.15, ys + 0.1);
      if (y > -0.1 && y < 1.15) for (let m = 0; m < 4; m++){
        const x = W * (-0.1 + 1.2 * u - m * 0.045), yy = H * (y + Math.sin(u * 7 + m) * 0.012 + (m ? 0.01 * m : 0)), a = Math.cos(u * 7 + m) * 0.08;
        duck(c, x, yy, H * (m ? 0.06 : 0.1), a, t + m, m > 0);
        ripple(c, x, yy + H * 0.01, H * (m ? 0.035 : 0.06), 0.35, 2);
      }
    }
    /* the frog hops along the lily pads by the bank */
    const fy = this._slide('frog', 0.0);
    if (fy != null && t < S[1].at + 14){
      const u = (t - S[1].at) / 8, n = 4, seg = clamp(u, 0, 0.999) * n, i0 = Math.floor(seg), hop = ease(seg - i0), hopK = seg - i0;
      const px = (m) => (m % 2 ? 0.145 : 0.1), py = (m) => fy + m * 0.15;
      const x0 = px(i0), x1 = px(i0 + 1), y0 = py(i0), y1 = py(i0 + 1);
      for (let m = 0; m <= n; m++) if (py(m) > -0.1 && py(m) < 1.1) lilyPad(c, px(m) * W, py(m) * H, H * 0.05, m, m === 2, 1);
      if (u < 1.05){ const xx = (x0 + (x1 - x0) * hop) * W, yy = (y0 + (y1 - y0) * hop) * H; if (yy > -H * 0.1 && yy < H * 1.1) frog(c, xx, yy, H * 0.05, -Math.PI / 2 + 0.2, hopK > 0.2 && hopK < 0.8 ? (hopK - 0.2) / 0.6 : 0); }
    }
    /* the whale rises by the bank, spouts and sinks */
    const wy = this._slide('whale', 0.05);
    if (wy != null && t >= S[3].at && t < S[3].at + 8){
      const k = (t - S[3].at) / 8;
      whale(c, W * (this.whaleX || 0.89), H * Math.min(0.52, 0.3 + Math.max(0, wy) * 0.4), H * 0.4, k, t, -Math.PI / 2);
    }
    /* friendly fish jump in the rapids and the pool */
    if (this.rapids > 0.5 || this.poolK > 0.5) for (let m = 0; m < 3; m++){
      const k = ((t * 0.3 + m * 0.37) % 1);
      if (k < 0.5) fishJump(c, W * (m % 2 ? 0.14 + 0.05 * m : 0.86 - 0.05 * m), H * (0.28 + 0.17 * m), H * 0.1, k * 2, m % 2 ? 1 : -1, 'beach.crab');
    }
  }

  /* what floats on the river: before the raft is drawn (gems, ducks, coins, rocks) or after it (nothing over it but the buoys' flags) */
  _things(c, W, H, over){
    const t = this.t;
    for (const o of this.items){
      const x = o.x * W, y = o.y * H;
      if (o.kind === 'lip'){ if (!over){ plunge(c, W, H, y, clamp(1 - (y / H - 0.2) / 1.0, 0, 1) * (o.y > 0 ? 1 : 0), t); fallLip(c, W, H, y, 1, t); } continue; }
      if (over){
        if (o.kind === 'gate') this._gate(c, o, x, y, W, H);
        continue;
      }
      if (o.kind === 'gate') continue;
      if (y < -H * 0.15 || y > H * 1.12) continue;
      if (o.state === 1) continue;
      const a = clamp((o.y + 0.12) / 0.14, 0, 1);
      if (o.kind === 'gem') gem(c, x, y, o.r * H, t, o.gem, a);
      else if (o.kind === 'coin') coin(c, x, y, o.r * H, t, a);
      else if (o.kind === 'duck') rubberDuck(c, x, y, o.r * H, t, a);
      else if (o.kind === 'rock') boulder(c, x, y, o.r * H, o.tint, t);
      else if (o.kind === 'log') log(c, x, y, o.len * W, o.thick * H, o.ang, t);
    }
  }
  _gate(c, o, x, y, W, H){
    if (y < -H * 0.2 || y > H * 1.15) return;
    const gx = (GATE_GAP / 2) * W, r = o.r * H, lit = o.ok ? clamp(1 - o.k / 1.2, 0, 1) : 0;
    gateLine(c, x - gx, x + gx, y, o.state ? 0.4 : 1, lit, this.t, H);
    buoy(c, x - gx, y, r, 'thing.scarlet', this.t); buoy(c, x + gx, y, r, 'thing.teal', this.t);
    if (o.ok && o.k < 1) gateStar(c, x, y - H * 0.04, H * 0.09, o.k);
  }
  _flyer(c, f, H){
    const u = ease(f.k), x = f.x + (f.tx - f.x) * u, y = f.y + (f.ty - f.y) * u - Math.sin(u * Math.PI) * H * 0.08, r = H * (f.kind === 'duck' ? 0.04 : 0.026) * (1 - 0.55 * u);
    if (f.kind === 'duck') rubberDuck(c, x, y, r, this.t); else if (f.kind === 'coin') coin(c, x, y, r, this.t); else gem(c, x, y, r, this.t, f.gem);
  }

  _structures(c, W, H){
    /* the dock at the finish */
    if (this.dockU > 0.001){ const y = (-0.1 + (DOCK_Y + 0.1) * this.dockU) * H; dock(c, W, H, y, 1, this.t); }
  }

  _raftDraw(c, W, H){
    const t = this.t, S = SIZE * H, x = this.x * W, y = (this.ry + this.dy) * H, k = clamp(this.push + 0.15, 0, 1) * (this.landedAt ? 0 : 1);
    const f = this.t >= GLIDE_AT ? 1 - ease((t - GLIDE_AT) / GLIDE_SECS) : 1;
    raftWake(c, x, y, S, k * f, this.steer, t, this.fall && this.fall.t < 1.6 ? 0.8 : 0);
    noseWave(c, x, y, S, k * f, t);
    steerChevrons(c, x, y, S, this.steer, t);
    const riders = this.order.map((i) => ({
      tint: PLAYER_COLORS[i], look: lookOf(i), ang: this.ang[i], lean: clamp(this.lean[i] + Math.sin(t * 22 + i) * this.wob * 0.6, -1, 1),
      wob: Math.sin(t * 14 + i * 2) * 0.012 * this.wob + (this.cheer > 0.5 ? Math.abs(Math.sin(t * 9 + i)) * -0.012 * this.cheer : 0), cheer: this.cheer
    }));
    raft(c, x, y, S, { riders, tilt: this.tilt, t, bump: this.bumpK, lift: this.lift });
    /* the splashes where a paddle goes in */
    for (const i of this.order) for (const sp of this.splashes[i]){
      const q = this._at(sp.x, sp.y, W, H); splash(c, q.x, q.y, S * 0.9, sp.k, sp.side);
    }
  }

  /* the river line: how far down the river the raft is, no numbers: one raft marker, the finish flag at the top */
  _track(c, W, H){
    const t = this.t, a = clamp((t - 1) / 0.8, 0, 1) * (t >= GLIDE_AT ? clamp(1 - (t - GLIDE_AT) / 0.8, 0, 1) : 1);
    if (a <= 0.01) return;
    const x = TRACK.x * W, y0 = TRACK.y0 * H, y1 = TRACK.y1 * H, w = TRACK.w * H, r = TRACK.r * H, u = clamp(t / LANDED, 0, 1), y = y1 - (y1 - y0) * u;
    c.save(); c.globalAlpha = a;
    riverLine(c, x, y0, y1, w, H, t);
    finishMark(c, x, y0 - r * 0.55, r * 0.8, t);
    c.fillStyle = color('meadow.fresh'); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(2, H * 0.003); c.beginPath(); c.arc(x, y1 + r * 0.1, r * 0.3, 0, TAU); c.fill(); c.stroke();
    /* the little raft */
    c.save(); c.translate(x, y); c.beginPath(); c.ellipse(0, 0, r * 0.62, r * 0.82, 0, 0, TAU); c.fillStyle = color('thing.orange'); c.fill(); c.lineWidth = Math.max(2, H * 0.003); c.stroke();
    c.beginPath(); c.ellipse(0, 0, r * 0.32, r * 0.5, 0, 0, TAU); c.fillStyle = color('earth.path'); c.fill(); c.stroke(); c.restore();
    c.restore();
  }

  /* ---------- the shell's side ---------- */
  holdStep(dt){ this.j.step(dt); this.fx && this.fx.step(dt); }
  /* How to play (0091): the move and its words */
  howTo(){ return { move: 'sweep', text: this._firstWords(), icon: '' }; }
  _firstWords(){ return this._seats().length === 1 ? 'Paddle and lean to steer!' : WORDS[0].text; }
  /* the move card: the paddle at the start, the lean as the bend begins, arms up for the falls */
  card(){
    const t = this.t;
    return t < 9 ? 'sweep' : t >= STAGES[1] - 2 && t < STAGES[1] + 7 ? 'lean' : t >= FINALE - 0.5 && t < FINALE + 4 ? 'reach' : null;
  }
  hud(){
    const score = Array.from({ length: MAX_PLAYERS }, (_, i) => Math.round(this.shown[i]));
    return { score, scoreText: score.map(fmt), scoreStyle: 'face', showLives: false, goal: clamp(this.total / GOAL, 0, 1), words: this.say, moment: this.moment.spec };
  }
  pausable(){ return false; }
  tally(){
    const rows = [];
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) rows.push({ label: `Player ${i + 1}`, value: Math.round(this.score[i]), color: PLAYER_COLORS[i], quiet: true });
    return rows;
  }
  /* one team: nobody beats anybody */
  winner(){ return null; }
  teamTotal(){ return Math.round(this.total); }
  summary(n){
    if (this.total <= 0) return null;
    const got = Math.round(this.total);
    return `${n > 1 ? 'Together you' : 'You'} collected ${got} ${got === 1 ? 'treasure' : 'treasures'}!`;
  }
  value(){ return Math.round(this.total); }

  /* for the playtest rig: where a child steering this raft would go: the x (share of W) of the next treasure or gate, or clear of a rock or log that is coming */
  aim(){
    const ry = RAFT_Y, x = this.x;
    let best = null, by = -9;
    for (const o of this.items){
      if (o.state || o.y < 0.02 || o.y > ry + 0.02 || o.kind === 'lip' || o.kind === 'rock' || o.kind === 'log') continue;
      if (o.y > by){ by = o.y; best = o; }
    }
    let want = best ? best.x : x;
    for (const o of this.items){
      if ((o.kind !== 'rock' && o.kind !== 'log') || o.hit || o.y < ry - 0.5 || o.y > ry + 0.02) continue;
      const half = o.kind === 'log' ? o.len / 2 + 0.1 : 0.1;
      if (Math.abs(want - o.x) < half + 0.02 || Math.abs(x - o.x) < half){ want = o.x + (want >= o.x ? 1 : -1) * (half + 0.06); }
    }
    return clamp(want, X_MIN, X_MAX);
  }
}
