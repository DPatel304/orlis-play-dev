/* Sandcastle Guard: a tower defense game played with the whole body (its brief and numbers: docs/sandcastle-guard/README.md; the rules it
   changes: decision 0218). The beach is seen from above with a very slight tilt: the sea along the top, the children's shared sandcastle along the
   bottom, a turret for each child. Crabs come out of the sea and cross the whole beach. Turrets shoot balls of sand by themselves; each move does one thing:

     DIG    squat to scoop sand, stand up and lift it to dump it: enough scoops are a new level of the child's own turret (ten of them, each costs more), and a
            taller turret shoots farther
     ROLL   their arms (the wheels on the bus): their turret glows and shoots faster
     WIGGLE with both hands up: the crab sitting on their turret is shaken off; with none there, they help at the castle or a friend's

   The main castle in the middle is always at the level of the lowest turret, so everyone's own digging counts. A crab that reaches a turret sits on it (it
   can't shoot meanwhile), then the top crumbles (the bigger the crab the more) and the crab scuttles away with the sand. The crabs go for the castle when
   their turret is flat, and since the castle is then flat too, the round ends if one sits there long enough. There is no clock and no last wave: a wave a
   minute, each with a breather after it, the Crab King in every fifth, and from the sixth on ever tougher crabs. How far can we get? */
import {
  color, alpha, pose, body, crew, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, sprite, pic, aiOn, drawPic, bearCrown, DuckWatch, CrankWatch, MomentSlot, clamp, lerp
} from '../../../kit/index.js';
import { cover } from './cover.js';

/* ---------- all of it in numbers ---------- */
export const CHEER = 6;                                 /* seconds the crabs dance on the castle before the results */
export const WAVE = { secs: 60, first: 3.5, rush: 42, end: 56 };   /* a wave a minute: crabs come for `rush` seconds, then a breather, and from `end` the sea comes up the beach */
export const TIDE = { secs: 5.5, far: 0.44, dry: 3 };    /* that takes `secs`, it reaches this much farther down the beach (share of H), and the sand is dry again `dry` seconds later */
/* the first waves: seconds between crabs for one child, and who comes, in turn (crabs: s small, m middle, b big; r a rolling starfish, g a seagull on foot). The last one comes again and again after that, its crabs TOUGHER times as hard to pop and to shake off each time */
export const WAVES = [
  { every: 6, crabs: 's' },
  { every: 4, crabs: 'srsm' },
  { every: 3.1, crabs: 'srgsb' },
  { every: 2.6, crabs: 'rmsgb' },
  { every: 2.2, crabs: 'mrgsmbg' }
];
export const KING = 5, TOUGHER = 1.9;                   /* the Crab King (k) comes first in every KING-th wave */
export const toughOf = (wave) => TOUGHER ** Math.max(0, wave + 1 - WAVES.length);
/* more children: how many times as often the crabs come, and how many times the sand each takes (so the beach never gets too full) */
export const CROWD = [1, 1.4, 1.7, 2], STRONG = [1.15, 1.6, 2.5, 4.4];
/* the better they do, the harder it gets: turrets above the level a first try has by then bring crabs up to 1 + `more` times as often (by how many play), each `tougher` times as hard and up to `bigger` of them the next size up; a castle that is knocked down is left more in peace.
   (par: the level at the start and how many more a minute; full: this many levels above it is as hard as it gets) */
export const AHEAD = { par: 3, minute: 1.4, full: 3, more: [0.6, 1, 1.3, 1.5], tougher: 0.8, bigger: 0.4 }, BIGGER = { s: 'm', r: 'g', m: 'b', g: 'b' };
/* the crabs and the others: height (share of H), seconds from the sea to the castle, hits until it digs itself in, seconds it sits before the sand goes, levels it takes, seconds of wiggling to shake it off */
export const CRABS = {
  s: { h: 0.075, secs: 17, hp: 2, sit: 8, takes: 1, shake: 1.2 },
  m: { h: 0.1, secs: 19, hp: 5, sit: 8, takes: 2, shake: 1.8 },
  b: { h: 0.15, secs: 25, hp: 14, sit: 8, takes: 3, shake: 3 },
  r: { h: 0.07, secs: 9, hp: 1, sit: 8, takes: 1, shake: 1 },      /* (small and twice as fast) */
  g: { h: 0.15, secs: 20, hp: 5, sit: 8, takes: 2, shake: 1.8 },   /* (never digs: it flies away) */
  k: { h: 0.19, secs: 30, hp: 34, sit: 8, takes: 2, shake: 5 }     /* (the king goes for the castle, takes this from every turret, and stays until he is shaken off) */
};
export const COST = [2, 2, 2, 3, 3, 4, 5, 6, 8, 10], FULL = COST.length;   /* scoops to a turret's first level, its second...; and so the levels there are */
export const FIRE = 1.5, SHOT = 0.9;                     /* seconds between a turret's shots, and how fast one flies (H a second) */
export const FASTER = 2, HELP = 0.6;                     /* what rolling is worth, and wiggling for a friend (their own wiggling is 1) */
export const reachOf = (level) => 0.28 + 0.028 * level; /* how far a turret shoots (share of H) */
/* a crab that gives up: seconds to tumble off a tower and to dig itself in, and when its little heap starts to fade and is gone */
export const DIG = { fall: 0.45, secs: 0.8, fade: 2.5, gone: 3.2 };
export const AWAY = 6;                                   /* seconds out of sight before a child's turret is left in peace, and no longer counts for the castle */
/* where the turrets stand and, last, the main castle (shares of W), by how many children */
export const PLACES = [[0.36, 0.64], [0.28, 0.72, 0.5], [0.17, 0.39, 0.83, 0.61], [0.11, 0.33, 0.67, 0.89, 0.5]];

