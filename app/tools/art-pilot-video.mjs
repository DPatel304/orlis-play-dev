/* The AI art pilot's video (2026-12-10): Apple Catch and Leaf Pile, each played the same way twice (the playtest rig's bodies, the same
   seed, the page's clock moved by hand), first in today's code art (?art=code), then in the pilot's AI art (?art=ai), captioned.
     cd app && npx vite --port 5191 --strictPort &   then   node tools/art-pilot-video.mjs [--out file.mp4] [--secs 14]
   Needs ffmpeg. */
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', join(tmpdir(), 'art-pilot.mp4'))), SECS = +opt('secs', 14);
mkdirSync(dirname(OUT), { recursive: true });
/* which stretch of each round to show: the moments with the most of the pilot's pieces on screen */
const GAMES = [
  { id: 'apple-catch', name: 'Apple Catch', from: 16 },
  { id: 'leaf-pile', name: 'Leaf Pile', from: 30 },
];
const VIRTUAL = () => {
  let now = 1000, id = 1; const timers = new Map(); let rafs = [];
  let a = 1; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  performance.now = () => now; Date.now = () => 1.7e12 + now;
  window.setTimeout = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(0, +ms || 0), r, every: 0 }); return i; };
  window.setInterval = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(1, +ms || 0), r, every: Math.max(1, +ms || 0) }); return i; };
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
  window.requestAnimationFrame = (cb) => { const i = id++; rafs.push([i, cb]); return i; };
  window.cancelAnimationFrame = (i) => { rafs = rafs.filter(r => r[0] !== i); };
  window.__now = () => now;
  window.__pump = (frames = 1) => {
    for (let f = 0; f < frames; f++){
      now += 1000 / 60;
      for (;;){ let best = null, bi = 0; for (const [i, t] of timers) if (t.at <= now && (!best || t.at < best.at || (t.at === best.at && i < bi))){ best = t; bi = i; } if (!best) break; if (best.every) best.at += best.every; else timers.delete(bi); try { best.fn(...best.r); } catch (e) { console.error(e); } }
      const run = rafs; rafs = []; for (const [, cb] of run){ try { cb(now); } catch (e) { console.error(e); } }
    }
  };
};

async function clip(b, g, art, dir){
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
  await p.addInitScript(`(${VIRTUAL})()`);
  await p.goto(URL + `?fx=0&splash=0&art=${art}`);      /* (the rig's start() opens the game itself) */
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  await p.waitForTimeout(1500);                                           /* (the pictures decode on the real clock) */
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate(({ id }) => window.__ptm.start({ lineup: '2m', seed: 1, id }), { id: g.id });
  for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
  /* into the round: wait for play, then run on to the stretch we show, without pictures */
  for (let i = 0; i < 2000 && (await p.evaluate(() => window.__mode())) !== 'play'; i++) await pump(6);
  const t0 = await p.evaluate(() => window.__now());
  while ((await p.evaluate(() => window.__now())) - t0 < g.from * 1000) await pump(30);
  for (let n = 0; n < SECS * 30; n++){
    await pump(2);
    await p.screenshot({ path: join(dir, 'f' + String(n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 88 });
  }
  await p.close();
}

const b = await launch();
const work = mkdtempSync(join(tmpdir(), 'art-pilot-'));
const parts = [];
const FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
for (const g of GAMES) for (const [art, label] of [['code', "today's art (drawn in code)"], ['ai', 'AI art pilot']]){
  const dir = join(work, `${g.id}-${art}`); mkdirSync(dir);
  console.log('recording', g.id, art); await clip(b, g, art, dir);
  const out = join(work, `${g.id}-${art}.mp4`);
  const text = `${g.name}: ${label}`.replace(/'/g, '’').replace(/:/g, '\\:');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(dir, 'f%05d.jpg'),
    '-vf', `drawbox=x=0:y=ih-64:w=iw:h=64:color=black@0.55:t=fill,drawtext=fontfile=${FONT}:text='${text}':fontcolor=white:fontsize=30:x=(w-tw)/2:y=h-48`,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-pix_fmt', 'yuv420p', out], { stdio: 'inherit' });
  parts.push(out);
}
await b.close();
writeFileSync(join(work, 'list.txt'), parts.map(p => `file '${p}'`).join('\n'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(work, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
rmSync(work, { recursive: true, force: true });
console.log('wrote', OUT);
