/* Renders the seven look stills of Leaf Pile from tools/leaf-pile-mock.html to ../docs/leaf-pile/mock/:
     node tools/leaf-pile-mock.mjs [--out ../docs/leaf-pile/mock] [--quality 88] [--only squirrel-a,squirrels] [--squirrels]
   --squirrels also writes 4-squirrel-a/b/c.jpg (the three squirrel designs in the scene) and squirrel-options.jpg (the contact sheet); --only renders just the named views.
   1-sweep.jpg ... 7-jump.jpg (1920 x 1080, each under 500 KB: it lowers the quality until it fits).
   Starts vite on port 6194 itself and stops it afterwards. The browser is the one draw-common.mjs launches (Playwright: PLAYWRIGHT_PATH or /opt/node-tools). */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const dir = resolve(process.cwd(), opt('out', resolve(app, '../docs/leaf-pile/mock'))), q0 = +opt('quality', 88), PORT = 6194, MAX_KB = 500;
const VIEWS = ['sweep', 'golden', 'gust', 'squirrel', 'shower', 'countdown', 'jump'];
const only = opt('only', '').split(',').filter(Boolean), sq = argv.includes('--squirrels');
const SHOTS = VIEWS.map((v, n) => ({ query: `view=${v}`, file: `${n + 1}-${v}.jpg`, v, extra: false }));
for (const st of ['a', 'b', 'c']) SHOTS.push({ query: `view=squirrel&style=${st}`, file: `4-squirrel-${st}.jpg`, v: 'squirrel-' + st, extra: true });
SHOTS.push({ query: 'view=squirrels', file: 'squirrel-options.jpg', v: 'squirrels', extra: true });
const todo = SHOTS.filter(o => only.length ? only.includes(o.v) : (sq || !o.extra));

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
    await p.goto(`http://127.0.0.1:${PORT}/tools/leaf-pile-mock.html?${o.query}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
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
