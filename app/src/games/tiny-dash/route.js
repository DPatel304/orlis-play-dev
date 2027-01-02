/* Tiny Dash's route: the fixed 1:30 round (every game is 90 s; a short round, decision 0079), zone by zone, as plain data and pure functions (no canvas, no pose). The game (tiny-dash.js) walks it, the art
   (toolbox/playroom.js, playroom-zones.js) draws it, and test/tiny-dash-route.test.mjs checks it: each zone starts on time, the lane-clear rule holds in every zone for 1 to 4 players, and every moment can be done.
   The pacing checker (`node tools/pacing-check.mjs tiny-dash`) passes every rule on it, as a short round (`short: true`).

   THE PLAYROOM, in 90 s. Start (0:00, the runners tumble out of a tipped-over crayon box and warm up across the rug: running and treats only for the first 15 s; the first jump comes at 0:18), Rug race (0:25,
   jump the rolling balls and the fallen crayons), the train bridge (0:51, duck: the second move, 0:56), along the top of the Shelf (1:01, jump the gaps, duck the mobile), the Slide down the blanket (1:11),
   the Final dash (1:15, the finale, the last 15 s) and the Toy-box finish (1:23, confetti):
   0, 25, 51, 61, 71, 75, 83 seconds, 1:30 in all (ZONES). No rests (a short round needs none, 0079). The old 3:00 route also had the toy train ride, block city (lean), under the bed and the balloon float: they were
   cut to make 90 s; their art, their moment kinds and the lean detector are still in the engine and the art files, so a longer route can bring them back.

   TIME. The zones always come in the same order, each starting at its own second. Inside a zone the world is laid out by NOMINAL time: a moment has `at`, the second it reaches the runners if they
   run at a good steady pace. How hard the team runs changes how fast the world scrolls and, a little, when things arrive (the game keeps a bounded lag, never more than LAG_MAX seconds, that
   eases to nothing before each zone ends), so the zone boundaries never move.

   WORLDS. Zones that look at the same floor share a world, and the world's distance S (RH) runs on through them: floor1 = start, rug, bridge; floor2 = dash and finish; the shelf has its own (the slide goes on in the
   shelf's world). (The old route's train, bed and float worlds are not used.) A zone's `base` is where its world is when the zone begins; `dist` is how far it goes by the zone's end.

   MOMENTS. Each is a template { k, at, grp, ... } that momentsFor(n) turns into one obstacle for every runner (or pair, or the whole row) of n = 1..4 players:
   { id, zone, k, handle, at, who: [runner indexes], x (RH across, from the middle), width, dir (-1 | 1), n (a count, for a line of things) }.
   Handles (the move that clears it): jump, step (the paint: a kind the engine has; Tiny Dash uses none), duck (held while it passes), lean (a tower: lean the way it says; the runner follows the lean; not used in 90 s),
   treat (a sweet or a star: collected by running through it, or leaning into it, in your lane; no card), collect (a line of stars on a ride: not used in 90 s).
   Tiny Dash has exactly two extra moves in 90 s: jump (0:18) and duck (0:56), 38 s apart. */
import { Playroom } from '../../../kit/index.js';
const { footprint, TOYS } = Playroom;
import { makeRoute, M } from '../../../kit/index.js';
/* (the Run type's numbers are no longer re-exported from here: read them from types/run-route.js, or the kit, 0140) */

export const ROUND = 90;
/* ---------- the zones ---------- */
/* kind, energy: for the pacing checker (src/games/pacing.js). steer: 'free' a lean steers a step to each side, 'ride' the riders steer in the wagon (types/run-route.js). world: which world its picture is
   in. dist: how far the world goes in the zone (RH), so its speed is dist / (t1 - t0). run: the team's running sets the world's speed (else it goes at its own steady pace). go: the start's second when
   the dash begins and the world speeds up over `ramp` seconds. lag: a smaller most-behind for this zone. No rests: a short round needs none (0079). */
