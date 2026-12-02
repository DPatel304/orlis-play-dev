/* Shared by draw-bench.mjs (speed) and draw-pixels.mjs (pictures): the browser, and getting each game to a round worth drawing.
   prepare(browser, name, { virtual }) returns a page where `window.__bench` is { step(dt, W, H), draw(c, W, H) } for that game.
   Names: the play games (PLAY), 'create' (Cubo's Create, the "where shall we play" carousel), 'lkp@5', 'lkp@150', 'lkp@400' (Last Known Position, that many
   seconds in).
   virtual: the page's clock is replaced by one that moves only when pumped (timers, animation frames, performance.now, Date.now), and Math.random is a
   seeded generator, so two runs of the same code make the same pictures. Used by draw-pixels.mjs. */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');

export const URL = process.env.DRAW_URL || 'http://127.0.0.1:5191/';
export const PLAY = ['pop-party', 'sky-painter', 'sleepy-bear', 'rocket-race', 'leaf-pile', 'stack-it-high', 'animal-gym', 'keep-it-up', 'ptero-flight', 'save-the-harvest', 'cubions-long-way-home'];
export const EXTRA = ['create', 'castle-defense', 'lkp@5', 'lkp@150', 'lkp@400'];
export const ALL = [...PLAY, ...EXTRA];

export const launch = (chrome) => chromium.launch({ executablePath: chrome || process.env.CHROME || undefined, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });

/* the page's clock, moved by hand: window.__pump(frames) runs that many 60 Hz frames (due timers first, then the animation-frame callbacks) */
const VIRTUAL = () => {
  let now = 1000, id = 1; const timers = new Map(); let rafs = [];
  const seed = (s) => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  window.__seed = (s) => { Math.random = seed(s); };
  window.__seed(1);
  performance.now = () => now; Date.now = () => 1.7e12 + now;
  window.setTimeout = (fn, ms = 0, ...a) => { const i = id++; timers.set(i, { fn, at: now + Math.max(0, +ms || 0), a, every: 0 }); return i; };
  window.setInterval = (fn, ms = 0, ...a) => { const i = id++; timers.set(i, { fn, at: now + Math.max(1, +ms || 0), a, every: Math.max(1, +ms || 0) }); return i; };
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
  window.requestAnimationFrame = (cb) => { const i = id++; rafs.push([i, cb]); return i; };
  window.cancelAnimationFrame = (i) => { rafs = rafs.filter(r => r[0] !== i); };
  window.__pump = (frames = 1) => {
    for (let f = 0; f < frames; f++){
      now += 1000 / 60;
      for (;;){
        let best = null, bi = 0; for (const [i, t] of timers) if (t.at <= now && (!best || t.at < best.at || (t.at === best.at && i < bi))){ best = t; bi = i; }
        if (!best) break;
        if (best.every) best.at += best.every; else timers.delete(bi);
        try { best.fn(...best.a); } catch (e) { console.error(e); }
      }
      const run = rafs; rafs = [];
      for (const [, cb] of run){ try { cb(now); } catch (e) { console.error(e); } }
    }
  };
};

/* virtual only: pump frames until the test in the page is true */
async function until(p, fn, arg, label, max = 6000){
  for (let i = 0; i < max; i++){
    if (await p.evaluate(fn, arg)) return i;
    await p.evaluate(() => window.__pump(1));
    if (i % 20 === 19) await p.waitForTimeout(5);        /* (real time for things the page waits on that are not timers: loading) */
  }
  throw new Error('never happened: ' + label);
}

export async function prepare(b, g, { virtual = false, url = URL, init = '' } = {}){
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('  pageerror', g, e.message.slice(0, 160)));
  if (init) await p.addInitScript(init);
  if (virtual) await p.addInitScript(`(${VIRTUAL})()`);
  const wait = async (fn, arg, label) => { if (virtual) await until(p, fn, arg, label); else await p.waitForFunction(fn, arg, { timeout: 60000 }); };
  if (g.startsWith('lkp')){
    await p.goto(url + 'tools/lkp-shots.html');
    await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
    const to = +g.split('@')[1];
    await p.evaluate((to) => {
      window.__start(2); window.__to(to);
      const inst = window.__inst;
      /* (lkp-shots.html's own stepping: the crew never runs out of health) */
      window.__bench = { step: (dt, W, H) => { inst.step(dt, W, H); inst.crew.forEach(r => { r.hp = r.max; }); }, draw: (c, W, H) => inst.draw(c, W, H) };
    }, to);
    return p;
  }
  if (g === 'create'){
    await p.goto(url + '?splash=0&fx=0');
    await wait(() => window.__go && window.__mode && window.__mode() !== 'boot', null, 'app boot');
    await p.evaluate(() => window.__go.toCreate());
    if (virtual) await p.evaluate(() => window.__pump(120)); else await p.waitForTimeout(1500);
    await p.keyboard.press('Enter');                   /* (the remote's OK starts Cubo's Create: the "Where shall we play?" carousel) */
    if (virtual) await p.evaluate(() => window.__pump(150)); else await p.waitForTimeout(2500);
    await p.evaluate(() => { const s = window.__scene(); window.__bench = { step: (dt) => s.tick(dt), draw: (c, W, H) => s.draw(c, W, H) }; });
    return p;
  }
  await p.goto(`${url}?game=${g}&fx=0&splash=0`);
  await wait(() => window.__pose && window.__go && window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()), null, 'game page');
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  if (virtual){
    await p.evaluate((g) => { window.__seed(1); window.__startDone = false; window.__ptm.start({ lineup: '4m', seed: 1, id: g }).then(() => { window.__startDone = true; }); }, g);
    await wait(() => window.__startDone, null, 'round start');
    await p.evaluate(() => { window.__seed(2); window.__ptm.ff(20); const inst = window.__round(); window.__bench = { step: (dt, W, H) => inst.step(dt, W, H), draw: (c, W, H) => inst.draw(c, W, H) }; });
  } else {
    await p.evaluate(async (g) => { await window.__ptm.start({ lineup: '4m', seed: 1, id: g }); window.__ptm.ff(20); const inst = window.__round(); window.__bench = { step: (dt, W, H) => inst.step(dt, W, H), draw: (c, W, H) => inst.draw(c, W, H) }; }, g);
  }
  return p;
}
