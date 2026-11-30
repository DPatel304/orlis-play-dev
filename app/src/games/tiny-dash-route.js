/* Tiny Dash's route: the fixed 2:00 round, zone by zone, as plain data and pure functions (no canvas, no pose). The game (tiny-dash.js) walks it, the art (playroom-art.js, playroom-zones.js)
   draws it, and test/tiny-dash-route.test.mjs checks it: each zone starts on time, the lane-clear rule holds in every zone for 1 to 4 players, and every moment can be done.

   THE PLAYROOM. Start (the runners tumble out of a tipped-over crayon box), Rug race, the train bridge, Block city, Under the bed, the Bookshelf climb, along the top of the Shelf, the Slide
   down the blanket, the Toy train ride (the rest zone), the Final dash and the Toy-box finish: 0, 6, 24, 28, 44, 56, 61, 75, 79, 97, 110 seconds, 2:00 in all (ZONES).

   TIME. The zones always come in the same order, each starting at its own second. Inside a zone the world is laid out by NOMINAL time: a moment has `at`, the second it reaches the runners if they
   run at a good steady pace. How hard the team runs changes how fast the world scrolls and, a little, when things arrive (the game keeps a bounded lag, never more than LAG_MAX seconds, that
   eases to nothing before each zone ends), so the zone boundaries never move.

   WORLDS. Zones that look at the same floor share a world, and the world's distance S (RH) runs on through them: floor1 = start, rug, bridge, city; floor2 = dash and finish; bed, climb, shelf and
   train each have their own (the slide goes on in the shelf's world). A zone's `base` is where its world is when the zone begins; `dist` is how far it goes by the zone's end.

   MOMENTS. Each is a template { k, at, grp, ... } that momentsFor(n) turns into one obstacle for every runner (or pair, or the whole row) of n = 1..4 players:
   { id, zone, k, handle, at, who: [runner indexes], x (RH across, from the middle), width, dir (-1 | 1), n (a count, for a line of things) }.
   Handles (the move that clears it): jump, step (the paint: any step to the side), duck (held while it passes), lean (a tower: lean the way it says; the runner follows the lean),
   catch (raise a hand: a sweet or a star), turbo (both arms up: the whistle), collect (lean toward a star on the train). */
import { footprint, TOYS } from './playroom-art.js';
import { makeRoute, M } from './types/run-route.js';
export { lanesFor, LANE, WORLD, SIDE, STEP, laneSpan, LAG_MAX, LAG_EASE, WALK, CUE_AHEAD, ZONE_BONUS, TURBO, speedOf, zoneDist, HOP, hopAir, RUN_JUMP, JUMP_WINDOW, ZONE, WIDTH, TOWER_OFF,
  LEAN_GAIN, RIDER_W, steerRange, WAGON, HANDLE, CUE, JITTER, isMoment } from './types/run-route.js';

export const ROUND = 120;
/* ---------- the zones ---------- */
/* kind, energy: for the pacing checker (src/games/pacing.js). steer: 'free' a lean steers a step to each side, 'ride' the riders steer in the wagon (types/run-route.js).
   world: which world its picture is in. dist: how far the world goes in the zone (RH), so its speed is dist / (t1 - t0). run: the team's running sets the world's speed (else it goes at its own steady
   pace). go: the start's second when the dash begins and the world speeds up over `ramp` seconds. lag: a smaller most-behind for this zone. */
