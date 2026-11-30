/* Tiny Dash's route: the fixed 2:00 round, zone by zone, as plain data and pure functions (no canvas, no pose). The game (tiny-dash.js) walks it, the art
   (tiny-dash-art.js, tiny-dash-zones-art.js) draws it, and test/tiny-dash-route.test.mjs checks it: each zone starts on time, the lane-clear rule holds in every
   zone for 1 to 4 players, and every moment can be done.

   TIME. The round is ROUND = 120 s and the zones always come in the same order, each starting at its own second (ZONES). Inside a zone the world is laid out by NOMINAL
   time: a moment has `at`, the second it reaches the runners if they run at a good steady pace. How hard the team runs changes how fast the world scrolls and, a little,
   when things arrive (the game keeps a bounded lag, never more than LAG_MAX seconds, that eases to nothing before each zone ends), so the zone boundaries never move.

   MOMENTS. Each is a template { k, at, grp, ... } that momentsFor(n) turns into one obstacle for every runner (or pair, or the whole row) of n = 1..4 players:
   { id, zone, k, handle, at, who: [runner indexes], x (RH across the aisle, from the middle), width, dir (-1 | 1), n (a count, for a line of things) }.
   Handles (the move that clears it): jump, step (the milk: any step to the side), duck (held while it passes), lean (the ice: lean the way it says; the runner follows the
   lean), catch (raise a hand: a treat), turbo (both arms up), collect (lean toward a star in the toy car). */
import { AISLE, layout, lanesFor, laneSpan, OBSTACLE_W } from './tiny-dash-art.js';

export const ROUND = 120;
export const LANE = AISLE.LANE, STEP = AISLE.STEP, SIDE = AISLE.SIDE;
/* how far the zones' world is behind the clock at most (seconds), and how long before a zone's end it is eased to nothing */
export const LAG_MAX = 0.9, LAG_EASE = 1.6;
/* the walking floor: a player who is not running at all still moves at this share of the top speed (nobody is stuck) */
export const WALK = 0.55;
/* how early Cubo calls a move (seconds before it arrives) */
export const CUE_AHEAD = 1.5;
/* a zone bonus for everyone present, at each transition */
export const ZONE_BONUS = 5;
/* the toy car's turbo: how long it lasts, and how long before it can start again */
export const TURBO = { secs: 1.5, cool: 3 };

/* ---------- the zones ---------- */
/* world: which picture it is drawn in ('aisle' is tiny-dash-art's drawAisle on ROUTE_AISLE; 'toy' the same on ROUTE_TOY; the others are the zones' own art).
   dist: how far the world goes in the zone (RH), so its speed is dist / (t1 - t0). run: the team's running sets the world's speed (else it goes at its own steady pace).
   go: the start's second when the dash begins and the world speeds up over `ramp` seconds. */
export const ZONES = [
  { id: 'start',   name: 'Start',            t0: 0,   t1: 6,   world: 'aisle', run: true,  dist: 22.4,  base: 0,     go: 2.4, ramp: 2.2, hint: ['sparkles', 'Stomp to go!'] },
  { id: 'aisle',   name: 'Aisle',            t0: 6,   t1: 24,  world: 'aisle', run: true,  dist: 163.2, base: 22.4,  hint: ['orange', 'Run, jump, catch!'] },
  { id: 'cart',    name: 'The cart',         t0: 24,  t1: 28,  world: 'aisle', run: false, dist: 28.8,  base: 185.6, hint: ['basket', 'Duck!'] },
  { id: 'freezer', name: 'Freezer aisle',    t0: 28,  t1: 44,  world: 'aisle', run: true,  dist: 144,   base: 214.4, hint: ['snowflake', 'Slippery! Lean!'] },
  { id: 'ramp',    name: 'The broken shelf', t0: 44,  t1: 49,  world: 'aisle', run: true,  dist: 38.4,  base: 358.4, lag: 0.7, hint: ['rocket', 'Stomp to climb!'] },
  { id: 'shelf',   name: 'Shelf-tops',       t0: 49,  t1: 67,  world: 'shelf', run: true,  dist: 162,   base: 0,     hint: ['glowstar', 'Jump the gaps!'] },
  { id: 'drop',    name: 'The drop',         t0: 67,  t1: 71,  world: 'toy',   run: false, dist: 8,     base: 40,     hint: ['firework', 'Wheee!'] },
  { id: 'ride',    name: 'Toy car ride',     t0: 71,  t1: 89,  world: 'toy',   run: false, dist: 180,   base: 48,     hint: ['car', 'Lean to steer!'] },
  { id: 'belt',    name: 'Checkout',         t0: 89,  t1: 107, world: 'belt',  run: true,  dist: 162,   base: 0,     hint: ['basket', 'Run against the belt!'] },
  { id: 'doors',   name: 'The doors',        t0: 107, t1: 120, world: 'doors', run: false, dist: 0,     base: 0,     hint: ['sunflower', 'Hooray!'] }
];
export const ZONE_IDS = ZONES.map(z => z.id);
export const zoneIndexAt = (t) => { for (let i = ZONES.length - 1; i >= 0; i--) if (t >= ZONES[i].t0) return i; return 0; };
export const zoneAt = (t) => ZONES[zoneIndexAt(t)];
export const zoneById = (id) => ZONES.find(z => z.id === id);
export const speedOf = (z) => z.dist / (z.t1 - z.t0);

