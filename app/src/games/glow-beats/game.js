/* Glow Beats (LABS, a move-to-music rhythm game and a TEAM game; its brief: docs/glow-beats/README.md, "Fly-in, 4 moves, snake holds (owner, 2026-12-09)"): a night-time glow party on a glowing road that carries you
   FORWARD with the song, completely straight and flat, one row a beat. Glowing orange HEX pads fly in down the road from its far end and stop dead on their spot exactly on a beat of the song; a hand that touches the
   pad on the beat scores. Nothing is ever lost: a pad nobody touched just fades away softly.

   EIGHT FIXED SPOTS, FIVE MOVES (owner, 2026-12-09). Pads only ever appear at the eight spots (fractions of the screen), two spots to a move: HIGH (top, left and right, 0.24 H apart), LOW (bottom, the same), FAR LEFT (the left
   edge, one above the other), FAR RIGHT and SIDES (one hand on each far upper spot). The eight empty sockets always show faintly. ONE shared set of pads for every child (1 to 4): any child's hand counts on any pad, a hit bursts in the hitter's own colour, and
   each pad credits each child who touches it on time. One team total, one goal bar with three stars (the shell's), winner() is null, the results stage shows one shared stand.
   Every pad is orange (thing.orange); no bonus pads, no stars, no ribbons, no claps.

   THE FLY-IN. A pad starts small at the far end of the road and flies in a straight line at constant screen speed for FLIGHT_BEATS (4) beats, growing, and stops dead on its spot exactly on its beat (the BeatClock: the
   song as it is heard, less AUDIO_OUT). In flight it is the landed pad, only smaller: full opacity, no trail, no ghost, no flash, no pulse, no landing pop. A hit is one small clean burst (BURST_S, 0.4 s).
   THE SNAKE HOLD. An orange hex head with a solid orange tube tail running back along its flight line toward the end of the road; the tail is as long as the hold (HOLD_BEATS, 4 beats). The head lands on its beat, the tail
   keeps sliding in and is swallowed by the head, and at the hold's end a small burst. A child earns HOLD_POINTS in proportion to the time their hand stayed on the head (a hand that leaves early keeps what it earned).
   A hold is a DOUBLE hold: both hands, two snakes on the high (or low) pair.

   THE SONG (an original kids' dance-pop song, 0080: audio/songs.js 'glow-beats', docs/songs/glow-beats.plan.json) is the master: the round is as long as the song, every stage and surprise starts on one of its
   sections, and the CHART (a pure function of the song's beat grid) puts every pad exactly on a beat of the grid (audio/beat.js).
     0-30 s           the owner's opening (DANCE): up x4, down x4, up x2, down x2, (a 2-beat rest) hold up (both hands) at 15 s, sides x4; then BUILD (22 s): up x2, down x2, hold up at 26 s, down
     Drop 30-44       CHORUS: UP on the drop, up x4, down x3, a rest, left, left, (a rest) right, right: a move every 2 beats (MOVE_GAP)
     Breakdown 44-58  the breather (the moon): swaying left, up, right, up, a move every 4 beats; a double hold low at 54 s
     Build 2 58-66    a tunnel of arches; BUILD again
     Final drop 66-82 fireworks; CHORUS again, UP on the drop, with a double hold at 77 s before right, right
     Ending 82-90     sides x2, down x2, up x2: the last lands at 87 s, arms up into the celebration
   THE HEAT (2026-12-29, the playtest for grown-ups). The dance above is the easy round, and all a beginner ever gets. Each run of pads the team lights on the beat turns the heat up a step, and extra pads land between the dance's
   moves: one now and then, one between every two moves, a two-handed move there (a move on every beat), each hand in a different place, and with two or more playing two moves at once. A run of misses turns it down again (HEAT, extrasOf).
   THE TIMING. dt is the touch's time from the pad's beat, less TRACK_DELAY (the tracker reports a hand about that long after it was there; none for the mouse): within 0.12 s Perfect (3), within 0.25 s
   Great (2), any other touch from EARLY s before the beat until 0.45 s after it Good (1). A hand scores when it ENTERS the pad's spot (or is on it at the beat), so a hand resting on a spot does not hand out a free Good. */
import { color, Juice, clamp, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, songById, pickedSong, songPlayer, accentPulse, BeatClock, AUDIO_OUT, createFx, Avatars, reaches } from '../../../kit/index.js';
import { party, firework, SPOT_R, FLY, BURST_S, flightE, flyPoint, drawSocket, drawSolidPad, drawHitPad, smallBurst, bigBurst, drawSnake } from './glow-party.js';
import { cover } from './cover.js';

const SONG = songById('glow-beats');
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
/* The HIGH pair and the LOW pair sit PAIR_GAP of the screen's HEIGHT apart, centred (owner, 2026-12-09: as close together as the two pads of each side pair, 0.24 H), so their x is 0.5 +- PAIR_GAP / 2 / aspect:
   about 0.4325 and 0.5675 on 16:9, and the same 0.24 H apart on any screen. SPOTS holds the 16:9 numbers; spotX(id, aspect) is the x for the screen the game is on (the game uses it). A pad is 2 * SPOT_R = 0.2 H wide,
   so two pads of a pair never touch. */
