/* Bop the Bears (id hedgehog-hollow) mock-up stills: starts vite, screenshots tools/hedgehog-hollow-mock.html?frame=<f> at 1920 x 1080.
     cd app && node tools/hedgehog-hollow-mock.mjs [--out dir] */
import { spawn } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = opt('out', '/tmp/hh-mock/'), PORT = 6431, BASE = `http://127.0.0.1:${PORT}/`;
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
process.on('exit', () => { try { process.kill(-vite.pid); } catch {} });
for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch {} if (i > 120) throw new Error('vite did not start'); await sleep(500); }
const b = await chromium.launch({ args: ['--no-sandbox'] }), errs = [];
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  for (const f of ['warm', 'golden', 'party', 'hiding']){
    await p.goto(`${BASE}tools/hedgehog-hollow-mock.html?frame=${f}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 }).catch(() => console.log('timeout', errs));
    const path = join(OUT, f + '.jpg'); await p.locator('#c').screenshot({ path, type: 'jpeg', quality: 88 }); console.log(path);
  }
} finally { await b.close(); }
console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
process.exit(0);
