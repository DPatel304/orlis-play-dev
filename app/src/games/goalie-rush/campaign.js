/* Goalie Rush's campaign, the Kick-About Road: five places, three matches in each, one new kind of kick to learn in each place. The whole family is one team of goalies.
   Enough balls saved in a match lights all five flags on the goal, and the road goes on; if not, the same match waits. After the last place it starts over, quicker.
   Only the number of matches won is kept, with the best scores. */
import { scores } from '../../../kit/index.js';

const KEEP = 'goalie-rush-road';
export const MATCHES = 3, FLAGS = 5;
/* a place: its theme, who kicks there (pic, size: how tall, crown: where a captain's sits, from the middle and the top, in its heights), its kicks (campaign tricks: see where() in game.js), its grass or sand */
export const PLACES = [
  { name: 'the meadow', theme: 'spring', pic: 'squirrel-run', size: 0.75, crown: [0.24, 0.34], tricks: ['hop'], ground: 'meadow.sunlit', col: 'meadow.fresh' },
  { name: 'the beach', theme: 'summer', pic: 'crab', size: 0.7, crown: [0, 0.4], tricks: ['float'], ground: 'earth.snow', col: 'beach.sand' },
  { name: 'the autumn woods', theme: 'autumn', pic: 'ghost', size: 0.95, crown: [0, 0.04], tricks: ['curve'], ground: 'earth.snow', col: 'autumn.amber' },
  { name: 'the snow', theme: 'winter', pic: 'raven', size: 0.75, crown: [-0.24, 0.3], tricks: ['twin'], ground: 'sky.mid', col: 'sky.mid' },
  { name: 'the mushroom planet', theme: 'outer', pic: 'gumdrop-green', size: 0.85, crown: [0, 0.23], tricks: ['hop', 'float', 'curve', 'twin'], ground: 'meadow.sunlit', col: 'touch.mint' }
];
export const ROAD = PLACES.length * MATCHES;

export const won = () => scores.best(KEEP, 1);
export const win = (m) => scores.record(KEEP, 1, m + 1);
/* match m (0 is the first): where, which of its three, how quick (times every gap), how many of the balls light all the flags, and how often a kick is one of the place's own */
export function matchAt(m){
  const step = m % MATCHES;
  return { m, step, at: Math.floor(m / MATCHES) % PLACES.length, place: PLACES[Math.floor(m / MATCHES) % PLACES.length], captain: step === MATCHES - 1,
    pace: Math.max(0.78, 1.2 - m * 0.025), need: Math.min(0.75, 0.4 + m * 0.025), tricky: 0.3 + step * 0.15 };
}