export const PAIR_GAP = 0.24;
const PAIR_IDS = new Set(['high-left', 'high-right', 'low-left', 'low-right']);
export const spotX = (id, aspect = 16 / 9) => !PAIR_IDS.has(id) ? SPOT[id].x : +(0.5 + (id.endsWith('left') ? -1 : 1) * PAIR_GAP / 2 / aspect).toFixed(6);
export const SPOTS = [
  ['high-left', 0.4325, 0.21, 1], ['high-right', 0.5675, 0.21, 1],
  ['low-left', 0.4325, 0.86, 2], ['low-right', 0.5675, 0.86, 2],
  ['far-left-up', 0.10, 0.38, 3], ['far-left-down', 0.10, 0.62, 3],
  ['far-right-up', 0.90, 0.38, 4], ['far-right-down', 0.90, 0.62, 4]
];
export const SPOT = Object.fromEntries(SPOTS.map(([id, x, y, n]) => [id, { id, x, y, move: n }]));
/* the moves: each is two of the eight spots (the left or upper one first). SIDES (the fifth, owner 2026-12-09): one hand each side, arms out wide, on the two upper far spots (existing spots, no new ones) */
export const MOVES = {
  high: { n: 1, spots: ['high-left', 'high-right'] },
  low: { n: 2, spots: ['low-left', 'low-right'] },
  farL: { n: 3, spots: ['far-left-up', 'far-left-down'] },
  farR: { n: 4, spots: ['far-right-up', 'far-right-down'] },
  sides: { n: 5, spots: ['far-left-up', 'far-right-up'] }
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
/* a hand this far down a child's own reach (0 its top, 1 its knees) or higher is up high enough for a HIGH pad (the playtest, 2026-12-16) */
export const HIGH_REACH = 0.12;
/* SIDES is wider than any one person's arms (0.8 of the picture; a grown-up's reach about 0.35), so a hand held out to that side, this many arm lengths from the body's middle and no lower than about the shoulders (this far down their reach), counts as on its far pad */
export const WIDE_REACH = 1, SHOULDER = 0.45;
export const HIT_K = 1.15;                            /* a touch counts this far from the spot's middle, in pad radii: generous for little hands, and never on two pads at once */
export const MISS_FADE = 0.4;
/* The tracker reports a hand later than it was there: the camera hands over a picture about every 33 ms and a look takes about 25 to 35 ms (docs/tracking-trial.md, docs/ir-pose-test.md), so the hand the
   game reads is about 70 to 80 ms old. A child who puts their hand on the pad exactly on the beat is read that much late, so every touch from a tracked hand is judged TRACK_DELAY earlier. The mouse has none. */
export const TRACK_DELAY = 0.08;
/* THE LEARNED DELAY. How late a hand is read depends on the camera, the computer and the TV's speakers, so TRACK_DELAY is only the first guess: after every LEARN.run touches the delay moves half-way to the middle one of
   their times from the beat. It is one number for everyone (it is the room's, not a player's), kept from round to round while the app is open. Touches far from the beat (LEARN.near) teach nothing. */
export const LEARN = { run: 16, near: 0.2, min: 0.03, max: 0.26 };
export const delay = { s: TRACK_DELAY };

/* the rating of a touch `dt` seconds from the pad's beat (negative: early), or null when it is too late (or, for a miss, never) */
export function rate(dt){
  const a = Math.abs(dt);
  if (a <= WINDOWS.perfect) return 'perfect';
  if (a <= WINDOWS.great) return 'great';
  return dt <= WINDOWS.good ? 'good' : null;
}

/* where a flying pad is: the share of the way (and of the size) e, at time t, of a pad that lands on `beatT` (constant speed from the far end of the road; exactly 1 from its beat on) */
export const padFlight = (t, beatT, P = null) => P ? flightE(t, beatT - P.flightS, P.flightS) : flightE(t, beatT - FLIGHT_S, FLIGHT_S);
/* the snake hold's shape at time t: its head's flight share eH, the end of its tail eT, and the flight shares of the marks (every half beat of the tube) that flow in with it */
export function snakeAt(t, beatT, P = null){
  const fs = P ? P.flightS : FLIGHT_S, spb = P ? P.spb : SPB, hs = P ? P.holdS : HOLD_S, t0 = beatT - fs, marks = [];
  for (let j = 0; j <= HOLD_BEATS * 2; j++) marks.push(flightE(t, t0 + j * spb / 2, fs));
  return { eH: flightE(t, t0, fs), eT: flightE(t, t0 + hs, fs), marks };
}

/* ---------- the chart ----------
   buildChart(): [{ beat, beatTime, move, spot, pair, hold, beats }] sorted by time, the same every round and the same for every child (one shared set of pads). A MOVE is two pads on one beat (pair: its beat); a hold
   (hold: true, beats: HOLD_BEATS) is one pad on one spot, and a double hold (both hands) is two of them on one beat. Everything lands on a beat of the song's grid; at most two moves are in the air at once (a test checks it).

   THE DANCE is written as PHRASES (owner, 2026-12-09, "what a dance should look like"): [name, how many times, beats between the moves (optional: MOVE_GAP)] or ['rest', beats]. The names:
     up (HIGH, both hands up)  down (LOW, both hands down)  left (FAR LEFT pair)  right (FAR RIGHT pair)  sides (one hand each side, arms out wide)
     holdUp / holdDown (BOTH hands hold a snake, on the high pair / on the low pair, HOLD_BEATS beats; the next move lands HOLD_BEATS + MOVE_GAP after it) */
export const MOVE_GAP = 2;                            /* beats between one move and the next (2 = a move a second at 120 bpm; set 1 for a move on every beat) */
export const DANCE_START = 4;                         /* the beat the first move lands on (a pad flies FLIGHT_BEATS, so the first pads take off as the round starts) */
/* THE ROUTINES (the owner, 2026-12-29: "I want glow beats to feel like you're dancing to the beat", and yes to short routines that return with each chorus, with a big move on every drop). The song goes
   build, drop twice, and so does the dance: the same 16 beats lead into both drops (hold up, down... UP!, the arms thrown up exactly on the drop), and the same chorus follows. The chorus is the end of the owner's opening. */
const BUILD = [['up', 2], ['down', 2], ['holdUp', 1], ['down', 1]];
const CHORUS = [['up', 4], ['down', 3], ['rest', 2], ['left', 2]];
export const DANCE = [
  /* the owner's opening (2026-12-09): "Both hands go up, up, up, up / then both hands go down, down, down, down / then up, up / down, down, / hold up for 4 beats / left+right (one hand each side) 4 times / hold up for 4 beats / up, up, up, up / down, down, down".
     Those nine phrases, in that order, run to 36 s; the 2-beat rest and the rest of BUILD (up x2, down x2 before the second hold, one down after it) are the only additions */
  ['up', 4], ['down', 4], ['up', 2], ['down', 2], ['rest', 2], ['holdUp', 1], ['sides', 4],
  ...BUILD,                                                        /* 22 s */
  ...CHORUS, ['rest', 2], ['right', 2], ['rest', 2],               /* the drop, 30 s */
  ['left', 1, 4], ['up', 1, 4], ['right', 1, 4], ['up', 1, 4], ['sides', 1, 4], ['holdDown', 1], ['sides', 1],   /* the breakdown, 44 s: swaying side to side, a move every 4 beats, then a low hold */
  ...BUILD,                                                        /* 58 s */
  ...CHORUS, ['rest', 2], ['holdUp', 1], ['right', 2],                 /* the final drop, 66 s: a hold where the chorus had its rest */
  ['sides', 2], ['down', 2], ['up', 2]                             /* the ending, 82 s: arms up on the last pad, 87 s */
];
const DANCE_MOVE = { up: 'high', down: 'low', left: 'farL', right: 'farR', sides: 'sides' };
const DANCE_HOLD = { holdUp: 'high', holdDown: 'low' };
/* lays a dance (phrases) on a song's beat grid (bt: the time of beat k) */
function layDance(dance, bt){
  const out = []; let k = DANCE_START;
  for (const [name, n, gap = MOVE_GAP] of dance){
    if (name === 'rest'){ k += n; continue; }
    for (let i = 0; i < n; i++){
      const base = { beat: k, beatTime: bt(k) };
      if (DANCE_HOLD[name]){
        for (const spot of MOVES[DANCE_HOLD[name]].spots) out.push({ ...base, move: DANCE_HOLD[name], spot, pair: null, hold: true, beats: HOLD_BEATS });
        k += HOLD_BEATS + MOVE_GAP;
      } else {
        const move = DANCE_MOVE[name];
        for (const spot of MOVES[move].spots) out.push({ ...base, move, spot, pair: k, hold: false, beats: 0 });
        k += gap;
      }
    }
  }
  return out.sort((a, b) => a.beatTime - b.beatTime || SPOTS.findIndex(s => s[0] === a.spot) - SPOTS.findIndex(s => s[0] === b.spot));
}
const CHART = layDance(DANCE, beatTime);
export function buildChart(){ return CHART.map(e => ({ ...e })); }
export const CELEBRATE_AT = 87.6;

/* ---------- the heat: extra pads for a team that is doing well ----------
   extrasOf(chart, bt): one entry for each gap between two moves of the dance, landing in its middle: { beat, beatTime, every, side, moves }. `moves` are the moves (one or two) that share no place with the move before or
   the move after, so the hands have to leave and come back. Which of an entry's pads come is the heat's say as they take off (extraSpots). None beside a hold (both hands are busy, then a breath). */
export const HEAT = { from: 15, run: 12, up: 0.7, down: 0.35, max: 4, crowd: 5 };   /* first judged at `from` s (the first 15 s teach the main move), then after every `run` pads: this share or more lit, up; this or less, down (_warm). `max` for one player, `crowd` for more */
const BESIDE = { high: ['low', 'sides'], low: ['high', 'sides'], sides: ['high', 'low'], farL: ['high', 'low'], farR: ['high', 'low'] };
export function extrasOf(chart, bt){
  const moves = chart.filter((e, i) => !i || e.beat !== chart[i - 1].beat), out = [];
  moves.slice(1).forEach((b, i) => {
    const a = moves[i];
    if (a.hold || b.hold || b.beat - a.beat < 2) return;
    const beat = a.beat + Math.floor((b.beat - a.beat) / 2), n = out.length,
      free = BESIDE[a.move].filter(m => BESIDE[b.move].includes(m));
    out.push({ beat, beatTime: bt(beat), every: n % 2 === 0, side: (n >> 1) % 2, moves: n % 4 < 2 ? free : free.slice().reverse() });
  });
  return out;
}
/* the pads [move, spot] of an extra at this heat: 1 one pad at every other gap, 2 one pad at every gap, 3 a two-handed move, 4 each hand in a different move's place, 5 two whole moves at once (for two or more players) */
export function extraSpots(x, heat){
  const [a, b = a] = x.moves, one = (m, k) => [m, MOVES[m].spots[k]];
  if (heat < 1 || heat < 2 && !x.every) return [];
  if (heat < 3) return [one(a, x.side)];
  return heat < 5 ? [one(a, 0), one(heat < 4 ? a : b, 1)] : x.moves.flatMap(m => [one(m, 0), one(m, 1)]);
}

/* ---------- the songs (the song picker, owner 2026-12-17: "When I select glow beats, it should bring me to a menu where I can pick different songs") ----------
   The shell shows the picker (ui/loading/song-picker.js) for a game that lists `songs`, and the game is made with the picked one (create(n, { song })). A song with Glow Beats' shape (eight sections, 120 bpm: 'glow-beats',
   'glow-sky-high', 'glow-moon-bounce') gets the owner's dance beat for beat, and its surprises on its own sections. Any other song (another game's or a theme's) gets the same chart SNAPPED to its own beat grid
   (snapChart: every pad at the nearest beat to its time in Glow Glow), and its surprises at Glow Beats' section times.
*/
export const SONG_LIST = [
  { id: 'glow-beats', name: 'Glow Glow', colour: 'thing.orange' },
  { id: 'glow-sky-high', name: 'Sky High', colour: 'touch.skyBlue' },
  { id: 'glow-moon-bounce', name: 'Moon Bounce', colour: 'touch.grape' },
  { id: 'pop-party', name: 'Bubble Pop', colour: 'touch.lagoon' },
  { id: 'keep-it-up', name: 'Bounce Along', colour: 'touch.bubblegum' }
].filter(e => songById(e.id));
/* (Only 120 bpm songs: the owner's dance sits exactly on the pacing rules' edges (a move 5 s apart, surprises 10 and 15 s apart), so a song at another tempo, whose beats fall up to half a beat away,
   breaks them. Neon Night (118), Summer (105), Winter (92) and Ninja Course (153) were tried (2026-12-17); a slower or faster song needs a dance of its own.) */
const PART_TIMES = SONG.sections.map(s => s.t0);
/* the owner's chart moved onto another song's grid: every pad keeps its time to the nearest beat of that song, so the dance keeps its pacing (a move about every second, the holds and surprises where they were) */
export function snapChart(spb, firstBeat){
  /* each beat of the chart (a move's pair or a double hold lands together) goes to the beat just before or just after its time, whichever keeps its gap from the beat before closest to Glow Glow's (rather shorter than longer)
     (the pacing rules count the gaps), a little weighted to staying near its own time */
  const out = [], kOf = new Map(); let prevT = null, prevK = null;
  for (const e of CHART){
    if (!kOf.has(e.beat)){
      const x = (e.beatTime - firstBeat) / spb, lo = Math.floor(x + 1e-9), cands = [lo, lo + 1];
      const gapErr = (k) => prevK == null ? 0 : (k - prevK) * spb - (e.beatTime - prevT), cost = (k) => Math.max(3 * gapErr(k), -gapErr(k)) + 0.5 * Math.abs(k - x) * spb;   /* (a longer gap costs three times a shorter one: the pacing rules cap the gaps) */
      const k = cands.filter(k => prevK == null || k > prevK).sort((a, b) => cost(a) - cost(b))[0] ?? prevK + 1;
      kOf.set(e.beat, k); prevT = e.beatTime; prevK = k;
    }
    const k = kOf.get(e.beat);
    out.push({ ...e, beat: k, beatTime: +(firstBeat + k * spb).toFixed(4), pair: e.pair == null ? null : k });
  }
  return out;
}
const PLANS = new Map();
/* everything that depends on the song, for one song (cached): the grid, the chart, the surprises, the goal */
export function planFor(songId = 'glow-beats'){
  const song = songById(songId) || SONG, id = song === SONG ? 'glow-beats' : songId;
  if (PLANS.has(id)) return PLANS.get(id);
  const spb = 60 / song.bpm, bt = (k) => +(song.firstBeat + k * spb).toFixed(4);
  const shaped = song.sections && song.sections.length === SONG.sections.length && Math.abs(song.bpm - SONG.bpm) < 1;
  const parts = shaped ? song.sections.map(s => s.t0) : PART_TIMES, at = (i) => parts[i];
  const chart = id === 'glow-beats' ? CHART : shaped ? layDance(DANCE, bt) : snapChart(spb, song.firstBeat);
  const celebrateAt = id === 'glow-beats' ? CELEBRATE_AT : +(chart[chart.length - 1].beatTime + 0.6).toFixed(3);
  const maxPerChild = chart.reduce((s, e) => s + (e.hold ? HOLD_POINTS : POINTS.perfect), 0);
  const plan = Object.freeze({ id, song, round: song.secs, spb, flightS: FLIGHT_BEATS * spb, holdS: HOLD_BEATS * spb, at, chart, extras: extrasOf(chart, bt), celebrateAt, schedule: scheduleOf(at, celebrateAt), zones: zonesOf(at, song.secs),
    maxPerChild, goalPerChild: Math.round(maxPerChild * 0.4 / 5) * 5 });
  PLANS.set(id, plan);
  return plan;
}

/* the move a pad asks of the child (a move card's name): the far reaches are the lean, HIGH and LOW are reach */
export const moveOf = (ev) => ev.move === 'farL' || ev.move === 'farR' || ev.move === 'sides' ? 'lean' : 'reach';
/* what a round can earn a child: every pad Perfect, every hold held to the end */
export const MAX_PER_CHILD = CHART.reduce((s, e) => s + (e.hold ? HOLD_POINTS : POINTS.perfect), 0);

/* ---------- the schedule: the surprises (the times are the song's sections; the holds are the rest) ---------- */
const scheduleOf = (at, celebrateAt) => [
  { at: at(1) / 2, kind: 'lights' },                       /* the party starts: the road and the string lights come up */
  { at: at(2), kind: 'road', pace: false },            /* the road lights up ahead: the arches start */
  { at: at(3), kind: 'drop' },                         /* the rush: confetti, a boom */
  { at: at(4), kind: 'moon' },                         /* the moon and the stars come out */
  { at: at(5), kind: 'tunnel', pace: false },          /* a tunnel of arches */
  { at: at(6), kind: 'fireworks' },
  { at: celebrateAt, kind: 'celebrate' }
];
export const SCHEDULE = scheduleOf(at, CELEBRATE_AT);
/* the pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079), made from the chart: an action is an ASK (a phrase of pads: the first pad of a new move, or one every 3 s), cued 2 s ahead
   (the move card and the pads flying in); every scheduled surprise and every hold is a surprise. Zones are 25-35 s, the finale is the ending. */
const zonesOf = (at, round) => [
  { id: 'warm-up', t0: 0, t1: at(3), kind: 'zone', energy: 'warm' },
  { id: 'the-party', t0: at(3), t1: at(5), kind: 'zone', energy: 'peak' },
  { id: 'the-finish-line', t0: at(5), t1: 83, kind: 'zone', energy: 'peak' },
  { id: 'big-finish', t0: 83, t1: round, kind: 'finale', energy: 'finale' }
];
export const ZONES = zonesOf(at, ROUND);
export function actions(chart = CHART){
  const acts = []; let lastT = -9, lastMove = null;
  for (const ev of chart){
    if (acts.length && ev.beatTime === acts[acts.length - 1].t) continue;
    const move = moveOf(ev), gap = ev.beatTime - lastT;
    if (gap >= 3 - 1e-6 || (move !== lastMove && gap >= 2 - 1e-6)){ acts.push({ t: ev.beatTime, move }); lastT = ev.beatTime; lastMove = move; }
  }
  return acts;
}
export function timeline(songId){
  const P = songId ? planFor(songId) : null, chart = P ? P.chart : CHART, sched = P ? P.schedule : SCHEDULE, zones = P ? P.zones : ZONES, secs = P ? P.round : ROUND;
  const moments = [], cues = [];
  /* (times to the hundredth: a song's measured tempo is a hair off 120 bpm, and ten beats must still read as the 5 s they are) */
  for (const a of actions(chart)){ const t = +a.t.toFixed(2); moments.push({ t, move: a.move, kind: 'action' }); cues.push({ t: +(t - 2).toFixed(3), move: a.move }); }
  for (const s of sched) if (s.pace !== false) moments.push({ t: s.at, move: s.kind, kind: 'surprise' });
  /* (a hold just before a drop is that drop's wind-up: the two are one surprise, counted at the drop) */
  const windUp = (e) => sched.some(s => (s.kind === 'drop' || s.kind === 'fireworks') && s.at > e.beatTime && s.at - e.beatTime < 5);
  for (const e of chart) if (e.hold && e.spot === MOVES[e.move].spots[0] && !windUp(e)) moments.push({ t: e.beatTime, move: 'hold', kind: 'surprise' });   /* (a double hold is one surprise) */
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs, short: true, zones: zones.map(z => ({ ...z })), moments, moves: { main: 'reach', extra: ['lean'] }, cues };
}

