/* The round's plan (Crumbs, docs/crumbs/README.md): who comes by when, with what on their plate, and how thick the crumbs fall. There is no last second: it gets harder until the crumbs win. */
/* the first giant is there from the start; the others come by in turn: the first sets off at FIRST, and then one every GAP s. WALK and LEAVE: s it takes them to come and to go; SET: s to put a plate down */
export const FIRST = 7, GAP = 14, WALK = 5, LEAVE = 3, SET = 0.5, BITE = 2.4;
export const DISHES = ['cookie', 'pizza', 'popcorn', 'cupcake', 'watermelon'];
/* visit n: which giant (1..3), what is on the plate (an index into DISHES), when they set off, when the plate lands and when they go (they stay longer and longer) */
export function visit(n){
  const at = FIRST + n * GAP, lands = at + WALK + SET;
  return { n, who: 1 + n % 3, dish: 1 + n % (DISHES.length - 1), at, lands, leaves: lands + Math.min(8 + 3 * n, 3 * GAP - WALK - LEAVE - SET - 1) };
}
/* crumbs a second for each child, t s into the round with n giants eating */
export const rate = (t, n) => (1.1 + 0.045 * t) * (1 + 0.25 * (n - 1));

/* the pacing checker's timeline (src/games/pacing.js): the first 90 s, sweeping all the way through, with a new plate every GAP s */
export function timeline(){
  const secs = 90, sweeps = [], plates = [];
  for (let t = 3; t < secs; t += 3) sweeps.push({ t, move: 'sweep', kind: 'action' });
  for (let n = 0; visit(n).lands < secs; n++) plates.push({ t: visit(n).lands, move: 'plate', kind: 'surprise' });
  return {
    secs, short: true,
    zones: [['one', 0, 25, 'warm'], ['more', 25, 50, 'build'], ['many', 50, 75, 'peak'], ['too many', 75, secs, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...sweeps, ...plates].sort((a, b) => a.t - b.t), moves: { main: 'sweep', extra: [] }, cues: sweeps.map(({ t, move }) => ({ t: t - 2, move }))
  };
}
