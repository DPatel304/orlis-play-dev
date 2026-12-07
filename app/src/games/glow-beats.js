/* Glow Beats (LABS, a move-to-music rhythm game; its brief: docs/glow-beats/README.md): a night-time glow party on a glowing road that carries you FORWARD with the song. Round glowing drum pads light up around each child in THEIR colour, a ring
   shrinks onto each pad exactly on a beat of the song, and a hand that touches the pad on the beat scores. Nothing is ever lost: a pad nobody touched just fades.

   THE SONG (an original kids' dance-pop song, 0080: audio/songs.js 'glow-beats', docs/songs/glow-beats.plan.json) is the master: the round is as long as the song, every stage and surprise
   starts on one of its sections, and the CHART (buildChart: a pure function of the song's beat grid and the seat) puts every pad exactly on a beat of the grid (audio/beat.js).
     Intro 0-8        a pad every 2 beats, left and right at chest height, the main move only (reach)
     Hook 8-22        the lights come on: a pad every 2 beats, now and then up high
     Build 22-30      NEW MOVE "arms up" (move card `lift`): a big star pad over the head on the bar's first beat, the road lights up ahead and light arches start to sweep by (faster and faster),
                      "Get ready!", pads every beat in the last bar
     Drop 30-44       the rush: the road at double speed, speed streaks, an arch every bar, confetti: a pad every beat, a double pad (one each side, both hands) on every bar's first beat
     Breakdown 44-58  the breather: a slow glide, slow big soft pads, the moon and the stars come out; from about 0:52 NEW MOVE "lean": pads far out and low to one side, then the other, with the lyric
     Build 2 58-66    "Hands up!": star pads over the head again, a tunnel of arches, the road speeds up again
     Final drop 66-82 the fastest; fireworks; a pad every beat and doubles; from 0:74 some pads are golden (double points)
     Ending 82-90     one giant pad for each child on a bar's first beat (about 0:84), the road slows to a stop under a big finish arch, everything bursts, the celebration (about 0:86)
   THE ROAD (kit2d/glow-party.js: roadSpeed / roadDist / archesOf): its speed is in rows a beat, from the song's sections, so the rows flow exactly on the beat grid (one row a beat in the intro and the hook).

   WHERE THE PADS GO. Each child has their own space (one child alone has the whole screen): pads are put round THEIR body from reach.js, their own reach band and body x, so a small child
   reaches theirs: left/right beside the shoulders at arm's length, high, over the head, low. A pad appears LEAD_BEATS (2) beats ahead with its ring.
   THE TIMING. dt is the touch's time from the pad's beat, less TRACK_DELAY (the tracker reports a hand about that long after it was there; none for the mouse): within 0.12 s Perfect (3), within 0.25 s
   Great (2), any other touch from when the pad appears until 0.45 s after the beat Good (1).
   A hand scores when it ENTERS the pad (or is on it at the beat), so a pad that comes up under a resting hand does not hand out a free Good. A double pad needs a hand on each side.
   Feedback: one j.score pop-up in the child's colour (a glow combo, level 2 from 8 Perfect/Great in a row, level 3 from 16, a miss quietly resets it), a burst, the pad flashes, and a small word
   ("Perfect!") by the pad. Per child: score, winner() the highest (a tie is -1), like Pop Party. */
import { color } from './assets/palette.js';
import { Juice, clamp } from './common.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../tracking/pose.js';
import { sfx } from '../audio/sound.js';
import { songFor } from '../audio/songs.js';
import { beatAt } from '../audio/beat.js';
import { createFx } from '../ui/juice.js';
import { MomentSlot } from './moments.js';
import { reaches, ARM_UP } from './reach.js';
import { Avatars } from '../ui/avatars.js';
import { party, drawPad, ratingWord, firework, PAD_R } from '../kit2d/glow-party.js';

const SONG = songFor('glow-beats');
const at = (section) => SONG.sections[section].t0;
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- the song's grid ---------- */
export const ROUND = SONG.secs;
export const SPB = 60 / SONG.bpm;
export const beatTime = (k) => +(SONG.firstBeat + k * SPB).toFixed(4);
export const beatOf = (t) => Math.round((t - SONG.firstBeat) / SPB);
/* the sections: 0 intro, 1 hook, 2 build, 3 drop, 4 breakdown, 5 build 2, 6 final drop, 7 ending */
export const SEC = SONG.sections.map(s => beatOf(s.t0));
export const STAGES = SONG.sections.map(s => s.t0);
export const FINALE = at(7);

