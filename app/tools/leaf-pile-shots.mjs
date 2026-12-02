/* Renders the stills of the real Leaf Pile from tools/leaf-pile-shots.html to ../docs/leaf-pile/game/:
     node tools/leaf-pile-shots.mjs [--out ../docs/leaf-pile/game] [--quality 88] [--only sweep,gust] [--t 0:10 view only: ?t=..]
   1-sweep.jpg (about 0:10), 2-golden.jpg, 3-gust.jpg, 4-squirrel.jpg, 5-shower.jpg, 6-countdown.jpg, 7-jump.jpg; 1920 x 1080, each under 500 KB (it lowers the quality until it fits).
   Starts vite on port 6197 itself and stops it afterwards; the browser is draw-common.mjs's (Playwright). */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const dir = resolve(process.cwd(), opt('out', resolve(app, '../docs/leaf-pile/game'))), q0 = +opt('quality', 88), PORT = 6197, MAX_KB = 500;
const VIEWS = ['sweep', 'golden', 'gust', 'squirrel', 'shower', 'countdown', 'jump'], only = opt('only') ? opt('only').split(',') : VIEWS;
const extra = opt('extra', '');

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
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
  for (const v of only){
    await p.goto(`http://127.0.0.1:${PORT}/tools/leaf-pile-shots.html?view=${v}${extra}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    console.log(v, JSON.stringify(await p.evaluate(() => window.__info())));
    const out = resolve(dir, `${VIEWS.indexOf(v) + 1}-${v}.jpg`);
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
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
