/* Big Sticky: the numbers, and the land with everything that lies about in it. A round valley: the children start at its edge, among fruit, and look at the village in the middle, where the biggest
   things are. Metres and seconds; a heading of 0 looks towards -Z, and right is minus. */
import { clamp, lerp } from '../../../kit/index.js';

export const ROUND = 90, FINALE = 75, CELEBRATE = 87.5;
export const EDGE = 150, START = 132;                                       /* how far from the middle a ball can roll, and where they start */
export const SMALL = 0.6, HUGE = 16;                                       /* a ball's radius at the start, and the most it ever gets */
export const STICKS = 1.15, MAGNET = 4;                                    /* a thing sticks when it is at most this many times as tall as the ball's radius; how far a magnet pulls (in radii) */
export const GROW = 0.075, CATCH_UP = 0.7;                                /* how much bigger a ball gets from a thing as tall as its radius; how much more the furthest behind get */
export const TURN = 1.5, IDLE = 0.3;                                       /* radians a second at a full lean; the share of its speed a ball keeps when nobody runs */
/* about how big a ball should be by now: one well ahead of it grows slower, one behind it faster, so the toys, the bears and the houses each get their turn */
export const paceOf = (t) => SMALL * (9.5 / SMALL) ** ((t / ROUND) ** 0.85);
export const speedOf = (r) => 2 + 3.1 * r ** 0.75;
export const BACK = 10, HUNGRY = 7;                                                  /* how long until a thing that was taken grows again; a ball that nothing stuck to for so long gets a shower of its own (s) */
/* what comes when */
export const SURPRISES = [[12, 'shower'], [24, 'cubes'], [37, 'bears'], [50, 'shower'], [62, 'dinos'], [FINALE, 'finale'], [CELEBRATE, 'celebrate']];

/* the things: each model's height and half its width as it was made and how tall it stands here (from, to) */
const T = (slot, high, wide, from, to) => ({ slot, high, wide, from, to });
const FRUIT = [T('base-orange', 0.87, 0.38, 0.4, 0.6), T('base-apple', 0.84, 0.43, 0.4, 0.6), T('base-cherries', 0.92, 0.4, 0.45, 0.65), T('base-pear', 1.01, 0.3, 0.5, 0.65), T('base-egg', 0.77, 0.33, 0.4, 0.55), T('summer-shell', 0.58, 0.45, 0.35, 0.5), T('base-star', 1.04, 0.47, 0.5, 0.65)];
const TOYS = [T('base-ball', 0.86, 0.42, 0.9, 1.5), T('base-drum', 0.59, 0.45, 0.8, 1.2), T('base-bucket', 0.82, 0.34, 0.9, 1.4), T('base-present', 0.88, 0.36, 0.9, 1.5), T('base-cone', 0.72, 0.28, 1, 1.5), T('base-kickball', 0.9, 0.47, 0.9, 1.4), T('spring-strawberry', 1.34, 0.55, 1, 1.6)];
const GARDEN = [T('spring-fence', 0.96, 1.6, 1.6, 2), T('summer-umbrella', 2.59, 1.5, 2.8, 3.6), T('base-target', 1.35, 0.5, 2, 2.8), T('base-sled', 0.33, 0.6, 1.3, 1.6), T('base-stump', 0.46, 0.48, 1.5, 2), T('spring-rocks', 0.88, 0.85, 1.7, 2.3), T('pterry-bush', 2.4, 1.4, 2, 2.8)];
const BEARS = [T('base-bear', 1.18, 0.4, 2.2, 3)];
const LANE = [T('summer-stall', 2.09, 0.9, 5, 6), T('pterry-mushroom-coral', 12.6, 4.5, 4, 6.5), T('pterry-mushroom-teal', 9.22, 3.6, 4, 6), T('spring-hedge', 1.22, 1.6, 3.4, 4.4), T('pterry-tree-tall', 12.3, 3, 5.5, 8), T('pterry-tree-round', 10.7, 4.8, 5, 8)];
const VILLAGE = [T('spring-cottage', 3.63, 2, 8.5, 12)];
const WOOD = [T('pterry-tree-tall', 12.3, 3, 9, 14), T('pterry-tree-round', 10.7, 4.8, 9, 13)];
const DINOS = [T('pterry-longneck-far', 14.99, 5, 13, 16), T('pterry-trike-far', 8.55, 4, 7, 9)];
/* where they are: the kinds, how many groups of how many, how far from the middle (from, to), how wide a berth they give each other, and which walk about once their surprise has come */
const PLACES = [
  { list: VILLAGE, groups: 24, of: 1, r: [14, 72], room: 5 }, { list: DINOS, groups: 11, of: 1, r: [22, 95], room: 8, walks: 'dinos' }, { list: VILLAGE, groups: 14, of: 1, r: [84, 146], room: 8 }, { list: WOOD, groups: 64, of: 1, r: [40, 148], room: 4 },
  { list: LANE, groups: 76, of: 1, r: [20, 140], room: 3 }, { list: BEARS, groups: 22, of: 1, r: [30, 125], room: 2, walks: 'bears' }, { list: GARDEN, groups: 46, of: 3, r: [28, 128], room: 1 },
  { list: TOYS, groups: 84, of: 4, r: [30, 138], room: 0.5 }, { list: FRUIT, groups: 80, of: 6, r: [60, 146], room: 0.2 }
];
export const KINDS = [...new Set([...PLACES.flatMap(p => p.list)].map(k => k.slot))];

