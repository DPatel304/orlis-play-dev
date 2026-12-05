/* Delta E (CIE76, the same formula as test/thing-colours.test.mjs) of every balloon colour in the Pop Party look options against the five player colours, the
   other object colours and the sky. Prints the table that goes in docs/pop-party-balloons/README.md.   node tools/pop-party-balloons-de.mjs */
import { PALETTE } from '../src/games/assets/palette.js';
import { CAND } from './pop-party-balloons-lab.js';

const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lab = (h) => { const [r, g, b] = rgb(h).map(lin); const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089;
  const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]; };
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(...p.map((v, i) => v - q[i])); };

const players = { blue: PALETTE.fav.sky, green: PALETTE.fav.green, yellow: PALETTE.fav.yellow, pink: PALETTE.fav.pink, purple: PALETTE.fav.purple };
const sky = { 'sky.high': PALETTE.sky.high, 'sky.mid': PALETTE.sky.mid, 'sky.low': PALETTE.sky.low, 'sky.horizon': PALETTE.sky.horizon };
const cands = {
  'thing.orange': PALETTE.thing.orange, 'thing.teal': PALETTE.thing.teal, 'thing.cocoa': PALETTE.thing.cocoa,
  'cream (candidate)': CAND.cream, 'copper foil (candidate)': CAND.copper, 'scarlet (candidate)': CAND.scarlet, 'lime (candidate)': CAND.lime,
  'white (earth.snow, pattern only)': PALETTE.earth.snow,
  /* for the record: the colours Pop Party uses today that sit near a player colour */
  'touch.cherry (today)': PALETTE.touch.cherry, 'touch.sunflower (today)': PALETTE.touch.sunflower, 'touch.mint (today)': PALETTE.touch.mint, 'touch.skyBlue (today)': PALETTE.touch.skyBlue, 'touch.bubblegum (today)': PALETTE.touch.bubblegum,
  'touch.tangerine (today)': PALETTE.touch.tangerine, 'touch.lagoon (today)': PALETTE.touch.lagoon
};
const rows = [['colour', 'code', ...Object.keys(players), 'nearest player', 'nearest sky', 'nearest object']];
const objs = { orange: PALETTE.thing.orange, teal: PALETTE.thing.teal, cocoa: PALETTE.thing.cocoa };
for (const [n, h] of Object.entries(cands)){
  const pd = Object.entries(players).map(([k, v]) => [k, dE(h, v)]), near = pd.reduce((a, b) => b[1] < a[1] ? b : a);
  const sd = Math.min(...Object.values(sky).map(v => dE(h, v)));
  const od = Math.min(...Object.entries(objs).filter(([k]) => 'thing.' + k !== n).map(([, v]) => dE(h, v)));
  rows.push([n, h, ...pd.map(([, d]) => d.toFixed(0)), `${near[1].toFixed(1)} (${near[0]})`, sd.toFixed(0), od.toFixed(0)]);
}
for (const r of rows) console.log('| ' + r.join(' | ') + ' |');
