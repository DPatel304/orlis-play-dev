/* The weekly-gifts mock-up (decision 0106): stills only, nothing in the app changes. Writes 1920 x 1080 JPEGs into docs/gifts-mock/:
     g1-accessories   twelve accessories on Cubo (a 4 x 3 grid, the four band colours mixed)
     g2-home-presents the REAL Home, the first open of a new week: three wrapped presents on three covers
     g3-in-round      a real Pop Party round with a present floating in and a child's hand reaching
     g4-unwrap, g5-unwrap-2   the unwrap after the results (the burst, then Cubo posing)
     g6-wardrobe      Customise Cubo in the dark Home look
     g7-sheet         all of them small on one sheet
   node tools/gifts-mock.mjs [--only g1,g4] [--out ../docs/gifts-mock] [--quality 92] [--frame g1 --file /tmp/x.png]   (run from app/)
   g1, g4, g5, g6 and g7 are canvas drawings (tools/gifts-mock.html) served by a tiny static server of its own (no dev server needed). g2 and g3 load the real app (vite on
   port 6411 and a temp Orlis Server with a faked family, as docs/screens-mock/render.mjs does) and draw the presents over it. Playwright: PLAYWRIGHT_PATH or /opt/node-tools. */
import http from 'node:http';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), opt('out', resolve(repo, 'docs/gifts-mock'))), Q = +opt('quality', 92), only = opt('only', '').split(',').filter(Boolean);
const NAMES = { g1: 'g1-accessories.jpg', g2: 'g2-home-presents.jpg', g3: 'g3-in-round.jpg', g4: 'g4-unwrap.jpg', g5: 'g5-unwrap-2.jpg', g6: 'g6-wardrobe.jpg', g7: 'g7-sheet.jpg' };
const want = (f) => !only.length || only.includes(f);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
mkdirSync(OUT, { recursive: true });

const server = http.createServer((req, res) => {
  const p = join(app, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(app) || !existsSync(p) || !statSync(p).isFile()){ res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;
const b = await chromium.launch({ args: ['--no-sandbox'] });
const errs = [];
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const open = async (f) => { await p.goto(`http://127.0.0.1:${PORT}/tools/gifts-mock.html?frame=${f}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 }); };
  const shot = async (f, path) => { await open(f); await p.locator('#c').screenshot(path.endsWith('.png') ? { path, type: 'png' } : { path, type: 'jpeg', quality: Q }); console.log(path, Math.round(statSync(path).size / 1024) + ' KB'); };
  if (opt('frame', '')){ await shot(opt('frame'), opt('file', '/tmp/dbg.png')); }
  else {
    for (const f of ['g1', 'g4', 'g5', 'g6']) if (want(f)) await shot(f, join(OUT, NAMES[f]));
    /* g2 and g3: the real app (a separate module, loaded only when asked for) */
    if (want('g2') || want('g3')){
      const real = await import(pathToFileURL(join(here, 'gifts-mock-real.mjs')).href);
      await real.run({ out: OUT, quality: Q, names: NAMES, want, port: PORT });
    }
    /* the sheet: the six stills, small, on one page */
    if (want('g7')){
      await open('g7');
      const imgs = {};
      for (const k of ['g1', 'g2', 'g3', 'g4', 'g5', 'g6']){ const f = join(OUT, NAMES[k]); if (existsSync(f)) imgs[k] = 'data:image/jpeg;base64,' + readFileSync(f).toString('base64'); }
      await p.evaluate(async (imgs) => {
        const im = {}; for (const [k, v] of Object.entries(imgs)){ const i = new Image(); i.src = v; await i.decode(); im[k] = i; }
        await window.__draw('g7', im);
      }, imgs);
      const path = join(OUT, NAMES.g7); await p.locator('#c').screenshot({ path, type: 'jpeg', quality: Q }); console.log(path, Math.round(statSync(path).size / 1024) + ' KB');
    }
  }
} finally { await b.close(); server.close(); }
console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