/* how far the world has gone u seconds into a zone (RH from the zone's `base`). The start sits still until the dash begins, then speeds up smoothly (smoothstep over `ramp`
   seconds) to a steady pace that covers `dist` by the zone's end; every other zone goes at one steady pace. */
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
export function zoneDist(z, u){
  if (z.go == null) return speedOf(z) * u;
  const T = z.t1 - z.t0, vmax = z.dist / (T - z.go - z.ramp / 2);          /* (the ramp's area is half of ramp * vmax) */
  if (u <= z.go) return 0;
  const a = Math.min(u - z.go, z.ramp);
  /* the integral of vmax * smoothstep(x / ramp), then steady */
  const ramp = (x) => vmax * z.ramp * (x * x * x / (z.ramp ** 3) * (1 - x / (2 * z.ramp)) );
  const r = a >= z.ramp ? vmax * z.ramp / 2 : ramp(a);
  return r + (u > z.go + z.ramp ? vmax * (u - z.go - z.ramp) : 0);
}
/* the world's place (RH from the world's origin) at nominal time tau (seconds into the round) */
export function routeZ(tau){ const z = zoneAt(tau); return z.base + zoneDist(z, Math.min(tau, z.t1) - z.t0); }

/* ---------- the aisle world: one run through the store, drawn by drawAisle ---------- */
const RUN = (n) => n * AISLE.TILE, GAP = RUN(4);
/* cereal 0..76.8 (the dash starts at the bag, on the left), a cross-aisle, fruit and veg ..185.6, the cart's cross-aisle ..214.4, frozen ..358.4, a cross-aisle, bakery (the broken shelf) */
export const ROUTE_AISLE = layout([
  { kind: 'run', theme: 'cereal', len: RUN(24), things: [],
    props: [{ k: 'receipt', side: 1, at: 14 }, { k: 'button', side: 1, at: 30 }, { k: 'gummy', side: 1, at: 44 }, { k: 'tag', side: -1, at: 40 }, { k: 'box', side: -1, at: 56 }, { k: 'coin', side: 1, at: 62 }] },
  { kind: 'gap', len: GAP, moment: 'free' },
  { kind: 'run', theme: 'fruit', len: RUN(30), things: [],
    props: [{ k: 'wet', side: 1, at: 6 }, { k: 'crate', side: -1, at: 14 }, { k: 'bananas', side: 1, at: 26 }, { k: 'sticker', side: -1, at: 34 }, { k: 'apples', side: 1, at: 48 }, { k: 'coin', side: -1, at: 58 }, { k: 'crate', side: 1, at: 70 }, { k: 'bananas', side: -1, at: 80 }] },
  { kind: 'gap', len: RUN(9), moment: 'cart' },
  { kind: 'run', theme: 'frozen', len: RUN(45), things: [],
    props: [{ k: 'frost', side: -1, at: 6 }, { k: 'tub', side: 1, at: 14 }, { k: 'receipt', side: -1, at: 24 }, { k: 'gummy', side: 1, at: 34 }, { k: 'frost', side: 1, at: 44 }, { k: 'button', side: -1, at: 52 },
      { k: 'tub', side: -1, at: 66 }, { k: 'frost', side: -1, at: 80 }, { k: 'sticker', side: 1, at: 90 }, { k: 'frost', side: 1, at: 104 }, { k: 'receipt', side: 1, at: 118 }, { k: 'button', side: -1, at: 130 }] },
  { kind: 'gap', len: GAP, moment: 'free' },
  { kind: 'run', theme: 'bakery', len: RUN(30), things: [],
    props: [{ k: 'cake', side: 1, at: 7 }, { k: 'loaf', side: -1, at: 20 }, { k: 'gummy', side: -1, at: 30 }, { k: 'receipt', side: 1, at: 42 }, { k: 'cake', side: -1, at: 56 }, { k: 'button', side: 1, at: 70 }] }
]);
/* ---------- the toy aisle: the drop lands in it and the car rides down it ---------- */
export const ROUTE_TOY = layout([
  { kind: 'run', theme: 'toys', len: RUN(84), things: [],
    props: [{ k: 'balloons', side: -1, at: 14 }, { k: 'bin', side: 1, at: 22 }, { k: 'sticker', side: 1, at: 34 }, { k: 'balloons', side: 1, at: 44 }, { k: 'coin', side: -1, at: 52 }, { k: 'bin', side: -1, at: 66 },
      { k: 'balloons', side: 1, at: 80 }, { k: 'sticker', side: -1, at: 92 }, { k: 'bin', side: 1, at: 104 }, { k: 'balloons', side: -1, at: 118 }, { k: 'coin', side: 1, at: 134 }, { k: 'bin', side: -1, at: 150 }, { k: 'balloons', side: 1, at: 166 }, { k: 'sticker', side: 1, at: 180 }] },
  { kind: 'gap', len: GAP, moment: 'free' }
]);
/* the lanes of the toy car ride: the cars steer a little to each side of their lane (the lane's spacing minus a car's width, halved) */
export const CAR_W = 0.7;
export const steerRange = (n) => n <= 1 ? 1.1 : (Math.abs(lanesFor(n)[1] - lanesFor(n)[0]) * LANE - CAR_W) / 2;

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
/* what each obstacle covers along the aisle (RH, rel = how far ahead of the runner: from lo (past) to hi (still ahead)) and the height the hop must clear (RH) */
export const ZONE = {
  orange: { lo: -0.9, hi: 0.9, h: 1.2 }, cereal: { lo: -1.0, hi: 1.8, h: 0.95 }, peas: { lo: -0.8, hi: 0.8, h: 1.0 },
  gap: { lo: -1.3, hi: 1.3, h: 0.45 }, belt: { lo: -1.0, hi: 1.2, h: 1.1 },
  milk: { lo: -0.8, hi: 1.6, h: 0 }, ice: { lo: -0.9, hi: 0.9, h: 0 }
};
/* widths across the aisle (RH) of the things in a lane: the existing three, and the new */
export const WIDTH = { ...OBSTACLE_W, peas: 1.0, ice: 1.1, belt: 1.1 };
/* the ice cube sits this far off its runner's lane centre, on the side AWAY from the way it must be passed: a lean of the right way (a little over half the step) clears it, the wrong way cannot */
export const ICE_OFF = 0.55;
/* a lean value (-1..1) is a sideways move of up to STEP RH (the runner slides a little: tiny-dash.js); this much lean (1.4 times) fills it */
export const LEAN_GAIN = 1.4;

