/* Tiny Dash's route: the fixed 3:00 round (decision 0070), zone by zone, as plain data and pure functions (no canvas, no pose). The game (tiny-dash.js) walks it, the art (playroom-art.js, playroom-zones.js)
   draws it, and test/tiny-dash-route.test.mjs checks it: each zone starts on time, the lane-clear rule holds in every zone for 1 to 4 players, and every moment can be done. The pacing checker
   (`node tools/pacing-check.mjs tiny-dash`) passes every rule on it.

   THE PLAYROOM. Start (the runners tumble out of a tipped-over crayon box and warm up across the rug; the first jump comes at 0:24), Rug race (jump the rolling balls), the train bridge (duck, 0:55),
   REST 1: the toy train ride (1:00; the stars come into your lane by themselves), Block city (lean, from 1:27), Under the bed (duck the hem and slats, jump the sock), REST 2: the balloon float (2:10;
   lean to collect stars), along the top of the Shelf (jump the gaps, duck the mobile), the Slide down the blanket, the Final dash and the Toy-box finish (confetti):
   0, 25, 50, 60, 80, 105, 130, 150, 160, 164, 172 seconds, 3:00 in all (ZONES).

   TIME. The zones always come in the same order, each starting at its own second. Inside a zone the world is laid out by NOMINAL time: a moment has `at`, the second it reaches the runners if they
   run at a good steady pace. How hard the team runs changes how fast the world scrolls and, a little, when things arrive (the game keeps a bounded lag, never more than LAG_MAX seconds, that
   eases to nothing before each zone ends), so the zone boundaries never move.

   WORLDS. Zones that look at the same floor share a world, and the world's distance S (RH) runs on through them: floor1 = start, rug, bridge, city (the train ride sits between bridge and city, and
   the floor's distance does not move while it rides); floor2 = dash and finish; bed, float, shelf and train each have their own (the slide goes on in the shelf's world). A zone's `base` is where its
   world is when the zone begins; `dist` is how far it goes by the zone's end.

   MOMENTS. Each is a template { k, at, grp, ... } that momentsFor(n) turns into one obstacle for every runner (or pair, or the whole row) of n = 1..4 players:
   { id, zone, k, handle, at, who: [runner indexes], x (RH across, from the middle), width, dir (-1 | 1), n (a count, for a line of things) }.
   Handles (the move that clears it): jump, step (the paint: a kind the engine has; Tiny Dash uses none), duck (held while it passes), lean (a tower: lean the way it says; the runner follows the lean),
   treat (a sweet or a star: collected by running through it, or leaning into it, in your lane; no card), collect (a line of stars on a ride: lean toward it; with off 0 it comes into your lane by itself).
   Tiny Dash has exactly three extra moves: jump (0:24), duck (0:55) and lean (1:27). */
import { footprint, TOYS } from './playroom-art.js';
import { makeRoute, M } from './types/run-route.js';
export { lanesFor, LANE, WORLD, SIDE, STEP, laneSpan, LAG_MAX, LAG_EASE, WALK, CUE_AHEAD, ZONE_BONUS, TURBO, TREAT, speedOf, zoneDist, HOP, hopAir, RUN_JUMP, JUMP_WINDOW, ZONE, WIDTH, TOWER_OFF,
  LEAN_GAIN, RIDER_W, steerRange, WAGON, HANDLE, CUE, JITTER, isMoment } from './types/run-route.js';

export const ROUND = 180;
/* ---------- the zones ---------- */
/* kind, energy: for the pacing checker (src/games/pacing.js). steer: 'free' a lean steers a step to each side, 'ride' the riders steer in the wagon (types/run-route.js). world: which world its picture is
   in. dist: how far the world goes in the zone (RH), so its speed is dist / (t1 - t0). run: the team's running sets the world's speed (else it goes at its own steady pace). go: the start's second when
   the dash begins and the world speeds up over `ramp` seconds. lag: a smaller most-behind for this zone. The two rests (0070): the toy train ride (1:00 to 1:20) and the balloon float (2:10 to 2:30). */
