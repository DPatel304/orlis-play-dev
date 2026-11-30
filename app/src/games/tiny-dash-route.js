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
import { lanesFor, footprint, LANE, TOYS } from './playroom-art.js';

export { lanesFor, LANE };
export const WORLD = {
  RH: 0.235,          /* a runner's height, in screen heights (at the runners' depth) */
  HALF: 0.5,          /* a runner's footprint is 1 RH wide (arms and dust included): +-HALF round the lane's middle */
  SIDE: 3.6,          /* a floor prop's inner edge is never nearer the middle than this: 4 runners' outer lane ends at 2.45, and a runner who steps aside (1.15 RH) from the outer lane ends at 3.6 */
  STEP: 1.15,         /* a runner's step aside, RH (a puddle is 1.1 across, a runner 1.0: this clears it by 0.1) */
  SPEED: 9            /* how fast the world goes by at a good run, RH a second */
};
export const SIDE = WORLD.SIDE, STEP = WORLD.STEP;
/* the strip across the way a runner in that lane covers, RH from the middle: [x0, x1] */
export const laneSpan = (lane, off = 0) => [lane * LANE + off - WORLD.HALF, lane * LANE + off + WORLD.HALF];

export const ROUND = 120;
/* how far the zones' world is behind the clock at most (seconds), and how long before a zone's end it is eased to nothing */
export const LAG_MAX = 0.9, LAG_EASE = 1.6;
/* the walking floor: a player who is not running at all still moves at this share of the top speed (nobody is stuck) */
export const WALK = 0.55;
/* how early Cubo calls a move (seconds before it arrives) */
export const CUE_AHEAD = 1.5;
/* a zone bonus for everyone present, at each transition */
export const ZONE_BONUS = 5;
/* the train's whistle turbo: how long it lasts, and how long before it can start again */
export const TURBO = { secs: 1.5, cool: 3 };

/* ---------- the zones ---------- */
/* world: which world its picture is in. dist: how far the world goes in the zone (RH), so its speed is dist / (t1 - t0). run: the team's running sets the world's speed (else it goes at its own steady
   pace). go: the start's second when the dash begins and the world speeds up over `ramp` seconds. lag: a smaller most-behind for this zone. */
export const ZONES = [
  { id: 'start',  name: 'Start',              t0: 0,   t1: 6,   world: 'floor1', run: true,  dist: 22.4,  base: 0,     go: 2.4, ramp: 2.2, hint: ['sparkles', 'Stomp to go!'] },
  { id: 'rug',    name: 'Rug race',           t0: 6,   t1: 24,  world: 'floor1', run: true,  dist: 163.2, base: 22.4,  hint: ['soccerball', 'Run, jump, catch!'] },
  { id: 'bridge', name: 'The train bridge',   t0: 24,  t1: 28,  world: 'floor1', run: false, dist: 28.8,  base: 185.6, hint: ['train', 'Duck!'] },
  { id: 'city',   name: 'Block city',         t0: 28,  t1: 44,  world: 'floor1', run: true,  dist: 144,   base: 214.4, hint: ['dice', 'Lean to weave!'] },
  { id: 'bed',    name: 'Under the bed',      t0: 44,  t1: 56,  world: 'bed',    run: true,  dist: 108,   base: 0,     hint: ['moon', 'Duck under!'] },
  { id: 'climb',  name: 'Bookshelf climb',    t0: 56,  t1: 61,  world: 'climb',  run: true,  dist: 36,    base: 0,     lag: 0.7, hint: ['rocket', 'Stomp to climb!'] },
  { id: 'shelf',  name: 'Along the shelf',    t0: 61,  t1: 75,  world: 'shelf',  run: true,  dist: 126,   base: 0,     hint: ['glowstar', 'Jump the gaps!'] },
  { id: 'slide',  name: 'The blanket slide',  t0: 75,  t1: 79,  world: 'shelf',  run: false, dist: 48,    base: 126,   hint: ['wave', 'Wheee!'] },
  { id: 'train',  name: 'Toy train ride',     t0: 79,  t1: 97,  world: 'train',  run: false, dist: 180,   base: 0,     hint: ['train', 'Lean to collect!'] },
  { id: 'dash',   name: 'Final dash',         t0: 97,  t1: 110, world: 'floor2', run: true,  dist: 118.3, base: 0,     hint: ['teddy', 'To the toy box!'] },
  { id: 'finish', name: 'Toy-box finish',     t0: 110, t1: 120, world: 'floor2', run: false, dist: 0,     base: 118.3, hint: ['confetti', 'Hooray!'] }
];
export const ZONE_IDS = ZONES.map(z => z.id);
export const zoneIndexAt = (t) => { for (let i = ZONES.length - 1; i >= 0; i--) if (t >= ZONES[i].t0) return i; return 0; };
export const zoneAt = (t) => ZONES[zoneIndexAt(t)];
export const zoneById = (id) => ZONES.find(z => z.id === id);
export const speedOf = (z) => z.dist / (z.t1 - z.t0);