/* ---------- the rules of a hit ---------- */
export const LEAD_BEATS = 2;
export const WINDOWS = { perfect: 0.12, great: 0.25, good: 0.45 };
export const POINTS = { perfect: 3, great: 2, good: 1 };
export const COMBO_AT = [8, 16];
export const HIT_K = 1.25;                  /* a touch counts this far from the pad's middle, in pad radii: generous for little hands */
export const MISS_FADE = 0.4;
/* The tracker reports a hand later than it was there: the camera hands over a picture about every 33 ms (30 looks a second; the longest gap 42 ms: docs/two-cameras.md) and a look takes about 25 to 35 ms
   (docs/tracking-trial.md, docs/ir-pose-test.md), so the hand the game reads is about 70 to 80 ms old (the drawn orb is a little further behind again, tracking/calm.js delayMax 0.12 s). A child who puts
   their hand on the pad exactly on the beat is read that much late, so every touch from a tracked hand is judged TRACK_DELAY earlier. The mouse has no such delay. */
export const TRACK_DELAY = 0.08;

/* the rating of a touch `dt` seconds from the pad's beat (negative: early), or null when it is too late (or, for a miss, never) */
export function rate(dt){
  const a = Math.abs(dt);
  if (a <= WINDOWS.perfect) return 'perfect';
  if (a <= WINDOWS.great) return 'great';
  return dt <= WINDOWS.good ? 'good' : null;
}

/* ---------- the chart ----------
   buildChart(seat): [{ beat, beatTime, pos, kind, pair }] sorted by time, the same every round. pos: left, right, high-left, high-right, over-head, low-left, low-right.
   kind: pad, soft (the breakdown's), star (over the head), sway (low and far out: the lean), gold (double points), double (one of a pair: both hands), giant.
   An odd seat starts on the other side, so neighbours mirror each other. */
export const GOLD_FROM = beatOf(74);
export function buildChart(seat = 0){
  const out = [], flip = seat % 2;
  const side = (j) => ((j + flip) % 2 ? 'right' : 'left'), other = (j) => ((j + flip) % 2 ? 'left' : 'right');
  const add = (k, pos, kind, pair = null) => out.push({ beat: k, beatTime: beatTime(k), pos, kind, pair });
  /* the intro: left, right, left... every 2 beats, at chest height */
  for (let k = 4; k < SEC[1]; k += 2) add(k, side((k - 4) / 2), 'pad');
  /* the hook: the same, and every fourth one up high */
  for (let k = SEC[1]; k < SEC[2]; k += 2){ const j = (k - SEC[1]) / 2; add(k, (j % 4 === 3 ? 'high-' : '') + side(j), 'pad'); }
  /* a build: a star over the head on each bar's first beat, a pad on its third, a pad on every beat in the last bar */
  const build = (s0, s1) => {
    for (let k = s0; k < s1; k++){
      const bar = Math.floor((k - s0) / 4), bi = (k - s0) % 4;
      if (k >= s1 - 4) add(k, side(k), 'pad');
      else if (bi === 0) add(k, 'over-head', 'star');
      else if (bi === 2) add(k, side(bar), 'pad');
    }
  };
  build(SEC[2], SEC[3]);
  /* a drop: a double on the bar's first beat, then left, right, up high */
  const drop = (s0, s1, goldFrom = Infinity) => {
    for (let k = s0; k < s1; k++){
      const bar = Math.floor((k - s0) / 4), bi = (k - s0) % 4;
      if (bi === 0){ add(k, 'left', 'double', k); add(k, 'right', 'double', k); continue; }
      const pos = bi === 1 ? side(bar) : bi === 2 ? other(bar) : 'high-' + side(bar + 1), kind = k >= goldFrom && bi % 2 === 1 ? 'gold' : 'pad';
      add(k, pos, kind);
    }
  };
  drop(SEC[3], SEC[4]);
  /* the breakdown: a big soft pad each bar, then (from the 12th beat before its end) low and far out, one side a bar, with the lyric */
  const lean0 = SEC[5] - 12;
  for (let k = SEC[4]; k < lean0; k += 4) add(k, side((k - SEC[4]) / 4), 'soft');
  for (let k = lean0; k < SEC[5]; k += 2){ const bar = Math.floor((k - lean0) / 4); add(k, 'low-' + side(bar), 'sway'); }
  build(SEC[5], SEC[6]);
  drop(SEC[6], SEC[7], GOLD_FROM);
  /* the ending: two pads, then one giant pad over the head on a bar's first beat */
  add(SEC[7], side(0), 'pad'); add(SEC[7] + 2, side(1), 'pad'); add(SEC[7] + 4, 'over-head', 'giant');
  return out.sort((a, b) => a.beatTime - b.beatTime || (a.pos < b.pos ? -1 : 1));
}
export const GIANT_AT = beatTime(SEC[7] + 4);
export const CELEBRATE_AT = 86;

