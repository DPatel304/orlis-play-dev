/* Keep It Up: a sunny beach, and everybody keeps the beach balls in the air together. A hand that meets a ball bats it back up; the longer
   the whole team keeps them all up, the bigger the team count (top centre) grows, with a cheer at 10, 25 and 50.

   It plays its own song (0080) and follows it: the round is as long as the song (90 s, a short round, 0079) and every stage and surprise lands
   on one of the song's sections (their start times come from the song's plan, docs/songs/keep-it-up.plan.json, through audio/songs/data.js).
   The sections: 0 hook, 1 tap, 2 giant ball, 3 hook again, 4 breezy, 5 build, 6 final hook and ending.

   ONE SHARED BALL FOR EVERYONE, AND NO RULES ABOUT WHO MAY HIT (the owner, 2026-12-01): anyone can bat any ball, whenever, as often as they can
   reach it - there are no balls of your own and no locks. What looks after the quieter players is only gentle and invisible:
     - a ball drifts gently toward whoever has gone longest without a hit, and a bat is aimed a little toward them;
     - the rain's balls come down over the players in turn;
     - a bat sends the ball up only as high as the shortest player here can reach, and a ball that lands bounces back up to where they can meet it;
       a ball a tall player meets higher than that is only tapped on (TAP), so it floats down to the others instead of being juggled up out of their reach;
     - a bat is aimed at whoever has had the fewest hits lately, and a smaller player's hand meets a ball from a little further away (FAIR SHARES);
     - one touch is one hit: a hand passing through a ball counts once (the ball is deaf to hands for COOL seconds after a bat).
   Played alone it is the same game; the extra balls just come a little slower.

   It moves to the song's beat as Pop Party does (audio/beat.js; the game's clock is the song's): new balls arrive on a beat, the scenery bobs on it,
   balls in the air squash a hair, small confetti on the last section's downbeats, the end celebration on the song's last big hit. None of it changes
   what counts, and with the system's reduced-motion setting on none of it happens.

   Nothing to lose: a ball that lands bounces back up (never lost) and the count starts again gently. The best run is the round's best.
   Nothing ever takes a point away. */
import {
  color, alpha, SUN_EYES, sunPainted, Juice, tuned, clearOf, HINT_SECS, slot, gridOf, reaches, pose, PLAYER_COLORS, MAX_PLAYERS, MomentSlot,
  sfx, SONG_DATA, beatAt, pulseOf, SOFT, Avatars, createFx, landSquash, sprite, clamp} from '../../../kit/index.js';
import { drawCount, countBottomB, countWidthB, POP_MAX } from './count-looks.js';
import { beachScene, seaGlints, sunPose, bakedBall, ballShadow, seagull, crab, dolphin } from './beach.js';
import { cover } from './cover.js';

/* The song's sections give the round its times: the game's clock is the master, the song follows it. */
const SONG = SONG_DATA['keep-it-up'];
const at = (section) => SONG.sections[section].t0;
export const ROUND = SONG.secs;
/* The song's beat grid (bpm and first beat, measured from the master; audio/beat.js is the clock): the screen dances to it. With the system's
   reduced-motion setting on none of it happens and the game is as it was. */
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
/* when the end celebration lands: on the song's last big hit (with the beat off, at the old time: the last 2 s) */
export const CELEBRATE = SONG.lastHit;
/* The four stages (the song's sections 0, 2, 4 and 6): more balls, the giant ball, breezy, ball rain. */
export const STAGES = [0, at(2), at(4), at(6)];
export const FINALE = at(6);

/* in screen heights and seconds (COOL: one touch is one hit: after a bat the ball does not feel hands for this long, so a hand moving through it counts once, not every frame) */
export const GRAV = 0.5, BALL_R = 0.065, REACH = 0.075, GROUND = 0.94, LIFT = 0.62, MAX_SIDE = 0.45, COOL = 0.25;
export const MILESTONES = [10, 25, 50];
/* the learning stage: a second ball joins at BALL_EVERY in a row, a third at twice that (a little later alone), up to MAX_BALLS in this stage */
export const BALL_EVERY = 10, MAX_BALLS = 3, ALONE_SLOWER = 1.3;
/* how big each kind of ball is (times the ball-size slider), and how floaty (times gravity) */
export const SIZE = { big: 1.6, giant: 3.1, small: 0.85 };
export const FLOAT = { big: 1, giant: 0.3, small: 0.6 };
/* a bat sends a ball up no faster than RALLY with two or more here (no faster than LIFT alone), and no slower than LIFT_MIN */
export const LIFT_MIN = 0.25, RALLY = 0.45;
/* the drift toward the player who has gone longest without a hit: it starts after IDLE_FROM seconds, grows over IDLE_RAMP more, and is DRIFT_ACC (screen widths a second, a second) at most */
export const IDLE_FROM = 3, IDLE_RAMP = 5, DRIFT_ACC = 0.3, AIM = 0.85;
/* FAIR SHARES (playtest 2026-12-11: grown-ups had about 5 hits to a child's 1, and a child could wait 30-40 s for a touch; mostly because a grown-up
   could keep batting a ball up above the children's reach, which TAP below stops). Still no locks:
   - SMALL_REACH: a smaller player's hand meets a ball from further away, up to this many times REACH for the smallest next to the biggest
     (measured from each body's own arm, so it is about size in the picture, not age);
   - a bat is aimed at whoever has had the FEWEST hits lately (hits fade over SHARE_TAU seconds), as soon as the batter has had more than them
     (not only after they have waited IDLE_FROM seconds); SHARE_AIM is how strongly, full once the batter is SHARE_GAP hits ahead. */
export const SMALL_REACH = 1.6, SHARE_TAU = 8, SHARE_AIM = 0.95, SHARE_GAP = 2;
/* the upward speed of a ball met above the shortest player's reach (screen heights a second): a tap, so it comes down to them */
export const TAP = 0.08;
/* balls stay within this far (screen widths) of the players: a small child never has to chase one out of the picture */
export const SPREAD = 0.3, MIN_SPAN = 0.36;
/* the breeze (the stage from 0:52): the sideways push (screen widths a second, a second) and how long one gust lasts (s) */
export const BREEZE = { acc: 0.14, gust: 9 };
/* the ball rain: how many small balls, and how often one comes */
export const RAIN_N = 12, RAIN_GAP = 0.75;
/* the banners: one at a time; a new one waits until the one up has been read for SAY_MIN seconds, then replaces it (the latest wins) */
export const SAY_MIN = 1.6;
/* the count (look B, the bare giant number, top centre; owner 2026-12-02): how long its bounce takes (s) for an ordinary count-up and for a milestone (with the sparkles),
   the gap (a share of a grid cell) between it and the banner under it, and how fast the ceiling follows a banner arriving or going (screen heights a second) */
