/* g2 (Home with the three presents) and g3 (a present in a real Pop Party round) of the weekly-gifts mock-up (decision 0106; see tools/gifts-mock.mjs).
   Both load the REAL app (vite on port 6411 and a temp Orlis Server with a faked family: docs/screens-mock/world.mjs) and draw over it with injected DOM and canvases.
   Capture only: no app code is changed, nothing is written outside docs/gifts-mock/. */
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './draw-common.mjs';
import { startWorld, appPage, VW, VH, BASE } from '../../docs/screens-mock/world.mjs';
import { VIRTUAL } from '../../docs/screens-mock/virtual.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700, 'sky-painter': 600, 'ptero-flight': 500 };

/* ------------------------------------------------------------------ g2: Home ------------------------------------------------------------------ */
/* Home's own first row is the one Play row. On the first open of a new week a row of its own goes above it: three of this week's featured games' covers, each with a wrapped
   present on it. The row is the real tiles (cloned from Home's own, so the covers, the lit tile with its pop-out and the "Get" pill are the app's); the presents are canvases. */
async function g2(b, w, out, Q){
  const { ctx, p } = await appPage(b, w, { current: 'Mia', played: PLAYED });
  await p.evaluate(() => document.querySelector('.chsplash')?.remove());          /* (the challenges splash is what the gifts replace, 0106) */
  await p.waitForTimeout(600);
  await p.evaluate(async () => {
    const art = await import('/tools/gifts-mock-art.js'), { color } = await import('/src/games/assets/palette.js');
    const home = document.querySelector('.screen.home'), secs = [...home.querySelectorAll('.hsec')];
    home.querySelector('.chpill')?.remove();                                         /* (and so is the star pill: 0106) */
    const tiles = [...home.querySelectorAll('.htile')];
    const pop = tiles[0], beat = tiles.find(t => (t.getAttribute('aria-label') || '') === 'Get Beat Bounce'), disc = tiles.find(t => t.classList.contains('disc'));
    const rocket = tiles[1], keep = tiles[2], leaf = tiles[3];
    /* a row of its own, first, with no title (as the Play row has none): the old rows each move one place down */
    const sec = secs[0].cloneNode(false); sec.className = 'hsec cur'; sec.style.cssText = secs[0].style.cssText;
    const row = document.createElement('div'); row.className = 'hrow'; sec.appendChild(row);
    secs.forEach((s) => { s.style.setProperty('--y', String(+s.style.getPropertyValue('--y') + 46.5)); s.classList.remove('cur'); });
    secs[0].classList.add('peeking'); secs[1].classList.remove('peeking'); secs[1].classList.add('away');
    secs[0].parentNode.insertBefore(sec, secs[0]);
    /* tile 1: Pop Party (lit, with its balloons: the family has it) */
    const t1 = pop.cloneNode(true); row.appendChild(t1);
    pop.classList.remove('on', 'kfocus'); pop.style.translate = ''; pop.querySelector('.popl')?.remove();
    /* tile 2: a game the family does not have (its "Get" pill stays) */
    const t2 = beat.cloneNode(true); t2.classList.remove('on', 'kfocus'); row.appendChild(t2);
    /* tile 3: any game: a plain Orlis tile (the Discover tile's own look) with a fan of mini covers */
    const t3 = disc.cloneNode(true); t3.classList.remove('on', 'kfocus'); [...t3.children].forEach(k => { if (!k.classList.contains('tdim') && !k.classList.contains('fill')) k.remove(); }); row.appendChild(t3);
    const covers = await Promise.all([rocket, keep, leaf].map(t => new Promise(res => { const m = /url\("?([^")]+)"?\)/.exec(getComputedStyle(t).backgroundImage); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = m ? m[1] : ''; })));
    /* the presents: a canvas over each tile */
    const dress = (t, item, paper, tilt, fan, yb = 480, size = 310) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 640; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:6;'; t.appendChild(cv);
      const c = cv.getContext('2d');
      if (fan){
        t.style.backgroundImage = 'none'; t.style.background = `linear-gradient(150deg, ${color('thing.purple', 'shade')}, ${color('night.hills')})`;
        covers.forEach((im, i) => { if (!im) return; c.save(); c.translate(320 + (i - 1) * 190, 230 + Math.abs(i - 1) * 30); c.rotate((i - 1) * 0.22); c.shadowColor = color('night.shade') + '99'; c.shadowBlur = 24; c.shadowOffsetY = 10; art.rr(c, -118, -118, 236, 236, 26); c.fillStyle = color('earth.snow'); c.fill(); c.shadowColor = 'transparent'; c.save(); art.rr(c, -118, -118, 236, 236, 26); c.clip(); c.drawImage(im, -118, -118, 236, 236); c.restore(); c.lineWidth = 7; c.strokeStyle = color('shade.ink'); art.rr(c, -118, -118, 236, 236, 26); c.stroke(); c.restore(); });
      }
      art.present(c, 320, fan ? 590 : yb, fan ? 270 : size, { paper, item, tilt, glow: 0.2 });
    };
    dress(t1, 'party-hat', 'thing.purple', -0.07);
    dress(t2, 'star-glasses', 'thing.orange', 0.06, false, 425, 290);
    dress(t3, 'sun-hat', 'thing.teal', -0.04, true);
    [t1, t2, t3].forEach(t => { t.style.position = t.style.position || ''; });
  });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: join(out, 'g2-home-presents.jpg'), type: 'jpeg', quality: Q });
  await ctx.close();
}

