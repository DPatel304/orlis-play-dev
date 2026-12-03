/* MOCK-UP (no app code changed): the real Home with bigger tiles, by injected CSS only.
     cd app && node ../docs/home/big-tiles-mock/render.mjs
   Writes a-2x-*.jpg, b-1-5x-*.jpg, today-vs-2x.jpg next to this file. Starts vite on 6198 and stops it. Needs app/node_modules.
   The tiles are scaled with CSS `zoom` on .hrow, so the covers, names, pills and the ring are redrawn at the big size (crisp; the cover art is 960x600, a 2x tile is ~527 px wide). */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch as browser } from '../../../app/tools/draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '../../../app');
const PORT = 6198, base = `http://127.0.0.1:${PORT}/`;
const profiles = [{ id: 'p1', accountId: 'a', name: 'Mum' }, { id: 'p2', accountId: 'a', name: 'Leo' }];
const family = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles, current: 'p1' };
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700 };

/* units: 1u = 10.8 px at 1920x1080. Today: tile 24.4u x 15.25u, focused row label at 52.4u, hero bottom 51.5u, h1 11.5u, blurb 4.4u. */
const VARIANTS = {
  a: { name: 'a-2x', k: 2, labY: 38.5, peekY: 85, heroBottom: 66, h1: 8.2, blurb: 3.6 },
  b: { name: 'b-1-5x', k: 1.5, labY: 44, peekY: 84.5, heroBottom: 59.5, h1: 9.6, blurb: 3.9 },
};
const css = (v) => `
/* the focused row and the peeking one, placed by hand (the app's rowY is for today's size) */
.home:not(.discover) .hsec.cur{ top:calc(var(--u)*${v.labY}) !important; }
.home:not(.discover) .hsec.peeking{ top:calc(var(--u)*${v.peekY}) !important; }
.home:not(.discover) .hsec .hrow{ zoom:${v.k}; }            /* the 0.7 scale rule stays, so other rows are 0.7 x the new size */
.home:not(.discover) .hsec{ height:calc(var(--u)*${24.8 * v.k}); }
.hinfo{ bottom:calc(var(--u)*${v.heroBottom}) !important; width:calc(var(--u)*80) !important; }
.hhead{ font-size:calc(var(--u)*${v.h1}) !important; }
.hblurb{ font-size:calc(var(--u)*${v.blurb}) !important; margin-top:calc(var(--u)*1.2) !important; }
/* a taller label band, so the lifted, ringed tile does not cover the row's name (the lift and ring grow with the tile) */
.home:not(.discover) .hlab{ height:calc(var(--u)*${9 + 3.5 * (v.k - 1)}); }
.hmeta{ margin-top:calc(var(--u)*1.4) !important; }
`;

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(base)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await browser(), errs = [];
  async function page(){
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
    await ctx.addInitScript(({ fam, played }) => { try {
      localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1');
      localStorage.setItem('orlis.played', JSON.stringify(played));
    } catch (e) {} }, { fam: family, played: PLAYED });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.goto(base + '?debug');
    await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(2500);
    return { p, ctx };
  }
  const shot = (p, n) => p.screenshot({ path: resolve(here, n), type: 'jpeg', quality: 92 });
  /* the app's own slide() uses offsetLeft/offsetWidth, which CSS zoom makes unreliable: redo it from real rectangles (same rule: keep the tile and 0.3 of its width in view) */
  const slideTo = async (p, col, k = K) => {
    await p.evaluate(([c, zk]) => { const s = window.__scene(); s.focusAt({ row: 0, col: c }, { remote: true, quiet: true });
      const t = s.items.find(x => x.row === 0 && x.col === c), row = t.rowEl; row.style.transition = 'none'; row.style.transform = 'translateX(0)';
      const r = t.el.getBoundingClientRect(), over = r.right + r.width * 0.3 - 1920;
      row.style.transform = `translateX(${-Math.max(0, over) / zk}px)`; }, [col, k]);   /* (a translate on a zoomed element is multiplied by the zoom) */
    await p.waitForTimeout(900);
  };
  const info = {}; let K = 1;
  for (const key of ['a', 'b']){
    const v = VARIANTS[key]; K = v.k;
    const { p, ctx } = await page();
    await p.addStyleTag({ content: css(v) });
    await p.waitForTimeout(600);
    await slideTo(p, 0); await shot(p, v.name + '-play.jpg');
    const left0 = await p.evaluate(() => window.__scene().items.find(x => x.row === 0 && x.col === 1).el.getBoundingClientRect().left); console.log(key, 'col1 left', left0);
    const m = await p.evaluate(() => { const t = window.__scene().items.find(x => x.row === 0 && x.col === 1).el.getBoundingClientRect(); return { w: t.width, h: t.height }; });
    /* "two tiles right": the first column of 2 or more that makes the row slide */
    const tx = () => p.evaluate(() => window.__scene().items.find(x => x.row === 0 && x.col === 0).rowEl.style.transform);
    let col = 2; await slideTo(p, col);
    while (/\(0px\)|\(-0px\)/.test(await tx()) && col < 5){ col++; await slideTo(p, col); }
    const shown = await p.evaluate(() => window.__scene().items.filter(x => x.row === 0).map(x => { const r = x.el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)]; }));
    info[key] = { m, slidCol: col, tx: await tx(), shown };
    await shot(p, v.name + '-slid.jpg');
    await ctx.close();
  }
  /* today, for the side by side */
  const { p, ctx } = await page(); const today = await p.screenshot({ type: 'jpeg', quality: 92 }); await ctx.close();
  const a2 = readFileSync(resolve(here, 'a-2x-play.jpg')), uri = (buf) => 'data:image/jpeg;base64,' + buf.toString('base64');
  const sbs = await b.newContext({ viewport: { width: 1992, height: 620 } }), sp = await sbs.newPage();
  await sp.setContent(`<body style="margin:0;background:#181626;color:#fff;font:700 28px sans-serif;display:flex;gap:24px;padding:14px 24px"><div>Today (tile 263 x 164 px)<br><img style="width:960px;margin-top:12px" src="${uri(today)}"></div><div>A: 2x tiles (527 x 329 px)<br><img style="width:960px;margin-top:12px" src="${uri(a2)}"></div></body>`);
  await sp.screenshot({ path: resolve(here, 'today-vs-2x.jpg'), type: 'jpeg', quality: 92 });
  await b.close();
  console.log(JSON.stringify(info));
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
