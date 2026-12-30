/* Stills of the one Orlis signature (decision 0089), to ../docs/launch/signature/:
     node tools/signature-shots.mjs
       p1..p4  the power-on intro: the hops, the landing, the logo settled, the hand-over to Home
       l1..l4  a game's launch: the hops, the landing, the card settled (the freeze screen), the game starting
       stall-1, stall-2  the launch with the CPU slowed (CDP Emulation.setCPUThrottlingRate 6) and the main thread blocked for 2 s right when the camera starts
   Starts vite on port 6199 itself and stops it afterwards. A signed-in family is faked in the page's storage. The sequence is held at exact moments with globalThis.__sigGate
   (ui/loading/launch.js: the clock does not go past it). The stall test logs whether the sting's play() was called (and when, on the sequence's clock). */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch as browser } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), docs = resolve(app, '../docs');
const PORT = 6199, base = `http://127.0.0.1:${PORT}/`;
const outDir = resolve(docs, 'launch/signature'); mkdirSync(outDir, { recursive: true });
const FAMILY = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' },
  profiles: [{ id: 'p1', accountId: 'a', name: 'Sam' }], current: 'p1' };
const log = [];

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
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  const shot = (name) => p.screenshot({ path: resolve(outDir, name), type: 'jpeg', quality: 90 });
  /* the shots of the sequence: hold it at a moment of the sequence's own clock (T seconds after the landing), then shoot */
  const hold = async (T, get) => {
    await p.evaluate((T) => { globalThis.__sigGate = T; }, T);
    await p.waitForFunction(([T, get]) => { const s = (new Function('return ' + get))()(); return s && s.T >= T - 0.001; }, [T, String(get)], { timeout: 60000, polling: 100 });
    await p.waitForTimeout(250);                           /* (the frame is painted) */
  };
  const bootSig = () => window.__scene && window.__scene() && window.__scene().sig;

  /* ---- the power-on intro ---- */
  await p.addInitScript(() => { globalThis.__sigGate = -0.75; });
  await p.goto(base + '?debug');
  await hold(-0.75, bootSig); await shot('p1.jpg');
  await hold(0.1, bootSig); await shot('p2.jpg');
  await hold(1.0, bootSig); await shot('p3.jpg');
  await p.evaluate(() => { delete globalThis.__sigGate; });
  await p.waitForSelector('.launchveil.bootveil.away', { timeout: 30000, state: 'attached' });
  await p.evaluate(() => { for (const e of document.querySelectorAll('.launchveil, .lscene')) for (const a of e.getAnimations()) { a.pause(); a.currentTime = 330; } });
  await p.waitForTimeout(300); await shot('p4.jpg');
  await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
  await p.waitForTimeout(2500);

  /* ---- a game's launch (a real pick) ---- */
  const pick = () => p.evaluate(() => window.__scene().items[4].el.dispatchEvent(new CustomEvent('pick')));
  const focus = () => p.evaluate(() => { const names = window.__scene().rows.map(r => r.items.map(i => i.g ? i.g.id : i.kind)); window.__scene().focusAt({ row: 0, col: names[0].indexOf('keep-it-up') }); });
  await focus(); await p.waitForTimeout(800);
  await p.evaluate(async () => {
    globalThis.__sigGate = -0.75;
    window.__launchMod = await import('/src/ui/loading/launch.js');
    /* (the pick's game would start the moment the card is painted, with the fake camera and the debug mouse; here it is held 3.5 s so the still card can be shot) */
    const L = window.__launchMod.launch, orig = L.landed.bind(L);
    L.landed = () => orig().then(() => new Promise(r => setTimeout(() => r(true), 3500)));
    /* the cross-fade into the game, held a third of the way through */
    new MutationObserver(() => { const v = document.querySelector('.launchveil.away'); if (v && !window.__held){ window.__held = true; for (const e of document.querySelectorAll('.launchveil, .lscene')) for (const a of e.getAnimations()) { a.pause(); a.currentTime = 330; } } })
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  await pick();
  await p.waitForSelector('.launchveil', { timeout: 20000 });
  const lSig = () => { const m = window.__launchMod; return m && m.launch.sig; };
  await hold(-0.75, lSig); await shot('l1.jpg');
  await hold(0.1, lSig); await shot('l2.jpg');
  await hold(1.15, lSig);                                  /* (the card is in; the gate stops the clock just short of 'painted') */
  await shot('l3-before-freeze.jpg');
  await p.evaluate(() => { delete globalThis.__sigGate; });
  await p.waitForSelector('.launchveil.still', { timeout: 20000 });
  await p.waitForTimeout(900); await shot('l3.jpg');
  await p.waitForFunction(() => window.__held, null, { timeout: 60000 });
  await p.waitForTimeout(200); await shot('l4.jpg');
  await p.waitForTimeout(1500);

  /* ---- the stall: CPU slowed 6x, the main thread blocked for 2 s right as the camera starts ---- */
  await p.evaluate(() => window.__home()); await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 60000 });
  await p.waitForTimeout(2500); await focus(); await p.waitForTimeout(800);
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await p.evaluate(() => {
    const L = window.__launchMod.launch, S = window.__song, P = window.__pose;
    window.__events = [];
    const ev = (what, extra = {}) => window.__events.push({ what, at: Math.round(performance.now()), T: L.sig ? +L.sig.T.toFixed(3) : null, ...extra });
    const shot = S.shot.bind(S); S.shot = (id) => { ev('sting play() called', { id }); return shot(id); };
    const wake = P.wake.bind(P);
    P.wake = (...a) => {
      ev('camera start (pose.wake) called', { cover: !!document.querySelector('.launchveil.still'), card: !!document.querySelector('.launchveil .loadcard') });
      console.log('WAKE');
      const t0 = performance.now(); while (performance.now() - t0 < 2000){ /* the tracker starting: the main thread is blocked */ }
      ev('block over');
      return wake(...a);
    };
    /* what the frame clock does: every sequence frame's time, to see whether the landing was drawn */
    const proto = window.__launchMod.Signature.prototype, step = proto.step; window.__Ts = [];
    proto.step = function(){ window.__Ts.push(+this.T.toFixed(4)); return step.call(this); };
  });
  /* A screenshot waits for the blocked main thread, so what is on screen DURING the block is taken from the compositor: a screencast (frames the browser process makes) */
  const t0 = Date.now(); const frames0 = []; let wakeAt = null, overAt = null;
  cdp.on('Page.screencastFrame', async (f) => { frames0.push({ at: Date.now() - t0, data: f.data }); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {} });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, everyNthFrame: 1 });
  p.on('console', (m) => { if (m.text() === 'WAKE' && wakeAt === null) wakeAt = Date.now() - t0; });
  await pick();
  await p.waitForFunction(() => window.__events && window.__events.some(e => e.what === 'block over'), null, { timeout: 120000, polling: 250 });
  overAt = Date.now() - t0;
  await cdp.send('Page.stopScreencast');
  await p.waitForTimeout(500);
  /* the frames that arrived while the main thread was blocked (from the camera start to the end of the 2 s block, the page's own wall clock) */
  const during = frames0.filter(f => f.at >= wakeAt + 100 && f.at <= wakeAt + 2000);
  const results = { wakeAt, overAt, screencastFrames: frames0.length, framesDuringBlock: during.length, duringAt: during.map(f => f.at) };
  if (during.length){
    writeFileSync(resolve(outDir, 'stall-1.jpg'), Buffer.from(during[0].data, 'base64'));
    writeFileSync(resolve(outDir, 'stall-2.jpg'), Buffer.from(during[during.length - 1].data, 'base64'));
  }
  const events = await p.evaluate(() => window.__events);
  const anim = await p.evaluate(() => ({ still: !!document.querySelector('.launchveil.still') || !!document.querySelector('.launchveil.away'), mode: window.__mode() }));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const Ts = await p.evaluate(() => window.__Ts);
  const steps = Ts.slice(1).map((t, i) => +(t - Ts[i]).toFixed(4));
  const frames = { drawn: Ts.length, first: Ts[0], last: Ts[Ts.length - 1], maxStep: Math.max(...steps), landingFrameDrawn: Ts.some(t => t >= -0.04 && t <= 0.05), aroundLanding: Ts.filter(t => t > -0.1 && t < 0.1) };
  const report = { events, frames, screenshots: results, after: anim, errors: errs };
  writeFileSync(resolve(outDir, 'stall-log.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await b.close();
} finally { try { process.kill(-vite.pid); } catch (e) {} }
