/* Rocket Race!: a wiggle race to the moon (Game Brief: docs/games/rocket-race.md; decisions 0079, 0083, 0084, 0085).

   Everybody has their own rocket, in their own lane for the whole race (player order, left to right). Wiggle and it climbs; the view follows the
   pack up through the sky - pad, clouds, high sky, space - to the moon. One race, four spurts, one winner.

   THE SONG. The round is the song's file (docs/songs/rocket-race.times.json, through audio/songs/data.js): Cubo's countdown from 10 at 0-10 s
   (the song starts on "Blast off!"), then four spurts, each ended by a FREEZE! (the music cut dead, 4 s of quiet), then the finale. The game's
   clock is the master; the shell keeps the song in step with it. Every time below is read from those stages.
     0:00  countdown: the rockets on the pad, big numbers in time with Cubo, engines building
     0:10  spurt 1, ARMS (18 s)      0:28 freeze     0:32  spurt 2, LEGS     0:47 freeze     0:51  spurt 3, JUMPS
     1:06  freeze                    1:10  spurt 4, WHOLE BODY               1:25 freeze     1:29  the finale

   HOW A ROCKET FLIES. Each player's movement is measured from their body's points, against THEIR OWN size (the width of their shoulders), so a
   small child going wild beats a grown-up going gently. Mostly ANY movement flies the rocket (the two fastest points); the called move counts a
   bit more (CALLED_SHARE of the push), so wiggling some other way still flies you well and nobody stays on the pad. Every player's rate is capped
   (act and called both top out at 1), so a grown-up cannot simply outrun a child. The legs are the hips and shoulders bouncing (knees and feet
   are often out of view), a jump is a quick up and down of the head and hips.

   FREEZES are a breather: the engines go off, the rockets hover. Wobble and your rocket sputters a funny puff; nothing is lost and there is
   no bonus for holding still. Height never goes down.

   SCORE is miles, the real distance to the moon (238,900), counting up on each player's pill like an odometer. The scale is set so a family
   moving well gets near the moon by the end of the last spurt (SOFT keeps even a perfect mover just short of it). In the finale the leader
   flies the rest of the way and lands at exactly 238,900; the others keep their own miles. Most miles wins.

   Stepping out of view never stops the game (0083): that player's face greys and their rocket hovers. */
import { color, alpha } from './assets/palette.js';
import { Juice } from './common.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../tracking/pose.js';
import { sfx } from '../audio/sound.js';
import { SONG_DATA } from '../audio/songs/data.js';
import { beatAt, pulseOf, secsPerBeat, SOFT } from '../audio/beat.js';
import { createFx } from '../ui/juice.js';
import { crew } from '../ui/crew.js';
import { FAVS } from '../ui/look.js';
import { assets } from './assets/index.js';
import { rocketSky, rocket, smokeTrail, sputter, flagPole, firework, FIREWORK_COLORS, bird, plane, satellite, ringedPlanet } from '../kit2d/rocket.js';

/* ---------- the song's stages ---------- */
const SONG = SONG_DATA['rocket-race'];
const stage = (name, nth = 0) => { const s = SONG.sections.filter(x => x.name === name)[nth]; return { name, t0: s.t0, t1: +(s.t0 + s.secs).toFixed(3) }; };
/* the four spurts (the move each calls, its words and its move card) and the four freezes, in the file's time */
export const SPURTS = [
  { ...stage('arms'), move: 'arms', text: 'Wave your arms!', card: 'flap' },
  { ...stage('legs'), move: 'legs', text: 'Run on the spot!', card: 'run' },
  { ...stage('jumps'), move: 'jumps', text: 'Jump, jump, jump!', card: 'jump' },
  { ...stage('body'), move: 'body', text: 'Wiggle everything!', card: 'dance' }
];
export const FREEZES = [0, 1, 2, 3].map(n => stage('freeze', n));
export const ROUND = SONG.secs;
export const BLAST = SPURTS[0].t0;                 /* the launch: Cubo's "Blast off!" */
export const FINALE = stage('finale').t0;
/* the song's beat grid in a stage (the music is only playing in the spurts and the finale), or null: then the beat effects are off */
const GRIDS = Object.fromEntries((SONG.grids || []).map(g => [g.stage, { bpm: SONG.bpm, firstBeat: g.firstBeat }]));
export const gridOf = (name) => GRIDS[name] || null;
const gridAt = (t) => { const s = [...SPURTS, stage('finale')].find(x => t >= x.t0 && t < x.t1); return s ? gridOf(s.name) : null; };
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- miles ---------- */
/* the moon's average distance in miles. A player's miles are their effort (RATE miles a second at full push) made soft near the top: up to SOFT_FROM of
   the way it is exactly the effort, then it eases toward SOFT_TO and never reaches it, so nobody can arrive before the finale and nobody ties by
   hitting a ceiling. */
export const MOON = 238900;
export const RATE = 4600, SOFT_FROM = 0.8 * MOON, SOFT_TO = 0.97 * MOON;
export const milesOf = (raw) => raw <= SOFT_FROM ? raw : SOFT_FROM + (SOFT_TO - SOFT_FROM) * (1 - Math.exp(-(raw - SOFT_FROM) / (SOFT_TO - SOFT_FROM)));
/* the push that fills the 63 s of spurts at full strength gets (just) short of the soft top; one moving well (0.8 on average) gets near the moon */
export const SPURT_SECS = SPURTS.reduce((a, s) => a + (s.t1 - s.t0), 0);

