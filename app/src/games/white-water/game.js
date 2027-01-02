/* Rapid Riders (id white-water; called White Water until 2026-12-08) (LABS, a team game; its brief: docs/white-water/README.md): the whole team rides ONE round raft down a fast, bouncy river. Everybody is in charge of ONE paddle, and then you lean
   together to turn. It is ALL RAPIDS, from GO to the falls: the fast current, the boats bobbing and rocking, white water, spray and mist; no calm stretch.

   THE SEATS are the children, left to right as they stand: one child sits in the middle and paddles either side (River Row's sweep); two children, one each side; three or four,
   two on the left (front, back) and the rest on the right. Each rider is in their own colour (helmet, vest, paddle blade) and their paddle follows THEIR OWN child's sweep, with
   a splash, so every child can see "that's me".
   PADDLE = SPEED. Each child's strokes (River Row's reading: the hands' middle swinging to either side of the body, in the child's OWN shoulder widths, capped, with a glide)
   drive their own oar. The raft's speed is the team's push AVERAGED, not added up: one child alone at full effort goes as fast as four, and a grown-up cannot out-paddle a child.
   A current always carries the raft: nobody ever stops. A child who steps out of view just stops paddling (the others carry on).
   LEAN TOGETHER = STEER. The raft slides and turns across the river with the team's AVERAGE torso lean (Rocket Race's reading, smoothed): everybody leaning the same way turns it
   crisply, leaning different ways cancels out. The raft tilts, every rider leans as its own child does, and chevrons ahead of the bow and a bent wake show the turn.
   THINGS ON THE RIVER (cued as they float in from the top, about 2 to 4 s ahead): gems and gold coins to steer through, pairs of slalom buoys to pass between (a bonus), BOINKABLES
   (a beach ball, a swim ring, a barrel, a big squeaky rubber duck, a bouncy buoy, and the crocodile) that the raft bounces off with a big BOING, worth points: boinking is a goal, not a
   mistake; and rocks and logs, which only knock the raft aside (a soft boing, nothing taken away).
   Each treasure and boink goes to a rider on their side of the raft (the one with the fewest so far); the team's total fills one goal bar with three stars (like Bunny Blanket), and
   the results are one shared stand ("We did it!").

   The round (90 s, a short round, 0079; no song of its own, the Orlis music plays, like Bunny Blanket):
     0:00  THE RUN        straight into the rapids (a little gentler, wide gaps): gems, a few boinkables ("Boink everything!" 0:12), a first rock; a wave (0:07)
     0:20  THE CHUTE      "Lean to turn!" five slalom gates swing left and right ("Lean left!", "Lean right!") with gems between them and a boinkable beside each; a smoother tongue (0:38)
     0:40  THE BOULDERS   a rock or log with gems on one side and something boinkable on the other, again and again
     0:55  THE CROCODILE  "A friendly crocodile!" it floats across the river in a party hat; boink it (BOING, it laughs, 5 points); it no longer yawns gems out (the owner found it weird, 2026-12-08)
     1:05  THE WAVE TRAIN "Big waves!" the roughest water: big waves lift the raft every few seconds, rocks and boinkables from side to side
     1:15  THE FALLS      "Hold on!" the river tips over a little waterfall: a big splash, everybody cheers; then a shower of gold coins to the finish dock (1:25), the celebration
   Nothing is lost: a rock never takes a point away, and the river carries the raft to the dock whatever happens. winner() is null: it is one team. */
import {
  color, Juice, pose, PLAYER_COLORS, MAX_PLAYERS, MomentSlot, sfx, createFx, crew, FAVS, riderLeanOf as leanOf, newPaddler, paddleStep,
  swingOf, readFlow, shoulders, handsMid, ramp, STROKE, GLIDE, FLOW_SHARE, SIDE, ANY, riverWorld, fishJump, dock, mist, splash, raft, seatsFor,
  bladeNow, raftWake, noseWave, gem, coin, rubberDuck, buoy, gateLine, log, boulder, fallLip, plunge, ring, gateStar, rushLines, beachBall,
  swimRing, barrel, bumper, clamp} from '../../../kit/index.js';
/* the child's own Orlis character (their profile's look, else the generic one in their colour), for their rider's head */
const lookOf = (i) => { try { return crew.lookOf(i); } catch (e){ return null; } };
import { hippoC } from './river-friends.js';
import { crocE } from './croc-ideas.js';
import { cover } from './cover.js';

export const ROUND = 90;
/* the stages: the run, the chute, the boulders, the crocodile, the wave train, the falls (the finale) */
export const STAGES = [0, 20, 40, 55, 65, 75];
export const FINALE = STAGES[5];
/* (the pacing document's zones: a zone is 25-35 s, a set piece at most 10 s; the stages above are finer) */
export const ZONES = [
  { id: 'the-run-and-the-chute', t0: 0, t1: 30, kind: 'zone', energy: 'warm' },
  { id: 'the-chute-and-the-boulders', t0: 30, t1: STAGES[3], kind: 'zone', energy: 'peak' },
  { id: 'the-crocodile', t0: STAGES[3], t1: STAGES[4], kind: 'setpiece', energy: 'build', main: true },
  { id: 'the-wave-train', t0: STAGES[4], t1: FINALE, kind: 'setpiece', energy: 'peak', main: true },
  { id: 'the-falls', t0: FINALE, t1: ROUND, kind: 'finale', energy: 'finale' }
];
/* a beat every BEAT.every s: what the team is asked (cued BEAT.lead s ahead by the gems and buoys floating into view). The paddle is always on; the chute asks for the lean, the
   falls for arms up. */