export const POP_SECS = 0.32, POP_BIG_SECS = 0.9, BANNER_GAP = 0.04, CEIL_EASE = 0.4;
/* the beat: how much a ball in the air squashes on it (a share of its size, a bar's first beat full), and the little confetti on the last section's downbeats */
export const SQUASH = 0.035;
/* a bat (drawing only): how flat the ball squashes against the hand (landSquash's power), how long the ring in the batter's colour flies out (s), and how
   long the ball's own feel lasts (s) */
export const HIT_FEEL = { squash: 0.9, ring: 0.3, life: 0.5 };
/* the breezy stage's second ball joins this long after the stage starts (alone: later) */
export const SECOND_AFTER = 3, SECOND_ALONE = 8;

export default {
  id: 'keep-it-up', moods: ['team'], unit: 'bounces', name: 'Keep It Up', stars: 1, accent: color('touch.skyBlue'),
  theme: 'summer',   /* its theme (toolbox/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  secs: ROUND, moves: ['bat', 'reach'],
  cover,
  create(n){ return new KeepItUp(n); },
  /* the pacing checker's timeline of this round (src/games/pacing.js; `node tools/pacing-check.mjs keep-it-up`), made from the same schedule the game runs */
  timeline(){ return timeline(); }
};

/* ----------------------------------------------------------------------------------------------------------------------------------------
   THE SCHEDULE (0079, 0070, 0080). Every surprise has its time, so no stretch is ever more than 15 s without one; the times are the song's
   sections. This one list is the single source of truth: the game runs from it, and `timeline()` (for the pacing checker) is made from it too.
     0:00  the hook: one big ball to learn on (a second joins at 10 in a row, a third at 20)
     0:14  "tap": a seagull glides across the sky
     0:26  "giant ball", STAGE 2, TWIST: a huge, slow, floaty ball arrives; everyone bats it together
     0:38  "hook again": a crab pops out of the sand and waves
     0:52  "breezy", STAGE 3, TWIST: a gentle breeze starts and blows the sun's hat off
     1:04  "build": a dolphin jumps in the sea
     1:18  "final hook", STAGE 4 (finale), TWIST: it rains beach balls, with confetti
     1:28  the celebration: the sun winks, confetti
   -------------------------------------------------------------------------------------------------------------------------------------- */
export const SCHEDULE = [
  { at: at(1), kind: 'seagull' },
  { at: at(2), kind: 'giant', twist: true },
  { at: at(3), kind: 'crab' },
  { at: at(4), kind: 'breeze', twist: true },
  { at: at(5), kind: 'dolphin' },
  { at: at(6), kind: 'rain', twist: true },
  { at: ROUND - 2, kind: 'wink' }
];
/* The beach's visitors (the owner, 2026-12-21: "a little boring"): each animal comes by once in every stage, and a seagull in the ball rain,
   none near a twist. The schedule's seagull, crab and dolphin are three of them. dir: which way each one goes (they take turns). */
export const VISIT_SECS = { seagull: 8, crab: 6.5, dolphin: 2.6 };
export const VISITS = [[8, 'dolphin'], [at(1), 'seagull'], [20, 'crab'], [32, 'dolphin'], [at(3), 'crab'], [45, 'seagull'], [58, 'crab'], [at(5), 'dolphin'], [70, 'seagull'], [82, 'seagull']]
  .map(([t, kind], i, all) => ({ t, kind, dir: all.slice(0, i).filter(v => v[1] === kind).length % 2 ? -1 : 1 }));
/* The places of the round: the three stages of 26 s and the ball rain for the last 12 s. */
export const ZONES = [
  { id: 'more-balls', t0: 0, t1: at(2), kind: 'zone', energy: 'warm' },
  { id: 'giant-ball', t0: at(2), t1: at(4), kind: 'zone', energy: 'build' },
  { id: 'breezy', t0: at(4), t1: FINALE, kind: 'zone', energy: 'peak' },
  { id: 'ball-rain', t0: FINALE, t1: ROUND, kind: 'finale', energy: 'finale' }
];
/* The beat: something asks for a bat every BEAT.every seconds from BEAT.first (the balls in the air are the main move itself and are not
   scheduled): a ball comes down into reach, and its "hit me" ring and shadow show BEAT.lead seconds before (that is the cue: there is no spoken cue, 0080). */
export const BEAT = { first: 16, every: 4, lead: 2 };
export const BEATS = [];
for (let t = BEAT.first; t <= ROUND - 2; t += BEAT.every) BEATS.push(t);
/* The banners (text only, no spoken lines): the first words and the ending. The giant ball and the rain come with no caption
   (owner, 2026-12-08: fewer words on screen; they speak for themselves). A new ball joining is a big moment (0092, "A second ball!", with its
   own sound). Hints, in the small bubble: "Keep it up!", "N in a row! Wow!" and "Hooray!". */
export const WORDS = [
  { at: 0, text: 'Keep it up!' },
  { at: ROUND - 2, text: 'Hooray!' }
];

/* The pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079), made from the schedule above. Batting IS the main move,
   so the balls in the air are not listed; each beat is an ASK of that move (kind 'action', its cue 2 s ahead). Every scheduled surprise is a
   'surprise'. The finale zone runs to the end: that is the celebration. */
export function timeline(){
  const moments = [], cues = [];
  for (const t of BEATS){ moments.push({ t, move: 'bat', kind: 'action' }); cues.push({ t: t - BEAT.lead, move: 'bat' }); }
  for (const s of SCHEDULE) moments.push({ t: s.at, move: s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'bat', extra: [] }, cues };
}

const TAU = Math.PI * 2;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const stageOf = (t) => t >= STAGES[3] ? 3 : t >= STAGES[2] ? 2 : t >= STAGES[1] ? 1 : 0;

