/* The wear sheet (tools/wear-sheet.html, docs/accessories.md): every accessory on the 2D Cubo, the 3D Cubo (front and back) and Ninja Course's Cubo.
     cd app && npx vite --port 5592 --strictPort &          # the dev server first (DRAW_URL names it)
     DRAW_URL=http://127.0.0.1:5592/ node tools/wear-sheet.mjs [id,id,...] [--out file.jpg] [--outfits]   (--outfits: each outfit of ui/closet/outfits.js, all its pieces at once)
   Headless Chromium draws WebGL in software: the pictures are right, only slow. */
import { statSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2), only = argv[0] && !argv[0].startsWith('--') ? argv[0] : '';
const oi = argv.indexOf('--out'), out = resolve(oi >= 0 ? argv[oi + 1] : 'wear-sheet.jpg'), outfits = argv.includes('--outfits');
const b = await launch(process.env.CHROME);
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
p.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
await p.goto(URL + 'tools/wear-sheet.html?' + new URLSearchParams({ ...(only ? { only } : {}), ...(outfits ? { outfits: '1' } : {}) }));
await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
await (await p.$('#c')).screenshot({ path: out, type: 'jpeg', quality: 84 });
console.log(out, statSync(out).size, JSON.stringify(await p.evaluate(() => window.__info)));
await b.close();
