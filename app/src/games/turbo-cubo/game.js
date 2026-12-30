/* Cubo Kart (LABS; its brief: docs/turbo-cubo/README.md): a kart race for everybody at once, each child with a part of the screen of their own. Three laps of one hilly
   road, about 90 seconds; whoever crosses the finish line first wins. The karts drive by themselves and the children steer. Bear cubs race too, always near the child who leads, so there is somebody to catch.

   THE START: everybody on the line, a countdown, and RUNNING ON THE SPOT revs the engine: the more, the longer the boost at GO.
   BOTH HANDS OUT, in front or to the sides, and the kart goes; hands down and it brakes to a stop. A LEAN steers. A bend pushes a kart outwards, so it has to be steered round; the inside is shorter, the
   grass is slow. A long hard turn slides: smoke, skid marks, then rainbow sparks, and coming out of it gives a short boost.
   A RAINBOW CUBE hovers over the driver's head, then bursts to show a rocket (a burst of speed) or a beach ball (rolls up the road at the next kart): both arms up uses it.
   A bump is a wobble and nothing more. Whoever is behind drives a little faster and finds more rockets.
   With the MOUSE the kart goes, its side of the screen steers and a click uses what the cube gave. */
import { ArmsUpWatch, RunWatch, clamp, color, createFx, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, riderLeanOf, sfx, torsoLean, visOf, SEEN, L as POINT, fxState } from '../../../kit/index.js';
import { ahead, ARROWS, CONES, CRATER, EDGE, GOLD_ARROWS, HALF, LAP, LAPS, CUBES, RAMPS, roadAt, VOLCANO } from './track.js';
import { RAINBOW } from './level.js';
import { drawRace, HOVER, panesFor } from './view3d.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- the rules ---------- (metres and seconds) */
export const ROUND = 90, FINALE = 75, CELEBRATE = 87.5;                 /* about how long a race (LAPS laps) lasts, and when its last part starts */
export const COUNT = 6, GRID = 2.5, ROW = 4.6, LANE = 2.3;                                              /* the start: this long before GO; the first row this far behind the line, the next ones so far behind that, two in a row so far from the middle */
const REV = 0.27, REV_BOOST = 2.6;                                               /* how much of a full rev a second of hard running gives, and how long a full one boosts */
const POINTS = [10, 8, 7, 6, 5, 4, 3, 2];                                            /* what each place is worth */
const DASH = 270;                                                                /* the last dash: this many metres before the first child is home */
export const LATE = 15, LONGEST = 130;                                                  /* the race ends this long after the first child is home, and never lasts longer than that */
export const SPEED = 17, TURBO = 1.45, GRASS = 0.65, WOBBLE = 0.4;                 /* a kart's speed, and how much of it with a turbo, on the grass, in a wobble */
const SIDEWAYS = 8, PUSH = 0.55, PUSH_MAX = 5, HOME = 2;                        /* how fast full steering moves a kart across, how hard a bend pushes it out, and how fast the grass rolls it back to the road */
const CATCH_UP = 0.12, CATCH_FAR = 60;                                           /* the furthest behind drive so much faster (all of it when so far behind) */
const FULL_LEAN = 0.7, DEAD_LEAN = 0.08;                                         /* a lean (shoulders past the hips, in shoulder widths) that is full steering, and one that is still straight */
const BRAKE = 18, REST = 0.4, READY = 2;                                         /* hands down: how hard a kart brakes (m/s each second: about a second to a stop), how long they may drop (s) before it does, and how long after GO they may take to come out */
const STALL = 1.8;                                                               /* how long a ball stops a kart: it spins round, then stands there dizzy (s) */
const WIDE = 2.1, LONG = 3, ROCK = 0.45;                                         /* a kart's width and length as far as bumping goes, and how long it rocks after a bump (s) */
const SLIDE = 4, CHARGE = 0.9;                                                    /* how fast across the road (m/s) is a slide, and how long one lasts before it earns a boost */
const STUCK = 3;                                                                  /* a child who has not done the move for so long is shown it (s) */
export const KEEP = 7, KARTS = 8;                                     /* what a cube gave is used by itself after so long; and how many karts race */
/* what joins the race when; each is on the road from then on */
export const SURPRISES = [[8, 'arrows'], [18, 'cubes'], [30, 'ramps'], [42, 'balls'], [54, 'cones'], [65, 'balls'], [FINALE, 'finale'], [CELEBRATE, 'celebrate']];
const from = (kind) => SURPRISES.find(s => s[1] === kind)[0];