/* where child n of m starts, and which way they look: evenly round the edge, towards the middle */
export function startOf(n, m){ const a = n / m * Math.PI * 2 + 0.6; return { x: Math.sin(a) * START, z: Math.cos(a) * START, turn: a }; }

/* (they face outwards, where the children come from) */
export const makeThing = (kind, x, z, u, rand) => { const h = lerp(kind.from, kind.to, u); return { kind, h, w: kind.wide / kind.high * h, x, z, x0: x, z0: z, turn: Math.atan2(x, z) + (rand() - 0.5) * 1.4, gone: -99, born: -9, wob: 0, phase: rand() * 6.3 }; };

/* is a big thing in the way of a child's first 26 metres? */
const inWay = (s, x, z, w) => { const X = s.x - x, Z = s.z - z, on = X * Math.sin(s.turn) + Z * Math.cos(s.turn); return on > -4 && on < 26 && Math.abs(X * Math.cos(s.turn) - Z * Math.sin(s.turn)) < w + 2.5; };

/* everything in the valley. Small things lie in short trails, one behind the other, so there is something to steer along */
export function newField(rand, starts){
  const out = [], free = (x, z, w, room) => Math.hypot(x, z) < EDGE && starts.every(s => Math.hypot(x - s.x, z - s.z) > w + 3) && (w < 0.8 || starts.every(s => !inWay(s, x, z, w))) && out.every(o => Math.hypot(o.x - x, o.z - z) > o.w + w + Math.min(room, o.room));
  const put = (kind, x, z, place) => { const o = makeThing(kind, x, z, rand(), rand); if (!free(x, z, o.w, place.room)) return false; out.push(Object.assign(o, { room: place.room, walks: place.walks })); return true; };
  /* (in front of every child, a trail of fruit straight ahead, so the first steps already stick something) */
  for (const s of starts) for (let k = 0; k < 13; k++){ const d = 4.4 + k * 1.7; put(FRUIT[k % FRUIT.length], s.x - Math.sin(s.turn) * d + Math.cos(s.turn) * Math.sin(k * 0.6) * k * 0.14, s.z - Math.cos(s.turn) * d - Math.sin(s.turn) * Math.sin(k * 0.6) * k * 0.14, PLACES.at(-1)); }
  for (const place of PLACES) for (let n = 0, tries = 0; n < place.groups && tries < place.groups * 20; tries++){
    const a = rand() * Math.PI * 2, r = Math.sqrt(lerp(place.r[0] ** 2, place.r[1] ** 2, rand())), kind = place.list[Math.floor(rand() * place.list.length)]; let way = a + (rand() - 0.5) * 2, x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (!put(kind, x, z, place)) continue;
    n++; for (let k = 1; k < place.of; k++){ const gap = kind.to * (1.1 + kind.wide / kind.high * 2); way += (rand() - 0.5) * 0.5; x -= Math.sin(way) * gap; z -= Math.cos(way) * gap; put(kind, x, z, place); }
  }
  return out;
}
/* what falls in a shower: whatever is just the right size for this ball */
export const rightSize = (r) => { const all = PLACES.flatMap(p => p.walks ? [] : p.list), fits = all.filter(k => k.from < r * 0.9 && k.to > r * 0.4); return fits.length ? fits : r < 1 ? FRUIT : VILLAGE; };

/* the pacing checker's timeline: they run all along; from 0:20 on there is always something to lean for */
export function timeline(){
  const acts = Array.from({ length: Math.floor(CELEBRATE / 4) }, (_, k) => 4 + k * 4).map(t => ({ t, move: t < 20 ? 'run' : 'lean', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: [['the orchard', 0, 25, 'warm'], ['the toy lawn', 25, 50, 'build'], ['the village', 50, FINALE, 'peak'], ['everything sticks', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'run', extra: ['lean'] }, cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}
export const ease = (u) => { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); };
