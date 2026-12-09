/* Glow Beats (LABS, a move-to-music rhythm game and a TEAM game; its brief: docs/glow-beats/README.md, "Fly-in, 4 moves, snake holds (owner, 2026-12-09)"): a night-time glow party on a glowing road that carries you
   FORWARD with the song, completely straight and flat, one row a beat. Glowing orange HEX pads fly in down the road from its far end and stop dead on their spot exactly on a beat of the song; a hand that touches the
   pad on the beat scores. Nothing is ever lost: a pad nobody touched just fades away softly.

   EIGHT FIXED SPOTS, FOUR MOVES (owner, 2026-12-09). Pads only ever appear at the eight spots (fractions of the screen), two spots to a move: HIGH (top, left and right), LOW (bottom, left and right), FAR LEFT (the left
   edge, one above the other) and FAR RIGHT. The eight empty sockets always show faintly. ONE shared set of pads for every child (1 to 4): any child's hand counts on any pad, a hit bursts in the hitter's own colour, and
   each pad credits each child who touches it on time. One team total, one goal bar with three stars (the shell's), winner() is null, the results stage shows one shared stand.
   Every pad is orange (thing.orange); no bonus pads, no stars, no ribbons, no claps.

   THE FLY-IN. A pad starts small at the far end of the road and flies in a straight line at constant screen speed for FLIGHT_BEATS (4) beats, growing, and stops dead on its spot exactly on its beat (the BeatClock: the
   song as it is heard, less AUDIO_OUT). In flight it is the landed pad, only smaller: full opacity, no trail, no ghost, no flash, no pulse, no landing pop. A hit is one small clean burst (BURST_S, 0.4 s).
   THE SNAKE HOLD. An orange hex head with a solid orange tube tail running back along its flight line toward the end of the road; the tail is as long as the hold (HOLD_BEATS, 4 beats). The head lands on its beat, the tail
   keeps sliding in and is swallowed by the head, and at the hold's end a small burst. A child earns HOLD_POINTS in proportion to the time their hand stayed on the head (a hand that leaves early keeps what it earned).
   A hold is ONE pad (one hand); the other hand is free, so the moves that land while a hold is held are single pads.

   THE SONG (an original kids' dance-pop song, 0080: audio/songs.js 'glow-beats', docs/songs/glow-beats.plan.json) is the master: the round is as long as the song, every stage and surprise starts on one of its
   sections, and the CHART (a pure function of the song's beat grid) puts every pad exactly on a beat of the grid (audio/beat.js).
     Intro 0-8        HIGH, LOW, every 2 beats (the main move only)
     Hook 8-22        the lights come on; HIGH and LOW; the first snake hold (19 s)
     Build 22-30      the road's arches start; the FAR moves are new (23 s)
     Drop 30-44       the rush of confetti; a move every 2 beats
     Breakdown 44-58  the breather (the moon): a move every 4 beats; a snake hold (55 s)
     Build 2 58-66    a tunnel of arches, a move every 2 beats
     Final drop 66-82 fireworks, a move every 2 beats, a snake hold (77 s)
     Ending 82-90     the last moves (the last lands at 87 s), the celebration
   THE TIMING. dt is the touch's time from the pad's beat, less TRACK_DELAY (the tracker reports a hand about that long after it was there; none for the mouse): within 0.12 s Perfect (3), within 0.25 s
   Great (2), any other touch from EARLY s before the beat until 0.45 s after it Good (1). A hand scores when it ENTERS the pad's spot (or is on it at the beat), so a hand resting on a spot does not hand out a free Good. */
import { color } from './assets/palette.js';
import { Juice, clamp } from './common.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../tracking/pose.js';
import { sfx } from '../audio/sound.js';
import { songFor, songPlayer } from '../audio/songs.js';
import { accentPulse } from '../audio/beat.js';
import { BeatClock, AUDIO_OUT } from '../audio/beat-clock.js';
import { createFx } from '../ui/juice.js';
import { Avatars } from '../ui/avatars.js';
import { party, firework, SPOT_R, FLY, BURST_S, flightE, flyPoint, drawSocket, drawSolidPad, drawHitPad, smallBurst, drawSnake } from '../kit2d/glow-party.js';