/* how far the world has gone u seconds into a zone (RH from the zone's `base`). The start sits still until the dash begins, then speeds up smoothly (smoothstep over `ramp`
   seconds) to a steady pace that covers `dist` by the zone's end; every other zone goes at one steady pace. */
export function zoneDist(z, u){
  if (z.go == null) return speedOf(z) * u;
  const T = z.t1 - z.t0, vmax = z.dist / (T - z.go - z.ramp / 2);          /* (the ramp's area is half of ramp * vmax) */
  if (u <= z.go) return 0;
  const a = Math.min(u - z.go, z.ramp);
  const ramp = (x) => vmax * z.ramp * (x * x * x / (z.ramp ** 3) * (1 - x / (2 * z.ramp)));
  const r = a >= z.ramp ? vmax * z.ramp / 2 : ramp(a);
  return r + (u > z.go + z.ramp ? vmax * (u - z.go - z.ramp) : 0);
}
/* the world's place (RH from the world's origin) at nominal time tau (seconds into the round) */
export function routeZ(tau){ const z = zoneAt(tau); return z.base + zoneDist(z, Math.min(tau, z.t1) - z.t0); }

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
const RUG_ITEMS = [['toybox', -19, 42], ['dollhouse', 12.5, 36], ['teddy', -12.5, 34], ['top', 5.8, 27], ['rings', -6.5, 23], ['crayons', -11.6, 10], ['blocks', 5.9, 5.4, { s: 0.85 }]];
export const TRACK_S = [17, 81, 145];                      /* the toy track crosses the rug here (rails and sleepers flat on the floor: a floor marking), the parked toy train beside it */
function rugScenery(){
  const out = [];
  for (let lap = 0; lap < 3; lap++) for (const [name, X, S0, o] of RUG_ITEMS){
    const S = S0 + lap * LAP;
    if (name === 'crayons' && lap === 0) continue;                      /* (the crayon box is there at the start) */
    if (S > 200) continue;
    out.push([name, X, S, o || {}]);
  }
  for (const s of TRACK_S) out.push(['train', 8.3, s - 0.3, { s: 0.8, flip: true }]);
  return out;
}
/* block city: two walls of skyscrapers (columns of letter blocks, two to a cluster, a cluster every 18 RH on each side, the sides staggered), the skyline farther back is in the room's picture */
const CITY = [[5, 8], [9, 6], [7, 11], [8, 12]];
function cityScenery(){
  const out = [];
  for (let i = 0; i < 14; i++){
    const S = 190 + i * 18;
    CITY[i % 4].forEach((n, j) => out.push(['col' + n, 7.4 + j * 2.2, S + j * 0.1, {}]));
    CITY[(i + 2) % 4].forEach((n, j) => out.push(['col' + n, -(7.4 + j * 2.2), S + 9 + j * 0.1, {}]));
  }
  return out;
}
export const SCENERY = {
  floor1: [...rugScenery(), ...cityScenery(), ['fringe', 0, 360.4, { y: 1.3 }]].sort((a, b) => a[2] - b[2]),
  /* the dash: the same room from another side: a ball pit, the horse, the dollhouse, the teddy, then the toy box ahead */
  floor2: [['rings', 6.8, 14], ['teddy', -12.5, 22], ['toybox', -19, 38], ['dollhouse', 12.5, 36], ['top', -5.8, 34], ['crayons', -11.6, 50, { }], ['blocks', 5.9, 58, { s: 0.85 }], ['ballpit', 10.5, 68], ['rings', -6.5, 76], ['horse', -13.5, 84], ['teddy', 12.5, 96], ['top', 5.8, 100], ['blocks', -5.9, 104, { s: 0.85 }], ['dollhouse', -13, 112], ['toybox', 18, 114]].sort((a, b) => a[2] - b[2]),
  /* the train ride: the room sliding past on both sides of the track */
  train: [['dollhouse', -12, 20], ['bed', 7.2, 40], ['teddy', -14, 52], ['blocks', -9.4, 62, { s: 0.8 }], ['toybox', 13.5, 70], ['crayons', -16.5, 84], ['rings', 9.0, 96], ['horse', -15.5, 108], ['ballpit', 12, 120], ['dollhouse', 13, 136, { flip: true }],
    ['top', -8.4, 142, { s: 0.9 }], ['teddy', 14, 154], ['toybox', -16, 164], ['bed', 7.2, 182], ['blocks', 9.8, 196, { s: 0.8 }], ['tower', -11, 204], ['crayons', 16, 214, { flip: true }], ['horse', 14.5, 226], ['dollhouse', -12, 240]].sort((a, b) => a[2] - b[2]),
  /* under the bed: dust bunnies in the corners of the dark, a lost button's worth of toys */
  bed: [['fringe', 0, 2, { y: 1.3 }], ...Array.from({ length: 16 }, (_, i) => ['dust', (i % 2 ? 1 : -1) * (6.4 + ((i * 37) % 50) / 10), 8 + i * 6.6 + (i % 3) * 1.3, { s: 0.7 + ((i * 13) % 4) * 0.1 }])],
  /* the shelf-top: a piggy bank, a globe and a clock on the shelf beside the path */
  shelf: [['piggy', 6.4, 18], ['globe', -5.6, 30], ['clock', 5.6, 44], ['piggy', -6.4, 58, { flip: true }], ['globe', 5.6, 74], ['clock', -5.6, 88], ['piggy', 6.4, 102], ['globe', -5.6, 116]]
};
/* what each toy kind stands across: [x0, x1] of its footprint (from the toys' own sizes) */
export const sceneryFootprints = (world) => SCENERY[world].map(([k, X, S, o]) => ({ k, S, x: footprint(k, X, o || {}), X }));

