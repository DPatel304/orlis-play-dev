/* Renders the three look stills of Party Path from tools/party-path-25d-mock.html to ../docs/party-path/mock/ (1920 x 1080, each under 500 KB):
     node tools/party-path-mock.mjs [--out ../docs/party-path/mock] [--quality 88]
   Starts vite on port 6200 itself and stops it afterwards. */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const dir = resolve(process.cwd(), opt('out', resolve(app, '../docs/party-path/mock-25d'))), q0 = +opt('quality', 88), PORT = 6200, MAX_KB = 500;
const VIEWS = ['overview', 'roll', 'fork', 'ladder', 'slide', 'wheel', 'cover'];
const SHOTS = VIEWS.map((v, n) => ({ query: `view=${v}`, file: `${n + 1}-${v}.jpg`, v, extra: false }));
const todo = SHOTS;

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
  for (const o of todo){
    await p.goto(`http://127.0.0.1:${PORT}/tools/party-path-25d-mock.html?${o.query}`);
    try { await p.waitForFunction(() => window.__ready === true, null, { timeout: 90000 }); } catch (e){ console.log('NOT READY', o.v, errs.join(' | ')); throw e; }
    const out = resolve(dir, o.file);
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
