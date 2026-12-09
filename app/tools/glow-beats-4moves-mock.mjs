/* Glow Beats mock-up stills (curvy road, four orb styles, shared orbs): MOCK ONLY, nothing in the game changes.
     cd app && node tools/glow-beats-4moves-mock.mjs [--only road-curve,orb-sheet] [--out /mnt/project-files/orlis/glow-beats/4moves/] [--quality 85]
   Serves app/ with a tiny static server (no dev server needed) and screenshots tools/glow-beats-4moves-mock.html?frame=<name> at 1920 x 1080. Playwright: PLAYWRIGHT_PATH or /opt/node-tools. */
import http from 'node:http';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = opt('out', '/tmp/glow-mock/'), Q = +opt('quality', 85), only = opt('only', '').split(',').filter(Boolean);
const FRAMES = ['spots-map', 'move-1-high', 'move-2-low', 'move-3-far-left', 'move-4-far-right', 'four-kids-shared', 'bonus-pad', 'hold-pad', 'hold-pad-strip', 'hold-fly-in', 'fly-in-move-3', 'fly-in-strip'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  const p = join(app, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(app) || !existsSync(p) || !statSync(p).isFile()){ res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port, b = await chromium.launch({ args: ['--no-sandbox'] }), errs = [];
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  for (const f of FRAMES){
    if (only.length && !only.includes(f)) continue;
    await p.goto(`http://127.0.0.1:${PORT}/tools/glow-beats-4moves-mock.html?frame=${f}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    const path = join(OUT, f + '.jpg'); await p.screenshot({ path, type: 'jpeg', quality: Q, clip: { x: 0, y: 0, width: 1920, height: f === 'hold-pad-strip' || f === 'fly-in-strip' ? 540 : 1080 } }); console.log(path, Math.round(statSync(path).size / 1024) + ' KB');
  }
} finally { await b.close(); server.close(); }
console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