/* ---------- the moments ---------- */
/* k, at (nominal second), grp: 'each' (one for every runner), 'pairs' (one for each two neighbours; a single left over has its own), 'all' (one across the whole row),
   'wave' (one for every runner, all of them passed the same way: dir), dir: the way (-1 left, 1 right) for a wave; n: how many things in a line; off: where in the lane (-1, 0, 1 times the steer range) */
const M = (k, at, grp = 'each', extra = {}) => ({ k, at, grp, ...extra });
export const MOMENTS = [
  /* the aisle floor: jump rolling oranges and spilled cereal, step round milk, catch grapes and O's */
  { zone: 'aisle', list: [M('orange', 10.0), M('grapes', 11.8), M('cereal', 13.6, 'pairs'), M('milk', 15.4), M('o', 17.0), M('orange', 18.6), M('milk', 20.2), M('grapes', 21.4), M('cereal', 22.6, 'pairs')] },
  /* the cart rolls over: duck */
  { zone: 'cart', list: [M('cart', 26.2, 'all')] },
  /* the freezer: lean to steer round the ice, jump the rolling frozen peas */
  { zone: 'freezer', list: [M('ice', 31.0, 'wave', { dir: -1 }), M('peas', 33.0), M('ice', 35.0, 'wave', { dir: 1 }), M('peas', 37.0), M('ice', 39.0, 'wave', { dir: -1 }), M('ice', 41.4, 'wave', { dir: 1 })] },
  /* the shelf-tops: jump the gaps, duck the hanging signs, catch the price stickers */
  { zone: 'shelf', list: [M('sticker', 51.2), M('gap', 52.6, 'all'), M('sign', 54.6, 'all'), M('sticker', 56.0), M('gap', 57.4, 'all'), M('sign', 59.4, 'all'), M('gap', 61.4, 'all'), M('sticker', 62.8), M('sign', 63.8, 'all'), M('gap', 65.4, 'all')] },
  /* the toy car ride: lean to steer through lines of stars (n of them), both arms up for the turbo */
  { zone: 'ride', list: [M('star', 73.6, 'each', { n: 5, off: 1 }), M('turbo', 76.0, 'all'), M('star', 78.6, 'each', { n: 5, off: -1 }), M('star', 81.0, 'each', { n: 5, off: 1 }), M('turbo', 83.0, 'all'), M('star', 85.2, 'each', { n: 5, off: -1 })] },
  /* the checkout belt: jump the groceries */
  { zone: 'belt', list: [M('belt', 93.0), M('belt', 95.6), M('belt', 98.2), M('belt', 100.6), M('belt', 103.0)] }
];

