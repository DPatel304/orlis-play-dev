/* A webm of the whole 2-minute Tiny Dash round played by the playtest rig's bodies (a grown-up and a child: line-up 2m), through the real app (the shell, the 3-2-1, the HUD, the move cards), 1280 x 720, 30 a second.
   The page's clock is virtual (moved by hand, two 60 Hz frames per picture), so the round is exactly as long as it is and every picture is drawn properly, whatever the machine's speed.
     cd app && npx vite --port 5191 --strictPort &   then   node tools/tiny-dash-video.mjs [--out file.webm] [--lineup 2m] [--seed 1]
   Needs ffmpeg. About 10 minutes. */
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(opt('out', '/tmp/claude-0/-home-user/3663e17c-9ca3-50bf-aa50-d8ae32923e81/scratchpad/tiny-dash-playroom-round.webm'));
mkdirSync(dirname(OUT), { recursive: true });
const VIRTUAL = () => {
  let now = 1000, id = 1; const timers = new Map(); let rafs = [];
  let a = 1; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  performance.now = () => now; Date.now = () => 1.7e12 + now;
  window.setTimeout = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(0, +ms || 0), r, every: 0 }); return i; };
  window.setInterval = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(1, +ms || 0), r, every: Math.max(1, +ms || 0) }); return i; };
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
  window.requestAnimationFrame = (cb) => { const i = id++; rafs.push([i, cb]); return i; };
  window.cancelAnimationFrame = (i) => { rafs = rafs.filter(r => r[0] !== i); };
  window.__pump = (frames = 1) => {
    for (let f = 0; f < frames; f++){
      now += 1000 / 60;
      for (;;){ let best = null, bi = 0; for (const [i, t] of timers) if (t.at <= now && (!best || t.at < best.at || (t.at === best.at && i < bi))){ best = t; bi = i; } if (!best) break; if (best.every) best.at += best.every; else timers.delete(bi); try { best.fn(...best.r); } catch (e) { console.error(e); } }
      const run = rafs; rafs = []; for (const [, cb] of run){ try { cb(now); } catch (e) { console.error(e); } }
    }
  };
};
const b = await launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
await p.addInitScript(`(${VIRTUAL})()`);
await p.goto(URL + '?game=tiny-dash&fx=0&splash=0');
const pump = (n) => p.evaluate((n) => window.__pump(n), n);
for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
const started = p.evaluate(({ lineup, seed }) => window.__ptm.start({ lineup, seed, id: 'tiny-dash' }), { lineup: opt('lineup', '2m'), seed: +opt('seed', 1) });
for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
console.log('started', JSON.stringify(await started));
const dir = mkdtempSync(join(tmpdir(), 'td-vid-'));
let n = 0;
for (;;){
  const mode = await p.evaluate(() => window.__mode());
  if (mode !== 'play' && mode !== 'outro' && n > 100) break;
  await pump(2);
  await p.screenshot({ path: join(dir, 'f' + String(n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 82 });
  n++; if (n % 300 === 0) console.log('frames', n, 'mode', mode);
  if (n > 30 * 140) break;
}
await b.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(dir, 'f%05d.jpg'), '-c:v', 'libvpx-vp9', '-b:v', '450k', '-maxrate', '520k', '-bufsize', '1M', '-crf', '34', '-deadline', 'good', '-cpu-used', '2', '-pix_fmt', 'yuv420p', '-an', OUT], { stdio: 'inherit' });
rmSync(dir, { recursive: true, force: true });
console.log('wrote', OUT, n, 'frames');