export const BEAT = { first: 4, every: 4, lead: 2, last: 84 };
export const BEATS = []; for (let t = BEAT.first; t <= BEAT.last; t += BEAT.every) BEATS.push(t);
export const moveAt = (t) => (t >= 22 && t <= 44 ? 'lean' : t === 76 ? 'reach' : 'paddle');
/* the surprises (none of them asks for a move) */
export const SCHEDULE = [
  { at: 7, kind: 'wave' },
  { at: 18, kind: 'chute' },
  { at: 30, kind: 'hippo' },
  { at: 41, kind: 'boulders' },
  { at: 55, kind: 'croc' },
  { at: 66, kind: 'waves' },
  { at: 80, kind: 'falls' },
  { at: ROUND - 5, kind: 'celebrate' }
];
/* the big waves of the wave train: each lifts the raft (a hop and a spray) */
export const WAVE_T = [66, 69, 72];
/* NO CAPTIONS (owner, 2026-12-08): no big banners and no hints in the small bubble. What the children need is cued by what they see and hear:
   things floating into view, the move card, the roar and the mist of the falls. The only words are the little "+2" / "Boing!" pops at the raft
   and the results line. (WORDS stays, empty, so a caption can come back in one place.) */
export const WORDS = [];
/* the words the game pops up at the raft as things happen */
export const POPS = { boing: 'Boing!' };
/* THE SURGE (the climax): SURGE_AT the river suddenly runs much faster toward the falls (SURGE.k times the speed, in SURGE.ramp s), the water at its
   roughest, a rising roar and spray, the mist of the falls building at the top; the raft shoots over the lip (LIP_AT), hangs in the air, plunges, and
   the river eases back to a cheerful run to the dock. */
export const SURGE_AT = 70, SURGE = { k: 1.9, ramp: 1.4, roarGap: 0.9 };
export const SAY_MIN = 1.6;

/* ---------- the goal ---------- */
/* the team's goal bar fills at this many points (its three stars at a third, two thirds and full); a gem is 1, a boinkable 2 to 5 (the crocodile 5), a slalom gate 3 */
/* (80 until the playtest, 2026-12-16: a family filled it with half the river still to come) */
export const GOAL = 110;
export const MILESTONES = [GOAL / 3, GOAL * 2 / 3, GOAL];
export const POINTS = { gem: 1, coin: 1, ball: 2, ring: 2, bumper: 2, barrel: 3, duck: 3, croc: 5, hippo: 5, gate: 3 };
/* the things that bounce the raft with a BOING and are worth points (the bounciest first) */
export const BOINKABLE = ['ball', 'ring', 'barrel', 'duck', 'bumper', 'croc', 'hippo'];
const isBoink = (k) => BOINKABLE.includes(k);
/* how far back we look from: everything on the river is this much smaller and passes this much slower, so more river shows ahead of the raft (the owner, 2026-12-21: "zoom out so we see more up ahead") */
const ZOOM = 0.7;
/* ... but what the game is about stays big beside the raft (the owner, 2026-12-24, 0234) */
const BIG = { gem: 2, coin: 2, ball: 1.7, ring: 1.7, barrel: 1.7, duck: 1.7, bumper: 1.7, rock: 1.6, bigRock: 1.6, hippo: 1.35, croc: 1.3 };
/* how big each is (a share of the screen's height) */
const R = Object.fromEntries(Object.entries({ gem: 0.026, coin: 0.026, ball: 0.045, ring: 0.05, barrel: 0.046, duck: 0.058, bumper: 0.047, hippo: 0.1, rock: 0.045, bigRock: 0.056, log: 0.05, gate: 0.03, croc: 0.06 }).map(([k, r]) => [k, r * ZOOM * (BIG[k] || 1)]));
/* the way down the river (drawing only: how far, no numbers): a slim river line up the right edge, the finish flag at its top, one raft marker */
export const TRACK = { x: 0.955, y0: 0.22, y1: 0.84, w: 0.016, r: 0.09 };

/* ---------- the raft and the river (screen shares: x of W, y of H) ---------- */
const TAU = Math.PI * 2;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
export const SIZE = 0.46 * ZOOM, RAFT_Y = 0.78, X_MIN = 0.22, X_MAX = 0.78, STOP_Y = 0.39;
/* the river's speed (screens of height a second): the current's V0 plus V1 at the team's full push, times the rapids' extra: it is ALL rapids, a little gentler for the first seconds;
   a third faster since 2026-12-24 (0234); ahead: things come into view this many seconds before their time in the course, for the way down to the raft */
export const SPEED = { v0: 0.28 * ZOOM, v1: 0.2 * ZOOM, rapids: 0.28, spawnY: -0.14, ahead: 0.4 };
/* how rough the water is at a time, 0..1 (the rapids' fast current, the bobbing and the white water): gentler to start, a smoother tongue between the chute and the boulders and after the
   crocodile, never calm */
export const rapidsAt = (t) => t < 20 ? 0.6 + 0.3 * ease(t / 20) : t < 37.5 ? 1 : t < 41 ? 0.75 : t < STAGES[3] ? 1 : t < STAGES[4] ? 0.82 : 1;
/* the steering: at the full lean the raft slides STEER.vx (screens of width) a second, and takes STEER.rate to answer; the lean of the team is the average of the children here */
export const STEER = { vx: 0.46, rate: 6, gain: 1.25, tilt: 0.3 };
/* the finale: the lip arrives LIP_AT, the shower follows the drop, the dock slides in at DOCK_AT and the raft glides to it from GLIDE_AT */
export const LIP_AT = 76.5, DOCK_AT = 85.3, DOCK_SECS = 3.5, DOCK_Y = 0.2, GLIDE_AT = 86.2, GLIDE_SECS = 3.2, SHOWER_GAP = 0.34, SHOWER_FROM = 0.9;
export const LANDED = +(GLIDE_AT + GLIDE_SECS).toFixed(3);
export const GATE_GAP = 0.3, GATE_T = [22.5, 26.5, 30.5, 34.5, 38.5], GATE_X = [0.3, 0.7, 0.3, 0.7, 0.42];
/* (the crocodile's yawn no longer pops gems out: the owner found it weird, 2026-12-08) */
export const CROC_GEMS = 0;

