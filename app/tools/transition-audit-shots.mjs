/* AUDIT of every screen and menu transition of the REAL app (owner, 2026-12-06: "check all transitions from one screen or menu to another, and make sure they all look smooth and there is consistency").
   Capture and measure only: it changes no app code. Starts its own vite (default port 6457, --strictPort). A signed-in family is faked in the page's storage, there is no Orlis Server (pages that wait on it show loading).
     node tools/transition-audit-shots.mjs [--dpr 1|2] [--only boot,home,game,pause,results,again,home-back] [--out ../docs/transition-audit] [--port 6457]
   Each scenario is one recorded browser context (a video, wall clock, 25 frames a second = 40 ms). Every transition in it has a mark (when the press was sent). The press time is then refined from the video itself
   (the first frame that changes after the mark), a filmstrip JPG is cut (<out>/strips/<id>-dpr<k>.jpg, 4 columns, the stamp on each frame is the time since the press), and these are counted over the window from the
   press (the pictures are 96 x 54 grey, mean over the screen; A = the picture before, B = the picture at the end of the window):
     flash   frames mostly paper-white (>50 % of pixels > 235) or mostly black (>50 % < 30) while neither A nor B is
     snap    a frame-to-frame jump of more than half of the whole A-to-B change (and more than 14 grey levels): a cut with nothing between
     dip     the picture goes back towards A after being 30 % of the way to B, then on to B again (it faded out and in twice); and runs of frames darker/lighter than both A and B
     jump    movement (a frame step > 6 grey levels) after the picture had got 90 % of the way to B (things moving after the fade ended)
     stable  the time from the press to the last frame that still changes by more than 2.5 grey levels (a canvas that never rests shows ">window")
   Headless GL is software: frame rates mean nothing, what is drawn does. Writes <out>/metrics-dpr<k>.json. Needs ffmpeg. */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readdirSync, rmSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { launch as browser } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const DPR = +opt('dpr', 1), PORT = +opt('port', 6457), OUT = resolve(opt('out', resolve(app, '../docs/transition-audit/after')));
const ONLY = opt('only', 'boot,signin,home,sheet,game,pause,results,again,home-back,calm,reduced').split(',');
const base = `http://127.0.0.1:${PORT}/`;
const work = join(tmpdir(), `orlis-ta-${DPR}`); rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true });
mkdirSync(join(OUT, 'strips'), { recursive: true });
const profiles = [{ id: 'p1', accountId: 'a', name: 'Mum' }, { id: 'p2', accountId: 'a', name: 'Leo' }];
const family = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles, current: 'p1' };
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700 };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const results = [];        /* one record per transition */
const notes = [];

let vite = null;
if (!process.env.DRAW_URL_NO){
  let up = false; try { up = (await fetch(base)).ok; } catch (e) { /* (not up) */ }
  if (!up){
    vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
    for (let i = 0; ; i++){ try { if ((await fetch(base)).ok) break; } catch (e) { /* (wait) */ } if (i > 80) throw new Error('vite did not start'); await sleep(500); }
  }
}
const b = await browser();

