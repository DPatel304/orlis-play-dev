/* Stills of the last screens in the new look (decisions 0100, 0102; the owner approved the same look for them, 2026-12-04/05): Settings, the profile sheet, sign-in, Who's playing?, make an account,
   the server finding screens and the red pop-up. From the real app. Capture only; nothing in the app changes.
     node tools/more-shots.mjs [--tag before|after|mock] [--dpr 1,2] [--css file.css] [--only profile,settings,signin,make,who,finding,asleep,error] [--out ../docs/screens-built/more]   (run from app/)
   --css injects a style sheet into every page (the mock-up: the proposed look on the old markup). Output names: <tag>-<scene>@<dpr>x.jpg.
   Uses vite on port 6411 and a temp Orlis Server with a faked family (docs/screens-mock/world.mjs). Playwright: PLAYWRIGHT_PATH or /opt/node-tools. */
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync } from 'node:fs';
import { launch } from './draw-common.mjs';
import { startWorld, VW, VH, BASE, SERVER } from '../../docs/screens-mock/world.mjs';

const here = dirname(fileURLToPath(import.meta.url)), repo = resolve(here, '../..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), opt('out', resolve(repo, 'docs/screens-built/more')));
const TAG = opt('tag', 'after'), DPRS = opt('dpr', '1,2').split(',').map(Number), only = opt('only', '').split(',').filter(Boolean);
const CSS = opt('css', null) ? readFileSync(resolve(process.cwd(), opt('css')), 'utf8') : null;
const want = (k) => !only.length || only.includes(k);
mkdirSync(OUT, { recursive: true });
const TAURI = () => { window.__TAURI__ = { core: { invoke: async (c) => { if (c === 'find_servers') return window.__servers || []; throw new Error('no ' + c); } } }; };

async function plain(b, w, dpr, { servers = true, delayHello = 0, current = undefined } = {}){
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: dpr });
  await ctx.addInitScript(({ servers }) => { try { localStorage.setItem('orlis.beta', '1'); } catch (e) {} window.__servers = servers; }, { servers: servers ? [{ url: SERVER, name: w.hello.name, id: w.hello.id }] : [] });
  await ctx.addInitScript(TAURI);
  if (delayHello) await ctx.route('**/api/hello', async (r) => { await new Promise(x => setTimeout(x, delayHello)); r.continue(); });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('pageerror', String(e).slice(0, 200)));
  await p.goto(BASE + '?debug');
  return { ctx, p };
}
const css = async (p) => { if (CSS) await p.addStyleTag({ content: CSS }); };

