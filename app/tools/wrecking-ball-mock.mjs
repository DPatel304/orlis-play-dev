/* Wrecking Ball City (a chain-reaction game) mock-up stills: canvas drawings in tools/wrecking-ball-mock.html, served by a tiny static server.
   node tools/wrecking-ball-mock.mjs [--out ../docs/wrecking-ball/mockups] [--only cover,solo] [--frame solo --file /tmp/x.png] [--page big-swing-cover.html --frame cover --file x.jpg]   (run from app/)
   Mock-up only: nothing in the app changes. Playwright: PLAYWRIGHT_PATH or /opt/node-tools. */
import http from 'node:http';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), opt('out', resolve(repo, 'docs/wrecking-ball/mockups'))), only = opt('only', '').split(',').filter(Boolean);
const FRAMES = ['cover', 'solo', 'letgo', 'chain', 'turns', 'finale'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  const p = join(app, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(app) || !existsSync(p) || !statSync(p).isFile()){ res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--no-sandbox'] });
const errs = [];
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${server.address().port}/tools/${opt('page', 'wrecking-ball-mock.html')}`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  const shot = async (f, path) => { await p.evaluate((f) => window.__draw(f), f); await p.locator('#c').screenshot(path.endsWith('.png') ? { path, type: 'png' } : { path, type: 'jpeg', quality: 90 }); console.log(path); };
  if (opt('frame', '')) await shot(opt('frame'), opt('file', '/tmp/bb/dbg.png'));
  else {
    for (const f of FRAMES) if (!only.length || only.includes(f)) await shot(f, join(OUT, f + '.jpg'));
    if (!only.length || only.includes('sheet')){
      const imgs = {}; for (const f of FRAMES){ const fp = join(OUT, f + '.jpg'); if (existsSync(fp)) imgs[f] = 'data:image/jpeg;base64,' + readFileSync(fp).toString('base64'); }
      await p.evaluate(async (imgs) => { const im = {}; for (const [k, v] of Object.entries(imgs)){ const i = new Image(); i.src = v; await i.decode(); im[k] = i; } await window.__draw('sheet', im); }, imgs);
      const path = join(OUT, 'sheet.jpg'); await p.locator('#c').screenshot({ path, type: 'jpeg', quality: 90 }); console.log(path);
    }
  }
} finally { await b.close(); server.close(); if (errs.length) console.error(errs.join('\n')); }