/* the move a pad asks of the child (a move card's name) */
export const moveOf = (ev) => ev.kind === 'star' || ev.kind === 'giant' ? 'lift' : ev.kind === 'sway' ? 'lean' : 'reach';

/* ---------- where a pad goes ----------
   rc: a child's reach { x, top, bottom, arm } (reach.js: shares of the picture; arm in picture heights); lane: { lo, hi } the child's own side-to-side space. Pure. Returns { x, y } as shares. */
export function padPos(rc, pos, aspect = 16 / 9, lane = null, kind = 'pad', r = null, paired = false){
  const arm = rc.arm, shoulder = rc.top + ARM_UP * arm, dx = (f) => f * arm / aspect, s = /left/.test(pos) ? -1 : 1;
  let x = rc.x, y;
  if (pos === 'left' || pos === 'right'){ x += s * dx(0.8); y = shoulder - 0.05 * arm; }
  else if (pos === 'high-left' || pos === 'high-right'){ x += s * dx(0.62); y = shoulder - 0.55 * arm; }
  else if (pos === 'over-head'){ y = rc.top + 0.12 * arm; }
  else { x += s * dx(1.0); y = shoulder + 0.8 * arm; }        /* low-left, low-right */
  const rMin = r || (PAD_R[kind] || 0.07);          /* (r: the pad's real radius, when it has been made smaller for a narrow lane) */
  /* (never up under the clock, the scores and the hint words: the pad's top edge stays below 0.13) */
  y = clamp(y, Math.max(rc.top + 0.02, 0.13 + rMin), rc.bottom - 0.05);
  if (lane){
    const m = rMin / aspect + (r ? 0.004 : 0.01);
    /* one of a double pair: the two pads keep a clear gap between them, on either side of the middle of the child's space */
    if (paired){ const mid = (lane.lo + lane.hi) / 2, half = 1.2 * rMin / aspect; x = s < 0 ? Math.min(x, mid - half) : Math.max(x, mid + half); }
    x = clamp(x, Math.min(lane.lo + m, lane.hi - m), Math.max(lane.hi - m, lane.lo + m));
  }
  return { x, y };
}

/* ---------- the schedule: the surprises and the words (the times are the song's sections) ---------- */
export const SCHEDULE = [
  { at: at(1), kind: 'lights' },                       /* the party starts: the road and the string lights come up */
  { at: at(2), kind: 'road' },                         /* the road lights up ahead: the arches start, the road starts to speed up */
  { at: at(3), kind: 'drop' },                         /* the rush: double speed, streaks, confetti */
  { at: at(4), kind: 'moon' },                         /* the moon and the stars come out */
  { at: at(5), kind: 'tunnel' },                       /* a tunnel of arches, and the road speeds up again */
  { at: at(6), kind: 'fireworks' },
  { at: beatTime(GOLD_FROM), kind: 'gold' },
  { at: GIANT_AT, kind: 'giant' },
  { at: CELEBRATE_AT, kind: 'celebrate' }
];
/* big moments (0092) and hints (the small bubble) */
export const WORDS = [
  { at: 0, text: 'Tap on the beat!' },
  { at: at(1) + 4, text: 'Tap up high too!' },
  { at: at(2), text: 'Reach up high!' },
  { at: at(3) - 2.2, text: 'Get ready!', moment: true },
  { at: at(4), text: 'Nice and easy' },
  { at: beatTime(SEC[5] - 12) - 0.6, text: 'Sway!' },
  { at: at(5) - 0.3, text: 'Hands up!', moment: true },
  { at: at(6), text: 'Here we go!' },
  { at: beatTime(GOLD_FROM), text: 'Golden pads!' },
  { at: GIANT_AT - 1.6, text: 'Hit the big one!' }
];
export const SAY_MIN = 1.6;

/* the pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079), made from the chart: an action is an ASK (a phrase of pads: the first pad of a new move, or one every
   4 s), cued 2 s ahead (the move card and the pads coming up); every scheduled surprise is a surprise. Zones are 25-35 s, the finale is the ending. */