/* ---------- how a move is done: the jump, the zones of the obstacles ---------- */
/* a hop (a jump detected, or scheduled to meet an obstacle): HOP.dur seconds in the air, as high as HOP.peak RH at HOP.lead seconds in. */
export const HOP = { dur: 0.8, peak: 2.1, lead: 0.4 };
export const hopAir = (u) => u > 0 && u < 1 ? HOP.peak * Math.sin(Math.PI * u) : 0;
/* the jump threshold while running (JumpWatch): stricter than the hop for standing (HOP: rise 0.04, speed 0.3) because a runner's bounce rises too. docs/tiny-dash.md first said rise 0.08, speed 0.5; on the
   playtest rig that missed half of a grown-up's jumps while running (72 of 138 in 3 minutes). 0.06 / 0.4 sees all of them (adult and child), and it is 3 times the rig's bounce: a 7 cm bounce (a heavy-footed
   child, twice the rig's) trips the hop 3 times in 3 minutes and this none; it takes 10 cm. A real child's bounce is the open question (docs/tiny-dash.md). */
export const RUN_JUMP = { rise: 0.06, speed: 0.4, feet: true };
/* a jump counts for an obstacle if it comes this long before the obstacle reaches the runner, up to this long before (the hop is then timed to be over it) */
export const JUMP_WINDOW = [1.0, 0.3];
/* what each obstacle covers along the way (RH, rel = how far ahead of the runner: from lo (past) to hi (still ahead)) and the height the hop must clear (RH) */
export const ZONE = {
  ball: { lo: -0.9, hi: 0.9, h: 1.4 }, crayon: { lo: -0.8, hi: 0.8, h: 0.9 }, fallen: { lo: -0.8, hi: 0.8, h: 1.0 }, sock: { lo: -0.9, hi: 1.4, h: 0.5 },
  gap: { lo: -1.3, hi: 1.3, h: 0.45 },
  paint: { lo: -0.8, hi: 1.6, h: 0 }, tower: { lo: -0.9, hi: 0.9, h: 0 }
};
/* widths across the way (RH) of the things in a lane: a ball is 1.5 across (so one for every runner never reaches a neighbour's lane, four players 1.3 apart), a puddle 1.1 (one runner's lane), a tower 1.1,
   a crayon, a fallen block and a sock lie across a pair of lanes (WIDTH.min, widened to the pair) */
export const WIDTH = { ball: 1.5, crayon: 1.6, fallen: 1.6, sock: 1.6, paint: 1.1, tower: 1.1, sweet: 0.6, star: 0.6, tstar: 0.6 };
/* the tower sits this far off its runner's lane centre, on the side AWAY from the way it must be passed: a lean of the right way (a little over half the step) clears it, the wrong way cannot */
export const TOWER_OFF = 0.55;
/* a lean value (-1..1) is a sideways move of up to STEP RH (the runner slides a little: tiny-dash.js); this much lean (1.4 times) fills it */
export const LEAN_GAIN = 1.4;
/* the train: each rider can tilt this far to each side of their place in the wagon (the lane's spacing minus a rider's width, halved) */
export const RIDER_W = 0.7;
export const steerRange = (n) => n <= 1 ? 1.1 : (Math.abs(lanesFor(n)[1] - lanesFor(n)[0]) * LANE * 0.85 - RIDER_W) / 2;
/* the wagon is 4.7 RH wide inside; the riders stand at 0.85 of their lane */
export const WAGON = { hw: 2.35, lane: 0.85 };