class KeepItUp {
  constructor(players){
    this.k = tuned('keep-it-up');           /* (the owner's tuning sliders, Settings > Tuning: read once a round; the defaults are the numbers this file always had) */
    this.players = players;
    this.rand = rng(11);
    this.score = Array.from({ length: MAX_PLAYERS }, () => 0);     /* hits, per player */
    this.lastHit = Array.from({ length: MAX_PLAYERS }, () => -99); /* when each player last hit a ball */
    this.recent = Array.from({ length: MAX_PLAYERS }, () => 0);    /* each player's hits lately (each fades over SHARE_TAU seconds) */
    this.since = Array.from({ length: MAX_PLAYERS }, () => null);  /* when each player was first seen */
    this.reach = reaches(MAX_PLAYERS);
    this.nid = 0;
    this.balls = [this._ball('big', 0.5, 0.4)];
    /* the beat: `bt` is what the drawing reads (all zero with the beat off); new balls that are ready wait in `waiting` for the next beat */
    this.beatOn = !reducedMotion();
    this.bt = { on: false, n: 0, pulse: 0, accent: 0 };
    this.waiting = []; this.lastBeat = beatAt(0, SONG).beat; this.onBeat = false; this.celebrated = null; this.pendingSay = null;
    this.streak = 0; this.best = 0; this.hits = 0;
    this.popT = 99; this.popBig = false;      /* seconds since the count last went up, and whether that was a milestone */
    this.banLow = 0; this.dims = null;         /* how low the banner under the count reaches now (a share of the height, eased), and the picture's size from the last step */
    this.stage = 0; this.extra = 0; this.stageT = 0; this.secondDone = false;
    this.rainN = 0; this.fired = new Set();
    this.t = 0; this.over = false;
    this.wind = 0;
    this.say = { icon: 'volleyball', text: WORDS[0].text, t: 0 };
    this.j = new Juice(); this.moment = new MomentSlot();
    this.fx = null;
    this.avatars = new Avatars();
    this.crabX = {};            /* (each crab's place, by its visit) */
  }

  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _present(){ const out = []; for (let i = 0; i < this.players; i++) if (this._here(i)) out.push(i); return out; }

  /* the part of the picture the balls stay in: around the players, as far as SPREAD from the outermost - never out of anyone's reach or the picture */
  _span(here){
    let lo = 1, hi = 0;
    for (const i of here){ const x = this.reach[i].x; lo = Math.min(lo, x); hi = Math.max(hi, x); }
    if (hi < lo) return [0.1, 0.9];
    lo = Math.max(0.06, lo - SPREAD); hi = Math.min(0.94, hi + SPREAD);
    if (hi - lo < MIN_SPAN){ const m = (lo + hi) / 2; lo = clamp(m - MIN_SPAN / 2, 0.05, 0.95 - MIN_SPAN); hi = lo + MIN_SPAN; }
    return [lo, hi];
  }
  /* the height a bat sends a ball up to: the top of the SHORTEST present player's reach, so the ball is always where they can meet it */
  _apex(here){
    let top = null;
    for (const i of here) if (this.reach[i].ready) top = top == null ? this.reach[i].top : Math.max(top, this.reach[i].top);
    return clamp(top == null ? 0.42 : top, 0.2, 0.62);
  }
  /* in the ball rain each ball peaks a little lower than the one before (four heights, a hand's width or so apart), so a dozen of them never pile at one height */
  _stag(b){ return b.kind === 'small' ? (b.id % 4) * 0.04 : 0; }
  _apexOf(b, here){ return this._apex(here) + (b.r - this.k.ball) * 0.8 + this._stag(b); }
  _ceil(b, W, H){
    let low = Math.max(0.1, clearOf(W, H, b.x)) + (b.r - this.k.ball) + 0.02;
    /* never behind the count (at its biggest bounce) or the banner under it: the ball's top stays a hair below them */
    const dx = Math.abs(b.x - 0.5) * W, k = this.beatOn ? POP_MAX : 1, digits = Math.max(2, String(this.streak).length);
    if (dx < countWidthB(H, digits, k) / 2 + b.r * H) low = Math.max(low, this._countLow(H) + b.r + 0.012);
    if (this.banLow > 0 && dx < 3 * gridOf(W, H).C + b.r * H) low = Math.max(low, this.banLow + b.r + 0.012);
    return low;
  }
  /* the lowest the count ever reaches (a share of the height; at its biggest bounce unless the beat is off), and where the banner under it sits (centre and bottom, pixels) */
  _countLow(H){ return countBottomB(H, this.beatOn ? POP_MAX : 1, false) / H; }
  _banner(W, H){ const C = gridOf(W, H).C, h = C * 0.86, cy = this._countLow(H) * H + C * BANNER_GAP + h / 2; return { cy, bottom: cy + h / 2, h }; }
  /* is a banner up (they stay HINT_SECS; the round's first words arrive big and dock first)? */
  _bannerUp(){ return !!this.say.text && this.say.t < HINT_SECS + (this.say.text === WORDS[0].text ? 2.7 : 0.1); }
  _floor(b){ return GROUND - b.r; }

  _ball(kind, x, y){
    const r = this.k.ball * SIZE[kind];
    return { id: this.nid++, kind, x, y, vx: 0, vy: 0, r, gr: this.k.grav * FLOAT[kind], rot: 0, spin: 0, cool: 0, show: 0, fade: 0, arrive: 0, gone: false };
  }
  /* where a new ball starts: the place across the balls' part of the picture furthest from the balls already there */
  _freeSpot(here){
    const [lo, hi] = this._span(here);
    let best = (lo + hi) / 2, far = -1;
    for (let x = lo + 0.03; x <= hi - 0.03; x += 0.04){ let d = 1; for (const b of this._pool()) d = Math.min(d, Math.abs(b.x - x)); if (d > far){ far = d; best = x; } }
    return best;
  }
  _live(){ return this.balls.filter(b => !b.gone && !b.fade); }
  /* the balls in play and the ones waiting for their beat: what counts when the stage asks "how many balls are there?" */
  _pool(){ return this.waiting.length ? [...this._live(), ...this.waiting] : this._live(); }

