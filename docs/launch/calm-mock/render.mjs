/* Renders the calmer-options MOCK-UP (docs/launch/calm-mock/): stills a-one-card.jpg, b-do-this.jpg, c-cubo.jpg, d-words.jpg, the contact sheet options.jpg, flow-a.mp4 and c-cubo.mp4.
   Nothing in the app changes.
     node docs/launch/calm-mock/render.mjs [--work DIR] [--only plate|stills|flow|cubo]
   Needs ffmpeg and Playwright (as the app's tools do). Starts the app's vite dev server itself (port 6295) and stops it afterwards.
   1. The REAL Home with the Pop Party tile picked is shot, and the tile's rectangle and corner radius measured (as the zoom mock-up does).
   2. real-start.mjs (the zoom mock-up's) plays the REAL start of Pop Party (decision 0091), a picture every 1/30 s; only its play after GO is used here.
   3. calm.html / calm.mjs draw the rest as pure functions of time (the zoom mock-up's zoom.mjs for Home, the zoom and the hold). 1920x1080, 30 fps, no sound. */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { launch } from '../../../app/tools/draw-common.mjs';
import { realStart } from '../zoom-mock/real-start.mjs';

const here = dirname(fileURLToPath(import.meta.url)), zoom = resolve(here, '../zoom-mock'), app = resolve(here, '../../../app');
const argv = process.argv.slice(2), opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const WORK = resolve(opt('work', join(process.env.TMPDIR || '/tmp', 'calm-mock-work'))), ONLY = opt('only');
const PORT = 6295, BASE = `http://127.0.0.1:${PORT}`, FPS = 30;
mkdirSync(WORK, { recursive: true });
const want = (k) => !ONLY || ONLY === k;
const FAMILY = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' },
  profiles: [{ id: 'p1', accountId: 'a', name: 'Sam' }], current: 'p1' };

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
const stopVite = () => { try { process.kill(-vite.pid); } catch {} };
process.on('exit', stopVite);
const ffmpeg = (dir, out) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, 'f%05d.jpg'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', join(here, out)]);
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(BASE + '/')).ok) break; } catch {}
    if (i > 80) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await launch();

  /* ---- 1. the real Home with Pop Party picked ---- */
  const plate = join(WORK, 'home.png'), cfgFile = join(WORK, 'tile.json');
  if (!existsSync(plate) || !existsSync(cfgFile)){
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
    await ctx.addInitScript((fam) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'rocket-race'); localStorage.setItem('orlis.beta', '1'); } catch (e) {} }, FAMILY);
    const p = await ctx.newPage();
    await p.goto(BASE + '/?debug');
    await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(2500);
    const names = await p.evaluate(() => window.__scene().rows.map(r => r.items.map(i => i.g ? i.g.id : i.kind)));
    const row = names.findIndex(r => r.includes('pop-party')), col = names[row].indexOf('pop-party');
    await p.evaluate(([r, c]) => window.__scene().focusAt({ row: r, col: c }), [row, col]);
    await p.waitForTimeout(1800);
    const tile = await p.evaluate(() => {
      const it = window.__scene().items.find(t => t.row === 0 && t.item.g && t.item.g.id === 'pop-party'), el = it.el, r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      const k = r.width / el.offsetWidth;
      return { x: r.x, y: r.y, w: r.width, h: r.height, r: parseFloat(cs.borderTopLeftRadius) * k, scale: k, cls: el.className };
    });
    console.log('tile', JSON.stringify(tile));
    writeFileSync(cfgFile, JSON.stringify({ tile }));
    await p.screenshot({ path: plate, type: 'png' });
    await ctx.close();
  }
  if (ONLY === 'plate'){ await b.close(); process.exit(0); }
  const cfg = JSON.parse(readFileSync(cfgFile, 'utf8'));

  /* ---- 2. the real play after GO (only needed for the flow) ---- */
  const real = join(WORK, 'real'), realJson = join(WORK, 'real.json');
  if (want('flow')){
    if (!existsSync(real) || !existsSync(realJson) || readdirSync(real).length < 250){
      rmSync(real, { recursive: true, force: true });
      const r = await realStart({ url: BASE + '/', dir: real, playSecs: 3.2 });
      writeFileSync(realJson, JSON.stringify({ goFrame: Math.round((r.goAt - r.first) * FPS), first: r.first, goAt: r.goAt, frames: r.frames }));
    }
    cfg.goFrame = JSON.parse(readFileSync(realJson, 'utf8')).goFrame;
  } else cfg.goFrame = 0;

  /* ---- 3. the mock page ---- */
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript((c) => { window.__cfg = c; }, cfg);
  await p.route('**/__mock/**', async (route) => {
    const name = new URL(route.request().url()).pathname.replace('/__mock/', '');
    if (name === 'zoom.html') return route.fulfill({ contentType: 'text/html', body: readFileSync(join(here, 'calm.html'), 'utf8') });
    if (name === 'calm.mjs') return route.fulfill({ contentType: 'text/javascript', body: readFileSync(join(here, 'calm.mjs')) });
    if (name === 'zoom.mjs') return route.fulfill({ contentType: 'text/javascript', body: readFileSync(join(zoom, 'zoom.mjs')) });
    if (name === 'home.png') return route.fulfill({ contentType: 'image/png', body: readFileSync(plate) });
    if (name === 'results.jpg') return route.fulfill({ contentType: 'image/jpeg', body: readFileSync(resolve(here, '../../round-end/real/r6-buttons.jpg')) });
    if (/^real\/r\d+\.jpg$/.test(name) && existsSync(join(WORK, name))) return route.fulfill({ contentType: 'image/jpeg', body: readFileSync(join(WORK, name)) });
    return route.fulfill({ status: 404, body: '' });
  });
  await p.goto(BASE + '/__mock/zoom.html');
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const TM = await p.evaluate(() => window.__times);
  console.log('times', JSON.stringify(TM), 'cover layers differ from covers.js by at most', await p.evaluate(() => window.__layerDiff), '/255');
  const frame = (what, t) => p.evaluate(([w, t]) => window.__frame(w, t), [what, t]);
  const shot = (path, q = 90) => p.screenshot({ path, type: 'jpeg', quality: q });
  const clip = async (what, t0, t1, out) => {
    const dir = join(WORK, 'clip-' + out.replace(/\W/g, '')); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    let n = 0;
    for (let t = t0; t < t1 - 1e-6; t += 1 / FPS){ await frame(what, t); await shot(join(dir, 'f' + String(n++).padStart(5, '0') + '.jpg'), 92); }
    ffmpeg(dir, out); console.log('wrote', out, n, 'frames,', (n / FPS).toFixed(1), 's');
  };
  if (want('stills')){
    const T = 4.62;                                              /* (Cubo's fourth drawing, arms up; the children a moment behind him, arms rising to the top) */
    for (const [o, f] of [['a', 'a-one-card.jpg'], ['b', 'b-do-this.jpg'], ['c', 'c-cubo.jpg'], ['d', 'd-words.jpg']]){ await frame(o, T); await shot(join(here, f)); console.log('still', f); }
    await frame('sheet', T); await shot(join(here, 'options.jpg')); console.log('still options.jpg');
  }
  if (want('flow')) await clip('flow', 0, TM.FLOW_END, 'flow-a.mp4');
  if (want('cubo')) await clip('c', 0, 4, 'c-cubo.mp4');
  if (errs.length) console.log('page errors:', errs.slice(0, 5));
  await b.close();
} finally { stopVite(); }
