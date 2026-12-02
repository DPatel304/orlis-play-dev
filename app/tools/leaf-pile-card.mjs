/* Renders tools/leaf-pile-card.html (the sweep card's four drawings, and the jump card under them) to ../docs/leaf-pile/game/card-sweep.jpg:
     node tools/leaf-pile-card.mjs [--out ../docs/leaf-pile/game/card-sweep.jpg] [--card sweep]
   Starts vite on port 6198 itself and stops it afterwards. */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const out = resolve(process.cwd(), opt('out', resolve(app, '../docs/leaf-pile/game/card-sweep.jpg'))), PORT = 6198;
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
  await p.goto(`http://127.0.0.1:${PORT}/tools/leaf-pile-card.html?card=${opt('card', 'sweep')}`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await p.locator('#c').screenshot({ path: out, type: 'jpeg', quality: 88 });
  console.log(out);
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
