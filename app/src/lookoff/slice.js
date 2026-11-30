/* The look-off's slice: one short Run game (id `look-off`) that every graphics style draws. It is a route description for the Run engine (types/run.js), about 30 seconds:

     start   0 - 5 s    the runners tumble out of the crayon box and take their first steps
     rug     5 - 22 s   the rug race: three rolling balls, about 5 s apart (jump), with lines of treats between (run through them)
     bridge  22 - 27 s  the toy train's bridge: duck (the train crosses over at 24.5 s)
     finish  27 - 31 s  each runner runs up to the toy box and jumps in; confetti

   The finish is 4 s, not 3: the fourth runner's leap into the box (tiny-dash-stages.js LEAP) takes 3.4 s from the zone's start. It is a slice, so it does not pass the pacing checker
   (0070 wants 3:00); it plays with the real detectors and the real cues.

   The zone ids are the ones Tiny Dash's playroom art already draws, so style A can reuse that art as it is. Every style must have a stage drawer for each id in ZONE_IDS.

   The world: the floor world's distance S in RH. The runners' world speed is 9 RH a second (the rug about 9.5); the toy train's bridge stands at S = 454.5 (BRIDGE_S), so the bridge zone starts at 432
   (2.5 s of running before the runners are under it). The rug zone's end (S = 176) and the bridge zone's start (432) are 256 apart, four laps of the room's scenery (64 RH), so the cut between
   them cannot be seen in the toys. A style that draws the bridge itself puts it `bridgeAhead(tau)` RH ahead, in any zone. */
import { makeRoute, M } from '../games/types/run-route.js';

export const ROUND = 31;
export const BRIDGE_AT = 24.5;                  /* the second the runners are under the bridge (and the toy train is over it) */
export const BRIDGE_S = 454.5;                  /* where the bridge stands in the floor world (RH; playroom-art.js BRIDGE.S) */
export const WORLD_SPEED = 9;                   /* RH a second */
export const BOX_FRONT = 4.0;                   /* the toy box of the finish: how far ahead of the runners it stands at the end (RH) */

/* the zones' ids: every style draws one stage for each */
export const ZONE_IDS = ['start', 'rug', 'bridge', 'finish'];

export const ZONES = [
  { id: 'start',  name: 'Start',   t0: 0,  t1: 5,  world: 'floor1', run: true,  dist: 15.3,  base: 0,     go: 2.6, ramp: 1.4, kind: 'zone', energy: 'warm', hint: ['sparkles', 'Stomp to go!'] },
  { id: 'rug',    name: 'Rug race', t0: 5, t1: 22, world: 'floor1', run: true,  dist: 160.7, base: 15.3,  kind: 'zone', energy: 'build', hint: ['soccerball', 'Run and jump!'] },
  { id: 'bridge', name: 'The train bridge', t0: 22, t1: 27, world: 'floor1', run: false, dist: 45, base: 432, kind: 'setpiece', energy: 'peak', hint: ['train', 'Duck!'] },
  { id: 'finish', name: 'Toy-box finish', t0: 27, t1: 31, world: 'floor2', run: false, dist: 0, base: 72, kind: 'finale', energy: 'finale', hint: ['confetti', 'Hooray!'] }
];

/* the moments: three balls (8, 13 and 18 s: the first jump is asked at 6.2 s, with its card), lines of treats between them, the bridge */
export const MOMENTS = [
  { zone: 'rug', list: [M('sweet', 6.2, 'each', { n: 3 }), M('ball', 8.5), M('star', 11.0, 'each', { n: 3 }), M('ball', 13.5), M('sweet', 16.0, 'each', { n: 3 }), M('ball', 18.5), M('star', 20.4, 'each', { n: 3 })] },
  { zone: 'bridge', list: [M('bridge', BRIDGE_AT, 'all')] }
];
export const SURPRISES = [
  { t: 0.7, what: 'tumble out of the crayon box' }, { t: 12.0, what: 'a teddy waves' }, { t: 24.5, what: 'the toy train crosses the bridge' }
];
/* the celebration: the first runner lands in the toy box (the finish's start + the leap's start 0.35 + its run 0.9 + its hop 1.1) */
export const CELEBRATE = 27 + 0.35 + 0.9 + 1.1;

export const sliceRoute = makeRoute({ round: ROUND, zones: ZONES, moments: MOMENTS, surprises: SURPRISES, celebrate: CELEBRATE, moves: { main: 'run' } });

/* how far ahead of the runners the bridge is at the world's clock `tau` (RH), if the world goes at its steady pace: positive while it is still ahead, 0 under it */
export const bridgeAhead = (tau) => (BRIDGE_AT - tau) * WORLD_SPEED;

/* The runner effects the juice wiring hands to the style (look-off.js sets them just before it draws a runner and puts them back to 1 after): { sx, sy } is a squash and stretch about the
   runner's feet (the jump's pose, the landing). A style's `runner` scales the runner by (sx, sy) about its feet, and leaves its shadow alone; a style that draws its runner some other way (a 3D one) reads
   the same numbers to scale its mesh. Nothing else is in here. */
export const RUN_FX = { sx: 1, sy: 1, who: -1 };
