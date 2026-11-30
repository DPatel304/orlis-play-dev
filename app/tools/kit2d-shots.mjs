/* Screenshots the 2D kit sheet (tools/kit2d-sample.html) to ../docs/kit2d/sheet.jpg.
     node tools/kit2d-shots.mjs [--out ../docs/kit2d/sheet.jpg] [--quality 80]
   Starts vite on port 5691 itself and stops it afterwards. Playwright is found through PLAYWRIGHT_PATH or /opt/node-tools/node_modules/playwright. */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const out = resolve(process.cwd(), opt('out', resolve(app, '../docs/kit2d/sheet.jpg'))), quality = +opt('quality', 80), PORT = 5691;
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore' });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/tools/kit2d-sample.html`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  mkdirSync(dirname(out), { recursive: true });
  await p.locator('#c').screenshot({ path: out, type: 'jpeg', quality });
  await b.close();
  console.log(out, Math.round(statSync(out).size / 1024) + ' KB', errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { vite.kill(); }
