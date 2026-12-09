/* Lost Alien Ship look stills (mock-up only): writes 1920 x 1080 JPEGs into docs/treasure-trail/stills/ from tools/lost-alien-ship-mock.html.
   node tools/treasure-trail-stills.mjs [--shots a,b] [--move (the children do the trail's moves)] [--n 1|2|4] [--dpr 2] [--out dir]   (run from app/). Playwright: PLAYWRIGHT_PATH or /opt/node-tools. The game imports packages, so serve app/ with vite and give BASE=http://127.0.0.1:<port>/. */
import http from 'node:http';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), opt('out', resolve(repo, 'docs/treasure-trail/stills'))), only = opt('only', '').split(',').filter(Boolean);
const MOVE = argv.includes('--move');
const FRAMES = (opt('shots', '') || 'intro,fork-lean,fork-jump,fork-cove,picked,end-treasure@3,end-pudding@2.4,end-ducks@2.6,end-sneeze@2.1,retry').split(','), N = opt('n', '4'), DPR = opt('dpr', '1');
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
    await p.goto(`${process.env.BASE || `http://127.0.0.1:${server.address().port}/`}tools/treasure-trail-stills.html?shot=${f}&n=${N}&dpr=${DPR}${MOVE ? '&move=1' : ''}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    const path = join(OUT, `${f.replace("@", "-")}-${N}p${DPR === "1" ? "" : "-dpr" + DPR}.jpg`); await p.locator('#c').screenshot({ path, type: 'jpeg', quality: 90 }); console.log(path, Math.round(statSync(path).size / 1024) + ' KB');
  }
} finally { await b.close(); server.close(); }
if (errs.length){ console.error(errs.join('\n')); process.exit(1); }
