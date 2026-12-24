/* Ice Hop: the plan of a round, as data. Three sheets of ice (-1 left, 0 middle, 1 right), a picture over each. Every turn a card calls one picture, and at `judge`
   the ice under the other two sinks. The called ice is never the one that was safe last time, so everyone moves every turn. */
export const ROUND = 90, FINALE = 75, CELEBRATE = 87;
export const ZONES = [
  { id: 'warm-up', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'look-alikes', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'trickier', t0: 50, t1: FINALE, kind: 'zone', energy: 'peak' },
  { id: 'quick-ice', t0: FINALE, t1: ROUND, kind: 'finale', energy: 'finale' }
];
/* when the ice sinks: every 4 s, then every 3 s in the finale */
export const JUDGES = [...Array.from({ length: 19 }, (_, k) => 4 + k * 4), 79, 82, 85];
/* the turns with a twist: two pictures trade places just after the call; a golden card is worth two */
export const SWAPS = [24, 48, 72], GOLDEN = [36, 82];
/* a bear cub floats by at the back */
export const BEARS = [11, 58], BEAR_SECS = 9;
/* seconds: the card comes up LEAD before the ice sinks, the ice is back up RISE before the next card; a swap starts SWAP.wait after the card and takes SWAP.secs */
export const RISE = 0.45, SWAP = { wait: 0.35, secs: 0.6 };
const leadOf = (judge) => SWAPS.includes(judge) ? 2.5 : judge < ZONES[0].t1 ? 2.4 : judge < FINALE ? 2.2 : 1.8;
/* three pictures nobody could mix up, then three that look a little alike */
const EASY = ['star', 'gem', 'present', 'pear', 'orange', 'egg'];
const ALIKE = [['strawberry', 'cherries', 'kickball'], ['star', 'bell', 'orange'], ['present', 'drum', 'kickball'], ['gem', 'egg', 'toy-ball'], ['pear', 'strawberry', 'cherries']];
export const PICTURES = [...new Set([...EASY, ...ALIKE.flat()])];
/* (the first turns are one step each, by the middle) */
const FIRST = [-1, 0, 1, 0];

const shuffled = (a, rnd) => a.map(v => [rnd(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
/* the turns: { judge, call, up, pics (over the left, middle and right ice), id (the one called), at (its ice when the rest sinks), swap (the two ices that trade) or null, golden } */
export function planRound(rnd = Math.random){
  let last = 0;
  return JUDGES.map((judge, k) => {
    const at = FIRST[k] ?? shuffled([-1, 0, 1].filter(f => f !== last), rnd)[0];
    const pics = shuffled(judge < ZONES[0].t1 ? shuffled(EASY, rnd).slice(0, 3) : ALIKE[Math.floor(rnd() * ALIKE.length)], rnd);
    const swap = SWAPS.includes(judge) ? [at, shuffled([-1, 0, 1].filter(f => f !== at), rnd)[0]] : null;
    const call = judge - leadOf(judge);
    last = at;
    return { judge, call, up: k ? call - RISE : 0, pics, id: pics[(swap ? swap[1] : at) + 1], at, swap, golden: GOLDEN.includes(judge) };
  });
}
/* how far a turn's two pictures have traded places at time t, 0..1 */
export const swapped = (turn, t) => turn.swap ? Math.max(0, Math.min(1, (t - turn.call - SWAP.wait) / SWAP.secs)) : 0;

/* for the pacing checker: each sinking is a step to the side, its card the cue */
export function timeline(){
  const surprise = (t, move) => ({ t, move, kind: 'surprise' });
  const moments = [
    ...JUDGES.map(t => ({ t, move: 'side', kind: 'action' })), ...BEARS.map(t => surprise(t, 'bear')),
    ...SWAPS.map(t => surprise(t - leadOf(t), 'swap')), ...GOLDEN.map(t => surprise(t - leadOf(t), 'golden')), surprise(CELEBRATE, 'celebrate')
  ].sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'side', extra: [] }, cues: JUDGES.map(t => ({ t: t - leadOf(t), move: 'side' })) };
}