export const ZONES = [
  { id: 'start',  name: 'Start',              t0: 0,   t1: 6,   world: 'floor1', run: true,  dist: 22.4,  base: 0,     go: 2.4, ramp: 2.2, kind: 'zone', energy: 'warm', hint: ['sparkles', 'Stomp to go!'] },
  { id: 'rug',    name: 'Rug race',           t0: 6,   t1: 24,  world: 'floor1', run: true,  dist: 163.2, base: 22.4,  kind: 'zone', energy: 'build', hint: ['soccerball', 'Run, jump, catch!'] },
  { id: 'bridge', name: 'The train bridge',   t0: 24,  t1: 28,  world: 'floor1', run: false, dist: 28.8,  base: 185.6, kind: 'setpiece', energy: 'build', hint: ['train', 'Duck!'] },
  { id: 'city',   name: 'Block city',         t0: 28,  t1: 44,  world: 'floor1', run: true,  dist: 144,   base: 214.4, kind: 'zone', energy: 'peak', steer: 'free', hint: ['dice', 'Lean to weave!'] },
  { id: 'bed',    name: 'Under the bed',      t0: 44,  t1: 56,  world: 'bed',    run: true,  dist: 108,   base: 0,     kind: 'zone', energy: 'build', hint: ['moon', 'Duck under!'] },
  { id: 'climb',  name: 'Bookshelf climb',    t0: 56,  t1: 61,  world: 'climb',  run: true,  dist: 36,    base: 0,     lag: 0.7, kind: 'setpiece', energy: 'build', hint: ['rocket', 'Stomp to climb!'] },
  { id: 'shelf',  name: 'Along the shelf',    t0: 61,  t1: 75,  world: 'shelf',  run: true,  dist: 126,   base: 0,     kind: 'zone', energy: 'peak', hint: ['glowstar', 'Jump the gaps!'] },
  { id: 'slide',  name: 'The blanket slide',  t0: 75,  t1: 79,  world: 'shelf',  run: false, dist: 48,    base: 126,   kind: 'setpiece', energy: 'peak', hint: ['wave', 'Wheee!'] },
  { id: 'train',  name: 'Toy train ride',     t0: 79,  t1: 97,  world: 'train',  run: false, dist: 180,   base: 0,     kind: 'rest', energy: 'rest', steer: 'ride', hint: ['train', 'Lean to collect!'] },
  { id: 'dash',   name: 'Final dash',         t0: 97,  t1: 110, world: 'floor2', run: true,  dist: 118.3, base: 0,     kind: 'zone', energy: 'peak', hint: ['teddy', 'To the toy box!'] },
  { id: 'finish', name: 'Toy-box finish',     t0: 110, t1: 120, world: 'floor2', run: false, dist: 0,     base: 118.3, kind: 'finale', energy: 'finale', hint: ['confetti', 'Hooray!'] }
];

/* ---------- the set pieces: where, in their world, the big things are ---------- */
export const BOX0 = { X: -7.4, S: 8.0, scale: 0.75, mouthDX: 2.55, mouthY: 1.1 };   /* the crayon box the runners tumble out of: its middle, where it lies, its scale, and where its open end is (from its middle) */
export const BRIDGE = { S: 201.44, over: 26.2, speed: 3.6, deck: 3.4 };        /* the train bridge: where it crosses (world), when the runners are under it, how fast the toy train crosses it, the deck's height */
export const BED = { exit: 118 };                                              /* under the bed: where the light at the foot of the bed is */
export const STAIRS = { n: 12, depth: 3.0, rise: 1.0, first: 1.5, hw: 4.6 };   /* the books of the climb: twelve steps of 3 RH, each a RH high; the first riser 1.5 RH ahead of the runners' start; the books are 9.2 RH wide */
export const SHELF = { hw: 8.0, path: 4.4, len: 132, gapLen: 2.6 };            /* the shelf-top: 16 RH wide, the path the runners use 8.8; the gaps are 2.6 RH long; the plank ends 6 RH into the slide, where the blanket begins */
export const BOX = { S: 122.3, front: 4.0, scale: 0.5, rim: 2.22, stand: 1.8 };  /* the toy box of the finish: where it stands in floor2 (4 RH ahead of the runners at the end of the dash), drawn at 0.5, its front rim's height, and how high a runner stands inside it (their legs are behind the front) */
export const SLIDE = { from: 13 };                                             /* the blanket slide: how high (RH) the shelf is above the floor */

/* ---------- the scenery: toys standing beside the way, in their world's distance (S) ---------- */
/* [toy, X across, S along, options]. Nothing stands nearer the middle than SIDE (the lane-clear rule, test/tiny-dash-route.test.mjs). A toy shows when it is 58 RH ahead and fades into haze
   past 20. The floor world is built from the approved rug scene (docs/tiny-dash/playroom/A-1-rug-race.png) repeated down the rug, then a block city. */