async function main(){
  const w = await startWorld(), b = await launch();
  const shot = async (p, scene, dpr) => { const f = join(OUT, `${TAG}-${scene}@${dpr}x.jpg`); await p.waitForTimeout(500); await p.screenshot({ path: f, type: 'jpeg', quality: 90 }); console.log(f.split('/').pop(), Math.round(statSync(f).size / 1024) + ' KB'); };
  try {
    for (const dpr of DPRS){
      if (want('profile') || want('settings') || want('error')){
        const { ctx, p } = await appPageDpr(b, w, dpr);
        await css(p);
        if (want('error')){
          await p.evaluate(async () => { const t = await import('/src/toolbox/toast.js'); t.toast('We couldn’t reach your Orlis. Check the Wi-Fi and try again.', { bad: true, ms: 60000 }); });
          await shot(p, 'error', dpr);
          await p.evaluate(async () => { const t = await import('/src/toolbox/toast.js'); t.toast('Sent!', { ms: 60000 }); });
          await shot(p, 'toast', dpr);
          await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
        }
        await p.click('.hme'); await p.waitForSelector('.hsheet'); await p.waitForTimeout(700);
        if (want('profile')) await shot(p, 'profile', dpr);
        if (want('settings')){
          await p.click('.hsheet .sheetitem:has-text("Settings")'); await p.waitForSelector('.setscreen'); await p.waitForTimeout(700);
          await shot(p, 'settings-top', dpr);
          await p.evaluate(() => { const g = [...document.querySelectorAll('.setgroup')].find(x => /testing/i.test(x.textContent)); g.scrollIntoView({ block: 'start' }); });
          await shot(p, 'settings-testing', dpr);
          await p.evaluate(() => { const s = document.querySelector('.setscreen'); s.scrollTop = s.scrollHeight; });
          await shot(p, 'settings-end', dpr);
        }
        await ctx.close();
      }
      if (want('signin') || want('make')){
        const { ctx, p } = await plain(b, w, dpr);
        await p.waitForSelector('.acctform', { timeout: 30000 }); await css(p); await p.waitForTimeout(1200);
        await p.fill('.acctform input[type=email]', 'mum@example.com');
        if (want('signin')) await shot(p, 'signin', dpr);
        await p.keyboard.press('Enter'); await p.waitForSelector('.acctform input[type=password]'); await p.waitForTimeout(500);
        await p.fill('.acctform input[type=password]', 'wrong-pass');
        await p.keyboard.press('Enter'); await p.waitForSelector('.formmsg.bad', { timeout: 15000 }); await p.waitForTimeout(300);
        if (want('signin')) await shot(p, 'signin-error', dpr);
        await ctx.close();
      }
      if (want('make')){
        const { ctx, p } = await plain(b, w, dpr);
        await p.waitForSelector('.acctform', { timeout: 30000 }); await css(p);
        await p.fill('.acctform input[type=email]', 'new.person@example.com'); await p.keyboard.press('Enter');
        await p.waitForSelector('.acctform input[type=password]'); await p.fill('.acctform input[type=password]', 'a-good-password-1'); await p.waitForTimeout(700);
        await shot(p, 'make', dpr);
        await ctx.close();
      }
      if (want('who')){
        const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: dpr });
        await ctx.addInitScript(({ fam, servers }) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.beta', '1'); } catch (e) {} window.__servers = servers; }, { fam: w.fam(null), servers: [{ url: SERVER, name: w.hello.name, id: w.hello.id }] });
        await ctx.addInitScript(TAURI);
        const p = await ctx.newPage(); p.on('pageerror', e => console.log('pageerror', String(e).slice(0, 200)));
        await p.goto(BASE + '?debug'); await p.waitForSelector('.whotiles', { timeout: 60000 }); await css(p); await p.waitForTimeout(1500);
        await shot(p, 'who', dpr);
        await ctx.close();
      }
      if (want('finding')){
        const { ctx, p } = await plain(b, w, dpr, { delayHello: 60000 });
        await p.waitForSelector('.finding', { timeout: 30000 }); await css(p); await p.waitForTimeout(800);
        await shot(p, 'finding', dpr);
        await ctx.close();
      }
      if (want('asleep')){
        const { ctx, p } = await plain(b, w, dpr, { servers: false });
        await p.waitForSelector('.napcubo', { state: 'attached', timeout: 30000 }); await css(p); await p.waitForTimeout(800);
        await shot(p, 'asleep', dpr);
        await ctx.close();
      }
    }
  } finally { await b.close(); await w.stop(); }
}
async function appPageDpr(b, w, dpr){
  /* appPage at a given device pixel ratio (world.mjs fixes it at 1): the same steps */
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: dpr });
  await ctx.addInitScript(({ fam, servers }) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.beta', '1'); localStorage.setItem('orlis.lastGame', 'pop-party'); } catch (e) {} window.__servers = servers; },
    { fam: w.fam(w.profile('Mum').id), servers: [{ url: SERVER, name: w.hello.name, id: w.hello.id }] });
  await ctx.addInitScript(TAURI);
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('pageerror', String(e).slice(0, 200)));
  await p.goto(BASE + '?debug');
  await p.waitForFunction(() => window.__mode && ['who', 'menu'].includes(window.__mode()), null, { timeout: 60000 });
  if (await p.evaluate(() => window.__mode()) === 'who'){ await p.waitForTimeout(1500); await p.evaluate(() => window.__go.toMenu()); }
  await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500);
  return { ctx, p };
}
main().catch(e => { console.error(e); process.exit(1); });
