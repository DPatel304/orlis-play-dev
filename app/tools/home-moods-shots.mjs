/* Stills and a short video of the REAL app's mood rows and All games page (decision 0098), to ../docs/home/moods-real/:
     node tools/home-moods-shots.mjs
   m1-home-play.jpg (Play focused, the All games tile last), m2-home-get-moving.jpg (a Get moving tile focused), m3-home-made-by-us.jpg (an open slot in Made by us), m4-all-games-top.jpg (the All games page,
   the first tile focused: its heading clear), m5-all-games-wind-down.jpg (a tile in Wind down), m6-home-first-tile.jpg (the first tile of a row focused, its title clear), all-games.mp4 (no audio; needs ffmpeg).
   It also MEASURES, in the real layout, that a lit first tile's ring stays below its row's title (every Home row) and its section's heading (every All games section), and exits 1 if not.
   Starts vite on port 6199 itself and stops it afterwards. A signed-in family is faked in the page's storage. */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { launch as browser } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), docs = resolve(app, '../docs');
const PORT = 6199, base = `http://127.0.0.1:${PORT}/`;
const outDir = resolve(docs, 'home/moods-real'); mkdirSync(outDir, { recursive: true });
const profiles = [{ id: 'p1', accountId: 'a', name: 'Mum' }, { id: 'p2', accountId: 'a', name: 'Leo' }];
const family = (current) => ({ server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles, current });
const MADE = [{ id: 'local-1', name: 'Apple Catch Party', makerId: 'p2', picks: { things: [{ id: 'apple', job: 'collect' }], where: 'meadow' }, pending: true }];
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700 };

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
let bad = 0;
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(base)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await browser();
  const errs = [];
  async function page(current, made, record = null){
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, ...(record ? { recordVideo: { dir: record, size: { width: 1280, height: 720 } } } : {}) });
    await ctx.addInitScript(({ fam, played, made }) => { try {
      localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1');
      localStorage.setItem('orlis.played', JSON.stringify(played)); if (made) localStorage.setItem('orlis.creations:h', JSON.stringify(made));
    } catch (e) {} }, { fam: family(current), played: PLAYED, made });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto(base + '?debug');
    await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(2500);
    return { p, ctx };
  }
  const shot = (p, n) => p.screenshot({ path: resolve(outDir, n), type: 'jpeg', quality: 90 });
  const focus = async (p, row, col) => { await p.evaluate(([r, c]) => window.__scene().focusAt({ row: r, col: c }, { remote: true }), [row, col]); await p.waitForTimeout(1500); };
  const rowIdx = (p, id) => p.evaluate((i) => window.__scene().rows.findIndex(r => r.id === i), id);

  let { p, ctx } = await page('p1', MADE);
  console.log(JSON.stringify(await p.evaluate(() => window.__scene().rows.map(r => [r.title, r.items.map(i => i.g ? i.g.id : i.kind)]))));
  await shot(p, 'm1-home-play.jpg');
  const move = await rowIdx(p, 'move'); await focus(p, move, 1); await shot(p, 'm2-home-get-moving.jpg');
  const made = await rowIdx(p, 'made');
  const slotCol = await p.evaluate(() => window.__scene().rows.find(r => r.id === 'made').items.findIndex(i => i.kind === 'slot'));
  await focus(p, made, slotCol); await shot(p, 'm3-home-made-by-us.jpg');
  /* m6 and the measure: the first tile of each row, lit; its ring against its row's title */
  const nrows = await p.evaluate(() => window.__scene().rows.length);
  for (let r = 0; r < nrows; r++){
    await focus(p, r, 0);
    const m = await p.evaluate((r) => {
      const s = window.__scene(), t = s.items.find(x => x.row === r && x.col === 0), u = innerHeight / 100;
      const sec = t.sec, lab = sec.querySelector('.hlab'), rg = document.createRange(); rg.selectNodeContents(lab);
      const words = rg.getBoundingClientRect(), tile = t.el.getBoundingClientRect();
      return { title: lab.textContent, textBottom: words.bottom, ringTop: tile.top - 1.25 * u, ring: (tile.top - 1.25 * u - words.bottom) / u };
    }, r);
    const ok = m.ringTop >= m.textBottom;
    if (!ok) bad++;
    console.log(`row ${r} "${m.title}": ring top is ${m.ring.toFixed(2)} units under the words`, ok ? 'ok' : 'COVERED');
    if (r === await rowIdx(p, 'team')) await shot(p, 'm6-home-first-tile.jpg');
  }
  await ctx.close();

  /* the All games page */
  ({ p, ctx } = await page('p1', MADE));
  await p.evaluate(() => window.__go.toAll());
  await p.waitForFunction(() => document.querySelector('.screen.allgames .htile'), null, { timeout: 30000 });
  await p.waitForTimeout(2500);
  console.log(JSON.stringify(await p.evaluate(() => window.__scene().sections.map(s => [s.title, s.items.map(i => i.g.id)]))));
  await shot(p, 'm4-all-games-top.jpg');
  const nsec = await p.evaluate(() => window.__scene().sections.length);
  for (let k = 0; k < nsec; k++){
    await p.evaluate((k) => window.__scene().focusAt({ sec: k, idx: 0 }, { remote: true }), k);
    await p.waitForTimeout(900);
    const m = await p.evaluate((k) => {
      const s = window.__scene(), t = s.items.find(x => x.sec === k && x.idx === 0), u = innerHeight / 100;
      const h2 = t.secEl.querySelector('h2'), rg = document.createRange(); rg.selectNodeContents(h2);
      const words = rg.getBoundingClientRect(), tile = t.el.getBoundingClientRect();
      return { title: h2.textContent, ring: (tile.top - 1.2 * u - words.bottom) / u, headTop: words.top, headBottom: words.bottom, vh: innerHeight };
    }, k);
    const ok = m.ring >= 0;
    if (!ok) bad++;
    console.log(`section ${k} "${m.title}": ring top is ${m.ring.toFixed(2)} units under the heading`, ok ? 'ok' : 'COVERED');
  }
  const calm = await p.evaluate(() => window.__scene().sections.findIndex(s => s.id === 'calm'));
  await p.evaluate((k) => window.__scene().focusAt({ sec: k, idx: 1 }, { remote: true }), calm);
  await p.waitForTimeout(1200); await shot(p, 'm5-all-games-wind-down.jpg');
  await ctx.close();

  /* the video: the page opened from Home, focus along the first line, down through the sections, a mood button, back (real time, no audio) */
  const rec = mkdtempSync(join(tmpdir(), 'moods-vid-'));
  ({ p, ctx } = await page('p1', MADE, rec));
  const step = async (code, wait = 450) => { await p.evaluate((c) => window.dispatchEvent(new KeyboardEvent('keydown', { key: c, bubbles: true })), code); await p.waitForTimeout(wait); };
  await focus(p, 0, await p.evaluate(() => window.__scene().rows[0].items.length - 1));
  await p.waitForTimeout(600); await step('Enter', 1500);
  for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown']) await step(k);
  await step('ArrowUp'); await step('ArrowUp'); await step('ArrowUp'); await step('ArrowUp'); await step('ArrowUp', 600); await step('ArrowRight'); await step('ArrowRight'); await step('ArrowRight'); await step('Enter', 1000);
  await step('ArrowDown', 500); await step('Escape', 1500);
  const vid = await p.video().path();
  await ctx.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '7.5', '-i', vid, '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-movflags', '+faststart', resolve(outDir, 'all-games.mp4')]);
  rmSync(rec, { recursive: true, force: true });
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors', bad ? `${bad} COVERED` : 'every first tile clear of its title');
  if (bad) process.exitCode = 1;
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