/* the pacing checker's timeline (src/games/pacing.js): a bend to steer round is always coming */
export function timeline(){
  const lifts = [24, 40, 56, 72], acts = Array.from({ length: Math.floor((CELEBRATE - 4) / 4) + 1 }, (_, k) => 4 + k * 4).map(t => ({ t, move: lifts.includes(t) ? 'lift' : 'lean', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: [['first-lap', 0, 25, 'warm'], ['ramps', 25, 50, 'build'], ['busy-road', 50, FINALE, 'peak'], ['last-dash', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'lean', extra: ['lift'] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'turbo-cubo', name: 'Cubo Kart', moods: ['move', 'versus'], unit: 'points', stars: 1, accent: color('toy.red'), secs: ROUND, finishLine: true, ownStart: true, lastTicks: false, noHands: true,
  theme: 'spring', moves: ['run', 'lean', 'lift'],
  create(n){ return new TurboCubo(n); },
  /* the cover (ui/cover-art.js; tools/cover-pictures.html waits for its models first) */
  cover: coverOf((n) => new TurboCubo(n)),
  timeline
};

/* are both hands stuck out? Each wrist well above the hips, whether it is in front or to the side (straight at the camera is where it sees hands worst, so any height will do). null: not seen */
export function handsOut(p){
  const lm = p && p.lm; if (!lm) return null;
  const [l, r, ls, rs, lh, rh] = [POINT.L_WRIST, POINT.R_WRIST, POINT.L_SHOULDER, POINT.R_SHOULDER, POINT.L_HIP, POINT.R_HIP].map(i => lm[i]);
  if (visOf(l) < SEEN || visOf(r) < SEEN) return null;
  return Math.max(l.y, r.y) < lerp((ls.y + rs.y) / 2, (lh.y + rh.y) / 2, 0.68);
}

/* how far a child leans, -1..1: gentler than the kit's reading, which is full at a small lean (for a kart, all or nothing) */
const steerOf = (p, st, dt) => { const t = p.lm && torsoLean(p.lm); return t == null ? riderLeanOf(p, st, dt) : Math.sign(t) * clamp((Math.abs(t) - DEAD_LEAN) / (FULL_LEAN - DEAD_LEAN), 0, 1); };


/* a kart: d metres driven, x metres right of the middle, v and vx its speed along and across, up off the road, item what a cube gave it, held for how long (below 0: still in its cube), from where the cube came (metres ahead, and across), rest how long since the hands were out (below 0: still time to put them out); brake: braking, surge: how hard it speeds up (1) or slows down (-1) just now; reach, cheer: the driver does what the child does: how far the arms are out in front, and how long they stay up (s) after using something; spin: seconds left of the stop from a ball; rock, tip: rocking after a bump, and which way; touch: just touched another kart;
   drift: how long it has been sliding, tail: how far its back swings out (0..1), puff: when the next smoke comes, rocket: whether a rocket drives this turbo; rev: how far the engine is revved up on the line (0..1); home, place: when it crossed the finish line, and as which; still: how long since it was revved (before GO) or steered (after), used: whether the child has used an item yet, way: the way it was last steered, wait: how long yet it stands whatever the hands do (while teaching) */
const fresh = () => ({ d: 0, x: 0, v: 0, vx: 0, steer: 0, up: 0, vy: 0, turbo: 0, wobble: 0, spin: 0, drift: 0, tail: 0, puff: 0, rocket: false, rev: 0, home: 0, place: 0, rock: 0, tip: 0, touch: 0, safe: 0, item: null, held: 0, from: [0, 0], rest: -READY, brake: false, surge: 0, reach: 0, cheer: 0, lean: {}, still: 0, used: false, way: 1, wait: 0 });

/* the loading screen teaches the moves one at a time, each at a moment of the real race made for it (0298): how each line of howTo() begins (the ones not here just drive on). The last: a cube on the road, and cubs in front to fly past */
const LESSONS = { 0: { count: 3 }, 1: { t: 5, d: 22, wait: 0.5, ahead: [220] }, 3: { t: 20, d: -44, v: SPEED, rest: 0, ahead: [30, 37, 44] } };

export class TurboCubo {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.rand = rng(7);
    const kart = (i, bear) => ({ i, bear, ...fresh() });
    this.karts = Array.from({ length: this.players }, (_, i) => kart(i, false));
    this.cubs = Array.from({ length: KARTS - 1 }, (_, i) => kart(MAX_PLAYERS + i, true));
    this.seen = this.karts.map(() => false); this.order = []; this.clicks = pose.mouse.clicks || 0;
    this.taken = CUBES.map(() => -9); this.loose = []; this.bits = []; this.skids = []; this.arms = new ArmsUpWatch();      /* taken: when each cube was; loose: what lies or rolls on the road; bits: whatever flies (rainbow pieces, smoke, sparks), skids: marks on the road */
    this.count = COUNT; this.running = new RunWatch(); this.homes = 0; this.dash = false;
    this.t = 0; this.idle = 0; this.next = 0; this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion();
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this._line();
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* the children, left to right as they stood when they came in: the order of their parts of the screen */
  _seats(){ return this.order.length ? this.order : this.karts.map(k => k.i); }
  /* who races: the children who are here, and cubs in the places left, always eight */
  get bears(){ return this.cubs.slice(0, KARTS - this._seats().length); }
  get all(){ return [...this._seats().map(i => this.karts[i]), ...this.bears]; }
  /* the grid: two in a row, the cubs in front, so that everybody has somebody to catch */
  _line(){ [...this.bears, ...this._seats().map(i => this.karts[i])].forEach((k, n) => { k.d = -GRID - (n >> 1) * ROW; k.x = n % 2 ? LANE : -LANE; }); }
  /* the track from the air (Cubo Kart Polished only): how many seconds of it are left */
  get flying(){ return Math.max(0, this.count - COUNT); }
  get lead(){ return Math.max(...this._seats().map(i => this.karts[i].d)); }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; if (this.count > 0) return this._grid(dt); this.t += dt;
    while (this.next < SURPRISES.length && this.t >= SURPRISES[this.next][0]) this._surprise(SURPRISES[this.next++][1]);
    if (!this.dash && this.lead > LAPS * LAP - DASH){ this.dash = true; sfx.fanfare?.(); }
    this._read(dt);
    for (const k of this.bears) this._bear(k);
    for (const k of this.all) this._drive(k, dt);
    this._bumps(dt); this._things(dt); this._scene(dt);
    this._finish();
  }

  teach(n){
    const at = LESSONS[n]; if (!at) return false;
    const { count = 0, t = 0, ahead: cubs, ...how } = at; this._come(); for (const k of this.all) Object.assign(k, fresh());
    Object.assign(this, { count, t, next: SURPRISES.length, loose: [], bits: [], skids: [], rand: () => 0 }); this.taken.fill(-9); this._line();
    Object.assign(this.karts[this._seats()[0]], how); if (cubs) this.bears.forEach((k, i) => Object.assign(k, { d: how.d + (cubs[i] ?? 200 + i * 6), x: [3, -3, 2.5][i % 3], v: SPEED * 0.7 }));
    return n > 0;
  }

  /* ---------- the start and the finish ---------- */
  /* on the line: 3, 2, 1, and whoever runs on the spot revs up; at GO the engine lets go */
  _grid(dt){
    const was = Math.ceil(this.count); this.count -= dt; this._read(dt); this._scene(dt); if (this.flying) return;
    const run = this.running.step(dt, pose.players, this.players), n = Math.ceil(this.count);
    for (const k of this.all){
      const hard = k.bear ? 0.35 : pose.mouse.active && !k.auto ? 0.8 : run[k.i]?.run || 0; k.revving = hard > 0.1; k.still = k.revving ? 0 : k.still + dt; k.rev = clamp(k.rev + (hard > 0.1 ? hard * REV : -0.12) * dt, 0, 1);
      if ((k.puff -= dt * (0.4 + k.rev * 2)) <= 0){ k.puff = 0.22; for (const s of [-1, 1]) this._fly({ d: k.d - 1.5, x: k.x + s * 0.22, up: 0.6, vd: -2 - k.rev * 4, vy: 1.2, vx: s * 0.5, size: 0.4 + k.rev * 0.5 }); }
    }
    if (n < was && n > 0 && n <= 3) sfx.readyBeep?.(4 - n);
    if (this.count <= 0){ sfx.goHorn?.(); for (const k of this.karts){ k.rest = -READY; k.still = 0; } for (const k of this.all) if (k.rev > 0.15) this._turbo(k, 0.4 + k.rev * REV_BOOST); }
  }
  lapOf(k){ return clamp(Math.floor(k.d / LAP) + 1, 1, LAPS); }
  /* over the line for the last time: the kart rolls on by itself. The race is over when every child is home, or a while after the first */
  _finish(){
    for (const k of this.all) if (!k.home && k.d >= LAPS * LAP){ k.home = this.t; k.place = ++this.homes; if (!k.bear){ sfx.hooray?.(); const p = this.panes()[this._seats().indexOf(k.i)]; if (p) this.fx?.confetti(p.x + p.w / 2, p.y + p.h * 0.3, 40, 1.2); } }
    const kids = this._seats().map(i => this.karts[i]), first = Math.min(...kids.map(k => k.home || Infinity)), last = Math.max(...kids.map(k => k.home || Infinity));
    this.over = this.t > last + 2.5 || this.t > first + LATE || this.t > LONGEST;
  }

  /* ---------- the children ---------- */
  _come(){
    for (const { i } of this.karts) if (this._here(i) && !this.seen[i]){
      /* (whoever comes in later starts beside the last one) */
      if (this.order.length) this.karts[i].d = Math.min(...this.order.map(o => this.karts[o].d));
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
      if (!this.t) this._line();
    }
  }
  /* the only place that knows how a kart goes, is steered and uses what it holds */
  _read(dt){
    this._come(); const up = this.arms.step(dt, pose.players, this.players), clicks = pose.mouse.clicks || 0, clicked = pose.mouse.active && clicks > this.clicks; this.clicks = clicks;
    for (const k of this.karts){
      const p = pose.players[k.i], here = this._here(k.i), want = here && !k.home ? steerOf(p, k.lean, dt) : 0, out = (k.wait > 0 ? false : here ? handsOut(p) : null) ?? (pose.mouse.active || null);
      k.wait -= dt; if (out != null) k.rest = out ? 0 : k.wait > 0 ? 9 : k.rest + dt;          /* (hands the camera loses for a moment stay as they were) */
      k.auto = !here || !!k.home; k.steer += (want - k.steer) * Math.min(1, dt * 12); if (Math.abs(want) > 0.2) k.way = Math.sign(want); if (this.count <= 0) k.still = Math.abs(want) > 0.2 ? 0 : k.still + dt;
      if (k.item && k.held >= 0 && (up[k.i].fired || clicked)){ k.used = true; this._use(k); }
    }
  }
  /* a cub keeps near the leading child, now in front and now behind, and weaves a little */
  _bear(k){
    const n = k.i - MAX_PLAYERS, near = this.lead + 9 - n * 5.5 + 8 * Math.sin(this.t * 0.23 + n * 2) - this.dash * 14;                  /* (on the last stretch they hang back a little: a child should be able to win) */
    k.pace = clamp((near - k.d) * 0.06, -0.3, 0.3); k.steer = clamp((Math.sin(this.t * 0.5 + n * 2.1) * 3.8 - k.x) * 0.5, -1, 1); k.auto = true;
  }

  /* ---------- the driving ---------- */
  _drive(k, dt){
    const { k: bend } = roadAt(k.d), behind = k.bear ? k.pace : CATCH_UP * clamp((this.lead - k.d) / CATCH_FAR, 0, 1);
    for (const key of ['turbo', 'wobble', 'safe', 'spin', 'rock', 'touch', 'cheer']) k[key] = Math.max(0, k[key] - dt);
    const braked = k.brake, speed = k.v; k.brake = !k.auto && k.rest > REST && !k.up; if (k.brake) k.turbo = 0;
    const off = Math.abs(k.x) > HALF, top = SPEED * (1 + behind) * (k.spin ? 0 : k.wobble ? WOBBLE : k.turbo ? TURBO : off && !k.up ? GRASS : 1);
    k.v = k.brake ? Math.max(0, k.v - BRAKE * dt) : k.v + (top - k.v) * Math.min(1, dt * (top > k.v ? 1.8 : k.spin ? 6 : 3));
    k.reach += (!k.brake - k.reach) * Math.min(1, dt * 10);
    k.surge += (clamp((k.v - speed) / dt / BRAKE, -1, 1) - k.surge) * Math.min(1, dt * 8);
    if (!k.bear && k.brake !== braked){ if (k.brake && k.v > 4) sfx.scrub?.(1); else if (!k.brake && k.v < 4) sfx.whoosh?.(); }
    /* (nobody at the wheel, or a cub: it finds its own way round the bends; off the road, a kart rolls back to it) */
    const push = off ? Math.sign(k.x) * HOME : k.auto ? 0 : clamp(PUSH * bend * k.v * k.v, -PUSH_MAX, PUSH_MAX), steer = k.auto && !k.bear ? clamp(-k.x * 0.3, -1, 1) : k.steer;
    k.vx += (steer * SIDEWAYS * Math.min(1, k.v / SPEED) - k.vx) * Math.min(1, dt * 6);
    k.x = clamp(k.x + (k.vx - push) * dt, -EDGE, EDGE);
    const was = k.d, lap = this.lapOf(k); k.d += k.v * dt / Math.max(0.4, 1 - bend * k.x); if (!k.bear && this.lapOf(k) > lap) sfx.twinkle?.();
    if (this.open('ramps') && !k.up && RAMPS.some(r => ahead(was, r * LAP) > 0 && ahead(k.d, r * LAP) <= 0)){ k.vy = 7.5; if (!k.bear) sfx.spring?.(4); }
    /* the crater: whatever is wrong with a kart is over, and it is thrown right across */
    const rim = CRATER - VOLCANO.rim - 0.5, slope = roadAt(k.d).s;
    if (ahead(was, rim) > 0 && ahead(k.d, rim) <= 0) this._leap(k, slope);
    else if (k.up) k.vy -= (slope - roadAt(was).s) * k.v;                            /* (in the air a kart does not follow the road) */
    if (k.vy || k.up){ k.vy -= 14 * dt; k.up += k.vy * dt; if (k.up <= 0){ k.up = k.vy = 0; if (!k.bear) sfx.thump?.(0.5); for (let n = 0; n < 10; n++) this._fly({ d: k.d, x: k.x, up: 0.3, vd: k.v + Math.cos(n * 0.63) * 5, vx: Math.sin(n * 0.63) * 5, vy: 1, size: 1.3 }); } }
    this._tyres(k, dt);
    if (k.item){
      const was = k.held, hidden = was < 0; k.held += dt;
      if (!k.bear && was < 0.4 - HOVER && k.held >= 0.4 - HOVER) sfx.boing?.(0.4);          /* (it lands on the head) */
      if (hidden && k.held >= 0){ this._burst(k.d, k.x, 1, k.up + 3.2); if (!k.bear){ sfx.giftPop?.(); this._sparkle(k, 'ui.gold', 10); } }
      if (k.held > (k.bear ? 2.5 : KEEP)) this._use(k);
    }
  }
  _leap(k, slope){
    k.v = Math.max(k.v, SPEED); k.wobble = k.spin = 0; k.safe = Math.max(k.safe, 2); k.vy = Math.max(1.5, 8.5 - slope * k.v); this._turbo(k, 1.5, 'WHEEE!');
    if (!k.bear) sfx.spring?.(6); for (let n = 0; n < 22; n++) this._lava(n);
  }
  /* a lump of lava thrown up out of the crater */
  _lava(n){ const a = n * 2.4; this._fly({ kind: 'bit', d: CRATER + Math.cos(a) * 5, x: Math.sin(a) * 5, vd: Math.cos(a) * 2, vx: Math.sin(a) * 3, vy: 7 + n * 7 % 6, g: 14, size: 1.2 + n % 3 * 0.5, c: ['touch.tangerine', 'touch.sunflower', 'touch.cherry'][n % 3], life: 1.1 }); }
  /* hard braking smokes and leaves marks, and so do the wheels of a kart that sets off. A hard turn slides: smoke and skid marks, after a while rainbow sparks, and then coming out of it is a short boost. The grass flies up in dust, and a rocket burns */
  _tyres(k, dt){
    const down = !k.up && !k.wobble, slide = down && k.v > SPEED * 0.6 && Math.abs(k.vx) > SLIDE * (k.drift ? 0.7 : 1), screech = down && k.brake && k.v > 2, dust = down && (Math.abs(k.x) > HALF && k.v > 4 || k.surge > 0.5 && k.v < SPEED * 0.6);
    if (!slide && k.drift > CHARGE && down && !k.bear && !k.brake) this._turbo(k, 0.8);
    if (slide && !k.drift && !k.bear) sfx.scrub?.(1);
    k.tail += (slide - k.tail) * Math.min(1, dt * 6); k.drift = slide ? k.drift + dt : 0; k.rocket &&= k.turbo > 0;
    if ((k.puff -= dt) > 0) return; k.puff = 0.04;
    for (const s of [-1, 1]){
      const at = { d: k.d - 1, x: k.x + s * 0.75, up: k.up + 0.25 }, n = this.puffs = (this.puffs || 0) + 1, r = n * 0.618 % 1;          /* (r: no two puffs alike) */
      if (dust || screech || slide && (n >> 1) % 2 === +(s > 0)) this._fly({ ...at, vd: k.v * 0.7, vx: s * r * 3 - k.vx * 0.3, vy: 0.8 + r * 2.4, size: 0.45 + (r * 7 % 1) * 0.45, life: 0.35 + r * 0.25, c: slide || screech ? 'earth.snow' : 'outer.stalk' });
      if (slide || screech) this.skids.push({ d: k.d - 0.8, x: at.x, turn: -Math.atan2(k.vx, k.v), age: 0 });
      if (k.drift > CHARGE) this._fly({ ...at, kind: 'bit', vd: k.v * 0.8, vx: s * (2 + n % 3), vy: 3 + n % 4, g: 16, size: 0.75, c: RAINBOW[n % 6], life: 0.4 });
    }
  }
  /* two karts that touch: side by side they lean on each other and slide apart, both rocking once; from behind, the one at the back is held up and slips off to the side */
  _bumps(dt){
    const soft = Math.min(1, dt * 9);
    this.all.forEach((a, n) => this.all.slice(n + 1).forEach((b) => {
      const gap = b.x - a.x, long = ahead(a.d, b.d), wide = WIDE - Math.abs(gap), deep = LONG - Math.abs(long); if (wide <= 0 || deep <= 0 || Math.abs(a.up - b.up) > 1) return;
      const way = Math.sign(gap) || 1, side = wide / WIDE < deep / LONG, push = (side ? wide : 0.35) * soft / 2; a.x -= way * push; b.x += way * push;
      if (side){ const mid = (a.vx + b.vx) / 2, closing = (a.vx - b.vx) * way; if (closing > 0){ a.vx = mid - way * Math.min(2, closing * 0.3); b.vx = mid + way * Math.min(2, closing * 0.3); } }
      else { const [back, front] = long > 0 ? [a, b] : [b, a]; back.v = Math.min(back.v, front.v); back.d -= deep * soft; }
      const fresh = !a.touch || !b.touch; a.touch = b.touch = 0.3;          /* (leaning on each other for a while is one bump) */
      if (fresh){
        a.rock = b.rock = ROCK; a.tip = -way; b.tip = way; if (!a.bear || !b.bear) sfx.thump?.(0.4);
        for (let k = 0; k < 6; k++) this._fly({ kind: 'bit', d: (a.d + b.d) / 2, x: (a.x + b.x) / 2, up: 0.8, vd: a.v + (k % 3 - 1) * 3, vx: (k % 2 ? 2 : -2), vy: 3 + k % 3, g: 16, size: 0.5, c: 'ui.gold', life: 0.35 });
      }
    }));
  }
  /* a cone: a wobble; a ball: a hop, spinning right round, a burst of pieces, and it stands still, dizzy, for a moment */
  _wobble(k, ball = false){
    if (k.safe) return;
    k.wobble = ball ? STALL : 0.9; if (ball){ k.spin = STALL; k.vy = 5; this._burst(k.d, k.x, 1.4); } k.safe = ball ? 5 : 3; k.turbo = 0; if (!k.bear) sfx.boing?.(0.8);
  }
  _turbo(k, secs, word = 'ZOOM!'){ if (secs > 1) k.boom = { t: Math.max(this.t, 0.9), word }; k.turbo = Math.max(k.turbo, secs); if (!k.bear) sfx.whoosh?.(); }

  /* ---------- what is on the road ---------- */
  open(kind){ return this.t >= from(kind); }
  arrows(){ return this.teaching || !this.open('arrows') ? [] : !this.dash ? ARROWS : [...ARROWS, ...GOLD_ARROWS]; }
  _on(k, d, x, wide = 1.4){ return k.up < 0.7 && Math.abs(ahead(k.d, d)) < 1.4 && Math.abs(k.x - x) < wide; }
  _things(dt){
    for (const k of this.all){
      if (!k.wobble && k.turbo < 0.7 && this.arrows().some(([at, x]) => this._on(k, at * LAP, x, 1.8))) this._turbo(k, 1.1);
      if (this.open('cubes') && !k.item && !k.home) CUBES.forEach(([at, x], n) => { if (!k.item && this.t - this.taken[n] > 2 && this._on(k, at * LAP, x)){ this.taken[n] = this.t; this._give(k, at * LAP, x); } });
    }
    for (const o of this.loose){
      o.age += dt; o.d += o.v * dt;
      if (o.by){
        /* (a thrown ball looks for the next kart up the road) */
        const next = this.all.filter(k => k !== o.by && ahead(o.d, k.d) > -1).sort((a, b) => ahead(o.d, a.d) - ahead(o.d, b.d))[0];
        if (next) o.x += clamp(next.x - o.x, -9 * dt, 9 * dt);
      }
      const hit = this.all.find(k => (k !== o.by || o.age > 1.5) && this._on(k, o.d, o.x));
      if (hit){ this._wobble(hit, o.kind === 'ball'); o.life = 0; }
    }
    this.loose = this.loose.filter(o => o.age < o.life);
  }
  /* rainbow pieces flying out all round, and on up the road ahead of whoever set them off, so none lands in front of a camera */
  _fly(o){ this.bits.push({ kind: 'puff', vx: 0, vy: 0, g: 0, size: 1, c: 'earth.snow', age: 0, life: 0.45, ...o }); }
  _burst(d, x, size = 1, up = 1.4){
    for (let n = 0; n < 27; n++){
      const a = n * 2.4, r = 2 + n % 3 * 1.6;
      this._fly({ kind: 'bit', d, x, up, vd: SPEED * 1.25 + Math.cos(a) * r, vx: Math.sin(a) * r, vy: 5 + n % 4 * 1.6, g: 16, size: size * (0.7 + n % 3 * 0.25), c: RAINBOW[n % 6], life: 0.6 + n % 5 * 0.08 });
    }
  }
  _give(k, d = k.d, x = k.x){
    const last = this.lead - k.d > 12, r = this.rand();
    k.item = this.dash || r < (last ? 0.8 : 0.5) ? 'rocket' : 'ball'; k.held = -HOVER; k.from = [ahead(k.d, d), x]; if (!k.bear) sfx.gather?.(2);
  }
  _use(k){
    const kind = k.item; k.item = null; k.cheer = 1.2;
    if (kind === 'rocket'){ this._turbo(k, 2.2, 'WHOOSH!'); k.rocket = true; }
    else this._drop(kind, k.d + 2, k.x, k.v + 13, 5, k);
    if (!k.bear) sfx.pop?.(0.6);
  }
  _drop(kind, d, x, v, life, by = null){ this.loose.push({ kind, d, x, v, life, by, age: 0 }); }
  _surprise(kind){
    if (kind === 'cubes') sfx.giftPop?.();
    if (kind === 'arrows' || kind === 'ramps') sfx.twinkle?.();
    /* big beach balls come rolling down the road */
    if (kind === 'balls'){ sfx.uhoh?.(); for (const i of this._seats()) for (const [far, x] of [[45, -2.5], [60, 2], [75, 0]]) this._drop('ball', this.karts[i].d + far, x, -5, 14); }
    if (kind === 'cones') CONES.forEach(([at, x]) => this._drop('cone', at * LAP, x, 0, ROUND));
  }

  /* ---------- everything that moves the picture ---------- */
  panes(W = this.W, H = this.H){ return panesFor(this.poster || this.flying ? 1 : this._seats().length, W, H); }
  _sparkle(k, col, n){ const p = this.panes()[this._seats().indexOf(k.i)]; if (p) this.fx?.sparkle(p.x + p.w / 2, p.y + p.h * 0.62, col, n); }
  _party(){ sfx.hooray?.(); for (const p of this.panes()) this.fx?.confetti(p.x + p.w / 2, p.y + p.h * 0.3, 30, 1.2); }
  _scene(dt){
    this.idle += dt; this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 31, reduced: this.reduced }); this.fx.step(dt);
    for (const b of this.bits){ b.age += dt; b.vy -= b.g * dt; b.d += b.vd * dt; b.x += b.vx * dt; b.up = Math.max(0.15, b.up + b.vy * dt); }
    if ((this.boil = (this.boil || 0) - dt) < 0){ this.boil = 0.12; this._lava(Math.floor(this.rand() * 40)); }
    for (const s of this.skids) s.age += dt;
    this.bits = this.bits.filter(b => b.age < b.life); this.skids = this.skids.filter(s => s.age < 3).slice(-300);
  }
  startStep(dt, W = this.W, H = this.H){ this.W = W; this.H = H; dt = Math.min(dt, 0.1); this._read(dt); this._scene(dt); }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; this.final = this._points(); this._party(); }
  /* the karts roll on over the line, and nothing counts any more */
  holdStep(dt, W, H){
    if (!this.fin) this.finish(W, H);
    dt = Math.min(dt, 0.1); this.t += dt;
    for (const k of this.all){ k.auto = true; k.steer = 0; this._drive(k, dt); }
    this._scene(dt);
  }
  resultsView(on){ this.hidePlayers = !!on; }

  draw(c, W, H){
    this.W = W; this.H = H; this._come();
    drawRace(c, W, H, this, this.hidePlayers || fxState.hidePlayers);
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- */
  howTo(){ return { move: 'armsout', text: 'Arms out to go!', steps: [{ move: 'run', text: 'Run on the spot!', secs: 4 }, { move: 'armsout', text: 'Arms out to go!', secs: 3 }, { move: 'steer', text: 'Lean to steer!', secs: 2.8, side: this.karts[this._seats()[0]].way }, { move: 'armsout', text: 'Drive over a cube!', secs: 3.6 }, { move: 'armsup', text: 'Arms up to use it!', secs: 2.6 }] }; }
  /* the move a child needs help with now, if any, shown by a small Cubo in their own part of the screen (view3d.js, 0298): one they have not done for a while when it is needed, and arms up the first time they hold something */
  helpFor(k){
    if (this.teaching || this.flying || this.fin || k.home) return null;
    if (this.count > 0) return k.still > STUCK ? 'run' : null;
    if (k.brake && k.rest > STUCK) return 'armsout';
    if (k.item && k.held >= 0 && (!k.used || k.held > STUCK)) return 'armsup';
    return k.still > STUCK && Math.abs(k.x) > HALF - 1 ? 'steer' : null;
  }
  /* who is where in the race, cubs too: in the order they came home, then the furthest; and what each place is worth */
  get ranks(){ return this.all.sort((a, b) => (a.place || 9) - (b.place || 9) || b.d - a.d); }
  _points(){ const ranks = this.ranks; return this.karts.map(k => this.seen[k.i] && POINTS[ranks.indexOf(k)] || 0); }
  get score(){ return this.final || this._points(); }
  hud(){ return { score: this.score, showLives: false, hideScore: true, scoreStyle: this.count > 0 || this.t < 0.9 ? 'face' : 'faces', hideClock: true }; }      /* (no faces over the countdown and GO!) */
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => this.seen[i] || !this.order.length); }
  winner(){
    const seats = this.order; if (seats.length < 2) return null;
    const top = Math.max(...seats.map(i => this.score[i])), won = seats.filter(i => this.score[i] === top);
    return won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }
  /* for the playtest rig: which way a child should steer now, to stay on the road and round the bend, -1..1 */
  wantFor(i, soon = 0){ const k = this.karts[i], { k: bend } = roadAt(k.d + k.v * soon); return clamp((clamp(PUSH * bend * k.v * k.v, -PUSH_MAX, PUSH_MAX) + (Math.sign(bend) * Math.min(3, Math.abs(bend) * 90) - k.x) * 1.5) / SIDEWAYS, -1, 1); }
}

/* the race as the cover shows it: everybody coming at you, a cub in the lead's way */
export function coverOf(create){ let poster = null; return (c, W, H) => { (poster ||= makePoster(create)).draw(c, W, H); return poster.view.ready; }; }
function makePoster(create){
  const g = create(4), at = g.poster = 0.06 * LAP;
  g.order = [0, 1, 2, 3]; g.count = 0; g.t = g.idle = 20;
  [[0, -1.3], [-2.6, 1.6], [-6, -3], [-7, 3.7]].forEach(([d, x], i) => Object.assign(g.karts[i], { d: at + d, x, v: SPEED, turbo: i === 1 ? 1 : 0, steer: [0.4, 0, -0.5, 0.3][i] }));
  g.bears.forEach((k, n) => Object.assign(k, { d: at - 5 - n * 9, x: -0.4, v: SPEED }));
  return g;
}
