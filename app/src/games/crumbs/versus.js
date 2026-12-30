/* Crumb Clash: Crumbs with the table cut in two. What you sweep lands on the other side (the rules are game.js's own). */
import { cover } from './art.js';
import { crumbsMeta } from './game.js';
export default crumbsMeta({ id: 'crumb-clash',
  blurb: 'Sweep your crumbs over to the other side, before they cover yours!',
  icon: { cols: ['thing.orange', 'thing.scarlet'], glyph: 'pose' },
  name: 'Crumb Clash', moods: ['move', 'versus'], kind: 'build', unit: 'percent', done: ['percent', 'clean'], versus: true, cover: (c, W, H) => cover(c, W, H, true), coverClose: [0.02, 0.04, 0.96] });
