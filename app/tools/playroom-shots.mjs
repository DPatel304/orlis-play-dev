/* The playroom look options' pictures, written to docs/tiny-dash/playroom/ (1920 x 1080):
     A-1-rug-race.png   A-2-train-ride.png     Storybook painted
     B-1-rug-race.png   B-2-train-ride.png     Chunky toy 3D
     C-1-rug-race.png   C-2-train-ride.png     Bright flat with depth
     options-ABC.png                           the three rug-race stills side by side, labelled A, B and C
   The pictures are the page's real canvas (tools/playroom-look.html), nothing drawn twice. Needs the dev server and Playwright (as the other tools):

     cd app && npx vite --port 5191 --strictPort &
     node tools/playroom-shots.mjs                 # everything
     node tools/playroom-shots.mjs --out /tmp/pr   # somewhere else
*/
import { mkdirSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const OUT = resolve(opt('out', join(dirname(fileURLToPath(import.meta.url)), '../../docs/tiny-dash/playroom')));
mkdirSync(OUT, { recursive: true });
const NAMES = { A: 'Storybook painted', B: 'Chunky toy 3D', C: 'Bright flat with depth' };

const b = await launch(opt('chrome'));
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('  pageerror', e.message.slice(0, 160)));
const files = {};
for (const style of ['A', 'B', 'C']) for (const [scene, n, file] of [['rug', 1, 'rug-race'], ['train', 2, 'train-ride']]){
  await p.goto(URL + `tools/playroom-look.html?shot=1&style=${style}&scene=${scene}&t=0&players=2`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.waitForTimeout(300);
  const path = join(OUT, `${style}-${n}-${file}.png`);
  await p.screenshot({ path }); files[`${style}${n}`] = path; console.log('wrote', path);
}
/* the side-by-side sheet: three rug-race stills at 960 x 540, each under its letter and name */
const img = (f) => 'data:image/png;base64,' + readFileSync(f).toString('base64');
const html = `<body style="margin:0;background:#2f2b45;font:700 34px Outfit,Fredoka,sans-serif;color:#faf6ec"><div style="display:flex;gap:24px;padding:24px;width:max-content">` +
  ['A', 'B', 'C'].map(s => `<div><img src="${img(files[s + '1'])}" width="960" height="540" style="display:block;border-radius:18px"><div style="padding:14px 6px 0">${s} &nbsp;${NAMES[s]}</div></div>`).join('') + `</div></body>`;
const sheet = await b.newPage({ viewport: { width: 3072, height: 660 }, deviceScaleFactor: 1 });
await sheet.setContent(html); await sheet.waitForTimeout(500);
await sheet.screenshot({ path: join(OUT, 'options-ABC.png'), clip: { x: 0, y: 0, width: 3072, height: 660 } });
console.log('wrote', join(OUT, 'options-ABC.png'));
await b.close();
