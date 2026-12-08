/* Glow Beats (LABS, a move-to-music rhythm game and a TEAM game; its brief: docs/glow-beats/README.md): a night-time glow party on a glowing road that bends and rolls over hills and carries you
   FORWARD with the song. Glowing HEX pads (in object colours: they are things) light up around each child, a hexagon outline closes in onto each pad exactly on a beat of the song, and a hand that touches
   the pad on the beat scores. Nothing is ever lost: a pad nobody touched just fades.

   ONE SHARED CHART (owner, 2026-12-08: "everyone hits the same orbs, everyone is dancing in unison"): every child gets their own copy of the SAME pad at the SAME beat at the SAME place relative to their own body
   (their reach band), so they all make the same move together; each copy is hit separately by that child's own hands (a child can only hit their own copy). Points go into ONE team total with ONE goal bar and
   three stars (like White Water); each child's hits are still counted for the quiet tally rows. When EVERY child that is here hits their copy of the same beat (Perfect or Great) the screen says "Together!"
   (a big moment, at most once every few bars) and the team earns a small bonus. winner() is null; teamTotal() is the team's number. One child alone just plays: no "Together!", their score pill as before.

   THE NINE MOVES (owner, 2026-12-09: "80% of the moves two handed ... generally on opposing sides"): the chart is a dance made only of high, low, far left, far right, top centre (both arms up), bottom spread, the SWEEP (a glowing ribbon
   from a start pad to an end pad two beats on, a light runs along it on the beat; you glide a hand along it), the diagonal (high left + low right, and its mirror) and the CLAP (two halves slide together and meet at the chest on the
   beat). About 81 % of the beats are two-handed (two pads, a hand on each); the rest are one side of a placement. See MOVES and POS below, and docs/glow-beats/README.md.

   THE SONG (an original kids' dance-pop song, 0080: audio/songs.js 'glow-beats', docs/songs/glow-beats.plan.json) is the master: the round is as long as the song, every stage and surprise
   starts on one of its sections, and the CHART (buildChart: a pure function of the song's beat grid) puts every pad exactly on a beat of the grid (audio/beat.js).
     Intro 0-8        a pad every 2 beats, left and right at chest height, the main move only (reach)
     Hook 8-22        the lights come on: a pad every 2 beats, now and then up high
     Build 22-30      the road lights up ahead and rises to a first crest, light arches start to sweep by (faster and faster), pads up high on the bar's first beat, "Get ready!", pads every beat in the last bar
     Drop 30-44       the rush: the road at double speed in swoopy bends, speed streaks, an arch every bar, confetti: a pad every beat, a double pad (one each side, both hands) on every bar's first beat
     Breakdown 44-58  the breather: a slow glide round one long slow curve, slow big soft pads, the moon and the stars come out; from about 0:52 NEW MOVE "lean": pads far out and low to one side, then the other
     Build 2 58-66    doubles (one each side) on each bar's first beat and pads up high, a tunnel of arches, the road speeds up again
     Final drop 66-82 the fastest, the biggest swoops and hills; fireworks; a pad every beat and doubles; from 0:74 some pads are golden (double points)
     Ending 82-90     the road straightens and levels, one giant pad for each child on a bar's first beat (about 0:84), the road slows to a stop under a big finish arch, everything bursts, the celebration (about 0:86)
   THE ROAD (kit2d/glow-party.js: roadSpeed / roadDist / archesOf / roadShapeAt): its speed is in rows a beat, from the song's sections, so the rows flow exactly on the beat grid (one row a beat in the intro and the hook);
   its bends and hills are a pure function of the road's distance, chosen by the same sections.

   WHERE THE PADS GO. Each child has their own space (one child alone has the whole screen): pads are put round THEIR body from reach.js, their own reach band and body x, so a small child
   reaches theirs: left/right beside the shoulders at arm's length, high, in front of the chest (the giant one), low. A pad appears LEAD_BEATS (2) beats ahead with its outline.
   THE TIMING. dt is the touch's time from the pad's beat, less TRACK_DELAY (the tracker reports a hand about that long after it was there; none for the mouse): within 0.12 s Perfect (3), within 0.25 s
   Great (2), any other touch from when the pad appears until 0.45 s after the beat Good (1).
   A hand scores when it ENTERS the pad (or is on it at the beat), so a pad that comes up under a resting hand does not hand out a free Good. A double pad needs a hand on each side.
   Feedback: one j.score pop-up in the child's colour (a glow combo, level 2 from 8 Perfect/Great in a row, level 3 from 16, a miss quietly resets it), a hex burst in the child's colour, and a small word
   ("Perfect!") by the pad. */
import { color } from './assets/palette.js';
import { Juice, clamp } from './common.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../tracking/pose.js';
import { sfx } from '../audio/sound.js';
import { songFor, songPlayer } from '../audio/songs.js';
import { beatAt, pulseOf, accentPulse } from '../audio/beat.js';
import { BeatClock, AUDIO_OUT } from '../audio/beat-clock.js';
import { createFx } from '../ui/juice.js';
import { MomentSlot } from './moments.js';
import { reaches, ARM_UP } from './reach.js';
import { Avatars } from '../ui/avatars.js';
import { party, drawPad, hexBurst, ratingWord, firework, cueStep, roadPulses, roadDist, roadShapeAt, PULSE_S, PAD_R, PAD_COLS, drawRibbon, drawCue } from '../kit2d/glow-party.js';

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
export { AUDIO_OUT };
/* a pad pops in over this long (s) from its appearing beat, with an overshoot; and its landing rings out over this long after its own beat */
export const POP_S = 0.16, LAND_S = 0.3;
/* the camera: a constant zoom (so a bob or a lean never shows the picture's edge), the beat's bob and the road's lean (radians) */
export const CAM = { zoom: 1.02, beat: 0.003, bob: 0.005, lean: 0.007 };
export const WINDOWS = { perfect: 0.12, great: 0.25, good: 0.45 };
export const POINTS = { perfect: 3, great: 2, good: 1 };
export const COMBO_AT = [8, 16];
export const HIT_K = 1.25, HIT_K_CROWD = 1.5;                  /* a touch counts this far from the pad's middle, in pad radii: generous for little hands */
export const MISS_FADE = 0.4;
export const HIT_FADE = 0.35;               /* a hit pad's ghost (and its burst) is gone this soon */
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
   buildChart(): [{ beat, beatTime, pos, kind, pair, move, lean, sweep }] sorted by time, the same every round AND THE SAME FOR EVERY CHILD (a shared chart: everyone dances in unison); the seat argument is kept for callers
   and changes nothing. A MOVE (below) is one or two pads on one beat. pos: a place on the body (POS); each child's copy is put relative to THEIR body (padPos). pair: the beat of a two-handed move (its two pads
   each need a hand). kind: pad, soft (the breakdown's), gold (double points), giant (the ending's big clap). sweep: { id, role: 'start' | 'end' } (a ribbon joins a start pad to an end pad, 2 beats on). */
