/* Tiny Dash: the playable round, in a kid's playroom. Players are tiny and dash through a giant playroom: out of a tipped-over crayon box onto the rug, along the rug race (jump the rolling
   balls and a fallen crayon, step round a puddle of paint, catch sweets and stars), under the toy train's bridge, through block city (lean to weave between the towers), under the bed (duck
   the fringe and the slats, jump the lost sock), up the bookshelf (stomp to climb), along the shelf-top (jump the gaps between the books, duck the swinging mobile), down the blanket in a slide,
   onto the toy train for a rest (lean to collect stars, both arms up for the whistle's turbo), a final dash to the toy box and a jump into it.

   Tiny Dash is the first game of the Run type (types/run.js): this file is only what is Tiny Dash's, as data and art on top of the engine:
     the route         tiny-dash-route.js     the zones with their times, the moments, the scenery (plain data), and the colour plan's obstacle accents (playroom-art.js)
     the art           tiny-dash-stages.js    each zone's stage drawer, the start's tumble, the finish's leap; playroom-zones.js (the rooms, the moment pictures), playroom-art.js (the toys, the runners)
   The route is fixed and always 2:00 for now (decision 0070 moves it to 3:00); the shell owns the camera, clock, HUD, cover and results. How a Run game works (detectors, no-fail, score, `auto`)
   is in types/run.js; how a new one is made from data is in docs/game-recipe.md. */
import { color } from './assets/palette.js';
import { createRunGame, handRaised } from './types/run.js';
import { route, ROUND } from './tiny-dash-route.js';
import { art } from './tiny-dash-stages.js';

export { ROUND, handRaised };
export default createRunGame({
  id: 'tiny-dash', unit: 'points', name: 'Tiny Dash', stars: 1, accent: color('touch.tangerine'),
  moves: ['run', 'jump', 'duck', 'lean', 'reach'], fitsLineup: true,
  route, art
});
