/* Stills of the three screens in the new Home look (decision 0102), from the REAL app with nothing injected: Discover, the Create landing, the pause card and "Still there?".
     node app/tools/screens-built-shots.mjs [discover,create,pause,compare]
   Writes 1920x1080 JPEGs into docs/screens-built/ (d1-discover, d2-discover-owner, c1-create, c2-create-with-games, p1-pause, p2-still-there) and, if the mock-up stills are there,
   side-by-side sheets (built on the left, the approved mock-up on the right). It uses the same world as the mock-up tool (docs/screens-mock/world.mjs: vite on port 6411, a temp Orlis Server
   with a faked family; the covers are the Store's stand-in gradients). No network, no new dependencies. */
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { launch } from './draw-common.mjs';
import { startWorld, appPage, VW, VH, BASE, repo } from '../../docs/screens-mock/world.mjs';
import { VIRTUAL } from '../../docs/screens-mock/virtual.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(repo, 'docs/screens-built'), MOCK = resolve(repo, 'docs/screens-mock');
mkdirSync(OUT, { recursive: true });
const want = (process.argv[2] || 'discover,create,pause,compare').split(',');
const shot = (p, n) => p.screenshot({ path: join(OUT, n), type: 'jpeg', quality: 90 });
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700, 'sky-painter': 600, 'ptero-flight': 500 };

async function discover(b, w){
  /* the owner sees the first row "Waiting for your OK"; the family does not */
  for (const [file, current] of [['d1-discover.jpg', 'Mia'], ['d2-discover-owner.jpg', 'Mum']]){
    const { ctx, p } = await appPage(b, w, { current, played: PLAYED });
    if (current === 'Mia') await p.evaluate(() => { window.__week.waiting = []; });      /* (the family's view: the owner's "Waiting for your OK" row is only the owner's) */
    await p.evaluate(() => window.__go.toStore());
    await p.waitForFunction(() => document.querySelector('.screen.home.disco .htile'), null, { timeout: 30000 });
    await p.waitForTimeout(4500);
    await shot(p, file);
    await ctx.close();
  }
}

async function create(b, w){
  for (const [file, games] of [['c1-create.jpg', false], ['c2-create-with-games.jpg', true]]){
    if (games){ await w.makeGame('Apple Bonanza', 'apple', 'beach'); await w.makeGame('Starry Bee Rally', 'bee', 'night'); }
    const { ctx, p } = await appPage(b, w, { current: 'Mia', played: PLAYED });
    await p.evaluate(() => window.__go.toCreate());
    await p.waitForTimeout(4500);
    await p.evaluate(() => { const o = document.getElementById('over'); if (o) o.style.display = 'none'; });      /* (the hand's glow orb: not wanted in a still) */
    await shot(p, file);
    await ctx.close();
  }
}