/* ---------- the moments ---------- */
/* k, at (nominal second), grp: 'each' (one for every runner), 'pairs' (one for each two neighbours; a single left over has its own), 'all' (one across the whole row),
   'wave' (one for every runner, all of them passed the same way: dir), dir: the way (-1 left, 1 right) for a wave; n: how many things in a line; off: where in the lane (-1, 0, 1 times the steer range) */
const M = (k, at, grp = 'each', extra = {}) => ({ k, at, grp, ...extra });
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
export const HANDLE = { ball: 'jump', crayon: 'jump', fallen: 'jump', sock: 'jump', gap: 'jump', paint: 'step', bridge: 'duck', fringe: 'duck', slat: 'duck', mobile: 'duck', tower: 'lean', sweet: 'catch', star: 'catch', tstar: 'collect', turbo: 'turbo' };
/* the move card Cubo shows for each, and his words */
export const CUE = {
  jump: ['jump', 'Jump!'], step: ['side', 'Step!'], duck: ['duck', 'Duck!'], lean: ['lean', 'Lean!'], catch: ['reach', 'Catch!'], turbo: ['reach', 'Arms up!'], collect: ['lean', 'Lean!'], run: ['stomp', 'Run, run, run!']
};
/* a little different time for each runner, so it does not look drilled (seconds) */
export const JITTER = [0, 0.14, -0.1, 0.2];

/* the thing's footprint a runner meets, across the way: its x (RH from the middle) and width, for a runner in lane x0 */
function place(k, grp, lanesX, who, dir){
  const x0 = lanesX[who[0]], x1 = lanesX[who[who.length - 1]], mid = (x0 + x1) / 2;
  if (k === 'tower') return { x: x0 - dir * TOWER_OFF, width: WIDTH.tower };
  if (grp === 'pairs') return { x: mid, width: who.length > 1 ? Math.max(WIDTH[k], x1 - x0 + 1.0) : WIDTH[k] };
  return { x: mid, width: WIDTH[k] || 1.0 };
}
/* the obstacles for n runners (1..4), in time order */
export function momentsFor(n){
  const lanes = lanesFor(n).map(l => l * LANE), out = [];
  for (const { zone, list } of MOMENTS) for (const m of list){
    const handle = HANDLE[m.k], base = { zone, k: m.k, handle, n: m.n || 1, off: m.off || 0 };
    const groups = m.grp === 'all' ? [[...Array(n).keys()]]
      : m.grp === 'pairs' ? Array.from({ length: Math.ceil(n / 2) }, (_, g) => [2 * g, 2 * g + 1].filter(i => i < n))
      : Array.from({ length: n }, (_, i) => [i]);
    groups.forEach((who, gi) => {
      const dir = m.k === 'tower' || m.grp === 'wave' ? m.dir : m.k === 'paint' ? (lanes[who[0]] < 0 || (lanes[who[0]] === 0 && who[0] % 2 === 0) ? -1 : 1) : 0;
      if (m.k === 'tower'){
        /* a wave: one tower in front of each runner, each off to the side away from the way they pass it */
        for (const i of who){ const p = place(m.k, m.grp, lanes, [i], m.dir); out.push({ ...base, id: `${m.k}@${m.at}#${i}`, at: m.at + JITTER[i] * 0.5, who: [i], dir, ...p }); }
        return;
      }
      const p = place(m.k, m.grp, lanes, who, dir), jit = JITTER[gi % 4] * (m.grp === 'all' ? 0 : 1);
      out.push({ ...base, id: `${m.k}@${m.at}#${gi}`, at: m.at + jit, who, dir, ...p });
    });
  }
  return out.sort((a, b) => a.at - b.at);
}
/* the moments that count as "moments cleared" (one point each): everything except the treats (they count as treats) and the turbo and stars on the train (they have their own scoring) */
export const isMoment = (o) => o.handle === 'jump' || o.handle === 'step' || o.handle === 'duck' || o.handle === 'lean' || o.handle === 'turbo';
/* the nominal arrival second of an obstacle, and where the world is then (RH) */
export const arrivalZ = (o) => routeZ(o.at);
void TOYS;
