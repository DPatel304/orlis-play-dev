/* Stills of the REAL app's calmer Home (decision 0097), to ../docs/home/calm-real/:
     node tools/home-calm-shots.mjs
   h1-home.jpg (Play focused, New for you peeking), h2-new-for-you.jpg, h3-create.jpg (an open slot focused, one made game), h4-kid.jpg (a child: no Create row),
   h6-zoom.jpg (the tile zoom started from a tile in New for you, at its final size). No h5: Home has no hand cursor (0049).
   Starts vite on port 6197 itself and stops it afterwards. A signed-in family is faked in the page's storage. */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { launch as browser } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), docs = resolve(app, '../docs');
const PORT = 6197, base = `http://127.0.0.1:${PORT}/`;
const outDir = resolve(docs, 'home/calm-real'); mkdirSync(outDir, { recursive: true });
const profiles = [{ id: 'p1', accountId: 'a', name: 'Mum' }, { id: 'p2', accountId: 'a', name: 'Leo' }];
const family = (current) => ({ server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles, current });
const MADE = [{ id: 'local-1', name: 'Apple Catch Party', makerId: 'p2', picks: { things: [{ id: 'apple', job: 'collect' }], where: 'meadow' }, pending: true }];
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700 };

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(base)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await browser();
  const errs = [];
  async function page(current, made){
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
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

  let { p, ctx } = await page('p1', MADE);
  console.log(JSON.stringify(await p.evaluate(() => window.__scene().rows.map(r => [r.title, r.items.map(i => i.g ? i.g.id : i.kind)]))));
  await shot(p, 'h1-home.jpg');
  await focus(p, 1, 0); await shot(p, 'h2-new-for-you.jpg');
  const slotCol = await p.evaluate(() => window.__scene().rows[2].items.findIndex(i => i.kind === 'slot'));
  await focus(p, 2, slotCol); await shot(p, 'h3-create.jpg');
  await ctx.close();
  /* the tile zoom from New for you: the picture growing out of that very tile, at its final place */
  ({ p, ctx } = await page('p1', MADE));
  await focus(p, 1, 0);
  const rect = await p.evaluate(() => { const s = window.__scene(), t = s.items.find(x => x.row === 1 && x.col === 0); const r = t.el.getBoundingClientRect(); t.el.dispatchEvent(new CustomEvent('pick')); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  console.log('tile at pick', JSON.stringify(rect));
  await p.waitForTimeout(250); await shot(p, 'h6-zoom.jpg');
  await ctx.close();
  ({ p, ctx } = await page('p2', MADE));
  await shot(p, 'h4-kid.jpg');
  console.log(JSON.stringify(await p.evaluate(() => window.__scene().rows.map(r => r.title))));
  await ctx.close();
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