const SEA = 0.13, SHORE = 0.125, EDGE = 0.775, FOOT = 0.87, STEP = 0.025, WALL = 0.85;
const SPREAD = [-0.05, 0.13, -0.14, 0.05];              /* (how far to the side of its goal each crab comes ashore, in turn: room between them) */
const QUEUE = [-0.085, 0.085, 0], FULL_QUEUE = 6;         /* where those waiting at a tower stand, beside its middle; and how many may be on their way to one at once (only one climbs on at a time, so more would only make a heap) */
const WIGGLE = 0.04, POUR = 1.6;                         /* both hands over the nose and one going this far from side to side (body sizes) is a wiggle; a scoop nobody lifts pours itself after this long standing */
const HOP = 0.4;                                        /* seconds a crab's jump onto a tower takes: up behind it, down on top */
const TAU = Math.PI * 2, SHOW = 1.5;                     /* (SHOW: seconds a new level is shown off) */
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export default {
  id: 'sandcastle-guard', moods: ['team', 'move'], unit: 'crabs', bestId: 'sandcastle-guard-crabs', name: 'Sandcastle Guard', stars: 2, accent: color('beach.crab'), secs: 300, endless: true,   /* (secs: about how long a round lasts; there is no clock) */
  previewFrom: 18,
  theme: 'summer', moves: ['squat', 'scrub', 'wiggle'], noHands: true, keepSitters: true,
  layoutAllow: [['crab', 'crab']],   /* (crabs pass each other on the beach) */
  cover,
  create(n){ return new SandcastleGuard(n); }
};

export class SandcastleGuard {
  constructor(players){
    this.players = players;                                                /* (the places there are: who is playing is seen as they step in, _join) */
    this.t = 0; this.over = false; this.phase = 'play'; this.endT = 0;    /* phase: 'play', then 'lost' */
    this.score = Array(MAX_PLAYERS).fill(0); this.seen = Array(MAX_PLAYERS).fill(false);
    this.home = 0;                                                         /* crabs dug in or shaken off */
    this.turrets = [];
    this.gate = { x: 0.5, level: 1, top: 1, gate: true, grew: 9, shook: 0 };      /* the main castle (top: the highest it has been) */
    this.kids = Array.from({ length: MAX_PLAYERS }, () => ({ crank: new CrankWatch(), mid: {}, sway: 0, scoop: false, stood: 0, dumped: 9, roll: 0, wiggle: false, down: false }));
    this.duck = new DuckWatch();
    this.crabs = [];                                                       /* { kind, from, x, y, hp, to, lane (beside its goal, so two waiting don't stand on each other), mood: 'walk' | 'sit' | 'off' | 'dig' | 'fly' | 'dance', age, step } */
    this.shots = [];                                                     /* { x, y, to, seat } */
    this.wave = 0; this.nextCrab = WAVE.first; this.sent = 0; this.turn = 0; this.sat = null; this.freed = false; this.ended = -1; this.tide = 99;   /* (sat: when a crab last sat down, until one has been shaken off; ended: the last wave got through; tide: seconds since the sea came up) */
    this.moment = new MomentSlot();
    this.rand = rng(1 + Math.floor(Math.random() * 1e6)); this.fx = null;
  }

  /* a turret for each child who steps in, side by side in seat order, starting at the castle's level (with nobody there yet, the first child's) */
  _join(dt){
    const here = pose.players.slice(0, this.players).flatMap((p, i) => p.present ? [i] : []), first = !this.turrets.length;
    here.forEach(i => { this.seen[i] = true; });
    if (here.length) this.turrets = this.turrets.filter(tw => this.seen[tw.seat]);
    for (const seat of here.length ? here : first ? [0] : []) if (!this.turrets.some(tw => tw.seat === seat)) this.turrets.push({ seat, level: Math.max(1, this.gate.level), sand: 0, wait: 1, grew: 9, shook: 0, glow: 0, away: 0 });
    this.n = this.turrets.sort((a, b) => a.seat - b.seat).length;
    for (const tw of this.turrets){
      if (!here.includes(tw.seat)) tw.away += dt;
      else { if (tw.away > AWAY) tw.level = Math.max(tw.level, this.gate.level); tw.away = 0; }
    }
    this.gate.level = Math.min(...this.manned().map(tw => tw.level));
    [...this.turrets, this.gate].forEach((k, i) => { const x = PLACES[this.n - 1][i]; k.x = first || k.x == null ? x : k.x + (x - k.x) * Math.min(1, dt * 4); });
  }
  /* a tower at the top level keeps sparkling, now here, now there */
  _twinkle(dt, W, H){
    const n = Math.floor(this.t * 5); if (n === Math.floor((this.t - dt) * 5)) return;
    [...this.turrets, this.gate].forEach((k, i) => { if (k.level === FULL) this.fx.sparkle(k.x * W + Math.sin(n * 2.4 + i) * H * 0.09, lerp(this.topOf(k), 1, (n * 0.38 + i * 0.3) % 1) * H, 'earth.snow', 5); });
  }
  /* the turrets whose child is there (all of them when nobody is) */
  manned(){ const l = this.turrets.filter(tw => tw.away < AWAY); return l.length ? l : this.turrets; }
  topOf(k){ return k.gate ? WALL - 0.045 - 0.017 * k.level : FOOT - STEP * k.level - 0.018; }
  /* where a crab climbs on: the castle's top there, as seen from the beach (so none is hidden behind a tall turret) */
  edgeOf(k){ return Math.min(EDGE, this.topOf(k)); }
  turretOf(seat){ return this.turrets.find(tw => tw.seat === seat); }
  sitters(k){ return this.crabs.filter(c => c.mood === 'sit' && c.to === k); }

  step(dt, W, H){
    this.t += dt; this.fx ||= createFx({ scale: H / 1080, seed: 7 }); this.fx.step(dt); this.moment.step(dt); this._twinkle(dt, W, H); this.tide += dt;
    for (const k of [...this.turrets, this.gate]){ k.grew += dt; k.shook = Math.max(0, k.shook - dt); }
    this._join(dt); this._bodies(dt, W, H);
    if (this.phase === 'play'){
      this._waves(W, H);
      this._shoot(dt);
    } else if ((this.endT += dt) >= CHEER) this.over = true;
    this._fly(dt, W, H);
    for (const c of this.crabs) this._crab(c, dt, W, H);
    this.crabs = this.crabs.filter(c => !(c.mood === 'dig' && c.age > DIG.gone) && c.x > -0.15 && c.x < 1.15 && c.y > -0.2);
  }