const LAP = 64;
const RUG_ITEMS = [['toybox', -19, 42], ['dollhouse', 12.5, 36], ['teddy', -12.5, 34], ['rings', -9.2, 23], ['rings', 9.6, 54], ['blocks', 8.2, 5.4, { s: 0.85 }]];
export const TRACK_S = [17, 81, 145];                      /* the toy track crosses the rug here (rails and sleepers flat on the floor: a floor marking), the parked toy train beside it */
function rugScenery(){
  const out = [];
  for (let lap = 0; lap < 3; lap++) for (const [name, X, S0, o] of RUG_ITEMS){
    const S = S0 + lap * LAP;
    if (S > 200) continue;
    out.push([name, X, S, o || {}]);
  }
  for (const s of TRACK_S) out.push(['train', 8.3, s - 0.3, { s: 0.7, flip: true }]);
  return out;
}
/* block city: towers of big cubes (tower0 to tower4: three to five cubes each, two cool hues and wood), one every 7.5 RH, the sides alternating and each a little farther out or nearer in; the skyline farther back is in the room's picture */
function cityScenery(){
  const out = [];
  for (let i = 0; i < 24; i++){
    const side = i % 2 ? 1 : -1;
    out.push(['tower' + ((i * 2 + (i >> 2)) % 5), side * (8.6 + (i % 3) * 1.5), 188 + i * 7.5, {}]);
  }
  return out;
}
export const SCENERY = {
  floor1: [...rugScenery(), ...cityScenery()].sort((a, b) => a[2] - b[2]),
  /* the dash: the same room from another side: a ball pit, the horse, the dollhouse, the teddy, then the toy box ahead */
  floor2: [['rings', 9.4, 14], ['teddy', -12.5, 22], ['toybox', -19, 38], ['dollhouse', 12.5, 36], ['blocks', 8.2, 58, { s: 0.85 }], ['rings', -9.2, 76], ['teddy', 12.5, 96], ['blocks', -8.2, 104, { s: 0.85 }], ['dollhouse', -13, 112], ['toybox', 18, 114], ['rings', 10.4, 66]].sort((a, b) => a[2] - b[2]),
  /* the train ride: the room sliding past on both sides of the track */
  train: [['dollhouse', -12, 20], ['bed', 7.2, 40], ['teddy', -14, 52], ['blocks', -9.4, 62, { s: 0.8 }], ['toybox', 13.5, 70], ['rings', 9.0, 96], ['tower0', -11, 100], ['dollhouse', 13, 136, { flip: true }],
    ['tower3', 9.6, 128], ['teddy', 14, 154], ['toybox', -16, 164], ['bed', 7.2, 182], ['blocks', 9.8, 196, { s: 0.8 }], ['tower2', -11, 204], ['rings', -9, 212], ['dollhouse', -12, 240], ['teddy', -14, 224], ['toybox', 15, 236]].sort((a, b) => a[2] - b[2]),
  /* under the bed: dust bunnies in the corners of the dark, a lost button's worth of toys */
  bed: Array.from({ length: 11 }, (_, i) => ['dust', (i % 2 ? 1 : -1) * (6.6 + ((i * 37) % 40) / 10), 8 + i * 9.4 + (i % 3) * 1.3, { s: 0.9 + ((i * 13) % 4) * 0.12 }]),
  /* the shelf-top: a piggy bank, a globe and a clock on the shelf beside the path */
  shelf: [['piggy', 6.8, 18], ['globe', -6.2, 30], ['clock', 6.4, 44], ['piggy', -6.8, 58, { flip: true }], ['globe', 6.2, 74], ['clock', -6.4, 88], ['piggy', 6.8, 102], ['globe', -6.2, 116]]
};
/* what each toy kind stands across: [x0, x1] of its footprint (from the toys' own sizes) */
export const sceneryFootprints = (world) => SCENERY[world].map(([k, X, S, o]) => ({ k, S, x: footprint(k, X, o || {}), X }));

/* ---------- the moments ---------- */
/* k, at (nominal second), grp: 'each' (one for every runner), 'pairs' (one for each two neighbours; a single left over has its own), 'all' (one across the whole row),
   'wave' (one for every runner, all of them passed the same way: dir), dir: the way (-1 left, 1 right) for a wave; n: how many things in a line; off: where in the lane (-1, 0, 1 times the steer range) */