const SONG = songFor('glow-beats');
const at = (section) => SONG.sections[section].t0;
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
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
export { AUDIO_OUT, SPOT_R, BURST_S, flightE };

/* ---------- the eight spots and the four moves (owner, 2026-12-09) ----------
   [id, x, y (fractions of the screen), the move's number]. A pad's radius is SPOT_R of the screen's height. */
export const SPOTS = [
  ['high-left', 0.35, 0.21, 1], ['high-right', 0.65, 0.21, 1],
  ['low-left', 0.35, 0.86, 2], ['low-right', 0.65, 0.86, 2],
  ['far-left-up', 0.10, 0.38, 3], ['far-left-down', 0.10, 0.62, 3],
  ['far-right-up', 0.90, 0.38, 4], ['far-right-down', 0.90, 0.62, 4]
];
export const SPOT = Object.fromEntries(SPOTS.map(([id, x, y, n]) => [id, { id, x, y, move: n }]));
/* the four moves: each is two of the eight spots (the left or upper one first) */
export const MOVES = {
  high: { n: 1, spots: ['high-left', 'high-right'] },
  low: { n: 2, spots: ['low-left', 'low-right'] },
  farL: { n: 3, spots: ['far-left-up', 'far-left-down'] },
  farR: { n: 4, spots: ['far-right-up', 'far-right-down'] }
};

/* ---------- the rules of a hit ---------- */
export const FLIGHT_BEATS = 4;                        /* a pad is in the air this many beats */
export const FLIGHT_S = FLIGHT_BEATS * SPB;
export const HOLD_BEATS = 4;                          /* a snake hold lasts this many beats: its tail is this long */
export const HOLD_S = HOLD_BEATS * SPB;
export const HOLD_POINTS = 8;                         /* a whole hold, held from the head's landing to its end, earns this much; less if the hand left early */
export const WINDOWS = { perfect: 0.12, great: 0.25, good: 0.45 };
export const EARLY = 0.6;                             /* a pad can be touched (a Good) from this long before its beat */
export const POINTS = { perfect: 3, great: 2, good: 1 };
export const COMBO_AT = [8, 16];
export const HIT_K = 1.25;                            /* a touch counts this far from the spot's middle, in pad radii: generous for little hands */
export const MISS_FADE = 0.4;
/* The tracker reports a hand later than it was there: the camera hands over a picture about every 33 ms and a look takes about 25 to 35 ms (docs/tracking-trial.md, docs/ir-pose-test.md), so the hand the
   game reads is about 70 to 80 ms old. A child who puts their hand on the pad exactly on the beat is read that much late, so every touch from a tracked hand is judged TRACK_DELAY earlier. The mouse has none. */
export const TRACK_DELAY = 0.08;

/* the rating of a touch `dt` seconds from the pad's beat (negative: early), or null when it is too late (or, for a miss, never) */
export function rate(dt){
  const a = Math.abs(dt);
  if (a <= WINDOWS.perfect) return 'perfect';
  if (a <= WINDOWS.great) return 'great';
  return dt <= WINDOWS.good ? 'good' : null;
}

/* where a flying pad is: the share of the way (and of the size) e, at time t, of a pad that lands on `beatT` (constant speed from the far end of the road; exactly 1 from its beat on) */
export const padFlight = (t, beatT) => flightE(t, beatT - FLIGHT_S, FLIGHT_S);
/* the snake hold's shape at time t: its head's flight share eH, the end of its tail eT, and the flight shares of the marks (every half beat of the tube) that flow in with it */
export function snakeAt(t, beatT){
  const t0 = beatT - FLIGHT_S, marks = [];
  for (let j = 0; j <= HOLD_BEATS * 2; j++) marks.push(flightE(t, t0 + j * SPB / 2, FLIGHT_S));
  return { eH: flightE(t, t0, FLIGHT_S), eT: flightE(t, t0 + HOLD_S, FLIGHT_S), marks };
}

/* ---------- the chart ----------
   buildChart(): [{ beat, beatTime, move, spot, pair, hold, beats }] sorted by time, the same every round and the same for every child (one shared set of pads). A MOVE is two pads on one beat (pair: its beat); a single
   pad has pair null. A hold (hold: true, beats: HOLD_BEATS) is one pad on one spot. Moves land on beats, mostly every 2 beats (so two are in the air at once, never more: a test checks it). The far moves are new at 23 s;
   the holds are the round's surprises. A move that lands during a hold is a single pad (the other hand is free). Tokens: H (high), L (low), FL (far left), FR (far right); 'L:0' / 'H:1' is one side of a move. */