export const ZONES = [
  { id: 'start',  name: 'Start',              t0: 0,   t1: 25,  world: 'floor1', run: true,  dist: 193.5, base: 0,     go: 2.4, ramp: 2.2, kind: 'zone', energy: 'warm', hint: ['sparkles', 'Stomp to go!'] },
  { id: 'rug',    name: 'Rug race',           t0: 25,  t1: 50,  world: 'floor1', run: true,  dist: 225,   base: 193.5, kind: 'zone', energy: 'build', hint: ['soccerball', 'Run and jump!'] },
  { id: 'bridge', name: 'The train bridge',   t0: 50,  t1: 60,  world: 'floor1', run: false, dist: 72,    base: 418.5, kind: 'setpiece', energy: 'peak', hint: ['train', 'Duck!'] },
  { id: 'train',  name: 'Toy train ride',     t0: 60,  t1: 80,  world: 'train',  run: false, dist: 200,   base: 0,     kind: 'rest', energy: 'rest', steer: 'ride', hint: ['train', 'Enjoy the ride!'] },
  { id: 'city',   name: 'Block city',         t0: 80,  t1: 105, world: 'floor1', run: true,  dist: 225,   base: 490.5, kind: 'zone', energy: 'peak', steer: 'free', hint: ['dice', 'Lean to weave!'] },
  { id: 'bed',    name: 'Under the bed',      t0: 105, t1: 130, world: 'bed',    run: true,  dist: 225,   base: 0,     kind: 'zone', energy: 'peak', hint: ['moon', 'Duck under!'] },
  { id: 'float',  name: 'Balloon float',      t0: 130, t1: 150, world: 'float',  run: false, dist: 200,   base: 0,     kind: 'rest', energy: 'rest', steer: 'ride', hint: ['glowstar', 'Float and lean!'] },
  { id: 'shelf',  name: 'Along the shelf',    t0: 150, t1: 160, world: 'shelf',  run: true,  dist: 90,    base: 0,     kind: 'setpiece', energy: 'build', hint: ['glowstar', 'Jump the gaps!'] },
  { id: 'slide',  name: 'The blanket slide',  t0: 160, t1: 164, world: 'shelf',  run: false, dist: 48,    base: 90,    kind: 'setpiece', energy: 'finale', hint: ['wave', 'Wheee!'] },
  { id: 'dash',   name: 'Final dash',         t0: 164, t1: 172, world: 'floor2', run: true,  dist: 72,    base: 0,     kind: 'finale', energy: 'finale', hint: ['teddy', 'To the toy box!'] },
  { id: 'finish', name: 'Toy-box finish',     t0: 172, t1: 180, world: 'floor2', run: false, dist: 0,     base: 72,    kind: 'finale', energy: 'finale', hint: ['confetti', 'Hooray!'] }
];

/* ---------- the set pieces: where, in their world, the big things are ---------- */
export const BOX0 = { X: -7.4, S: 8.0, scale: 0.75, mouthDX: 2.55, mouthY: 1.1 };   /* the crayon box the runners tumble out of: its middle, where it lies, its scale, and where its open end is (from its middle) */
export const BRIDGE = { S: 454.5, over: 55.0, speed: 3.6, deck: 3.4 };        /* the train bridge: where it crosses (world), when the runners are under it, how fast the toy train crosses it, the deck's height */
export const BED = { exit: 235 };                                              /* under the bed: where the light at the foot of the bed is (10 RH past the bed's end: the light fills the picture as the float begins) */
export const SHELF = { hw: 8.0, path: 4.4, len: 96, gapLen: 2.6 };            /* the shelf-top: 16 RH wide, the path the runners use 8.8; the gaps are 2.6 RH long; the plank ends 6 RH into the slide, where the blanket begins */
export const BOX = { S: 76, front: 4.0, scale: 0.5, rim: 2.22, stand: 1.8 };   /* the toy box of the finish: where it stands in floor2 (4 RH ahead of the runners at the end of the dash), drawn at 0.5, its front rim's height, and how high a runner stands inside it (their legs are behind the front) */
export const SLIDE = { from: 13 };                                             /* the blanket slide: how high (RH) the shelf is above the floor; the balloon float rises this far */
export const CITY0 = 490.5;                                                    /* where block city begins in the floor world (its zone's base) */

