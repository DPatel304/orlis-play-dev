/* Apple Catch (LABS, a team lean game; its brief: docs/apple-catch/README.md). It replaces Bunny Blanket's idea of catching together, as a
   lean-only game (the owner, 2026-12-07: "Cubo stands at the bottom holding out a blanket ... you lean to try and catch"; the apple orchard
   and a basket chosen from four mock-ups; "team lean, but show each Cubo holding the same bucket").

   A BASKET EACH (since 2026-12-10; the owner: "when you play with multiple players, we should not share the same basket"). Each child is their
   own Orlis character (their look and colour), holding their own wicker basket at the bottom of the screen, in their own lane (the picture
   cut into one lane per child, left to right as they stood when first seen). Each child leans left or right and their basket goes where their
   lean says: the lean sets WHERE the basket is in the lane (straight up: the middle; all the way over: the edge), not how fast it goes, easier
   to stop under an apple. Every lane gets its own apples. It is still one team: every catch adds to the team's count.

   The round (90 s, a short round, 0079; no song of its own, the Orlis music plays; no captions in play beyond the first hint):
     0:00  warm-up: an apple to one side of the basket every 4 s, and between them a trail of apples a short step on from it (one, then two:
           one every 1.33 s, falling a little slower), so two or three are up at once; each wiggles on its branch first
     0:12  a bluebird flies across
     0:22  THE BREEZE: the canopy sways and the apples drift sideways as they fall, and fall faster
     0:36  a squirrel scampers across the grass, and three apples come loose in a row as it goes
     0:52  THE BIG GOLDEN APPLE: it wobbles, then floats down slowly, sparkling (5 points)
     1:04  a butterfly
     1:16  APPLE SHOWER (finale): lots of apples, every fourth one golden
     1:28  the celebration
   Nothing is lost: an apple that misses the basket lands with a soft bump on the grass and rolls away smiling. Nothing takes a point away.
   The score is the team's: every child's catches add to one count; the results are one shared stand ("We did it!"). */
import {
  color, alpha, Juice, pose, PLAYER_COLORS, MAX_PLAYERS, MomentSlot, sfx, createFx, landSquash, crew, body, blinkAt, riderLeanOf as leanOf,
  bird, aiOn, drawPic, clamp} from '../../../kit/index.js';
import { butterfly } from './art.js';
import { apple, basketBack, basketFront, orchardBack, canopy, frontGrass, squirrel, CANOPY } from './art.js';
import { cover } from './cover.js';

export const ROUND = 90;
/* the stages: the warm-up, the breeze, the golden apple, the shower */
export const STAGES = [0, 22, 50, 76];
export const FINALE = STAGES[3];
export const ZONES = [
  { id: 'warm-up', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'breeze', t0: 25, t1: STAGES[2], kind: 'zone', energy: 'build' },
  { id: 'golden', t0: STAGES[2], t1: FINALE, kind: 'zone', energy: 'peak' },
  { id: 'shower', t0: FINALE, t1: ROUND, kind: 'finale', energy: 'finale' }
];
/* An apple reaches the basket every BEAT.every seconds from BEAT.first, to one side and then the other (the pacing's lean beats); it is in view,
   falling, about FALL.secs before (its cue; nothing is spoken). */
export const BEAT = { first: 4, every: 4, lead: 2 };
export const BEATS = [];
for (let t = BEAT.first; t < FINALE; t += BEAT.every) BEATS.push(t);
/* the beat that brings the big golden apple */
export const BIG_AT = 52;
/* Between the beats, more apples on the way (the owner, 2026-12-09: more to chase): each lands a short step on from the one before, so the team
   follows a trail and then swings to the next beat: one in the first gap (TRAIL.first), then two in every gap (so two or three are up at once);
   none while the squirrel's three come down or around the big golden apple. The warm-up stays gentler than the breeze: its apples fall slower
   (FALL.warm), its beats land nearer (FALL.near) and nothing drifts. */
export const TRAIL = { first: 1, on: 2, until: 8, step: [0.06, 0.13], quiet: [[38.5, 42.5], [51, 54]] };
/* every apple that comes down before the shower, in order: { at (when it reaches the rim), kind ('beat', 'trail' or 'big') } */
export const DROPS = [];
for (const t of BEATS){
  DROPS.push({ at: t, kind: t === BIG_AT ? 'big' : 'beat' });
  const n = t < TRAIL.until ? TRAIL.first : TRAIL.on;
  for (let k = 1; k <= n; k++){
    const at = Math.round((t + BEAT.every * k / (n + 1)) * 100) / 100;
    if (at < FINALE - 1 && !TRAIL.quiet.some(([a, b]) => at > a && at < b)) DROPS.push({ at, kind: 'trail' });
  }
}
/* the surprises (none asks for a new move) */
export const SCHEDULE = [
  { at: 12, kind: 'bird' },
  { at: STAGES[1], kind: 'breeze', twist: true },
  { at: 36, kind: 'squirrel' },
  { at: STAGES[2], kind: 'golden', twist: true },
  { at: 64, kind: 'butterfly' },
  { at: FINALE - 2, kind: 'shower', twist: true },
  { at: ROUND - 2, kind: 'celebrate' }
];
/* the one hint (the owner has been taking captions out: nothing else is written in play) */
/* (many was "Lean together to catch" until the playtest, 2026-12-16: each child leans their own basket) */
export const FIRST_WORDS = { one: 'Lean to catch the apples', many: 'Lean to catch apples' };

