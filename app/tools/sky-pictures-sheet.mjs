/* Renders tools/sky-pictures-sheet.html: the contact sheet of all twenty Sky Painter pictures.
     node tools/sky-pictures-sheet.mjs [--out ../docs/sky-painter/game/pictures.jpg] [--alive 1.2] [--only rocket]
   Starts vite on port 6194 itself and stops it afterwards (browser: draw-common.mjs's Playwright). */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { launch } from './draw-common.mjs';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const out = resolve(process.cwd(), opt('out', resolve(app, '../docs/sky-painter/game/pictures.jpg'))), PORT = 6194;
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore' });
try {
  for (let i = 0; ; i++){ try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch (e){} if (i > 60) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
  const b = await launch(), p = await b.newPage({ viewport: { width: 1920, height: 1350 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  mkdirSync(dirname(out), { recursive: true });
  const qs = [opt('alive') ? 'alive=' + opt('alive') : '', opt('only') ? 'only=' + opt('only') : ''].filter(Boolean).join('&');
  await p.goto(`http://127.0.0.1:${PORT}/tools/sky-pictures-sheet.html?${qs}`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  await p.locator('#c').screenshot({ path: out, type: 'jpeg', quality: 86 });
  await b.close();
  console.log(out, errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { vite.kill(); }