/* The course: everything that floats in from the top, each at the time it appears (it is a river, the rest follows from the raft's speed). Pure, for the tests.
   { at, kind: 'gem' | 'ball' | 'ring' | 'barrel' | 'duck' | 'bumper' | 'croc' | 'rock' | 'log' | 'gate' | 'lip', x (share of W), gem: 0..2, len (a log, share of W) } */
export function buildCourse(){
  const out = [], add = (at, o) => out.push({ at: +at.toFixed(3), ...o });
  const bnc = ['ball', 'ring', 'duck', 'bumper', 'barrel'];
  /* the run: gems on a gentle wiggle, a boinkable off to one side every 3 s or so, a first rock with a gem on each side */
  const run = [[3, 'ball', 0.27], [6.5, 'ring', 0.73], [10, 'duck', 0.3], [13.5, 'bumper', 0.7], [18.5, 'barrel', 0.28]];
  for (let t = 2, k = 0; t < 20; t += 1.5, k++){
    if (run.some(r => Math.abs(r[0] - t) < 1.1) || Math.abs(t - 16.5) < 1.0) continue;
    add(t, { kind: 'gem', x: 0.5 + 0.15 * Math.sin(t * 0.45), gem: k % 3 });
  }
  run.forEach(([t, kind, x]) => add(t, { kind, x }));
  add(16.5, { kind: 'rock', x: 0.5, big: 0 }); add(16, { kind: 'gem', x: 0.28, gem: 0 }); add(16.5, { kind: 'gem', x: 0.29, gem: 1 }); add(16, { kind: 'gem', x: 0.72, gem: 2 }); add(16.5, { kind: 'gem', x: 0.71, gem: 0 });
  /* the chute: slalom gates swing left and right, with a trail of gems through them and a boinkable beside each swing */
  GATE_T.forEach((t, k) => add(t, { kind: 'gate', x: GATE_X[k] }));
  const pathX = (t) => {
    if (t <= GATE_T[0]) return 0.5 + (GATE_X[0] - 0.5) * ease((t - (GATE_T[0] - 3)) / 3);
    for (let k = 0; k + 1 < GATE_T.length; k++) if (t <= GATE_T[k + 1]) return GATE_X[k] + (GATE_X[k + 1] - GATE_X[k]) * ease((t - GATE_T[k]) / (GATE_T[k + 1] - GATE_T[k]));
    return GATE_X[GATE_X.length - 1];
  };
  const bounce = [20.8]; add(20.8, { kind: 'ring', x: 0.74 });
  for (let k = 0; k + 1 < GATE_T.length; k++){ const t = GATE_T[k] + 2, side = GATE_X[k + 1] > 0.5 ? -1 : 1; bounce.push(t); add(t, { kind: bnc[(k + 1) % bnc.length], x: clamp(0.5 + side * 0.24, 0.22, 0.78) }); }
  for (let t = 20.5, k = 0; t <= 40.5; t += 0.85, k++) if (!GATE_T.some(g => Math.abs(g - t) < 0.3) && !bounce.some(g => Math.abs(g - t) < 0.5)) add(t, { kind: 'gem', x: pathX(t), gem: k % 3 });
  /* the boulders: a rock (or a log) in the middle with gems down one side and something to boink down the other, again and again */
  for (let m = 0; m < 8; m++){
    const t = 41.5 + 1.75 * m, c = 0.5 + 0.2 * Math.sin(m * 1.9 + 0.5), isLog = m % 3 === 2, off = isLog ? 0.24 : 0.2, s = c < 0.5 ? 1 : -1;
    if (isLog) add(t, { kind: 'log', x: c, len: 0.2 }); else add(t, { kind: 'rock', x: c, big: m % 2 });
    for (const dt of [-0.55, 0, 0.55]) add(t + dt, { kind: 'gem', x: clamp(c + s * off, 0.22, 0.78), gem: (m + dt * 2 + 3) % 3 | 0 });
    add(t + 0.1, { kind: bnc[(m + 2) % bnc.length], x: Math.max(0.22, clamp(c - s * 0.19, 0.2, 0.8)) });
    if (m % 2 === 1) add(t + 0.95, { kind: bnc[(m + 4) % bnc.length], x: m % 4 === 1 ? 0.78 : 0.22 });
  }
  /* the hippo (the owner's pick, Hippo C, with the little bird on its head) bobs up beside the chute, halfway down it: boink it (it laughs, 5 points) */
  add(30.4, { kind: 'hippo', x: 0.74 });
  /* the crocodile floats across the river (it comes in on the left, head toward the middle; its caption rises beside its head), with gems down the clear side; then a smoother tongue of gems and boinkables */
  add(55.3, { kind: 'croc', x: 0.25, dir: 1 });
  for (let t = 56.2, k = 0; t <= 59.2; t += 0.75, k++) add(t, { kind: 'gem', x: 0.74, gem: k % 3 });
  for (let t = 59.8, k = 0; t < 64.6; t += 0.9, k++) add(t, { kind: 'gem', x: 0.5 + 0.22 * Math.sin(t * 0.9), gem: k % 3 });
  add(60.2, { kind: 'ball', x: 0.78 }); add(62.2, { kind: 'bumper', x: 0.24 }); add(64, { kind: 'ring', x: 0.76 });
  /* the wave train: a rock on one side, a boinkable on the other, a gem between, swinging from side to side every 1.5 s */
  for (let k = 0; k < 7; k++){
    const t = 65.6 + 1.5 * k, xr = k % 2 ? 0.7 : 0.3;
    if (k % 3 === 2) add(t, { kind: 'log', x: xr, len: 0.18 }); else add(t, { kind: 'rock', x: xr, big: k % 2 });
    add(t + 0.75, { kind: bnc[(k + 3) % bnc.length], x: 1 - xr });
    add(t + 0.4, { kind: 'gem', x: 0.5, gem: k % 3 }); add(t + 1.1, { kind: 'gem', x: 0.5 + (k % 2 ? 0.1 : -0.1), gem: (k + 1) % 3 });
  }
  /* the falls: the lip of the little waterfall; the coin shower after it is made as the raft goes over */
  add(LIP_AT, { kind: 'lip', x: 0.5 });
  return out.sort((a, b) => a.at - b.at);
}
export const COURSE = buildCourse();
/* the most points the course could give (the shower is about SHOWER_MAX coins, the crocodile's yawn CROC_GEMS gems) */
export const SHOWER_MAX = 11;
export const MAX_POINTS = COURSE.reduce((a, o) => a + (POINTS[o.kind] || 0), 0) + SHOWER_MAX + CROC_GEMS;

