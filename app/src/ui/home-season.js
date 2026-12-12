/* Home dressed for the season (the owner, 2026-12-12, on the mock-ups: "That doesn't look different. It just looks like you've selected a spring game"; then,
   on the dressed version: "Let's do it please"). The season dresses the whole page, not only the featured game:
     - the page behind the rows is the season's painted theme (ui/themes.js: its sky, land and trees), with big painted pieces standing at the edges;
     - a header bar along the top is a strip of that land, with a season's edge under it (icicles, grass and blossom, waves, a leaf garland);
     - the highlighted game's art sits in a window framed in the season's colour (home.js; clean-home.css .home.seasoned);
     - the tiles wear the season (a snow cap, a blossom, a leaf);
     - Cubo stands big beside the window in a seasonal outfit, with a greeting;
     - a light flair drifts over the page (snow, butterflies, seagulls, falling leaves).
   Everything painted is a shared art slot (ui/art-slots.js); the icicles, the snow caps, the snowflakes, the blossoms and the waves are drawn by code (no painted
   piece for them yet: new art only when the owner asks). With no pictures (?art=code, or still loading) the page keeps a plain gradient of the season's colours.

     DRESS[season]                   -> its colours (palette names), Cubo's outfit, the greeting and its pieces
     paintBackdrop(c, W, H, season)  -> false when its pictures aren't ready
     paintBar(c, W, H, season)       the header bar's band of land
     paintEdge(c, W, H, season)      the strip under the header bar
     paintFlair(c, W, H, season)     the drifting pieces (home.js repeats them below and slides them down, round and round)
     adornOf(season)                 -> a data URL for the tiles' corner piece (autumn's leaf), or null (the others are CSS) */
import { drawTheme, themeOn } from './themes.js';
import { drawPic, drawTinted, aiOn } from './art-slots.js';
import { color, alpha } from '../games/assets/palette.js';

const LEAVES = ['autumn.amber', 'autumn.rust', 'earth.clay', 'ui.gold', 'earth.brick'];

/* pieces: [slot, x, foot, height (shares of W, H, H), flip, tint]: big ones stand at the bottom edges, clear of the rows' middle */
export const DRESS = {
  spring: {
    frame: 'meadow.fresh', ring: 'ui.gold', top: 'sky.high', low: 'meadow.haze',
    outfit: { top: 'flower', outfit: 'overalls', outfitColour: 'touch.mint' }, hi: (n) => n ? `Hello, spring, ${n}!` : 'Hello, spring!',
    pieces: [['tree-green', 0.035, 1.03, 0.5], ['tree-green', 0.965, 1.03, 0.56, true], ['bluebird-up', 0.93, 0.5, 0.07, true]], flair: 'butterfly'
  },
  summer: {
    frame: 'ui.gold', ring: 'touch.lagoon', top: 'beach.sky', low: 'beach.sand',
    outfit: { top: 'cap', extra: 'glasses', outfitColour: 'ui.gold' }, hi: (n) => n ? `Sunny day, ${n}!` : 'Sunny day!',
    pieces: [['sandcastle', 0.06, 1.0, 0.26], ['crab', 0.15, 0.99, 0.07], ['crab', 0.9, 0.995, 0.06, true], ['seagull', 0.93, 0.45, 0.06, true]], flair: 'seagull'
  },
  autumn: {
    frame: 'autumn.amber', ring: 'ui.gold', top: 'sky.high', low: 'autumn.straw',
    outfit: { top: 'beanie', extra: 'scarf', outfitColour: 'autumn.rust' }, hi: (n) => n ? `Hello, autumn, ${n}!` : 'Hello, autumn!',
    pieces: [['autumn-tree', 0.035, 1.03, 0.5], ['autumn-tree', 0.965, 1.03, 0.56, true], ['leaf-pile', 0.12, 1.0, 0.1, false, 'autumn.amber'], ['squirrel-run', 0.9, 0.99, 0.07, true]], flair: 'leaf'
  },
  winter: {
    frame: 'earth.snow', ring: 'touch.skyBlue', top: 'sky.mid', low: 'earth.snow',
    outfit: { top: 'beanie', extra: 'scarf', outfit: 'hoodie', outfitColour: 'touch.skyBlue' }, hi: (n) => n ? `Snow day, ${n}!` : 'Snow day!',
    pieces: [['pine-snow', 0.035, 1.03, 0.5], ['pine-snow', 0.965, 1.03, 0.56, true], ['snow-cottage-a', 0.86, 1.0, 0.2]], flair: 'snow'
  }
};

export const seasonReady = (season) => !!DRESS[season] && themeOn(season);

export function paintBackdrop(c, W, H, season, { pieces = true } = {}){
  const d = DRESS[season];
  if (!d || !seasonReady(season)) return false;
  if (!drawTheme(c, W, H, season, { t: 0 })) return false;
  for (const [id, x, foot, h, flip, tint] of pieces ? d.pieces : []){
    const ph = H * h, cy = H * foot - ph / 2;
    if (tint) drawTinted(c, id, color(tint), W * x, cy, ph, { flip }); else drawPic(c, id, W * x, cy, ph, { flip });
  }
  return true;
}

/* the header bar: a band of the season's land (its far hills and tree line), W x H, wide and short */
export function paintBar(c, W, H, season){
  if (!seasonReady(season) || typeof document === 'undefined') return false;
  const big = document.createElement('canvas'); big.width = 1600; big.height = 900;
  const g = big.getContext && big.getContext('2d'); if (!g || !drawTheme(g, 1600, 900, season, { t: 0 })) return false;
  c.drawImage(big, 0, 900 * 0.42, 1600, 900 * 0.26, 0, 0, W, H);
  return true;
}

