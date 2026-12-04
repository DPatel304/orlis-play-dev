/* Renders the side-on character stills of Ninja Course (docs/ninja-course/side/) from tools/ninja-course-side.html:
     node tools/ninja-course-side.mjs [--out ../docs/ninja-course/side] [--quality 90] [--only s1,s3] [--video]
   Needs no dev server: it serves the app folder with a tiny static server of its own (no dependencies, no network). Playwright is found through
   PLAYWRIGHT_PATH or /opt/node-tools/node_modules/playwright. --video also makes run.mp4 (needs ffmpeg).
   For looking while you work: --frame dbg --query "poses=run&p=0.1" --file some.png */
import http from 'node:http';
import { createRequire } from 'node:module';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const dir = resolve(process.cwd(), opt('out', resolve(app, '../docs/ninja-course/side'))), q0 = +opt('quality', 90), only = opt('only', '').split(',').filter(Boolean);
const NAMES = { s1: 's1-poses.jpg', s2: 's2-run-cycle.jpg', s3: 's3-in-course.jpg', s4: 's4-four-lanes.jpg', s5: 's5-front-vs-side.jpg', s6: 's6-sequences.jpg', s7: 's7-before-after.jpg' };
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
  const open = async (qs) => { await p.goto(`http://127.0.0.1:${PORT}/tools/ninja-course-side.html?${qs}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 }); };
  if (opt('frame', '')){
    await open('frame=' + opt('frame') + '&' + opt('query', ''));
    const file = opt('file', '/tmp/dbg.png');
    await p.locator('#c').screenshot({ path: file, type: file.endsWith('.jpg') ? 'jpeg' : 'png' });
  } else {
    for (const [f, name] of Object.entries(NAMES)){
      if (only.length && !only.includes(f)) continue;
      await open('frame=' + f);
      const out = resolve(dir, name);
      await p.locator('#c').screenshot({ path: out, type: 'jpeg', quality: q0 });
      console.log(out, Math.round(statSync(out).size / 1024) + ' KB');
    }
    if (argv.includes('--video')){
      await open('frame=video');
      const fps = 25, secs = await p.evaluate(() => window.__secs), n = Math.round(fps * secs), tmp = resolve(dir, '.frames');
      mkdirSync(tmp, { recursive: true });
      for (let i = 0; i < n; i++){
        await p.evaluate((t) => window.__frame(t), i / fps);
        await p.locator('#c').screenshot({ path: join(tmp, 'f' + String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 });
      }
      const mp4 = resolve(dir, 'run.mp4');
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(tmp, 'f%04d.jpg'), '-vf', 'scale=1280:720', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27',
        '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4]);
      rmSync(tmp, { recursive: true, force: true });
      console.log(mp4, Math.round(statSync(mp4).size / 1024) + ' KB', secs + ' s');
    }
  }
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { server.close(); }