/* ---------- movement ---------- */
export { newPaddler, paddleStep, swingOf, leanOf };
/* the team's steer, -1..1: the average lean of the children here (a child out of view does not count), made a little stronger so that all of them leaning is the full turn */
export const steerOf = (leans) => leans.length ? clamp(leans.reduce((a, b) => a + b, 0) / leans.length * STEER.gain, -1, 1) : 0;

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
  id: 'white-water', moods: ['team', 'move'], unit: 'treasures', done: ['collected', 'treasures'], name: 'Rapid Riders', stars: 1, accent: color('thing.orange'),
  theme: 'spring',   /* its theme (toolbox/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  secs: ROUND, moves: ['paddle', 'lean', 'reach'],
  cover,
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
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'paddle', extra: ['lean', 'reach'] }, cues };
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
    this.say = null; this.pending = null; this.moment = new MomentSlot();
    this.j = new Juice(); this.fx = null; this.rand = rng(31); this.reduced = reducedMotion();
    this.sfxAt = -9; this.flash = 0; this.rapids = rapidsAt(0); this.rough = 0; this.surge = 0; this.roarAt = -9; this.mistK = 0.3; this.dockU = 0; this.landedAt = null; this.celebrated = null;
    this.anchor = {}; this.hidePlayers = false; this.ry = RAFT_Y; this.avgThrust = 0; this.boingAt = -9;
    this.sq = 0; this.sqV = 0; this.pop = 0; this.boinks = 0; this.boinkAt = -9; this.waveN = 0;
  }

  _seats(){ const s = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) s.push(i); return s; }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  stageAt(t = this.t){ return t < STAGES[1] ? 'run' : t < STAGES[2] ? 'chute' : t < STAGES[3] ? 'boulders' : t < STAGES[4] ? 'croc' : t < FINALE ? 'waves' : 'falls'; }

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
      if (sh) this.size[i] += (clamp(sh, 0.05, 0.4) - this.size[i]) * (1 - Math.pow(0.85, dt * 60));      /* (0.15 a frame at 60 a second, the same pace at 30: frame-rate.js) */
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
    /* the current funnels the raft to the middle of the river as it rushes over the falls (and keeps it clear of the move card in the corner) */
    if (!glide && t >= FINALE - 1.5 && !(this.fall && this.fall.t > 2.5)) this.x += (0.5 - this.x) * Math.min(1, dt * 1.4);
    if (glide){ const u = ease((t - GLIDE_AT) / GLIDE_SECS); this.x += (0.5 - this.x) * Math.min(1, dt * 1.6); this.ry = RAFT_Y + (STOP_Y - RAFT_Y) * u; }
    else this.ry = RAFT_Y;
    /* a knock's spin springs back */
    this.spin += this.spinV * dt; this.spinV += (-this.spin * 70 - this.spinV * 6) * dt;
    this.bumpK = Math.max(0, this.bumpK - dt / 0.6); this.wob = Math.max(0, this.wob - dt / 1.6); this.slow = Math.max(0, this.slow - dt / 0.7); this.hop = Math.max(0, this.hop - dt / 0.8);
    const rg = this.rough;
    this.bob += dt * (2.2 + 4.5 * rap + 1.5 * rg);
    this.dy = Math.sin(this.bob) * (0.003 + 0.007 * rap + 0.006 * rg) + Math.sin(this.bob * 1.9) * 0.004 * (rap + rg);
    const rollRap = Math.sin(this.bob * 0.9) * (0.012 + 0.03 * rap + 0.025 * rg);
    /* the squash after a BOING: a spring (wide and flat, then tall and thin, then still) */
    this.sq += this.sqV * dt; this.sqV += (-this.sq * 170 - this.sqV * 9) * dt; this.sq = clamp(this.sq, -0.22, 0.22);
    this.pop = Math.max(0, this.pop - dt / 0.5);
    this.tilt = clamp(this.vx / STEER.vx, -1, 1) * STEER.tilt + this.spin + rollRap;
    /* the falls' lift and the big wave's hop */
    let lift = 0, cheer = 0;
    if (this.fall){
      const f = this.fall.t = this.fall.t + dt, u = f;
      /* up and out over the lip, a hang in the air, then down hard and a bounce back */
      lift = u < 0.75 ? 0.16 * ease(u / 0.75) : u < 1.05 ? 0.16 - 0.24 * ease((u - 0.75) / 0.3) : u < 1.9 ? -0.08 * (1 - ease((u - 1.05) / 0.85)) : 0;
      cheer = ease((u - 0.1) / 0.3) * (u < 3.6 ? 1 : clamp(1 - (u - 3.6) / 0.6, 0, 1));
      if (u >= 0.9 && !this.fall.hit){ this.fall.hit = true; this._plunge(W, H); }
    }
    if (this.hop > 0) lift += 0.06 * Math.sin((1 - this.hop) * Math.PI);
    if (this.pop > 0) lift += 0.07 * Math.sin((1 - this.pop) * Math.PI);
    this.lift = lift; this.cheer = Math.max(cheer, this.celebrated != null && this.t < this.celebrated + 3 ? 0.9 : 0, this.landedAt != null ? 1 : 0);
  }
  _plunge(W, H){
    sfx.splash?.(); sfx.whoosh?.(); this.j.kick(20); this.flash = 0.7; this._spray(W, H, 24); 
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
      if (s.kind === 'wave') this._wave(W, H);
      else if (s.kind === 'chute'){ sfx.whoosh?.(); this.j.kick(3); }
      else if (s.kind === 'boulders'){ sfx.whoosh?.(); this.j.kick(3); }
      else if (s.kind === 'croc') sfx.chime?.(1);
      else if (s.kind === 'hippo'){ sfx.splash?.(); sfx.chime?.(1); }
      else if (s.kind === 'waves') this._wave(W, H);
      else if (s.kind === 'celebrate') this._celebrate(W, H);
    }
    /* the wave train's other big waves */
    for (const wt of WAVE_T.slice(1)) if (t >= wt && fire('wt' + wt)) this._wave(W, H);
    const lerpTo = (cur, want, rate, dt) => cur + (want - cur) * Math.min(1, rate * dt);
    const d = this.dt || 1 / 60;
    this.rapids = lerpTo(this.rapids, rapidsAt(t), 2.2, d);
    this.rough = lerpTo(this.rough, t >= STAGES[4] - 0.5 && t < LIP_AT ? 1 : 0, 2, d);
    /* the surge: on toward the lip, the speed and the roughness climb; after the plunge it eases off */
    const surgeWant = t >= SURGE_AT && !(this.fall && this.fall.hit) ? 1 : 0;
    this.surge = lerpTo(this.surge, surgeWant, surgeWant ? 1 / SURGE.ramp * 2.2 : 0.8, d);
    if (t >= SURGE_AT && fire('surge')){ sfx.whoosh?.(); sfx.splash?.(); this.j.kick(8); this.flash = 0.3; this._spray(W, H, 14); this.hop = 1; }
    if (this.surge > 0.5 && !(this.fall && this.fall.hit) && t - this.roarAt > SURGE.roarGap * (1.2 - 0.5 * this.surge)){
      this.roarAt = t; sfx.whoosh?.(); this.j.kick(2 + 3 * this.surge); this._spray(W, H, 6);
    }
    this.mistK = lerpTo(this.mistK, ((this.lipY != null && this.lipY > -0.1) || (this.surge > 0.3 && !this.lipPassed)) && !this.landedAt ? 1 : t >= 3 ? 0.3 + 0.5 * this.rapids : 0.3, 0.9, d);
  }
  /* a big wave lifts the raft: a hop, a shake and a spray */
  _wave(W, H){ sfx.whoosh?.(); this.hop = 1; this.j.kick(6); this.flash = 0.25; this._spray(W, H, 10); }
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
    this.v = (SPEED.v0 + SPEED.v1 * this.push) * (1 + SPEED.rapids * this.rapids) * (1 - 0.45 * ease(this.slow)) * f * (1 + (SURGE.k - 1) * this.surge);
    const dy = this.v * dt; this.scroll += dy;
    /* what floats in */
    while (this.next < COURSE.length && COURSE[this.next].at - SPEED.ahead <= t){ this._spawn(COURSE[this.next]); this.next++; }
    if (this.showerAt != null) while (this.showerAt <= t && this.showerAt < DOCK_AT - 0.5){
      this.items.push({ kind: 'coin', x: 0.5 + 0.28 * Math.sin(this.showerN * 0.62), y: SPEED.spawnY, r: R.coin, state: 0, k: 0 }); this.showerN++; this.showerAt += SHOWER_GAP;
    }
    const S = SIZE * H, rx = this.x * W, ry = (this.ry + this.dy) * H;
    for (const o of this.items){
      o.y += dy;
      if (o.kind === 'lip'){ this.lipY = o.y; if (o.y >= RAFT_Y - 0.02 && !this.lipPassed){ this.lipPassed = true; this.fall = { t: 0, hit: false }; sfx.whoosh?.(); sfx.hooray?.(); } continue; }
      /* a thing that was boinked (or popped out of the crocodile) slides off and slows down */
      if (o.bvx || o.bvy){ o.x = clamp(o.x + o.bvx * dt, X_MIN - 0.03, X_MAX + 0.03); o.y += o.bvy * dt; const dr = Math.exp(-dt * 1.7); o.bvx *= dr; o.bvy *= dr; if (Math.abs(o.bvx) < 0.003 && Math.abs(o.bvy) < 0.003) o.bvx = o.bvy = 0; }
      if (o.spin) o.rot = (o.rot || 0) + o.spin * dt, o.spin *= Math.exp(-dt * 1.2);
      if (o.jel > 0) o.jel = Math.max(0, o.jel - dt / 0.9);
      if (o.laugh > 0 && o.kind === 'hippo') o.laugh = Math.max(0, o.laugh - dt / 1.6);
      const edge = o.kind === 'rock' || o.kind === 'log' || isBoink(o.kind) ? this._edge(o, W, H) : null;
      if (o.hit && edge) this._apart(o, edge, rx, ry, dt, W, H);
      if (o.state === 2 || o.state === 1 || o.state === 3){ o.k += dt; if (o.kind === 'croc') this._croc(o, dt, W, H); continue; }
      const px = o.x * W, py = o.y * H;
      if (o.kind === 'gate'){
        if (py >= ry){ o.state = 2; o.k = 0; const ok = Math.abs(rx - px) < (GATE_GAP / 2) * W - 0.12 * S; o.ok = ok; if (ok) this._passGate(o, W, H); else o.miss = true; }
        continue;
      }
      if (o.kind === 'croc') this._croc(o, dt, W, H);
      if (edge){
        const [hw, hl] = edge;
        if (!o.hit && o.y < 1 && ((px - rx) / hw) ** 2 + ((py - ry) / hl) ** 2 < 1){ o.hit = true; if (o.kind === 'rock' || o.kind === 'log') this._bump(o, px, py, W, H); else this._boink(o, px, py, W, H); }
        continue;
      }
      /* a treasure: the raft collects it only when the raft itself touches it (no pull: the owner found it far too easy, 2026-12-08) */
      const rad = o.r * H, tx = (px - rx) / (0.3 * S + rad * 0.8), ty = (py - ry) / (0.42 * S + rad * 0.8);
      if (tx * tx + ty * ty < 1) this._collect(o, px, py, W, H);
    }
    this.items = this.items.filter(o => o.y < 1.2 && o.x > -0.3 && o.x < 1.3 && !(o.state === 1 && o.k > 0.6));
  }
  /* how near the raft's middle a solid thing's middle may come: [across, along], in pixels */
  _edge(o, W, H){
    const S = SIZE * H, long = o.kind === 'log' || o.kind === 'croc';
    return [long ? o.len * W / 2 + (o.kind === 'croc' ? 0.12 : 0.26) * S : 0.28 * S + o.r * H + (o.kind === 'rock' ? 0 : 0.02 * S),
      o.kind === 'log' ? 0.34 * S + o.thick * H / 2 : o.kind === 'croc' ? 0.3 * S + o.len * W * 0.13 : 0.34 * S + o.r * H * 0.8];
  }
  /* after the knock, the raft and the thing never slide through each other: what is heavy shoulders the raft aside, and the raft shoulders the rest */
  _apart(o, [hw, hl], rx, ry, dt, W, H){
    const dx = this.x * W - o.x * W, v = (o.y * H - ry) / hl, over = hw * Math.sqrt(Math.max(0, 1 - v * v)) - Math.abs(dx);
    if (o.kind === 'log' || over <= 0) return;      /* (a log is as wide as half the river: the raft goes over it) */
    const by = (dx < 0 ? -1 : 1) * over / W * Math.min(1, dt * 9);
    if (o.kind === 'rock' || o.kind === 'hippo' || o.kind === 'croc') this.x = clamp(this.x + by, X_MIN, X_MAX); else o.x -= by;
  }
  _spawn(c){
    const o = { kind: c.kind, x: c.x, y: SPEED.spawnY, r: R[c.kind], state: 0, k: 0, gem: c.gem || 0 };
    if (c.kind === 'rock'){ if (c.big) o.r = R.bigRock; o.y = SPEED.spawnY - 0.04; o.tint = c.big ? 1 : 0; }
    else if (c.kind === 'log'){ o.len = c.len; o.thick = R.log; o.ang = (c.x - 0.5) * 0.3; o.y = SPEED.spawnY - 0.04; }
    else if (c.kind === 'gate')o.y = SPEED.spawnY - 0.03;
    else if (c.kind === 'croc'){ o.len = 0.3 * ZOOM * BIG.croc; o.dir = c.dir || 1; o.drift = 0.02 * o.dir; o.y = SPEED.spawnY - 0.1; o.yawn = 0; o.yawned = false; o.laugh = 0; }
    else if (isBoink(c.kind)){ o.rot = (c.x * 7) % TAU; o.y = SPEED.spawnY - 0.03; }
    this.items.push(o);
  }
  /* the crocodile: it drifts across the river, and as it comes in view it YAWNS (its mouth wide) and three gems pop out of it */
  _croc(o, dt, W, H){
    if (o.state === 0 && !o.hit) o.x = clamp(o.x + o.drift * dt, 0.18, 0.82);
    if (o.yawnT != null){
      o.yawnT += dt; o.yawn = Math.sin(clamp(o.yawnT / 1.8, 0, 1) * Math.PI) ** 0.6;
      if (!o.popped && o.yawnT > 0.7){
        o.popped = true; sfx.chime?.(2);
        const hx = o.x + o.dir * o.len * 0.38;
        for (let m = 0; m < CROC_GEMS; m++) this.items.push({ kind: 'gem', x: hx, y: o.y + 0.02, r: R.gem, state: 0, k: 0, gem: m, bvx: o.dir * (0.1 + 0.07 * m) + (m - 1) * 0.03, bvy: 0.1 + 0.05 * m });
        if (this.fx) this.fx.sparkle(hx * W, o.y * H, 'ui.gold', 8);
      }
      if (o.yawnT > 1.8){ o.yawnT = null; o.yawn = 0; }
    }
    if (o.laugh > 0) o.laugh = Math.max(0, o.laugh - dt / 1.4);
  }
  _collect(o, px, py, W, H){
    o.state = 1; o.k = 0;
    const riders = this._riders(W, H), who = riders.length ? shareTo(riders, this.score, px, py, this.x * W) : null, pts = POINTS[o.kind] || 1;
    this.total += pts; if (who != null) this.score[who] += pts;
    this.gems++;
    const r = riders.find(q => q.i === who) || { x: this.x * W, y: this.ry * H };
    this.flyers.push({ x: px, y: py, tx: r.x, ty: r.y, k: 0, kind: o.kind, gem: o.gem });
    if (this.fx){ this.fx.sparkle(px, py, 'ui.gold', 7); }
    this.j.score(r.x, r.y - SIZE * H * 0.2, pts, { color: who != null ? PLAYER_COLORS[who] : null });
    sfx.chime?.(1);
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
    if (n > this.stars){ this.stars = n; sfx.fanfare?.(); this.j.kick(5); if (this.fx) this.fx.confetti(this.W * 0.5, this.H * 0.12, 24, 1);  }
  }
  /* a knock: a soft boing, the raft spins a little and slides off, the riders wobble; nothing is lost */
  _bump(o, px, py, W, H){
    const dir = Math.sign(this.x * W - px) || (this.rand() < 0.5 ? -1 : 1);
    this.vx += dir * 0.5; this.spinV += dir * 5; this.bumpK = 1; this.wob = 1; this.slow = 1;
    sfx.boing?.(1); this.j.kick(3);
    if (this.t - this.boingAt > 2){ this.boingAt = this.t; this.j.pop?.(px, py - SIZE * H * 0.2, POPS.boing, color('ui.gold'), 1); }
    this.rings.push({ x: px, y: py, r: SIZE * H * 0.7, k: 0, len: 0.6 });
    if (this.fx) this.fx.dust(px, py, dir, 'earth.snow', 5);
  }

  /* a BOINK: the raft squashes and bounces off a bouncy thing with a big BOING; the thing wobbles, bounces away and floats on; the team gets its points */
  _boink(o, px, py, W, H){
    const rx = this.x * W, dir = Math.sign(rx - px) || (this.rand() < 0.5 ? -1 : 1), S = SIZE * H, pts = POINTS[o.kind] || 1;
    this.vx += dir * 0.85; this.spinV += dir * 7; this.bumpK = 1; this.wob = 1; this.pop = 1; this.sqV = 3.4; this.boinks++;
    const big = o.kind === 'croc' || o.kind === 'hippo';
    this.j.kick(big ? 7 : 4);
    /* the thing: wobbles, tumbles and bounces off, then floats on down the river (the crocodile just laughs and shakes) */
    o.state = 3; o.k = 0; o.jel = 1;
    if (big) o.laugh = 1;
    else { o.bvx = -dir * 0.5; o.bvy = -0.2; o.spin = -dir * 7; }
    const riders = this._riders(W, H), who = riders.length ? shareTo(riders, this.score, px, py, rx) : null;
    this.total += pts; if (who != null) this.score[who] += pts;
    const r = riders.find(q => q.i === who) || { x: rx, y: this.ry * H };
    this.j.score(r.x, r.y - S * 0.2, pts, { color: who != null ? PLAYER_COLORS[who] : null });
    const hitX = (px + rx) / 2, hitY = (py + (this.ry + this.dy) * H) / 2;
    this.rings.push({ x: hitX, y: hitY, r: S * 0.8, k: 0, len: 0.55, gold: true }, { x: hitX, y: hitY, r: S * 0.5, k: 0, len: 0.4 });
    if (this.fx){ this.fx.sparkle(hitX, hitY, 'ui.gold', 12); this.fx.dust(hitX, hitY, dir, 'earth.snow', 4); }
    if (this.t - this.boingAt > 2.5){ this.boingAt = this.t; this.j.pop?.(hitX, hitY - S * 0.5, POPS.boing, color('ui.gold'), 1); }
    /* the sound: one every 0.22 s at most, and its own for each thing */
    if (this.t - this.boinkAt > 0.22){
      this.boinkAt = this.t;
      const k = o.kind;
      if (k === 'duck') sfx.squeak?.(); else if (k === 'ring') sfx.spring?.(2); else if (k === 'barrel') sfx.pop?.(0.8, 0); else if (k === 'croc' || k === 'hippo'){ sfx.boing?.(4); sfx.chime?.(1); } else sfx.boing?.(k === 'bumper' ? 3 : 1);
    }
    this._stars();
  }

  /* the finale: the dock slides in, the raft glides to it and the river stops */
  _finale(dt, W, H){
    const t = this.t;
    if (t >= LANDED && !this.fired.has('landed')){
      this.fired.add('landed'); this.landedAt = t;
      sfx.hooray?.(); sfx.fanfare?.(); this.j.kick(8);
      for (const x of [0.25, 0.75]) this.fx.confetti(W * x, H * 0.3, 40, 1.2);
    }
  }

  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const t = this.t;
    riverWorld(c, W, H, this.scroll, { t, rapids: this.rapids, pads: 1, dusk: 0, lanes: [], zoom: ZOOM, wild: true });   /* lily pads by the banks (the owner, 2026-12-12: "Banks plus lily pads, reeds") */
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    if (!this.reduced) rushLines(c, W, H, this.surge * (this.fall && this.fall.hit ? 0 : 1), t);
    this._creatures(c, W, H);
    this._things(c, W, H);
    if (!this.hidePlayers) this._raftDraw(c, W, H);
    this._structures(c, W, H);
    for (const r of this.rings) ring(c, r.x, r.y, r.r, r.k, r.gold ? 'ui.gold' : 'earth.snow');
    for (const f of this.flyers) this._flyer(c, f, H);
    this.j.draw(c, H);
    if (this.fx) this.fx.draw(c);
    if (shook) c.restore();
    mist(c, W, H, this.mistK * (this.landedAt ? 0 : 1), t);
    if (this.flash > 0){ c.save(); c.globalAlpha = this.flash * 0.3; c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, H); c.restore(); }
  }

  _creatures(c, W, H){
    const t = this.t;
    /* friendly fish jump by the banks in the white water */
    for (let m = 0; m < 2; m++){
      const k = ((t * 0.3 + m * 0.5) % 1);
      if (k < 0.5) fishJump(c, W * (m % 2 ? 0.19 : 0.81), H * (0.28 + 0.2 * m), H * 0.1 * ZOOM, k * 2, m % 2 ? 1 : -1, 'beach.crab');
    }
  }

  /* what floats on the river, all of it under the raft */
  _things(c, W, H){
    const t = this.t;
    for (const o of this.items){
      const x = o.x * W, y = o.y * H;
      if (o.kind === 'lip'){ plunge(c, W, H, y, clamp(1 - (y / H - 0.2) / 1.0, 0, 1) * (o.y > 0 ? 1 : 0), t); fallLip(c, W, H, y, 1, t); continue; }
      if (o.kind === 'gate'){ this._gate(c, o, x, y, W, H); continue; }
      if (y < -H * 0.15 || y > H * 1.12) continue;
      if (o.state === 1) continue;
      const a = clamp((o.y + 0.12) / 0.14, 0, 1), opt = { rot: (o.rot || 0) + (o.state === 0 ? t * 0.3 : 0), jelly: o.jel || 0 };
      if (o.kind === 'gem') gem(c, x, y, o.r * H, t, o.gem, a);
      else if (o.kind === 'coin') coin(c, x, y, o.r * H, t, a);
      else if (o.kind === 'duck'){ c.save(); c.translate(x, y); if (o.rot && o.state === 3) c.rotate(o.rot * 0.35); if (o.jel > 0.01){ const w = o.jel * 0.15 * Math.sin(t * 30); c.scale(1 + w, 1 - w); } rubberDuck(c, 0, 0, o.r * H, t, a); c.restore(); }
      else if (o.kind === 'ball') beachBall(c, x, y, o.r * H, t, a, opt);
      else if (o.kind === 'ring') swimRing(c, x, y, o.r * H, t, a, opt);
      else if (o.kind === 'barrel') barrel(c, x, y, o.r * H, t, a, opt);
      else if (o.kind === 'bumper') bumper(c, x, y, o.r * H, t, a, opt);
      else if (o.kind === 'croc'){ /* Croc E (owner's pick, 2026-12-08): drawn facing right, mirrored when it swims left; about 1.4 widths long */
        c.save(); c.translate(x, y); if (o.dir < 0) c.scale(-1, 1); crocE(c, 0, 0, o.len * W / 1.4, { t, pose: Math.max(o.laugh || 0, o.jel || 0) }); c.restore(); }
      else if (o.kind === 'hippo'){ hippoC(c, x, y, o.r * H * 2.6, { t, pose: Math.max(o.laugh || 0, o.jel || 0) }); }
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
    const u = ease(f.k), x = f.x + (f.tx - f.x) * u, y = f.y + (f.ty - f.y) * u - Math.sin(u * Math.PI) * H * 0.08, r = H * R.gem * (1 - 0.55 * u);
    if (f.kind === 'coin') coin(c, x, y, r, this.t); else gem(c, x, y, r, this.t, f.gem);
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
    const riders = this.order.map((i) => ({
      tint: PLAYER_COLORS[i], look: lookOf(i), ang: this.ang[i], lean: clamp(this.lean[i] + Math.sin(t * 22 + i) * this.wob * 0.6, -1, 1),
      wob: Math.sin(t * 14 + i * 2) * 0.012 * this.wob + (this.cheer > 0.5 ? Math.abs(Math.sin(t * 9 + i)) * -0.012 * this.cheer : 0), cheer: this.cheer
    }));
    raft(c, x, y, S, { riders, tilt: this.tilt, t, bump: this.bumpK, lift: this.lift, squash: this.sq });
    /* the splashes where a paddle goes in */
    for (const i of this.order) for (const sp of this.splashes[i]){
      const q = this._at(sp.x, sp.y, W, H); splash(c, q.x, q.y, S * 0.9, sp.k, sp.side);
    }
  }

  /* the river line: how far down the river the raft is, no numbers: one raft marker, the finish flag at the top */
  /* ---------- the shell's side ---------- */
  holdStep(dt){ this.t += dt; this.j.step(dt); this.fx && this.fx.step(dt); }
  /* How to play (0091): the move and its words */
  howTo(){ return { move: 'paddle', text: this._firstWords(), icon: '', steps: [{ move: 'paddle', text: 'Paddle together!', secs: 2.8 }, { move: 'lean', text: 'Lean to steer!', side: Math.sign(this.steer) || 1, secs: 3.4 }] }; }
  /* the loading screen names a move and the pretend child does it (tools/playtest/rig.mjs): one ride, no jumps (0298) */
  teach(){ return false; }
  /* the lean from when the chute begins, arms up for the falls */
  needs(){ const { t } = this; return t < STAGES[1] + 1 ? 'paddle' : t < STAGES[1] + 10 ? 'lean' : t < FINALE - 0.5 ? 'paddle' : t < FINALE + 4 ? 'armsup' : null; }
  _firstWords(){ return this._seats().length === 1 ? 'Paddle and lean to steer!' : 'Paddle together!'; }
  hud(){
    const score = Array.from({ length: MAX_PLAYERS }, (_, i) => Math.round(this.shown[i]));
    return { score, scoreText: score.map(fmt), scoreStyle: 'face', showLives: false, goal: { fill: clamp(this.t / LANDED, 0, 1), journey: 'raft' }, words: this.say, moment: this.moment.spec };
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