  /* ---------- what the children do ---------- */
  _bodies(dt, W, H){
    const down = this.duck.step(dt, pose.players, this.players);
    this.kids.forEach((k, i) => {
      const p = pose.players[i], here = i < this.players && !!p?.present;
      k.crank.step(here ? p : null, dt);
      k.down = here && down[i].down; k.dumped += dt;
      /* how many hands are higher than y */
      const over = (y) => here && p.lm ? ['left', 'right'].filter(s => p.hands[s]?.y < y).length : 0, up = over(p?.lm?.[0].y) === 2;
      k.wiggle = this._sway(k, up && p, dt, W / H) > WIGGLE;
      k.roll = here && !up && k.crank.rolling ? clamp(Math.abs(k.crank.spin) / 5, 0, 1) : 0;
      if (k.down){ if (!k.scoop){ k.scoop = true; sfx.rustle?.(); const tw = this.turretOf(i); for (const side of [-1, 1]) this.fx.dust(tw.x * W + side * H * 0.07, H * 0.97, side, 'earth.sand', 7); } k.stood = 0; }
      else if (k.scoop){
        k.stood += dt;                                                     /* (a hand above the shoulders is a lift) */
        if (over(Math.min(p?.lm?.[11].y, p?.lm?.[12].y)) || k.stood > POUR){ k.scoop = false; k.dumped = 0; if (this.phase === 'play') this._dump(this.turretOf(i), W, H); }
      }
      if (k.wiggle && this.phase === 'play') this._shake(this.turretOf(i), i, dt, W, H);
    });
  }
  /* how far a raised hand goes to either side of where it has been lately, in body sizes (p: the child with both hands up, else false) */
  _sway(k, p, dt, aspect){
    if (!p){ k.mid = {}; return k.sway = 0; }
    k.sway = Math.max(0, k.sway - dt * 0.08);
    for (const s of ['left', 'right']){
      const x = p.hands[s].x * aspect / p.scale; k.mid[s] ??= x;
      k.mid[s] += (x - k.mid[s]) * Math.min(1, dt * 2.5); k.sway = Math.max(k.sway, Math.abs(x - k.mid[s]));
    }
    return k.sway;
  }
  _dump(tw, W, H){
    const x = tw.x * W, y = this.topOf(tw) * H;
    if (tw.level >= FULL){ this.fx.sparkle(x, y, 'ui.gold', 6); sfx.pop?.(1); return; }
    for (const side of [-1, 1]) this.fx.dust(x, y, side, 'earth.sand', 6);
    if (++tw.sand < COST[tw.level]){ sfx.plop?.(); return; }
    tw.sand = 0; tw.level++; tw.grew = 0;
    const up = Math.min(...this.manned().map(t => t.level)) > this.gate.level;
    if (up) this._castleUp(W, H); else sfx.combo?.(1 + tw.level / 2);
    this.fx.sparkle(x, this.topOf(tw) * H, 'ui.gold', 24);
    if (tw.level === FULL){ this.fx.confetti(x, this.topOf(tw) * H, 50, 1.2); if (!up) sfx.tada?.(); }
  }
  /* the lowest turret has caught up: the main castle rises too, the biggest show of all when it has never been so high */
  _castleUp(W, H){
    const g = this.gate; g.level++; g.grew = 0;
    this.fx.sparkle(g.x * W, this.topOf(g) * H, 'touch.sunflower', 30);
    if (g.level <= g.top){ sfx.golden?.(); return; }
    g.top = g.level; sfx.winnerFanfare?.();
    for (const side of [-0.12, 0.12]) this.fx.confetti(g.x * W + side * H, this.topOf(g) * H, 30, 1.2);
  }
  /* wiggling shakes off the Crab King first (he takes everyone), then the crab on the child's own turret; with none there, it helps wherever one has sat the longest */
  _shake(tw, seat, dt, W, H){
    const sat = this.crabs.filter(k => k.mood === 'sit').sort((a, b) => b.age - a.age), c = sat.find(k => k.kind === 'k') || this.sitters(tw)[0] || sat[0];
    if (!c) return;
    c.shaken += dt * (c.to === tw ? 1 : c.kind === 'k' ? 1 / this.n : HELP); c.to.shook = 0.2;
    if (c.shaken < c.shake) return;
    this.freed = true; this._bury(c, seat, W, H);
  }