/* PACE: a good run, RH a second (a quarter faster since 2026-12-24, 0234; it was 9) */
const PACE = 11.25;
export const ZONES = [
  { id: 'start',  name: 'Start',              t0: 0,   t1: 25,  world: 'floor1', run: true,  dist: 242,   base: 0,     go: 2.4, ramp: 2.2, kind: 'zone', energy: 'warm', hint: ['sparkles', 'Stomp to go!'] },
  { id: 'rug',    name: 'Rug race',           t0: 25,  t1: 51,  world: 'floor1', run: true,  dist: 292.5, base: 242,   kind: 'zone', energy: 'build', hint: ['soccerball', 'Run and jump!'] },
  { id: 'bridge', name: 'The train bridge',   t0: 51,  t1: 61,  world: 'floor1', run: false, dist: 90,    base: 534.5, kind: 'setpiece', energy: 'peak', hint: ['train', 'Duck!'] },
  { id: 'shelf',  name: 'Along the shelf',    t0: 61,  t1: 71,  world: 'shelf',  run: true,  dist: 112.5, base: 0,     kind: 'setpiece', energy: 'build', hint: ['glowstar', 'Jump the gaps!'] },
  { id: 'slide',  name: 'The blanket slide',  t0: 71,  t1: 75,  world: 'shelf',  run: false, dist: 60,    base: 112.5,   kind: 'setpiece', energy: 'finale', hint: ['wave', 'Wheee!'] },
  { id: 'dash',   name: 'Final dash',         t0: 75,  t1: 83,  world: 'floor2', run: true,  dist: 90,    base: 0,     kind: 'finale', energy: 'finale', hint: ['teddy', 'To the toy box!'] },
  { id: 'finish', name: 'Toy-box finish',     t0: 83,  t1: 90,  world: 'floor2', run: false, dist: 0,     base: 90,    kind: 'finale', energy: 'finale', hint: ['confetti', 'Hooray!'] }
];

/* ---------- the set pieces: where, in their world, the big things are ---------- */
export const BOX0 = { X: -7.4, S: 8.0, scale: 0.75, mouthDX: 2.55, mouthY: 1.1 };   /* the crayon box the runners tumble out of: its middle, where it lies, its scale, and where its open end is (from its middle) */
export const BRIDGE = { S: 579.5, over: 56.0, speed: 3.6, deck: 3.4 };        /* the train bridge: where it crosses (world), when the runners are under it, how fast the toy train crosses it, the deck's height */
export const BED = { exit: 235 };                                              /* under the bed: where the light at the foot of the bed is (10 RH past the bed's end: the light fills the picture as the float begins) */
export const SHELF = { hw: 8.0, path: 4.4, len: 118.5, gapLen: 2.6 };            /* the shelf-top: 16 RH wide, the path the runners use 8.8; the gaps are 2.6 RH long; the plank ends 6 RH into the slide, where the blanket begins */
export const BOX = { S: 94, front: 4.0, scale: 0.5, rim: 2.22, stand: 1.8 };   /* the toy box of the finish: where it stands in floor2 (4 RH ahead of the runners at the end of the dash), drawn at 0.5, its front rim's height, and how high a runner stands inside it (their legs are behind the front) */
export const SLIDE = { from: 13 };                                             /* the blanket slide: how high (RH) the shelf is above the floor (the old balloon float rose this far) */
export const CITY0 = 606.5;                                                    /* where block city begins in the floor world (its zone's base) */

/* ---------- the scenery: toys standing beside the way, in their world's distance (S) ---------- */
/* [toy, X across, S along, options]. Nothing stands nearer the middle than SIDE (the lane-clear rule, test/tiny-dash-route.test.mjs). A toy shows when it is 58 RH ahead and fades into haze
   past 20. The floor world is built from the approved rug scene (docs/tiny-dash/playroom/A-1-rug-race.png) repeated down the rug, then a block city. */
