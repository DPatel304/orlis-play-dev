/* Stills of the Summer 3D place and its ten things (tools/summer3d.html is the page).
     cd app && npx vite --port 5591 --strictPort &          # the dev server first (DRAW_URL names it)
     DRAW_URL=http://127.0.0.1:5591/ node tools/summer3d.mjs sheet|place|side|code [--out file.jpg]
   Headless Chromium draws WebGL in software: the picture is right, the milliseconds mean nothing. */
import { mkdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2), cmd = argv[0] || 'sheet';
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const JOBS = { sheet: 'view=sheet', place: 'view=place', side: 'view=place&cam=side', code: 'view=place&models=code', one: 'view=one&slot=' + (process.env.SLOT || 'summer-crab') };
const b = await launch(process.env.CHROME);
const p = await b.newPage({ viewport: { width: 1920, height: cmd === 'sheet' ? 1500 : 1080 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
p.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
await p.goto(URL + 'tools/summer3d.html?' + JOBS[cmd]);
await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
const out = resolve(opt('out', `/tmp/summer3d-${cmd}.jpg`)); mkdirSync(dirname(out), { recursive: true });
await (await p.$('#c')).screenshot({ path: out, type: 'jpeg', quality: 86 });
console.log(out, statSync(out).size, JSON.stringify(await p.evaluate(() => window.__info)));
await b.close();
