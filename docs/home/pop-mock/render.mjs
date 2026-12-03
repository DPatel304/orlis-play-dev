/* MOCK-UP (no app code changed): the pop-out Home. pop.html imports the app's own modules (covers.js, icons.js, the kits) through vite and draws the new Home
   look; this script serves it, takes the stills and records focus.mp4 (frames shot one by one at 30 fps, so the timing is exact, then joined by ffmpeg).
     cd app && node ../docs/home/pop-mock/render.mjs        (needs app/node_modules and ffmpeg; no network)
   Writes p1..p5 .jpg and focus.mp4 next to this file. Starts vite on 6199, copies pop.html to app/pop-mock-tmp.html while it runs, and removes it. */
import { spawn, execFileSync } from 'node:child_process';
import { copyFileSync, rmSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch as browser } from '../../../app/tools/draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '../../../app');
const PORT = 6199, base = `http://127.0.0.1:${PORT}/`, tmpPage = resolve(app, 'pop-mock-tmp.html');
copyFileSync(resolve(here, 'pop.html'), tmpPage);
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(base)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await browser(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(base + 'pop-mock-tmp.html');
  await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  const jpg = (name, clip) => p.screenshot({ path: resolve(here, name), type: 'jpeg', quality: 92, ...(clip ? { clip } : {}) });
  const show = async (cfg) => { await p.evaluate((c) => window.show(c), cfg); await p.waitForTimeout(150); };

  /* p1..p3: the Play row, one game focused (square tiles, 290 x 290) */
  await show({ mode: 'sq', row: 0, focus: 0, t: 0.3 }); await jpg('p1-pop-party.jpg');
  await show({ mode: 'sq', row: 0, focus: 1, t: 0.3 }); await jpg('p2-rocket-race.jpg');
  await show({ mode: 'sq', row: 0, focus: 3, t: 0.3 }); await jpg('p3-leaf-pile.jpg');
  /* p5: the second row focused */
  await show({ mode: 'sq', row: 1, focus: 0, t: 0.3 }); await jpg('p5-new-for-you.jpg');

  /* p4: 1:1 and 4:5, the same row, cut to the row and stacked */
  const cut = { x: 0, y: 250, width: 1920, height: 640 }, parts = [];
  for (const mode of ['sq', 'pt']){ await show({ mode, row: 0, focus: 1, t: 0.3 }); parts.push(await p.screenshot({ type: 'jpeg', quality: 92, clip: mode === 'pt' ? { ...cut, y: 210 } : cut })); }
  const uri = (buf) => 'data:image/jpeg;base64,' + buf.toString('base64');
  const sp = await ctx.newPage();
  await sp.setViewport?.({ width: 1920, height: 1380 });
  await sp.setViewportSize({ width: 1920, height: 1380 });
  await sp.setContent(`<body style="margin:0;background:#181626;color:#fff;font:700 30px Outfit,sans-serif"><div style="padding:14px 24px">1:1 tiles, 290 x 290 px<br><img style="width:1872px;margin-top:8px;border-radius:12px" src="${uri(parts[0])}"></div><div style="padding:14px 24px">4:5 tiles, 280 x 350 px<br><img style="width:1872px;margin-top:8px;border-radius:12px" src="${uri(parts[1])}"></div></body>`);
  await sp.waitForTimeout(300);
  await sp.screenshot({ path: resolve(here, 'p4-square-vs-portrait.jpg'), type: 'jpeg', quality: 92 });

  /* focus.mp4: 5 s at 30 fps. Pop Party -> Rocket Race -> Keep It Up -> Leaf Pile, each move 0.3 s eased in and out */
  const frames = resolve(app, '../.pop-frames'); rmSync(frames, { recursive: true, force: true }); mkdirSync(frames);
  const MOVES = [[1.0, 0, 1], [2.3, 1, 2], [2.8, 2, 3]], FPS = 30, N = 5 * FPS, DUR = 0.3;
  for (let f = 0; f < N; f++){
    const t = f / FPS; let cfg = { mode: 'sq', row: 0, focus: 0, prev: null, p: 1, t };
    for (const [at, from, to] of MOVES) if (t >= at) cfg = { mode: 'sq', row: 0, focus: to, prev: from, p: clamp((t - at) / DUR), t };
    await p.evaluate((c) => window.show(c), cfg);
    await p.screenshot({ path: resolve(frames, `f${String(f).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 90 });
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', resolve(frames, 'f%03d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', '-an', resolve(here, 'focus.mp4')]);
  rmSync(frames, { recursive: true, force: true });
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } rmSync(tmpPage, { force: true }); }
function clamp(x){ return Math.max(0, Math.min(1, x)); }
