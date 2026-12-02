/* Renders the count-look mock-ups of Keep It Up! (tools/count-mock.html) to ../docs/keep-it-up/count-mock/<look>-<n>.jpg:
     node tools/count-mock.mjs [--out ../docs/keep-it-up/count-mock] [--quality 86]
   looks a, b, c, d; n = 1 steady (count 23), 2 just went up to 25 (mid-bounce), 3 the banner "25 in a row! Wow!" under the count. 1920 x 1080, each under 400 KB.
   Starts vite on port 6192 itself and stops it afterwards. Playwright is found through PLAYWRIGHT_PATH or /opt/node-tools/node_modules/playwright. */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const dir = resolve(process.cwd(), opt('out', resolve(app, '../docs/keep-it-up/count-mock'))), q0 = +opt('quality', 86), PORT = 6192, MAX_KB = 400;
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
  mkdirSync(dir, { recursive: true });
  for (const l of ['a', 'b', 'c', 'd']) for (const v of [1, 2, 3]){
    await p.goto(`http://127.0.0.1:${PORT}/tools/count-mock.html?look=${l}&view=${v}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    const ends = await p.evaluate(() => ({ count: window.__bottom, banner: window.__banner }));
    const out = resolve(dir, `${l}-${v}.jpg`);
    let q = q0;
    for (;;){
      await p.locator('#c').screenshot({ path: out, type: 'jpeg', quality: q });
      const kb = Math.round(statSync(out).size / 1024);
      if (kb < MAX_KB || q <= 40){ console.log(out, kb + ' KB', 'count ends at ' + ends.count.toFixed(3) + (ends.banner ? ', banner at ' + ends.banner.toFixed(3) : '')); break; }
      q -= 6;
    }
  }
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { vite.kill(); }