/* ---------- the scenery: toys standing beside the way, in their world's distance (S) ---------- */
/* [toy, X across, S along, options]. Nothing stands nearer the middle than SIDE (the lane-clear rule, test/tiny-dash-route.test.mjs). A toy shows when it is 58 RH ahead and fades into haze
   past 20. The floor world is built from the approved rug scene (docs/tiny-dash/playroom/A-1-rug-race.png) repeated down the rug, then a block city. */
const LAP = 64;
const RUG_ITEMS = [['toybox', -19, 42], ['dollhouse', 12.5, 36], ['teddy', -12.5, 34], ['rings', -9.2, 23], ['rings', 9.6, 54], ['blocks', 8.2, 5.4, { s: 0.85 }]];
export const TRACK_S = [17, 81, 145, 209, 273, 337, 401, 465];     /* the toy track crosses the rug here (rails and sleepers flat on the floor: a floor marking), the parked toy train beside it */
function rugScenery(){
  const out = [];
  for (let lap = 0; lap < 8; lap++) for (const [name, X, S0, o] of RUG_ITEMS){
    const S = S0 + lap * LAP;
    if (S > CITY0 - 5) continue;
    out.push([name, X, S, o || {}]);
  }
  for (const s of TRACK_S) out.push(['train', 8.3, s - 0.3, { s: 0.7, flip: true }]);
  return out;
}
/* block city: towers of big cubes (tower0 to tower4: three to five cubes each, two cool hues and wood), one every 7.5 RH, the sides alternating and each a little farther out or nearer in; the skyline farther back is in the room's picture */
function cityScenery(){
  const out = [];
  for (let i = 0; 500 + i * 7.5 <= CITY0 + 225; i++){
    const side = i % 2 ? 1 : -1;
    out.push(['tower' + ((i * 2 + (i >> 2)) % 5), side * (8.6 + (i % 3) * 1.5), 500 + i * 7.5, {}]);
  }
  return out;
}
export const SCENERY = {
  floor1: [...rugScenery(), ...cityScenery()].sort((a, b) => a[2] - b[2]),
  /* the dash: the same room from another side: a ball pit, the teddy, the dollhouse, a toy box, then the toy box of the finish ahead */
  floor2: [['rings', 9.4, 14], ['teddy', -12.5, 22], ['dollhouse', 12.5, 36], ['toybox', -19, 38], ['blocks', 8.2, 58, { s: 0.85 }], ['rings', 10.4, 66], ['blocks', -8.2, 28, { s: 0.85 }], ['teddy', 12.5, 52]].sort((a, b) => a[2] - b[2]),
  /* the train ride: the room sliding past on both sides of the track */
  train: [['dollhouse', -12, 20], ['bed', 7.2, 40], ['teddy', -14, 52], ['blocks', -9.4, 62, { s: 0.8 }], ['toybox', 13.5, 70], ['rings', 9.0, 96], ['tower0', -11, 100], ['dollhouse', 13, 136, { flip: true }],
    ['tower3', 9.6, 128], ['teddy', 14, 154], ['toybox', -16, 164], ['bed', 7.2, 182], ['blocks', 9.8, 196, { s: 0.8 }], ['tower2', -11, 204], ['rings', -9, 212], ['dollhouse', -12, 240], ['teddy', -14, 224], ['toybox', 15, 236]].sort((a, b) => a[2] - b[2]),
  /* under the bed: dust bunnies in the corners of the dark */
  bed: Array.from({ length: 24 }, (_, i) => ['dust', (i % 2 ? 1 : -1) * (6.6 + ((i * 37) % 40) / 10), 8 + i * 9.4 + (i % 3) * 1.3, { s: 0.9 + ((i * 13) % 4) * 0.12 }]),
  /* the shelf-top: a piggy bank, a globe and a clock on the shelf beside the path */
  shelf: [['piggy', 6.8, 18], ['globe', -6.2, 30], ['clock', 6.4, 44], ['piggy', -6.8, 58, { flip: true }], ['globe', 6.2, 74], ['clock', -6.4, 88], ['piggy', 6.8, 8], ['globe', -6.2, 3]]
};
/* what each toy kind stands across: [x0, x1] of its footprint (from the toys' own sizes) */
export const sceneryFootprints = (world) => SCENERY[world].map(([k, X, S, o]) => ({ k, S, x: footprint(k, X, o || {}), X }));

