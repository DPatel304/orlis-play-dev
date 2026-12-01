/* Renders the three look stills of the new Keep It Up! (sunny beach) from tools/keep-it-up-mock.html to ../docs/keep-it-up/:
     node tools/keep-it-up-mock.mjs [--out ../docs/keep-it-up] [--quality 86]
   look-a-warmup.jpg, look-b-giant.jpg, look-c-rain.jpg (1920 x 1080, each under 400 KB: it lowers the quality until it fits).
   Starts vite on port 6191 itself and stops it afterwards. Playwright is found through PLAYWRIGHT_PATH or /opt/node-tools/node_modules/playwright. */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const dir = resolve(process.cwd(), opt('out', resolve(app, '../docs/keep-it-up'))), q0 = +opt('quality', 86), PORT = 6191, MAX_KB = 400;
const FRAMES = [['a', 'look-a-warmup.jpg'], ['b', 'look-b-giant.jpg'], ['c', 'look-c-rain.jpg']];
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
  for (const [f, name] of FRAMES){
    await p.goto(`http://127.0.0.1:${PORT}/tools/keep-it-up-mock.html?frame=${f}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    const out = resolve(dir, name);
    let q = q0;
    for (;;){
      await p.locator('#c').screenshot({ path: out, type: 'jpeg', quality: q });
      const kb = Math.round(statSync(out).size / 1024);
      if (kb < MAX_KB || q <= 40){ console.log(out, kb + ' KB (quality ' + q + ')'); break; }
      q -= 6;
    }
  }
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { vite.kill(); }
