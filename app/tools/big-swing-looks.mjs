/* Big Swing: the looks sheet for the pitcher and the outfielders (tools/big-swing-looks.html), rendered through the dev server (the page imports the game's art).
   PORT=6457 node tools/big-swing-looks.mjs [--file ../docs/big-swing/looks/looks-sheet.jpg]   (run from app/; starts vite on PORT if it is not up)
   Mock-up only: nothing in the app changes. */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const FILE = resolve(process.cwd(), opt('file', resolve(repo, 'docs/big-swing/looks/looks-sheet.jpg'))), PORT = +(process.env.PORT || 6457);
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
mkdirSync(dirname(FILE), { recursive: true });
const up = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/tools/big-swing-looks.html`)).ok; } catch (e){ return false; } };
let vite = null;
if (!(await up())){ vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: app, stdio: 'ignore', detached: true }); for (let k = 0; k < 60 && !(await up()); k++) await new Promise(r => setTimeout(r, 500)); }
const b = await chromium.launch({ args: ['--no-sandbox'] }), errs = [];
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/tools/big-swing-looks.html`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  await p.evaluate(() => window.__draw('sheet'));
  await p.locator('#c').screenshot({ path: FILE, type: 'jpeg', quality: 90 }); console.log(FILE);
} finally { await b.close(); if (vite) try { process.kill(-vite.pid); } catch (e){ /* gone */ } if (errs.length) console.error(errs.join('\n')); }