const LAP = 64;
/* (one big toy at a time on each side, half a lap apart, so none stands in front of another: the owner, 2026-12-22. every: 0 on even laps, 1 on odd ones, else on all) */
const RUG_ITEMS = [['teddy', -12.5, 34], ['toybox', -19, 66, { every: 0 }], ['rings', -9.6, 66, { every: 1 }], ['dollhouse', 12.5, 49, { every: 0 }], ['blocks', 9.2, 49, { every: 1 }]];
export const TRACK_S = Array.from({ length: 9 }, (_, i) => 17 + i * LAP);     /* the toy track crosses the rug here (rails and sleepers flat on the floor: a floor marking), the parked toy train beside it */
function rugScenery(){
  const out = [];
  for (let lap = 0; lap < 10; lap++) for (const [name, X, S0, o] of RUG_ITEMS){
    const S = S0 + lap * LAP;
    if (S > CITY0 - 5 || (o && o.every !== lap % 2)) continue;
    out.push([name, X, S, {}]);
  }
  for (const s of TRACK_S) out.push(['train', 8.3, s - 0.3, { s: 0.7, flip: true }]);
  return out;
}
/* block city: towers of big cubes (tower0 to tower4: three to five cubes each, two cool hues and wood), one every 7.5 RH, the sides alternating and each a little farther out or nearer in; the skyline farther back is in the room's picture */
function cityScenery(){
  const out = [];
  for (let i = 0; i < 29; i++){
    const side = i % 2 ? 1 : -1;
    out.push(['tower' + ((i * 2 + (i >> 2)) % 5), side * (8.6 + (i % 3) * 1.5), CITY0 + 9.5 + i * 7.5, {}]);
  }
  return out;
}
/* the toys round the room are giants, half as big again and a little farther out (the owner, 2026-12-24, 0234) */
const giant = (list) => list.map(([k, X, S, o]) => [k, X * 1.25, S, { ...o, s: (o?.s || 1) * 1.5 }]);
/* a picture laid out for the old pace, spread over the longer way */
const spread = (list) => list.map(([k, X, S, o]) => [k, X, S * 1.25, o]);
export const SCENERY = {
  floor1: [...giant(rugScenery()), ...cityScenery()].sort((a, b) => a[2] - b[2]),
  /* the dash: the same room from another side: a ball pit, the teddy, the dollhouse, a toy box, then the toy box of the finish ahead */
  floor2: giant(spread([['teddy', -12.5, 8], ['rings', 9.6, 14], ['blocks', -9.2, 34, { s: 0.85 }], ['dollhouse', 12.5, 44], ['toybox', -19, 60], ['rings', 10.4, 74], ['teddy', -12.5, 88], ['dollhouse', 12.5, 104]])),
  /* the train ride: the room sliding past on both sides of the track */
  train: [['dollhouse', -12, 20], ['bed', 7.2, 40], ['teddy', -14, 52], ['blocks', -9.4, 62, { s: 0.8 }], ['toybox', 13.5, 70], ['rings', 9.0, 96], ['tower0', -11, 100], ['dollhouse', 13, 136, { flip: true }],
    ['tower3', 9.6, 128], ['teddy', 14, 154], ['toybox', -16, 164], ['bed', 7.2, 182], ['blocks', 9.8, 196, { s: 0.8 }], ['tower2', -11, 204], ['rings', -9, 212], ['dollhouse', -12, 240], ['teddy', -14, 224], ['toybox', 15, 236]].sort((a, b) => a[2] - b[2]),
  /* under the bed: dust bunnies in the corners of the dark */
  bed: Array.from({ length: 24 }, (_, i) => ['dust', (i % 2 ? 1 : -1) * (6.6 + ((i * 37) % 40) / 10), 8 + i * 9.4 + (i % 3) * 1.3, { s: 0.9 + ((i * 13) % 4) * 0.12 }]),
  /* the shelf-top: a piggy bank, a globe and a clock on the shelf beside the path */
  shelf: spread([['piggy', 6.8, 18], ['globe', -6.2, 30], ['clock', 6.4, 44], ['piggy', -6.8, 58, { flip: true }], ['globe', 6.2, 74], ['clock', -6.4, 88], ['piggy', 6.8, 8], ['globe', -6.2, 3]])
};
/* what each toy kind stands across: [x0, x1] of its footprint (from the toys' own sizes) */
export const sceneryFootprints = (world) => SCENERY[world].map(([k, X, S, o]) => ({ k, S, x: footprint(k, X, o || {}), X }));

/* ---------- the moments ---------- */
/* k, at (nominal second), grp: 'each' (one for every runner), 'pairs' (one for each two neighbours; a single left over has its own), 'all' (one across the whole row),
   'wave' (one for every runner, all of them passed the same way: dir), dir: the way (-1 left, 1 right) for a wave; n: how many things in a line; off: where in the lane (a treat: -1, 0, 1 times a lean's
   step; a line of stars on a ride: -1, 0, 1 times the steer range; 0 on the train means they come into your lane by themselves).
   ACTIONS (the checker counts these): a jump every 4 s on the rug, then the bridge's duck, the shelf's gaps and mobile and the final dash's two balls; none on the slide (0070: actions every 3-5 s while active; set pieces excepted). */