/* ---------- a recorded context ---------- */
async function scenario(name, { account = true, init = null, tauri = false, calm = false, reduced = false, home = true, query = '?debug' } = {}, body){
  const dir = join(work, name); mkdirSync(dir, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DPR, recordVideo: { dir, size: { width: 1920, height: 1080 } }, ...(reduced ? { reducedMotion: 'reduce' } : {}) });
  await ctx.addInitScript(({ fam, played, account, calm, tauri }) => { try {
    if (account) localStorage.setItem('orlis.account', JSON.stringify(fam));
    localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1'); localStorage.setItem('orlis.played', JSON.stringify(played));
    if (calm) localStorage.setItem('orlis_calmer_motion', '1');
    if (tauri) window.__TAURI__ = { core: { invoke: async () => { throw new Error('no app'); } } };
  } catch (e) { /* (no storage) */ } }, { fam: family, played: PLAYED, account, calm, tauri });
  if (init) await ctx.addInitScript(init);
  const tPage = Date.now();
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('  pageerror', String(e).slice(0, 160)));
  const marks = [];
  const now = () => (Date.now() - tPage) / 1000;
  const T = {
    p, now,
    mark: (id, o = {}) => { marks.push({ id, at: now(), ...o }); },
    skip: (id, why) => { results.push({ id, scenario: name, dpr: DPR, skipped: why }); console.log('  UNREACHED', id, '-', why); },
    pick: (sel, re) => p.evaluate(({ sel, re }) => { const r = re ? new RegExp(re, 'i') : null; const el = [...document.querySelectorAll(sel)].find(e => !r || r.test(e.textContent || '') || r.test(e.getAttribute('aria-label') || '')); if (!el) return false; el.dispatchEvent(new CustomEvent('pick')); return true; }, { sel, re: re ? re.source || String(re) : null }),
    has: (sel, re) => p.evaluate(({ sel, re }) => { const r = re ? new RegExp(re, 'i') : null; return [...document.querySelectorAll(sel)].some(e => !r || r.test(e.textContent || '') || r.test(e.getAttribute('aria-label') || '')); }, { sel, re: re ? re.source || String(re) : null }),
    mode: () => p.evaluate(() => window.__mode && window.__mode()),
    until: async (fn, label, ms = 30000) => { const t0 = Date.now(); for (;;){ let v = false; try { v = await fn(); } catch (e) { /* (page busy) */ } if (v) return v; if (Date.now() - t0 > ms) throw new Error('never: ' + label); await sleep(40); } },
    names: () => p.evaluate(() => [...document.querySelectorAll('#ui button, #ui .btn')].map(e => (e.className || '').slice(0, 40) + '|' + (e.textContent || '').trim().slice(0, 24))),
    wait: (ms) => sleep(ms)
  };
  await p.goto(base + query);
  if (home){
    await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(2500);
  }
  try { await body(T); } catch (e) { console.log('  scenario', name, 'stopped:', String(e.message).slice(0, 200)); notes.push(`${name}: stopped: ${String(e.message).slice(0, 160)}`); }
  await p.waitForTimeout(600);
  await ctx.close();
  const vid = join(dir, readdirSync(dir).find(f => f.endsWith('.webm')));
  const fdir = join(dir, 'frames'); mkdirSync(fdir, { recursive: true });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', vid, '-vf', 'fps=25,scale=480:270', '-q:v', '3', join(fdir, 'f%05d.jpg')]);
  const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', vid, '-vf', 'fps=25,scale=96:54,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 29 });
  const N = Math.floor(raw.length / 5184), G = Array.from({ length: N }, (_, i) => raw.subarray(i * 5184, (i + 1) * 5184));
  for (const m of marks) analyse(name, dir, fdir, G, m);
}

const mean = (g) => { let s = 0; for (const v of g) s += v; return s / g.length; };
const frac = (g, f) => { let s = 0; for (const v of g) if (f(v)) s++; return s / g.length; };
const spread = (g) => { const m = mean(g); let s = 0; for (const v of g) s += (v - m) * (v - m); return Math.sqrt(s / g.length); };
const dist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };

