/* The puppet show, as data: six acts, five of them with one moment to join in. Nothing is written or spoken: the puppets act it out.

   An act: { secs, place, cast, join, sounds }.
     cast    the puppets, back to front: { who, s (size), base (the floor under it), keys: [[secs, { x, y, pose, face, dir, rise, spout, tilt }], ...] }. x is a share of the stage; numbers glide
             from key to key, the rest changes at its key and stays. who 'friend' is Tumble the snow hare in one show and Wally the walrus in the next.
             `joins`: this puppet does the move with the children while they are asked; `floats`: it rides on the water.
     join    { at, move }: from `at` seconds in, for JOIN seconds, the children are asked for one move. The show goes on the same if nobody does it.
     sounds  [secs, sound effect]. */
export const JOIN = 8;                        /* a moment to join in lasts this long */
export const BEATS = [1.4, 3.9, 6.4];         /* the waves and the icicles come by, seconds into it */
export const RIDE_AT = 15.5;                  /* the sled sets off */
export const RIDE = 620;                      /* and goes this fast (stage units a second) */

const colony = [[0.055, 210], [0.145, 230]].map(([x, s]) => ({ who: 'mum', s, base: 815, keys: [[0, { x }], [9, { face: 'happy' }]] }));
export const ACTS = [
  { /* the ice: Pip slides and slides, the ice cracks, and Pip floats away. Wave to Pip! */
    id: 'ice', secs: 30, place: 'sea', raft: [-0.03, 0.47, 800], front: true, join: { at: 17, move: 'reach' },
    sounds: [[3, 'whoosh'], [4.8, 'whoosh'], [6.4, 'whoosh'], [9, 'crunch'], [10.4, 'splash'], [26, 'splash']],
    cast: [...colony,
      { who: 'mum', s: 390, base: 830, joins: true, keys: [[0, { x: 0.27 }], [9, { pose: 'flap' }]] },
      { who: 'floe', s: 380, base: 835, floats: true, keys: [[0, { x: 0.56 }], [10, {}], [16, { x: 0.76 }], [25.5, {}], [30, { x: 1.25 }]] },
      { who: 'pip', s: 290, base: 835, floats: true, joins: true, keys: [[0, { x: 0.44, pose: 'flap', face: 'happy' }], [3, { pose: 'slide', y: 24 }], [4.3, { x: 0.57 }], [4.8, { dir: -1 }], [5.9, { x: 0.48 }], [6.4, { dir: 1 }], [7.7, { x: 0.57 }],
        [7.8, { pose: 'flap', y: 0 }], [9, { pose: 'stand', face: 'oh' }], [10, { x: 0.56 }], [16, { x: 0.76, pose: 'wave' }], [19, { face: 'happy' }], [25.5, {}], [30, { x: 1.25 }]] }]
  },
  { /* the sea: big waves to jump over, then a whale comes up and pushes Pip along */
    id: 'sea', secs: 29, place: 'sea', front: true, join: { at: 7, move: 'jump' }, sounds: [[8.4, 'splash'], [10.9, 'splash'], [13.4, 'splash'], [16, 'splash'], [18.5, 'spray'], [22, 'whoosh']],
    cast: [
      { who: 'whale', s: 300, base: 850, floats: true, keys: [[0, { x: 0.22, rise: 0 }], [16, {}], [18, { rise: 1 }], [18.5, { spout: 1 }], [21.5, { spout: 0, x: 0.335 }], [22, {}], [29, { x: 1.015 }]] },
      { who: 'floe', s: 400, base: 835, floats: true, joins: true, keys: [[0, { x: 0.1 }], [6, { x: 0.62 }], [22, {}], [29, { x: 1.3 }]] },
      { who: 'pip', s: 380, base: 835, floats: true, joins: true, keys: [[0, { x: 0.1, face: 'oh' }], [6, { x: 0.62 }], [8, { face: 'happy' }], [15.5, { face: 'oh' }], [18.5, { face: 'happy', pose: 'flap', dir: -1 }], [22, { dir: 1 }], [29, { x: 1.3 }]] }]
  },
  { /* the snow: Pip is alone, a friend pops up, and off they go on the sled. Duck under the icicles! */
    id: 'snow', secs: 29, place: 'snow', ride: true, join: { at: 17, move: 'duck' }, sounds: [[7, 'pop'], [7.2, 'twinkle'], [13, 'whoosh'], [14.4, 'boing'], [15.5, 'whoosh'], [26, 'whoosh']],
    cast: [
      { who: 'friend', s: 280, base: 815, keys: [[0, { x: 0.66, rise: 0, dir: -1 }], [6.8, {}], [7.4, { rise: 1, pose: 'cheer', face: 'happy' }], [10, { pose: 'stand', dir: 1 }], [11.6, { rise: 0 }]] },
      { who: 'sled', s: 320, joins: true, keys: [[0, { x: 1.4 }], [12, { x: 1.4 }], [14, { x: 0.5 }], [25.5, {}], [28.5, { x: 1.5 }]] },
      { who: 'friend', s: 240, joins: true, keys: [[0, { x: 1.49, y: 108, pose: 'cheer', face: 'happy', dir: -1 }], [12, { x: 1.49 }], [14, { x: 0.59 }], [15.2, { dir: 1 }], [25.5, {}], [28.5, { x: 1.59 }]] },
      { who: 'pip', s: 340, joins: true, keys: [[0, { x: -0.1, face: 'oh' }], [0.4, {}], [5, { x: 0.3 }], [5.6, { dir: -1 }], [6.4, { dir: 1 }], [7.2, { pose: 'flap' }], [8.6, { face: 'happy' }], [10.5, { pose: 'wave' }], [14.2, { x: 0.3, y: 0 }], [14.8, { x: 0.4, y: 190 }], [15.2, { x: 0.415, y: 108, pose: 'flap' }],
        [25.5, {}], [28.5, { x: 1.415 }]] }]
  },
  { /* the night: it is dark and still. Sway, and the northern lights come out; far away, Mum sees them too */
    id: 'night', secs: 30, place: 'night', join: { at: 8, move: 'lean' }, sounds: [[6, 'yawn'], [17.5, 'chime'], [19, 'twinkle'], [23, 'whoosh']],
    cast: [
      { who: 'mum', s: 95, base: 612, keys: [[0, { x: 0.905, rise: 0 }], [17.5, {}], [18.6, { rise: 1, pose: 'flap', face: 'happy' }]] },
      { who: 'friend', s: 330, joins: true, keys: [[0, { x: -0.08 }], [0.3, {}], [4.4, { x: 0.6 }], [16, { face: 'happy' }], [18.5, { pose: 'cheer' }], [23.5, { pose: 'stand' }], [28, { x: 1.2 }]] },
      { who: 'pip', s: 405, joins: true, keys: [[0, { x: -0.32 }], [0.3, {}], [4.4, { x: 0.36, face: 'oh' }], [12, { face: 'happy' }], [18.5, { pose: 'flap' }], [23.5, { pose: 'stand' }], [28, { x: 0.96 }], [28.4, { x: 1.02 }]] }]
  },
  { /* the igloos: which one is Pip in? (game.js plays the opening of the igloos; this is only the way there) */
    id: 'igloos', secs: 999, place: 'snow', snowing: true, join: { at: 7, move: 'jump', pick: true }, sounds: [[2, 'pat'], [4, 'pat'], [6.4, 'hmm']],
    cast: [
      { who: 'friend', s: 200, joins: true, keys: [[0, { x: -0.1 }], [2.4, {}], [4.5, { x: 0.075 }], [5.5, { pose: 'cheer' }]] },
      { who: 'mum', s: 400, keys: [[0, { x: 0.1 }], [4, { x: 0.205 }], [6, { pose: 'flap' }]] }]
  },
  { /* home: everyone on the ice again, a big hug, and a bow */
    id: 'home', secs: 21, place: 'sea', raft: [-0.03, 0.76, 800], front: true, sounds: [[3.6, 'hooray'], [5.2, 'spray'], [10, 'cheer']], confetti: [4, 10.5],
    cast: [
      { who: 'whale', s: 155, base: 850, floats: true, keys: [[0, { x: 0.875, rise: 0, dir: -1 }], [4, {}], [5, { rise: 1 }], [5.2, { spout: 1 }], [8, { spout: 0 }], [11, { spout: 1 }], [14, { spout: 0 }]] },
      ...colony.map(p => ({ ...p, keys: [...p.keys.slice(0, 1), [2, { face: 'happy' }], ...BOW()] })),
      { who: 'friend', s: 250, base: 830, keys: [[0, { x: -0.08 }], [1, {}], [4.4, { x: 0.58, dir: -1, pose: 'cheer', face: 'happy' }], ...BOW()] },
      { who: 'mum', s: 370, base: 830, keys: [[0, { x: 0.3, face: 'happy', pose: 'hug' }], ...BOW()] },
      { who: 'pip', s: 265, base: 830, keys: [[0, { x: 0.75, face: 'happy', pose: 'flap', dir: -1 }], [1.4, {}], [3.6, { x: 0.425 }], ...BOW()] }]
  }
];
/* the bow at the end, twice */
function BOW(){ return [[12, { tilt: 0 }], [12.6, { tilt: 0.2 }], [13.4, {}], [14, { tilt: 0 }], [14.8, {}], [15.4, { tilt: 0.2 }], [16.2, {}], [16.8, { tilt: 0 }]]; }