/* ------------------------------------------------------------------ g3: in a round ------------------------------------------------------------------ */
/* A real Pop Party round (four scripted bodies through the app's own tracker, the page's clock stepped by hand as docs/screens-mock/pause.mjs does), at a calm moment: the
   shell draws the present over the game (so no game needs code for it): it floats in from the top and a child's hand orb (the game's own) reaches up for it. */
async function g3(b, out, Q){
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
  const started = p.evaluate(() => window.__ptm.start({ lineup: '4m', seed: 3, id: 'pop-party' }));
  for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise((r) => setTimeout(() => r(false), 0))])) break; }
  await started;
  const start = () => p.evaluate(() => { const s = window.__start && window.__start(); return s ? { went: s.went } : null; });
  const tick = async () => { await p.evaluate(() => { const s = window.__start && window.__start(); if ((!s || !s.went) && window.__mode() !== 'results') window.__ptm.live(1 / 30); }); await pump(2); };
  for (let g = 0; g < 4000; g++){ const s = await start(); if (!s || s.went) break; await tick(); }
  await pump(60 * Number(process.env.G3_PUMP || 14));
  /* the shell's present (drawn over the game): the pink child's hand orb is the game's own; the present hangs just above it, wobbling down from the top on a dotted path */
  await p.evaluate(async () => {
    const art = await import('/tools/gifts-mock-art.js'), { color } = await import('/src/games/assets/palette.js'), { pose } = await import('/src/tracking/pose.js');
    const W = innerWidth, H = innerHeight, hands = pose.players[3].hands, hs = [hands.left, hands.right].filter(Boolean).sort((p, q) => Math.abs(p.x - 0.55) - Math.abs(q.x - 0.55)), hand = hs[0];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99;'; document.body.appendChild(cv);
    const c = cv.getContext('2d'), hx = hand.x * W, hy = hand.y * H, px = hx + 6, py = hy - 55;
    /* the way it came: a few soft dots curving down from the top */
    c.fillStyle = color('earth.snow'); for (let i = 0; i < 9; i++){ const t = i / 9, x = px + 260 * (1 - t) * (1 - t) - 40 * Math.sin(t * 3), y = py - 190 - (1 - t) * 520; c.globalAlpha = 0.25 + 0.5 * t; c.beginPath(); c.arc(x, y, 6 + 6 * t, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    /* a soft glow behind the present, and sparkles */
    const g = c.createRadialGradient(px, py - 120, 20, px, py - 120, 260); g.addColorStop(0, color('earth.snow') + 'aa'); g.addColorStop(1, color('earth.snow') + '00'); c.fillStyle = g; c.beginPath(); c.arc(px, py - 120, 260, 0, 7); c.fill();
    art.present(c, px, py, 190, { paper: 'thing.purple', item: 'party-hat', tilt: -0.08, shadow: false });
    art.sparkle(c, px - 150, py - 200, 24, 'earth.snow', 0.2); art.sparkle(c, px + 140, py - 250, 30, 'earth.snow', 0); art.sparkle(c, px + 170, py - 110, 18, 'earth.snow', 0.3);
    window.__hand = [hx, hy];
  });
  console.log('hand', JSON.stringify(await p.evaluate(() => window.__hand)));
  await p.screenshot({ path: join(out, 'g3-in-round.jpg'), type: 'jpeg', quality: Q });
  await p.close();
}

export async function run({ out, quality, names, want }){
  const world = await startWorld(), b = await launch();
  try {
    if (want('g3')) await g3(b, out, quality);
    if (want('g2')) await g2(b, world, out, quality);
  } finally { await b.close(); await world.stop(); }
}
