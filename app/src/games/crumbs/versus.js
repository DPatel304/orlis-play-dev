/* Crumb Clash: Crumbs with the table cut in two. What you sweep lands on the other side (the rules are game.js's own). */
import { cover } from './art.js';
import { crumbsMeta } from './game.js';
export default crumbsMeta({ id: 'crumb-clash', name: 'Crumb Clash', moods: ['move', 'versus'], unit: 'percent', done: ['percent', 'clean'], versus: true, cover: (...a) => cover(...a, true) });
