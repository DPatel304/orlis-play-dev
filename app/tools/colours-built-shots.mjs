/* Stills of the BUILT colour pick (decision 0108), from the real app: docs/colours-built/. Capture only; nothing in the app changes.
     cd app && node tools/colours-built-shots.mjs [--only wardrobe,five,howto] [--out ../docs/colours-built]
   wardrobe  a1-wardrobe-colour-row, a2-wardrobe-purple-cubo   Customise Cubo as a child opens it (Cubo's face in the profile sheet): the colour row under Cubo, the light on green (Cubo previews it), then purple picked
   five      a3-five-cubos                                     the five player colours side by side (a canvas page: tools/colours-objects.html?what=five)
   howto     a4-how-to-play-purple, a5-how-to-play-clash       a real round of Pop Party on the virtual clock, four children in view: the child chosen in "Who's playing?" is purple and keeps it; then the chosen child is green and
                                                               the seat that would have been green by default gives way to the nearest free colour. Each also after GO (the pills)
   Uses vite on port 6411 and a temp Orlis Server with a faked family (docs/screens-mock/world.mjs), the page's own virtual clock for the rounds. Playwright: PLAYWRIGHT_PATH or /opt/node-tools. */
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './draw-common.mjs';
import { startWorld, appPage, VW, VH, BASE } from '../../docs/screens-mock/world.mjs';
import { VIRTUAL } from '../../docs/screens-mock/virtual.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), opt('out', resolve(repo, 'docs/colours-built'))), only = opt('only', '').split(',').filter(Boolean), Q = 90;
const want = (k) => !only.length || only.includes(k);
mkdirSync(OUT, { recursive: true });
const shot = async (p, name) => { const f = join(OUT, name); await p.screenshot({ path: f, type: 'jpeg', quality: Q }); console.log(name, Math.round(statSync(f).size / 1024) + ' KB'); };

/* a real round of Pop Party on the page's virtual clock, signed in as `current`; resolves to the page once How to play is up (and again, through `toGo`, once GO has happened) */
async function round(b, w, { lineup = '4m', seed = 3, current = 'Mia' } = {}){
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  const me = await w.api('GET', '/api/me', null, w.TOKEN);
  const fam = w.fam(me.profiles.find(p => p.name === current).id); fam.household = me.household; fam.profiles = me.profiles;
  await ctx.addInitScript(({ fam }) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.beta', '1'); } catch (e) {} }, { fam });
  await ctx.addInitScript(() => { window.__TAURI__ = { core: { invoke: async (c) => { if (c === 'find_servers') return window.__servers || []; throw new Error('no ' + c); } } }; });
  await ctx.addInitScript('(' + VIRTUAL + ')()');
  const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
  await p.goto(BASE + '?game=pop-party&splash=0');
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup', 'who'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  await p.evaluate(() => window.__go.toMenu());
  await pump(30);
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate(({ lineup, seed }) => window.__ptm.start({ lineup, seed, id: 'pop-party' }), { lineup, seed });
  for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise((r) => setTimeout(() => r(false), 0))])) break; }
  await started;
  const start = () => p.evaluate(() => { const s = window.__start && window.__start(); return s ? { went: s.went } : null; });
  const tick = async () => { await p.evaluate(() => { const s = window.__start && window.__start(); if ((!s || !s.went) && window.__mode() !== 'results') window.__ptm.live(1 / 30); }); await pump(2); };
  for (let g = 0; g < 110; g++) await tick();                         /* (How to play is up, the children along the bottom) */
  const toGo = async () => { for (let g = 0; g < 4000; g++){ const s = await start(); if (!s || s.went) break; await tick(); } for (let g = 0; g < 40; g++) await tick(); };
  return { p, ctx, pump, tick, toGo };
}

async function main(){
  const w = await startWorld(), b = await launch();
  try {
    const owner = (m, p, body) => w.api(m, p, body, w.TOKEN);
    const look = (colour) => ({ colour, face: { eyes: 'dot', mouth: 'smile' }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none' });
    const mia = w.profile('Mia');

    /* the wardrobe, opened the way a child opens it: Cubo's face, then the face in the profile sheet; Up goes to the colour row */
    if (want('wardrobe')){
      const { ctx, p } = await appPage(b, w, { current: 'Mia' });
      await p.evaluate(async () => {
        const { account } = await import('/src/services/account.js');
        account.set({ household: { ...account.state.household, wardrobe: ['party-hat', 'sun-hat', 'star-glasses', 'bow-tie', 'beanie', 'round-glasses', 'cowboy-hat'] } });
      });
      await p.click('.hme'); await p.waitForTimeout(500);
      await p.click('.hsface-btn'); await p.waitForTimeout(900);
      await p.keyboard.press('ArrowUp'); await p.waitForTimeout(300);
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500);           /* the light is on green: Cubo previews it */
      console.log('lit colour', await p.evaluate(() => document.querySelector('.wardrobe').__wardrobe.litColour));
      await shot(p, 'a1-wardrobe-colour-row.jpg');
      for (let i = 0; i < 3; i++){ await p.keyboard.press('ArrowRight'); await p.waitForTimeout(80); }   /* ... to purple */
      await p.keyboard.press('Enter'); await p.waitForTimeout(700);
      console.log('picked', await p.evaluate(() => document.querySelector('.wardrobe').__wardrobe.colour));
      await shot(p, 'a2-wardrobe-purple-cubo.jpg');
      /* it was kept on the server: the family's profiles say so */
      console.log('server says', (await owner('GET', '/api/me')).profiles.find(x => x.name === 'Mia').look.colour);
      await ctx.close();
    }

    /* the five Cubos side by side (a canvas page) */
    if (want('five')){
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
      const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)));
      await p.goto(BASE + 'tools/colours-objects.html?what=five'); await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
      await shot(p, 'a3-five-cubos.jpg');
      await ctx.close();
    }

    /* How to play: the chosen child keeps their colour; a clash is settled by the nearest free colour */
    if (want('howto')){
      await owner('PATCH', `/api/profiles/${mia.id}`, { look: look('purple') });
      let r = await round(b, w, { current: 'Mia' });
      console.log('how to play, chosen purple:', JSON.stringify(await r.p.evaluate(() => [0, 1, 2, 3].map(i => window.__crew.lookOf(i).colour))));
      await shot(r.p, 'a4-how-to-play-purple.jpg');
      await r.toGo(); await shot(r.p, 'a4b-play-purple-pills.jpg');
      await r.ctx.close();
      await owner('PATCH', `/api/profiles/${mia.id}`, { look: look('green') });
      r = await round(b, w, { current: 'Mia' });
      console.log('how to play, chosen green (seat 2 would have been green):', JSON.stringify(await r.p.evaluate(() => [0, 1, 2, 3].map(i => window.__crew.lookOf(i).colour))));
      await shot(r.p, 'a5-how-to-play-clash.jpg');
      await r.toGo(); await shot(r.p, 'a5b-play-clash-pills.jpg');
      await r.ctx.close();
    }
  } finally { await b.close(); await w.stop(); }
}
await main();
