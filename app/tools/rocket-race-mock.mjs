/* Renders the five look stills of Rocket Race from tools/rocket-race-mock.html to ../docs/rocket-race/mock/:
     node tools/rocket-race-mock.mjs [--out ../docs/rocket-race/mock] [--quality 88]
   1-countdown.jpg, 2-arms.jpg, 3-freeze.jpg, 4-jumps.jpg, 5-finale.jpg (1920 x 1080, each under 500 KB: it lowers the quality until it fits).
   Starts vite on port 6192 itself and stops it afterwards. The browser is the one draw-common.mjs launches (Playwright: PLAYWRIGHT_PATH or /opt/node-tools). */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const dir = resolve(process.cwd(), opt('out', resolve(app, '../docs/rocket-race/mock'))), q0 = +opt('quality', 88), PORT = 6192, MAX_KB = 500;
const VIEWS = ['countdown', 'arms', 'freeze', 'jumps', 'finale'];

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore' });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  mkdirSync(dir, { recursive: true });
  for (const [n, v] of VIEWS.entries()){
    await p.goto(`http://127.0.0.1:${PORT}/tools/rocket-race-mock.html?view=${v}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    const out = resolve(dir, `${n + 1}-${v}.jpg`);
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