export const MOMENTS = [
  /* the rug race: jump rolling balls and a fallen crayon, step round a puddle of paint, catch sweets and stars */
  { zone: 'rug', list: [M('ball', 10.0), M('sweet', 11.8), M('crayon', 13.6, 'pairs'), M('paint', 15.4), M('star', 17.0), M('ball', 18.6), M('paint', 20.2), M('sweet', 21.4), M('crayon', 22.6, 'pairs')] },
  /* the train bridge: the toy train crosses over; duck */
  { zone: 'bridge', list: [M('bridge', 26.2, 'all')] },
  /* block city: lean to weave between the towers, jump fallen blocks, catch stars dropping from the tops */
  { zone: 'city', list: [M('star', 30.2), M('tower', 31.4, 'wave', { dir: -1 }), M('fallen', 33.4, 'pairs'), M('tower', 35.0, 'wave', { dir: 1 }), M('star', 36.4), M('fallen', 37.4, 'pairs'), M('tower', 39.0, 'wave', { dir: -1 }), M('star', 40.6), M('tower', 41.8, 'wave', { dir: 1 })] },
  /* under the bed: duck the hanging fringe and the slats, jump the sock, catch the glowing stars */
  { zone: 'bed', list: [M('fringe', 46.4, 'all'), M('sock', 48.4, 'pairs'), M('slat', 50.2, 'all'), M('star', 51.6), M('sock', 52.8, 'pairs'), M('fringe', 54.2, 'all')] },
  /* along the shelf: jump the gaps between the books, duck the swinging mobile, catch the stars */
  { zone: 'shelf', list: [M('star', 62.8), M('gap', 64.2, 'all'), M('mobile', 66.0, 'all'), M('star', 67.4), M('gap', 68.8, 'all'), M('mobile', 70.4, 'all'), M('star', 71.6), M('gap', 73.0, 'all')] },
  /* the train ride: lean to steer through lines of stars (n of them), both arms up for the whistle's turbo */
  { zone: 'train', list: [M('tstar', 81.6, 'each', { n: 5, off: 1 }), M('turbo', 84.0, 'all'), M('tstar', 86.6, 'each', { n: 5, off: -1 }), M('tstar', 89.0, 'each', { n: 5, off: 1 }), M('turbo', 91.0, 'all'), M('tstar', 93.2, 'each', { n: 5, off: -1 })] },
  /* the final dash: jump a ball, catch a shower of sweets, a last ball */
  { zone: 'dash', list: [M('ball', 99.6), M('sweet', 101.4), M('star', 102.4), M('sweet', 103.4), M('sweet', 104.4), M('star', 105.4), M('sweet', 106.4), M('ball', 108.2)] }
];

/* the gaps in the shelf-top (world RH from the start of the path, a gap each 'gap' moment, centred where the runners meet it) */
export const TOP_GAPS = MOMENTS.find(m => m.zone === 'shelf').list.filter(m => m.k === 'gap').map(m => ({ at: m.at, z: (m.at - ZONES.find(z => z.id === 'shelf').t0) * 9 }));

/* ---------- what the pacing checker reads besides the zones and moments ---------- */
/* the twists that are not asks, from the route above (authored from its zones' notes in docs/tiny-dash.md; the checker's 10-15 s rule is about these): the runners tumble out of the crayon box,
   the toy train crosses over the bridge, the bed's dark closes over (the hem goes over us), the camera starts to climb, the slide down the blanket, the toy box grows ahead, the leap into the box */
export const SURPRISES = [
  { t: 0.7, what: 'tumble out of the crayon box' }, { t: 26.2, what: 'the toy train crosses over the bridge' }, { t: 44, what: 'the dark under the bed closes over' },
  { t: 56, what: 'the camera climbs the bookshelf' }, { t: 75, what: 'the slide down the blanket' }, { t: 97, what: 'the toy box grows ahead' }, { t: 110.35, what: 'the leap into the toy box' }
];
/* the celebration: the first runner lands in the toy box (the finish zone's start + the leap's start 0.35 + its run 0.9 + its hop 1.1; tiny-dash.js LEAP) */
export const CELEBRATE = 112.35;

/* ---------- the route ---------- */
export const route = makeRoute({ round: ROUND, zones: ZONES, moments: MOMENTS, surprises: SURPRISES, celebrate: CELEBRATE, moves: { main: 'run' } });
export const { ZONE_IDS, zoneIndexAt, zoneAt, zoneById, routeZ, momentsFor, arrivalZ } = route;
void TOYS;