async function pause(b){
  const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
  await p.addInitScript('(' + VIRTUAL + ')()');
  await p.goto(BASE + '?game=pop-party&splash=0');
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  await p.evaluate(() => window.__go.toMenu());
  await pump(30);
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate(() => window.__ptm.start({ lineup: '3m', seed: 1, id: 'pop-party' }));
  for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise((r) => setTimeout(() => r(false), 0))])) break; }
  await started;
  const start = () => p.evaluate(() => { const s = window.__start && window.__start(); return s ? { went: s.went } : null; });
  const tick = async () => { await p.evaluate(() => { const s = window.__start && window.__start(); if ((!s || !s.went) && window.__mode() !== 'results') window.__ptm.live(1 / 30); }); await pump(2); };
  /* Ready... and GO! (the round-start lettering, white with an ink outline, 0102) */
  const st = () => p.evaluate(() => { const s = window.__start && window.__start(); return s ? { t: s.t, went: s.went, ready: s.times.ready, go: s.times.go } : null; });
  let gotReady = false, gotGo = false;
  for (let g = 0; g < 4000; g++){
    const s = await st(); if (!s) break;
    if (!gotReady && s.t >= s.ready + 0.25){ gotReady = true; await shot(p, 'l1-ready.jpg'); }
    if (!gotGo && s.t >= s.go + 0.22){ gotGo = true; await shot(p, 'l2-go.jpg'); }
    if (s.went && gotGo) break;
    await tick();
  }
  await pump(60 * 25);
  await p.evaluate(() => { const o = document.getElementById('over'); if (o) o.style.display = 'none'; });
  await p.evaluate(() => window.__go.openPause());
  await pump(60); await p.waitForTimeout(500);
  await shot(p, 'p1-pause.jpg');
  await p.evaluate(() => document.querySelector('.screen.pause .btn.cbtn.go').dispatchEvent(new CustomEvent('pick')));      /* (Keep playing) */
  await pump(10);
  await p.evaluate(() => window.__go.openStill());
  await pump(60); await p.waitForTimeout(500);
  await shot(p, 'p2-still-there.jpg');
  await p.evaluate(() => document.querySelector('.screen.pause .btn.cbtn.go').dispatchEvent(new CustomEvent('pick')));
  await pump(10);
  /* on to Finished! and the winner's lettering */
  const secs = await p.evaluate(() => window.__game().secs);
  { const t0 = await p.evaluate(() => window.__round().t); await pump(Math.max(0, Math.floor(60 * (secs - t0 - 2)))); }
  for (let g = 0; g < 6000; g++){ const t = await p.evaluate(() => window.__round().t); if (t >= secs + 1.2 || (await p.evaluate(() => window.__mode())) === 'results') break; await pump(2); }
  await shot(p, 'l3-finished.jpg');
  for (let g = 0; g < 6000 && (await p.evaluate(() => window.__mode())) !== 'results'; g++) await pump(2);
  const tm = await p.evaluate(() => window.__scene().run.times);
  for (let g = 0; g < 4000; g++){ const t = await p.evaluate(() => { const sc = window.__scene && window.__scene(); return sc && sc.run ? sc.run.t : null; }); if (t != null && t >= tm.reveal + 1.9) break; await tick(); }
  await shot(p, 'l4-winner.jpg');
  await p.close();
}

/* built (left) and the mock-up (right), one sheet each */
async function compare(b){
  const uri = (f) => 'data:image/jpeg;base64,' + readFileSync(f).toString('base64');
  const PAIRS = [['sheet-discover.jpg', [['d1-discover.jpg', 'd1-discover.jpg'], ['d2-discover-owner.jpg', 'd2-discover-owner.jpg']]], ['sheet-create.jpg', [['c1-create.jpg', 'c1-create.jpg'], ['c2-create-with-games.jpg', 'c2-create-with-games.jpg']]], ['sheet-pause.jpg', [['p1-pause.jpg', 'p1-pause.jpg'], ['p2-still-there.jpg', 'p2-still-there.jpg']]], ['sheet-lettering.jpg', [['l1-ready.jpg', null], ['l2-go.jpg', null], ['l3-finished.jpg', null], ['l4-winner.jpg', null]]]];
  for (const [out, rows] of PAIRS){
    const body = rows.map(([built, mock]) => `<div class="row"><figure><img src="${uri(join(OUT, built))}"><figcaption>Built</figcaption></figure>${mock && existsSync(join(MOCK, mock)) ? `<figure><img src="${uri(join(MOCK, mock))}"><figcaption>Mock-up</figcaption></figure>` : ''}</div>`).join('');
    const p = await b.newPage({ viewport: { width: 2400, height: 400 }, deviceScaleFactor: 1 });
    await p.setContent(`<style>body{margin:0;background:#15112b;font:600 26px Outfit,system-ui,sans-serif;color:#fff;width:2400px}.row{display:flex;gap:16px;padding:16px 16px 0}figure{margin:0;width:1176px}img{width:1176px;height:661px;display:block;border-radius:10px;object-fit:cover;background:#2a2547}figcaption{padding:8px 4px 4px;opacity:.85}</style>${body}`);
    await p.waitForTimeout(300);
    await p.screenshot({ path: join(OUT, out), type: 'jpeg', quality: 88, fullPage: true });
    await p.close();
  }
}

const w = await startWorld(); const b = await launch();
try {
  if (want.includes('discover')) await discover(b, w);
  if (want.includes('create')) await create(b, w);
  if (want.includes('pause')) await pause(b);
  if (want.includes('compare')) await compare(b);
} finally { await b.close(); await w.stop(); }
