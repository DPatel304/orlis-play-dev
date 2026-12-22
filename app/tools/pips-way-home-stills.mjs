/* Pip's Way Home stills from the real game (not the shell): writes JPEGs into docs/pips-way-home/stills/, one page load for them all.
   node tools/pips-way-home-stills.mjs [--shots ice@20,sea@8.4] [--n 1|2|4] [--seed 5] [--dpr 2] [--out dir]   (run from app/). Playwright: PLAYWRIGHT_PATH or /opt/node-tools. The shots go forward in the show.
   The game imports packages, so point BASE at a dev server (npx vite): BASE=http://127.0.0.1:5173/ node tools/pips-way-home-stills.mjs */
import http from 'node:http';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), opt('out', resolve(repo, 'docs/pips-way-home/stills')));
const SHOTS = opt('shots', 'ice@6,ice@20,sea@8.4,sea@19.5,snow@8.5,snow@18.4,night@14,night@20,igloos@11,igloos@20,home@6,home@13').split(','), N = opt('n', '4'), DPR = opt('dpr', '1'), SEED = opt('seed', '5');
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
  await p.goto(`${process.env.BASE || `http://127.0.0.1:${server.address().port}/`}tools/pips-way-home-stills.html?n=${N}&dpr=${DPR}&seed=${SEED}`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 }); await p.waitForTimeout(1500);   /* (the painted pictures come in) */
  for (const f of SHOTS){
    const [id, k] = f.split('@'), at = await p.evaluate(([a, b]) => window.__shot(a, b), [id, +k]), path = join(OUT, `${id}-${k}-${N}p.jpg`);
    await p.locator('#c').screenshot({ path, type: 'jpeg', quality: 90 }); console.log(path, Math.round(at.t) + ' s');
  }
} finally { await b.close(); server.close(); }
if (errs.length){ console.error(errs.join('\n')); process.exit(1); }