  /* ---------- the crabs ---------- */
  /* a wave got through: a cheer, everyone dances, and the sea smooths the beach for the next one */
  _waveDone(w, W, H){
    this.ended = w; this.tide = 0; sfx.splash?.();
    if (this.crabs.some(c => c.mood === 'sit')) return;                    /* (nothing to cheer about with a crab on a tower) */
    sfx.cheer?.();
    for (const x of [0.3, 0.7]) this.fx.confetti(W * x, H * 0.5, 30, 1.2);
  }
  /* how far down the beach the sea has come */
  get tideAt(){ return this.tide < TIDE.secs ? TIDE.far * Math.sin(Math.PI * this.tide / TIDE.secs) ** 1.5 : 0; }
  /* how far ahead of a first try the turrets are, 0..1 */
  get ahead(){ const l = this.manned(); return clamp((l.reduce((sum, tw) => sum + tw.level, 0) / l.length - AHEAD.par - AHEAD.minute * this.t / 60) / AHEAD.full, 0, 1); }
  _waves(W, H){
    const w = Math.floor(this.t / WAVE.secs), into = this.t - w * WAVE.secs, plan = WAVES[Math.min(w, WAVES.length - 1)], king = (w + 1) % KING === 0;
    if (w !== this.wave){ this.wave = w; this.sent = 0; this.nextCrab = w * WAVE.secs + 2; this.moment.say(king ? 'The Crab King!' : `Wave ${w + 1}!`, { warn: king }); if (!king) sfx.drum?.(); }
    if (into >= WAVE.end && this.ended !== w) this._waveDone(w, W, H);
    if (into > WAVE.rush || this.t < this.nextCrab) return;
    const big = king && !this.sent, to = big ? this.gate : this._next(), kind = plan.crabs[this.sent % plan.crabs.length]; if (!to) return;
    this.nextCrab = this.t + plan.every / lerp(1, CROWD[this.n - 1], w ? 1 : this.ahead) / (1 + AHEAD.more[this.n - 1] * this.ahead) * (0.8 + 0.4 * this.rand());
    this.spawn(big ? 'k' : this.rand() < AHEAD.bigger * this.ahead && BIGGER[kind] || kind, to); this.sent++;
  }
  /* the next turret in turn that has room for one more (none: the crab waits in the sea, or, once the waves in the table are over, goes for the castle) */
  _next(){ const l = this.manned(), at = l.map((_, k) => l[(this.turn + k) % l.length]).find(tw => this.crabs.filter(c => c.to === tw && c.mood === 'walk').length < FULL_QUEUE); if (at) this.turn = l.indexOf(at) + 1; return at || (this.wave >= WAVES.length && this.crabs.filter(c => c.to === this.gate).length < FULL_QUEUE ? this.gate : undefined); }
  spawn(kind, to = kind === 'k' ? this.gate : this._next() || this.manned()[0]){
    const off = SPREAD[this.sent % SPREAD.length] + (this.rand() - 0.5) * 0.04, x = clamp(to.x + off < 0.09 || to.x + off > 0.91 ? to.x - off : to.x + off, 0.09, 0.91), { hp, shake } = CRABS[kind], tough = toughOf(this.wave) * (1 + AHEAD.tougher * this.ahead);
    const c = { kind, x, y: SHORE + (CRABS[kind].h - 0.07) * 0.6, from: x, to, hp: Math.round(hp * tough * STRONG[this.n - 1] * (kind === 'k' ? this.n ** 0.5 : 1)), shake: shake * tough, mood: 'walk', lane: (this.sent % 3 - 1) * 0.055, age: 0, shaken: 0, step: this.rand() * TAU, bump: 0 };
    this.crabs.push(c); if (kind === 'k') sfx.fanfare?.(); return c;
  }
  _crab(c, dt, W, H){
    const { secs, sit } = CRABS[c.kind];
    c.age += dt; c.step += dt * 8; c.clean = Math.max(c.clean || SHORE, SEA + this.tideAt);      /* (no footprints where the sea has been) */ c.bump = Math.max(0, c.bump - dt * 5);
    if (c.mood === 'dig'){
      if (c.fall > 0){ const u = Math.min(1, dt / c.fall); c.x += (c.land.x - c.x) * u; c.y += (c.land.y - c.y) * u; c.fall -= dt; c.age = 0; }
      else if (c.age < DIG.secs && Math.floor(c.age * 8) !== Math.floor((c.age - dt) * 8)) this.fx.dust(c.x * W, (c.y + CRABS[c.kind].h * 0.4) * H, Math.floor(c.age * 8) % 2 ? 1 : -1, 'earth.sand', 3);
    }
    else if (c.mood === 'off'){ c.x += (c.x < c.to.x ? -1 : 1) * dt * 0.16; c.y = Math.min(EDGE, c.y + dt * 0.3); }
    else if (c.mood === 'fly'){ c.x += (c.x < 0.5 ? -1 : 1) * dt * 0.09; c.y -= dt * Math.min(0.7, 0.12 + c.age * 0.4); }
    else if (c.mood === 'walk'){
      if (!c.to.gate && !c.to.level && this.manned().includes(c.to)) c.to = this.gate;      /* (a flat turret is no fun: on to the castle) */
      const v = (EDGE - SHORE) / secs * dt, busy = this.sitters(c.to).length, near = c.y > 0.4, i = near ? this.crabs.filter(k => k.mood === 'walk' && k.to === c.to && (k.y > c.y || (k.y === c.y && k.step > c.step))).length : 0;
      /* (the first waits for its turn right at the tower; those behind it stand to its left and right, and then a row farther back) */
      const lane = near && (busy || i) ? QUEUE[i % QUEUE.length] : c.lane, left = this.edgeOf(c.to) - (busy || i ? 0.09 + 0.15 * Math.floor(i / QUEUE.length) : 0) - c.y;
      if (left > v){                                                       /* (one that catches up with another walks round it) */
        const h = CRABS[c.kind].h, [push, slow] = this.crabs.reduce(([x, y], k) => {
          const dx = (c.x - k.x) * 16 / 9, u = k === c || k.mood !== 'walk' || k.y < c.y || (k.y === c.y && k.step <= c.step) ? 0 : 1 - Math.hypot(dx, k.y - c.y) / (h + CRABS[k.kind].h) / 0.65;
          return u > 0 ? [x + (dx < 0 ? -u : u), Math.max(y, u)] : [x, y];
        }, [0, 0]);
        c.x = clamp(c.x + (c.to.x + lane - c.x) * v / left + clamp(push, -1, 1) * dt * 0.12, 0.05, 0.95); c.y += v * (1 - slow); return;
      }
      const gap = c.to.x + lane - c.x, side = v * 0.6;
      if (Math.abs(gap) > side) c.x += Math.sign(gap) * side;              /* (along the shells) */
      else if (this.phase === 'play' && !busy && !i){ c.mood = 'sit'; c.age = c.climb = 0; if (!this.freed) this.sat = this.t; sfx.squeak?.(); }
    } else if (c.mood === 'sit'){
      c.climb += dt;
      c.y += (this.topOf(c.to) - c.y) * Math.min(1, dt * 8); c.x += (c.to.x - c.x) * Math.min(1, dt * 8);
      if (c.age >= sit && this.phase === 'play') this._crumble(c, W, H);
    }
  }
  /* a crab has sat long enough: the top goes, and the crab with it (the king stays for more). On a castle that is flat already, the round is over;
     else a crab on the castle takes from every turret. (In the first wave, while they learn, a turret keeps its first level.) */
  _crumble(c, W, H){
    const k = c.to, { takes } = CRABS[c.kind]; c.age = 0;
    if (c.kind !== 'k'){ c.mood = c.kind === 'g' ? 'fly' : 'off'; c.sand = true; c.x += this.rand() < 0.5 ? -0.001 : 0.001; }
    sfx.rustle?.();
    if (k.gate && !k.level) this._end(W, H);
    for (const t of k.gate ? [k, ...this.manned()] : [k]){
      for (const side of [-1, 1]) this.fx.dust(t.x * W, this.topOf(t) * H, side, 'earth.sand', 8);
      if (!t.gate){ t.level = Math.max(this.t < WAVE.secs ? 1 : 0, t.level - takes); t.sand = 0; }
    }
  }
  /* enough sand, or wiggled off (then it tumbles down beside the tower first): it digs itself in, and only a little heap is left for a moment. A seagull flies away */
  _bury(c, seat, W, H){
    const fly = c.kind === 'g';
    if (c.mood === 'sit' && !fly) Object.assign(c, { fall: DIG.fall, land: { x: c.x + (c.x < 0.5 ? 1 : -1) * 0.085, y: EDGE - 0.05 } });
    c.mood = fly ? 'fly' : 'dig'; c.age = 0; this.home++; this.score[seat]++; sfx.rustle?.();
    if (c.kind === 'k'){ for (const x of [0.25, 0.5, 0.75]) this.fx.confetti(W * x, H * 0.4, 40, 1.2); sfx.tada?.(); this.moment.say('Bye bye, Crab King!', { warn: false }); } else sfx.boing?.(1);
  }
  /* the castle is down: a cheer for how far they got, and the crabs who took it dance along its wall */
  _end(W, H){
    this.phase = 'lost'; this.shots = []; sfx.splash?.(); sfx.hooray?.();
    for (const x of [0.25, 0.5, 0.75]) this.fx.confetti(W * x, H * 0.35, 40, 1.2);
    this.moment.say(`You reached wave ${this.wave + 1}!`, { warn: false });
    for (const c of this.crabs) if (c.mood === 'walk' || c.mood === 'sit') c.mood = 'dance';
    for (let k = 0; k < 6; k++) Object.assign(this.spawn('s', this.gate), { x: 0.1 + k * 0.16, y: WALL - 0.03, mood: 'dance' });
  }