/* ---------- movement ---------- */
/* Speeds are in SHOULDER WIDTHS a second (each player's own size). Each ramps from LO (nothing: the camera's own jitter and a little fidget) to
   FULL (as much as it counts for: a child's wild wiggle is as much as a grown-up's), the cap on every player's top rate. */
export const ANY = { lo: 0.5, full: 2.2 };
export const CALLED = { arms: { lo: 0.6, full: 3.0 }, legs: { lo: 0.4, full: 1.6 }, jumps: { lo: 0.5, full: 2.0 }, body: { lo: 0.8, full: 2.4 } };
/* the called move's share of the push: any movement is the rest, so the move that was asked for counts a bit more (a third more than the same effort in another way) */
export const CALLED_SHARE = 0.25;
/* a single point is never counted faster than this (a glitch that teleports a point is not a wiggle) */
export const POINT_MAX = 8;
/* in a freeze, a smoothed movement over WOBBLE (after GRACE seconds to hear FREEZE! and stop) makes the rocket sputter, SPUTTER_LEN s, and not again for SPUTTER_GAP */
export const WOBBLE = 1.2, GRACE = 0.9, SPUTTER_LEN = 1.1, SPUTTER_GAP = 1.6;
const ramp = (v, r) => { const u = Math.max(0, Math.min(1, (v - r.lo) / (r.full - r.lo))); return u * u * (3 - 2 * u); };
/* a push from 0 to 1: mostly any movement (the two fastest points), the called move adds CALLED_SHARE */
export const thrustOf = (any, called, move) => (1 - CALLED_SHARE) * ramp(any, ANY) + CALLED_SHARE * (move && CALLED[move] ? ramp(called, CALLED[move]) : ramp(any, ANY));

const POINTS = [0, 11, 12, 15, 16, 23, 24, 25, 26, 27, 28];
const vis = (k) => !!k && (k.v ?? k.visibility ?? 1) > 0.4;
/* the width of a player's shoulders, in the camera's picture units (null when the shoulders are not both seen) */
export function shoulders(lm){
  if (!lm || !vis(lm[11]) || !vis(lm[12])) return null;
  const w = Math.hypot(lm[11].x - lm[12].x, lm[11].y - lm[12].y);
  return w > 0.02 ? w : null;
}
/* How a body moved between two frames, in shoulder widths a second: { any, arms, legs, jumps, body }.
     any    the mean of the two fastest points (so waving just your arms is moving)
     arms   the faster wrist
     legs   the hips and shoulders bouncing up and down, or the knees and feet where they are in view
     jumps  the head and the hips going up and down together
     body   the mean of the four fastest points (several parts moving)
   `prev` is the last frame's points (an array like lm); null the first time. With no points (the mouse) the hands stand in for the body. */
export function readMotion(p, prev, dt, size){
  const none = { any: 0, arms: 0, legs: 0, jumps: 0, body: 0 };
  if (!p || !p.present) return none;
  const d = Math.max(dt, 1 / 120);
  if (!p.lm){
    const h = p.hands || {}, v = Math.min(POINT_MAX, Math.max((h.left && h.left.speed) || 0, (h.right && h.right.speed) || 0) / size);
    return { any: v, arms: v, legs: 0, jumps: 0, body: v * 0.6 };
  }
  if (!prev) return none;
  const sp = new Array(33), vy = new Array(33);
  for (const k of POINTS){
    const a = p.lm[k], b = prev[k];
    if (!vis(a) || !b){ sp[k] = null; continue; }
    sp[k] = Math.min(POINT_MAX, Math.hypot(a.x - b.x, a.y - b.y) / d / size); vy[k] = Math.min(POINT_MAX, Math.abs(a.y - b.y) / d / size);
  }
  const have = POINTS.filter(k => sp[k] != null).map(k => sp[k]).sort((a, b) => b - a);
  const mean = (xs) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
  const pick = (ks, arr) => ks.filter(k => arr[k] != null).map(k => arr[k]);
  const any = mean(have.slice(0, 2)), body = mean(have.slice(0, 4));
  const arms = Math.max(0, ...pick([15, 16], sp));
  const bounce = mean(pick([11, 12, 23, 24], vy)), feet = Math.max(0, ...pick([25, 26, 27, 28], sp)) * 0.8;
  const legs = Math.max(bounce, feet);
  const head = pick([0], vy), hips = pick([23, 24], vy);
  const jumps = head.length && hips.length ? (head[0] + mean(hips)) / 2 : 0;
  return { any, arms, legs, jumps, body };
}

/* ---------- the schedule: what happens when ---------- */
/* a time moved to the nearest beat of the song's grid in that stage (the grid is trusted: build-song measured it; with none the time stays) */
const snap = (t, name) => { const g = gridOf(name); if (!g) return t; const spb = secsPerBeat(g); return +(g.firstBeat + Math.round((t - g.firstBeat) / spb) * spb).toFixed(3); };
/* BOOSTS: four in a spurt (the first a few seconds into the arms), one as the finale starts, each on a beat of the song. A ring closes on each rocket
   for BOOST_LEAD s (the cue) and pops: the rockets that are moving flare. It is only a flourish: it never changes a player's miles. */
