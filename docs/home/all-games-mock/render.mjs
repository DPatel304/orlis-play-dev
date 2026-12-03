/* Mock-up of the "All games" page (owner, 2026-12-03). No app code is changed. Run from the repo:
     node docs/home/all-games-mock/render.mjs
   It starts the app's vite (port 6198), loads the real app at 1920x1080 (so its CSS, Outfit, covers.js, madeCover and palette are the real ones), and puts allgames.html's
   style, markup and module script on top. Writes g1-top.jpg, g2-scrolled.jpg, g3-no-chips.jpg and scroll.mp4 (30 frames a second, no audio; needs ffmpeg) next to this script. */
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch as browser } from '../../../app/tools/draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '../../../app');
const PORT = 6198, base = `http://127.0.0.1:${PORT}/`;
const out = (n) => resolve(here, n);
const FAMILY = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' },
  profiles: [{ id: 'p1', accountId: 'a', name: 'Sam' }], current: 'p1' };
const src = readFileSync(out('allgames.html'), 'utf8');
const css = src.match(/<style>([\s\S]*?)<\/style>/)[1], markup = src.match(/<body>([\s\S]*?)<script/)[1], js = src.match(/<script type="module">([\s\S]*?)<\/script>/)[1];

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(base)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await browser();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
  await ctx.addInitScript((fam) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.beta', '1'); } catch (e) {} }, FAMILY);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(base + '?debug');
  await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
  await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: css });
  await p.evaluate((m) => { for (const e of document.body.children) e.style.display = 'none'; document.body.insertAdjacentHTML('beforeend', m); }, markup);
  await p.addScriptTag({ type: 'module', content: js });
  await p.waitForFunction(() => window.__agReady, null, { timeout: 60000 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(1500);
  console.log('games shown:', await p.evaluate(() => window.__ag.games), 'tiles per section:', await p.evaluate(() => window.__ag.lines().join(',')));
  const shot = (n) => p.screenshot({ path: out(n), type: 'jpeg', quality: 90 });

  /* g1: the top, the first tile focused, with the chips */
  await p.evaluate(() => { window.__ag.setChips(true); window.__ag.still([0, 0]); });
  await p.waitForTimeout(400); await shot('g1-top.jpg');
  /* g2: scrolled to Wind down and Quick games, a tile focused in Wind down */
  await p.evaluate(() => window.__ag.still([3, 2]));
  await p.waitForTimeout(400); await shot('g2-scrolled.jpg');
  /* g3: as g1, no chip strip */
  await p.evaluate(() => { window.__ag.setChips(false); window.__ag.still([0, 0]); });
  await p.waitForTimeout(400); await shot('g3-no-chips.jpg');

  /* the video: focus moves along the first line, down through the sections, and the page scrolls smoothly after it */
  await p.evaluate(() => {
    window.__ag.setChips(true);
    window.__ag.video([[0, [0, 0]], [0.6, [0, 1]], [1.0, [0, 2]], [1.5, [0, 7]], [2.2, [1, 3]], [2.9, [2, 3]], [3.6, [3, 3]], [4.3, [4, 3]], [5.0, [5, 3]]], 30);
  });
  const dir = mkdtempSync(join(tmpdir(), 'allgames-')), FPS = 30, SECS = 6;
  for (let f = 0; f < FPS * SECS; f++){
    await p.evaluate((t) => window.__ag.frame(t), f / FPS);
    await p.screenshot({ path: join(dir, String(f).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 88 });
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%04d.jpg'), '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-movflags', '+faststart', out('scroll.mp4')]);
  rmSync(dir, { recursive: true, force: true });
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
