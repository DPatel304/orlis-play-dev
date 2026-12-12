/* Pictures of Home dressed for each season (ui/home-season.js), to OUTDIR:  node tools/home-season-shots.mjs OUTDIR [spring,summer,autumn,winter,off]
   For each: Home with the Play row focused (<season>.jpg) and with the next row focused (<season>-row2.jpg). Starts vite on port 6198 itself. */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { launch as browser } from './draw-common.mjs';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const outDir = resolve(process.argv[2] || resolve(app, '../docs/home/seasons')); mkdirSync(outDir, { recursive: true });
const seasons = (process.argv[3] || 'spring,summer,autumn,winter,off').split(',');
const PORT = 6198, base = `http://127.0.0.1:${PORT}/`;
const profiles = [{ id: 'p1', accountId: 'a', name: 'Leo', look: { colour: 'pink' } }, { id: 'p2', accountId: 'a', name: 'Mum' }];
const fam = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles, current: 'p1' };
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700, 'sky-painter': 600, 'ptero-flight': 500 };
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
let bad = 0;
try {
  for (let i = 0; ; i++){ try { if ((await fetch(base)).ok) break; } catch (e){} if (i > 60) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
  const b = await browser();
  for (const season of seasons){
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
    await ctx.addInitScript(({ fam, played, season }) => { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1'); localStorage.setItem('orlis.played', JSON.stringify(played)); localStorage.setItem('orlis.homeSeason', season); }, { fam, played: PLAYED, season });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(base + '?debug' + (process.env.HOMEMOCK ? '&homemock=' + process.env.HOMEMOCK : ''));
    await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForFunction(() => [...document.querySelectorAll('.screen.home .htile.game')].slice(0, 6).every(t => t.classList.contains('covered')), null, { timeout: 90000 });
    if (season !== 'off') await p.waitForFunction(() => document.querySelector('.screen.home.dressed'), null, { timeout: 30000 }).catch(() => { bad++; console.log(season, 'NOT DRESSED'); });
    await p.waitForTimeout(2500);
    await p.screenshot({ path: resolve(outDir, (process.env.HOMEMOCK || '') + season + '.jpg'), type: 'jpeg', quality: 88 });
    await p.evaluate(() => window.__scene().focusAt({ row: 1, col: 0 }, { remote: true })); await p.waitForTimeout(1400);
    await p.screenshot({ path: resolve(outDir, (process.env.HOMEMOCK || '') + season + '-row2.jpg'), type: 'jpeg', quality: 88 });
    console.log(season, errs.length ? 'ERRORS ' + errs.join(' | ') : 'ok'); if (errs.length) bad++;
    await ctx.close();
  }
  await b.close();
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
if (bad) process.exitCode = 1;