export const GOLD_FROM = beatOf(74);
/* WHERE ON THE BODY each place is, in arm lengths from the middle of the body (x, sideways) and from the shoulder (y, down), the numbers padPos puts a pad at (the owner's nine moves, 2026-12-09). The pads use the
   child's FULL reach: high is about an arm up, low about hip height, FAR is more than an arm out to the side (a lean or a step: it is what makes the pads span the whole TV). (dist() below measures between two of
   them; the test asks every pad to be at least MIN_STEP from the nearest pad of the move before it.) */
export const FAR = 2.7;
export const POS = {
  'high-left': [-1.4, -0.8], 'high-right': [1.4, -0.8],                 /* 1 HIGH: one high left, one high right (and the diagonal's high hand) */
  'low-left': [-1.7, 1.0], 'low-right': [1.7, 1.0],                     /* 2 LOW: one low left, one low right (a wide low) */
  'far-left-up': [-FAR, -0.55], 'far-left-down': [-FAR, 0.55],            /* 3 FAR LEFT: both hands, one a little above the other */
  'far-right-up': [FAR, -0.55], 'far-right-down': [FAR, 0.55],           /* 4 FAR RIGHT: the mirror */
  'top-left': [-0.5, -0.88], 'top-right': [0.5, -0.88],                 /* 5 TOP CENTRE: both arms up, two pads over the head, close together */
  'spread-left': [-0.9, 1.2], 'spread-right': [0.9, 1.2],              /* 6 BOTTOM SPREAD: hands low, apart, but not all the way */
  'sweep-left': [-FAR, 0.1], 'sweep-right': [FAR, 0.1],                 /* 7 SWEEP across: the ends of the ribbon (the other sweeps use the high and low places) */
  'clap-left': [-1.5, 0.15], 'clap-right': [1.5, 0.15], centre: [0, 0.15],   /* 9 CLAP: two pads start apart in front of the chest and meet at its centre */
  /* (a crowded round's own slots, below) */
  left: [-0.8, -0.05], right: [0.8, -0.05], 'down-left': [-0.6, 1.0], 'down-right': [0.6, 1.0]
};
/* neighbouring moves are at least this many arm lengths apart (measured from the nearest pad of the move before) */
export const MIN_STEP = 0.8;
export const dist = (a, b) => Math.hypot(POS[a][0] - POS[b][0], POS[a][1] - POS[b][1]);
/* THE NINE MOVES. pads: [screen-left or upper, screen-right or lower]; a sweep: ribbons [from, to, bow (arm lengths the ribbon arches up)] */
export const MOVES = {
  high: { n: 1, pads: ['high-left', 'high-right'] },
  low: { n: 2, pads: ['low-left', 'low-right'] },
  farL: { n: 3, pads: ['far-left-up', 'far-left-down'] },
  farR: { n: 4, pads: ['far-right-up', 'far-right-down'] },
  up: { n: 5, pads: ['top-left', 'top-right'] },
  spread: { n: 6, pads: ['spread-left', 'spread-right'] },
  sweepLR: { n: 7, ribbons: [['sweep-left', 'sweep-right', 1.8]] },                                   /* one hand across the screen, in an arc over the head */
  sweepRL: { n: 7, ribbons: [['sweep-right', 'sweep-left', 1.8]] },
  sweepUp: { n: 7, ribbons: [['low-left', 'high-left', 0], ['low-right', 'high-right', 0]] },       /* both hands glide up the sides (the left mirrors the right) */
  sweepDown: { n: 7, ribbons: [['high-left', 'low-left', 0], ['high-right', 'low-right', 0]] },
  diag: { n: 8, pads: ['high-left', 'low-right'] },                                                  /* a disco stretch: high left, low right */
  diagR: { n: 8, pads: ['high-right', 'low-left'] },
  clap: { n: 9, pads: ['clap-left', 'clap-right'] }
};
export const SWEEP_BEATS = 2;
/* the routine: a section's moves from beat k0, one every `gap` beats (a sweep takes its start slot and, two beats on, its end slot: the end pad is that slot's move, so the next move is `gap` after it).
   'name:0' / 'name:1' is one side only of a move (a single pad: about one beat in five). */
