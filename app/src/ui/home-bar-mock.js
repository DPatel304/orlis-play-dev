/* MOCK-UP (2026-12-12, not shipped): Home's seasonal bar along the top, dressed for each season from the shared painted pieces, and a light fall of
   seasonal flair over the page (the owner: "some sort of bar or flair that can be dressed up for the season"). */
import { THEMES } from './themes.js';
import { drawLayer } from './layered-ground.js';
import { drawPic, drawTinted, aiOn } from './art-slots.js';
import { LEAF_COLS } from '../games/leaf-pile/leaf-fx.js';
import { color } from '../games/assets/palette.js';

/* the pieces standing in the bar: [slot, x, foot (shares of the bar), height (share of the bar), flip] */
const DRESS = {
  spring: { pieces: [['tree-green', 0.27, 0.86, 0.56, true], ['tree-green', 0.92, 0.86, 0.6], ['tree-green', 0.36, 0.86, 0.62], ['tree-green', 0.55, 0.84, 0.5, true], ['bluebird-up', 0.5, 0.32, 0.16], ['butterfly', 0.66, 0.4, 0.14], ['tree-green', 0.74, 0.86, 0.58]], sun: [0.86, 0.3, 0.34] },
  summer: { pieces: [['sandcastle', 0.4, 0.96, 0.36], ['crab', 0.5, 0.97, 0.16], ['seagull', 0.58, 0.3, 0.14], ['seagull', 0.64, 0.22, 0.1, true], ['crab', 0.72, 0.98, 0.14, true]], sun: [0.86, 0.3, 0.38] },
  autumn: { pieces: [['autumn-tree', 0.27, 0.86, 0.6, true], ['autumn-tree', 0.94, 0.86, 0.62], ['autumn-tree', 0.36, 0.86, 0.66], ['leaf-pile', 0.44, 0.98, 0.24], ['squirrel-run', 0.52, 0.97, 0.18], ['autumn-tree', 0.6, 0.85, 0.54, true], ['leaf-pile', 0.68, 0.99, 0.2, true], ['autumn-tree', 0.76, 0.86, 0.6]], sun: [0.88, 0.3, 0.3] },
  winter: { pieces: [['pine-snow', 0.27, 0.86, 0.6, true], ['pine-snow', 0.93, 0.86, 0.62], ['pine-snow', 0.36, 0.86, 0.66], ['snow-cottage-a', 0.46, 0.95, 0.46], ['pine-snow', 0.55, 0.85, 0.52, true], ['snow-cottage-b', 0.64, 0.95, 0.4], ['pine-snow', 0.73, 0.86, 0.6]], sun: null }
};
export const barReady = (season) => aiOn(THEMES[season].near[0]);

export function paintBar(c, W, H, season){
  const shadeName = () => { const g = c.createLinearGradient(0, 0, W * 0.3, 0); g.addColorStop(0, 'rgba(14,10,34,.5)'); g.addColorStop(1, 'rgba(14,10,34,0)'); c.fillStyle = g; c.fillRect(0, 0, W * 0.3, H); };
  const th = THEMES[season], d = DRESS[season];
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color(th.sky[0])); g.addColorStop(1, color(th.sky[1]));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (d.sun) drawPic(c, 'sun', W * d.sun[0], H * d.sun[1], H * d.sun[2]);
  drawPic(c, 'cloud-long', W * 0.22, H * 0.22, H * 0.1); drawPic(c, 'cloud-puffy', W * 0.62, H * 0.18, H * 0.2); drawPic(c, 'cloud-small', W * 0.94, H * 0.5, H * 0.12);
  const L = (l, b, h) => l && drawLayer(c, W, H, l[0], b, h, { shift: l[3], wide: 1.6 });
  if (th.far) L(th.far, 0.72, 0.4);
  L(th.mid, th.far ? 0.88 : 0.74, th.far ? 0.4 : 0.3);
  for (const [id, x, foot, h, flip] of d.pieces.filter(p => /tree|pine/.test(p[0]))) drawPic(c, id, W * x, H * (foot - h / 2), H * h, { flip });
  L(th.near, 1.02, th.far ? 0.3 : 0.4);
  for (const [id, x, foot, h, flip] of d.pieces.filter(p => !/tree|pine/.test(p[0]))){
    if (id === 'leaf-pile') drawTinted(c, id, LEAF_COLS[0], W * x, H * (foot - h / 2), H * h, { flip }); else drawPic(c, id, W * x, H * (foot - h / 2), H * h, { flip });
  }
  shadeName();   /* (a soft shade behind the game's name, top left, so the white lettering reads on a pale sky) */
}

/* the flair: a light fall over the page (a still for the mock-up; Home would drift them slowly). Winter's snowflakes are drawn by code (no painted flake yet). */
export function paintFlair(c, W, H, season){
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (season === 'autumn') for (let i = 0; i < 16; i++) drawTinted(c, 'leaf', LEAF_COLS[i % LEAF_COLS.length], r() * W, r() * H, 30 + r() * 22, { rot: r() * 6.28 });
  if (season === 'winter') for (let i = 0; i < 70; i++){ const x = r() * W, y = r() * H, s = 3 + r() * 6; c.fillStyle = `rgba(255,255,255,${0.45 + r() * 0.45})`; c.beginPath(); c.arc(x, y, s, 0, 6.29); c.fill(); }
  if (season === 'spring') for (let i = 0; i < 4; i++) drawPic(c, 'butterfly', r() * W, 230 + r() * (H - 300), 40 + r() * 16, { rot: (r() - 0.5) * 0.6, flip: r() > 0.5 });
  if (season === 'summer') for (let i = 0; i < 3; i++) drawPic(c, 'seagull', r() * W, 200 + r() * 200, 40, { flip: r() > 0.5, alpha: 0.9 });
}
