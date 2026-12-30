/* Renders the zoom-launch MOCK-UP (docs/launch/zoom-mock/): into-game.mp4, back-home.mp4, power-on.mp4 and the stills z1 to z7. Nothing in the app changes.
     node docs/launch/zoom-mock/render.mjs [--work DIR] [--only plate|into|back|power|stills]
   Needs ffmpeg and Playwright (as the app's tools do). Starts the app's vite dev server itself (port 6294) and stops it afterwards.
   1. The REAL Home (a signed-in family faked in storage, as app/tools/home-shots.mjs does) is shot with the Pop Party tile picked; the tile's rectangle and corner radius are measured.
      The same page then plays the REAL power-on signature (ui/loading/launch.js drawSignature, toolbox/brand.js launchScene) frame by frame over that Home.
   2. real-start.mjs plays the REAL start of Pop Party (decision 0091: How to play, Ready Set GO, 2 s of play), a picture every 1/30 s, with the name not drawn (kept in --work and reused).
   3. zoom.html / zoom.mjs draw the rest (a pure function of time, so each frame is exact): 1920x1080, 30 fps, no sound. */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { launch } from '../../../app/tools/draw-common.mjs';
import { realStart } from './real-start.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '../../../app'), realEnd = resolve(here, '../../round-end/real');
const argv = process.argv.slice(2), opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const WORK = resolve(opt('work', join(process.env.TMPDIR || '/tmp', 'zoom-mock-work'))), ONLY = opt('only');
const PORT = 6294, BASE = `http://127.0.0.1:${PORT}`, FPS = 30;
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

  /* ---- 1. the real Home with Pop Party picked, and the real power-on over it ---- */
  const plate = join(WORK, 'home.png'), cfgFile = join(WORK, 'tile.json'), pwr = join(WORK, 'power');
  if (!existsSync(plate) || !existsSync(cfgFile) || (want('power') && !existsSync(pwr))){
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
    await ctx.addInitScript((fam) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'rocket-race'); localStorage.setItem('orlis.beta', '1'); } catch (e) {} }, FAMILY);
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + '/?debug');
    await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(2500);
    const names = await p.evaluate(() => window.__scene().rows.map(r => r.items.map(i => i.g ? i.g.id : i.kind)));
    console.log('Home rows', JSON.stringify(names));
    const row = names.findIndex(r => r.includes('pop-party')), col = names[row].indexOf('pop-party');
    if (row !== 0) console.log('NOTE: Pop Party is in row', row, '(Featured is row 0)');
    await p.evaluate(([r, c]) => window.__scene().focusAt({ row: r, col: c }), [row, col]);
    await p.waitForTimeout(1800);
    const tile = await p.evaluate(() => {
      const it = window.__scene().items.find(t => t.row === 0 && t.item.g && t.item.g.id === 'pop-party'), el = it.el, r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      const k = r.width / el.offsetWidth;                          /* (the picked tile is scaled up by the highlight) */
      return { x: r.x, y: r.y, w: r.width, h: r.height, r: parseFloat(cs.borderTopLeftRadius) * k, scale: k, cls: el.className };
    });
    console.log('tile', JSON.stringify(tile));
    writeFileSync(cfgFile, JSON.stringify({ tile }));
    await p.screenshot({ path: plate, type: 'png' });
    if (want('power')){
      /* the power-on: the real launch scene, drawn by the app's own drawSignature at exact moments, over this Home, then handed over the way boot.js does (the dark scene fades away) */
      rmSync(pwr, { recursive: true, force: true }); mkdirSync(pwr, { recursive: true });
      await p.evaluate(async () => {
        const { drawSignature } = await import('/src/ui/intro/signature.js'), { launchScene } = await import('/src/toolbox/brand.js');
        const veil = document.createElement('div'); veil.className = 'launchveil bootveil'; veil.style.animation = 'none'; veil.style.transition = 'none';
        const sc = launchScene(); sc.el.style.transition = 'none'; veil.appendChild(sc.el); document.body.appendChild(veil);
        window.__pwr = (T, fade) => { drawSignature(sc, T, false); veil.style.opacity = String(1 - fade); sc.el.style.transform = `scale(${1 + 0.1 * fade})`; };
      });
      /* 2.0 s of the signature (the cubes' three hops from T -1.5 and the landing) and a 0.5 s hand-over: the real one is 2.05 s after the landing, here it is cut to its picture */
      const N = Math.round(2.5 * FPS);
      for (let n = 0; n < N; n++){
        const t = n / FPS, T = -1.5 + t, fade = Math.max(0, Math.min(1, (t - 2.0) / 0.5));
        await p.evaluate(([T, f]) => window.__pwr(T, f), [T, fade * fade * (3 - 2 * fade)]);
        await p.screenshot({ path: join(pwr, 'f' + String(n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92 });
      }
      ffmpeg(pwr, 'power-on.mp4'); console.log('wrote power-on.mp4', N, 'frames');
    }
    if (errs.length) console.log('page errors (Home):', errs.slice(0, 4));
    await ctx.close();
  }
  if (ONLY === 'plate'){ await b.close(); process.exit(0); }
  const cfg = JSON.parse(readFileSync(cfgFile, 'utf8'));

  /* ---- 2. the real play after GO ---- */
  const real = join(WORK, 'real');
  if (want('into') || want('stills')){
    if (!existsSync(real) || readdirSync(real).length < 200){
      rmSync(real, { recursive: true, force: true });
      await realStart({ url: BASE + '/', dir: real });
    }
  }

  /* ---- 3. the mock page ---- */
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript((c) => { window.__cfg = c; }, cfg);
  await p.route('**/__mock/**', async (route) => {
    const name = new URL(route.request().url()).pathname.replace('/__mock/', '');
    if (name === 'zoom.html') return route.fulfill({ contentType: 'text/html', body: readFileSync(join(here, name), 'utf8') });
    if (name === 'zoom.mjs') return route.fulfill({ contentType: 'text/javascript', body: readFileSync(join(here, name)) });
    if (name === 'home.png') return route.fulfill({ contentType: 'image/png', body: readFileSync(plate) });
    if (name === 'results.jpg') return route.fulfill({ contentType: 'image/jpeg', body: readFileSync(join(realEnd, 'r6-buttons.jpg')) });
    if (/^real\/r\d+\.jpg$/.test(name) && existsSync(join(WORK, name))) return route.fulfill({ contentType: 'image/jpeg', body: readFileSync(join(WORK, name)) });
    return route.fulfill({ status: 404, body: '' });
  });
  await p.goto(BASE + '/__mock/zoom.html');
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const TM = await p.evaluate(() => window.__times);
  console.log('times', JSON.stringify(TM), 'info', JSON.stringify(await p.evaluate(() => window.__info)), 'cover layers differ from covers.js by at most', await p.evaluate(() => window.__layerDiff), '/255');
  const frame = (what, t) => p.evaluate(([w, t]) => window.__frame(w, t), [what, t]);
  const shot = (path, q = 90) => p.screenshot({ path, type: 'jpeg', quality: q });

  const clip = async (what, end, out) => {
    const dir = join(WORK, 'clip-' + what); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    let n = 0;
    for (let t = 0; t < end - 1e-6; t += 1 / FPS){ await frame(what, t); await shot(join(dir, 'f' + String(n++).padStart(5, '0') + '.jpg'), 92); }
    ffmpeg(dir, out); console.log('wrote', out, n, 'frames,', (n / FPS).toFixed(1), 's');
  };
  if (want('stills')){
    const still = async (file, what, t) => { await frame(what, t); await shot(join(here, file)); console.log('still', file, what, t.toFixed(2)); };
    const goAt = TM.DISSOLVE_AT + 6.8;
    await still('z1-home-picked.jpg', 'into', 0.6);
    await still('z2-zooming.jpg', 'into', TM.ZOOM_AT + 0.27);
    await still('z3-cover-full.jpg', 'into', TM.LAND + 1.2);
    await still('z4-dissolve.jpg', 'into', TM.DISSOLVE_AT + 0.4);
    await still('z5-how-to-play.jpg', 'into', TM.DISSOLVE_AT + 2.4);
    await still('z6-go.jpg', 'into', goAt + 0.22);
    await still('z7-shrinking-home.jpg', 'back', TM.SHRINK_AT + 0.32);
  }
  if (want('into')) await clip('into', TM.INTO_END, 'into-game.mp4');
  if (want('back')) await clip('back', TM.BACK_END, 'back-home.mp4');
  if (errs.length) console.log('page errors:', errs.slice(0, 5));
  await b.close();
} finally { stopVite(); }