/* the strip under the header bar, drawn by code: W wide, H tall, its top edge where the bar ends */
export function paintEdge(c, W, H, season){
  let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dot = (x, y, rad, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill(); };
  if (season === 'winter'){
    /* a soft roll of snow along the bar's edge, icicles hanging from it */
    for (let x = 0; x < W + 40; x += 40) dot(x + 20, H * 0.12, H * 0.2, color('earth.snow'));
    for (let x = 14; x < W; x += 36 + r() * 24){
      const w = 8 + r() * 8, len = H * (0.35 + r() * 0.55);
      const g = c.createLinearGradient(0, 0, 0, len); g.addColorStop(0, color('earth.snow')); g.addColorStop(1, alpha('sky.mid', 0.85));
      c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, H * 0.12); c.lineTo(x + w / 2, H * 0.12); c.lineTo(x, H * 0.12 + len); c.closePath(); c.fill();
    }
  } else if (season === 'spring'){
    /* a fringe of grass and blossoms */
    c.fillStyle = color('meadow.fresh');
    for (let x = 0; x < W; x += 14){ c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 7, H * (0.25 + r() * 0.25)); c.lineTo(x + 14, 0); c.closePath(); c.fill(); }
    const cols = ['earth.snow', 'ui.go', 'ui.gold'];
    for (let x = 24; x < W; x += 58 + r() * 30){
      const y = H * (0.18 + r() * 0.12), k = H * 0.11, col = color(cols[(x | 0) % 3]);
      for (let i = 0; i < 5; i++){ const a = i * Math.PI * 2 / 5; dot(x + Math.cos(a) * k, y + Math.sin(a) * k, k * 0.8, col); }
      dot(x, y, k * 0.7, color('ui.gold'));
    }
  } else if (season === 'summer'){
    /* a scalloped wave with a line of foam */
    for (let x = 0; x < W + 50; x += 50){ dot(x + 25, 0, H * 0.32, color('touch.lagoon')); dot(x + 25, H * 0.02, H * 0.24, color('beach.sea')); }
    for (let x = 10; x < W; x += 50) dot(x, H * 0.26, H * 0.05, color('earth.snow'));
  } else if (season === 'autumn'){
    /* a garland of painted leaves on a string */
    c.strokeStyle = color('earth.bark'); c.lineWidth = 2; c.beginPath();
    for (let x = 0; x <= W; x += 10) c.lineTo(x, H * 0.14 + Math.sin(x / 90) * H * 0.06); c.stroke();
    for (let x = 18, i = 0; x < W; x += 46, i++){
      const y = H * 0.24 + Math.sin(x / 90) * H * 0.06;
      if (aiOn('leaf')) drawTinted(c, 'leaf', color(LEAVES[i % LEAVES.length]), x, y, H * 0.4, { rot: 1.4 + (r() - 0.5) * 0.9 });
      else dot(x, y, H * 0.1, color(LEAVES[i % LEAVES.length]));
    }
  }
}

/* the drifting flair, drawn in the top W x H of c (home.js copies it below itself and slides the pair down, round and round) */
export function paintFlair(c, W, H, season){
  let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const H2 = H;
  if (season === 'winter'){
    for (let i = 0; i < 140; i++){
      const x = r() * W, y = r() * H2, s = H * (0.002 + r() * 0.005);
      c.fillStyle = alpha('earth.snow', 0.55 + r() * 0.4); c.beginPath(); c.arc(x, y, s, 0, Math.PI * 2); c.fill();
    }
  } else if (season === 'autumn'){
    if (!aiOn('leaf')) return false;
    for (let i = 0; i < 18; i++) drawTinted(c, 'leaf', color(LEAVES[i % LEAVES.length]), r() * W, r() * H2, H * (0.028 + r() * 0.018), { rot: r() * Math.PI * 2 });
  } else if (season === 'spring'){
    if (!aiOn('butterfly')) return false;
    for (let i = 0; i < 6; i++) drawPic(c, 'butterfly', r() * W, r() * H2, H * (0.04 + r() * 0.015), { rot: (r() - 0.5) * 0.6, flip: r() > 0.5 });
  } else if (season === 'summer'){
    if (!aiOn('seagull')) return false;
    for (let i = 0; i < 4; i++) drawPic(c, 'seagull', r() * W, r() * H2, H * 0.04, { flip: r() > 0.5 });
  }
  return true;
}
/* how fast the flair drifts down (screen heights a second; seagulls and butterflies drift slowest) */
export const FLAIR_SPEED = { winter: 0.03, autumn: 0.025, spring: 0.008, summer: 0.006 };

/* the tiles' corner piece: autumn's leaf is a painted picture; winter's snow cap and spring's blossom are CSS; summer has none */
const adorns = new Map();
export function adornOf(season){
  if (season !== 'autumn' || typeof document === 'undefined' || !aiOn('leaf')) return null;
  if (adorns.has(season)) return adorns.get(season);
  const cv = document.createElement('canvas'); cv.width = cv.height = 96;
  const c = cv.getContext && cv.getContext('2d'); if (!c) return null;
  drawTinted(c, 'leaf', color('autumn.amber'), 48, 48, 80, { rot: 0.7 });
  let u = null; try { u = cv.toDataURL('image/png'); } catch (e){ return null; }
  adorns.set(season, u);
  return u;
}
