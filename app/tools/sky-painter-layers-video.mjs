/* A short clip of Sky Painter's three layers (0093): one cover, played by the playtest's scrubbing people (the same strokes as tools/sky-painter-shots.html's `play`), from the fresh
   cover through layer 1, layer 2, layer 3 and the picture coming alive; 30 fps, 1280 x 720, no audio, H.264.
     node tools/sky-painter-layers-video.mjs [--out ../docs/sky-painter/layers/layers.mp4] [--cover frost] [--pic castle] [--port 6197]
   Needs ffmpeg. Starts vite itself and stops it afterwards; the browser is draw-common.mjs's. */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), opt('out', resolve(app, '../docs/sky-painter/layers/layers.mp4'))), PORT = +opt('port', 6197), FPS = 30;
const dir = mkdtempSync(join(tmpdir(), 'sky-layers-'));
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore' });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/tools/sky-painter-shots.html?view=video&cover=${opt('cover', 'frost')}&pic=${opt('pic', 'castle')}`);
  await p.waitForFunction(() => typeof window.__advance === 'function', null, { timeout: 120000 });
  let n = 0, st = null, lastAlive = 0;
  for (; n < FPS * 60; n++){
    st = await p.evaluate(() => window.__advance(1));
    const jpg = await p.evaluate(() => document.getElementById('c').toDataURL('image/jpeg', 0.85));
    writeFileSync(join(dir, `f${String(n).padStart(5, '0')}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
    if (st.alive > 2.2) break;
    lastAlive = st.alive;
  }
  console.log('frames', n + 1, 'seconds', st.t.toFixed(1), 'layers gone at', JSON.stringify(st.gone));
  mkdirSync(dirname(OUT), { recursive: true });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, 'f%05d.jpg'), '-vf', 'scale=1280:720', '-c:v', 'libx264', '-crf', '26', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', OUT], { stdio: 'inherit' });
  await b.close();
  console.log(OUT, errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { vite.kill(); rmSync(dir, { recursive: true, force: true }); }