/* ---------- the team's goal ---------- */
/* the team's goal bar fills at this many points for each child (its three stars at a third, two thirds and full: a child earns about 40 % of what a perfect round could earn) */
export const GOAL_PER_CHILD = Math.round(MAX_PER_CHILD * 0.4 / 5) * 5;

/* a touch in time is a drum hit, by where the pad is (LOW the big drum); any other is only the pop */
const DRUMS = { high: () => { sfx.slice?.(); sfx.thump?.(0.7); }, low: () => sfx.drum?.(true) };
/* how big a hit's burst is (0: the small one) */
const BIG = { perfect: 1, great: 0.6, good: 0 };
const DROP_BIG = 1.6;   /* (the move that lands on a drop: this much bigger) */
/* the groove, 0..1: how well everyone is in time. Each lit pad adds by its rating, each missed one takes; the party glows with it */
const GROOVE = { perfect: 0.1, great: 0.05, good: 0, miss: -0.08 };
/* a Perfect sends a wave of light down the road in the hitter's colour, this many rows a second */
const WAVE_SPEED = 14;
/* the camera: a constant zoom (so a bob never shows the picture's edge) and the beat's dip */
export const CAM = { zoom: 1.02, beat: 0.003, bob: 0.005, groove: 1 };   /* (groove: the dip is this much deeper when everyone is in time) */
const FW_COLS = ['ui.gold', 'dusk.rose', 'sea.sunlit', 'toy.pink', 'space.nebula'];
/* the spot a pad lands on, in pixels */
const spotPx = (id, W, H) => [W * spotX(id, W / H), H * SPOT[id].y];