  step(dt, W, H){
    this.t += dt; this.say.t += dt; this.stageT += dt; this.popT += dt; this.dims = { W, H };
    { const want = this._bannerUp() ? this._banner(W, H).bottom / H : 0, lo = this._countLow(H);   /* (the ceiling under the banner eases, so a ball is pressed down, not snapped) */
      if (want > 0 && this.banLow < lo) this.banLow = lo;
      this.banLow = want > this.banLow ? Math.min(want, this.banLow + CEIL_EASE * dt) : Math.max(want, this.banLow - CEIL_EASE * dt); if (this.banLow < 0.001) this.banLow = 0; }
    this.j.step(dt); this.moment.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 5 });
    this.fx.step(dt);
    this.onBeat = false;
    if (this.beatOn) this._onBeat(W, H);
    if (this.pendingSay && this.say.t >= SAY_MIN){ this.say = { icon: 'volleyball', text: this.pendingSay, t: 0 }; this.pendingSay = null; }
    if (this.t >= ROUND) this.over = true;
    const aspect = W / H;
    const here = this._present(), nHere = here.length;
    for (const i of here) if (this.since[i] == null) this.since[i] = this.t;

    /* hands: any hand that's moving, or one the ball falls onto */
    const hands = [];
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p || !p.present) continue;
      this.reach[i].step(dt, p, pose.mouse.active);
      for (const h of pose.mouse.active ? [p.hands.right] : [p.hands.left, p.hands.right]) if (h) hands.push([i, h]);
    }

    this._events(here, W, H);
    this._population(here, nHere);
    this._release();                                      /* (after this step's new balls are made, so they go too) */
    const [lo, hi] = this._span(here);
    const apex = this._apex(here);

    /* who has gone longest without a hit (with two or more here): the balls drift toward them */
    let quiet = -1, qIdle = 0;
    if (nHere >= 2) for (const i of here){ const idle = this.t - Math.max(this.lastHit[i], this.since[i] ?? this.t); if (idle > qIdle){ qIdle = idle; quiet = i; } }
    const pull = quiet >= 0 ? DRIFT_ACC * clamp((qIdle - IDLE_FROM) / IDLE_RAMP, 0, 1) : 0;
    /* fair shares: each player's recent hits fade; whoever has had the fewest lately is who the next bat is aimed at. A smaller player's hand
       reaches a little further (its own arm against the biggest arm here). */
    const fade = Math.exp(-dt / SHARE_TAU);
    for (let i = 0; i < MAX_PLAYERS; i++) this.recent[i] *= fade;
    const due = this._due(here);
    let bigArm = 0;
    for (const i of here) if (this.reach[i].ready) bigArm = Math.max(bigArm, this.reach[i].arm);
    const grab = (i) => { const r = this.reach[i]; return bigArm > 0 && r.ready && r.arm > 0 ? REACH * clamp(1 + (bigArm / r.arm - 1) * (SMALL_REACH - 1) / 0.8, 1, SMALL_REACH) : REACH; };
    /* the breeze: a gentle push that turns round every gust, blowing left first (the sun's hat goes that way) */
    const into = this.t - STAGES[2];
    const gust = into >= 0 && this.t < STAGES[3] ? -BREEZE.acc * Math.sin(TAU * into / BREEZE.gust) * Math.min(1, into / 2) * Math.min(1, (STAGES[3] - this.t) / 1.5) : 0;
    this.wind += (gust - this.wind) * Math.min(1, dt * 3);

    for (const b of this.balls){
      b.cool = Math.max(0, b.cool - dt);
      if (b.hitT != null){ b.hitT += dt; if (b.hitT > HIT_FEEL.life) b.hitT = null; }
      b.show = Math.min(1, b.show + dt * 2.5);
      /* (done with: it floats away up out of the picture) */
      if (b.fade > 0){ b.vy = Math.max(-1.1, Math.min(b.vy, 0) - 1.1 * dt); b.vx *= Math.pow(0.5, dt); b.y += b.vy * dt; b.x += b.vx * dt; if (b.y < -b.r * 1.3) b.gone = true; continue; }

      let ax = 0;
      if (this.wind) ax += this.wind * (this.wind > 0 ? clamp((hi - b.x) / 0.12, 0, 1) : clamp((b.x - lo) / 0.12, 0, 1));
      if (quiet >= 0 && pull > 0){ const dx = this.reach[quiet].x - b.x; ax += pull * Math.sign(dx) * Math.min(1, Math.abs(dx) * 3); }
      /* the balls keep a little room from each other (a gentle sideways nudge apart; more in the ball rain), so they never pile into one lump */
      for (const o of this.balls){
        if (o === b || o.fade || o.gone || o.show < 0.6) continue;
        const dx = (b.x - o.x) * aspect, dy = b.y - o.y, d = Math.hypot(dx, dy), want = (b.r + o.r) * (this.stage === 3 ? 1.7 : 1.25);
        if (d < want) ax += (dx >= 0 ? 1 : -1) * 1.6 * (1 - d / want);
      }
      b.vx += ax * dt; b.vx *= Math.pow(0.6, dt);
      b.vy += b.gr * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.spin * dt; b.spin *= Math.pow(0.5, dt);
      /* the walls: the edges of the part of the picture the players are in */
      if (b.x < lo){ b.x = Math.max(b.x, lo - 0.03); b.vx = Math.abs(b.vx) * 0.7; b.x += (lo - b.x) * Math.min(1, dt * 6); }
      if (b.x > hi){ b.x = Math.min(b.x, hi + 0.03); b.vx = -Math.abs(b.vx) * 0.7; b.x -= (b.x - hi) * Math.min(1, dt * 6); }
      /* the ball never goes up behind the clock, the words or the scores: there its ceiling is just under them (a ball coming in from above is let in) */
      const ceil = this._ceil(b, W, H);
      if (b.arrive > 0){ if (b.y >= ceil) b.arrive = 0; }
      else if (b.y < ceil){ b.y = ceil; b.vy = Math.abs(b.vy) * 0.3; }
      if (b.cool <= 0 && b.show >= 0.6 && b.arrive <= 0){
        for (const [i, h] of hands){
          const dx = (b.x - h.x) * aspect, dy = b.y - h.y;
          if (Math.hypot(dx, dy) > b.r + (nHere >= 2 ? grab(i) : REACH)) continue;
          if (!(h.speed > 0.15 || b.vy > 0.2)) continue;
          this._hit(b, i, h, here, quiet, due, W, H);
          break;
        }
      }
      /* the ground: a soft bounce back up to where the shortest player can meet it; the count starts again */
      const fl = this._floor(b);
      if (b.y > fl){
        b.y = fl; b.vy = -this._bounce(b, apex); b.vx = clamp(b.vx * 0.5 + ((lo + hi) / 2 - b.x) * 0.4, -MAX_SIDE, MAX_SIDE); b.spin = (this.rand() - 0.5) * 6;
        if (this.stage < 3) this._drop(b, W, H);
      }
    }
    if (this.balls.some(x => x.gone)) this.balls = this.balls.filter(x => !x.gone);
    /* where a hand can bat a ball (only the drawing leans toward it: a hit is still worked out from the hand) */
    this.avatars.targets(this.balls.filter(b => !b.fade).map(b => ({ x: b.x, y: b.y, r: b.r })));
    this.avatars.step(dt, this.players);
  }
  /* "Finished!": nothing scores now, but the world stays alive */
  holdStep(dt){ this.t += dt; this.j.step(dt); this.fx && this.fx.step(dt); }

  /* how fast a ball goes up from the ground: to where the shortest player here can meet it (never feeble) */
  _bounce(b, apex){
    const to = apex + (b.r - this.k.ball) * 0.8 + this._stag(b), rise = Math.max(0.3, this._floor(b) - to);
    return Math.min(0.95, Math.sqrt(2 * b.gr * rise));
  }

  /* a banner: one at a time. A new one replaces the one up once that has been up SAY_MIN seconds (the latest of any that wait wins), so two are never
     on screen together and none flickers past unread. */
  _say(text){
    if (this.say.t >= SAY_MIN){ this.say = { icon: 'volleyball', text, t: 0 }; this.pendingSay = null; }
    else this.pendingSay = text;
  }

  /* what happens at each time on the schedule: the banners, the surprises' sounds, the stages' balls */
  _events(here, W, H){
    for (let n = 0; n < WORDS.length; n++){
      if (this.t >= WORDS[n].at && !this.fired.has('w' + n)){ this.fired.add('w' + n); if (n){ if (WORDS[n].moment) this.moment.say(WORDS[n].text); else this._say(WORDS[n].text); } }
    }
    for (let n = 0; n < SCHEDULE.length; n++){
      const s = SCHEDULE[n];
      if (this.t < s.at || this.fired.has('s' + n)) continue;
      this.fired.add('s' + n);
      if (s.kind === 'breeze') sfx.whoosh?.();
      else if (s.kind === 'rain'){ for (const x of [0.2, 0.8]) this.fx.confetti(W * x, H * 0.02, 18, 0.5); sfx.tada?.(2); }
      else if (s.kind === 'wink' && !this.beatOn) this._celebrate(W, H);     /* (with the beat on it lands on the song's last big hit instead: _onBeat) */
    }
    /* the visitors' sounds; a crab comes up on the side away from the players, clear of the umbrella's things and the sandcastle (where: crabX), a dolphin squeaks at the top of its jump */
    VISITS.forEach((v, n) => {
      if (this.t < v.t || this.fired.has('v' + n)) return;
      this.fired.add('v' + n);
      if (v.kind === 'seagull') sfx.chirp?.(2);
      else if (v.kind === 'dolphin') sfx.splash?.();
      else { const m = here.length ? here.reduce((a, i) => a + this.reach[i].x, 0) / here.length : 0.5; this.crabX[n] = m < 0.5 ? 0.7 : 0.4; sfx.plop?.(); }
    });
    VISITS.forEach((v, n) => { if (v.kind === 'dolphin' && this.t >= v.t + 1.2 && !this.fired.has('q' + n)){ this.fired.add('q' + n); sfx.squeak?.(); } });
  }

  /* the end celebration: confetti and a cheer (no shake of the picture: the owner, 2026-12-21); the sun winks from now on (this.celebrated is when) */
  _celebrate(W, H){
    if (this.celebrated != null) return;
    this.celebrated = this.t;
    for (const [x, y] of [[0.22, 0.4], [0.5, 0.3], [0.78, 0.4]]) this.fx.confetti(W * x, H * y, 50, 1.4);
    sfx.hooray?.();
  }

  /* The beat's own work, once a step: the numbers the drawing reads, the little confetti on the last section's downbeats, and the end celebration on
     the song's last big hit. (A beat falls in this step when the beat count went up: this.onBeat, which lets the waiting balls come in.) */
  _onBeat(W, H){
    const bs = beatAt(this.t, SONG), bt = this.bt, p = pulseOf(bs.phase);
    bt.on = true; bt.n = bs.n; bt.pulse = p; bt.accent = p * (bs.downbeat ? 1 : SOFT);
    if (bs.beat > this.lastBeat){
      this.lastBeat = bs.beat; this.onBeat = true;
      /* a few bits from each bottom corner on a bar's first beat, from the last section on (the count and the words are up top and bottom right in the shell's boxes, which draw over it) */
      if (bs.downbeat && this.t >= FINALE && this.t < CELEBRATE - 0.5){ this.fx.confetti(W * 0.04, H * 0.97, 7, 0.55); this.fx.confetti(W * 0.96, H * 0.97, 7, 0.55); }
    }
    if (this.celebrated == null && this.t >= CELEBRATE) this._celebrate(W, H);
  }

  /* a new ball is ready. With the beat on it waits for the next beat of the song (at most one beat, half a second) and comes in then; its place in
     the schedule is unchanged (it counts as in play from the moment it is made, so the stage holds no more balls than before). */
  _enter(b){
    if (!this.beatOn){ this._let(b); return; }
    b.wanted = this.t; this.waiting.push(b);
  }
  /* a beat fell in this step: the balls that were waiting come in now (called after this step's new ones are made, so they go too) */
  _release(){
    if (!this.onBeat || !this.waiting.length) return;
    this._flush();
  }
  _flush(){ const w = this.waiting; this.waiting = []; for (const b of w) this._let(b); }
  _let(b){
    if (b.wanted !== undefined) b.born = this.t;          /* (when it came in, for a ball that waited for its beat) */
    this.balls.push(b);
    if (b.cheer){ this.moment.say(b.cheer, { warn: false }); b.cheer = null; }          /* (its own sound plays: b.tada) */
    if (b.tada) sfx.tada?.(b.tada); if (b.boing) sfx.boing?.(b.boing);
  }

  /* the balls of each stage: more balls (1 to 3), the giant ball with one small one, the breeze with two, the ball rain */
  _population(here, nHere){
    const st = stageOf(this.t);
    if (st !== this.stage){
      this.stage = st; this.stageT = 0; this.secondDone = false;
      this._flush();                                       /* (a ball still waiting for its beat comes in now, so the stage's clean-up sees it) */
      const live = this._live();
      if (st === 1){
        /* the giant ball floats in from above; of the others one stays (to practise on) and the rest float away */
        live.slice(1).forEach(b => { b.fade = 0.001; });
        const g = this._ball('giant', this._freeSpot(here), -0.3); g.vy = 0.12; g.arrive = 3; g.show = 1; g.boing = 2; this._enter(g);
      } else if (st === 2){
        live.filter(b => b.kind === 'giant').forEach(b => { b.fade = 0.001; });
        this.extra = 0;
      } else if (st === 3){
        live.forEach(b => { b.fade = 0.001; });
        this.rainN = 0;
      }
    }
    if (this.stage === 0){
      /* the second ball joins at BALL_EVERY in a row, the third at twice that; alone, a little later */
      const slow = nHere <= 1 ? ALONE_SLOWER : 1;
      const th = [Math.round(this.k.every * slow), Math.round(this.k.every * 2 * slow)];
      if (this.extra < MAX_BALLS - 1 && this.streak >= th[this.extra] && this._pool().length < MAX_BALLS) this._add(here);
    } else if (this.stage === 2){
      /* a second ball (and a third for three or more) joins a little after the breeze starts */
      const after = nHere <= 1 ? SECOND_ALONE : SECOND_AFTER;
      const want = 1 + (this.stageT >= after ? 1 : 0) + (nHere >= 3 && this.stageT >= after * 2 ? 1 : 0);
      if (this._pool().filter(b => b.kind === 'big').length < want) this._add(here);
    } else if (this.stage === 3){
      /* the rain: a small ball every RAIN_GAP seconds, spread across the players' part of the picture, each coming in from above */
      while (this.rainN < RAIN_N && this.stageT >= this.rainN * RAIN_GAP){
        /* each ball comes down over a player, taking them in turn (whoever has had the fewest hits first), so the rain is shared out */
        const [lo, hi] = this._span(here), u = (this.rainN * 0.382 + 0.1) % 1;
        let x = lo + (hi - lo) * u;
        if (here.length){
          const order = here.slice().sort((a, b) => this.score[a] - this.score[b] || a - b), who = order[this.rainN % order.length];
          /* over that player, give or take a hand's width: the spot there with the most room from the other balls (so the rain does not bunch) */
          const mid = this.reach[who].x; let far = -1;
          for (const off of [0, -0.05, 0.05, -0.1, 0.1]){
            const cx = clamp(mid + off, lo, hi); let d = 1;
            for (const o of this._pool()) d = Math.min(d, Math.abs(o.x - cx));
            if (d > far + 0.01){ far = d; x = cx; }
          }
        }
        const b = this._ball('small', x, -0.08);
        b.r *= [0.9, 1, 1.1][this.rainN % 3]; b.vy = 0.1; b.arrive = 2; b.show = 1; b.vx = 0;
        this._enter(b); this.rainN++;
      }
    }
  }
  _add(here){
    const b = this._ball('big', this._freeSpot(here), 0.34);
    if (this.stage === 0){
      this.extra++;
      b.cheer = this.extra === 1 ? 'A second ball!' : 'A third ball!'; b.tada = this.extra + 1;     /* (said and sounded as it comes in) */
    }
    this._enter(b);
  }

  _next(){ return MILESTONES.find(m => m > this.streak) || (Math.floor(this.streak / 25) + 1) * 25; }

  /* who the next bat is aimed at (two or more here): the player with the fewest hits lately (on a tie, whoever has waited longest) */
  _due(here){
    if (here.length < 2) return -1;
    let due = -1, low = 1e9, idle = -1;
    for (const i of here){
      const w = this.t - Math.max(this.lastHit[i], this.since[i] ?? this.t);
      if (this.recent[i] < low - 0.05 || (Math.abs(this.recent[i] - low) <= 0.05 && w > idle)){ due = i; low = this.recent[i]; idle = w; }
    }
    return due;
  }

  _hit(b, who, h, here, quiet, due, W, H){
    b.cool = COOL; b.hitT = 0; b.hitWho = who;      /* (drawing only: the ball's squash and the ring where it was hit, HIT_FEEL) */
    this.avatars.hit(b.x, b.y, who);
    /* up to the top of the shortest player's reach, no faster than RALLY with company (LIFT alone): the ball is always where they can meet it */
    const cap = here.length >= 2 ? RALLY : LIFT, to = this._apexOf(b, here);
    const v = Math.sqrt(2 * b.gr * Math.max(0, b.y - Math.max(to, this._ceil(b, W, H) + 0.02)));
    /* a ball met ABOVE where the shortest player can reach (a tall player batting it high) is only tapped on, so it floats down to them
       instead of being kept up out of their reach (playtest 2026-12-11: grown-ups juggled it up there for half a minute) */
    const floor = here.length >= 2 && b.y < to - 0.02 ? TAP : Math.min(LIFT_MIN, Math.sqrt(2 * b.gr * 0.3));
    b.vy = -clamp(v, floor, cap);
    /* a little toward where the hand was going, and toward whoever has been waiting longest (more the longer they have waited) */
    let aim = quiet >= 0 ? AIM * clamp((this.t - Math.max(this.lastHit[quiet], this.since[quiet] ?? this.t) - 1) / IDLE_RAMP, 0, 1) : 0;
    /* fair shares: a batter who has had more hits lately than the player due sends it their way (the more ahead, the surer) */
    if (due >= 0 && due !== who){
      const share = SHARE_AIM * clamp((this.recent[who] - this.recent[due]) / SHARE_GAP, 0, 1);
      if (share > aim){ aim = share; quiet = due; }
    }
    let vx = b.vx * 0.3 + (h.vx || 0) * 0.5 * (b.kind === 'giant' ? 0.5 : 1);
    if (quiet >= 0 && quiet !== who){
      /* aimed at where the player who has waited longest stands: the sideways speed that carries it there by the time it is back down (the air slows it: 0.6 a second) */
      const flight = 2 * Math.abs(b.vy) / b.gr, goal = (this.reach[quiet].x - b.x) * 0.5108 / (1 - Math.exp(-0.5108 * flight));
      vx = vx * (1 - aim) + clamp(goal, -MAX_SIDE, MAX_SIDE) * aim;
    }
    b.vx = clamp(vx, -MAX_SIDE, MAX_SIDE);
    b.spin = b.vx * 8 + (this.rand() - 0.5) * 4;
    this.score[who]++; this.recent[who]++; this.hits++; this.streak++; this.lastHit[who] = this.t;
    if (this.streak > this.best) this.best = this.streak;
    this.j.burst(b.x * W, b.y * H, PLAYER_COLORS[who], 6, 0.6);
    sfx.pop?.(0.5 + Math.min(1, this.streak / 40) * 0.6);
    if (b.kind === 'giant') this.j.score(b.x * W, b.y * H, 1, { color: PLAYER_COLORS[who], level: 2 });      /* (the shared score pop-up, 0092) */
    const mile = MILESTONES.includes(this.streak) || (this.streak > 50 && this.streak % 25 === 0);
    this.popT = 0; this.popBig = mile;
    if (mile){
      this._say(`${this.streak} in a row! Wow!`);
      sfx.hooray?.();
      for (let k = 0; k < (this.stage === 3 ? 6 : 16); k++) this.j.burst(W * (0.2 + this.rand() * 0.6), H * (0.2 + this.rand() * 0.4), [color('thing.orange'), color('thing.teal'), color('ui.gold'), color('earth.snow')][k % 4], 4, 1);
    }
  }

  /* a ball touched the ground: it bounced back up (nothing is lost) and the count starts again, gently. In the ball rain the count carries on. */
  _drop(b, W, H){
    if (this.streak <= 0) return;
    this.streak = 0;
    this.fx?.dust(b.x * W, GROUND * H, Math.sign(b.vx) || 1, 'earth.sand', 8);
    if (/in a row/.test(this.say.text)) this.say.t = Math.max(this.say.t, HINT_SECS);      /* (the praise goes when its count does) */
    this.pendingSay = null;
    /* (no banner when the count starts again: owner, 2026-12-02) */
    sfx.whoosh?.();
  }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const t = this.t;
    const beat = this.beatOn ? this.bt : null;
    /* the finale's warmer sky, made ahead of time so there is no hitch when it turns: drawn once under this frame's own beach, on the same canvas (another
       canvas has another scale, and would bake the whole land again) */
    if (t > STAGES[3] - 14 && !this.warmed){ this.warmed = true; beachScene(c, W, H, { warm: 1, beat }); }
    beachScene(c, W, H, { warm: this.stage === 3 ? 1 : 0, beat });
    seaGlints(c, W, H, beat);
    this._sun(c, W, H);
    this._visitors(c, W, H);
    for (const b of this.balls){
      /* its shadow on the sand: smaller and fainter the higher it is */
      const hgt = clamp((this._floor(b) - b.y) / 0.8, 0, 1), k = ease(b.show) * (1 - clamp(b.fade, 0, 1));
      if (k > 0.01) ballShadow(c, b.x * W, (GROUND - 0.008) * H, b.r * H * k, hgt);
    }
    const here = this._present();
    for (const b of this.balls) this._drawBall(c, b, W, H, here);
    this.j.draw(c, H);
    this.fx && this.fx.draw(c);
    this._breeze(c, W, H);
    this.avatars.drawMitts(c, W, H, this.players);   /* hands only: no Cubo along the bottom (Dharmesh, 2026-12-14) */
    this._count(c, W, H);
  }

  /* the team count, big at the top centre, over everything the game has drawn (the shell's words go on top of it). It bounces on every count-up and bounces
     big with a ring of sparkles at a milestone; with reduced motion it does not move. Nothing is shown before the first hit and after a ball lands (nothing to lose). */
  _count(c, W, H){
    if (this.streak <= 0) return;
    const dur = this.popBig ? POP_BIG_SECS : POP_SECS, pop = this.beatOn && this.popT < dur ? this.popT / dur : 0;
    drawCount(c, W, H, 'b', this.streak, { pop, t: this.t, label: false, soft: !this.popBig });
  }

  /* one ball: grows in, fades out, and shows its "hit me" ring about 2 s before it comes down into reach */
  _drawBall(c, b, W, H, here){
    const k = ease(b.show) * (1 - clamp(b.fade, 0, 1));
    if (k < 0.01) return;
    const x = b.x * W, y = b.y * H, r = b.r * H;
    /* the cue: a soft white ring round a ball that is coming down to where it can be batted, and is there for somebody to bat */
    if (b.vy > 0 && b.fade <= 0 && b.arrive <= 0 && here.length > 0){
      const ty = here.length ? here.reduce((a, i) => a + this.reach[i].at(0.35), 0) / here.length : 0.55;
      if (b.y < ty){
        const eta = (-b.vy + Math.sqrt(b.vy * b.vy + 2 * b.gr * (ty - b.y))) / b.gr;
        if (eta <= 2){
          const a = 0.35 + 0.5 * (1 - eta / 2), pulse = 1.22 + 0.05 * Math.sin(this.t * 9);
          c.save(); c.strokeStyle = alpha('earth.snow', a); c.lineWidth = Math.max(3, H * 0.007); c.beginPath(); c.arc(x, y, r * pulse * k, 0, TAU); c.stroke(); c.restore();
        }
      }
    }
    c.save(); c.translate(x, y);
    if (k < 0.999){ c.scale(k, k); if (b.fade > 0) c.globalAlpha = 1 - b.fade; }
    /* on the beat a ball in the air squashes a hair (a little wider, a little shorter), a bar's first beat more */
    if (this.bt.on && b.arrive <= 0){ const sq = SQUASH * this.bt.accent; c.scale(1 + sq, 1 - sq); }
    /* a bat: the ball flattens against the hand and springs back round (landSquash: flattest at once, round by 0.5 s); none with reduced motion */
    if (b.hitT != null && this.beatOn){ const s = landSquash(b.hitT, b.kind === 'giant' ? HIT_FEEL.squash * 0.7 : HIT_FEEL.squash); c.scale(s.sx, s.sy); }
    bakedBall(c, 0, 0, r, b.id * 0.9, b.rot);
    c.restore();
    /* ...and a ring in the batter's colour flies out from it, fading */
    if (b.hitT != null && b.hitT < HIT_FEEL.ring){
      const u = b.hitT / HIT_FEEL.ring, e = 1 - (1 - u) * (1 - u);
      c.save(); c.globalAlpha = 0.85 * (1 - u); c.strokeStyle = PLAYER_COLORS[b.hitWho] || color('earth.snow');
      c.lineWidth = Math.max(2, H * 0.012 * (1 - u)); c.beginPath(); c.arc(x, y, r * k * (1.05 + 0.75 * e), 0, TAU); c.stroke(); c.restore();
    }
  }

  /* the sun (the shared sun asset, its own layer of the beach) wears a hat until the breeze takes it at 0:52, and winks at the celebration */
  _sun(c, W, H){
    const t = this.t, sp = sunPose(W, H, this.beatOn ? this.bt : null), sx = sp.x, sy = sp.y, R = sp.r;
    /* the hat and the wink move with the sun (it lifts and swells a little on the beat): drawn in its own frame, about its centre */
    c.save(); c.translate(sx, sy); c.scale(sp.k, sp.k); c.translate(-sx, -sy);
    if (t < STAGES[2]) hat(c, sx, sy - R * 0.9, R, 0.06);
    else if (t < STAGES[2] + 5){
      const u = (t - STAGES[2]) / 4.6;
      hat(c, sx - u * W * 1.0, sy - R * 0.9 - Math.sin(Math.min(1, u) * Math.PI) * H * 0.06 + u * H * 0.16, R, 0.06 - u * 9);
    }
    if (this.celebrated != null || t >= ROUND - 2){
      const ex = sx + SUN_EYES[0] * R, ey = sy - R * 0.15;
      /* (the eye is covered in the face's own colour: the painted sun's when the art is on) */
      c.fillStyle = color(sunPainted() ? 'sky.sunFace' : 'sky.sun'); c.beginPath(); c.arc(ex, ey, R * 0.16, 0, TAU); c.fill();
      c.strokeStyle = color('shade.ink'); c.lineWidth = R * 0.06; c.lineCap = 'round'; c.beginPath(); c.arc(ex, ey + R * 0.05, R * 0.09, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    }
    c.restore();
  }

  /* the visitors (VISITS): the seagull glides across the sky, the crab pops out of the sand and waves, the dolphin jumps in the sea strip */
  _visitors(c, W, H){
    VISITS.forEach((v, n) => {
      const s = this.t - v.t, u = s / VISIT_SECS[v.kind], d = v.dir;
      if (s < 0 || u > 1) return;
      if (v.kind === 'seagull') seagull(c, W * (0.5 + d * (1.2 * u - 0.6)), H * (0.28 + 0.025 * Math.sin(u * 9)), H * 0.2, 0.2 + 0.25 * Math.sin(this.t * 3), d);
      else if (v.kind === 'crab'){
        /* it digs itself up out of the sand, scuttles sideways a little (a hop on each step), waves and digs itself in again */
        const k = ease(s / 0.6) * (1 - ease((s - VISIT_SECS.crab + 0.7) / 0.7)), x = W * ((this.crabX[n] ?? 0.8) + d * 0.12 * (u - 0.5));
        if (k > 0.01){ c.save(); c.beginPath(); c.rect(x - H * 0.3, H * 0.5, H * 0.6, H * 0.425); c.clip(); crab(c, x, H * (0.9 + 0.2 * (1 - k) - 0.004 * Math.abs(Math.sin(s * 9))), H * 0.26, s * 7); c.restore(); }
      } else {
        /* (drawn going right, and mirrored about the middle for the other way) */
        const surf = H * 0.665, y = H * (0.8 - 0.33 * Math.sin(u * Math.PI)), lean = Math.atan2(-0.33 * Math.PI * Math.cos(u * Math.PI) * H, 0.32 * W);
        c.save(); if (d < 0){ c.translate(W, 0); c.scale(-1, 1); }
        c.save(); c.beginPath(); c.rect(0, 0, W, surf); c.clip();
        dolphin(c, W * (0.2 + 0.32 * u), y, H * 0.24, lean);
        c.restore();
        /* a splash of foam where it goes in and where it comes out */
        for (const [e, ux] of [[u < 0.3 ? u / 0.3 : -1, 0.2], [u > 0.7 ? (1 - u) / 0.3 : -1, 0.52]]) if (e >= 0){
          c.fillStyle = alpha('earth.snow', 0.8 * (1 - e));
          for (let k = 0; k < 4; k++){ c.beginPath(); c.ellipse(W * ux + (k - 1.5) * H * 0.04, surf - e * H * 0.03 * (1 + (k * 7 % 4)), H * (0.01 + 0.006 * (k * 3 % 4)), H * 0.012 + e * H * 0.02, 0, 0, TAU); c.fill(); }
        }
        c.restore();
      }
    });
  }

  /* the breeze: a few soft streaks blowing the way the wind goes */
  _breeze(c, W, H){
    if (Math.abs(this.wind) < 0.015) return;
    const dir = Math.sign(this.wind), a = clamp(Math.abs(this.wind) / BREEZE.acc * 1.4, 0, 1);
    c.save(); c.strokeStyle = alpha('earth.snow', 0.75 * a); c.lineWidth = Math.max(2, H * 0.004); c.lineCap = 'round';
    for (let k = 0; k < 5; k++){
      const y = H * (0.2 + k * 0.1), x = ((this.t * 0.3 * dir + k * 0.23) % 1 + 1) % 1 * W;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + dir * W * 0.08, y); c.stroke();
    }
    c.restore();
  }

  /* the library card of the kept beach ball (the old look, in touch colours): kept as it was so the Assets page stays in step */
  /* How to play (0091): the first move and words, shown on the start screen */
  howTo(){ return { move: 'reach', text: WORDS[0].text, icon: 'volleyball', quiet: true }; }
  needs(){ return this.over ? null : 'reach'; }
  /* the count is the game's own (_count), top centre in every stage, the ball rain too; hud() only places the banner under it */
  hud(){
    /* the banner sits just under the count (the shell's words take a `row`, in cells down from the top middle, 0162) */
    const d = this.dims, words = { ...this.say };
    if (d){ const C = gridOf(d.W, d.H).C, ws = slot(d.W, d.H, 'words'); words.row = (this._banner(d.W, d.H).cy - ws.cy) / C; }
    return { score: this.score, showLives: false, words, moment: this.moment.spec };
  }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !pose.players[i].present) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  /* (the shell shows no winner; this is the contract every game keeps) */
  /* one team (the playtest of every game, 2026-12-16): no winner and no per-player stands; the stand shows the team's best run */
  winner(){ return null; }
  teamTotal(){ return this.best; }
  /* the best run, for the bests the menu keeps - and what the results say, so the "New best!" is about the same thing */
  summary(n){ return this.best > 0 ? `${n > 1 ? 'Your best run together' : 'Your best run'}: ${this.best} in a row` : null; }
  value(){ return this.best; }
}

