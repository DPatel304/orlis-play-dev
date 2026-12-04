/* Stills of the 30 accessories (decisions 0106, 0107; the second library of 18): docs/gifts-built/more/. Capture only; nothing in the app changes.
     node tools/gifts-more-shots.mjs [--only m1,m2,m4,m5,sheet] [--out ../docs/gifts-built/more] [--scale 1]   (run from app/)
   m1 all 30 on Cubo in the four colours, labelled; m2 the 30 tags at real size and 2x; m4 four kids with four items each; m5 the four new face items on a sweep of faces (canvas pages: tools/gifts-more.html, served by a tiny static server of app/).
   m3 (the real Home gifts row with three of the new items) is made by tools/gifts-built-shots.mjs --only home-more. Playwright: PLAYWRIGHT_PATH or /opt/node-tools. */
import http from 'node:http';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), opt('out', resolve(repo, 'docs/gifts-built/more'))), only = opt('only', 'm1,m2,m4,m5').split(',').filter(Boolean), scale = +opt('scale', 1);
const NAMES = { m1: 'm1-all-30.jpg', m2: 'm2-tags.jpg', m4: 'm4-dressed.jpg', m5: 'm5-face-items.jpg', sheet: 'sheet.png' };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  const p = join(app, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(app) || !existsSync(p) || !statSync(p).isFile()){ res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port, errs = [];
const b = await chromium.launch({ args: ['--no-sandbox'] });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: scale });
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  for (const f of only){
    await p.goto(`http://127.0.0.1:${PORT}/tools/gifts-more.html?frame=${f}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    const path = join(OUT, NAMES[f]);
    await p.locator('#c').screenshot(path.endsWith('.png') ? { path, type: 'png' } : { path, type: 'jpeg', quality: 92 });
    console.log(path, Math.round(statSync(path).size / 1024) + ' KB');
  }
} finally { await b.close(); server.close(); }
console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
