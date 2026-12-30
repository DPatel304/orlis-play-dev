/* Tiny Dash: the playable round (90 s), in a kid's playroom. Players are tiny and dash through a giant playroom: out of a tipped-over crayon box onto the rug, along the rug race (jump the rolling
   balls and a fallen crayon, catch sweets and stars), under the toy train's bridge (duck), along the shelf-top (jump the gaps between the books, duck the swinging mobile), down the blanket in a slide,
   then a final dash to the toy box and a jump into it. (The 3:00 route also had block city, under the bed and the two rests, the toy train ride and the balloon float; the 90 s round cut them, see
   tiny-dash-route.js.)

   Tiny Dash is the first game of the Run type (types/run.js): this file is only what is Tiny Dash's, as data and art on top of the engine:
     the route         tiny-dash-route.js     the zones with their times, the moments, the scenery (plain data), and the colour plan's obstacle accents (toolbox/playroom.js)
     the art           tiny-dash-stages.js    each zone's stage drawer, the start's tumble, the finish's leap; playroom-zones.js (the rooms, the moment pictures), toolbox/playroom.js (the toys, the runners)
   The route is fixed and always 1:30 (every game is a 90 s round; a short round, 0079); the shell owns the camera, clock, HUD, cover and results. How a Run game works (detectors, no-fail, score, `auto`)
   is in types/run.js; how a new one is made from data is in docs/game-recipe.md. */
import { color, createRunGame } from '../../../kit/index.js';
import { route, ROUND } from './route.js';
import { art } from './stages.js';
import { cover } from './cover.js';

export { ROUND };
export default createRunGame({
  id: 'tiny-dash', moods: ['move', 'team'], unit: 'obstacles', name: 'Tiny Dash', stars: 1, accent: color('touch.tangerine'),
  moves: ['run', 'jump', 'duck'], fitsLineup: true, noHands: true,
  route, art, cover
});
