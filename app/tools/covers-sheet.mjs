/* Renders tools/covers-sheet.html (the home-screen covers, art and title) to ../docs/covers/home-covers.jpg:
     node tools/covers-sheet.mjs [--out ../docs/covers/home-covers.jpg]
   Starts vite on port 6199 itself and stops it afterwards. */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const out = resolve(process.cwd(), opt('out', resolve(app, '../docs/covers/home-covers.jpg'))), PORT = 6199;
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  mkdirSync(dirname(out), { recursive: true });
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/tools/covers-sheet.html`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await p.locator('#c').screenshot({ path: out, type: 'jpeg', quality: 88 });
  console.log(out);
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