/* (LINE: the seconds between the treats in a line on the rug, far enough apart to see each one: they came as a heap) */
const LINE = 0.65;
export const MOMENTS = [
  /* the start: a warm-up run across the rug, treats to run through (the first 15 s teach running only; the first jump at 0:18, its card at 0:16) */
  { zone: 'start', list: [M('sweet', 5.0, 'each', { n: 3, gap: LINE }), M('star', 8.5, 'each', { n: 3, gap: LINE }), M('sweet', 12.0, 'each', { n: 3, gap: LINE }), M('star', 15.0, 'each', { n: 3, gap: LINE }), M('ball', 18.0), M('sweet', 19.8, 'each', { n: 3, gap: LINE }), M('ball', 21.8)] },
  /* the rug race: jump the rolling balls and the fallen crayon, a line of treats between each */
  { zone: 'rug', list: [M('ball', 26.0), M('sweet', 27.7, 'each', { n: 3, gap: LINE }), M('crayon', 30.0, 'pairs'), M('star', 32.0, 'each', { n: 3, gap: LINE }), M('ball', 34.0), M('sweet', 36.0, 'each', { n: 3, gap: LINE }), M('crayon', 38.0, 'pairs'),
    M('star', 40.0, 'each', { n: 3, gap: LINE }), M('ball', 42.0), M('sweet', 44.0, 'each', { n: 3, gap: LINE }), M('ball', 46.0), M('star', 48.0, 'each', { n: 2, gap: LINE }), M('crayon', 50.0, 'pairs')] },
  /* the train bridge: the toy train crosses over; duck (the second move, its card at 0:54) */
  { zone: 'bridge', list: [M('bridge', 56.0, 'all'), M('star', 57.6, 'each', { n: 3, gap: LINE }), M('sweet', 59.6, 'each', { n: 2, gap: LINE })] },
  /* along the shelf-top: jump the gaps, duck the mobile */
  { zone: 'shelf', list: [M('gap', 63.5, 'all'), M('star', 65.0, 'each', { n: 3 }), M('mobile', 66.5, 'all'), M('star', 68.0, 'each', { n: 3 }), M('gap', 69.5, 'all')] },
  /* the final dash: jump a ball, a shower of sweets, a last ball */
  { zone: 'dash', list: [M('ball', 77.5), M('sweet', 79.2, 'each', { n: 5, gap: 0.3 }), M('ball', 81.2)] }
];

/* the gaps in the shelf-top (world RH from the start of the path, a gap each 'gap' moment, centred where the runners meet it) */
export const TOP_GAPS = MOMENTS.find(m => m.zone === 'shelf').list.filter(m => m.k === 'gap').map(m => ({ at: m.at, z: (m.at - ZONES.find(z => z.id === 'shelf').t0) * PACE }));

/* ---------- what the pacing checker reads besides the zones and moments ---------- */
/* the twists that are not asks, one every 10 to 15 s, each a real thing to see (drawn in playroom-zones.js, `fx`):
   the runners tumble out of the crayon box; a teddy waves; a ball bounces across the back of the room; the toy train toots by along the far wall; the toy train starts across the bridge;
   the cuckoo pops out of the clock; the toy box grows ahead. busy: the run and jump into the toy box (no ask, they are busy). */
export const SURPRISES = [
  { t: 0.7, what: 'tumble out of the crayon box' }, { t: 12.0, what: 'a teddy waves' }, { t: 24.5, what: 'a ball bounces across the back of the room' }, { t: 38.0, what: 'the toy train toots by' },
  { t: 52.0, what: 'the toy train starts across the bridge' }, { t: 64.0, what: 'the cuckoo pops out of the clock' }, { t: 77.0, what: 'the toy box grows ahead' },
  { t: 83.0, what: 'run and jump into the toy box', busy: true, dur: 2.35 }
];
/* the celebration: the first runner lands in the toy box (the finish zone's start + the leap's start 0.35 + its run 0.9 + its hop 1.1; tiny-dash-stages.js LEAP) */
export const CELEBRATE = 85.35;

/* ---------- the route ---------- */
export const route = makeRoute({ round: ROUND, short: true, zones: ZONES, moments: MOMENTS, surprises: SURPRISES, celebrate: CELEBRATE, moves: { main: 'run' } });
export const { ZONE_IDS, zoneIndexAt, zoneAt, zoneById, routeZ, momentsFor, arrivalZ } = route;
void TOYS;
