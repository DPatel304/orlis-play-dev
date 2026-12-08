/* River friends mock-up sheet (MOCK ONLY, nothing in the game changes): four crocodile looks and three hippo looks from kit2d/river-friends.js.
     cd app && node tools/river-friends-sheet.mjs [--out /home/user/mock/]
   Serves app/ with a tiny static server and screenshots tools/river-friends-sheet.html. Writes river-friends-sheet.png (2400 x 1500) and one 600 x 450 png per look. */
import http from 'node:http';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { launch } from './draw-common.mjs';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), OUT = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : '/home/user/mock/';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  const p = join(app, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(app) || !existsSync(p) || !statSync(p).isFile()){ res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port, b = await launch(), errs = [];
try {
  const p = await b.newPage({ viewport: { width: 2400, height: 1500 } });
  p.on('pageerror', e => { errs.push(String(e)); console.log('PAGEERR', String(e)); }); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  for (const f of ['sheet', 'crocA', 'crocB', 'crocC', 'crocD', 'hippoA', 'hippoB', 'hippoC']){
    await p.goto(`http://127.0.0.1:${PORT}/tools/river-friends-sheet.html?frame=${f}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 15000 }).catch(() => console.log('timeout', errs));
    const path = join(OUT, f === 'sheet' ? 'river-friends-sheet.png' : f + '.png'); await p.locator('#c').screenshot({ path }); console.log(path);
  }
} finally { await b.close(); server.close(); }
console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
