/* Renders the look stills of Ninja Course (backyard look) from tools/ninja-course-mock.html to ../docs/ninja-course/:
     node tools/ninja-course-mock.mjs [--out ../docs/ninja-course] [--quality 88] [--only n1,n3]
   n1-course.jpg, n2-four-lanes.jpg, n3-wall.jpg (1920 x 1080). A mock-up only: no game logic.
   Needs no dev server: it serves the app folder with a tiny static server of its own (no dependencies, no network).
   Playwright is found through PLAYWRIGHT_PATH or /opt/node-tools/node_modules/playwright. */
import http from 'node:http';
import { createRequire } from 'node:module';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const dir = resolve(process.cwd(), opt('out', resolve(app, '../docs/ninja-course'))), q0 = +opt('quality', 88), only = opt('only', '').split(',').filter(Boolean);
const FRAMES = [['n1', 'n1-course.jpg'], ['n2', 'n2-four-lanes.jpg'], ['n3', 'n3-wall.jpg']].filter(([f]) => !only.length || only.includes(f));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');

const server = http.createServer((req, res) => {
  const p = join(app, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(app) || !existsSync(p) || !statSync(p).isFile()){ res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;
try {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  mkdirSync(dir, { recursive: true });
  for (const [f, name] of FRAMES){
    await p.goto(`http://127.0.0.1:${PORT}/tools/ninja-course-mock.html?frame=${f}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    const out = resolve(dir, name);
    await p.locator('#c').screenshot({ path: out, type: 'jpeg', quality: q0 });
    console.log(out, Math.round(statSync(out).size / 1024) + ' KB');
  }
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { server.close(); }