function analyse(sname, dir, fdir, G, m){
  const dur = m.dur ?? 1.6, pre = m.pre ?? 0.08, stride = m.stride ?? 2, n = m.n ?? 12;
  const mk = Math.round(m.at * 25);
  /* the press, found in the video: the first step that changes the picture, near the mark (the video starts a little before or after the page) */
  let i0 = mk;
  for (let i = Math.max(1, mk - 12); i < Math.min(G.length, mk + 24); i++) if (dist(G[i], G[i - 1]) > 1.2){ i0 = i; break; }
  const iEnd = Math.min(G.length - 1, i0 + Math.round(dur * 25));
  const A = G[Math.max(0, i0 - 2)], B = G[iEnd];
  const pA = frac(A, v => v > 226 && v < 252), pB = frac(B, v => v > 226 && v < 252), D = dist(A, B), mA = mean(A), mB = mean(B), wA = frac(A, v => v > 235), wB = frac(B, v => v > 235), kA = frac(A, v => v < 30), kB = frac(B, v => v < 30);
  let paper = 0, flat = 0, white = 0, black = 0, snap = 0, rev = 0, runs = 0, jump = 0, last = i0, firstSettled = -1;
  let pmax = 0, state = 0, pmin = 1, inRun = false;
  const lo = Math.min(mA, mB), hi = Math.max(mA, mB), series = [];
  for (let i = i0; i <= iEnd; i++){
    const g = G[i], d = i > 0 ? dist(g, G[i - 1]) : 0, mu = mean(g);
    const dA = dist(g, A), dB = dist(g, B), p = dA + dB < 1 ? 1 : dA / (dA + dB);
    if (frac(g, v => v > 235) > 0.5 && wA < 0.5 && wB < 0.5) white++;
    if (frac(g, v => v > 226 && v < 252) > 0.5 && pA < 0.5 && pB < 0.5) paper++;                 /* (the paper colour is about 236 grey: not caught by > 235 alone) */
    if (spread(g) < 6 && spread(A) >= 6 && spread(B) >= 6) flat++;                                  /* (a frame that is one flat colour while the picture before and after are not) */
    if (frac(g, v => v < 30) > 0.5 && kA < 0.5 && kB < 0.5) black++;
    if (D > 6 && d > Math.max(14, 0.5 * D)) snap++;
    if (d > 2.5) last = i;
    const out = (mu < lo - 14 || mu > hi + 14);
    if (out && !inRun){ runs++; } inRun = out;
    if (state === 0){ pmax = Math.max(pmax, p); if (pmax >= 0.3 && p <= pmax - 0.25){ state = 1; pmin = p; } }
    else { pmin = Math.min(pmin, p); if (p >= pmin + 0.25){ rev++; state = 0; pmax = p; } }
    if (firstSettled < 0 && p >= 0.9 && D > 6) firstSettled = i;
    else if (firstSettled >= 0 && i > firstSettled + 1 && d > 6) jump++;
    series.push([+((i - i0) * 0.04).toFixed(2), +mu.toFixed(0), +d.toFixed(1), +p.toFixed(2)]);
  }
  const stable = last >= iEnd - 1 ? `>${dur}s` : `${((last - i0) * 0.04).toFixed(2)}s`;
  const rec = { id: m.id, scenario: sname, dpr: DPR, press: +(i0 / 25).toFixed(2), whiteFrames: white, paperFrames: paper, flatFrames: flat, blackFrames: black, snap, dip: Math.max(rev, runs > 1 ? runs - 1 : 0), dipRuns: runs, reversals: rev, jump, stable, change: +D.toFixed(1), meanA: +mA.toFixed(0), meanB: +mB.toFixed(0), note: m.note || '' };
  results.push(rec);
  /* the filmstrip */
  const start = Math.max(0, i0 - Math.round(pre * 25));
  const idx = Array.from({ length: n }, (_, k) => start + k * stride).filter(i => i < G.length);
  const inputs = [], filt = [];
  idx.forEach((i, k) => { inputs.push('-i', join(fdir, `f${String(i + 1).padStart(5, '0')}.jpg`)); const ms = (i - i0) * 40; filt.push(`[${k}:v]drawbox=x=0:y=0:w=92:h=26:color=black@0.75:t=fill,drawtext=text='${ms >= 0 ? '+' : ''}${ms} ms':x=5:y=3:fontsize=20:fontcolor=white[v${k}]`); });
  const cols = 4, layout = idx.map((_, k) => `${(k % cols) * 480}_${Math.floor(k / cols) * 270}`).join('|');
  const chain = filt.join(';') + ';' + idx.map((_, k) => `[v${k}]`).join('') + `xstack=inputs=${idx.length}:layout=${layout}[o]`;
  try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', chain, '-map', '[o]', '-frames:v', '1', '-q:v', '3', join(OUT, 'strips', `${m.id}-dpr${DPR}.jpg`)]); } catch (e) { console.log('  strip failed', m.id, String(e.message).slice(0, 160)); }
  console.log(`  ${m.id}: white ${white} paper ${paper} flat ${flat} black ${black} snap ${snap} dip ${rec.dip} (runs ${runs}, reversals ${rev}) jump ${jump} stable ${stable} change ${D.toFixed(0)}`);
}