const MOVE_OF_TOKEN = { H: 'high', L: 'low', FL: 'farL', FR: 'farR' };
const ROUTINE = [
  /* intro: the main move only, every 2 beats */
  [4, 'H'], [6, 'L'], [8, 'H'], [10, 'L'], [12, 'H'], [14, 'L'],
  /* hook: HIGH and LOW; at 19 s the first snake hold (high right), with one free-hand pad (low left) while it is held */
  [16, 'H'], [18, 'L'], [20, 'H'], [22, 'L'], [24, 'H'], [26, 'L'], [28, 'H'], [30, 'L'], [32, 'H'], [36, 'L'], [38, 'hold:high-right'], [40, 'L:0'],
  /* build: the far moves are new */
  [44, 'L'], [46, 'FL'], [48, 'H'], [50, 'FR'], [52, 'L'], [54, 'FL'], [56, 'H'], [58, 'FR'],
  /* drop: a move every 2 beats */
  [60, 'H'], [62, 'L'], [64, 'FL'], [66, 'H'], [68, 'FR'], [70, 'L'], [72, 'H'], [74, 'FL'], [76, 'L'], [78, 'FR'], [80, 'H'], [82, 'L'], [84, 'H'], [86, 'L'],
  /* breakdown: slower, every 4 beats; at 55 s the second hold (low left), one free-hand pad (high right) */
  [88, 'H'], [92, 'L'], [96, 'FL'], [100, 'FR'], [104, 'H'], [108, 'FR'], [110, 'hold:low-left'], [112, 'H:1'],
  /* build 2 */
  [116, 'L'], [118, 'FL'], [120, 'H'], [122, 'FR'], [124, 'L'], [126, 'FL'], [128, 'H'], [130, 'FR'],
  /* final drop: a move every 2 beats; at 77 s the third hold (high left), one free-hand pad (low right) */
  [132, 'L'], [134, 'H'], [136, 'FL'], [138, 'H'], [140, 'FR'], [142, 'L'], [144, 'FL'], [146, 'H'], [148, 'FR'], [152, 'L'], [154, 'hold:high-left'], [156, 'L:1'], [158, 'FR'], [160, 'H'], [162, 'L'],
  /* ending: the last moves (the last lands at 87 s) */
  [164, 'FL'], [166, 'H'], [168, 'L'], [170, 'FR'], [172, 'H'], [174, 'L']
];
const CHART = (() => {
  const out = [];
  for (const [k, tok] of ROUTINE){
    const base = { beat: k, beatTime: beatTime(k) };
    if (tok.startsWith('hold:')){ const spot = tok.slice(5); out.push({ ...base, move: MOVE_OF_SPOT(spot), spot, pair: null, hold: true, beats: HOLD_BEATS }); continue; }
    const [name, side] = tok.split(':'), spots = side == null ? MOVES[MOVE_OF_TOKEN[name]].spots : [MOVES[MOVE_OF_TOKEN[name]].spots[+side]];
    for (const spot of spots) out.push({ ...base, move: MOVE_OF_TOKEN[name], spot, pair: spots.length > 1 ? k : null, hold: false, beats: 0 });
  }
  return out.sort((a, b) => a.beatTime - b.beatTime || SPOTS.findIndex(s => s[0] === a.spot) - SPOTS.findIndex(s => s[0] === b.spot));
})();
function MOVE_OF_SPOT(id){ return Object.keys(MOVES).find(m => MOVES[m].spots.includes(id)); }
export function buildChart(){ return CHART.map(e => ({ ...e })); }
export const CELEBRATE_AT = 87.6;

/* the move a pad asks of the child (a move card's name): the far reaches are the lean, HIGH and LOW are reach */
export const moveOf = (ev) => ev.move === 'farL' || ev.move === 'farR' ? 'lean' : 'reach';
/* what a round can earn a child: every pad Perfect, every hold held to the end */
export const MAX_PER_CHILD = CHART.reduce((s, e) => s + (e.hold ? HOLD_POINTS : POINTS.perfect), 0);