const CHART = (() => {
  const out = [];
  const add = (k, pos, o) => out.push({ beat: k, beatTime: beatTime(k), pos, kind: 'pad', pair: null, move: null, lean: false, sweep: null, ...o });
  /* returns the beat after this move's last slot */
  const move = (k, tok, gap, o = {}) => {
    const [name, side] = tok.split(':'), M = MOVES[name], gold = k >= GOLD_FROM && (k - SEC[6]) % 2 === 1 && !M.ribbons && !o.giant;
    const kind = o.giant ? 'giant' : gold ? 'gold' : o.soft ? 'soft' : 'pad', lean = !!o.lean;
    if (M.ribbons){
      const two = M.ribbons.length > 1;
      M.ribbons.forEach(([a, b, bow], j) => {
        const id = k + (two ? 'ab'[j] : '');
        add(k, a, { kind, pair: two ? k : null, move: name, lean, sweep: { id, role: 'start', bow } });
        add(k + SWEEP_BEATS, b, { kind, pair: two ? k + SWEEP_BEATS : null, move: name, lean, sweep: { id, role: 'end', bow } });
      });
      return k + SWEEP_BEATS + gap;
    }
    const pads = side == null ? M.pads : [M.pads[+side]];
    pads.forEach(pos => add(k, pos, { kind, pair: pads.length > 1 ? k : null, move: name, lean }));
    return k + gap;
  };
  const run = (k0, gap, list, o = {}) => { let k = k0; for (const tok of list) k = move(k, tok, gap, o); return k; };
  /* intro (every 2 beats): the main move only: far left, far right, then up high and low */
  run(4, 2, ['farL', 'farR', 'farL', 'farR', 'high', 'low']);
  /* hook (every 2 beats): the whole set, one at a time, and the first sweep */
  run(SEC[1], 2, ['high', 'low', 'up', 'spread:0', 'farL', 'farR', 'diag', 'diagR:1', 'sweepLR', 'clap', 'high:0', 'low:1', 'up']);
  /* build: big moves every 2 beats, then a move on every beat in the last bar (it ends on a clap: the drop opens wide) */
  run(SEC[2], 2, ['spread', 'farL', 'farR', 'diag', 'up', 'low']);
  run(SEC[3] - 4, 1, ['high', 'farL', 'up', 'clap']);
  /* the first drop: a move on every beat (a sweep: its start, its end two beats on) */
  run(SEC[3], 1, ['high', 'low', 'spread', 'diag',  'diagR', 'farL', 'up', 'farR',  'low', 'spread:1', 'up', 'high',  'sweepLR', 'clap',
    'diag', 'diagR', 'spread', 'up:0',  'sweepUp', 'spread',  'farL', 'up', 'farR', 'low:1']);
  /* the breakdown: big soft moves every 2 beats; then (from the 12th beat before its end) the sway: far left, far right, every 2 beats, with the lyric (the lean move) */
  const lean0 = SEC[5] - 12;
  run(SEC[4], 2, ['up', 'farL', 'farR', 'diag:0', 'spread', 'sweepRL', 'clap'], { soft: true });
  run(lean0, 2, ['farL', 'farR', 'farL', 'farR', 'farL', 'farR'], { lean: true });
  /* build 2: moves every 2 beats, a move on every beat in the last bar */
  run(SEC[5], 2, ['up', 'low', 'spread', 'diag', 'diagR', 'farL']);
  run(SEC[6] - 4, 1, ['high', 'low', 'farL', 'clap']);
  /* the final drop: a move on every beat, golden from 1:14 */
  run(SEC[6], 1, ['farL', 'up', 'farR', 'diag',  'sweepRL', 'up',  'spread', 'high:1', 'low', 'up',  'sweepUp', 'spread',
    'farL', 'up', 'farR:0', 'spread',  'diag', 'diagR', 'clap', 'high:0',  'low', 'up', 'spread', 'high',  'sweepLR', 'clap']);
  /* the ending: two moves, then one giant clap for each child, on a bar's first beat */
  move(SEC[7], 'high', 2); move(SEC[7] + 2, 'low', 2); move(SEC[7] + 4, 'clap', 2, { giant: true });
  return out.sort((a, b) => a.beatTime - b.beatTime || (a.pos < b.pos ? -1 : 1));
})();
export function buildChart(seat = 0){ return CHART.map(e => ({ ...e, sweep: e.sweep && { ...e.sweep } })); }
/* a ribbon's two ends in the chart: id -> { start, end } */
const SWEEPS = new Map();
for (const e of CHART) if (e.sweep) SWEEPS.set(e.sweep.id, { ...(SWEEPS.get(e.sweep.id) || {}), [e.sweep.role]: e });
/* CROWDED rounds (3 or 4 children, each with a narrow lane): fewer things at once beats more. The same chart, thinned in ONE way for everybody: a sweep or a clap is its pad(s) with no ribbon or slide; where a move
   has room (nothing else within 2 beats before it or after it) it stays TWO-HANDED, its two pads on the two edges of the child's own lane (far reaches shrink to the lane edge); in the fast sections a move is
   ONE pad, and the single pads alternate left, right, left, right. Every pad is in one of four slots (left and right beside the shoulder, and a row lower), and no pad comes up in a slot that a pad still up (the
   last 3 beats' moves) is in, so a pad never comes up where the one before it is still fading. Still one shared chart: every child's copy of a beat is the same pad in the same place round their own body.
   CROWD_N: this many children or more are "crowded". */
export const CROWD_N = 3;
const CROWD = (() => {
  const m = new Map(), by = new Map(); for (const e of CHART){ if (!by.has(e.beat)) by.set(e.beat, []); by.get(e.beat).push(e); }
  const beats = [...by.keys()].sort((x, y) => x - y), used = [];            /* [beat, slots] of the moves so far */
  const SL = { L0: 'left', R0: 'right', L1: 'down-left', R1: 'down-right' };
  let n = 0;
  beats.forEach((beat, k) => {
    const list = by.get(beat), giant = list[0].kind === 'giant';
    const room = list.length === 2 && !giant && (k === 0 || beat - beats[k - 1] >= 2) && (k < 2 || beat - beats[k - 2] >= 4) && (k === beats.length - 1 || beats[k + 1] - beat >= 2);
    if (giant){ m.set(beat, [{ ...list[0], pos: 'centre', pair: null, sweep: null, srcPos: list[0].pos, move: 'clap' }]); return; }
    const busy = new Set(used.filter(([b]) => beat - b < 4).flatMap(([, sl]) => sl));
    let pick;
    if (room){ pick = [['L0', 'R0'], ['L1', 'R1']].sort((a, b) => +busy.has(a[0]) - +busy.has(b[0]) || 0)[0]; if (busy.has(pick[0]) || busy.has(pick[1])) pick = null; if (pick && n % 2 && !busy.has('L1') && !busy.has('R1')) pick = ['L1', 'R1']; }
    if (!room || !pick){
      const side = n % 2 ? 'R' : 'L', row = (n >> 1) % 2, cands = [side + row, side + (1 - row), (side === 'L' ? 'R' : 'L') + row, (side === 'L' ? 'R' : 'L') + (1 - row)];
      pick = [cands.find(c => !busy.has(c)) || cands[0]];
    }
    n++; used.push([beat, pick]);
    m.set(beat, pick.map((sl, j) => ({ ...list[Math.min(j, list.length - 1)], pos: SL[sl], pair: pick.length > 1 ? beat : null, sweep: null, srcPos: list[Math.min(j, list.length - 1)].pos, move: 'pad' })));
  });
  m.delete(SEC[7] + 2);          /* (the ending: the one pad before the giant one goes, so the giant one has the lane to itself) */
  return m;
})();
export const crowdChart = () => [...CROWD.values()].flat().map(e => ({ ...e }));
export const CUE_FAR = { crowd: 0.36 };          /* (a crowded lane's cue closes in from 1.5 x the pad, not 2.1 x) */
export const GIANT_AT = beatTime(SEC[7] + 4);
export const CELEBRATE_AT = 86;

/* the move a pad asks of the child (a move card's name): the far reaches of the breakdown's sway are the lean, everything else is reach */
export const moveOf = (ev) => ev.lean ? 'lean' : 'reach';
/* a ribbon: from A to B, an arc (a quadratic curve) rising `bow` arm lengths; { ax, ay, bx, by, cx, cy } in picture shares, u 0..1 along it */
export const ribbonAt = (rb, u) => { const v = 1 - u; return { x: v * v * rb.ax + 2 * u * v * rb.cx + u * u * rb.bx, y: v * v * rb.ay + 2 * u * v * rb.cy + u * u * rb.by }; };
/* the pads are put round where the child usually stands (their "home": the body's x followed slowly, HOME_TAU s), so a step out to a far pad is a step out and back, not a walk across the room */
export const HOME_TAU = 4;
export const SWEEP_NEAR = 0.5, SWEEP_BONUS = 2, SWEEP_K = 2.2, CLAP_K = 1.9;