/* ---------- the scenarios ---------- */
const homeBody = async (T, P = '') => {
    const p = T.p;
    T.mark(P + 'home-to-discover', { dur: 1.6 }); await p.evaluate(() => window.__scene().items.find(i => i.item && i.item.kind === 'discover').el.dispatchEvent(new CustomEvent('pick'))); await T.wait(2400);
    T.mark(P + 'discover-to-home', { dur: 1.6 }); await T.pick('.homebtn'); await T.wait(2400);
    T.mark(P + 'home-to-all-games', { dur: 1.6 }); await T.pick('.htile.allg'); await T.wait(2400);
    T.mark(P + 'all-games-to-home', { dur: 1.6 }); await T.pick('.homebtn'); await T.wait(2400);
    /* Home to Create (a "Make a game" slot) and back */
    if (await T.has('.htile.slot')){
      T.mark(P + 'home-to-create', { dur: 1.6 }); await T.pick('.htile.slot'); await T.wait(2600);
      console.log('  create page buttons:', JSON.stringify(await T.names()).slice(0, 500));
      const m = await T.mode(); console.log('  mode after the slot:', m);
      const back = (await T.has('.homebtn')) ? '.homebtn' : null;
      if (back){ T.mark(P + 'create-to-home', { dur: 1.6 }); await T.pick(back); await T.wait(2400); }
      else { T.mark(P + 'create-to-home', { dur: 1.6 }); await p.keyboard.press('Escape'); await T.wait(2400); }
    } else T.skip(P + 'home-to-create', 'no Make a game slot on Home');
  };

