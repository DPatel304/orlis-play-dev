/* Stills of the profile (hamburger) menu and of Settings scrolled to its Testing group, of the REAL app, 1920x1080:
     node tools/menu-stills.mjs <out dir> <tag: before|after> [--port 6541]
   Capture only. Starts vite itself; a signed-in owner is faked in the page's storage (as tools/home-calm-shots.mjs does). */
import { spawn } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { launch as browser } from './draw-common.mjs';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [out, tag] = process.argv.slice(2), pi = process.argv.indexOf('--port'), PORT = pi < 0 ? 6541 : +process.argv[pi + 1], base = `http://127.0.0.1:${PORT}/`;
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){ try { if ((await fetch(base)).ok) break; } catch (e){} if (i > 60) throw new Error('vite did not start'); await sleep(500); }
  const b = await browser();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
  await ctx.addInitScript(({ fam, played }) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1'); localStorage.setItem('orlis.played', JSON.stringify(played)); } catch (e) {} },
    { fam: { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles: [{ id: 'p1', accountId: 'a', name: 'Mum' }], current: 'p1' }, played: { 'pop-party': 1000, 'rocket-race': 900 } });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('pageerror', String(e)));
  await p.goto(base + '?debug');
  await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('.hme').dispatchEvent(new CustomEvent('pick'))); await p.waitForTimeout(900);
  await p.screenshot({ path: join(out, `menu-${tag}.jpg`), type: 'jpeg', quality: 88 });
  await p.evaluate(() => [...document.querySelectorAll('.sheetitem')].find(b => /Settings/.test(b.textContent)).dispatchEvent(new CustomEvent('pick'))); await p.waitForTimeout(900);
  await p.evaluate(() => { const c = document.querySelector('.setcard'); const g = [...c.querySelectorAll('.setgroup')].find(x => /Testing/.test(x.textContent)); (g || c.lastElementChild).scrollIntoView({ block: 'start' }); });
  await p.waitForTimeout(500);
  await p.screenshot({ path: join(out, `settings-testing-${tag}.jpg`), type: 'jpeg', quality: 88 });
  await b.close();
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