/* ---------- where a pad goes ----------
   rc: a child's reach { x, top, bottom, arm } (reach.js: shares of the picture; arm in picture heights); lane: { lo, hi } the child's own side-to-side space. Pure. Returns { x, y } as shares. */
export function padPos(rc, pos, aspect = 16 / 9, lane = null, kind = 'pad', r = null, paired = false, crowd = false){
  const arm = rc.arm, shoulder = rc.top + ARM_UP * arm, dx = (f) => f * arm / aspect, o = POS[pos] || POS.centre, s = o[0] < 0 ? -1 : 1;
  /* (POS: arm lengths from the body's middle and the shoulder) */
  let x = rc.x + dx(o[0]), y = shoulder + o[1] * arm;
  /* (the two pads of a far move are one above the other: a small child's arm is short, so their gap is never less than 2.6 radii) */
  if (/^far-/.test(pos)) y = shoulder + Math.sign(o[1]) * Math.max(Math.abs(o[1]) * arm, 1.3 * (r || (PAD_R[kind] || 0.07)));
  /* (a clap starts well apart: at least 3 radii between the two halves, even for a small child) */
  if (/^clap-/.test(pos)) x = rc.x + s * Math.max(Math.abs(dx(o[0])), 1.6 * (r || (PAD_R[kind] || 0.07)) / aspect);
  /* (a crowded round's upper slot sits a little lower: out of the middle band where "Together!" stamps) */
  if (crowd && (pos === 'left' || pos === 'right')) y = shoulder + 0.1 * arm;
  const rMin = r || (PAD_R[kind] || 0.07);          /* (r: the pad's real radius, when it has been made smaller for a narrow lane) */
  /* (never up under the clock, the scores and the hint words: the pad's top edge stays below 0.13) */
  y = clamp(y, Math.max(rc.top + 0.02, 0.13 + rMin), rc.bottom - 0.05);
  if (lane){
    const m = crowd ? 1.1 * (1.14 + CUE_FAR.crowd) * rMin / aspect + 0.004 : rMin / aspect + (r ? 0.004 : 0.01);      /* (a crowded lane keeps the pad's whole closing cue inside it) */
    /* the reaches are scaled so the farthest (FAR arms) lands on the lane's edge, for a small child and a tall one alike (the owner wants the pads all over the TV; the others keep their order, so two moves never land on one spot) */
    if (!crowd){ const avail = s < 0 ? rc.x - (lane.lo + m) : lane.hi - m - rc.x, need = dx(FAR); if (avail > 0) x = rc.x + dx(o[0]) * avail / need; }      /* (the owner: spread over the whole TV, so the farthest reach always lands at the lane's edge, nearer or farther than FAR arms; a step out and back) */
    /* one of a double pair: the two pads keep a clear gap between them, on either side of the middle of the child's space */
    if (paired && crowd) x = rc.x + s * Math.max(Math.abs(dx(o[0])), 1.5 * rMin / aspect);        /* (a crowded pair: one pad each side of the body, at least 3 radii apart) */
    else if (paired){ const half = 1.2 * rMin / aspect, room = m + half, mid = lane.hi - lane.lo < 2 * room + 2 * half ? (lane.lo + lane.hi) / 2 : clamp(rc.x, lane.lo + room, lane.hi - room); x = s < 0 ? Math.min(x, mid - half) : Math.max(x, mid + half); }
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
  { at: at(5), text: 'Both sides!' },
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
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'reach', extra: ['lean'] }, cues };
}

/* ---------- the team's goal and its "Together!" ---------- */
/* the team's goal bar fills at this many points for each child (its three stars at a third, two thirds and full: a child hitting most pads with a good beat earns about 260 of the 672 there are (654 for the pads, 18 for the ribbons)) */
export const GOAL_PER_CHILD = 260;
/* "Together!": every child that is here hit their copy of the same beat (Perfect or Great): a big moment and a small team bonus, at most once every TOGETHER_GAP seconds (3 bars) so it never spams */
export const TOGETHER_BONUS = 5, TOGETHER_GAP = 6;

