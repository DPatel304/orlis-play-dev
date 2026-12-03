/* Stills and a short video of the REAL app's pop-out Home and square All games page (decision 0100), to ../docs/home/pop-real/:
     node tools/home-pop-shots.mjs
   q1-pop-party.jpg, q2-rocket-race.jpg, q3-keep-it-up.jpg, q4-sky-painter.jpg, q5-pterry.jpg, q6-leaf-pile.jpg (the Play row, that game focused, its pop-out out), q7-new-for-you.jpg (the second row focused,
   its small title), q8-all-games.jpg (the All games page), focus.mp4 (focus moving along the Play row; no audio; needs ffmpeg).
   It also MEASURES, in the real layout: that a lit first tile's ring stays below its row's title, that the tiles are square, that six fit across, and that no pop-out piece reaches the name at the top left;
   and exits 1 if not. Starts vite on port 6199 itself and stops it afterwards. A signed-in family is faked in the page's storage. */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { launch as browser } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), docs = resolve(app, '../docs');
const PORT = Number(process.env.POP_PORT || 6199), base = `http://127.0.0.1:${PORT}/`;
const outDir = resolve(docs, 'home/pop-real'); mkdirSync(outDir, { recursive: true });
const profiles = [{ id: 'p1', accountId: 'a', name: 'Mum' }, { id: 'p2', accountId: 'a', name: 'Leo' }];
const family = (current) => ({ server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles, current });
/* the Play row in the order of the stills: Pop Party, Rocket Race, Keep It Up, Leaf Pile, Sky Painter, Pterry Flight (the latest played first) */
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700, 'sky-painter': 600, 'ptero-flight': 500 };
const W = Number(process.env.POP_W || 1920), H = Number(process.env.POP_H || 1080);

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
  async function page(record = null){
    const ctx = await b.newContext({ viewport: { width: W, height: H }, ...(record ? { recordVideo: { dir: record, size: { width: 1280, height: 720 } } } : {}) });
    await ctx.addInitScript(({ fam, played }) => { try {
      localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1');
      localStorage.setItem('orlis.played', JSON.stringify(played));
    } catch (e) {} }, { fam: family('p1'), played: PLAYED });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto(base + '?debug');
    await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForFunction(() => [...document.querySelectorAll('.screen.home .htile.game')].slice(0, 6).every(t => t.classList.contains('covered')), null, { timeout: 90000 });
    await p.waitForTimeout(1500);
    return { p, ctx };
  }
  const shot = (p, n) => p.screenshot({ path: resolve(outDir, n), type: 'jpeg', quality: 90 });
  const focus = async (p, row, col, wait = 1400) => { await p.evaluate(([r, c]) => window.__scene().focusAt({ row: r, col: c }, { remote: true }), [row, col]); await p.waitForTimeout(wait); };

  let { p, ctx } = await page();
  console.log(JSON.stringify(await p.evaluate(() => window.__scene().rows.map(r => [r.title, r.items.map(i => i.g ? i.g.id : i.kind)]))));
  const col = (id) => p.evaluate((id) => window.__scene().rows[0].items.findIndex(i => i.g && i.g.id === id), id);
  const STILLS = [['pop-party', 'q1-pop-party.jpg'], ['rocket-race', 'q2-rocket-race.jpg'], ['keep-it-up', 'q3-keep-it-up.jpg'], ['sky-painter', 'q4-sky-painter.jpg'], ['ptero-flight', 'q5-pterry.jpg'], ['leaf-pile', 'q6-leaf-pile.jpg']];
  for (const [id, file] of STILLS){
    const c = await col(id);
    if (c < 0){ console.log('MISSING in Play:', id); bad++; continue; }
    await focus(p, 0, c); await shot(p, file);
    const m = await p.evaluate(() => {
      const t = window.__scene().items.find(x => x.el.classList.contains('on')), r = t.el.getBoundingClientRect(), u = innerHeight / 100;
      const name = document.querySelector('.hhead').getBoundingClientRect();
      const pieces = [...t.el.querySelectorAll('.popl .pp')].map(e => e.getBoundingClientRect());
      const top = Math.min(r.top, ...pieces.map(x => x.top));
      return { w: r.width / u, h: r.height / u, px: r.width, pieces: pieces.length, topUnits: top / u, nameBottom: name.bottom / u, tileTop: r.top / u, popTop: pieces.length ? Math.min(...pieces.map(x => x.top)) / u : null };
    });
    const clear = m.popTop == null || m.popTop > m.nameBottom + 1;
    console.log(id, JSON.stringify(m), clear ? 'ok' : 'REACHES THE NAME');
    if (!clear) bad++;
  }
  /* square, and six across */
  const sq = await p.evaluate(() => { const ts = window.__scene().items.filter(x => x.row === 0).map(x => x.el); const u = innerHeight / 100; const r = ts.map(t => ({ w: t.offsetWidth, h: t.offsetHeight, right: t.getBoundingClientRect().right })); return { squares: r.every(x => x.w === x.h), six: r.slice(0, 6).every(x => x.right <= innerWidth), n: r.length, w: r[0].w, u }; });
  console.log('tiles', JSON.stringify(sq)); if (!sq.squares || !sq.six) bad++;
  /* the first tile of every row that has a title, lit: its ring against the title */
  const nrows = await p.evaluate(() => window.__scene().rows.length);
  for (let r = 1; r < nrows; r++){
    await focus(p, r, 0, 900);
    const m = await p.evaluate((r) => {
      const s = window.__scene(), t = s.items.find(x => x.row === r && x.col === 0), u = innerHeight / 100;
      const lab = t.sec.querySelector('.hlab'), rg = document.createRange(); rg.selectNodeContents(lab);
      const words = rg.getBoundingClientRect(), tile = t.el.getBoundingClientRect();
      return { title: lab.textContent, ring: (tile.top - 0.46 * u - words.bottom) / u };
    }, r);
    const ok = m.ring >= 0; if (!ok) bad++;
    console.log(`row ${r} "${m.title}": ring top is ${m.ring.toFixed(2)} units under the words`, ok ? 'ok' : 'COVERED');
    if (r === 1) await shot(p, 'q7-new-for-you.jpg');
  }
  console.log('Play row has a title:', await p.evaluate(() => !!window.__scene().items.find(x => x.row === 0).sec.querySelector('.hlab')));
  await ctx.close();

  /* the All games page */
  ({ p, ctx } = await page());
  await p.evaluate(() => window.__go.toAll());
  await p.waitForFunction(() => document.querySelector('.screen.allgames .htile'), null, { timeout: 30000 });
  await p.waitForFunction(() => [...document.querySelectorAll('.screen.allgames .htile')].slice(0, 7).every(t => t.classList.contains('covered')), null, { timeout: 90000 });
  await p.waitForTimeout(1500);
  await shot(p, 'q8-all-games.jpg');
  await ctx.close();

  /* the video: focus moving along the Play row (real time, no audio) */
  const rec = mkdtempSync(join(tmpdir(), 'pop-vid-'));
  ({ p, ctx } = await page(rec));
  const step = async (code, wait = 700) => { await p.evaluate((c) => window.dispatchEvent(new KeyboardEvent('keydown', { key: c, bubbles: true })), code); await p.waitForTimeout(wait); };
  await p.waitForTimeout(1200);
  for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft']) await step(k);
  await p.waitForTimeout(600);
  const vid = await p.video().path();
  await ctx.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '2', '-i', vid, '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-movflags', '+faststart', resolve(outDir, 'focus.mp4')]);
  rmSync(rec, { recursive: true, force: true });
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors', bad ? `${bad} PROBLEMS` : 'all measures ok');
  if (bad) process.exitCode = 1;
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