  /* ---------- the turrets, by themselves ---------- */
  inReach(tw, c){ return Math.hypot((c.x - tw.x) * 16 / 9, c.y - FOOT) < reachOf(tw.level); }
  _shoot(dt){
    for (const tw of this.turrets){
      const fast = this.kids[tw.seat].roll;
      tw.glow += (fast - tw.glow) * Math.min(1, dt * 6);
      tw.wait -= dt * lerp(1, FASTER, fast);
      if (tw.wait > 0 || this.sitters(tw).length) continue;
      /* the crab in reach nearest to the castle that has not got enough sand on the way already */
      const due = (c) => c.hp - this.shots.filter(b => b.to === c).length;
      const to = this.crabs.filter(c => c.mood === 'walk' && this.inReach(tw, c) && due(c) > 0).sort((a, b) => b.y - a.y)[0];
      if (!to) continue;
      tw.wait = FIRE; this.shots.push({ x: tw.x, y: this.topOf(tw) - 0.02, to, seat: tw.seat }); sfx.pop?.(0.4);
    }
  }
  _fly(dt, W, H){
    for (const b of this.shots){
      const dx = (b.to.x - b.x) * 16 / 9, dy = b.to.y - b.y, d = Math.hypot(dx, dy), v = SHOT * dt;
      if (b.to.mood !== 'walk') b.done = true;
      else if (d > v){ b.x += dx / d * v * 9 / 16; b.y += dy / d * v; }
      else { b.done = true; b.to.bump = 1; if (--b.to.hp <= 0) this._bury(b.to, b.seat, W, H); }
    }
    this.shots = this.shots.filter(b => !b.done);
  }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    if (!this.turrets.length) this._join(0);
    const { t } = this, px = (k) => k.x * W;
    const ground = sprite(`sandcastle-guard|beach|${W}x${H}`, W, H, (g) => beach(g, W, H));
    if (ground) c.drawImage(ground, 0, 0); else { c.fillStyle = color('summer.sand'); c.fillRect(0, 0, W, H); }
    wetSand(c, W, H, t, this.tide); sea(c, W, H, t, this.tideAt);
    /* a turret that has just grown shows how far it can shoot now, for a moment */
    c.save(); c.beginPath(); c.rect(0, H * (SEA + 0.02), W, H * (EDGE - SEA - 0.02)); c.clip(); c.lineWidth = H * 0.005; c.setLineDash([H * 0.017, H * 0.013]);
    for (const tw of this.turrets) if (tw.grew < 2.5){
      const a = clamp((2.5 - tw.grew) * 2, 0, 1), r = H * reachOf(tw.level) * clamp(tw.grew * 4, 0.3, 1);
      c.fillStyle = c.strokeStyle = PLAYER_COLORS[tw.seat]; c.beginPath(); c.arc(px(tw), H * FOOT, r, 0, TAU); c.globalAlpha = 0.12 * a; c.fill(); c.globalAlpha = 0.7 * a; c.stroke();
    }
    c.restore();
    for (const k of this.crabs) if (k.mood === 'walk') prints(c, W, H, k);
    const walkers = this.crabs.filter(k => k.mood === 'walk' || (k.mood === 'sit' && k.climb < HOP / 2) || (k.mood === 'dig' && !(k.fall > 0)) || (k.mood === 'dance' && k.y < EDGE)).sort((a, b) => a.y - b.y);
    for (const k of walkers) this._drawCrab(c, W, H, k);
    this._castle(c, W, H);
    for (const k of this.crabs) if (!walkers.includes(k)) this._drawCrab(c, W, H, k);
    c.lineWidth = H * 0.008;                                               /* (a ball of sand in its child's colour) */
    for (const b of this.shots){ c.beginPath(); c.arc(b.x * W, b.y * H, H * 0.018, 0, TAU); damp(c); c.strokeStyle = PLAYER_COLORS[b.seat]; c.stroke(); }
    for (const tw of this.turrets){
      const i = tw.seat, k = this.kids[i], move = this.phase === 'lost' ? 'dance' : k.down ? 'squat' : k.scoop || k.dumped < 0.4 ? 'reach' : k.wiggle ? 'wiggle' : k.roll ? 'scrub' : this.tide < 3 && !this.sitters(tw).length ? 'dance' : 'stand', x = px(tw);
      body(c, x, H * 0.985, H * 0.17, crew.lookOf(i), t, move);
      if (k.scoop) heap(c, x + (k.down ? H * 0.09 : 0), H * (k.down ? 0.98 : 0.83), H * 0.035);
    }
    this.fx?.draw(c);
  }
  /* the shared castle: one long wall, the main castle, and a turret of stepped blocks for each child, the next level rising as they dig */
  _castle(c, W, H){
    const shake = (k) => k.shook ? Math.sin(this.t * 40) * H * 0.003 : 0, m = Math.ceil(H * 0.09);
    /* a kept picture of paint, its foot at `foot`; a level gained stretches it for a moment */
    const put = (k, key, w, h, paint, make = outlined, foot = H) => {
      const im = make(key, w + m * 2, h, (a) => { a.translate(w / 2 + m, h); paint(a); }); if (!im) return;
      const hop = 1 + 0.16 * Math.sin(k.grew * 14) * Math.max(0, 1 - k.grew * 1.6);
      c.drawImage(im, k.x * W - (w / 2 + m) * (2 - hop) + shake(k), foot - h * hop, (w + m * 2) * (2 - hop), h * hop);
    };
    /* one tower: rays and a glow of gold behind it when it has just gained a level, and a flash of gold over it; at the top level the glow stays */
    const tower = (k, key, w, h, paint, between) => {
      const e = k.grew / SHOW, a = c.globalAlpha;
      if (k.level === FULL){ c.globalAlpha = a * (0.55 + 0.15 * Math.sin(this.t * 3)); put(k, key + '|gold', w, h, paint, glowing('ui.gold', H)); c.globalAlpha = a; }
      if (e < 1){
        rays(c, k.x * W, (this.topOf(k) + 0.04) * H, H * (k.gate ? 0.42 : 0.24) * Math.min(1, e * 6), this.t * 0.8, 1 - e);
        c.globalAlpha = a * (1 - e); put(k, key + '|gold', w, h, paint, glowing('ui.gold', H));
      }
      c.globalAlpha = a; between?.(); put(k, key, w, h, paint);
      const flash = Math.max(0, 1 - e * 1.5) * (0.6 + 0.4 * Math.cos(k.grew * 22));
      if (flash > 0.02){ c.globalAlpha = a * flash; put(k, key + '|flash', w, h, paint, tinted('ui.gold')); c.globalAlpha = a; }
    };
    const wall = outlined('wall', W, Math.ceil(H * 0.2), (a) => block(a, W / 2, H * 0.2, W * 1.02, H * (1 - WALL), Math.round(W / H * 14), H));
    if (wall) c.drawImage(wall, 0, H - wall.height);
    const g = this.gate, gw = H * (0.2 + 0.014 * g.level), gt = this.topOf(g);
    tower(g, 'gate' + g.level, gw, H * 0.42, (a) => {
      block(a, 0, 0, gw, H * (1 - gt - 0.018), 5 + (g.level >> 2), H, g.level === FULL); door(a, 0, 0, H * 0.1, H * 0.12);
      for (const [from, y] of [[4, 0.18], [8, 0.25]]) if (g.level >= from) for (const x of [-0.07, 0.07]) door(a, H * x, -H * y, H * 0.022, H * 0.036);
    });
    flag(c, g.x * W + shake(g), gt * H, H * (0.8 + 0.05 * g.level), color('summer.flag'));
    for (const tw of this.turrets){
      const { level } = tw, foot = H * (0.2 + 0.007 * level), wide = (l) => foot - H * (0.03 + 0.024 * l), next = level >> 1, teeth = (l) => l > 2 ? 3 : 4;
      const rise = tw.sand && lerp(0.012, STEP, tw.sand / COST[level]) * H, top = this.topOf(tw) * H, w = H * 0.27, h = H * 0.42;
      const paint = (a) => {
        block(a, 0, 0, foot, H * (1 - FOOT), 5, H, level === FULL);
        for (let l = 0; l * 2 < level; l++) block(a, 0, -H * (1 - FOOT + STEP * 2 * l), wide(l), H * STEP * Math.min(2, level - l * 2), teeth(l), H, level === FULL);
        door(a, 0, 0, H * 0.15, H * Math.min(0.19, 1 - this.topOf(tw) - 0.012));                    /* (the child stands in their own gate, on a little sand) */
        a.fillStyle = color('earth.sand'); a.beginPath(); a.ellipse(0, -H * 0.012, H * 0.065, H * 0.012, 0, 0, TAU); a.fill();
        for (const [from, l] of [[6, 2], [10, 4]]) if (level >= from) door(a, 0, -H * (1 - FOOT + STEP * 2 * l + 0.009), H * 0.02, H * 0.032);
      };
      /* rolling: a glow in the child's colour round their turret, brighter the faster they roll */
      if (tw.glow > 0.02){ c.globalAlpha = tw.glow * (0.85 + 0.15 * Math.sin(this.t * 12)); put(tw, `turret${level}|glow${tw.seat}`, w, h, paint, glowing(PLAYER_COLORS[tw.seat], H)); c.globalAlpha = 1; }
      tower(tw, 'turret' + level, w, h, paint, () => {                       /* (the next level comes up behind the top one's teeth) */
        if (rise) put(tw, `rise${level}|${tw.sand}`, wide(next), Math.ceil(H * 0.05), (a) => block(a, 0, 0, wide(next), rise, teeth(next), H), outlined, top + H * 0.018);
      });
      flag(c, tw.x * W + shake(tw), top - rise, H * (0.7 + 0.05 * level), PLAYER_COLORS[tw.seat]);
    }
  }
  _drawCrab(c, W, H, k){
    const s = CRABS[k.kind].h * H , hop = k.mood === 'dance' ? Math.abs(Math.sin(k.step * 0.7)) * s * 0.35 : k.mood === 'sit' && k.climb < HOP ? Math.sin(k.climb / HOP * Math.PI) * s * 0.7 : 0, x = k.x * W, y = k.y * H - hop - (k.mood === 'sit' ? s * 0.3 : 0);
    const wild = k.mood === 'sit' ? 0.08 + 0.55 * clamp(k.shaken / k.shake, 0, 1) : 0.07;      /* (the nearer to tumbling off, the wilder it wobbles) */
    const dug = k.mood === 'dig' && !(k.fall > 0) ? k.age / DIG.secs : 0, foot = y + s * 0.42;
    c.save();
    if (dug){                                                              /* (going down behind the heap it throws up, then just the heap) */
      c.globalAlpha = clamp((DIG.gone - k.age) / (DIG.gone - DIG.fade), 0, 1); c.save(); c.beginPath(); c.rect(x - s * 2, foot - s * 2, s * 4, s * 2); c.clip(); c.translate(0, dug * s * 1.4);
    }
    const wet = k.mood === 'walk' ? 1 - k.age / 0.9 : 0;                     /* (coming up out of the sea, a ring of foam round it) */
    if (wet > 0){ c.fillStyle = alpha('summer.foam', 0.7 * wet); c.beginPath(); c.ellipse(x, foot, s * (1.1 - 0.4 * wet), s * 0.24, 0, 0, TAU); c.fill(); c.beginPath(); c.rect(x - s * 2, foot - s * 2, s * 4, s * 2); c.clip(); c.translate(0, wet * s); }
    else if (k.mood === 'walk'){ const wide = k.kind === 'g' ? 0.3 : 0.55; c.fillStyle = alpha('shade.shadow', 0.25); c.beginPath(); c.ellipse(x + s * wide * 0.25, foot, s * wide, s * wide * 0.27, 0, 0, TAU); c.fill(); }
    if (k.kind === 'g') gull(c, x, foot, s * (1 + k.bump * 0.08), k.step, k.mood === 'fly' || (k.mood === 'sit' && k.shaken > 0));      /* (it flaps while it is being wiggled off) */
    else if (dug < 1) drawPic(c, k.kind === 'r' ? 'starfish' : 'crab', x, y, s, { rot: k.kind === 'r' && k.mood === 'walk' ? k.step * 0.9 : k.fall > 0 ? k.step * 1.5 : Math.sin(k.step * (k.mood === 'sit' ? 2 : 1)) * wild, sx: 1 + k.bump * 0.2 });
    if (k.kind === 'k' && dug < 1) bearCrown(c, x, y - s * 0.38, s * 0.75);
    if (k.sand) heap(c, x, k.kind === 'g' ? foot : y - s * 0.4, s * 0.35);
    if (dug){ c.restore(); mound(c, x, foot, s * 0.55 * Math.min(1, dug * 1.5)); }
    c.restore();
  }

  holdStep(dt){ this._join(dt); this.fx?.step(dt); }
  /* the move child i needs now: a crab on their turret, digging while the turret is low, rolling from the second wave on */
  needs(i){
    const tw = this.turretOf(i); if (this.phase !== 'play' || !tw) return null;
    return this.sitters(tw)[0] ? 'wiggle' : this.wave && this.crabs.some(c => c.to === tw && c.mood === 'walk' && c.y > 0.35) ? 'roll' : tw.level < 3 ? 'squat' : null;
  }
  /* the loading screen's moments (0298): a scoop that makes the turret grow, crabs to shoot, and one sitting on it */
  teach(n){
    this._join(0); const [tw] = this.turrets, put = (o) => Object.assign(this.spawn('s', tw), o); Object.assign(this, { t: 5, nextCrab: Infinity, crabs: [], shots: [] });
    if (n === 0) tw.sand = COST[tw.level] - 1; if (n === 1){ tw.level = 4; for (const k of [-1, 0, 1]) put({ x: tw.x + k * 0.08, y: 0.6 - Math.abs(k) * 0.06, hp: 3 }); } if (n === 2) put({ x: tw.x, y: this.topOf(tw), mood: 'sit' });
    return n > 0;
  }
  howTo(){ return { move: 'squat', text: 'Dig to build your turret!', steps: [{ move: 'squat', text: 'Squat, then lift the sand!', secs: 4 }, { move: 'roll', text: 'Roll your arms to shoot faster!', secs: 3.4 }, { move: 'wiggle', text: 'Hands up and wiggle crabs off!', secs: 3.4 }] }; }
  hud(){ return { score: this.score, showLives: false, scoreStyle: 'face', hideClock: true, top: { badges: [{ icon: 'wave', value: this.wave + 1 }] }, moment: this.moment.spec }; }
  tally(){ return this.score.slice(0, this.players).flatMap((value, i) => value || this.seen[i] ? [{ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i], quiet: true }] : []); }
  winner(){ return null; }
  teamTotal(){ return this.home; }
  /* the results' big words, for how far they got */
  headline(n, nameOf, best){ return best ? `New record! Wave ${this.wave + 1}` : `You reached wave ${this.wave + 1}!`; }
  summary(){ return this.headline(); }
  value(){ return Math.floor(this.t - this.endT); }                         /* (the record: how many seconds the castle stood) */
}

