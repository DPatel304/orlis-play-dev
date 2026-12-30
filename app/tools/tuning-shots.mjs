/* Pictures of Settings > Tuning and Settings > Testing > Speed check (docs/tuning/*.png, 1280 wide), taken in headless Chromium against the dev server
   (cd app && npx vite --port 5191 --strictPort). The page is made to think the owner is signed in (the screens are owner only).

     node tools/tuning-shots.mjs tuning            # the Tuning screen, with two sliders moved, and the Settings > Testing rows
     node tools/tuning-shots.mjs speed [--games a,b] [--secs 3]   # the Speed check: the start card, the running panel, the result card (all ten games, 20 s each: about 5 minutes)

   Frame rates in headless Chromium mean nothing: the pictures are for the layout. */
import { launch, URL } from './draw-common.mjs';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, '../../docs/tuning');
mkdirSync(OUT, { recursive: true });
const what = process.argv[2] || 'tuning';
const si = process.argv.indexOf('--secs');
const secs = si > 0 ? +process.argv[si + 1] : null;
const gi = process.argv.indexOf('--games');
const games = gi > 0 ? process.argv[gi + 1].split(',') : null;

const b = await launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
p.on('console', m => { if (m.type() === 'error') console.log('console.error', m.text().slice(0, 300)); });
p.on('pageerror', e => console.log('pageerror', (e.stack || e.message).slice(0, 600)));
/* (stored before the page loads: the app reads it at start) */
await p.addInitScript(() => { localStorage.setItem('orlis.account', JSON.stringify({ token: 'shots', server: { url: 'http://127.0.0.1:1', id: 'x', name: 'x' }, account: { id: 'o', email: 'owner@example.com', role: 'owner' }, household: { id: 'h', name: 'Home' }, profiles: [], current: null })); });
await p.goto(URL + '?splash=0&fx=0');
await p.waitForFunction(() => window.__go && window.__mode && window.__mode() !== 'boot', null, { timeout: 60000 });
const settings = async () => {
  await p.evaluate(async () => { const m = await import('/src/ui/profiles/settings.js'); m.openProfileSheet({}); });
  await p.locator('.sheetitem', { hasText: 'Settings' }).click();
  await p.waitForSelector('.setrow');
};

if (what === 'tuning'){
  await settings();
  await p.evaluate(() => { [...document.querySelectorAll('.setrow')].find(r => r.textContent.startsWith('Tuning')).scrollIntoView({ block: 'start' }); window.scrollBy(0, 0); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${OUT}/settings-testing.png` });
  await p.locator('.setrow', { hasText: 'Tuning' }).locator('.setbtn').click();
  await p.waitForSelector('.tunerow');
  const move = (label, v) => p.evaluate(([label, v]) => {
    const r = [...document.querySelectorAll('.tunerow')].find(x => x.querySelector('.setname').firstChild.textContent === label);
    const s = r.querySelector('input'); s.value = v; s.dispatchEvent(new Event('input', { bubbles: true }));
  }, [label, v]);
  await move('Orb smoothing at rest', 1.2);
  await move('Trail length', 0.5);
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${OUT}/tuning.png` });
  /* the Pop Party and Keep It Up groups, one slider moved */
  await move('Balloons rise speed', 1.4);
  await p.evaluate(() => { const g = [...document.querySelectorAll('.setgroup')].find(x => x.textContent === 'Pop Party'); g.scrollIntoView(); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${OUT}/tuning-games.png` });
  console.log('saved tuning shots');
} else {
  await settings();
  await p.evaluate(() => { document.querySelector('.setscreen').scrollTop = 99999; });
  await p.locator('.setrow', { hasText: 'Speed check' }).locator('.setbtn').click();
  await p.waitForSelector('.speedintro');
  await p.screenshot({ path: `${OUT}/speedcheck-start.png` });
  if (games) await p.evaluate((g) => { window.__speedGames = g; }, games);
  if (secs) await p.evaluate((n) => { window.__speedSecs = n; }, secs);
  await p.locator('.speedscreen .setbtn.go').click();
  await p.waitForSelector('.speedpanel');
  await p.waitForFunction(() => /left in this game/.test(document.querySelector('.speedpanel .spleft').textContent), null, { timeout: 90000 });
  await p.waitForTimeout(secs ? 500 : 6000);
  await p.screenshot({ path: `${OUT}/speedcheck-running.png` });
  try { await p.waitForSelector('.speedresult', { timeout: 600000 }); }
  catch (e){ console.log('no result card; the page says:', (await p.evaluate(() => document.body.innerText)).slice(0, 600)); await p.screenshot({ path: `${OUT}/speedcheck-stuck.png` }); throw e; }
  await p.waitForTimeout(500);
  await p.setViewportSize({ width: 1280, height: 1300 });      /* (the card is taller than the screen: the whole of it in one picture) */
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${OUT}/speedcheck-result.png` });
  console.log(await p.evaluate(() => document.querySelector('.speedtext').textContent));
}
await b.close();