/* in screen heights (y) and widths (x), and seconds */
/* a falling apple: how long it hangs wiggling first, how long it falls (longer in the warm-up), how far it lands from the basket */
export const FALL = { wiggle: 0.9, secs: 2.7, warm: 3.1, near: [0.13, 0.2], far: [0.16, 0.28], drift: 0.07 };
/* the big golden apple: slower, bigger, worth more */
export const BIG = { secs: 4.2, r: 0.07, points: 5, wiggle: 1.5 };
/* the shower: an apple every gap seconds, every gold-th one golden (3 points) */
export const SHOWER = { gap: 0.7, secs: 2.2, gold: 4, until: ROUND - 2.5 };
/* the squirrel's three apples */
/* (it scampers along the grass behind the holders, at `ground` of H, the owner, 2026-12-11: "the squirrel running just looked bad, let's have
   it run on the floor instead"; it ran along the canopy's edge) */
export const SQUIRREL = { at: 36, drops: [37.2, 37.9, 38.6], secs: 2.6, ground: 0.9 };
/* points */
export const POINTS = { apple: 1, gold: 3, big: BIG.points };
/* the apples' size (radius, share of H) */
export const APPLE_R = 0.032;
/* EVERY CHILD HAS THEIR OWN BASKET (the owner, 2026-12-10: "when you play with multiple players, we should not share the same basket"), and
   the baskets ROAM THE WHOLE PICTURE: they can overlap and cross (the owner, the same evening: "I don't want lanes, I think multiple players
   should be able to overlap and cross each other"). Each child has a home spot along the bottom (the picture split evenly, left to right in
   the order they stood when first seen); standing straight their basket goes back to it, and leaning all the way takes it to that side's
   edge of the picture. Each child brings a stream of apples (the same round: beats, trail apples, the squirrel's three, the big golden apple,
   the shower), each one a reachable step on from the one before in that stream; an apple's place is `v`, 0..1 across the picture's travel.
   Any basket catches any apple: the one under it when it comes through the rim; if two or more are under it, each of them catches it (a
   point for each child, and an apple in each basket).
   A holder is h tall (share of H, a little smaller with more children; made a little smaller on 2026-12-10, the owner: "zoom out a bit and
   make the level larger"); the basket is minW of that wide. The holder stands on FEET (with a shadow under them, the owner: "cubo is
   floating"); the rim is RIM of a holder's height above it. */
export const HOLD = { h: [0.34, 0.31, 0.28, 0.26], minW: 0.8, depth: 0.23, rim: 0.3, feet: 0.985, edge: 0.042 };
/* a holder's cheer on their catch: a hop and a grin; a golden one is a bigger, longer hop with both arms thrown up (they let go of the rim for
   a moment). hop: share of a holder's height; secs: how long */
export const CHEER = { apple: { hop: 0.06, secs: 0.38, arms: false }, gold: { hop: 0.13, secs: 0.75, arms: true }, big: { hop: 0.18, secs: 1.1, arms: true } };
/* the steer: each child's own lean, a little stronger so a good lean is all the way over; the basket follows it like a quick spring (about
   a fifth of a second) */
export const STEER = { gain: 1.25, follow: 7 };
/* how wide the basket's mouth catches (a share of its half-width) and how far beyond it an apple still drops in (a share of the apple's own
   size). No pull toward the basket (the owner, 2026-12-10: "the apples are too magnetic to the basket"; it was slack 0.6, a 0.92 mouth, and a
   pull over the last 0.14 of the fall): an apple has to come down over the basket. */
export const CATCH = { mouth: 0.95, slack: 0.3 };
/* the steps between landing spots, as shares of the basket's travel in its lane (they were shares of the whole picture, whose travel was 0.76) */
const V = 1 / 0.76;
/* the grass (missed apples land here and roll away) */
export const GRASS = 0.955;
/* the goal bar fills at GOAL[n - 1] points for each of n children (its three stars at a third, two thirds and full); each child brings a
   stream of apples, so the team's goal grows with them. Set from the rig (the numbers in docs/apple-catch/README.md), so its single players
   reach two stars and its teams nearly fill it; real children lean less cleanly. */
export const GOAL = [36, 34, 38, 40];
export const goalFor = (n) => GOAL[clamp(n || 1, 1, MAX_PLAYERS) - 1] * clamp(n || 1, 1, MAX_PLAYERS);

