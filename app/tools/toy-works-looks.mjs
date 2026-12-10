/* Toy Works, more factory looks (mock-up only): writes 1920 x 1080 JPEGs into docs/strike-a-pose/factory-looks/ from tools/toy-works-mock.html.
   node tools/toy-works-mock.mjs [--only solo,four] [--out dir]   (run from app/). Playwright: PLAYWRIGHT_PATH or /opt/node-tools. */
import http from 'node:http';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), opt('out', resolve(repo, 'docs/strike-a-pose/factory-looks'))), only = opt('only', '').split(',').filter(Boolean);
const FRAMES = ['c:1','c:4','d:1','d:4','e:1','e:4','c:2','d:2','e:2','c2:1','c2:2','c2:4','c3:1','c3:2','c3:4','c4:2','c4:4'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  const p = join(app, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(app) || !existsSync(p) || !statSync(p).isFile()){ res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--no-sandbox'] }), errs = [];
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  for (const f of FRAMES.filter(f => !only.length || only.includes(f))){
    await p.goto(`http://127.0.0.1:${server.address().port}/tools/toy-works-looks.html?still=1&t=${opt('t', '2.6')}&look=${f.split(':')[0]}&lanes=${f.split(':')[1]}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    const path = join(OUT, `look-${f.replace(':', '-')}.jpg`); await p.locator('#c').screenshot({ path, type: 'jpeg', quality: 90 }); console.log(path, Math.round(statSync(path).size / 1024) + ' KB');
  }
} finally { await b.close(); server.close(); }
if (errs.length){ console.error(errs.join('\n')); process.exit(1); }