export const BOOST_LEAD = 2;
export const BOOSTS = [
  ...SPURTS.flatMap((s, k) => (k ? [0.5, 4, 7.5, 11] : [4.5, 8, 11.5, 15]).map(o => snap(s.t0 + o, s.name))),
  snap(FINALE + 0.5, 'finale')
];
/* a freeze is cued BOOST_LEAD s ahead too: frost creeps in from the edges */
export const FROST_LEAD = 2;
/* the leader's flight in the finale: it leaves the pack at FLY_AT, lands LAND_SECS later; the rest arrive one after another, later */
export const FLY_AT = FINALE + 0.2, LAND_SECS = 3.2, ARRIVE_GAP = 0.8, ARRIVE_FROM = FINALE + 1.2;
export const LANDED = +(FLY_AT + LAND_SECS).toFixed(3);
/* visitors in the sky (scenery that passes whatever the height): birds in the first spurt, the plane in the second, the satellite in the third, the planet in the fourth */
export const VISITS = [
  { kind: 'birds', at: SPURTS[0].t0 + 9, len: 8 }, { kind: 'plane', at: SPURTS[1].t0 + 7, len: 9 },
  { kind: 'satellite', at: SPURTS[2].t0 + 7, len: 9 }, { kind: 'planet', at: SPURTS[3].t0 + 7, len: 10 }
];
/* the banners (one at a time): the moves, the freezes, the flight */
export const SAY_MIN = 1.6;
export const WORDS = [
  ...SPURTS.map(s => ({ at: s.t0, text: s.text, icon: '' })),
  ...FREEZES.map(f => ({ at: f.t0, text: 'Freeze!', icon: 'snowflake' })),
  { at: FINALE, text: 'Off to the moon!', icon: 'rocket' }
].sort((a, b) => a.at - b.at);

export default {
  id: 'rocket-race', unit: 'miles', done: ['miles', 'to the moon'], name: 'Rocket Race!', stars: 1, accent: color('touch.tangerine'),
  secs: ROUND, moves: ['wiggle', 'freeze'],
  create(n){ return new RocketRace(n); },
  /* the pacing checker's timeline (src/games/pacing.js; `node tools/pacing-check.mjs rocket-race`), made from the same schedule the game runs */
  timeline(){ return timeline(); }
};

/* The pacing checker's timeline (short-round profile, 0079). The main move is "wiggle": any movement flies the rocket, and the move called in
   each spurt (arms, legs, jumps, whole body) is a way of wiggling, not a new move to learn, so they are not listed as new moves. The one
   other move is "freeze" (hold still). Each BOOST is an ask of the main move (its ring is the cue, BOOST_LEAD ahead); each freeze is an ask of
   "freeze" (cued by frost FROST_LEAD ahead). The zones are the places of the round, which cannot be shorter than 25 s: launch (the countdown, the arms
   spurt and its freeze), the climb (legs, freeze, jumps), the run to the moon (the freeze, the whole body, the freeze, the leader's flight) and the
   landing. The four 4 s freezes sit inside the zones: a freeze is an ask, not a rest. */