const RATING_WORD = { perfect: 'Perfect!', great: 'Great!', good: 'Good!' };
const RATING_COL = { perfect: 'ui.gold', great: 'sea.sunlit', good: 'earth.snow' };
const FW_COLS = ['ui.gold', 'dusk.rose', 'sea.sunlit', 'toy.pink', 'space.nebula'];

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
    this.reach = reaches(MAX_PLAYERS); this.home = Array.from({ length: MAX_PLAYERS }, () => null);
    this.chart = buildChart(); this.ptr = each(() => 0);                /* (one shared chart: every child's pointer walks the same list) */
    this.pads = []; this.ribbons = []; this.ribMap = new Map(); this.words = []; this.crowdAt = new Map(); this.pairs = new Map(); this.groups = new Map(); this.fw = [];
    this.total = 0; this.bonus = 0; this.seen = each(() => false); this.stars = 0; this.togetherAt = -99; this.togethers = 0; this.line = [];
    this.t = 0; this.bt = 0; this.clock = new BeatClock(songPlayer); this.pulses = []; this.lean = 0;
    this.idle = 0; this.over = false; this.fired = new Set(); this.fin = false; this.hidePlayers = false;
    this.W = 1920; this.H = 1080;
    this.j = new Juice(); this.fx = null; this.avatars = new Avatars(); this.moment = new MomentSlot();
    this.reduced = reducedMotion(); this.rand = rng(77);
    this.say = { icon: '', text: WORDS[0].text, t: 0 }; this.pending = null;
    this.wild = 0; this.calm = 0.6; this.moonK = 0; this.nextFw = 0; this.sfxAt = -9; this.flashK = 0; this.giantHit = 0; this.prevIn = {};
  }

  /* the team's goal: so many points for each child who is playing (the shell makes the game for four seats; those who stand in view are the team) */
  get goal(){ let n = 0; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) n++; return GOAL_PER_CHILD * Math.max(1, n); }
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
    /* ONE clock for everything on the beat: where the song is as it is heard (less AUDIO_OUT); with no song running it runs on this frame's dt. `this.t` is the round's own clock (its length, nothing else).
       dt is the shell's, not clamped: the clamp below is for the things that animate (a long frame must not make them leap). */
    this.W = W; this.H = H;
    this.t += dt; this.bt = this.clock.step(dt); dt = Math.min(dt, 0.1);
    if (this.say) this.say.t += dt;
    this.moment.step(dt); this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 13, reduced: this.reduced });
    this.fx.step(dt);
    if (this.t >= ROUND) this.over = true;
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){ const p = pose.players[i]; if (p && p.present){ this.seen[i] = true; this.reach[i].step(dt, p, pose.mouse.active); const rx = this.reach[i].x; this.home[i] = this.home[i] == null ? rx : this.home[i] + (rx - this.home[i]) * (1 - Math.exp(-dt / HOME_TAU)); } }
    this._events(W, H);
    this._spawn(W, H);
    this._judge(dt, W, H);
    this._ribbons(dt, W, H);
    this._scene(dt, W, H);
    for (const w of this.words) w.age += dt;
    this.words = this.words.filter(w => w.age < 0.85);
    this.pads = this.pads.filter(p => !(p.state !== 'live' && p.age > 1));
    for (const [k, g] of this.groups) if (g.pads[0].beatT < this.bt - 3) this.groups.delete(k);
    for (const q of this.pulses) q.age += dt;
    this.pulses = this.pulses.filter(q => q.age < PULSE_S);
    this.avatars.targets(this.pads.filter(p => p.state === 'live').map(p => ({ x: p.x, y: p.y, r: p.r })));
    this.avatars.step(dt, this.players, this.combo.map(c => c >= COMBO_AT[1] ? 2 : c >= COMBO_AT[0] ? 1 : 0));
  }

  /* what happens at each time: banners, surprises */
  _events(W, H){
    const t = this.bt, fire = (key) => { if (this.fired.has(key)) return false; this.fired.add(key); return true; };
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
    const t = this.bt, lead = LEAD_BEATS * SPB, aspect = W / H;
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      const chart = this.chart;
      while (this.ptr[i] < chart.length && chart[this.ptr[i]].beatTime - lead <= t){
        let ev = chart[this.ptr[i]++];
        if (!this._here(i) || t > ev.beatTime + WINDOWS.good || this.fin) continue;
        /* a crowded round (3 or 4 children here when the beat's first copy comes up) is thinned for everybody alike: a two-handed move is one pad, the pads alternate sides (CROWD) */
        let crowd = this.crowdAt.get(ev.beat);
        if (crowd === undefined){ let n = 0; for (let q = 0; q < Math.min(this.players, MAX_PLAYERS); q++) if (this._here(q)) n++; crowd = n >= CROWD_N; this.crowdAt.set(ev.beat, crowd); }
        if (crowd){ const cw = (CROWD.get(ev.beat) || []).find(q => q.srcPos === ev.pos); if (!cw) continue; ev = cw; }
        const clap = ev.move === 'clap' && /^clap-/.test(ev.pos);
        if (clap && ev.pos === 'clap-right') continue;                       /* (a clap is ONE pad for each child: two halves that slide together) */
        const rc = this.reach[i], p = pose.players[i], body = rc.ready ? { x: this.home[i] ?? rc.x, top: rc.top, bottom: rc.bottom, arm: rc.arm } : { x: p.centre ? p.centre.x : (i + 0.5) / this.players, top: 0.3, bottom: 0.85, arm: 0.2 };
        const kind = ev.kind;
        /* (the pads are made smaller in a narrow lane; a two-handed pair smaller still, so its two pads never touch: 4.4 radii fit in the lane) */
        const lane = this._lane(i), dbl = ev.pair != null, r0 = PAD_R[kind] || 0.072, laneW = (lane.hi - lane.lo) * aspect;
        /* (crowded: the pad and its whole closing cue fit its lane (counted from the body to the nearer edge, twice), with room for the pad beside it (6.8 radii), and the two slots one above the other stay clear (0.31 of an arm a radius)) */
        const sc = crowd ? Math.max(0.2, Math.min(clamp(body.arm / 0.24, 0.85, 1.1), 2 * Math.max(0.05, Math.min(body.x - lane.lo, lane.hi - body.x)) * aspect / (kind === 'giant' ? 3.6 : 6.8) / r0, 0.31 * body.arm / r0))
          : Math.min(clamp(body.arm / 0.24, 0.85, 1.1), Math.max(dbl ? 0.4 : 0.6, laneW * (dbl ? 0.19 : 0.225) / r0));
        const rr = r0 * sc;
        let pos, rib = null;
        if (ev.sweep && ev.sweep.role === 'end'){
          /* the end of a ribbon: where the ribbon ends (a child who was not here when it began has no ribbon, so no end pad) */
          rib = this.ribMap.get(i + ':' + ev.sweep.id); if (!rib) continue;
          pos = { x: rib.bx, y: rib.by };
        } else pos = padPos(body, clap ? 'centre' : ev.pos, aspect, lane, kind, rr, dbl && !clap, crowd);
        let pair = null;
        if (ev.pair != null){ const key = i + ':' + ev.pair; pair = this.pairs.get(key); if (!pair){ pair = { used: new Set() }; this.pairs.set(key, pair); } }
        if (ev.sweep && ev.sweep.role === 'start'){
          const end = SWEEPS.get(ev.sweep.id).end, ep = padPos(body, end.pos, aspect, lane, kind, rr, end.pair != null, false);
          rib = { i, id: ev.sweep.id, ax: pos.x, ay: pos.y, bx: ep.x, by: ep.y, cx: (pos.x + ep.x) / 2, cy: Math.max(0.1, (pos.y + ep.y) / 2 - ev.sweep.bow * body.arm), startT: ev.beatTime, endT: end.beatTime, appearT: t, r: rr, near: 0, total: 0, key: null, done: false, bonus: 0, endPad: null };
          this.ribbons.push(rib); this.ribMap.set(i + ':' + ev.sweep.id, rib);
        }
        /* the same pad for every child: one group for a beat (all the copies of it, for every child that is here) */
        let grp = this.groups.get(ev.beat);
        if (!grp){ let n = 0; for (let q = 0; q < Math.min(this.players, MAX_PLAYERS); q++) if (this._here(q)) n++; grp = { beat: ev.beat, n, pads: [], seats: new Set(), hits: 0, failed: false, said: false }; this.groups.set(ev.beat, grp); }
        const pad = { i, ev, kind, x: pos.x, y: pos.y, r: rr, beatT: ev.beatTime, appearT: t, state: 'live', age: 0, hitK: 0, pair, group: grp, crowd, gold: ev.kind === 'gold', giant: ev.kind === 'giant', was: new Set(), stay: new Set(), weight: clap ? 2 : 1, clap: false, rib };
        if (clap){
          /* the two halves start apart, in front of the chest, and meet at its centre on the beat */
          const l = padPos(body, 'clap-left', aspect, lane, kind, rr, false, false), r = padPos(body, 'clap-right', aspect, lane, kind, rr, false, false);
          pad.clap = true; pad.halves = [l, r];
        }
        if (rib && ev.sweep.role === 'end') rib.endPad = pad;
        grp.pads.push(pad); grp.seats.add(i);
        for (const [side, h] of this._hands(i)) if (this._near(pad, h, W, H)){ pad.was.add(pad.clap ? 'C' + i + side : i + side); pad.stay.add(pad.clap ? 'C' + i + side : i + side); }
        this.pads.push(pad);
      }
    }
  }
  /* is a hand on this pad? (a clap: near the meeting point, generously) */
  _near(pad, h, W, H){ return Math.hypot((h.x - pad.x) * (W / H), h.y - pad.y) < pad.r * (pad.clap ? CLAP_K : pad.crowd ? HIT_K_CROWD : HIT_K); }
  _inside(pad, h, W, H){ return this._near(pad, h, W, H); }

  /* a touch is judged by its time from the pad's beat */
  _judge(dt, W, H){
    const t = this.bt, mouse = pose.mouse.active, used = new Set(), late = mouse ? 0 : TRACK_DELAY;
    for (const pad of this.pads){
      pad.age += dt;
      if (pad.state === 'hit'){ pad.hitK = Math.min(1, pad.hitK + dt / HIT_FADE); continue; }
      if (pad.state === 'miss'){ pad.hitK = Math.min(1, pad.hitK + dt / MISS_FADE); continue; }
    }
    /* (the pad nearest its beat first: a hand on two pads at once, one still in its late window, scores the one it is playing) */
    const live = this.pads.filter(p => p.state === 'live').sort((a, b) => Math.abs(t - late - a.beatT) - Math.abs(t - late - b.beatT));
    for (const pad of live){
      const dtb = t - pad.beatT - late;       /* (a tracked hand is read TRACK_DELAY after it was there) */
      if (dtb > WINDOWS.good){ this._miss(pad); continue; }
      if (this.fin) continue;
      if (pad.clap){
        /* a clap: both hands near the meeting point (generously: hands close together in front of the chest); the mouse is one hand, so one is enough */
        const hs = this._hands(pad.i), n = hs.filter(([, h]) => this._near(pad, h, W, H)).length, inNow = n >= (mouse ? 1 : 2), key = 'C' + pad.i;
        if (!inNow){ pad.stay.delete(key); pad.was.delete(key); continue; }
        const entered = !pad.was.has(key), onBeat = pad.stay.has(key) && Math.abs(dtb) <= WINDOWS.perfect;
        pad.was.add(key);
        if (entered || onBeat) this._hit(pad, rate(dtb), W, H, null);
        continue;
      }
      for (const [side, h] of this._hands(pad.i)){
        const key = pad.i + side, inNow = this._inside(pad, h, W, H);
        const entered = inNow && !pad.was.has(key), onBeat = inNow && pad.stay.has(key) && Math.abs(dtb) <= WINDOWS.perfect;
        if (!inNow){ pad.stay.delete(key); pad.was.delete(key); continue; }
        pad.was.add(key);
        if (used.has(key) || !(entered || onBeat)) continue;
        if (pad.pair && !mouse && pad.pair.used.has(key)) continue;
        used.add(key);
        if (pad.pair) pad.pair.used.add(key);
        this._hit(pad, rate(dtb), W, H, key);
        break;
      }
    }
  }
  /* THE RIBBONS: from the start pad's beat to the end pad's beat a light runs along the ribbon; the hand that took the start (or, if it missed, either hand) is followed: the time it spends near the light is counted, and
     a child who stayed near it for at least SWEEP_NEAR of the glide earns SWEEP_BONUS at the end (sparkles all along it). A child who did not follow the ribbon loses nothing: the two pads are judged as pads. */
  _ribbons(dt, W, H){
    const t = this.bt, late = pose.mouse.active ? 0 : TRACK_DELAY, asp = W / H;
    for (const rb of this.ribbons){
      if (rb.done) continue;
      const tt = t - late;
      if (!this.fin && tt >= rb.startT && tt <= rb.endT && this._here(rb.i)){
        const L = ribbonAt(rb, clamp((tt - rb.startT) / (rb.endT - rb.startT), 0, 1));
        rb.total += dt;
        if (this._hands(rb.i).some(([side, h]) => (!rb.key || rb.key === rb.i + side) && Math.hypot((h.x - L.x) * asp, h.y - L.y) < rb.r * SWEEP_K)) rb.near += dt;
      }
      if (tt > rb.endT){
        rb.done = true;
        if (!this.fin && rb.total > 0 && rb.near / rb.total >= SWEEP_NEAR){
          rb.bonus = SWEEP_BONUS; this.score[rb.i] += SWEEP_BONUS; this.total += SWEEP_BONUS; this._stars();
          if (this.fx) for (let q = 0; q <= 4; q++){ const P = ribbonAt(rb, q / 4); this.fx.sparkle(P.x * W, P.y * H, 'ui.gold', 4); }
        }
      }
    }
    this.ribbons = this.ribbons.filter(rb => !rb.done || t < rb.endT + 1.2);
    for (const [k, rb] of this.ribMap) if (rb.endT < t - 3) this.ribMap.delete(k);
  }
  /* the pad that just went (hit or missed): a ribbon whose end pad is gone fades */
  _miss(pad){
    pad.state = 'miss'; pad.hitK = 0; pad.age = 0;
    this.misses[pad.i] += pad.weight || 1; this.combo[pad.i] = 0;      /* (quietly: nothing is lost) */
    if (pad.group) pad.group.failed = true;
  }
  _hit(pad, rating, W, H, key = null){
    const i = pad.i, mult = (pad.gold || pad.giant ? 2 : 1) * (pad.weight || 1), pts = POINTS[rating] * mult;
    if (pad.rib && pad.ev.sweep.role === 'start') pad.rib.key = key;          /* (the hand that took the start is the one that follows the ribbon) */
    pad.state = 'hit'; pad.hitK = 0; pad.age = 0; pad.rating = rating;
    this.score[i] += pts; this.hits[i] += pad.weight || 1; this.total += pts; this._stars();
    if (rating === 'perfect' || rating === 'great'){ this.combo[i]++; if (rating === 'perfect') this.perfects[i]++; if (!this.reduced){ this.pulses.push({ age: 0, hex: PLAYER_COLORS[i] }); if (this.pulses.length > 6) this.pulses.shift(); } }
    const c = this.combo[i], level = c >= COMBO_AT[1] ? 3 : c >= COMBO_AT[0] ? 2 : 1;
    const x = pad.x * W, y = pad.y * H, R = pad.r * H, col = PLAYER_COLORS[i];
    /* (the pop-up starts below POP_TOP: it rises about 100 px, so it never climbs into the score pills and the clock at the top) */
    /* (one pop-up per child at a time, a little smaller in a crowded round, and inside the child's own lane) */
    const ln = this._lane(i), px = clamp(x, (ln.lo + 0.03) * W, (ln.hi - 0.03) * W);
    this.j.pops = this.j.pops.filter(q => q.who !== i);
    this.j.score(px, Math.max(y - R * 1.45, H * 0.15 + 100), pts, { color: col, level: pad.crowd ? Math.min(level, 2) : level });
    const pop = this.j.pops[this.j.pops.length - 1]; if (pop){ pop.who = i; if (pad.crowd) pop.k = 0.8; }
    this._word(pad, rating, x, y, R, W, H);
    this.avatars.hit(pad.x, pad.y, i);
    if (this.fx && (pad.gold || pad.giant)) this.fx.sparkle(x, y, 'ui.gold', pad.giant ? 24 : 10);
    if (this.t - this.sfxAt > 0.09){ this.sfxAt = this.t; if (pad.gold || pad.giant) sfx.gold?.(); else sfx.pop?.(rating === 'perfect' ? 0.1 : 0.25, 0); }
    if (pad.giant) this._giantBurst(W, H);
    /* together: every copy of this beat was hit, for every child that is here, Perfect or Great */
    const grp = pad.group;
    if (grp){
      grp.hits++;
      if (rating !== 'perfect' && rating !== 'great') grp.failed = true;
      if (!grp.failed && !grp.said && grp.hits === grp.pads.length && grp.seats.size >= 2 && grp.seats.size === grp.n) this._together(grp, W, H);
    }
  }
  /* "Together!": a big moment (the shell stamps it; no warning sound, a soft twinkle of its own) and a small bonus for the team, at most once every TOGETHER_GAP seconds */
  _together(grp, W, H){
    grp.said = true;
    if (this.t - this.togetherAt < TOGETHER_GAP) return;
    this.togetherAt = this.t; this.togethers++;
    this.total += TOGETHER_BONUS; this.bonus += TOGETHER_BONUS; this._stars();
    this.moment.say('Together!', { warn: false });
    sfx.twinkle?.();
    if (this.fx) for (const p of grp.pads) this.fx.sparkle(p.x * W, p.y * H, 'ui.gold', 5);
  }
  /* the goal bar's three stars (a third, two thirds, full): a little celebration each time one lights */
  _stars(){
    const n = Math.min(3, Math.floor(this.total / (this.goal / 3) + 1e-9));
    if (n > this.stars){ this.stars = n; sfx.gold?.(); this._kick(4); if (this.fx && !this.fin) this.fx.confetti(this.W * 0.5, this.H * 0.12, 24, 1); }
  }
  /* the rating word: ONE per child at a time (a new one replaces the old, they never stack), small, put below the pad, or beside it, wherever it is clear of every pad that is up */
  _word(pad, rating, x, y, R, W, H){
    const ln = this._lane(pad.i), lo = Math.max(0, ln.lo * W), hi = Math.min(W, ln.hi * W);
    const size = H * (pad.crowd ? 0.027 : 0.032), w = size * 0.62 * RATING_WORD[rating].length, h = size * 1.1, live = this.pads.filter(p => p.state === 'live' && p !== pad);
    const tries = [[0, 1.45], [0, -1.45 - 0.9], [1.35, 0.5], [-1.35, 0.5]];
    let at = null;
    for (const [dx, dy] of tries){
      const wx = clamp(x + dx * (R + w * 0.5), lo + w * 0.5 + 2, Math.max(lo + w * 0.5 + 2, hi - w * 0.5 - 2)), wy = clamp(y + dy * R, H * 0.2, H - h);
      const clear = live.every(p => { const px = p.x * W, py = p.y * H, rr = p.r * H * 1.3; return Math.abs(wx - px) > w * 0.5 + rr || Math.abs(wy - py) > h * 0.5 + rr; });
      if (!at) at = { x: wx, y: wy };       /* (the first place, if none is clear) */
      if (clear){ at = { x: wx, y: wy }; break; }
    }
    this.words = this.words.filter(q => q.i !== pad.i);
    this.words.push({ x: at.x, y: at.y, size, text: RATING_WORD[rating], col: color(RATING_COL[rating]), age: 0, i: pad.i });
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
    const t = this.bt, lerp = (cur, want, rate) => cur + (want - cur) * Math.min(1, rate * dt);
    const wild = t < at(2) ? 0 : t < at(3) ? 0.3 : t < at(4) ? 1 : t < at(5) ? 0 : t < at(6) ? 0.3 : t < at(7) ? 1 : t < CELEBRATE_AT ? 0.7 : 1;
    const calm = t < at(1) ? 0.6 : t >= at(4) && t < at(5) ? 0.8 : 0;
    this.wild = lerp(this.wild, wild, 2); this.calm = lerp(this.calm, calm, 1.5);
    this.moonK = lerp(this.moonK, t >= at(4) ? 1 : 0, 0.7);
    /* the camera leans into the road's bend a little ahead of the viewer (smoothly) */
    this.lean += ((this.reduced ? 0 : roadShapeAt(roadDist(t, SONG) + 2, SONG).c) - this.lean) * Math.min(1, dt * 3);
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
    this.t += dt; this.bt = this.clock.step(dt); dt = Math.min(dt, 0.1); this.W = W; this.H = H;
    for (const q of this.pulses) q.age += dt;
    this.pulses = this.pulses.filter(q => q.age < PULSE_S);
    this.j.step(dt); this.fx && this.fx.step(dt);
    for (const p of this.pads){ p.age += dt; p.hitK = Math.min(1, p.hitK + dt / (p.state === 'hit' ? HIT_FADE : 0.45)); }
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
    const over = this.t >= ROUND - 0.001, bt = this.bt, reduced = this.reduced;
    /* (before the round the road cruises on the intro's beat; the idle clock wraps at 8 s = 16 beats so it stays inside the intro) */
    const st = { t: bt > 0 ? bt : this.idle % 8, grid: SONG, reduced, wild: this.wild, calm: over ? 0 : this.calm, moon: this.moonK };
    /* THE CAMERA (not the pads, nor the hands: those stay where they can be touched): a constant small zoom so its edges never show, a dip on every beat (a bar's first one deeper) and a lean into the
       road's bends, so the whole party bounces and sways with the song. Still when reduced motion is asked for. */
    const beat = reduced || bt <= 0 ? 0 : accentPulse(bt, SONG), cx = W / 2, cy = H * 0.62;
    if (reduced) this.lean = 0;
    c.save();
    if (!reduced){
      const z = CAM.zoom + CAM.beat * beat;
      c.translate(cx, cy + H * CAM.bob * beat); c.rotate(this.lean * CAM.lean); c.scale(z, z); c.translate(-cx, -cy);
    }
    party(c, W, H, st);
    /* a light runs down the road for each Perfect or Great */
    if (!reduced && this.pulses.length) roadPulses(c, W, H, roadDist(bt, SONG), SONG, this.pulses.map(q => ({ k: q.age / PULSE_S, hex: q.hex })));
    c.restore();
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    for (const f of this.fw) firework(c, f.x * W, f.y * H, H * 0.13, clamp(f.k, 0, 1), f.col);
    /* the shared chart, made visible: a dashed gold line joins the copies of the next pad that is coming (when two or more children play) */
    this._shareLine(c, W, H);
    /* the pads: the ones about to be hit last, so the soonest is on top. A pad is a thing: an object colour (never a child's); the child's colour is in the burst, the word and the pop-up.
       EVERYTHING HERE IS ON THE BEAT CLOCK: a pad pops in on its appearing beat, its cue steps in on each beat it passes, it flashes on its own beat, and it hops with every beat. */
    const hop = reduced ? 0 : pulseOf(beatAt(bt, SONG).phase);
    /* the sweep ribbons, under the pads: appearing with the start pad, a light waiting at the start and running to the end pad on its beat */
    for (const rb of this.ribbons){
      const app = reduced ? 1 : clamp((bt - rb.appearT) / 0.25, 0, 1), u = clamp((bt - rb.startT) / (rb.endT - rb.startT), 0, 1), fade = clamp((bt - rb.endT) / 0.5, 0, 1);
      drawRibbon(c, { ax: rb.ax * W, ay: rb.ay * H, cx: rb.cx * W, cy: rb.cy * H, bx: rb.bx * W, by: rb.by * H }, rb.r * H, { a: app, u: bt < rb.startT ? 0 : u, fade });
    }
    const pads = this.pads.slice().sort((a, b) => b.beatT - a.beatT);
    for (const p of pads){
      const col = PAD_COLS[p.kind] || PAD_COLS.pad, x = p.x * W, r = p.r * H, cueFar = p.crowd ? CUE_FAR.crowd : undefined, spread = p.crowd ? 0.42 : this.players >= 3 ? 0.75 : 1;
      let y = p.y * H;
      if (p.state === 'live'){
        const past = bt - p.beatT, m = (p.beatT - bt) / SPB, since = bt - (p.beatT - LEAD_BEATS * SPB);
        const pop = reduced ? 1 : clamp(since / POP_S, 0, 1);
        const flash = past >= 0 ? Math.max(0, 1 - past / 0.18) : 0;
        if (hop) y -= r * 0.07 * hop;
        const cue = past < 0.12 ? cueStep(m, cueFar != null ? cueFar : p.kind === 'giant' ? 0.75 : 1, reduced) : null, ring = p.kind === 'gold' ? 'ui.gold' : 'earth.snow';
        const o = { pop, cue, pulse: reduced ? 0 : flash, tick: hop * (past < 0 ? 1 : 0), land: !reduced && past >= 0 && past < LAND_S ? past / LAND_S : null, kind: p.kind, ring };
        if (p.clap){
          /* a clap: two halves slide in from the sides and meet at the chest's centre exactly on the beat (faster as they close); the closing outline is at the meeting point */
          const e = Math.pow(clamp(1 - m / LEAD_BEATS, 0, 1), 1.5);
          p.halves.forEach((h, k) => drawPad(c, (h.x + (p.x - h.x) * e) * W, (h.y + (p.y - h.y) * e) * H - (hop ? r * 0.07 * hop : 0), r, col, { ...o, cue: null, land: k ? null : o.land }));
          drawCue(c, x, y, r, cue, ring, pop);
        } else drawPad(c, x, y, r, col, o);
      } else if (p.state === 'hit'){
        for (let k = 0; k < (p.clap ? 2 : 1); k++) drawPad(c, x, y, r, col, { k: 1, fade: Math.min(1, 0.45 + 0.55 * p.hitK * 1.3), kind: p.kind });
        hexBurst(c, x, y, r * 0.8, PLAYER_COLORS[p.i], clamp(p.hitK * 1.15, 0, 0.99), spread);
      } else drawPad(c, x, y, r, col, { k: 1, fade: p.hitK, kind: p.kind });
    }
    /* (no rating words on screen: the owner wants no captions during play; a hit still bursts in the child's colour with its points) */
    this.j.draw(c, H);
    if (this.fx) this.fx.draw(c);
    if (shook) c.restore();
    if (this.flashK > 0){ c.save(); c.globalAlpha = this.flashK * 0.25; c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, H); c.restore(); }
    /* the hands go on top of everything, so a child never loses them (and are gone behind the results stage, 0088) */
    this.avatars.drawMitts(c, W, H, this.players);
  }

  /* the next beat's copies, joined by a dashed gold line (only singles, only while they are all still waiting) */
  _shareLine(c, W, H){
    let next = null;
    for (const p of this.pads) if (p.state === 'live' && !p.pair && this.bt < p.beatT + 0.05 && (!next || p.beatT < next.beatT - 1e-6)) next = p;
    if (!next) return;
    const same = this.pads.filter(p => p.state === 'live' && !p.pair && p.group === next.group).sort((a, b) => a.x - b.x);
    if (same.length < 2) return;
    const lead = next.beatT - next.appearT, u = lead > 0.001 ? clamp((this.bt - next.appearT) / lead, 0, 1) : 1;
    c.save(); c.setLineDash([H * 0.018, H * 0.02]); c.lineCap = 'round'; c.lineJoin = 'round';
    const crowd = same.length >= 3; c.globalAlpha = crowd ? 0.14 + 0.2 * u : 0.25 + 0.45 * u; c.strokeStyle = color('ui.gold'); c.lineWidth = Math.max(3, H * (crowd ? 0.004 : 0.0055));
    c.beginPath(); same.forEach((p, k) => k ? c.lineTo(p.x * W, p.y * H) : c.moveTo(p.x * W, p.y * H)); c.stroke();
    c.restore();
  }

  /* ---------- the shell's side ---------- */
  /* the move card in force: the first move at the start, then the lean for the sway */
  card(){
    const t = this.bt, sway = beatTime(SEC[5] - 12);
    return t < 6 ? 'reach' : t >= sway - 0.6 && t < at(5) - 0.5 ? 'lean' : null;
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

  /* for the playtest rig: this child's pads that can still be hit */
  padsFor(i){ return this.pads.filter(p => p.i === i && p.state === 'live'); }
}