const sheetBody = async (T, P = '') => {
    const p = T.p;
    T.mark(P + 'sheet-open', { dur: 1.2 }); await T.pick('.hme'); await T.wait(1600);
    T.mark(P + 'sheet-close-escape', { dur: 1.2 }); await p.keyboard.press('Escape'); await T.wait(1600);
    await T.pick('.hme'); await T.wait(1200);
    T.mark(P + 'sheet-close-click-outside', { dur: 1.2 }); await p.mouse.click(300, 800); await T.wait(1600);
    /* sheet to Settings, Settings closed */
    await T.pick('.hme'); await T.wait(1200);
    T.mark(P + 'sheet-to-settings', { dur: 1.6 }); await T.pick('.sheetitem', 'Settings'); await T.wait(2200);
    console.log('  settings buttons:', JSON.stringify(await T.names()).slice(0, 900));
    console.log('  settings rows:', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.setscreen .setbtn')].map(e => e.textContent.trim()))));
    /* Settings sub-pages: Trusted phones (See the list), Tuning (Open), Speed check (Start): the last two only in the owner's testing build */
    for (const [id, re] of [['trusted-phones', '^\\s*See the list'], ['tuning', '^\\s*Open'], ['speed-check', '^\\s*Start']]){
      if (!(await T.has('.setscreen .setbtn', re))){ T.skip(P + 'settings-to-' + id, 'no such row in Settings in this build (owner-only Testing group)'); continue; }
      T.mark(P + 'settings-to-' + id, { dur: 1.6 }); await T.pick('.setscreen .setbtn', re); await T.wait(2200);
      const n = await p.evaluate(() => document.querySelectorAll('.setscreen').length);
      T.mark(P + id + '-close', { dur: 1.6 }); await p.keyboard.press('Escape'); await T.wait(1800);          /* (Escape: Trusted phones, Tuning and Speed check each go back to Settings) */
      if (!(await T.has('.setscreen .setbtn', '^\\s*See the list|Full screen'))){ await T.pick('.hme'); await T.wait(900); await T.pick('.sheetitem', 'Settings'); await T.wait(1500); }
    }
    T.mark(P + 'settings-close', { dur: 1.2 }); await p.keyboard.press('Escape'); await T.wait(1800);
    /* the sheet to Profile (Who's playing?) and back */
    await T.pick('.hme'); await T.wait(1200);
    if (await T.has('.sheetitem', 'Profile')){
      T.mark(P + 'sheet-to-profile', { dur: 1.6 }); await T.pick('.sheetitem', 'Profile'); await T.wait(2600);
      console.log('  profile page buttons:', JSON.stringify(await T.names()).slice(0, 500));
      T.mark(P + 'profile-to-home', { dur: 1.6 }); await p.keyboard.press('Escape'); await T.wait(2400);
      if (!(await T.has('.screen.home .htile'))){ T.mark(P + 'profile-pick-to-home', { dur: 1.6 }); await T.pick('.btn.who'); await T.wait(2400); }
    } else T.skip(P + 'sheet-to-profile', 'no Profile row');
    /* Customise Cubo */
    if (!(await T.has('.screen.home .htile'))) await T.wait(1500);
    await T.pick('.hme'); await T.wait(1200);
    if (await T.has('.hsface-btn')){
      T.mark(P + 'sheet-to-wardrobe', { dur: 1.6 }); await T.pick('.hsface-btn'); await T.wait(2600);
      T.mark(P + 'wardrobe-close', { dur: 1.6 }); await T.pick('.wdclose'); await T.wait(2000);
    } else { T.skip(P + 'sheet-to-wardrobe', 'no Customise Cubo face on the sheet'); await p.keyboard.press('Escape'); await T.wait(800); }
    T.skip(P + 'settings-to-camera-check', 'no way in: onRecalibrate is passed to the profile sheet and Settings but nothing calls it (the camera check screen is built by calibration() in ui/screens.js, reached only through toCalibration in main.js)');
    /* a toast */
    T.mark(P + 'toast-in-out', { dur: 4.6, stride: 4, n: 16, note: 'in 0.4 s, 3.5 s, out 0.35 s' });
    await p.evaluate(async () => { const { toast } = await import('/src/toolbox/toast.js'); toast('Sent!', { ms: 2500 }); }); await T.wait(4200);
    T.mark(P + 'toast-bad-in-out', { dur: 4.6, stride: 4, n: 16 });
    await p.evaluate(async () => { const { toast } = await import('/src/toolbox/toast.js'); toast('Something went wrong', { bad: true, ms: 2500 }); }); await T.wait(4200);
  };
const S = {
  /* power-on signature to Home */
  boot: () => scenario('boot', { home: false, query: '?debug' }, async (T) => {
    await T.until(() => T.has('.launchveil'), 'the signature');
    await T.until(() => T.has('.launchveil.away'), 'the signature hands over', 40000);
    T.mark('boot-signature-to-home', { dur: 2.0, pre: 0.5, stride: 3, n: 16, note: 'the signature (white veil, .launchveil) fades off Home' });
    await T.until(() => T.has('.screen.home .htile'), 'home'); await T.wait(2600);
  }),
  /* power-on to sign-in: the Windows app only (faked: window.__TAURI__, no account) */
  signin: () => scenario('signin', { home: false, account: false, tauri: true }, async (T) => {
    await T.until(() => T.has('.launchveil'), 'the signature');
    await T.until(() => T.has('.launchveil.away') || T.has('.account'), 'sign-in', 40000);
    T.mark('boot-signature-to-signin', { dur: 2.4, pre: 0.5, stride: 3, n: 16, note: 'faked Windows app (no server)' });
    await T.wait(3000);
    console.log('  sign-in screen buttons:', JSON.stringify(await T.names()).slice(0, 400));
  }),
  home: () => scenario('home', {}, (T) => homeBody(T)),
  sheet: () => scenario('sheet', {}, (T) => sheetBody(T)),
  /* Home tile to game: zoom, cover, How to play, Ready Set GO */
  game: () => scenario('game', { }, async (T) => {
    const p = T.p, st = () => p.evaluate(() => { const s = window.__start && window.__start(), r = window.__round && window.__round(); return { mode: window.__mode(), zoom: document.querySelectorAll('.zoomveil:not(.back)').length, held: !!document.querySelector('.zc-pic.hold'), start: s ? { t: s.t, went: s.went, go: s.times.go, ready: s.times.ready, cover: !!s.cover, how: s.how } : null, clock: r ? r.t : null }; });
    await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); window.__ptm.bodies({ lineup: '3m', seed: 1 }); setInterval(() => window.__ptm.live(1 / 30), 33); });
    await T.wait(600);
    T.mark('home-tile-to-cover', { dur: 1.6, n: 12, note: 'the tile zoom, 0.75 s' });
    await p.evaluate(() => window.__scene().items[0].el.dispatchEvent(new CustomEvent('pick')));
    await T.until(async () => (await st()).held, 'the cover landed', 20000);
    await T.until(async () => { const s = await st(); return s.start && s.start.cover; }, 'the cover softens', 30000);
    T.mark('cover-to-how-to-play', { dur: 2.0, pre: 0.4, stride: 3, n: 16, note: 'the cover blurs into How to play, Cubo shows you' });
    await T.until(async () => { const s = await st(); return s.start && s.start.t >= 3.0; }, 'How to play', 30000);
    await T.until(async () => { const s = await st(); return s.start && s.start.t >= s.start.ready - 0.5; }, 'Ready', 30000);
    T.mark('how-to-play-to-ready-set-go', { dur: 3.0, pre: 0.4, stride: 4, n: 16, note: 'Cubo and the line move away, Ready... Set... GO!' });
    await T.until(async () => { const s = await st(); return s.start && s.start.t >= s.start.go + 0.2; }, 'GO', 30000);
    T.mark('go-to-play', { dur: 1.6, pre: 0.4, stride: 3, n: 16, note: 'the blur clears, the cover crosses into the live game (0.5 s)' });
    await T.until(async () => { const s = await st(); return s.clock != null && s.clock >= 2.5; }, 'play', 30000); await T.wait(800);
  }),
  /* pause card in and out; Home from the pause card (the shrink) */
  pause: () => scenario('pause', {}, async (T) => {
    const p = T.p, st = () => p.evaluate(() => { const r = window.__round && window.__round(); return { mode: window.__mode(), clock: r ? r.t : null }; });
    await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); window.__ptm.bodies({ lineup: '3m', seed: 1 }); setInterval(() => window.__ptm.live(1 / 30), 33); });
    await p.evaluate(() => window.__scene().items[0].el.dispatchEvent(new CustomEvent('pick')));
    await T.until(async () => { const s = await st(); return s.clock != null && s.clock >= 3; }, 'play', 60000); await T.wait(500);
    T.mark('play-to-pause-card', { dur: 1.2, pre: 0.2 }); await p.keyboard.press('Escape'); await T.wait(1800);
    T.mark('pause-card-keep-playing', { dur: 1.2, pre: 0.2 }); await T.pick('.pause .btn, .gamecard .btn', 'Keep playing'); await T.wait(1800);
    await p.keyboard.press('Escape'); await T.wait(1500);
    T.mark('pause-card-home-shrink', { dur: 1.8, pre: 0.2, n: 12, note: 'the screen shrinks into the game tile (0.65 s)' }); await T.pick('.pause .btn, .gamecard .btn', '^\\s*Home'); await T.until(async () => (await T.mode()) === 'menu', 'home', 8000); await T.wait(1800);
  }),
  /* Finished! to the results stage */
  results: () => scenario('results', {}, async (T) => {
    const p = T.p, st = () => p.evaluate(() => { const r = window.__round && window.__round(); return { mode: window.__mode(), clock: r ? r.t : null }; });
    await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); window.__ptm.bodies({ lineup: '3m', seed: 1 }); setInterval(() => window.__ptm.live(1 / 30), 33); });
    await p.evaluate(() => window.__scene().items[0].el.dispatchEvent(new CustomEvent('pick')));
    await T.until(async () => { const s = await st(); return s.clock != null && s.clock >= 3; }, 'play', 60000); await T.wait(500);
    T.mark('play-to-finished', { dur: 1.6, pre: 0.1, note: 'the clock ends, Finished! stamps in (0.35 s), held 2.5 s' });
    await p.evaluate(() => window.__finish());
    await T.wait(900);
    T.mark('finished-to-results-stage-overview', { dur: 6.0, pre: 0.1, stride: 8, n: 16, note: 'a coarse overview, 320 ms a frame' });
    await T.until(async () => (await T.mode()) === 'results', 'results', 40000); const t = T.now();
    await T.wait(250);
    T.mark('finished-to-results-stage', { dur: 2.0, pre: 0.4, n: 12, note: 'the hand-over, 80 ms a frame (press = the first change after the mark)' });
    await T.wait(6500);
  }),
  /* results to Play again */
  again: () => scenario('again', {}, async (T) => {
    const p = T.p;
    await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); window.__ptm.bodies({ lineup: '3m', seed: 1 }); setInterval(() => window.__ptm.live(1 / 30), 33); });
    await p.evaluate(() => window.__scene().items[0].el.dispatchEvent(new CustomEvent('pick')));
    await T.until(async () => { const r = await p.evaluate(() => window.__round && window.__round()); return r && r.t >= 3; }, 'play', 60000);
    await p.evaluate(() => window.__finish()); await T.until(async () => (await T.mode()) === 'results', 'results', 40000);
    await p.evaluate(() => { const sc = window.__scene(); sc && sc.skip && sc.skip(); }); await T.wait(1800);
    T.mark('results-to-play-again', { dur: 3.0, pre: 0.2, stride: 3, n: 16, note: 'no zoom, no cover: Ready, Set, GO over the blurred live world' });
    await T.pick('button, .btn', '^\\s*Play again'); await T.wait(5000);
  }),
  /* results to Home: the shrink */
  'home-back': () => scenario('home-back', {}, async (T) => {
    const p = T.p;
    await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); window.__ptm.bodies({ lineup: '3m', seed: 1 }); setInterval(() => window.__ptm.live(1 / 30), 33); });
    await p.evaluate(() => window.__scene().items[0].el.dispatchEvent(new CustomEvent('pick')));
    await T.until(async () => { const r = await p.evaluate(() => window.__round && window.__round()); return r && r.t >= 3; }, 'play', 60000);
    await p.evaluate(() => window.__finish()); await T.until(async () => (await T.mode()) === 'results', 'results', 40000);
    await p.evaluate(() => { const sc = window.__scene(); sc && sc.skip && sc.skip(); }); await T.wait(1800);
    T.mark('results-to-home-shrink', { dur: 1.8, pre: 0.2, note: 'the screen shrinks into the tile (0.65 s)' });
    await T.pick('button, .btn', '^\\s*Home'); await T.until(async () => (await T.mode()) === 'menu', 'home', 8000); await T.wait(1800);
  }),
  /* the same page changes and menus with Calmer motion on, and with the OS asking for reduced motion */
  calm: () => scenario('calm', { calm: true }, async (T) => {
    const p = T.p;
    await homeBody(T, 'calm-'); await sheetBody(T, 'calm-');
    await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); window.__ptm.bodies({ lineup: '3m', seed: 1 }); setInterval(() => window.__ptm.live(1 / 30), 33); });
    T.mark('calm-home-tile-to-cover', { dur: 1.6 }); await p.evaluate(() => window.__scene().items[0].el.dispatchEvent(new CustomEvent('pick')));
    await T.until(async () => { const r = await p.evaluate(() => window.__round && window.__round()); return r && r.t >= 3; }, 'play', 60000);
  }),
  reduced: () => scenario('reduced', { reduced: true }, async (T) => {
    await homeBody(T, 'osreduced-'); await sheetBody(T, 'osreduced-');
  })
};

try {
  for (const name of ONLY){ if (!S[name]){ console.log('no scenario', name); continue; } console.log('scenario', name); try { await S[name](); } catch (e) { console.log(' failed', name, String(e).slice(0, 200)); notes.push(`${name}: failed: ${String(e).slice(0, 160)}`); } }
} finally {
  await b.close();
  if (vite){ try { process.kill(-vite.pid); } catch (e) { vite.kill(); } }
}
const mf = join(OUT, `metrics-dpr${DPR}.json`);
let prev = []; try { prev = JSON.parse(readFileSync(mf, 'utf8')).results; } catch (e) { /* (none yet) */ }
const merged = [...prev.filter(r => !results.some(x => x.id === r.id)), ...results];
writeFileSync(mf, JSON.stringify({ dpr: DPR, notes, results: merged }, null, 1));
console.log('wrote', mf, 'work folder', work);