export const ZONES = [
  { id: 'warm-up', t0: 0, t1: at(3), kind: 'zone', energy: 'warm' },
  { id: 'the-party', t0: at(3), t1: at(5), kind: 'zone', energy: 'peak' },
  { id: 'the-finish-line', t0: at(5), t1: 83, kind: 'zone', energy: 'peak' },
  { id: 'big-finish', t0: 83, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export function actions(){
  const acts = []; let lastT = -9, lastMove = null;
  for (const ev of buildChart(0)){
    if (acts.length && ev.beatTime === acts[acts.length - 1].t) continue;
    const move = moveOf(ev), gap = ev.beatTime - lastT;
    if (gap >= 3 - 1e-6 || (move !== lastMove && gap >= 2 - 1e-6)){ acts.push({ t: ev.beatTime, move }); lastT = ev.beatTime; lastMove = move; }
  }
  return acts;
}
export function timeline(){
  const moments = [], cues = [];
  for (const a of actions()){ moments.push({ t: a.t, move: a.move, kind: 'action' }); cues.push({ t: +(a.t - 2).toFixed(3), move: a.move }); }
  for (const s of SCHEDULE) moments.push({ t: s.at, move: s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'reach', extra: ['lift', 'lean'] }, cues };
}

const RATING_WORD = { perfect: 'Perfect!', great: 'Great!', good: 'Good!' };
const RATING_COL = { perfect: 'ui.gold', great: 'sea.sunlit', good: 'earth.snow' };
const FW_COLS = ['ui.gold', 'dusk.rose', 'sea.sunlit', 'toy.pink', 'space.nebula'];

export default {
  id: 'glow-beats', moods: ['move', 'versus'], unit: 'points', name: 'Glow Beats', stars: 1, accent: color('space.nebula'), secs: ROUND,
  moves: ['reach', 'lift', 'lean'],
  create(n){ return new GlowBeats(n); },
  timeline(){ return timeline(); }
};

class GlowBeats {
  constructor(players){
    this.players = players;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.score = each(() => 0); this.combo = each(() => 0); this.hits = each(() => 0); this.perfects = each(() => 0); this.misses = each(() => 0);
    this.reach = reaches(MAX_PLAYERS);
    this.charts = each((_, i) => buildChart(i)); this.ptr = each(() => 0);
    this.pads = []; this.words = []; this.pairs = new Map(); this.fw = [];
    this.t = 0; this.idle = 0; this.over = false; this.fired = new Set(); this.fin = false; this.hidePlayers = false;
    this.W = 1920; this.H = 1080;
    this.j = new Juice(); this.fx = null; this.avatars = new Avatars(); this.moment = new MomentSlot();
    this.reduced = reducedMotion(); this.rand = rng(77);
    this.say = { icon: '', text: WORDS[0].text, t: 0 }; this.pending = null;
    this.wild = 0; this.calm = 0.6; this.moonK = 0; this.nextFw = 0; this.sfxAt = -9; this.flashK = 0; this.giantHit = 0; this.prevIn = {};
  }

  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* the picture's space for each child: from halfway to the neighbour on each side (the whole screen for one child alone) */
  _lane(i){
    const x = this.reach[i].x; let lo = 0.03, hi = 0.97;
    for (let q = 0; q < this.players; q++){
      if (q === i || !this._here(q)) continue;
      const o = this.reach[q].x;
      if (o <= x) lo = Math.max(lo, (x + o) / 2); else hi = Math.min(hi, (x + o) / 2);
    }
    return { lo, hi };
  }
  _hands(i){
    const p = pose.players[i]; if (!p || !p.present) return [];
    return (pose.mouse.active ? [['R', p.hands.right]] : [['L', p.hands.left], ['R', p.hands.right]]).filter(([, h]) => h && Number.isFinite(h.x) && Number.isFinite(h.y));
  }
  _say(text){ if (!this.say || this.say.t >= SAY_MIN){ this.say = { icon: '', text, t: 0 }; this.pending = null; } else this.pending = { icon: '', text }; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H;
    this.t += dt; if (this.say) this.say.t += dt;
    this.moment.step(dt); this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 13, reduced: this.reduced });
    this.fx.step(dt);
    if (this.t >= ROUND) this.over = true;
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){ const p = pose.players[i]; if (p && p.present) this.reach[i].step(dt, p, pose.mouse.active); }
    this._events(W, H);
    this._spawn(W, H);
    this._judge(dt, W, H);
    this._scene(dt, W, H);
    for (const w of this.words) w.age += dt;
    this.words = this.words.filter(w => w.age < 0.85);
    this.pads = this.pads.filter(p => !(p.state !== 'live' && p.age > 1));
    this.avatars.targets(this.pads.filter(p => p.state === 'live').map(p => ({ x: p.x, y: p.y, r: p.r })));
    this.avatars.step(dt, this.players, this.combo.map(c => c >= COMBO_AT[1] ? 2 : c >= COMBO_AT[0] ? 1 : 0));
  }

  /* what happens at each time: banners, surprises */
  _events(W, H){
    const t = this.t, fire = (key) => { if (this.fired.has(key)) return false; this.fired.add(key); return true; };
    for (let n = 1; n < WORDS.length; n++) if (t >= WORDS[n].at && fire('w' + n)){ const w = WORDS[n]; if (w.moment) this.moment.say(w.text); else this._say(w.text); }
    if (this.pending && this.say && this.say.t >= SAY_MIN){ this.say = { ...this.pending, t: 0 }; this.pending = null; }
    for (let n = 0; n < SCHEDULE.length; n++){
      const s = SCHEDULE[n];
      if (t < s.at || !fire('s' + n)) continue;
      if (this.fin) continue;
      if (s.kind === 'lights'){ this.fx.confetti(W * 0.5, H * 0.3, 20, 1.4); sfx.whoosh?.(); }
      else if (s.kind === 'road') sfx.whoosh?.();
      else if (s.kind === 'drop'){ for (const x of [0.2, 0.5, 0.8]) this.fx.confetti(W * x, H * 0.35, 40, 1.3); this._kick(10); sfx.boom?.(); this.flashK = 0.6; }
      else if (s.kind === 'moon') sfx.twinkle?.();
      else if (s.kind === 'tunnel') sfx.whoosh?.();
      else if (s.kind === 'fireworks'){ this.nextFw = t; this._kick(8); sfx.boom?.(); this.flashK = 0.5; }
      else if (s.kind === 'gold'){ this.fx.sparkle(W * 0.5, H * 0.3, 'ui.gold', 20); sfx.gold?.(); }
      else if (s.kind === 'celebrate') this._celebrate(W, H);
    }
  }
  _kick(n){ if (!this.reduced) this.j.kick(n); }
  _celebrate(W, H){
    for (const [x, y] of [[0.2, 0.4], [0.5, 0.3], [0.8, 0.4]]) this.fx.confetti(W * x, H * y, 50, 1.4);
    this._kick(6); sfx.hooray?.(); this.flashK = 0.5;
  }

  /* the pads come up LEAD_BEATS ahead of their beat, round each child that is here */
  _spawn(W, H){
    const t = this.t, lead = LEAD_BEATS * SPB, aspect = W / H;
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      const chart = this.charts[i];
      while (this.ptr[i] < chart.length && chart[this.ptr[i]].beatTime - lead <= t){
        const ev = chart[this.ptr[i]++];
        if (!this._here(i) || t > ev.beatTime + WINDOWS.good || this.fin) continue;
        const rc = this.reach[i], p = pose.players[i], body = rc.ready ? rc : { x: p.centre ? p.centre.x : (i + 0.5) / this.players, top: 0.3, bottom: 0.85, arm: 0.2 };
        const kind = ev.kind === 'double' ? 'pad' : ev.kind === 'sway' ? 'pad' : ev.kind;
        /* (the pads are made smaller in a narrow lane; a double pair smaller still, so its two pads never touch: 4.4 radii fit in the lane) */
        const lane = this._lane(i), dbl = ev.pair != null, r0 = PAD_R[kind] || 0.072, laneW = (lane.hi - lane.lo) * aspect;
        const sc = Math.min(clamp(body.arm / 0.24, 0.85, 1.1), Math.max(dbl ? 0.4 : 0.6, laneW * (dbl ? 0.19 : 0.225) / r0));
        const pos = padPos(body, ev.pos, aspect, lane, kind, r0 * sc, dbl);
        let pair = null;
        if (ev.pair != null){ const key = i + ':' + ev.pair; pair = this.pairs.get(key); if (!pair){ pair = { used: new Set() }; this.pairs.set(key, pair); } }
        const pad = { i, ev, kind, x: pos.x, y: pos.y, r: (PAD_R[kind] || 0.072) * sc, beatT: ev.beatTime, appearT: t, state: 'live', age: 0, hitK: 0, pair, gold: ev.kind === 'gold', giant: ev.kind === 'giant', was: new Set(), stay: new Set() };
        for (const [side, h] of this._hands(i)) if (this._inside(pad, h, W, H)){ pad.was.add(i + side); pad.stay.add(i + side); }
        this.pads.push(pad);
      }
    }
  }
  _inside(pad, h, W, H){ return Math.hypot((h.x - pad.x) * (W / H), h.y - pad.y) < pad.r * HIT_K; }

  /* a touch is judged by its time from the pad's beat */
  _judge(dt, W, H){
    const t = this.t, mouse = pose.mouse.active, used = new Set(), late = mouse ? 0 : TRACK_DELAY;
    for (const pad of this.pads){
      pad.age += dt;
      if (pad.state === 'hit'){ pad.hitK = Math.min(1, pad.hitK + dt / 0.45); continue; }
      if (pad.state === 'miss'){ pad.hitK = Math.min(1, pad.hitK + dt / MISS_FADE); continue; }
    }
    /* (the pad nearest its beat first: a hand on two pads at once, one still in its late window, scores the one it is playing) */
    const live = this.pads.filter(p => p.state === 'live').sort((a, b) => Math.abs(t - late - a.beatT) - Math.abs(t - late - b.beatT));
    for (const pad of live){
      const dtb = t - pad.beatT - late;       /* (a tracked hand is read TRACK_DELAY after it was there) */
      if (dtb > WINDOWS.good){ this._miss(pad); continue; }
      if (this.fin) continue;
      for (const [side, h] of this._hands(pad.i)){
        const key = pad.i + side, inNow = this._inside(pad, h, W, H);
        const entered = inNow && !pad.was.has(key), onBeat = inNow && pad.stay.has(key) && Math.abs(dtb) <= WINDOWS.perfect;
        if (!inNow){ pad.stay.delete(key); pad.was.delete(key); continue; }
        pad.was.add(key);
        if (used.has(key) || !(entered || onBeat)) continue;
        if (pad.pair && !mouse && pad.pair.used.has(key)) continue;
        used.add(key);
        if (pad.pair) pad.pair.used.add(key);
        this._hit(pad, rate(dtb), W, H);
        break;
      }
    }
  }
  _miss(pad){
    pad.state = 'miss'; pad.hitK = 0; pad.age = 0;
    this.misses[pad.i]++; this.combo[pad.i] = 0;      /* (quietly: nothing is lost) */
  }
  _hit(pad, rating, W, H){
    const i = pad.i, mult = pad.gold || pad.giant ? 2 : 1, pts = POINTS[rating] * mult;
    pad.state = 'hit'; pad.hitK = 0; pad.age = 0; pad.rating = rating;
    this.score[i] += pts; this.hits[i]++;
    if (rating === 'perfect' || rating === 'great'){ this.combo[i]++; if (rating === 'perfect') this.perfects[i]++; }
    const c = this.combo[i], level = c >= COMBO_AT[1] ? 3 : c >= COMBO_AT[0] ? 2 : 1;
    const x = pad.x * W, y = pad.y * H, R = pad.r * H, col = PLAYER_COLORS[i];
    /* (the pop-up starts below POP_TOP: it rises about 100 px, so it never climbs into the score pills and the clock at the top) */
    this.j.score(x, Math.max(y - R * 1.45, H * 0.15 + 100), pts, { color: col, level });
    this.j.burst(x, y, col, pad.giant ? 40 : 14, pad.giant ? 1.6 : 1);
    this._word(pad, rating, x, y, R, W, H);
    this.avatars.hit(pad.x, pad.y, i);
    if (this.fx && (pad.gold || pad.giant)) this.fx.sparkle(x, y, 'ui.gold', pad.giant ? 24 : 10);
    if (this.t - this.sfxAt > 0.09){ this.sfxAt = this.t; if (pad.gold || pad.giant) sfx.gold?.(); else sfx.pop?.(rating === 'perfect' ? 0.1 : 0.25, 0); }
    if (pad.giant) this._giantBurst(W, H);
  }
  /* the rating word: ONE per child at a time (a new one replaces the old, they never stack), small, put below the pad, or beside it, wherever it is clear of every pad that is up */
  _word(pad, rating, x, y, R, W, H){
    const size = H * 0.032, w = size * 0.62 * RATING_WORD[rating].length, h = size * 1.1, live = this.pads.filter(p => p.state === 'live' && p !== pad);
    const tries = [[0, 1.45], [0, -1.45 - 0.9], [1.35, 0.5], [-1.35, 0.5]];
    let at = null;
    for (const [dx, dy] of tries){
      const wx = clamp(x + dx * (R + w * 0.5), w * 0.5 + 4, W - w * 0.5 - 4), wy = clamp(y + dy * R, H * 0.2, H - h);
      const clear = live.every(p => { const px = p.x * W, py = p.y * H, rr = p.r * H * 1.3; return Math.abs(wx - px) > w * 0.5 + rr || Math.abs(wy - py) > h * 0.5 + rr; });
      if (!at) at = { x: wx, y: wy };       /* (the first place, if none is clear) */
      if (clear){ at = { x: wx, y: wy }; break; }
    }
    this.words = this.words.filter(q => q.i !== pad.i);
    this.words.push({ x: at.x, y: at.y, text: RATING_WORD[rating], col: color(RATING_COL[rating]), age: 0, i: pad.i });
  }
  /* the giant pad bursts everything */
  _giantBurst(W, H){
    if (this.giantHit++) return;
    for (const [x, y] of [[0.15, 0.35], [0.5, 0.25], [0.85, 0.35]]) this.fx.confetti(W * x, H * y, 40, 1.4);
    this._kick(10); this.flashK = 0.7; sfx.fanfare?.();
    this.fw.push({ x: 0.3, y: 0.2, k: 0, col: 'ui.gold' }, { x: 0.7, y: 0.22, k: 0.15, col: 'dusk.rose' });
  }

  /* the party's own state: where each look has got to, fireworks */
  _scene(dt, W, H){
    const t = this.t, lerp = (cur, want, rate) => cur + (want - cur) * Math.min(1, rate * dt);
    const wild = t < at(2) ? 0 : t < at(3) ? 0.3 : t < at(4) ? 1 : t < at(5) ? 0 : t < at(6) ? 0.3 : t < at(7) ? 1 : t < CELEBRATE_AT ? 0.7 : 1;
    const calm = t < at(1) ? 0.6 : t >= at(4) && t < at(5) ? 0.8 : 0;
    this.wild = lerp(this.wild, wild, 2); this.calm = lerp(this.calm, calm, 1.5);
    this.moonK = lerp(this.moonK, t >= at(4) ? 1 : 0, 0.7);
    this.flashK = Math.max(0, this.flashK - dt / 0.5);
    for (const f of this.fw) f.k += dt / 1.1; this.fw = this.fw.filter(f => f.k < 1);
    if (this.fx && !this.fin && t >= at(6) && t < at(7) && t >= this.nextFw){
      const n = this.nextFw === t || this.fw.length === 0 ? 1 : 1;
      for (let q = 0; q < n; q++){
        const x = 0.12 + 0.76 * this.rand(), y = 0.14 + 0.16 * this.rand(), col = FW_COLS[Math.floor(this.rand() * FW_COLS.length)];
        this.fw.push({ x, y, k: 0, col }); this.fx.sparkle(x * W, y * H, col, 8);
      }
      this.nextFw = t + 1.0;
    }
  }

  /* ---------- the end of the round (0087): everything bursts, the pads that are left fade ---------- */
  finish(W, H){
    if (this.fin) return;
    this.fin = true;
    for (const p of this.pads) if (p.state === 'live'){ p.state = 'miss'; p.hitK = 0; p.age = 0; }
    if (this.fx){ this.fx.confetti(W * 0.5, H * 0.3, 60, 1.6); this.fx.confetti(W * 0.2, H * 0.4, 30, 1.2); this.fx.confetti(W * 0.8, H * 0.4, 30, 1.2); }
    this.flashK = 0.4;
  }
  holdStep(dt, W, H){
    if (!this.fin) this.finish(W, H);
    dt = Math.min(dt, 0.1); this.t += dt; this.W = W; this.H = H;
    this.j.step(dt); this.fx && this.fx.step(dt);
    for (const p of this.pads){ p.age += dt; p.hitK = Math.min(1, p.hitK + dt / 0.45); }
    this.pads = this.pads.filter(p => p.age < 1.2);
    for (const w of this.words) w.age += dt;
    this.words = this.words.filter(w => w.age < 0.85);
    for (const f of this.fw) f.k += dt / 1.1; this.fw = this.fw.filter(f => f.k < 1);
    this.flashK = Math.max(0, this.flashK - dt / 0.5);
    this.avatars.step(dt, this.players);
  }
  /* the world moves behind How to play and Ready, Set, GO! (no clock, no pads, no score) */
  startStep(dt){ this.idle += dt; }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const over = this.t >= ROUND - 0.001;
    /* (before the round the road cruises on the intro's beat; the idle clock wraps at 8 s = 16 beats so it stays inside the intro) */
    const st = { t: this.t > 0 ? this.t : this.idle % 8, grid: SONG, reduced: this.reduced, wild: this.wild, calm: over ? 0 : this.calm, moon: this.moonK };
    party(c, W, H, st);
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    for (const f of this.fw) firework(c, f.x * W, f.y * H, H * 0.13, clamp(f.k, 0, 1), f.col);
    /* the pads: the ones about to be hit last, so the soonest is on top */
    const beatT = this.t;
    const pads = this.pads.slice().sort((a, b) => b.beatT - a.beatT);
    for (const p of pads){
      const col = PLAYER_COLORS[p.i], x = p.x * W, y = p.y * H, r = p.r * H, k = clamp(p.age / 0.18, 0, 1) * (p.state === 'live' ? 1 : 1);
      if (p.state === 'live'){
        const lead = p.beatT - p.appearT, u = lead > 0.001 ? clamp((beatT - p.appearT) / lead, 0, 1.2) : 1, past = beatT - p.beatT;
        const pulse = past >= 0 ? Math.max(0, 1 - past / 0.25) : 0;
        drawPad(c, x, y, r, col, { k, u: past < 0.12 ? Math.min(u, 1) : null, pulse, kind: p.kind === 'pad' && p.ev.kind === 'soft' ? 'soft' : p.kind, ring: p.gold ? 'ui.gold' : 'earth.snow' });
      } else if (p.state === 'hit') drawPad(c, x, y, r, col, { k: 1, hit: p.hitK, kind: p.kind });
      else drawPad(c, x, y, r, col, { k: 1, fade: p.hitK, kind: p.kind });
    }
    for (const w of this.words) ratingWord(c, w.x, w.y, H * 0.032, w.text, w.col, w.age);
    this.j.draw(c, H);
    if (this.fx) this.fx.draw(c);
    if (shook) c.restore();
    if (this.flashK > 0){ c.save(); c.globalAlpha = this.flashK * 0.25; c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, H); c.restore(); }
    /* the hands go on top of everything, so a child never loses them (and are gone behind the results stage, 0088) */
    this.avatars.drawMitts(c, W, H, this.players);
  }

  /* ---------- the shell's side ---------- */
  /* the move card in force: the first move at the start, arms up for the stars, the lean for the sway */
  card(){
    const t = this.t, sway = beatTime(SEC[5] - 12);
    return t < 6 ? 'reach' : t >= at(2) - 1.5 && t < at(3) - 2 ? 'lift' : t >= sway - 0.6 && t < at(5) - 0.5 ? 'lean' : t >= at(5) - 0.5 && t < at(5) + 6 ? 'lift' : null;
  }
  howTo(){ return { move: 'reach', text: 'Tap the pads on the beat!' }; }
  hud(){
    return { score: this.score.map(s => Math.round(s)), showLives: false, scoreStyle: 'face', words: this.say, moment: this.moment.spec };
  }
  pausable(){ return false; }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !(pose.players[i] && pose.players[i].present)) continue;
      rows.push({ label: `Player ${i + 1}`, value: Math.round(this.score[i]), color: PLAYER_COLORS[i] });
    }
    return rows;
  }
  winner(){
    const played = this.score.slice(0, this.players).map((s, i) => i).filter(i => this.score[i] > 0 || (pose.players[i] && pose.players[i].present));
    if (played.length < 2) return null;
    const top = Math.max(...played.map(i => this.score[i]));
    const best = played.filter(i => this.score[i] === top);
    return best.length > 1 ? -1 : best[0];
  }
  value(){ return Math.round(Math.max(...this.score.slice(0, this.players))); }
  summary(n){
    const hits = this.hits.slice(0, this.players).reduce((a, b) => a + b, 0);
    if (hits <= 0) return null;
    return `${n > 1 ? 'Together you' : 'You'} lit up ${hits} ${hits === 1 ? 'pad' : 'pads'}!`;
  }

  /* for the playtest rig: this child's pads that can still be hit */
  padsFor(i){ return this.pads.filter(p => p.i === i && p.state === 'live'); }
}
