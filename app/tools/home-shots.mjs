/* Stills of the REAL app's new Home and launch sequence (the owner-approved mock-up, docs/home/mock/, built into the app on 2026-12-02), to ../docs/home/app/:
     node tools/home-shots.mjs            -> home-rocket-race.jpg, home-keep-it-up.jpg, home-library.jpg, launch-1..4.jpg, cover-cubions-long-way-home.jpg, cubo-faces.jpg
     node tools/home-shots.mjs video [out.mp4]   -> a ~15 s 1920x1080 mp4 of the real app: Home idle, the highlight moving, a pick, the launch with the sting, into the game
   Starts vite on port 6198 itself and stops it afterwards (its own process group). A signed-in family is faked in the page's storage (the same state the sign-in leaves);
   the launch is drawn at exact moments with window.__launchSeek(t) (launch.seek). Headless Chromium has no real frame rate: the video is made frame by frame from screenshots. */
import { spawn, spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { launch as browser } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), docs = resolve(app, '../docs');
const mode = process.argv[2] || 'stills', PORT = 6198, base = `http://127.0.0.1:${PORT}/`;
const outDir = resolve(docs, 'home/app'); mkdirSync(outDir, { recursive: true });

const FAMILY = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' },
  profiles: [{ id: 'p1', accountId: 'a', name: 'Sam' }], current: 'p1' };

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(base)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await browser();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
  await ctx.addInitScript((fam) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1'); } catch (e) {} }, FAMILY);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const toHome = async () => {
    await p.goto(base + '?debug');
    await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(2500);                         /* (the pictures are made between frames) */
  };
  const shot = (name, opt = {}) => p.screenshot({ path: resolve(outDir, name), type: 'jpeg', quality: 90, ...opt });
  const focus = (row, col) => p.evaluate(([r, c]) => { window.__scene().focusAt({ row: r, col: c }); }, [row, col]);

  if (mode === 'stills'){
    await toHome();
    const names = await p.evaluate(() => window.__scene().rows.map(r => r.items.map(i => i.g ? i.g.id : i.kind)));
    console.log(JSON.stringify(names));
    const idx = (row, id) => names[row].indexOf(id);
    await focus(0, idx(0, 'rocket-race')); await p.waitForTimeout(1500); await shot('home-rocket-race.jpg');
    await focus(0, idx(0, 'keep-it-up')); await p.waitForTimeout(1500); await shot('home-keep-it-up.jpg');
    await focus(1, idx(1, 'leaf-pile')); await p.waitForTimeout(1500); await shot('home-library.jpg');
    await focus(1, idx(1, 'cubions-long-way-home')); await p.waitForTimeout(1500); await shot('home-cubions.jpg');
    /* the two new covers, as the launch card shows them (art and title) */
    for (const id of ['cubions-long-way-home']){
      const url = await p.evaluate(async (id) => { const m = await import('/src/ui/covers.js'); const r = m.makeCover({ id, name: id }, { w: 1280, h: 800 }); return r.cover.toDataURL('image/jpeg', 0.9); }, id);
      writeFileSync(resolve(outDir, `cover-${id}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    }
    /* the launch at four moments: the cubes mid-hop, the landing, the card and the breathing, and the cross-fade into the game */
    await focus(0, idx(0, 'keep-it-up'));
    await p.evaluate(async () => {
      const { launch } = await import('/src/ui/launch.js'); const { coverOf } = await import('/src/ui/shots.js'); const { GAMES } = await import('/src/games/index.js'); const { BLURB } = await import('/src/ui/menu.js');
      const g = GAMES.find(x => x.id === 'keep-it-up'); launch.begin({ url: coverOf(g), name: g.name, blurb: BLURB[g.id] });
    });
    await p.waitForTimeout(700);                          /* (the veil's own quick fade-in over Home is done) */
    for (const [n, t] of [['launch-1.jpg', -0.45], ['launch-2.jpg', 0.12], ['launch-3.jpg', 2.4]]){
      await p.evaluate(async (t) => { const { launch } = await import('/src/ui/launch.js'); launch.seek(t); }, t);
      await p.waitForTimeout(150);
      await shot(n);
    }
    /* the fourth moment from the real flow: a real pick, the launch running in real time, the game made ready underneath, and the cross-fade into it */
    await toHome();
    await focus(0, idx(0, 'keep-it-up'));
    await p.evaluate(() => window.__scene().items[4].el.dispatchEvent(new CustomEvent('pick')));
    await p.waitForSelector('.launchveil.away', { timeout: 40000, state: 'attached' });      /* (the cross-fade is under a second: the shot follows at once) */
    await p.evaluate(() => { for (const e of document.querySelectorAll('.launchveil, .lscene')) for (const a of e.getAnimations()) { a.pause(); a.currentTime = 330; } });     /* (held a third of the way through the cross-fade) */
    await shot('launch-4.jpg');
    await p.waitForTimeout(1500);
    await shot('into-the-game.jpg');
    /* Cubo's faces, drawn by the real code */
    await toHome();
    await p.evaluate(() => { const hf = document.querySelector('.hface canvas'); window.__faceCv = hf; });
    const faces = [['rest', 'Resting'], ['blink', 'Blink'], ['lookleft', 'Look left'], ['lookright', 'Look right'], ['wink', 'Wink'], ['tongue', 'Tongue out'], ['sleepyblink', 'Sleepy blink'], ['yawn', 'Sleepy yawn']];
    await p.evaluate(async (faces) => {
      const { EXPRESSIONS } = await import('/src/ui/cubo-idle.js');
      const { faceOf } = await import('/src/ui/avatar-maker.js');
      document.body.innerHTML = '';
      const wrap = document.createElement('div'); wrap.style.cssText = 'position:fixed;inset:0;background:#1d1b2e;display:flex;align-items:center;justify-content:center;gap:34px;font:600 26px Outfit,sans-serif;color:#fff;text-align:center';
      for (const [k, label] of faces){
        const f = document.createElement('div'); f.style.width = '180px';
        const pad = document.createElement('div'); pad.style.cssText = 'width:180px;height:180px;background:linear-gradient(160deg,#4b4580,#2c2a45);border-radius:30px;display:flex;align-items:center;justify-content:center;margin-bottom:16px';
        const cv = faceOf({}, 360, { tile: false, bare: true }); cv.style.cssText = 'width:78%;height:78%'; cv.redraw(k === 'rest' ? undefined : EXPRESSIONS[k].face);
        pad.appendChild(cv); f.append(pad, document.createTextNode(label)); wrap.appendChild(f);
      }
      document.body.appendChild(wrap);
    }, faces);
    await p.waitForTimeout(300);
    await shot('cubo-faces.jpg', { clip: { x: 0, y: 380, width: 1920, height: 320 } });
  } else if (mode === 'video'){
    await p.close(); await ctx.close();
    const vdir = resolve(process.env.TMPDIR || '/tmp', 'home-app-video'); rmSync(vdir, { recursive: true, force: true }); mkdirSync(vdir, { recursive: true });
    const vctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: vdir, size: { width: 1920, height: 1080 } } });
    await vctx.addInitScript((fam) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); } catch (e) {} }, FAMILY);
    const vp = await vctx.newPage(); const t00 = Date.now();
    vp.on('pageerror', e => errs.push(String(e)));
    await vp.goto(base + '?debug');
    await vp.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
    await vp.evaluate(() => document.fonts.ready);
    await vp.waitForTimeout(2500);
    const tHome = Date.now() - t00, at = () => (Date.now() - t00 - tHome) / 1000;
    const marks = { nav: [], pick: 0, away: 0 };
    await vp.waitForTimeout(1800);
    await vp.evaluate(() => window.__cuboFace && window.__cuboFace('wink'));          /* (Cubo's idle face, forced once so it shows) */
    await vp.waitForTimeout(1400);
    marks.nav.push(at()); await vp.evaluate(() => window.__scene().focusAt({ row: 0, col: 1 }, { remote: true }));
    await vp.waitForTimeout(1700);
    marks.nav.push(at()); await vp.evaluate(() => window.__scene().focusAt({ row: 0, col: 4 }, { remote: true }));
    await vp.waitForTimeout(1800);
    await vp.evaluate(() => { new MutationObserver(() => { if (window.__awayAt == null && document.querySelector('.launchveil.away')) window.__awayAt = performance.now(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] }); });
    marks.pick = at(); const pickedAt = await vp.evaluate(() => { const t = performance.now(); window.__scene().items[4].el.dispatchEvent(new CustomEvent('pick')); return t; });
    await vp.waitForSelector('.launchveil.away', { timeout: 40000, state: 'attached' });
    marks.away = marks.pick + ((await vp.evaluate(() => window.__awayAt)) - pickedAt) / 1000;       /* (the page's own clock: when the veil began to fade) */
    await vp.waitForTimeout(2200);
    const end = at();
    const wall = (Date.now() - t00) / 1000;
    await vctx.close();
    const webm = await vp.video().path();
    /* the recording starts a little after the page was made: its length against the wall clock says how much (so the sounds fall where the pictures do) */
    const vd = +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', webm], { encoding: 'utf8' }).stdout;
    const lag = Math.max(0, wall - vd); console.log('recording lag', lag.toFixed(2), 's');
    console.log('marks', JSON.stringify(marks), 'end', end.toFixed(2));
    /* the sound: today's tile sound at each move (sfx.nav: a sine 520 to 640 Hz over 0.07 s, a soft hiss) and the Orlis sting on the strike (0.06 s into the file; the page starts it a moment
       before the logo lands, 1.9 s after the pick) */
    const sr = 44100, total = Math.ceil(end + 1), buf = new Float32Array(sr * total);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (const t0 of marks.nav){
      const o = Math.round(t0 * sr), n1 = Math.round(sr * 0.07); let ph = 0;
      for (let i = 0; i < n1; i++){ const x = i / sr, f = 520 * Math.pow(640 / 520, x / 0.07); ph += 2 * Math.PI * f / sr; const env = x < 0.012 ? 0.0001 * Math.pow(0.1 / 0.0001, x / 0.012) : 0.1 * Math.pow(0.0001 / 0.1, (x - 0.012) / (0.07 - 0.012)); buf[o + i] += Math.sin(ph) * env; }
      const n2 = Math.round(sr * 0.08), a = Math.exp(-2 * Math.PI * 2400 / sr); let y = 0, px = 0;
      for (let i = 0; i < n2; i++){ const v = rnd(); y = a * (y + v - px); px = v; buf[o + i] += y * 0.03 * Math.pow(0.0001 / 0.03, i / n2) * 8; }
    }
    const raw = resolve(vdir, 'nav.raw'); writeFileSync(raw, Buffer.from(buf.buffer));
    const ms = Math.round((marks.pick + 1.9 - 0.11) * 1000);
    const mp3 = resolve(docs, 'songs/audio/orlis/launch-sting.mp3');
    const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-ss', (tHome / 1000 - lag).toFixed(2), '-i', webm, '-f', 'f32le', '-ar', String(sr), '-ac', '1', '-i', raw, '-i', mp3,
      '-filter_complex', `[2:a]aformat=channel_layouts=stereo,adelay=${ms}|${ms}[s];[1:a]aformat=channel_layouts=stereo[n];[n][s]amix=inputs=2:normalize=0[a]`,
      '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-t', String(Math.min(end, 16)), resolve(process.argv[3] || 'home-app.mp4')], { stdio: 'inherit' });
    if (r.status) throw new Error('ffmpeg failed');
    console.log(resolve(process.argv[3] || 'home-app.mp4'));
    /* the cross-fade into the game, as a still, from the video itself (a third of the way through the 0.65 s fade) */
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-ss', (marks.away + 0.28).toFixed(2), '-i', resolve(process.argv[3] || 'home-app.mp4'), '-frames:v', '1', '-q:v', '2', resolve(outDir, 'launch-4.jpg')], { stdio: 'inherit' });
  }
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