export default {
  id: 'glow-beats', moods: ['move', 'team'], unit: 'points', name: 'Glow Beats', stars: 1, accent: color('space.nebula'), secs: ROUND,
  theme: 'outer',   /* its theme (toolbox/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  moves: ['reach', 'lean'],
  songs: SONG_LIST,   /* the song picker (ui/loading/song-picker.js) before the round */
  /* the world behind the song picker: the party at the intro, the moon out */
  backdrop(c, W, H, t){ party(c, W, H, { t: t % 8, grid: SONG, reduced: reducedMotion(), wild: 0.15, calm: 0.6, moon: 1 }); },
  cover,
  create(n, opts){ return new GlowBeats(n, opts && opts.song || pickedSong('glow-beats') || 'glow-beats'); },
  timeline(){ return timeline(); }
};

/* how solid an empty socket is while no pad is on its way to it */
const SOCKET_IDLE = 0.35;

class GlowBeats {
  constructor(players, songId = 'glow-beats'){
    this.players = players;
    this.P = planFor(songId); this.song = this.P.id;            /* (the picked song: its grid, chart and surprises) */
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.score = each(() => 0); this.combo = each(() => 0); this.hits = each(() => 0); this.perfects = each(() => 0); this.misses = each(() => 0);
    this.chart = this.P.chart.map(e => ({ ...e })); this.ptr = 0; this.xptr = 0; this.heat = 0; this.form = []; this.groove = 0; this.grooveK = 0; this.waves = []; this.touches = [];                          /* (one shared chart, one pointer: one set of pads for every child) */
    this.pads = []; this.fw = [];
    this.total = 0; this.seen = each(() => false); this.stars = 0;
    this.t = 0; this.bt = 0; this.clock = new BeatClock(songPlayer);
    this.idle = 0; this.over = false; this.fired = new Set(); this.fin = false; this.hidePlayers = false;
    this.W = 1920; this.H = 1080;
    this.j = new Juice(); this.fx = null; this.avatars = new Avatars(); this.reach = reaches(MAX_PLAYERS);
    this.reduced = reducedMotion(); this.rand = rng(77);
    this.wild = 0; this.calm = 0.6; this.moonK = 0; this.nextFw = 0; this.sfxAt = -9; this.flashK = 0;
  }