/* ---------- the pieces drawn here: the ground from painted tiles, and the castle's plain sand blocks ---------- */
/* a painted tile over a band, squashed a little for the tilt */
function tiles(c, id, W, y0, y1, s, dx = 0){
  const im = aiOn(id) && pic(id); if (!im) return;
  c.save(); c.beginPath(); c.rect(0, y0, W, y1 - y0); c.clip();
  for (let y = y0; y < y1; y += s * 0.85) for (let x = -s + dx % s; x < W; x += s) c.drawImage(im, x, y, s + 1, s * 0.85 + 1);
  c.restore();
}
/* the sea's edge, `dy` lower on the beach, rocking slowly */
function shore(c, W, H, dy, amp, t = 0){
  c.beginPath(); c.moveTo(0, 0);
  for (let x = 0; x <= W + 16; x += 16) c.lineTo(x, H * (SEA + dy + amp * (Math.sin(x / H * 9 + t * 0.5) + 0.4 * Math.sin(x / H * 23 + 1 + t * 0.8))));
  c.lineTo(W, 0); c.closePath();
}
function beach(c, W, H){
  c.fillStyle = color('summer.sand'); c.fillRect(0, 0, W, H);
  tiles(c, 'sand-top', W, 0, H, H * 0.39);
  c.fillStyle = alpha('earth.snow', 0.28); c.fillRect(0, 0, W, H);
  shore(c, W, H, 0.043, 0.013); c.fillStyle = alpha('summer.sandWet', 0.55); c.fill();
  drawPic(c, 'shell', W * 0.94, H * 0.2, H * 0.045, { rot: 0.4 });
  /* a border of shells along the wall */
  const wet = c.createLinearGradient(0, H * 0.79, 0, H * WALL); wet.addColorStop(0, alpha('earth.clay', 0)); wet.addColorStop(1, alpha('earth.clay', 0.45)); c.fillStyle = wet; c.fillRect(0, H * 0.79, W, H * 0.09);
  for (let n = 0, x = H * 0.04; x < W; x += H * 0.075, n++) drawPic(c, 'shell', x, H * (0.808 + 0.004 * Math.sin(n * 2)), H * 0.05, { rot: Math.sin(n * 5) * 0.35 });
}
/* the sand the sea has just left, wet for a while */
function wetSand(c, W, H, t, tide){
  if (tide < TIDE.secs / 2 || tide > TIDE.secs + TIDE.dry) return;
  shore(c, W, H, TIDE.far, 0.008, t); c.fillStyle = alpha('earth.clay', 0.22 * clamp((TIDE.secs + TIDE.dry - tide) / TIDE.dry, 0, 1)); c.fill();
}
/* the sea, `at` farther down the beach than usual, and the towel and the umbrella, bobbing when it gets to them */
function sea(c, W, H, t, at){
  const end = H * (SEA + 0.03 + at), bob = clamp(at * 8 - 1.6, 0, 1) * Math.sin(t * 4);
  shore(c, W, H, at + 0.011, 0.008, t); c.fillStyle = color('summer.foam'); c.fill();
  c.save(); shore(c, W, H, at, 0.008, t); c.clip(); c.fillStyle = color('beach.sea'); c.fillRect(0, 0, W, end); tiles(c, 'sea-top', W, 0, end, H * 0.28, t * H * 0.01); c.restore();
  drawPic(c, 'towel-top', W * 0.035, H * (0.36 + 0.006 * bob), H * 0.15, { rot: -0.2 + 0.08 * bob }); drawPic(c, 'umbrella-top', W * 0.965, H * (0.4 - 0.006 * bob), H * 0.19, { rot: 0.1 * bob });
}
/* a crab's footprints, from the sea to where it is */
function prints(c, W, H, k){
  c.fillStyle = alpha('earth.clay', 0.3); const s = CRABS[k.kind].h;
  for (let y = SHORE + 0.02, i = 0; y < k.y - s * 0.4; y += 0.022, i++) if (y > k.clean) for (const d of [-1, 1]){
    c.beginPath(); c.ellipse(W * lerp(k.from, k.x, (y - SHORE) / (k.y - SHORE)) + d * s * H * 0.26, H * (y + (i % 2 ? 0.004 : 0)), H * 0.0045, H * 0.0035, 0, 0, TAU); c.fill();
  }
}
/* a picture of paint(ctx), kept, with a darker line of wet sand round the whole shape */
const outlined = (key, w, h, paint) => sprite(`sandcastle-guard|${key}|${w}x${h}`, w, h, (g) => {
  const art = sprite(`sandcastle-guard|${key}|${w}x${h}|flat`, w, h, paint), e = Math.max(2, h * 0.008); if (!art) return;
  g.shadowColor = alpha('earth.clay', 0.9);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]){ g.shadowOffsetX = dx * e; g.shadowOffsetY = dy * e; g.drawImage(art, 0, 0); }
});
/* ...with a soft glow of a colour round it instead, or all in one colour */
const col = (name) => name.includes('.') ? color(name) : name;
const glowing = (name, H) => (key, w, h, paint) => sprite(`sandcastle-guard|${key}|${w}x${h}`, w, h, (g) => { g.shadowColor = col(name); g.shadowBlur = H * 0.075; for (let k = 0; k < 3; k++){ g.save(); paint(g); g.restore(); } });
const tinted = (name) => (key, w, h, paint) => sprite(`sandcastle-guard|${key}|${w}x${h}`, w, h, (g) => { g.save(); paint(g); g.restore(); g.globalCompositeOperation = 'source-in'; g.fillStyle = col(name); g.fillRect(0, 0, w, h); });
/* turning rays of gold light round (x, y) */
function rays(c, x, y, r, turn, a){
  c.save(); c.globalAlpha *= a * 0.7; c.translate(x, y); c.rotate(turn); c.fillStyle = color('ui.gold');
  for (let k = 0; k < 12; k++){ c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(r, -r * 0.1); c.lineTo(r, r * 0.1); c.fill(); }
  c.restore();
}
/* a block of bucket-packed sand standing on (x, foot): a little wider at its foot, a square toothed top, shade down its right side; all gold on a tower that can go no higher */
function block(c, x, foot, w, h, teeth, H, gold = false){
  const l = x - w / 2, r = x + w / 2, top = foot - h, tuck = Math.min(w * 0.03, H * 0.008), n = teeth * 2 - 1, tw = (w - tuck * 2) / n;
  const quad = (a, b, d, e) => { c.beginPath(); c.moveTo(a, foot); c.lineTo(b, top); c.lineTo(d, top); c.lineTo(e, foot); c.fill(); };
  c.fillStyle = color(gold ? 'ui.gold' : 'summer.castle'); quad(l, l + tuck, r - tuck, r);
  for (let q = 0; q < n; q += 2) c.fillRect(l + tuck + q * tw, top - H * 0.018, tw, H * 0.02);
  c.fillStyle = alpha('earth.clay', 0.22); if (w < H) quad(r - w * 0.12, r - w * 0.14, r - tuck, r);
  c.fillStyle = alpha('earth.clay', 0.4); c.fillRect(l, foot - H * 0.004, w, H * 0.004);
}
function door(c, x, foot, w, h){ c.fillStyle = color('summer.door'); c.beginPath(); c.moveTo(x - w / 2, foot); c.lineTo(x - w / 2, foot - h + w / 2); c.arc(x, foot - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, foot); c.fill(); }
function flag(c, x, y, H, col){
  const u = H / 1080; c.fillStyle = color('earth.bark'); c.fillRect(x - 3 * u, y - 58 * u, 6 * u, 62 * u);
  c.fillStyle = col; c.beginPath(); c.moveTo(x + 3 * u, y - 58 * u); c.lineTo(x + 54 * u, y - 41 * u); c.lineTo(x + 3 * u, y - 23 * u); c.fill();
}
/* where a crab has dug itself in: a round mound of the damp sand it threw up */
function mound(c, x, y, r){
  c.beginPath(); c.moveTo(x - r, y); c.bezierCurveTo(x - r * 0.7, y - r * 0.95, x + r * 0.7, y - r * 0.95, x + r, y); c.quadraticCurveTo(x, y + r * 0.3, x - r, y);
  c.lineWidth = Math.max(1, r * 0.08); c.strokeStyle = color('earth.clay'); damp(c); c.stroke();
}
/* the path filled with damp sand, darker than the dry beach */
function damp(c){ c.fillStyle = color('earth.sand'); c.fill(); c.fillStyle = alpha('earth.clay', 0.4); c.fill(); }
/* the seagull seen from the front, its feet at (x, y) and h tall: it waddles from foot to foot with `step`; with its wings `up` it beats them (tools/blender/seagull.py makes its pictures) */
function gull(c, x, y, h, step, up){
  const sway = Math.sin(step), id = up ? (Math.sin(step * 2) > 0 ? 'up' : 'down') : Math.abs(sway) > 0.4 && 'step';
  c.save(); c.translate(x, y); c.rotate(sway * (up ? 0.03 : 0.07)); drawPic(c, 'seagull-front' + (id ? '-' + id : ''), 0, -h * 0.5, h * 1.1, { flip: !up && sway > 0 }); c.restore();
}
/* a little heap of loose sand, its foot at y */
function heap(c, x, y, h){ c.fillStyle = color('earth.sand'); c.strokeStyle = alpha('earth.clay', 0.9); c.lineWidth = Math.max(1, h * 0.1); c.beginPath(); c.moveTo(x - h * 1.5, y); c.quadraticCurveTo(x - h * 0.4, y - h * 0.2, x, y - h); c.quadraticCurveTo(x + h * 0.4, y - h * 0.2, x + h * 1.5, y); c.closePath(); c.fill(); c.stroke(); }