export const ZONE_EDGES = [0, FREEZES[0].t1, FREEZES[2].t0, LANDED - 1.4];
export function timeline(){
  const moments = [], cues = [];
  for (const t of BOOSTS){ moments.push({ t, move: 'wiggle', kind: 'action' }); cues.push({ t: +(t - BOOST_LEAD).toFixed(3), move: 'wiggle' }); }
  for (const f of FREEZES){ moments.push({ t: f.t0, move: 'freeze', kind: 'action' }); cues.push({ t: +(f.t0 - FROST_LEAD).toFixed(3), move: 'freeze' }); moments.push({ t: f.t0, move: 'freeze-stop', kind: 'surprise' }); }
  moments.push({ t: BLAST, move: 'blast-off', kind: 'surprise' });
  for (const v of VISITS) moments.push({ t: v.at, move: v.kind, kind: 'surprise' });
  moments.push({ t: LANDED, move: 'celebrate', kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  const E = ZONE_EDGES;
  return { secs: ROUND, short: true, moves: { main: 'wiggle', extra: ['freeze'] }, moments, cues, zones: [
    { id: 'launch', t0: E[0], t1: E[1], kind: 'zone', energy: 'warm' },
    { id: 'the-climb', t0: E[1], t1: E[2], kind: 'zone', energy: 'build' },
    { id: 'to-the-moon', t0: E[2], t1: E[3], kind: 'zone', energy: 'peak' },
    { id: 'landing', t0: E[3], t1: ROUND, kind: 'finale', energy: 'finale' }
  ] };
}

/* ---------- the layout (screen shares) ---------- */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/* the lanes: one column each in player order, across the middle of the screen (the same gap as the rings on the launch pad) */
export const LANE_GAP = 0.185;
export const laneX = (j, k) => 0.5 + (j - (k - 1) / 2) * LANE_GAP;
/* the rocket's height on screen (share of H) in flight and on the pad; the pad's slab is at 0.9 */
export const SIZE_FLY = 0.17, SIZE_PAD = 0.24, SIZE_LAND = 0.22;
export const PAD_Y = 0.896 - SIZE_PAD * 0.36;
/* the leader's place on screen, the lowest a rocket sits, and how far a mile is when the pack is close (it squeezes to fit the lowest) */
export const Y_LEAD = 0.33, Y_LEAD_ALONE = 0.42, Y_LOW = 0.78, PER_MILE = 0.5 / 20000;
/* where the moon's ground is on screen (the curved ground of rocketSky's moon band), at screen share x */
const groundY = (x, W, H) => { const R = W * 1.25, dx = (x - 0.5) * W; return (H * 0.8 + R - Math.sqrt(R * R - dx * dx)) / H; };
const COLOUR_WORDS = { sky: 'Blue', orange: 'Orange', green: 'Green', purple: 'Purple', pink: 'Pink', yellow: 'Yellow', teal: 'Teal', red: 'Red' };
/* what a player is called: their profile's name when one is picked, else their colour */
export function nameOf(i){
  let nm = null; try { nm = crew.nameOf(i); } catch (e){ nm = null; }
  if (nm) return nm;
  const fav = FAVS.find(f => color('fav.' + f) === PLAYER_COLORS[i]);
  return COLOUR_WORDS[fav] || `Player ${i + 1}`;
}
const fmt = (n) => Math.round(n).toLocaleString('en-US');

class RocketRace {
  constructor(players){
    this.players = players;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.seen = each(() => false);                    /* has the camera seen them: only they have a rocket, a lane and a pill */
    this.raw = each(() => 0);                         /* effort, in miles (never goes down) */
    this.miles = each(() => 0);                       /* what the score says (the leader's flight in the finale adds to it) */
    this.shown = each(() => 0);                       /* the odometer's number: counts up to miles */
    this.thrust = each(() => 0);                      /* 0..1, smoothed: how hard the rocket is pushing */
    this.mv = each(() => ({ any: 0, called: 0 }));    /* smoothed movement, in shoulder widths a second */
    this.prev = each(() => null);
    this.size = each(() => 0.15);
    this.sput = each(() => 0);                        /* seconds into a sputter (0 = none) */
    this.sputAt = each(() => -99);
    this.boost = each(() => 0);                       /* 1 right at a boost pop, easing to 0 */
    this.pos = each(() => ({ x: 0.5, y: PAD_Y, s: SIZE_PAD, flame: 0, tilt: 0, landed: false }));
    this.t = 0; this.over = false; this.fired = new Set();
    this.leader = -1; this.order = []; this.flightFrom = null; this.landedAt = null; this.m0 = 0; this.bestPre = 0;
    this.cam = 0; this.lift = 0; this.say = null; this.pending = null;
    this.stage = { kind: 'countdown' };
    this.beatOn = !reducedMotion(); this.bt = { on: false, pulse: 0, accent: 0 };
    this.j = new Juice(); this.fx = null; this.fws = []; this.fwBeat = null; this.streaks = null; this.rand = rng(23);
    this.flash = 0; this.frost = 0; this.rush = 0; this.fwNext = null;
  }

  _seats(){ const s = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) s.push(i); return s; }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }

  /* where the clock is: the countdown, a spurt (with its number), a freeze, or the finale */
  stageAt(t = this.t){
    if (t < BLAST) return { kind: 'countdown' };
    for (let k = 0; k < SPURTS.length; k++) if (t >= SPURTS[k].t0 && t < SPURTS[k].t1) return { kind: 'spurt', k, ...SPURTS[k] };
    for (let k = 0; k < FREEZES.length; k++) if (t >= FREEZES[k].t0 && t < FREEZES[k].t1) return { kind: 'freeze', k, ...FREEZES[k] };
    return { kind: 'finale' };
  }

  step(dt, W, H){
    dt = Math.min(dt, 0.1);
    this.t += dt;
    if (this.say) this.say.t += dt;
    this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 9 });
    this.fx.step(dt);
    if (this.t >= ROUND) this.over = true;
    const prevStage = this.stage;
    this.stage = this.stageAt();
    const st = this.stage, inFreeze = st.kind === 'freeze', pushing = st.kind === 'spurt';

    /* the beat: the flames and the fireworks follow the song's grid in its stages (off with reduced motion, and where the grid is not trusted) */
    const g = this.beatOn ? gridAt(this.t) : null;
    if (g){ const bs = beatAt(this.t, g), p = pulseOf(bs.phase); this.bt = { on: true, pulse: p, accent: p * (bs.downbeat ? 1 : SOFT) }; } else this.bt = { on: false, pulse: 0, accent: 0 };

    /* everyone's movement, and the push it makes */
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      const p = pose.players[i], here = this._here(i);
      if (here) this.seen[i] = true;
      const sh = here ? shoulders(p.lm) : null;
      if (sh) this.size[i] += (clamp(sh, 0.05, 0.4) - this.size[i]) * 0.15;
      else if (here && !p.lm) this.size[i] = clamp(p.scale * 0.5, 0.05, 0.4);
      const m = readMotion(p, this.prev[i], dt, this.size[i]);
      this.prev[i] = here && p.lm ? p.lm.map(k => ({ x: k.x, y: k.y, v: k.v ?? k.visibility })) : null;
      const sm = this.mv[i], k = Math.min(1, dt * 8);
      const call = st.kind === 'spurt' ? m[st.move] : m.any;
      sm.any += (m.any - sm.any) * k; sm.called += (call - sm.called) * k;
      if (!here){ sm.any = 0; sm.called = 0; }
      const want = pushing && here ? thrustOf(sm.any, sm.called, st.move) : 0;
      this.thrust[i] += (want - this.thrust[i]) * Math.min(1, dt * 5);
      if (!here && !pushing) this.thrust[i] = 0;
      /* the climb: only in a spurt, only while the camera sees them (a rocket whose player stepped out just hovers) */
      if (pushing && here) this.raw[i] += RATE * this.thrust[i] * dt;
      /* a wobble in a freeze: a funny sputter, nothing lost */
      this.sput[i] = this.sput[i] > 0 ? this.sput[i] + dt : 0;
      if (this.sput[i] > SPUTTER_LEN) this.sput[i] = 0;
      if (inFreeze && here && this.t - st.t0 > GRACE && sm.any > WOBBLE && this.t - this.sputAt[i] > SPUTTER_GAP){
        this.sputAt[i] = this.t; this.sput[i] = 0.001; sfx.squeak?.();
      }
      this.boost[i] = Math.max(0, this.boost[i] - dt / 0.6);
    }

    this._events(prevStage, W, H);
    this._miles(dt);
    this._layout(dt, W, H);
    this._finale(dt, W, H);
    for (let i = 0; i < MAX_PLAYERS; i++) this.shown[i] += (this.miles[i] - this.shown[i]) * Math.min(1, dt * 7);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt / 0.55);
    this._streaks(dt, W, H);
  }

  /* what happens at each time: launch, banners, freezes, boosts, visitors */
  _events(prevStage, W, H){
    const t = this.t, fire = (key) => { if (this.fired.has(key)) return false; this.fired.add(key); return true; };
    if (t >= BLAST && fire('blast')){ sfx.liftoff?.(); this.j.kick(7); this.flash = 0.5; }
    for (let n = 0; n < WORDS.length; n++) if (t >= WORDS[n].at && fire('w' + n)) this._say(WORDS[n].text, WORDS[n].icon);
    if (this.pending && this.say && this.say.t >= SAY_MIN){ this.say = { ...this.pending, t: 0 }; this.pending = null; }
    for (let n = 0; n < FREEZES.length; n++) if (t >= FREEZES[n].t0 && fire('f' + n)){ this.flash = 1; this.j.kick(5); }
    /* the boosts: the rockets that are pushing flare, with a little gold */
    for (let n = 0; n < BOOSTS.length; n++) if (t >= BOOSTS[n] && fire('b' + n)){
      let any = false;
      for (const i of this._seats()) if (this.thrust[i] > 0.2 && this.stage.kind !== 'freeze'){
        any = true; this.boost[i] = 1;
        const q = this.pos[i]; if (this.fx) this.fx.sparkle(q.x * W, (q.y + q.s * 0.45) * H, 'ui.gold', 8);
      }
      if (any) sfx.handWhoosh?.(0.7);
    }
    /* the frost that cues a freeze creeps in over FROST_LEAD s and stays through it */
    let f = 0;
    for (const fr of FREEZES){
      if (t >= fr.t0 - FROST_LEAD && t < fr.t0) f = Math.max(f, (t - (fr.t0 - FROST_LEAD)) / FROST_LEAD * 0.45);
      else if (t >= fr.t0 && t < fr.t1) f = Math.max(f, 0.45 + 0.1 * ease((t - fr.t0) / 0.5) - 0.55 * ease((t - (fr.t1 - 0.6)) / 0.6));
    }
    this.frost = clamp(f, 0, 1);
  }

  /* a banner: one at a time. A new one replaces the one up once that has been up SAY_MIN seconds (the latest wins). */
  _say(text, icon = ''){
    if (!this.say || this.say.t >= SAY_MIN){ this.say = { icon, text, t: 0 }; this.pending = null; }
    else this.pending = { icon, text };
  }

  /* miles: the effort made soft; at the finale the leader's flight takes it the rest of the way */
  _miles(dt){
    for (let i = 0; i < MAX_PLAYERS; i++) if (!(this.leader === i && this.t >= FLY_AT)) this.miles[i] = milesOf(this.raw[i]);
  }

  /* the finale: who leads is settled as it starts (the most miles; a tie goes to the lower seat), the leader flies the rest of the way and lands
     at exactly the moon's distance, the others keep their own miles and arrive after them */
  _finale(dt, W, H){
    const t = this.t;
    if (t < FINALE) return;
    if (this.leader === -1 && !this.fired.has('settled')){
      this.fired.add('settled');
      const seats = this._seats();
      this.order = seats.slice().sort((a, b) => this.miles[b] - this.miles[a] || a - b);
      this.leader = this.order.length ? this.order[0] : -2;
      this.bestPre = this.order.length ? Math.round(this.miles[this.order[0]]) : 0;
      if (this.leader >= 0) this.m0 = this.miles[this.leader];
      /* where each rocket leaves the pack from */
      this.flightFrom = this.pos.map(q => ({ x: q.x, y: q.y, s: q.s }));
    }
    if (this.leader < 0) return;
    const L = this.leader;
    const u = clamp((t - FLY_AT) / LAND_SECS, 0, 1);
    if (t >= FLY_AT) this.miles[L] = u >= 1 ? MOON : this.m0 + (MOON - this.m0) * (1 - Math.pow(1 - u, 2));
    if (u >= 1 && !this.fired.has('landed')){
      this.fired.add('landed');
      this.landedAt = t;
      this._say(`${nameOf(L)} lands on the moon!`, 'rocket');
      sfx.hooray?.(); sfx.fanfare?.(); this.j.kick(9);
      this._fireworks(W, H, true);
    }
    /* fireworks go on until the end: on the beat when the song's grid is there, else every little while */
    if (this.landedAt != null && this.t < ROUND - 0.4) this._fireworks(W, H, false);
  }
  _fireworks(W, H, first){
    const g = this.beatOn ? gridOf('finale') : null;
    let go = first;
    if (!first){
      if (g){ const b = beatAt(this.t, g).beat; if (this.fwBeat == null) this.fwBeat = b; if (b > this.fwBeat){ this.fwBeat = b; go = b % 2 === 0; } }
      else { this.fwNext = this.fwNext ?? this.t; if (this.t >= this.fwNext){ this.fwNext = this.t + 0.7; go = true; } }
    }
    if (!go) return;
    const n = first ? 3 : 1;
    for (let k = 0; k < n; k++){
      const x = 0.15 + this.rand() * 0.7, y = 0.1 + this.rand() * 0.3, r = 0.1 + this.rand() * 0.08;
      this.fws.push({ x, y, r, name: FIREWORK_COLORS[Math.floor(this.rand() * FIREWORK_COLORS.length)], t0: this.t });
      if (this.fx) this.fx.confetti(x * W, y * H + H * 0.15, 28, 1.3);
    }
    sfx.pop?.(0.9);
    if (this.fws.length > 8) this.fws.splice(0, this.fws.length - 8);
  }

  /* where every rocket is: on the pad, in its lane at its height in the pack, hovering in a freeze, or flying to the moon and landing */
  _layout(dt, W, H){
    const t = this.t, seats = this._seats(), k = seats.length, st = this.stage;
    this.lift = clamp((t - BLAST) / 3, 0, 1);
    const e = ease(this.lift);
    /* the pack: the leader is at Y_LEAD, the rest below by how far behind (a mile is PER_MILE of the screen, squeezed so the last sits at Y_LOW at the lowest) */
    let lead = 0, low = Infinity;
    for (const i of seats){ lead = Math.max(lead, this.miles[i]); low = Math.min(low, this.miles[i]); }
    const yTop = k <= 1 ? Y_LEAD_ALONE : Y_LEAD, per = k > 1 && lead - low > 1 ? Math.min(PER_MILE, (Y_LOW - yTop) / (lead - low)) : PER_MILE;
    this.cam += (lead - this.cam) * Math.min(1, dt * 2);
    seats.forEach((i, j) => {
      const q = this.pos[i], xT = laneX(j, k);
      q.x = this.fired.has('placed' + i) ? q.x + (xT - q.x) * Math.min(1, dt * 4) : xT;
      this.fired.add('placed' + i);
      const form = yTop + (lead - this.miles[i]) * per, yT = PAD_Y + (clamp(form, yTop, Y_LOW) - PAD_Y) * e;
      q.y = t < BLAST ? PAD_Y : q.y + (yT - q.y) * Math.min(1, dt * (this.fired.has('lifted' + i) ? 3 : 8));
      if (t >= BLAST) this.fired.add('lifted' + i);
      q.s = SIZE_PAD + (SIZE_FLY - SIZE_PAD) * e; q.landed = false;
      /* the engine: building on the pad, pushing in a spurt, off in a freeze */
      let fl;
      if (st.kind === 'countdown') fl = 0.1 + 0.3 * Math.pow(t / BLAST, 1.5);
      else if (st.kind === 'freeze') fl = 0;
      else fl = 0.38 + 0.62 * this.thrust[i] + 0.4 * this.boost[i];
      if (st.kind === 'spurt' && this.bt.on) fl *= 1 + 0.1 * this.bt.accent;
      q.flame += (clamp(fl, 0, 1) - q.flame) * Math.min(1, dt * (fl < q.flame ? 9 : 6));
      /* a little life: a sway with the push, a hover in a freeze, a shake that grows on the pad, the wobble of a sputter */
      const bob = st.kind === 'freeze' ? Math.sin(t * 2.2 + i) * 0.004 : Math.sin(t * 6 + i) * 0.003 * this.thrust[i];
      q.dy = bob;
      q.tilt = this.sput[i] > 0 ? 0.16 * Math.sin(this.sput[i] * 22) * (1 - this.sput[i] / SPUTTER_LEN) : Math.sin(t * 5 + i * 1.7) * 0.03 * this.thrust[i];
      if (st.kind === 'countdown') q.tilt += Math.sin(t * 40 + i * 3) * 0.012 * (t / BLAST);
      /* the finale's flights */
      if (st.kind === 'finale' && this.flightFrom && this.leader >= 0){
        const rank = this.order.includes(i) ? this.order.indexOf(i) : this.order.length, from = this.flightFrom[i];
        const t0 = rank === 0 ? FLY_AT : ARRIVE_FROM + (rank - 1) * ARRIVE_GAP, u = ease((t - t0) / LAND_SECS);
        const land = { x: q.x, s: i === this.leader ? SIZE_LAND * 1.15 : SIZE_LAND };
        const gy = groundY(land.x, W, H) + 0.012 - land.s * 0.34;
        q.y = from.y + (gy - from.y) * u; q.s = from.s + (land.s - from.s) * u;
        q.x = from.x; q.flame = clamp((u < 1 ? 0.9 : 0) * (1 - ease((u - 0.88) / 0.12)), 0, 1);
        q.tilt = 0; q.landed = u >= 1;
        if (u >= 1 && i !== this.leader && !this.fired.has('arr' + i)){ this.fired.add('arr' + i); this.j.burst(q.x * W, (q.y + q.s * 0.36) * H, color('earth.snow'), 8, 0.5); }
      }
    });
  }

  /* soft speed streaks that rush down the screen as the rockets climb (faster the harder everyone pushes) */
  _streaks(dt, W, H){
    if (!this.streaks){ const r = rng(5); this.streaks = Array.from({ length: 16 }, () => ({ x: r(), y: r(), len: 0.05 + r() * 0.09, v: 0.6 + r() })); }
    const seats = this._seats(), avg = seats.length ? seats.reduce((a, i) => a + this.thrust[i], 0) / seats.length : 0;
    this.rush = this.stage.kind === 'spurt' ? 0.15 + avg : this.stage.kind === 'countdown' ? 0 : this.stage.kind === 'freeze' ? 0 : 0.2;
    if (this.stage.kind === 'finale' && this.t > LANDED - 1) this.rush = 0;
    for (const s of this.streaks){ s.y += s.v * this.rush * 1.4 * dt; if (s.y > 1.1){ s.y = -0.15; s.x = this.rand(); } }
  }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const t = this.t, seats = this._seats();
    this._sky(c, W, H);
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    this._rushes(c, W, H);
    this._visitors(c, W, H);
    this._flags(c, W, H);
    for (const i of seats) this._rocket(c, i, W, H);
    for (const f of this.fws){ const k = (t - f.t0) / 1.6; if (k >= 0 && k < 1) firework(c, f.x * W, f.y * H, f.r * H, f.name, k); }
    this.j.draw(c, H);
    if (this.fx) this.fx.draw(c);
    if (shook) c.restore();
    this._frost(c, W, H);
    this._countdown(c, W, H);
  }

  /* the sky by height: pad, clouds, high sky, space, and the moon in the finale. The camera's height is the leader's; the bands cross-fade. */
  _sky(c, W, H){
    const f = this.cam / MOON, t = this.t;
    const hi = ease((f - 0.22) / 0.06), sp = ease((f - 0.47) / 0.07), mo = ease((t - (FINALE + 0.4)) / 2.2);
    rocketSky(c, W, H, 'sky');
    for (const [band, a] of [['high', hi], ['space', sp], ['moon', mo]]) if (a > 0.002){ c.save(); c.globalAlpha = a; rocketSky(c, W, H, band); c.restore(); }
    /* the pad slips away down the screen as the rockets lift off */
    const u = clamp((t - BLAST) / 4, 0, 1);
    if (u < 0.65){ c.save(); c.globalAlpha = 1 - ease(u / 0.65); c.translate(0, ease(u) * H * 0.55); rocketSky(c, W, H, 'pad'); c.restore(); }
  }
  _rushes(c, W, H){
    if (!this.streaks || this.rush < 0.05) return;
    c.save(); c.lineCap = 'round'; c.strokeStyle = alpha('earth.snow', clamp(0.15 + this.rush * 0.3, 0, 0.5)); c.lineWidth = Math.max(2, H * 0.004);
    for (const s of this.streaks){ const x = s.x * W, y = s.y * H, l = s.len * H * (0.35 + 0.5 * this.rush); c.beginPath(); c.moveTo(x, y - l); c.lineTo(x, y); c.stroke(); }
    c.restore();
  }
  _visitors(c, W, H){
    const t = this.t;
    for (const v of VISITS){
      if (t < v.at || t > v.at + v.len) continue;
      const u = (t - v.at) / v.len;
      if (v.kind === 'birds'){ for (let k = 0; k < 5; k++) bird(c, W * (-0.12 + 1.3 * u - k * 0.025), H * (0.2 + 0.03 * Math.sin(u * 8 + k) + (k % 2) * 0.04 + k * 0.012), H * (0.05 - k * 0.004), t * 9 + k); }
      else if (v.kind === 'plane') plane(c, W * (-0.2 + 1.4 * u), H * 0.27 - u * H * 0.04, H * 0.15, -0.06);
      else if (v.kind === 'satellite') satellite(c, W * (1.1 - 1.2 * u), H * (0.17 + 0.12 * u), H * 0.12, 0.3 + u * 0.8);
      else if (v.kind === 'planet') ringedPlanet(c, W * (1.15 - 1.4 * u), H * 0.3, H * (0.09 + 0.03 * u));
    }
  }
  /* the leader's flag, planted when it lands */
  _flags(c, W, H){
    if (this.leader < 0 || this.landedAt == null) return;
    const q = this.pos[this.leader], k = ease((this.t - this.landedAt) / 0.5);
    flagPole(c, (q.x + q.s * 0.46 * (H / W)) * W, (groundY(q.x, W, H) + 0.012) * H, H * 0.24 * k, PLAYER_COLORS[this.leader], Math.sin(this.t * 4) * 0.5);
  }
  _rocket(c, i, W, H){
    const q = this.pos[i], x = q.x * W, y = (q.y + (q.dy || 0)) * H, s = q.s * H, t = this.t, st = this.stage;
    const flying = st.kind !== 'countdown' && !q.landed;
    if (flying && q.flame > 0.3) smokeTrail(c, x, y, s, 5, 1.2 + q.flame, i + 1);
    /* the ring that closes on the rocket before a boost (the cue), for a rocket that is here */
    if (this._here(i) && st.kind !== 'countdown') for (const b of BOOSTS){
      const left = b - t;
      if (left > 0 && left <= BOOST_LEAD){
        const u = 1 - left / BOOST_LEAD, r = s * (0.85 - 0.5 * ease(u)), a = 0.25 + 0.55 * u;
        c.save(); c.strokeStyle = alpha('earth.snow', a); c.lineWidth = Math.max(3, H * 0.006); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.restore();
      }
    }
    rocket(c, x, y, s, PLAYER_COLORS[i], { flame: q.landed ? 0 : q.flame, t: t + i * 0.37, tilt: q.tilt });
    if (this.sput[i] > 0) sputter(c, x, y, s, this.sput[i] / SPUTTER_LEN);
    if (this.boost[i] > 0.05){ c.save(); c.strokeStyle = alpha('ui.gold', this.boost[i] * 0.8); c.lineWidth = Math.max(3, H * 0.007); c.beginPath(); c.arc(x, y, s * (0.55 + 0.6 * (1 - this.boost[i])), 0, TAU); c.stroke(); c.restore(); }
  }
  /* frost: the cue and the freeze itself, a pale ice at the edges with a few snowflakes, and a white flash as the freeze starts */
  _frost(c, W, H){
    const a = this.frost;
    if (a > 0.005){
      const g = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 1.0);
      g.addColorStop(0, alpha('sea.sunlit', 0)); g.addColorStop(1, alpha('sea.sunlit', 0.8 * a));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.save(); c.globalAlpha = clamp(a * 1.6, 0, 1);
      const flakes = [[0.06, 0.2, 0.09], [0.94, 0.3, 0.08], [0.1, 0.72, 0.1], [0.9, 0.78, 0.09], [0.5, 0.06, 0.07], [0.5, 0.94, 0.07]];
      flakes.forEach(([x, y, k], n) => assets.draw(c, 'snowflake', W * x, H * y + Math.sin(this.t * 1.3 + n) * H * 0.01, H * k, { color: color('earth.snow') }));
      c.restore();
    }
    if (this.flash > 0){ c.save(); c.globalAlpha = this.flash * (this.beatOn ? 0.55 : 0.3); c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, H); c.restore(); }
  }
  /* the big numbers 10 to 1 in time with Cubo (one a second), and BLAST OFF! */
  _countdown(c, W, H){
    const t = this.t;
    if (t > BLAST + 1.4) return;
    const big = (text, y, size, pop = 1) => {
      c.save(); c.translate(W / 2, y); c.scale(pop, pop); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = alpha('earth.snow', 0.95); c.shadowBlur = H * 0.05;
      c.font = `700 ${Math.round(size)}px Fredoka, Outfit, sans-serif`; c.lineJoin = 'round'; c.lineWidth = size * 0.07; c.strokeStyle = color('earth.snow'); c.strokeText(text, 0, 0);
      c.shadowBlur = 0; c.fillStyle = color('ui.go'); c.fillText(text, 0, 0); c.restore();
    };
    if (t < BLAST){ const n = BLAST - Math.floor(t), f = t - Math.floor(t); big(String(n), H * 0.4, H * 0.3, 1 + 0.22 * Math.pow(Math.max(0, 1 - f / 0.3), 2)); }
    if (t > BLAST - 0.15){ const f = t - (BLAST - 0.15), a = f < 1.2 ? 1 : 1 - (f - 1.2) / 0.35; c.save(); c.globalAlpha = clamp(a, 0, 1); big('BLAST OFF!', H * 0.2, H * 0.13, 1 + 0.2 * Math.max(0, 1 - f / 0.3)); c.restore(); }
  }

  /* ---------- the shell's side ---------- */
  /* the move card: the called move in a spurt, the shiver in a freeze, from the last second of the countdown until the finale */
  card(){
    const st = this.stage;
    if (st.kind === 'spurt') return st.card;
    if (st.kind === 'freeze') return 'freeze';
    return this.t >= BLAST - 1 && st.kind === 'countdown' ? SPURTS[0].card : null;
  }
  /* the score pills (face and miles, counting up), the one banner at a time */
  hud(){
    const score = Array.from({ length: MAX_PLAYERS }, (_, i) => Math.round(this.shown[i]));
    return { score, scoreText: score.map(fmt), scoreStyle: 'face', showLives: false, words: this.say };
  }
  /* no pausing by gesture: waving your arms up high is the game */
  pausable(){ return false; }
  tally(){
    const rows = [];
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) rows.push({ label: `Player ${i + 1}`, value: Math.round(this.miles[i]), color: PLAYER_COLORS[i] });
    return rows;
  }
  /* the most miles of the race (the leader's flight to the moon is the landing, not a lead); a tie is -1; null with fewer than two players */
  winner(){
    const played = this._seats();
    if (played.length < 2) return null;
    const race = (i) => milesOf(this.raw[i]), top = Math.max(...played.map(race)), best = played.filter(i => race(i) === top);
    return best.length > 1 ? -1 : best[0];
  }
  summary(n, name = (i) => `Player ${i + 1}`){
    if (this.leader < 0 || this.landedAt == null) return null;
    return n > 1 ? `${name(this.leader)} lands on the moon first: ${fmt(MOON)} miles!` : `You flew ${fmt(MOON)} miles to the moon!`;
  }
  /* the best a round has, for the bests the menu keeps: how far the leader had got when the finale began (the landing is the same every time) */
  value(){ return this.bestPre; }
}
