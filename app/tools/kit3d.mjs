/* Stills of the 3D kit into docs/kit3d/ (tools/kit3d.html is the page, src/kit3d/ the kit).
     cd app && npx vite --port 5591 --strictPort &          # the dev server first (DRAW_URL names it)
     DRAW_URL=http://127.0.0.1:5591/ node tools/kit3d.mjs sheet|poses|scene|all [--out file.jpg] [--t seconds]
   Headless Chromium draws WebGL in software: the picture is right, the milliseconds mean nothing. Each still stays under 400 KB (JPEG). */
import { mkdirSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2), cmd = argv[0] || 'all';
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const DOCS = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/kit3d');
const JOBS = { sheet: ['sheet', 'character-2d-3d.jpg', {}], poses: ['poses', 'character-poses.jpg', {}], scene: ['scene', 'playroom-scene.jpg', { t: 3 }] };

const b = await launch(process.env.CHROME || '/usr/bin/google-chrome');
for (const name of cmd === 'all' ? Object.keys(JOBS) : [cmd]){
  const [view, file, extra] = JOBS[name], out = resolve(opt('out', join(DOCS, file)));
  const p = await b.newPage({ viewport: { width: view === 'scene' ? 1920 : 1600, height: view === 'scene' ? 1080 : 1180 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.type(), m.text().slice(0, 300)); });
  const qs = new URLSearchParams({ view, ...extra }); if (opt('t')) qs.set('t', opt('t'));
  await p.goto(URL + 'tools/kit3d.html?' + qs);
  await p.waitForFunction(() => window.__ready, null, { timeout: 180000 });
  mkdirSync(dirname(out), { recursive: true });
  const el = await p.$('#c');
  let q = 86;
  for (;;){ await el.screenshot({ path: out, type: 'jpeg', quality: q }); if (statSync(out).size < 390 * 1024 || q <= 40) break; q -= 8; }
  console.log(out, statSync(out).size, 'bytes, quality', q, JSON.stringify(await p.evaluate(() => window.__info)));
  await p.close();
}
await b.close();
