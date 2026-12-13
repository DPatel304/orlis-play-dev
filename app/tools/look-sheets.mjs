/* The look sheets: each character, creature or thing that has both a 2D and a 3D version, side by side (src/kit3d/look-sheets.js; page tools/look-sheets.html).
     cd app && npx vite --port 5591 --strictPort &          # the dev server first (DRAW_URL names it)
     DRAW_URL=http://127.0.0.1:5591/ node tools/look-sheets.mjs [cubo|dinos|spring|summer|all] [--out dir]
   Writes <dir>/<sheet>.jpg (default ../docs/kit3d/look-sheets/). Headless Chromium draws WebGL in software: the pictures are right. */
import { mkdirSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, URL } from './draw-common.mjs';
import { SHEETS } from '../src/kit3d/look-sheets.js';

const argv = process.argv.slice(2), which = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'all';
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const dir = resolve(opt('out', resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/kit3d/look-sheets'))); mkdirSync(dir, { recursive: true });
const b = await launch(process.env.CHROME);
for (const sheet of which === 'all' ? Object.keys(SHEETS) : [which]){
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
  await p.goto(URL + 'tools/look-sheets.html?sheet=' + sheet);
  await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const out = resolve(dir, sheet + '.jpg');
  await (await p.$('#c')).screenshot({ path: out, type: 'jpeg', quality: 84 });
  console.log(out, statSync(out).size, JSON.stringify(await p.evaluate(() => window.__info)));
  await p.close();
}
await b.close();
