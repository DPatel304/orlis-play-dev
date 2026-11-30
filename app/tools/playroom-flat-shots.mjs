/* The pictures of the flat look, written to docs/tiny-dash/playroom/flat/ (1920 x 1080 JPEG, quality 85): the flat still of each of the three zones, a side-by-side with the current look, and the greyscale check.

     cd app && npx vite --port 5191 --strictPort &
     node tools/playroom-flat-shots.mjs [--out dir] [--players 2]

   rug-flat.jpg, city-flat.jpg, bed-flat.jpg      tools/playroom-flat.html (the real game's runners, HUD pills, clock and Cubo's move card, the flat world), each played into for a second (30 a second) like the round's stills
   compare-rug.jpg, compare-city.jpg, compare-bed.jpg   "Now" (the painted look) on the left, "Flat" on the right, each half 960 wide
   greyscale-check.jpg                            the three flat stills in greyscale, side by side: the runners and the obstacles must stand out without their colours
   Now comes from docs/tiny-dash/playroom/round/ when that still is of the same second; otherwise (the bed: the flat one is taken 0.7 s earlier, when the fringe is still 9 RH ahead and the tunnel can be seen) the same game is shot
   in its painted look at the same second (tools/playroom-flat.html?look=now), the way the round's stills are made, and kept as <zone>-now.jpg. */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, URL } from './draw-common.mjs';
import { color } from '../src/games/assets/palette.js';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(opt('out', join(HERE, '../../docs/tiny-dash/playroom/flat')));
const ROUND = join(HERE, '../../docs/tiny-dash/playroom/round');
mkdirSync(OUT, { recursive: true });
/* [zone, the second of the flat still, the round's still of the same second (null: shoot the painted look at this second), the name for the picture] */
export const SHOTS = [
  ['rug', 9.3, '02-rug-race-jump-the-ball.jpg', 'Rug race: jump the ball'],
  ['city', 31.2, '04-block-city-lean-between-towers.jpg', 'Block city: lean'],
  ['bed', 45.4, null, 'Under the bed: duck']
];
const NP = +opt('players', 2);

const b = await launch();
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
async function shoot(zone, t, look, file){
  await p.goto(URL + `tools/playroom-flat.html?zone=${zone}&players=${NP}&look=${look}&shot=1&t=0`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate((t) => { window.__bench.seek(Math.max(0, t - 1.0)); for (let i = 0; i < 30; i++){ window.__bench.step(1 / 30); window.__bench.draw(); } }, t);
  await p.waitForTimeout(150);
  await p.screenshot({ path: file, type: 'jpeg', quality: 85 }); console.log('wrote', file);
}
const nowOf = {};
for (const [zone, t, round] of SHOTS){
  await shoot(zone, t, 'flat', join(OUT, `${zone}-flat.jpg`));
  if (round && existsSync(join(ROUND, round)) && !opt('reshoot-now')) nowOf[zone] = join(ROUND, round);
  else { nowOf[zone] = join(OUT, `${zone}-now.jpg`); await shoot(zone, t, 'now', nowOf[zone]); }
}

/* the pictures made from pictures: drawn on a blank page's canvas, written as JPEG at quality 85 */
const q = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await q.goto('about:blank');
const url = (f) => 'data:image/jpeg;base64,' + readFileSync(f).toString('base64');
const ink = color('shade.ink'), card = color('shade.card');
const COMPOSE = async ({ imgs, W, H, cols, grey, labels, ink, card }) => {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const load = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
  const pics = await Promise.all(imgs.map(load)), cw = W / cols, ch = H;
  g.fillStyle = ink; g.fillRect(0, 0, W, H);
  pics.forEach((im, i) => { g.filter = grey ? 'grayscale(1)' : 'none'; g.drawImage(im, i * cw, 0, cw, ch); g.filter = 'none'; });
  g.font = (grey ? '700 24px' : '700 30px') + ' Fredoka, Outfit, system-ui, sans-serif'; g.textBaseline = 'middle';
  labels.forEach((s, i) => { const w = g.measureText(s).width + 36, x = grey ? (i + 1) * cw - w - 14 : i * cw + 14, y = H - 62; g.fillStyle = card; g.beginPath(); g.roundRect(x, y, w, 46, 23); g.fill(); g.lineWidth = 3; g.strokeStyle = ink; g.stroke(); g.fillStyle = ink; g.fillText(s, x + 18, y + 24); });
  if (cols > 1){ g.fillStyle = ink; for (let i = 1; i < cols; i++) g.fillRect(i * cw - 2, 0, 4, H); }
  return cv.toDataURL('image/jpeg', 0.85);
};
const save = (file, dataUrl) => { writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64')); console.log('wrote', file); };
for (const [zone] of SHOTS)
  save(join(OUT, `compare-${zone}.jpg`), await q.evaluate(COMPOSE, { imgs: [url(nowOf[zone]), url(join(OUT, `${zone}-flat.jpg`))], W: 1920, H: 540, cols: 2, grey: false, labels: ['Now', 'Flat'], ink, card }));
save(join(OUT, 'greyscale-check.jpg'), await q.evaluate(COMPOSE, { imgs: SHOTS.map(([z]) => url(join(OUT, `${z}-flat.jpg`))), W: 1920, H: 360, cols: 3, grey: true, labels: ['Rug race', 'Block city', 'Under the bed'], ink, card }));
await b.close();