/* the sun's hat: a straw-pale coral dome and brim with a white band (scenery: no edge), centred on the top of the sun's head; r the sun's radius, `tilt` in radians */
export function hat(c, x, y, r, tilt){
  const w = Math.ceil(r * 3), h = Math.ceil(r * 1.6);
  const pic = sprite(`kiu|hat|${w}`, w, h, (g) => {
    g.fillStyle = color('beach.umbrella', 'shade'); g.beginPath(); g.ellipse(w / 2, h * 0.7, r * 1.4, r * 0.28, 0, 0, TAU); g.fill();
    g.fillStyle = color('beach.umbrella'); g.beginPath(); g.ellipse(w / 2, h * 0.64, r * 1.4, r * 0.25, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(w / 2 - r * 0.7, h * 0.64); g.quadraticCurveTo(w / 2 - r * 0.7, h * 0.1, w / 2, h * 0.1); g.quadraticCurveTo(w / 2 + r * 0.7, h * 0.1, w / 2 + r * 0.7, h * 0.64); g.closePath(); g.fill();
    g.fillStyle = color('earth.snow'); g.fillRect(w / 2 - r * 0.7, h * 0.46, r * 1.4, r * 0.18);
  });
  c.save(); c.translate(x, y); c.rotate(tilt);
  if (pic) c.drawImage(pic, -w / 2, -h * 0.64, w, h);
  c.restore();
}