export default {
  id: 'apple-catch', moods: ['team'], unit: 'apples', name: 'Apple Catch', stars: 1, accent: color('thing.scarlet'),
  theme: 'spring',   /* its theme (toolbox/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  secs: ROUND, moves: ['lean'], noHands: true,
  cover,
  create(n){ return new AppleCatch(n); },
  timeline(){ return timeline(); }
};

/* The pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079): each beat (and each of the shower's apples) is a lean,
   cued 2 s ahead by the apple falling into view; every scheduled surprise is a surprise; the shower runs to the end. */
export function timeline(){
  const moments = [], cues = [];
  for (const t of BEATS){ moments.push({ t, move: 'lean', kind: 'action' }); cues.push({ t: t - BEAT.lead, move: 'lean' }); }
  for (let k = 0; FINALE + k * 3 < ROUND - 2; k++){ const t = FINALE + k * 3; moments.push({ t, move: 'lean', kind: 'action' }); cues.push({ t: t - BEAT.lead, move: 'lean' }); }
  for (const s of SCHEDULE) moments.push({ t: s.at, move: s.kind === 'celebrate' ? 'celebrate' : s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'lean', extra: [] }, cues };
}

const TAU = Math.PI * 2;
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const lookOf = (i) => { try { return crew.lookOf(i); } catch (e){ return null; } };

/* a child's steer, -1..1, from their lean (-1..1); given several leans, their average (kept for the tools) */
export const steerOf = (leans) => leans.length ? clamp(leans.reduce((a, b) => a + b, 0) / leans.length * STEER.gain, -1, 1) : 0;
/* child k's basket of n (k: their place in the row) on a W x H picture: { h (the holder's height, px), w (the basket's width, px), half (half
   its width, share of W), lo, hi (where its middle can go, share of W: the whole picture), mid (their home spot), rim (share of H) } */
export function basketFor(n, W = 1920, H = 1080, k = 0){
  n = clamp(n || 1, 1, MAX_PLAYERS); k = clamp(k, 0, n - 1);
  const h = HOLD.h[n - 1] * H, w = HOLD.minW * h, half = w / 2 / W, lo = half + HOLD.edge, hi = 1 - half - HOLD.edge;
  return { h, w, half, lo, hi, mid: clamp((k + 0.5) / n, lo, hi), rim: (HOLD.feet * H - HOLD.rim * h) / H };
}
/* where a basket's middle goes for a steer of -1..1 (0: home; -1, 1: that side's edge), and where a place v (0..1 across the picture) is */
export const xFor = (steer, b) => steer < 0 ? b.mid + steer * (b.mid - b.lo) : b.mid + steer * (b.hi - b.mid);
export const xOfV = (v, b) => b.lo + v * (b.hi - b.lo);

/* one child's stream of apples: its pacing (seeded, so each child's stream is its own) */
const laneState = (i) => { const rand = rng(31 + i * 977); return { rand, side: rand() < 0.5 ? -1 : 1, lastV: 0.5, done: new Set(), showerN: 0, squirrel: false, from: 0 }; };

class AppleCatch {
  constructor(players){
    this.players = players;
    this.rand = rng(31);
    this.t = 0; this.over = false;
    this.score = Array.from({ length: MAX_PLAYERS }, () => 0);
    this.total = 0; this.caught = 0; this.bigCaught = false;
    this.seen = Array.from({ length: MAX_PLAYERS }, () => false);
    this.order = []; this.seenKey = '';
    this.lean = Array.from({ length: MAX_PLAYERS }, () => 0);
    this.leanSt = Array.from({ length: MAX_PLAYERS }, () => ({}));
    this.joy = Array.from({ length: MAX_PLAYERS }, () => 0);
    /* each holder's cheer: when it started (round time, -9: none) and which (CHEER.apple / gold / big) */
    this.cheer = Array.from({ length: MAX_PLAYERS }, () => ({ at: -9, kind: 'apple' }));
    /* each child's basket: where its middle is (share of W), how fast it is moving, the steer, its bounce, and the apples in it */
    this.bx = Array.from({ length: MAX_PLAYERS }, () => 0.5);
    this.vx = Array.from({ length: MAX_PLAYERS }, () => 0);
    this.steer = Array.from({ length: MAX_PLAYERS }, () => 0);
    this.bounce = Array.from({ length: MAX_PLAYERS }, () => ({ d: 0, v: 0, glow: 0 }));
    this.inBasket = Array.from({ length: MAX_PLAYERS }, () => []);
    this.lanes = Array.from({ length: MAX_PLAYERS }, (_, i) => laneState(i));
    this.placed = Array.from({ length: MAX_PLAYERS }, () => false);
    this.items = []; this.rolling = [];
    this.nid = 0; this.fired = new Set();
    this.celebrated = null; this.wind = 0; this.windDir = 1;
    this.say = { icon: 'apple', text: FIRST_WORDS.many, t: 0 };
    this.j = new Juice(); this.moment = new MomentSlot(); this.fx = null;
    this.reduced = reducedMotion();
    this.dims = { W: 1920, H: 1080 };
    this.looks = new Map();
  }

  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _present(){ const out = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) out.push(i); return out; }
  /* the holders, left to right: every child the camera has seen this round, in the order they stood when first seen; with nobody seen yet, one (seat 0) */
  holders(){ return this.order.length ? this.order : [0]; }
  /* child i's lane and basket (a child not holding one yet: the first lane) */
  basket(i = this.holders()[0]){ const list = this.holders(), k = Math.max(0, list.indexOf(i)); return basketFor(list.length, this.dims.W, this.dims.H, k); }
  /* (kept for the tools: the first child's basket's middle) */
  get x(){ return this.bx[this.holders()[0]]; }

  /* everyone here gets a basket, left to right as they stand when first seen */
  _seat(here){
    for (const i of here) this.seen[i] = true;
    const key = this.seen.map((s, i) => s ? i : '').join(',');
    if (key === this.seenKey) return;
    this.seenKey = key;
    this.order = this.seen.map((s, i) => s ? i : -1).filter(i => i >= 0).sort((p, q) => (pose.players[p].centre?.x ?? 0.5) - (pose.players[q].centre?.x ?? 0.5) || p - q);
  }
  /* behind How to play and Ready, Set, GO!: already the opening picture, each child who is here at their size and in their place, so nothing changes on GO */
  startStep(dt, W, H){
    this.dims = { W, H };
    this.seen.fill(false); this._seat(this._present());
    for (const i of this.holders()) this.bx[i] = this.basket(i).mid;
  }

  step(dt, W, H){
    this.t += dt; this.say.t += dt; this.dims = { W, H };
    const t = this.t;
    if (t >= ROUND) this.over = true;
    this.j.step(dt); this.moment.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 11, reduced: this.reduced });
    this.fx.step(dt);
    const here = this._present();
    this.say.text = here.length > 1 ? FIRST_WORDS.many : FIRST_WORDS.one;
    this._seat(here); this._steer(dt);
    /* the breeze */
    const windy = t >= STAGES[1] && t < 36.5;
    this.wind += ((windy ? 1 : 0) - this.wind) * Math.min(1, dt * 1.2);
    this._events(W, H);
    for (const i of this.holders()) this._spawn(i);
    this._move(dt, W, H);
  }
  /* each child's lean (eased) steers their own basket; with nobody in view the mouse steers the first */
  _steer(dt){
    const t = this.t, here = this._present();
    for (let i = 0; i < MAX_PLAYERS; i++){
      const on = here.includes(i), p = pose.players[i];
      this.lean[i] += ((on ? leanOf(p, this.leanSt[i], dt) : 0) - this.lean[i]) * Math.min(1, dt * (on ? 8 : 2));
      this.joy[i] = Math.max(0, this.joy[i] - dt);
    }
    const mouse = !here.length && pose.mouse && pose.mouse.active ? leanOf(pose.players[0], this.leanSt[0], dt) : null;
    for (const i of this.holders()){
      const b = this.basket(i), lean = mouse != null && i === this.holders()[0] ? mouse : this.lean[i];
      this.steer[i] = steerOf([lean]);
      /* a new holder's basket starts in the middle of their lane, and their lane's apples start from now (no backlog) */
      if (!this.placed[i]){ this.placed[i] = true; this.bx[i] = b.mid; this.lanes[i].from = t; this.lanes[i].lastV = (b.mid - b.lo) / (b.hi - b.lo); }
      const goal = xFor(this.steer[i], b), was = this.bx[i];
      this.bx[i] += (goal - this.bx[i]) * Math.min(1, dt * STEER.follow);
      this.bx[i] = clamp(this.bx[i], b.lo, b.hi);
      this.vx[i] = dt > 0 ? (this.bx[i] - was) / dt : 0;
      /* the basket's bounce when something lands in it */
      const bo = this.bounce[i]; bo.v += (-160 * bo.d - 12 * bo.v) * dt; bo.d += bo.v * dt; bo.glow = Math.max(0, bo.glow - dt * 2.5);
    }
  }

  _events(W, H){
    SCHEDULE.forEach((s, n) => {
      if (this.t < s.at || this.fired.has('s' + n)) return;
      this.fired.add('s' + n);
      if (s.kind === 'bird') sfx.bird?.();
      else if (s.kind === 'breeze'){ this.windDir = this.rand() < 0.5 ? 1 : -1; sfx.whoosh?.(); }
      else if (s.kind === 'squirrel') sfx.squeak?.();
      else if (s.kind === 'golden') sfx.twinkle?.();
      else if (s.kind === 'butterfly') sfx.chime?.(1);
      else if (s.kind === 'shower'){ for (const x of [0.2, 0.8]) this.fx.confetti(W * x, H * 0.04, 18, 0.5); sfx.fanfare?.(); }
      else if (s.kind === 'celebrate') this._celebrate(W, H);
    });
  }
  _celebrate(W, H){
    if (this.celebrated != null) return;
    this.celebrated = this.t;
    for (const [x, y] of [[0.22, 0.4], [0.5, 0.3], [0.78, 0.4]]) this.fx.confetti(W * x, H * y, 50, 1.4);
    this.j.kick(8); sfx.hooray?.();
    for (const i of this.holders()){ this.joy[i] = 2; this.cheer[i] = { at: this.t, kind: 'big' }; }
  }
  /* holder i's cheer now: { hop (share of a holder's height, 0 when not cheering), arms (both thrown up) } */
  cheerOf(i){
    const c = this.cheer[i], C = CHEER[c.kind], u = (this.t - c.at) / C.secs;
    if (u < 0 || u >= 1) return { hop: 0, arms: false };
    return { hop: this.reduced ? 0 : C.hop * Math.sin(Math.PI * u), arms: C.arms && u < 0.85 };
  }

  /* an apple in child i's lane, at place v: hanging (wiggling) until `drop`, then falling to reach the rim at `at`; dv: its drift (v a second) */
  _apple(kind, v, at, o = {}, i = this.holders()[0]){
    const b = this.basket(i), n = this.nid++, secs = o.secs || FALL.secs, y0 = o.y0 ?? CANOPY * (0.82 + 0.1 * this.rand());      /* (just under the score, the clock and the scenery's apples) */
    const col = kind === 'apple' ? (n % 3 === 2 ? 'thing.orange' : 'thing.scarlet') : 'ui.gold';
    const a = { id: n, seat: i, kind, v, dv: 0, y: y0, y0, at, drop: at - secs, vy: (b.rim - y0) / secs, r: kind === 'big' ? BIG.r : APPLE_R, col, t: 0, state: 'hang', tilt: (this.rand() - 0.5) * 0.6, spin: (this.rand() - 0.5) * 2, ...o };
    a.x = xOfV(a.v, b);
    return a;
  }
  /* where an apple lands in a lane (v), from where the one before it landed (so the basket that caught that one can reach this one): a beat's
     goes to one side and the next beat's to the other, nearer in the warm-up; a trail apple goes a short step on the same way as the beat
     before it. Kept in reach (turning back at an edge), between lo and hi. */
  _landV(L, kind, near, lo = -0.02, hi = 1.02){
    const [d0, d1] = kind === 'trail' ? TRAIL.step : near ? FALL.near : FALL.far, d = (d0 + (d1 - d0) * L.rand()) * V;
    const way = kind === 'trail' ? -L.side : L.side;      /* (after a beat `side` has flipped: the beat's own way is -side) */
    let v = L.lastV + way * d;
    if (v < lo || v > hi){ if (kind !== 'trail') L.side = -L.side; v = L.lastV - way * d; }
    if (kind !== 'trail') L.side = -L.side;
    return L.lastV = clamp(v, lo, hi);
  }
  _spawn(i){
    const t = this.t, L = this.lanes[i];
    for (let k = 0; k < DROPS.length; k++){
      const { at, kind } = DROPS[k], big = kind === 'big', secs = big ? BIG.secs : at < 15 ? FALL.warm : FALL.secs, wig = big ? BIG.wiggle : FALL.wiggle;
      if (L.done.has(k) || t < at - secs - wig) continue;
      L.done.add(k);
      if (at - secs - wig < L.from - 0.5) continue;               /* (a child who joins later starts with the apples still to come) */
      /* in the breeze the apple drifts as it falls: it starts upwind so it lands where it should */
      const drift = this.wind > 0.3 || (at > STAGES[1] && at < 36.5) ? this.windDir * FALL.drift * V : 0, off = drift * secs;
      const v = big ? (L.lastV = clamp(L.lastV + (L.lastV < 0.5 ? 0.29 : -0.29), 0.05, 0.95)) : this._landV(L, kind, at < STAGES[1], -0.02 + Math.max(0, off - 0.05), 1.02 + Math.min(0, off + 0.05));
      this.items.push(this._apple(big ? 'big' : 'apple', v - off, at, { secs, dv: drift, hangFor: wig }, i));
    }
    /* the squirrel's three, in a row across the basket's way */
    if (t >= SQUIRREL.at && !L.squirrel){
      L.squirrel = true;
      if (L.from < SQUIRREL.at - 1){
        const b = this.basket(i), v0 = (this.bx[i] - b.lo) / Math.max(1e-6, b.hi - b.lo), dir = v0 < 0.5 ? 1 : -1;
        SQUIRREL.drops.forEach((d, n) => this.items.push(this._apple('apple', clamp(v0 + dir * (0.05 + n * 0.12) * V, 0, 1), d + SQUIRREL.secs, { secs: SQUIRREL.secs, hangFor: 0.3, squirrel: true }, i)));
      }
    }
    /* the shower: one every SHOWER.gap seconds across the lane (a golden-ratio walk), some golden */
    if (t >= FINALE - SHOWER.secs){
      while (FINALE + L.showerN * SHOWER.gap < SHOWER.until && t >= FINALE + L.showerN * SHOWER.gap - SHOWER.secs){
        const k = L.showerN++, u = (k * 0.618 + 0.21 + i * 0.37) % 1, gold = k % SHOWER.gold === SHOWER.gold - 1;
        this.items.push(this._apple(gold ? 'gold' : 'apple', u, FINALE + k * SHOWER.gap, { secs: SHOWER.secs, hangFor: 0.2, y0: -0.05 }, i));
      }
    }
  }

  /* two children's apples that come down in one place ease apart, so each is one whole apple */
  _apart(dt, aspect){
    const it = this.items;
    for (let i = 0; i < it.length; i++) for (let k = i + 1; k < it.length; k++){
      const a = it[i], b = it[k], want = (a.r + b.r) * 1.6, dx = (b.x - a.x) * aspect, over = want - Math.abs(dx);
      if (over <= 0 || Math.abs(b.y - a.y) > want) continue;
      const by = (dx < 0 ? -1 : 1) * over / aspect * Math.min(0.5, dt * 2.5);
      for (const [q, d] of [[a, -by], [b, by]]){ const { lo, hi } = this.basket(q.seat); q.v += d / (hi - lo); }
    }
  }
  _move(dt, W, H){
    const t = this.t, list = this.holders();
    this._apart(dt, W / H);
    for (const a of this.items){
      a.t += dt;
      const b = list.includes(a.seat) ? this.basket(a.seat) : null;
      if (!b){ a.gone = true; continue; }
      a.v += a.dv * dt; a.x = xOfV(a.v, b);
      if (a.state === 'hang'){ if (t >= a.drop) a.state = 'fall'; continue; }
      const prevY = a.y;
      a.y += a.vy * dt; a.tilt += a.spin * dt;
      /* did it come down through the rim, over a basket? any basket; if two or more are under it, every one of them catches it, to be fair
         (the owner, 2026-12-10: "it should just go to all players that are there"). No pull toward one: it has to be under the apple. */
      /* (an empty room catches nothing: the waiting basket in the middle lets the apples through, so nobody scores without a child or the mouse) */
      if (prevY < b.rim && a.y >= b.rim && (this._present().length || (pose.mouse && pose.mouse.active))){
        const under = list.filter(j => Math.abs(a.x - this.bx[j]) <= b.half * CATCH.mouth + a.r * (H / W) * CATCH.slack);
        if (under.length){ for (const j of under) this._catch(a, b, W, H, j); continue; }
      }
      if (a.y >= GRASS){ a.gone = true; this._miss(a); }
    }
    for (const r of this.rolling){
      r.t += dt;
      if (r.t < 0.5){ r.vy += 3 * dt; r.y += r.vy * dt; if (r.y > GRASS){ r.y = GRASS; r.vy = -Math.abs(r.vy) * 0.35; } }
      else r.y = GRASS;
      r.x += r.vx * dt; r.tilt += r.vx * dt / Math.max(0.01, r.r) * (H / W) * 1.8;
      if (r.x < -0.1 || r.x > 1.1 || r.t > 4) r.gone = true;
    }
    for (const pile of this.inBasket){ for (const a of pile) a.t += dt; if (pile.length > 10) pile.splice(0, pile.length - 10); }
    this.items = this.items.filter(a => !a.gone && a.state !== 'in');
    this.rolling = this.rolling.filter(r => !r.gone);
  }
  /* a catch (by child i, whoever's stream it came in): their basket bounces and glows, the apple settles in with the others, they grin and hop, and the team's count goes up */
  _catch(a, b, W, H, i = a.seat){
    if (a.state !== 'in') this.caught++;            /* (an apple two children catch together is one apple caught, a point for each) */
    a.state = 'in';
    const pts = POINTS[a.kind] || 1;
    this.total += pts; this.score[i] += pts;
    this.joy[i] = Math.max(this.joy[i], a.kind === 'apple' ? 0.6 : a.kind === 'gold' ? 1.2 : 1.8);
    /* the cheer: a golden one is not cut short by a plain apple straight after it */
    const c = this.cheer[i], on = this.t - c.at < CHEER[c.kind].secs;
    if (!(on && CHEER[c.kind].hop > CHEER[a.kind].hop)) this.cheer[i] = { at: this.t, kind: a.kind };
    if (a.kind === 'big') this.bigCaught = true;
    const bo = this.bounce[i]; bo.v += a.kind === 'big' ? 2.2 : 1; bo.glow = 1;
    const off = clamp((a.x - this.bx[i]) / Math.max(0.01, b.half), -0.85, 0.85);
    this.inBasket[i].push({ u: off, col: a.col, kind: a.kind, t: 0, tilt: a.tilt });
    const x = a.x * W, y = b.rim * H;
    if (this._present().length <= 1) this.j.score(x, y - b.h * (1 - HOLD.rim) - H * 0.03, pts, { level: pts >= 5 ? 3 : pts >= 3 ? 2 : 1 });     /* (over the holder's head; no numbers in play with two or more: 0088) */
    this.j.burst(x, y, color(a.kind === 'apple' ? 'earth.snow' : 'ui.gold'), a.kind === 'apple' ? 8 : 16, 0.7);
    if (a.kind === 'big'){ this.fx.confetti(x, y, 40, 1.2); this.j.kick(6); sfx.gold?.(); sfx.hooray?.(); }
    else if (a.kind === 'gold'){ this.fx.confetti(x, y, 14, 0.6); sfx.gold?.(); }
    else { sfx.pop?.(0.7); sfx.boing?.(1); }
  }
  /* a miss: a soft bump on the grass, then it rolls away, smiling */
  _miss(a){
    this.rolling.push({ x: a.x, y: GRASS - 0.005, vy: -0.5, vx: (a.x < 0.5 ? -1 : 1) * (0.14 + 0.06 * this.rand()), r: a.r, col: a.col, tilt: a.tilt, t: 0 });
    sfx.thump?.();
  }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const t = this.t, sway = this.wind * Math.sin(t * 1.3) * this.windDir;
    orchardBack(c, W, H, t, sway);
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    this._bird(c, W, H);
    /* falling apples behind the canopy's edge come out of it (once clear of it they are drawn with their basket, in front of the holder: _holders) */
    for (const a of this.items) if (a.state === 'fall' && a.y - a.r < CANOPY) this._drawApple(c, a, W, H);
    canopy(c, W, H, t, sway);
    for (const a of this.items) if (a.state === 'hang') this._drawApple(c, a, W, H);
    this._squirrel(c, W, H);
    this._butterfly(c, W, H);
    this._breeze(c, W, H);
    for (const r of this.rolling) apple(c, r.x * W, r.y * H - r.r * H, r.r * H, r.col, { tilt: r.tilt, face: true, joy: true });
    this._holders(c, W, H);
    frontGrass(c, W, H);
    this.j.draw(c, H);
    this.fx && this.fx.draw(c);
    if (shook) c.restore();
  }
  _drawApple(c, a, W, H){
    const r = a.r * H;
    let tilt = a.tilt, x = a.x * W, y = a.y * H;
    if (a.state === 'hang'){
      const left = a.drop - this.t, wig = left < (a.hangFor || FALL.wiggle) ? Math.sin(this.t * 26) * 0.25 : 0;
      tilt = wig; y = a.y0 * H + r * 0.2;
      /* its stalk up to the branch */
      c.strokeStyle = color('earth.bark'); c.lineWidth = Math.max(2, r * 0.12); c.beginPath(); c.moveTo(x, y - r); c.lineTo(x, y - r * 1.8); c.stroke();
    }
    const glow = a.kind === 'apple' ? 0 : 0.7 + 0.3 * Math.sin(this.t * 6);
    apple(c, x, y, r, a.col, { tilt, face: true, glow });
    if (a.kind === 'big' && a.state === 'fall' && !this.reduced){
      for (let k = 0; k < 4; k++){ const ang = this.t * 3 + k * TAU / 4; this._spark(c, x + Math.cos(ang) * r * 1.5, y + Math.sin(ang) * r * 1.5, r * 0.25); }
    }
  }
  _spark(c, x, y, r){
    c.save(); c.translate(x, y); c.fillStyle = color('earth.snow');
    c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.3 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.restore();
  }
  /* each child's character behind their own basket, leaning as their child does, holding its rim (their hands are behind the basket's front:
     no fists drawn over it, the owner, 2026-12-10: "two blue circles in front is weird ... remove them"), standing on a soft shadow; the apples
     they caught piled inside. The baskets can overlap: all the holders and the baskets' insides first, then the falling apples (in front of the
     holders, behind the baskets' fronts, so they drop past the children into a basket, the owner, 2026-12-09), then the fronts. */
  _holders(c, W, H){
    const feet = HOLD.feet * H, list = this.holders(), at = [];
    for (const i of list){
      const b = this.basket(i), cx = this.bx[i] * W, ch = this.cheerOf(i), lift = (ch.arms ? 0 : ch.hop) * b.h;
      const bo = this.bounce[i], top = feet - HOLD.rim * b.h + bo.d * b.h * 0.05 - lift, depth = HOLD.depth * b.h;
      at.push({ i, b, cx, top, depth, bo });
      /* the shadow on the grass (smaller while they hop) */
      const sh = 1 - Math.min(0.5, ch.hop * 3);
      c.fillStyle = alpha('shade.shadow', 0.28); c.beginPath(); c.ellipse(cx, feet - b.h * 0.005, b.w * 0.36 * sh, b.h * 0.045 * sh, 0, 0, TAU); c.fill();
      const swing = clamp(this.vx[i] * 0.25, -0.12, 0.12), ln = clamp(this.lean[i] * 0.16 + swing, -0.24, 0.24), up = feet - ch.hop * b.h;
      /* (the glance in steps of a twelfth: the same face comes round again, and the paper cut keeps it) */
      c.save(); c.translate(cx, feet); c.rotate(ln); c.translate(-cx, -feet);
      body(c, cx, up, b.h, this._look(i), 0.9, ch.arms ? 'cheer' : 'hug', { face: { blink: blinkAt(this.t + i * 1.3), look: [Math.round(clamp(this.lean[i], -1, 1) * 6) / 12, ch.hop ? -0.2 : -0.7] } });
      c.restore();
      basketBack(c, cx, top, b.w, depth);
      /* the apples in the basket, peeking over the rim */
      for (const a of this.inBasket[i]){
        const q = this.reduced ? { sx: 1, sy: 1 } : landSquash(a.t, 1), r = (a.kind === 'big' ? BIG.r * 0.7 : APPLE_R) * H;
        apple(c, cx + a.u * b.w * 0.36, top + r * 0.15 - Math.min(1, a.t * 6) * r * 0.1, r, a.col, { tilt: a.tilt * 0.3, sx: q.sx, sy: q.sy });
      }
    }
    /* the falling apples clear of the canopy; one already below the rim (a miss, on its way to the grass) goes in front of the baskets */
    const rimY = Math.min(...at.map(q => q.top)) / H, low = [];
    for (const a of this.items) if (a.state === 'fall' && a.y - a.r >= CANOPY){ if (a.y < rimY) this._drawApple(c, a, W, H); else low.push(a); }
    for (const q of at) basketFront(c, q.cx, q.top, q.b.w, q.depth, q.bo.glow);
    for (const a of low) this._drawApple(c, a, W, H);
  }
  /* the child's character (their profile's look, else the generic one in their colour), with a grin while they are happy */
  _look(i){
    const base = lookOf(i), joy = this.joy[i] > 0;
    if (!base) return null;
    let m = this.looks.get(i);
    if (!m || m.base !== base) this.looks.set(i, m = { base, joy: { ...base, face: { ...(base.face || {}), eyes: 'happy', mouth: 'grin' } } });
    return joy ? m.joy : base;
  }

  _bird(c, W, H){
    const t = this.t, t0 = 12, len = 7;
    if (t < t0 || t > t0 + len) return;
    const u = (t - t0) / len;
    const bx = W * (1.05 - 1.1 * u), by = H * (0.34 + 0.05 * Math.sin(u * 9));
    /* the AI bluebird: a side-on pair, wings up and wings down, swapped six times a second; it faces right, so mirror it to fly left */
    if (aiOn('bluebird-up') && aiOn('bluebird-down')) drawPic(c, Math.floor(t * 6) % 2 ? 'bluebird-down' : 'bluebird-up', bx, by, H * 0.07, { flip: true, rot: 0.06 * Math.sin(t * 6) });
    else bird(c, bx, by, H * 0.035, t * 6);
  }
  _butterfly(c, W, H){
    const t = this.t, t0 = 64, len = 9;
    if (t < t0 || t > t0 + len) return;
    const u = (t - t0) / len;
    const fx = W * (-0.05 + 1.1 * u), fy = H * (0.42 + 0.08 * Math.sin(u * 11));
    if (aiOn('butterfly')) drawPic(c, 'butterfly', fx, fy, H * 0.05, { sx: 0.35 + 0.65 * Math.abs(Math.cos(t * 4 * 3.1416)) });
    else butterfly(c, fx, fy, H * 0.03, t * 4);
  }
  /* the squirrel scampers along the grass behind the holders, the way its three apples are laid out */
  _squirrel(c, W, H){
    const t = this.t, t0 = SQUIRREL.at, len = 5;
    if (t < t0 || t > t0 + len) return;
    const sq = this.items.filter(a => a.squirrel && a.seat === this.holders()[0]), dir = sq.length > 1 ? Math.sign(sq[1].x - sq[0].x) || 1 : 1;
    const u = (t - t0) / len, x = dir > 0 ? -0.06 + 1.12 * u : 1.06 - 1.12 * u;
    squirrel(c, x * W, SQUIRREL.ground * H, H * 0.11, dir, t * 3);
  }
  _breeze(c, W, H){
    if (this.wind < 0.05) return;
    const dir = this.windDir;
    c.save(); c.strokeStyle = alpha('earth.snow', 0.7 * this.wind); c.lineWidth = Math.max(2, H * 0.004); c.lineCap = 'round';
    for (let k = 0; k < 5; k++){
      const y = H * (0.3 + k * 0.08), x = ((this.t * 0.3 * dir + k * 0.23) % 1 + 1) % 1 * W;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + dir * W * 0.07, y); c.stroke();
    }
    c.restore();
  }

  holdStep(dt){ this.t += dt; this._steer(dt); this.j.step(dt); this.fx && this.fx.step(dt); }

  /* (no move card in play: the owner, 2026-12-23, "the loading screen explains it") */
  howTo(){ return { move: 'lean', text: this._present().length > 1 ? FIRST_WORDS.many : FIRST_WORDS.one, icon: '', quiet: true, side: Math.sign(this.steer[0]) }; }
  needs(){ return this.over ? null : 'lean'; }
  /* (no goal bar: the owner, 2026-12-11, "the progress bar doesn't make sense for apple catch, please remove it"; goalFor stays for the tuning) */
  hud(){ return { score: this.score, showLives: false, words: { ...this.say }, moment: this.moment.spec }; }
  tally(){
    const rows = [];
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      if (!this.score[i] && !this.seen[i]) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  /* one team: nobody beats anybody */
  winner(){ return null; }
  /* the stand counts apples, the same number the line says (the playtest, 2026-12-16: the stand said 237 points over "147 apples"); value() stays the points */
  teamTotal(){ return this.caught; }
  summary(n){
    if (this.total <= 0) return null;
    const k = this.caught;
    return `${n > 1 ? 'Together you' : 'You'} caught ${k} ${k === 1 ? 'apple' : 'apples'}${this.bigCaught ? ', the big golden one too' : ''}`;
  }
  value(){ return this.total; }

  /* for the playtest rig: where child i's basket should go: under their falling apple that will reach the rim first (else where it is) */
  aim(i = this.holders()[0]){
    const rim = this.basket(i).rim;
    let best = null, bt = Infinity;
    for (const a of this.items){
      if (a.seat !== i || a.y > rim) continue;
      const left = a.state === 'hang' ? a.drop - this.t + (rim - a.y0) / a.vy : (rim - a.y) / a.vy;
      if (left < bt){ bt = left; best = a; }
    }
    if (!best) return this.bx[i];
    const b = this.basket(i);
    return clamp(xOfV(best.v + best.dv * bt, b), 0.02, 0.98);
  }
}
