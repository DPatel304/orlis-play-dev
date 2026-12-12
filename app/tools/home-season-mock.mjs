/* Home seasonal mock-up shots: node tools/home-season-mock.mjs OUTDIR name1=query1 name2=query2 ... */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { launch as browser } from './draw-common.mjs';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const [outDir, ...jobs] = process.argv.slice(2); mkdirSync(outDir, { recursive: true });
const PORT = 6198, base = `http://127.0.0.1:${PORT}/`;
const profiles = [{ id: 'p1', accountId: 'a', name: 'Leo', look: { colour: 'red' } }, { id: 'p2', accountId: 'a', name: 'Mum' }];
const fam = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles, current: 'p1' };
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700, 'sky-painter': 600, 'ptero-flight': 500 };
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){ try { if ((await fetch(base)).ok) break; } catch (e){} if (i > 60) throw new Error('vite'); await new Promise(r => setTimeout(r, 500)); }
  const b = await browser();
  for (const job of jobs){
    const i = job.indexOf('='), name = job.slice(0, i), q = job.slice(i + 1);
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
    await ctx.addInitScript(({ fam, played }) => { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1'); localStorage.setItem('orlis.played', JSON.stringify(played)); }, { fam, played: PLAYED });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(base + '?debug' + (q ? '&' + q.replace(/,/g, '&') : ''));
    await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForFunction(() => [...document.querySelectorAll('.screen.home .htile.game')].slice(0, 6).every(t => t.classList.contains('covered')), null, { timeout: 90000 });
    await p.waitForTimeout(2500);
    console.log(await p.evaluate(() => [location.search, !!document.querySelector('.hseason'), !!document.querySelector('.havatar'), document.querySelector('.screen.home').className]));
    await p.screenshot({ path: resolve(outDir, name + '.jpg'), type: 'jpeg', quality: 88 });
    console.log(name, errs.length ? 'ERR ' + errs.join(' | ') : 'ok');
    await ctx.close();
  }
  await b.close();
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
