/* One still: Pop Party's launch card (decision 0089), the picture the new round start (0091) follows, for the first frames of docs/round-start/real/pop-party-start.mp4.
     node tools/round-start-card.mjs [out.jpg]      (default ../docs/round-start/real/launch-card.jpg)
   Starts vite on port 6198 itself. Picks Pop Party on Home as signature-shots.mjs does, holds the sequence on its own clock until the card has settled, and shoots. */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { launch as browser } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const out = resolve(process.argv[2] || resolve(app, '../docs/round-start/real/launch-card.jpg'));
mkdirSync(dirname(out), { recursive: true });
const PORT = 6198, base = `http://127.0.0.1:${PORT}/`;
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
  await p.goto(base + '?debug');
  await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
  await p.waitForTimeout(2500);
  await p.evaluate(() => { const names = window.__scene().rows.map(r => r.items.map(i => i.g ? i.g.id : i.kind)); window.__scene().focusAt({ row: 0, col: names[0].indexOf('pop-party') }); });
  await p.waitForTimeout(800);
  /* (the pick's game would start the moment the card is painted; here it is held 6 s so the still card can be shot) */
  await p.evaluate(async () => {
    window.__launchMod = await import('/src/ui/loading/launch.js');
    const L = window.__launchMod.launch, orig = L.landed.bind(L);
    L.landed = () => orig().then(() => new Promise(r => setTimeout(() => r(true), 6000)));
  });
  await p.evaluate(() => window.__scene().items[0].el.dispatchEvent(new CustomEvent('pick')));      /* (the first tile of the first row is Pop Party) */
  await p.waitForSelector('.launchveil.still', { timeout: 30000 });
  await p.waitForTimeout(900);
  await p.screenshot({ path: out, type: 'jpeg', quality: 90 });
  console.log('wrote', out);
  await b.close();
} finally { try { process.kill(-vite.pid); } catch (e) {} }