const TURN = 0.25;
/* a puppet's state `k` seconds into its act: numbers glide between the keys that name them, the rest holds (a turn takes TURN seconds); `going` is how fast it moves (shares of the stage a second) */
export function stateAt(p, k){
  const out = { who: p.who, s: p.s, base: p.base, y: 0, dir: 1, rise: 1, tilt: 0, pose: 'stand', face: 'smile', going: 0 }, at = {};
  for (const [t, o] of p.keys) for (const [n, v] of Object.entries(o)){
    if (t <= k){ out[n] = n === 'dir' && t > 0 ? out.dir + (v - out.dir) * Math.min(1, (k - t) / TURN) : v; at[n] = t; }
    else if (typeof v === 'number' && n !== 'dir' && !(n + '>' in at)){
      /* (glides from the last key at all before this one, so a puppet waits at a key that says nothing about it) */
      at[n + '>'] = 1; const from = Math.max(...p.keys.filter(q => q[0] < t).map(q => q[0])), u = Math.max(0, Math.min(1, (k - from) / (t - from))), was = out[n] ?? 0;
      if (u > 0){ if (n === 'x') out.going = (v - was) / (t - from); out[n] = was + (v - was) * (n === 'x' ? u : u * u * (3 - 2 * u)); }
    }
  }
  return out;
}