  /* the team's goal: so many points for each child who is playing (the shell makes the game for four seats; those who stand in view are the team) */
  get goal(){ let n = 0; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) n++; return this.P.goalPerChild * Math.max(1, n); }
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
    if (this.t >= this.P.round) this.over = true;
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){ const p = pose.players[i]; if (p && p.present){ this.seen[i] = true; this.reach[i].step(dt, p, pose.mouse.active); } }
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
    for (let n = 0; n < this.P.schedule.length; n++){
      const s = this.P.schedule[n];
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
    while (this.ptr < this.chart.length && this.chart[this.ptr].beatTime - this.P.flightS <= t){
      this._pad(this.chart[this.ptr++], t);
    }
    /* the extras: what the heat asks for as they take off */
    const X = this.P.extras;
    while (this.xptr < X.length && X[this.xptr].beatTime - this.P.flightS <= t){
      const x = X[this.xptr++];
      for (const [move, spot] of extraSpots(x, this.heat)) this._pad({ beat: x.beat, beatTime: x.beatTime, move, spot, pair: null, hold: false, beats: 0 }, t);
    }
  }
  _pad(ev, t){
    if (this.fin || t > ev.beatTime + WINDOWS.good + (ev.hold ? this.P.holdS : 0)) return;
    const sp = SPOT[ev.spot], sx = spotX(ev.spot, this.W / this.H);
    this.pads.push({ ev, spot: ev.spot, x: sx, y: sp.y, beatT: ev.beatTime, endT: ev.beatTime + (ev.hold ? this.P.holdS : 0), appearT: ev.beatTime - this.P.flightS,
      hold: ev.hold, held: ev.hold ? Array.from({ length: MAX_PLAYERS }, () => 0) : null,
      state: 'live', hitAt: null, age: 0, closed: false, armedNow: false, by: new Map(), bursts: [], was: new Set(), stay: new Set() });
  }
  /* how the last run of pads went turns the heat up or down a step (a pad counts whole when it was a Perfect or a Great, half when a Good; it takes about half of those playing); up is a small show: a flash, a whoosh, and the road stays brighter */
  _warm(pad){
    const team = this.seen.filter(Boolean).length, lit = [...pad.by.values()].reduce((sum, v) => sum + (v === 'good' ? 0.5 : 1), 0);
    this.form.push(Math.min(1, lit / ((team + 1) / 2)));
    if (this.form.length < HEAT.run || this.bt < HEAT.from) return;
    const share = this.form.slice(-HEAT.run).reduce((a, b) => a + b, 0) / HEAT.run, top = team > 1 ? HEAT.crowd : HEAT.max;
    this.form = [];
    if (share >= HEAT.up && this.heat < top){ this.heat++; this.flashK = 0.4; this._kick(4); sfx.whoosh?.(); }
    else if (share <= HEAT.down && this.heat > 0) this.heat--;
  }
  /* may a hand touch this pad yet? (from EARLY s before its beat) */
  _armed(p){ return this.bt - this._late() >= p.beatT - EARLY; }
  _late(){ return pose.mouse.active ? 0 : delay.s; }
  /* a hand came onto a pad `off` seconds after its beat, as it was read */
  _learn(off){
    if (pose.mouse.active || Math.abs(off - delay.s) > LEARN.near) return;
    this.touches.push(off);
    if (this.touches.length < LEARN.run) return;
    const mid = this.touches.sort((a, b) => a - b)[LEARN.run >> 1];
    this.touches = []; delay.s = clamp((delay.s + mid) / 2, LEARN.min, LEARN.max);
  }
  /* is a hand on this pad's spot? */
  /* (i: whose hand. A HIGH pad is at the top of the picture, out of a small child's reach (the playtest, 2026-12-16: kids lit 0 of 48 high pads): a hand raised
     to the top of the child's OWN reach (reach.js) counts as high enough; it still has to be under the pad, left to right) */
  _near(pad, h, W, H, i = -1){
    const d = Math.hypot((h.x - pad.x) * (W / H), h.y - pad.y), r = SPOT_R * HIT_K;
    if (d < r) return true;
    const rc = i >= 0 && pad.ev && (pad.ev.move === 'high' || pad.ev.move === 'sides') ? this.reach[i] : null;
    if (!rc || !rc.ready) return false;
    if (pad.ev.move === 'sides') return (h.x - rc.x) * Math.sign(pad.x - 0.5) * (W / H) >= WIDE_REACH * rc.arm && h.y <= Math.max(pad.y + r, rc.at(SHOULDER));
    const upTo = Math.max(pad.y, rc.at(HIGH_REACH));
    return h.y <= upTo && Math.abs(h.x - pad.x) * (W / H) < r;
  }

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
          const key = i + side, inNow = this._near(pad, h, W, H, i);
          if (first && inNow){ pad.was.add(key); pad.stay.add(key); continue; }         /* (a hand already resting there when the pad became touchable does not score by itself) */
          if (!inNow){ pad.stay.delete(key); pad.was.delete(key); continue; }
          const entered = !pad.was.has(key), onBeat = pad.stay.has(key) && Math.abs(te - pad.beatT) <= WINDOWS.perfect;
          pad.was.add(key);
          if (entered && !pad.by.has(i)) this._learn(this.bt - pad.beatT);
          if ((entered || onBeat) && !pad.by.has(i)) this._hit(pad, i, rate(te - pad.beatT), W, H);
        }
      }
    }
  }
  _judgeHold(pad, te, dt, W, H){
    if (te >= pad.endT){ this._endHold(pad, W, H); return; }
    if (this.fin || te < pad.beatT) return;
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      if (!this._hands(i).some(([, h]) => this._near(pad, h, W, H, i))) continue;
      pad.held[i] += dt;
      const pts = HOLD_POINTS * dt / this.P.holdS;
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
      const frac = clamp(pad.held[i] / this.P.holdS, 0, 1);
      if (frac > 0){
        any = true; n++;
        pad.by.set(i, frac); pad.bursts.push({ i, age: 0 });
        if (frac >= 0.5){ this.hits[i]++; this.combo[i]++; } else { this.misses[i]++; this.combo[i] = 0; }
        if (HOLD_POINTS * frac >= 0.5) this.j.score(clamp(x + (i - 1.5) * R * 0.9, W * 0.05, W * 0.95), Math.max(y - R * 1.45, H * 0.15 + 100), Math.round(HOLD_POINTS * frac), { color: PLAYER_COLORS[i], level: 1 });
      } else if (this._here(i)){ this.misses[i]++; this.combo[i] = 0; }
    }
    pad.state = any ? 'hit' : 'miss'; pad.hitAt = this.bt;
    if (any) sfx.twinkle?.();
  }
  /* the window is over: a pad nobody touched fades away softly; a child who did not touch a pad it was there for loses nothing (a streak quietly ends) */
  _close(pad){
    pad.closed = true; pad.age = 0; this._warm(pad);
    if (pad.state === 'live'){ pad.state = 'miss'; pad.hitAt = this.bt; this._groove('miss'); }
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i) && !pad.by.has(i)){ this.misses[i]++; this.combo[i] = 0; }
  }
  _hit(pad, i, rating, W, H){
    pad.by.set(i, rating);
    const pts = POINTS[rating];
    if (pad.state === 'live'){ pad.state = 'hit'; pad.hitAt = this.bt; }
    this.score[i] += pts; this.hits[i]++; this.total += pts; this._stars();
    if (rating === 'perfect' || rating === 'great'){ this.combo[i]++; if (rating === 'perfect') this.perfects[i]++; }
    const c = this.combo[i], level = c >= COMBO_AT[1] ? 3 : c >= COMBO_AT[0] ? 2 : 1, x = pad.x * W, y = pad.y * H, R = SPOT_R * H;
    pad.bursts.push({ i, age: 0, size: BIG[rating] * (this._onDrop(pad) ? DROP_BIG : 1) });
    this._groove(rating);
    if (rating === 'perfect') this.waves.push({ z: 0.8, col: PLAYER_COLORS[i] });
    /* (one pop-up per child at a time, a little to the side of the others' when several children hit one pad, never up into the score pills and the clock at the top) */
    this.j.pops = this.j.pops.filter(q => q.who !== i);
    this.j.score(clamp(x + (i - 1.5) * R * 0.9, W * 0.05, W * 0.95), Math.max(y - R * 1.45, H * 0.15 + 100), pts, { color: PLAYER_COLORS[i], level });
    const pop = this.j.pops[this.j.pops.length - 1]; if (pop) pop.who = i;
    if (this.t - this.sfxAt > 0.09){ this.sfxAt = this.t; sfx.pop?.(rating === 'perfect' ? 0.1 : 0.25, 0); if (rating === 'perfect') (DRUMS[pad.ev.move] || (() => sfx.thump?.()))(); }
  }
  _onDrop(pad){ return [3, 6].some(k => Math.abs(pad.beatT - this.P.at(k)) < this.P.spb / 2); }
  _groove(what){ this.groove = clamp(this.groove + GROOVE[what], 0, 1); }
  /* the goal bar's three stars (a third, two thirds, full): a little celebration each time one lights */
  _stars(){
    const n = Math.min(3, Math.floor(this.total / (this.goal / 3) + 1e-9));
    if (n > this.stars){ this.stars = n; sfx.gold?.(); this._kick(4); if (this.fx && !this.fin) this.fx.confetti(this.W * 0.5, this.H * 0.12, 24, 1); }
  }

  /* the party's own state: where each look has got to, fireworks */
  _scene(dt, W, H){
    const t = this.bt, at = this.P.at, CELEBRATE_AT = this.P.celebrateAt, lerp = (cur, want, rate) => cur + (want - cur) * Math.min(1, rate * dt);
    const wild = t < at(2) ? 0 : t < at(3) ? 0.3 : t < at(4) ? 1 : t < at(5) ? 0 : t < at(6) ? 0.3 : t < at(7) ? 1 : t < CELEBRATE_AT ? 0.7 : 1;
    const calm = t < at(1) ? 0.6 : t >= at(4) && t < at(5) ? 0.8 : 0;
    this.grooveK = lerp(this.grooveK, this.groove, 3);
    for (const w of this.waves) w.z += WAVE_SPEED * dt; this.waves = this.waves.filter(w => w.z < 14);
    this.wild = lerp(this.wild, Math.max(wild, this.heat / 4, this.groove * 0.8), 2); this.calm = lerp(this.calm, calm, 1.5);
    this.moonK = lerp(this.moonK, t >= at(4) ? 1 : 0, 0.5);
    this.flashK = Math.max(0, this.flashK - dt / 0.5);
    for (const f of this.fw) f.k += dt / 1.1; this.fw = this.fw.filter(f => f.k < 1);
    if (this.fx && !this.fin && (t >= at(6) && t < at(7) || t >= CELEBRATE_AT) && t >= this.nextFw){
      const x = 0.12 + 0.76 * this.rand(), y = 0.14 + 0.16 * this.rand(), col = FW_COLS[Math.floor(this.rand() * FW_COLS.length)];
      this.fw.push({ x, y, k: 0, col }); this.fx.sparkle(x * W, y * H, col, 8);
      this.nextFw = t + (t >= CELEBRATE_AT ? 0.35 : 1);
    }
  }

  /* ---------- the end of the round (0087): everything bursts, the pads that are left fade ---------- */
  finish(W, H){
    if (this.fin) return;
    this.fin = true;
    for (const p of this.pads) if (!p.closed){ p.closed = true; p.age = 0; if (p.state === 'live'){ p.state = 'miss'; p.hitAt = this.bt; } }
    if (this.fx){ this.fx.confetti(W * 0.5, H * 0.3, 60, 1.6); this.fx.confetti(W * 0.2, H * 0.4, 30, 1.2); this.fx.confetti(W * 0.8, H * 0.4, 30, 1.2); }
    this.flashK = 0.4; this.waves = [];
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
    const over = this.t >= this.P.round - 0.001, SONG = this.P.song, bt = this.bt, reduced = this.reduced;
    /* (before the round the road cruises on the intro's beat; the idle clock wraps at 8 s = 16 beats so it stays inside the intro) */
    const st = { t: bt > 0 ? bt : this.idle % 8, grid: SONG, reduced, wild: this.wild, calm: over ? 0 : this.calm, moon: this.moonK,
      groove: this.grooveK, waves: reduced ? [] : this.waves.map(w => ({ ...w, a: 1 - w.z / 14 })) };
    /* THE CAMERA (the scenery only: the pads and the hands stay where they can be touched): a constant small zoom so its edges never show and a dip on every beat (a bar's first one deeper). The road is straight and
       flat, so there is no lean. Still when reduced motion is asked for. */
    const beat = reduced || bt <= 0 ? 0 : accentPulse(bt, SONG), cx = W / 2, cy = H * FLY.y;
    c.save();
    if (!reduced){
      const z = CAM.zoom + CAM.beat * beat;
      c.translate(cx, cy + H * CAM.bob * (1 + CAM.groove * this.grooveK) * beat); c.scale(z, z); c.translate(-cx, -cy);
    }
    party(c, W, H, st);
    c.restore();
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    for (const f of this.fw) firework(c, f.x * W, f.y * H, H * 0.13, clamp(f.k, 0, 1), f.col);
    const R = SPOT_R * H;
    /* the eight empty sockets: faint, each brighter as a pad comes to it, and gone once no more will come */
    const near = {}; for (const p of this.pads) if (!p.closed) near[p.spot] = Math.max(near[p.spot] || 0, padFlight(bt, p.beatT, this.P));
    const left = this.fin || bt > this.P.celebrateAt ? 0 : 1; this.socketK = (this.socketK ?? 1) + (left - (this.socketK ?? 1)) * 0.06;
    for (const [id] of SPOTS){ const [x, y] = spotPx(id, W, H), a = this.socketK * (SOCKET_IDLE + (1 - SOCKET_IDLE) * Math.min(1, near[id] || 0)); if (a > 0.02) drawSocket(c, x, y, R, a); }
    /* the pads, far to near, the snakes' tubes under every head. A pad is solid at every size; it lands (stops dead) on its beat; a hit is one small burst in the hitter's colour; a miss fades away softly. */
    const flying = this.pads.filter(p => !p.closed && p.state === 'live').sort((a, b) => padFlight(bt, a.beatT, this.P) - padFlight(bt, b.beatT, this.P));
    for (const p of this.pads) if (p.hold && p.state === 'live' && !p.closed){ const s = snakeAt(bt, p.beatT, this.P); drawSnake(c, W, H, p.x, p.y, R, s.eH, s.eT, s.marks); }
    for (const p of flying){
      const e = padFlight(bt, p.beatT, this.P), [x, y] = flyPoint(W, H, p.x, p.y, e);
      drawSolidPad(c, x, y, R * e);
    }
    for (const p of this.pads){
      const [x, y] = spotPx(p.spot, W, H);
      if (p.state === 'hit'){ drawHitPad(c, x, y, R, clamp((bt - p.hitAt) / BURST_S, 0, 1)); }
      else if (p.state === 'miss') drawSolidPad(c, x, y, R, clamp((bt - p.hitAt) / MISS_FADE, 0, 0.999));
      for (const b of p.bursts) (b.size ? bigBurst : smallBurst)(c, x, y, R, PLAYER_COLORS[b.i], b.age / BURST_S, b.size);
    }
    this.j.draw(c, H);
    if (this.fx) this.fx.draw(c);
    if (shook) c.restore();
    if (this.flashK > 0){ c.save(); c.globalAlpha = this.flashK * 0.12; c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, H); c.restore(); }
    /* the hands go on top of everything, so a child never loses them (and are gone behind the results stage, 0088) */
    this.avatars.drawMitts(c, W, H, this.players);
  }

  /* ---------- the shell's side ---------- */
  /* no move card: the pads and their cues say what to do, and the card sat over the left pads (the owner, 2026-12-14) */
  howTo(){ return { move: 'reach', text: 'Tap the pads on the beat!', quiet: true }; }
  needs(){ return this.over || this.fin ? null : 'reach'; }
  hud(){
    /* (the owner, 2026-12-08: no goal bar, no hint words and no big-moment captions during play: only the pads, the music and the dancing; the team's goal still decides the stars on the results stage) */
    /* (nightClock: the clock's numbers in white - dark ink was lost on the night sky at TV size, the playtest of 2026-12-13) */
    return { score: this.score.map(s => Math.round(s)), showLives: false, scoreStyle: 'face', nightClock: true };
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
  /* the stand's number is the points, as the score in play: a Perfect is worth more than a pad just touched */
  teamTotal(){ return this.value(); }
  value(){ return Math.round(this.total); }

  /* for the playtest rig and the tests: the pads that can still be hit (the same set for every child: the pads are shared) */
  padsFor(i){ return this.pads.filter(p => !p.closed && p.state !== 'miss'); }
}