/* the gaps in the shelf-tops (world RH from the start of the path: 9 RH a second from second 49), one per 'gap' moment, centred where the runners meet it; the path ends at SHELF_END */
export const TOP_GAPS = MOMENTS.find(m => m.zone === 'shelf').list.filter(m => m.k === 'gap').map(m => ({ at: m.at, z: (m.at - 49) * 9 }));
export const HANDLE = { orange: 'jump', cereal: 'jump', peas: 'jump', gap: 'jump', belt: 'jump', milk: 'step', cart: 'duck', sign: 'duck', ice: 'lean', grapes: 'catch', o: 'catch', sticker: 'catch', star: 'collect', turbo: 'turbo' };
/* the move card Cubo shows for each, and his words */
export const CUE = {
  jump: ['jump', 'Jump!'], step: ['side', 'Step!'], duck: ['duck', 'Duck!'], lean: ['lean', 'Lean!'], catch: ['reach', 'Catch!'], turbo: ['reach', 'Arms up!'], collect: ['lean', 'Lean!'], run: ['stomp', 'Run, run, run!']
};
/* a little different time for each runner, so it does not look drilled (seconds) */
export const JITTER = [0, 0.14, -0.1, 0.2];

/* the thing's footprint a runner meets, across the aisle: its x (RH from the middle) and width, for a runner in lane x0 */
function place(k, grp, lanesX, who, dir){
  const x0 = lanesX[who[0]], x1 = lanesX[who[who.length - 1]], mid = (x0 + x1) / 2;
  if (k === 'ice') return { x: x0 - dir * ICE_OFF, width: WIDTH.ice };
  if (grp === 'pairs') return { x: mid, width: who.length > 1 ? Math.max(WIDTH.cereal, x1 - x0 + 1.0) : 1.6 };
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
      const dir = m.k === 'ice' || m.grp === 'wave' ? m.dir : m.k === 'milk' ? (lanes[who[0]] < 0 || (lanes[who[0]] === 0 && who[0] % 2 === 0) ? -1 : 1) : 0;
      if (m.k === 'ice'){
        /* a wave: one cube in front of each runner, each off to the side away from the way they pass it */
        for (const i of who){ const p = place(m.k, m.grp, lanes, [i], m.dir); out.push({ ...base, id: `${m.k}@${m.at}#${i}`, at: m.at + JITTER[i] * 0.5, who: [i], dir, ...p }); }
        return;
      }
      const p = place(m.k, m.grp, lanes, who, dir), jit = JITTER[gi % 4] * (m.grp === 'all' ? 0 : 1);
      out.push({ ...base, id: `${m.k}@${m.at}#${gi}`, at: m.at + jit, who, dir, ...p });
    });
  }
  return out.sort((a, b) => a.at - b.at);
}
/* the moments that count as "moments cleared" (one point each): everything except the treats (they count as treats) and the turbo and stars (they have their own scoring) */
export const isMoment = (o) => o.handle === 'jump' || o.handle === 'step' || o.handle === 'duck' || o.handle === 'lean' || o.handle === 'turbo';
/* the nominal arrival second of an obstacle, and where the world is then (RH) */
export const arrivalZ = (o) => routeZ(o.at);

/* the strip a runner covers (RH) in a lane with a sideways shift off, and what two runners' strips are */
export { laneSpan, lanesFor };