/* ---------- the moments ---------- */
/* k, at (nominal second), grp: 'each' (one for every runner), 'pairs' (one for each two neighbours; a single left over has its own), 'all' (one across the whole row),
   'wave' (one for every runner, all of them passed the same way: dir), dir: the way (-1 left, 1 right) for a wave; n: how many things in a line; off: where in the lane (a treat: -1, 0, 1 times a lean's
   step; a line of stars on a ride: -1, 0, 1 times the steer range; 0 on the train means they come into your lane by themselves).
   ACTIONS (the checker counts these): a jump every 4.5 s on the rug, a lean every 4 s in block city, a duck or a jump every 4 s under the bed; none on the rests (0070: actions every 3-5 s while active). */
export const MOMENTS = [
  /* the start: a warm-up run across the rug, treats to run through (no move to learn until the first jump at 0:24, its card at 0:22) */
  { zone: 'start', list: [M('sweet', 6.0, 'each', { n: 3 }), M('star', 9.5, 'each', { n: 3 }), M('sweet', 13.0, 'each', { n: 3 }), M('star', 16.5, 'each', { n: 3 }), M('sweet', 20.0, 'each', { n: 4 }), M('ball', 24.0)] },
  /* the rug race: jump the rolling balls and the fallen crayon, a line of treats between each */
  { zone: 'rug', list: [M('sweet', 26.7, 'each', { n: 3 }), M('crayon', 28.5, 'pairs'), M('star', 31.0, 'each', { n: 3 }), M('ball', 33.0), M('sweet', 35.5, 'each', { n: 3 }), M('crayon', 37.5, 'pairs'),
    M('star', 40.0, 'each', { n: 3 }), M('ball', 42.0), M('sweet', 44.5, 'each', { n: 3 }), M('ball', 46.5), M('star', 48.6, 'each', { n: 2 })] },
  /* the train bridge: the toy train crosses over; duck */
  { zone: 'bridge', list: [M('bridge', 55.0, 'all')] },
  /* rest 1, the toy train ride: lines of stars come into every rider's lane by themselves (off 0: nothing to do but ride); at 1:04 a shower of two lines */
  { zone: 'train', list: [M('tstar', 62.0, 'each', { n: 4, off: 0 }), M('tstar', 64.0, 'each', { n: 5, off: 0 }), M('tstar', 64.7, 'each', { n: 5, off: 0 }),
    M('tstar', 68.0, 'each', { n: 4, off: 0 }), M('tstar', 71.0, 'each', { n: 4, off: 0 }), M('tstar', 74.0, 'each', { n: 4, off: 0 }), M('tstar', 77.0, 'each', { n: 4, off: 0 })] },
  /* block city: jump fallen blocks, lean to weave between the towers (the first lean, card at 1:25), lean into stars and sweets between */
  { zone: 'city', list: [M('fallen', 83.0, 'pairs'), M('sweet', 85.0, 'each', { n: 3 }), M('tower', 87.0, 'wave', { dir: -1 }), M('star', 89.0, 'each', { n: 3, off: 1 }), M('tower', 91.0, 'wave', { dir: 1 }),
    M('sweet', 93.0, 'each', { n: 3, off: -1 }), M('fallen', 95.0, 'pairs'), M('star', 97.0, 'each', { n: 3 }), M('tower', 99.0, 'wave', { dir: -1 }), M('sweet', 101.0, 'each', { n: 3, off: 1 }), M('tower', 103.0, 'wave', { dir: 1 })] },
  /* under the bed: duck the hem and the slats, jump the sock, glowing stars in the dark */
  { zone: 'bed', list: [M('fringe', 107.0, 'all'), M('star', 109.0, 'each', { n: 3 }), M('sock', 111.0, 'pairs'), M('star', 113.0, 'each', { n: 3 }), M('slat', 115.0, 'all'), M('star', 117.0, 'each', { n: 3 }),
    M('sock', 119.0, 'pairs'), M('star', 121.0, 'each', { n: 3 }), M('fringe', 123.0, 'all'), M('star', 125.0, 'each', { n: 3 }), M('sock', 127.0, 'pairs')] },
  /* rest 2, the balloon float: lines of stars drift by on the left and the right; lean to collect them */
  { zone: 'float', list: [M('tstar', 132.5, 'each', { n: 6, off: 1 }), M('tstar', 136.0, 'each', { n: 6, off: -1 }), M('tstar', 139.5, 'each', { n: 6, off: 1 }), M('tstar', 143.0, 'each', { n: 6, off: -1 }), M('tstar', 146.5, 'each', { n: 6, off: 1 })] },
  /* along the shelf-top: jump the gaps, duck the mobile */
  { zone: 'shelf', list: [M('gap', 152.5, 'all'), M('star', 154.0, 'each', { n: 3 }), M('mobile', 155.5, 'all'), M('star', 157.0, 'each', { n: 3 }), M('gap', 158.5, 'all')] },
  /* the final dash: jump a ball, a shower of sweets, a last ball */
  { zone: 'dash', list: [M('ball', 166.5), M('sweet', 168.2, 'each', { n: 5, gap: 0.3 }), M('ball', 170.2)] }
];

