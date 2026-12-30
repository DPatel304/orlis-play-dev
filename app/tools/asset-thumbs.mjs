/* Draws every asset in the 2D catalogue (tools/asset-catalogue.js) to a PNG and writes the one generated module the server serves them from:
     node tools/asset-thumbs.mjs [--long 320] [--out ../server/src/assets-catalogue.gen.js] [--sheet /path/contact-sheet.png] [--check]
   Each picture has a transparent background, `--long` pixels on its long side (320 by default). The module holds the catalogue's data
   (id, name, category, from, colours, desc, width, height) and each picture (a colourable asset has one per colour, keyed id@colour) as base64, because the server cannot import the app's drawing code and its
   exe has no loose files (the same way server/src/manage-fonts.js carries its font).
   --sheet also writes a contact sheet of all the pictures on a plain tile, for looking at. --check writes nothing: it says whether the
   module on disk is in step with the catalogue's ids (the server test does the same).
   Starts vite on port 5791 itself and stops it afterwards. Playwright is found through PLAYWRIGHT_PATH or /opt/node-tools/node_modules/playwright. */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const out = resolve(process.cwd(), opt('out', resolve(app, '../server/src/assets-catalogue.gen.js'))), long = +opt('long', 320), sheet = opt('sheet', null), check = argv.includes('--check'), PORT = 5791;
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore' });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/tools/asset-thumbs.html`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  const list = await p.evaluate(() => window.__list);

  if (check){
    const have = existsSync(out) ? [...readFileSync(out, 'utf8').matchAll(/\bid: '([^']+)'/g)].map(m => m[1]) : [];
    const want = list.map(a => a.id), same = have.length === want.length && want.every((id, i) => id === have[i]);
    console.log(same ? `in step: ${want.length} assets` : `OUT OF STEP: the module has ${have.length} ids, the catalogue ${want.length}. Run: node tools/asset-thumbs.mjs`);
    await b.close(); process.exitCode = same ? 0 : 1;
  } else {
    const rows = [], pics = {};
    /* one picture per colour for a colourable asset (keyed id@colour), one for a fixed one (keyed id) */
    for (const a of list){
      let dims = null;
      for (const col of a.colours.length ? a.colours : [null]){
        const r = await p.evaluate(([id, n, c]) => window.__render(id, n, c), [a.id, long, col]);
        pics[col ? a.id + '@' + col : a.id] = Buffer.from(r.url.split(',')[1], 'base64');
        dims = dims || r;
      }
      rows.push({ id: a.id, name: a.name, category: a.category, from: a.from, colours: a.colours, desc: a.desc, width: dims.w, height: dims.h });
    }
    const total = Object.values(pics).reduce((n, x) => n + x.length, 0);
    const body = rows.map(r => `  { id: '${r.id}', name: ${JSON.stringify(r.name)}, category: ${JSON.stringify(r.category)}, from: ${JSON.stringify(r.from)}, colours: ${JSON.stringify(r.colours)}, desc: ${JSON.stringify(r.desc)}, width: ${r.width}, height: ${r.height} }`).join(',\n');
    const pic = Object.keys(pics).map(k => `  '${k}': '${pics[k].toString('base64')}'`).join(',\n');
    const text = `/* GENERATED FILE: do not edit by hand.
   The 2D asset catalogue (app/tools/asset-catalogue.js) and a preview picture of each asset (a PNG on a transparent background, ${long} px on its
   long side), as base64: the server cannot import the app's drawing code and its exe has no loose files (decisions 0076 and 0077; the same way
   manage-fonts.js carries its font). Made by the app's tool; make it again whenever the catalogue or the drawing code behind it changes:
       cd app && node tools/asset-thumbs.mjs
   (it starts and stops its own dev server on port 5791; "--check" says whether this file is in step with the catalogue's ids). */
export const CATALOGUE = [
${body}
];
export const PICTURES = {
${pic}
};
`;
    writeFileSync(out, text);
    console.log(out, rows.length + ' assets', Math.round(text.length / 1024) + ' KB', errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
    if (sheet){
      const cells = Object.keys(pics).map(k => { const r = rows.find(x => k === x.id || k.startsWith(x.id + '@')); return `<figure><img src="data:image/png;base64,${pics[k].toString('base64')}"><figcaption>${k}<br>${r.category}</figcaption></figure>`; }).join('');
      const q = await b.newPage({ viewport: { width: 1600, height: 900 } });
      await q.setContent(`<style>body{margin:0;background:#f4f1ea;font:12px sans-serif;display:flex;flex-wrap:wrap}figure{margin:6px;width:200px;text-align:center}img{width:200px;height:200px;object-fit:contain;background:#e8e4da;border-radius:8px}</style>${cells}`);
      mkdirSync(dirname(resolve(process.cwd(), sheet)), { recursive: true });
      await q.screenshot({ path: resolve(process.cwd(), sheet), fullPage: true });
      console.log('contact sheet', resolve(process.cwd(), sheet));
    }
    await b.close();
  }
} finally { vite.kill(); }