/* ---------- the schedule: the surprises (the times are the song's sections; the holds are the rest) ---------- */
export const SCHEDULE = [
  { at: at(1), kind: 'lights' },                       /* the party starts: the road and the string lights come up */
  { at: at(2), kind: 'road', pace: false },            /* the road lights up ahead: the arches start */
  { at: at(3), kind: 'drop' },                         /* the rush: confetti, a boom */
  { at: at(4), kind: 'moon' },                         /* the moon and the stars come out */
  { at: at(5), kind: 'tunnel', pace: false },          /* a tunnel of arches */
  { at: at(6), kind: 'fireworks' },
  { at: CELEBRATE_AT, kind: 'celebrate' }
];
/* the pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079), made from the chart: an action is an ASK (a phrase of pads: the first pad of a new move, or one every 3 s), cued 2 s ahead
   (the move card and the pads flying in); every scheduled surprise and every hold is a surprise. Zones are 25-35 s, the finale is the ending. */
export const ZONES = [
  { id: 'warm-up', t0: 0, t1: at(3), kind: 'zone', energy: 'warm' },
  { id: 'the-party', t0: at(3), t1: at(5), kind: 'zone', energy: 'peak' },
  { id: 'the-finish-line', t0: at(5), t1: 83, kind: 'zone', energy: 'peak' },
  { id: 'big-finish', t0: 83, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export function actions(){
  const acts = []; let lastT = -9, lastMove = null;
  for (const ev of buildChart()){
    if (acts.length && ev.beatTime === acts[acts.length - 1].t) continue;
    const move = moveOf(ev), gap = ev.beatTime - lastT;
    if (gap >= 3 - 1e-6 || (move !== lastMove && gap >= 2 - 1e-6)){ acts.push({ t: ev.beatTime, move }); lastT = ev.beatTime; lastMove = move; }
  }
  return acts;
}
export function timeline(){
  const moments = [], cues = [];
  for (const a of actions()){ moments.push({ t: a.t, move: a.move, kind: 'action' }); cues.push({ t: +(a.t - 2).toFixed(3), move: a.move }); }
  for (const s of SCHEDULE) if (s.pace !== false) moments.push({ t: s.at, move: s.kind, kind: 'surprise' });
  for (const e of CHART) if (e.hold) moments.push({ t: e.beatTime, move: 'hold', kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'reach', extra: ['lean'] }, cues };
}

/* ---------- the team's goal ---------- */
/* the team's goal bar fills at this many points for each child (its three stars at a third, two thirds and full: a child earns about 40 % of what a perfect round could earn) */
export const GOAL_PER_CHILD = Math.round(MAX_PER_CHILD * 0.4 / 5) * 5;

/* the camera: a constant zoom (so a bob never shows the picture's edge) and the beat's dip */
export const CAM = { zoom: 1.02, beat: 0.003, bob: 0.005 };
const FW_COLS = ['ui.gold', 'dusk.rose', 'sea.sunlit', 'toy.pink', 'space.nebula'];
/* the spot a pad lands on, in pixels */
const spotPx = (id, W, H) => [W * SPOT[id].x, H * SPOT[id].y];

export default {
  id: 'glow-beats', moods: ['move', 'team'], unit: 'points', name: 'Glow Beats', stars: 1, accent: color('space.nebula'), secs: ROUND,
  moves: ['reach', 'lean'],
  create(n){ return new GlowBeats(n); },
  timeline(){ return timeline(); }
};

class GlowBeats {
  constructor(players){
    this.players = players;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.score = each(() => 0); this.combo = each(() => 0); this.hits = each(() => 0); this.perfects = each(() => 0); this.misses = each(() => 0);
    this.chart = buildChart(); this.ptr = 0;                          /* (one shared chart, one pointer: one set of pads for every child) */
    this.pads = []; this.fw = [];
    this.total = 0; this.seen = each(() => false); this.stars = 0;
    this.t = 0; this.bt = 0; this.clock = new BeatClock(songPlayer);
    this.idle = 0; this.over = false; this.fired = new Set(); this.fin = false; this.hidePlayers = false;
    this.W = 1920; this.H = 1080;
    this.j = new Juice(); this.fx = null; this.avatars = new Avatars();
    this.reduced = reducedMotion(); this.rand = rng(77);
    this.wild = 0; this.calm = 0.6; this.moonK = 0; this.nextFw = 0; this.sfxAt = -9; this.flashK = 0;
  }

  /* the team's goal: so many points for each child who is playing (the shell makes the game for four seats; those who stand in view are the team) */
  get goal(){ let n = 0; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) n++; return GOAL_PER_CHILD * Math.max(1, n); }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _hands(i){
    const p = pose.players[i]; if (!p || !p.present) return [];
    return (pose.mouse.active ? [['R', p.hands.right]] : [['L', p.hands.left], ['R', p.hands.right]]).filter(([, h]) => h && Number.isFinite(h.x) && Number.isFinite(h.y));
  }

  step(dt, W, H){
    /* ONE clock for everything on the beat: where the song is as it is heard (less AUDIO_OUT); with no song running it runs on this frame's dt. `this.t` is the round's own clock (its length, nothing else).
       dt is the shell's, not clamped: the clamp below is for the things that animate (a long frame must not make them leap). */
    this.W = W; this.H = H;
    this.t += dt; this.bt = this.clock.step(dt); dt = Math.min(dt, 0.1);
    this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 13, reduced: this.reduced });
    this.fx.step(dt);
    if (this.t >= ROUND) this.over = true;
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){ const p = pose.players[i]; if (p && p.present) this.seen[i] = true; }
    this._events(W, H);
    this._spawn();
    this._judge(dt, W, H);
    this._scene(dt, W, H);
    for (const p of this.pads){ p.age += dt; for (const b of p.bursts) b.age += dt; p.bursts = p.bursts.filter(b => b.age < BURST_S); }
    this.pads = this.pads.filter(p => !(p.closed && p.age > 1.2));
    this.avatars.targets(this.pads.filter(p => !p.closed && this._armed(p)).map(p => ({ x: p.x, y: p.y, r: SPOT_R })));
    this.avatars.step(dt, this.players, this.combo.map(c => c >= COMBO_AT[1] ? 2 : c >= COMBO_AT[0] ? 1 : 0));
  }

  /* what happens at each time: surprises */
  _events(W, H){
    const t = this.bt, fire = (key) => { if (this.fired.has(key)) return false; this.fired.add(key); return true; };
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
      else if (s.kind === 'celebrate') this._celebrate(W, H);
    }
  }
  _kick(n){ if (!this.reduced) this.j.kick(n); }
  _celebrate(W, H){
    for (const [x, y] of [[0.2, 0.4], [0.5, 0.3], [0.8, 0.4]]) this.fx.confetti(W * x, H * y, 50, 1.4);
    this._kick(6); sfx.hooray?.(); this.flashK = 0.5;
  }

  /* a pad takes off FLIGHT_S before its beat, from the far end of the road (one shared set of pads: not one for each child) */
  _spawn(){
    const t = this.bt;
    while (this.ptr < this.chart.length && this.chart[this.ptr].beatTime - FLIGHT_S <= t){
      const ev = this.chart[this.ptr++];
      if (this.fin || t > ev.beatTime + WINDOWS.good + (ev.hold ? HOLD_S : 0)) continue;
      const sp = SPOT[ev.spot];
      this.pads.push({ ev, spot: ev.spot, x: sp.x, y: sp.y, beatT: ev.beatTime, endT: ev.beatTime + (ev.hold ? HOLD_S : 0), appearT: ev.beatTime - FLIGHT_S,
        hold: ev.hold, held: ev.hold ? Array.from({ length: MAX_PLAYERS }, () => 0) : null,
        state: 'live', hitAt: null, age: 0, closed: false, armedNow: false, by: new Map(), bursts: [], was: new Set(), stay: new Set() });
    }
  }
  /* may a hand touch this pad yet? (from EARLY s before its beat) */
  _armed(p){ return this.bt - this._late() >= p.beatT - EARLY; }
  _late(){ return pose.mouse.active ? 0 : TRACK_DELAY; }
  /* is a hand on this pad's spot? */
  _near(pad, h, W, H){ return Math.hypot((h.x - pad.x) * (W / H), h.y - pad.y) < SPOT_R * HIT_K; }

  /* a touch is judged by its time from the pad's beat. ANY child's hand counts on any pad (shared pads); each child is credited once for a pad. A hold is judged by the time a hand stays on its head. */
  _judge(dt, W, H){
    const te = this.bt - this._late();
    for (const pad of this.pads){
      if (pad.closed) continue;
      if (pad.hold){ this._judgeHold(pad, te, dt, W, H); continue; }
      if (te > pad.beatT + WINDOWS.good){ this._close(pad); continue; }
      if (this.fin || te < pad.beatT - EARLY) continue;
      const first = !pad.armedNow;
      pad.armedNow = true;
      for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
        for (const [side, h] of this._hands(i)){
          const key = i + side, inNow = this._near(pad, h, W, H);
          if (first && inNow){ pad.was.add(key); pad.stay.add(key); continue; }         /* (a hand already resting there when the pad became touchable does not score by itself) */
          if (!inNow){ pad.stay.delete(key); pad.was.delete(key); continue; }
          const entered = !pad.was.has(key), onBeat = pad.stay.has(key) && Math.abs(te - pad.beatT) <= WINDOWS.perfect;
          pad.was.add(key);
          if ((entered || onBeat) && !pad.by.has(i)) this._hit(pad, i, rate(te - pad.beatT), W, H);
        }
      }
    }
  }
  _judgeHold(pad, te, dt, W, H){
    if (te >= pad.endT){ this._endHold(pad, W, H); return; }
    if (this.fin || te < pad.beatT) return;
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      if (!this._hands(i).some(([, h]) => this._near(pad, h, W, H))) continue;
      pad.held[i] += dt;
      const pts = HOLD_POINTS * dt / HOLD_S;
      this.score[i] += pts; this.total += pts;
    }
    this._stars();
  }
  /* the hold is over: a small burst in the colour of each child who held it, a pop-up with what they earned; a hold nobody touched just fades */
  _endHold(pad, W, H){
    pad.closed = true; pad.age = 0;
    const x = pad.x * W, y = pad.y * H, R = SPOT_R * H;
    let any = false, n = 0;
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      if (!this._here(i) && pad.held[i] <= 0) continue;
      const frac = clamp(pad.held[i] / HOLD_S, 0, 1);
      if (frac > 0){
        any = true; n++;
        pad.by.set(i, frac); pad.bursts.push({ i, age: 0 });
        if (frac >= 0.5){ this.hits[i]++; this.combo[i]++; } else { this.misses[i]++; this.combo[i] = 0; }
        this.j.score(clamp(x + (i - 1.5) * R * 0.9, W * 0.05, W * 0.95), Math.max(y - R * 1.45, H * 0.15 + 100), Math.round(HOLD_POINTS * frac), { color: PLAYER_COLORS[i], level: 1 });
      } else if (this._here(i)){ this.misses[i]++; this.combo[i] = 0; }
    }
    pad.state = any ? 'hit' : 'miss'; pad.hitAt = this.bt;
    if (any) sfx.twinkle?.();
  }
  /* the window is over: a pad nobody touched fades away softly; a child who did not touch a pad it was there for loses nothing (a streak quietly ends) */
  _close(pad){
    pad.closed = true; pad.age = 0;
    if (pad.state === 'live'){ pad.state = 'miss'; pad.hitAt = this.bt; }
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i) && !pad.by.has(i)){ this.misses[i]++; this.combo[i] = 0; }
  }
  _hit(pad, i, rating, W, H){
    pad.by.set(i, rating);
    const pts = POINTS[rating];
    if (pad.state === 'live'){ pad.state = 'hit'; pad.hitAt = this.bt; }
    this.score[i] += pts; this.hits[i]++; this.total += pts; this._stars();
    if (rating === 'perfect' || rating === 'great'){ this.combo[i]++; if (rating === 'perfect') this.perfects[i]++; }
    const c = this.combo[i], level = c >= COMBO_AT[1] ? 3 : c >= COMBO_AT[0] ? 2 : 1, x = pad.x * W, y = pad.y * H, R = SPOT_R * H;
    pad.bursts.push({ i, age: 0 });
    /* (one pop-up per child at a time, a little to the side of the others' when several children hit one pad, never up into the score pills and the clock at the top) */
    this.j.pops = this.j.pops.filter(q => q.who !== i);
    this.j.score(clamp(x + (i - 1.5) * R * 0.9, W * 0.05, W * 0.95), Math.max(y - R * 1.45, H * 0.15 + 100), pts, { color: PLAYER_COLORS[i], level });
    const pop = this.j.pops[this.j.pops.length - 1]; if (pop) pop.who = i;
    if (this.t - this.sfxAt > 0.09){ this.sfxAt = this.t; sfx.pop?.(rating === 'perfect' ? 0.1 : 0.25, 0); }
  }
  /* the goal bar's three stars (a third, two thirds, full): a little celebration each time one lights */
  _stars(){
    const n = Math.min(3, Math.floor(this.total / (this.goal / 3) + 1e-9));
    if (n > this.stars){ this.stars = n; sfx.gold?.(); this._kick(4); if (this.fx && !this.fin) this.fx.confetti(this.W * 0.5, this.H * 0.12, 24, 1); }
  }

  /* the party's own state: where each look has got to, fireworks */
  _scene(dt, W, H){
    const t = this.bt, lerp = (cur, want, rate) => cur + (want - cur) * Math.min(1, rate * dt);
    const wild = t < at(2) ? 0 : t < at(3) ? 0.3 : t < at(4) ? 1 : t < at(5) ? 0 : t < at(6) ? 0.3 : t < at(7) ? 1 : t < CELEBRATE_AT ? 0.7 : 1;
    const calm = t < at(1) ? 0.6 : t >= at(4) && t < at(5) ? 0.8 : 0;
    this.wild = lerp(this.wild, wild, 2); this.calm = lerp(this.calm, calm, 1.5);
    this.moonK = lerp(this.moonK, t >= at(4) ? 1 : 0, 0.7);
    this.flashK = Math.max(0, this.flashK - dt / 0.5);
    for (const f of this.fw) f.k += dt / 1.1; this.fw = this.fw.filter(f => f.k < 1);
    if (this.fx && !this.fin && t >= at(6) && t < at(7) && t >= this.nextFw){
      const x = 0.12 + 0.76 * this.rand(), y = 0.14 + 0.16 * this.rand(), col = FW_COLS[Math.floor(this.rand() * FW_COLS.length)];
      this.fw.push({ x, y, k: 0, col }); this.fx.sparkle(x * W, y * H, col, 8);
      this.nextFw = t + 1.0;
    }
  }

  /* ---------- the end of the round (0087): everything bursts, the pads that are left fade ---------- */
  finish(W, H){
    if (this.fin) return;
    this.fin = true;
    for (const p of this.pads) if (!p.closed){ p.closed = true; p.age = 0; if (p.state === 'live'){ p.state = 'miss'; p.hitAt = this.bt; } }
    if (this.fx){ this.fx.confetti(W * 0.5, H * 0.3, 60, 1.6); this.fx.confetti(W * 0.2, H * 0.4, 30, 1.2); this.fx.confetti(W * 0.8, H * 0.4, 30, 1.2); }
    this.flashK = 0.4;
  }
  holdStep(dt, W, H){
    if (!this.fin) this.finish(W, H);
    this.t += dt; this.bt = this.clock.step(dt); dt = Math.min(dt, 0.1); this.W = W; this.H = H;
    this.j.step(dt); this.fx && this.fx.step(dt);
    for (const p of this.pads){ p.age += dt; for (const b of p.bursts) b.age += dt; p.bursts = p.bursts.filter(b => b.age < BURST_S); }
    this.pads = this.pads.filter(p => p.age < 1.2);
    for (const f of this.fw) f.k += dt / 1.1; this.fw = this.fw.filter(f => f.k < 1);
    this.flashK = Math.max(0, this.flashK - dt / 0.5);
    this.avatars.step(dt, this.players);
  }
  /* the world moves behind How to play and Ready, Set, GO! (no clock, no pads, no score) */
  startStep(dt){ this.idle += dt; }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const over = this.t >= ROUND - 0.001, bt = this.bt, reduced = this.reduced;
    /* (before the round the road cruises on the intro's beat; the idle clock wraps at 8 s = 16 beats so it stays inside the intro) */
    const st = { t: bt > 0 ? bt : this.idle % 8, grid: SONG, reduced, wild: this.wild, calm: over ? 0 : this.calm, moon: this.moonK };
    /* THE CAMERA (the scenery only: the pads and the hands stay where they can be touched): a constant small zoom so its edges never show and a dip on every beat (a bar's first one deeper). The road is straight and
       flat, so there is no lean. Still when reduced motion is asked for. */
    const beat = reduced || bt <= 0 ? 0 : accentPulse(bt, SONG), cx = W / 2, cy = H * FLY.y;
    c.save();
    if (!reduced){
      const z = CAM.zoom + CAM.beat * beat;
      c.translate(cx, cy + H * CAM.bob * beat); c.scale(z, z); c.translate(-cx, -cy);
    }
    party(c, W, H, st);
    c.restore();
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    for (const f of this.fw) firework(c, f.x * W, f.y * H, H * 0.13, clamp(f.k, 0, 1), f.col);
    const R = SPOT_R * H;
    /* the eight empty sockets, always */
    for (const [id] of SPOTS){ const [x, y] = spotPx(id, W, H); drawSocket(c, x, y, R); }
    /* the pads, far to near, the snakes' tubes under every head. A pad is solid at every size; it lands (stops dead) on its beat; a hit is one small burst in the hitter's colour; a miss fades away softly. */
    const flying = this.pads.filter(p => !p.closed && p.state === 'live').sort((a, b) => padFlight(bt, a.beatT) - padFlight(bt, b.beatT));
    for (const p of this.pads) if (p.hold && p.state === 'live' && !p.closed){ const s = snakeAt(bt, p.beatT); drawSnake(c, W, H, p.x, p.y, R, s.eH, s.eT, s.marks); }
    for (const p of flying){
      const e = padFlight(bt, p.beatT), [x, y] = flyPoint(W, H, p.x, p.y, e);
      drawSolidPad(c, x, y, R * e);
    }
    for (const p of this.pads){
      const [x, y] = spotPx(p.spot, W, H);
      if (p.state === 'hit'){ drawHitPad(c, x, y, R, clamp((bt - p.hitAt) / BURST_S, 0, 1)); }
      else if (p.state === 'miss') drawSolidPad(c, x, y, R, clamp((bt - p.hitAt) / MISS_FADE, 0, 0.999));
      for (const b of p.bursts) smallBurst(c, x, y, R, PLAYER_COLORS[b.i], b.age / BURST_S);
    }
    this.j.draw(c, H);
    if (this.fx) this.fx.draw(c);
    if (shook) c.restore();
    if (this.flashK > 0){ c.save(); c.globalAlpha = this.flashK * 0.25; c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, H); c.restore(); }
    /* the hands go on top of everything, so a child never loses them (and are gone behind the results stage, 0088) */
    this.avatars.drawMitts(c, W, H, this.players);
  }

  /* ---------- the shell's side ---------- */
  /* the move card in force: the first move at the start, then the lean for the first far moves */
  card(){
    const t = this.bt, far = Math.min(...CHART.filter(e => moveOf(e) === 'lean').map(e => e.beatTime));
    return t < 6 ? 'reach' : t >= far - 2.6 && t < far + 3.4 ? 'lean' : null;
  }
  howTo(){ return { move: 'reach', text: 'Tap the pads on the beat!' }; }
  hud(){
    /* (the owner, 2026-12-08: no goal bar, no hint words and no big-moment captions during play: only the pads, the music and the dancing; the team's goal still decides the stars on the results stage) */
    return { score: this.score.map(s => Math.round(s)), showLives: false, scoreStyle: 'face' };
  }
  pausable(){ return false; }
  /* one row for each child who played, quiet: the numbers are the team's, the shell shows one shared stand (0088) */
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !(pose.players[i] && pose.players[i].present)) continue;
      rows.push({ label: `Player ${i + 1}`, value: Math.round(this.score[i]), color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  /* one team: nobody beats anybody */
  winner(){ return null; }
  teamTotal(){ return Math.round(this.total); }
  value(){ return Math.round(this.total); }
  summary(n){
    const hits = this.hits.slice(0, this.players).reduce((a, b) => a + b, 0);
    if (hits <= 0) return null;
    return `${n > 1 ? 'Together you' : 'You'} lit up ${hits} ${hits === 1 ? 'pad' : 'pads'}!`;
  }

  /* for the playtest rig and the tests: the pads that can still be hit (the same set for every child: the pads are shared) */
  padsFor(i){ return this.pads.filter(p => !p.closed && p.state !== 'miss'); }
}