/* the gaps in the shelf-top (world RH from the start of the path, a gap each 'gap' moment, centred where the runners meet it) */
export const TOP_GAPS = MOMENTS.find(m => m.zone === 'shelf').list.filter(m => m.k === 'gap').map(m => ({ at: m.at, z: (m.at - ZONES.find(z => z.id === 'shelf').t0) * 9 }));

/* ---------- what the pacing checker reads besides the zones and moments ---------- */
/* the twists that are not asks, one every 10 to 15 s, each a real thing to see (drawn in playroom-zones.js, `fx`):
   the runners tumble out of the crayon box; a teddy waves; a ball bounces across the back of the room; the toy train toots by along the far wall; the toy train starts across the bridge;
   a shower of stars; the cat's tail swishes past the window; a block tower wobbles; a paper plane glides past the skyline; a dust bunny sneezes; two sleepy eyes blink in the dark; the runners grab party
   balloons and float up; a toy parachutist drifts by; the cuckoo pops out of the clock; the toy box grows ahead. busy: the run and jump into the toy box (no ask, they are busy). */
export const SURPRISES = [
  { t: 0.7, what: 'tumble out of the crayon box' }, { t: 12.0, what: 'a teddy waves' }, { t: 24.5, what: 'a ball bounces across the back of the room' }, { t: 38.0, what: 'the toy train toots by' },
  { t: 51.0, what: 'the toy train starts across the bridge' }, { t: 64.0, what: 'a shower of stars' }, { t: 76.0, what: 'the cat\'s tail swishes past the window' }, { t: 88.5, what: 'a block tower wobbles' },
  { t: 101.0, what: 'a paper plane glides past the skyline' }, { t: 111.5, what: 'a dust bunny sneezes' }, { t: 122.0, what: 'two sleepy eyes blink in the dark' }, { t: 132.0, what: 'everyone grabs a party balloon and floats up' },
  { t: 142.5, what: 'a toy parachutist drifts by' }, { t: 153.0, what: 'the cuckoo pops out of the clock' }, { t: 166.0, what: 'the toy box grows ahead' },
  { t: 172.0, what: 'run and jump into the toy box', busy: true, dur: 2.35 }
];
/* the celebration: the first runner lands in the toy box (the finish zone's start + the leap's start 0.35 + its run 0.9 + its hop 1.1; tiny-dash-stages.js LEAP) */
export const CELEBRATE = 174.35;

/* ---------- the route ---------- */
export const route = makeRoute({ round: ROUND, zones: ZONES, moments: MOMENTS, surprises: SURPRISES, celebrate: CELEBRATE, moves: { main: 'run' } });
export const { ZONE_IDS, zoneIndexAt, zoneAt, zoneById, routeZ, momentsFor, arrivalZ } = route;
void TOYS;
